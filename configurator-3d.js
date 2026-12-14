(function renderer(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unpack=(s,T)=>{const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return new T(b.buffer)};
const rgb=s=>{const t=s.replace('#','');return [0,2,4].map(i=>parseInt(t.slice(i,i+2),16)/255)};
const axis=(v,oldLen,newLen,m)=>{
  const o=oldLen/2,n=newLen/2,e=Math.min(m,newLen*.33),k=e/m;
  const a=Math.abs(v),sign=v<0?-1:1;
  if(a>=o-m)return [sign*(n-(o-a)*k),k];
  const r=(n-e)/Math.max(.00001,o-m);return [v*r,r]
};
const vertexShader=`
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform vec3 uScale,uOffset,uPivot;
uniform vec2 uOpen,uView;
uniform float uRoll,uFit,uAspect;
varying vec3 vNorm,vWorld;
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void main(){
 vec3 p=rx(aPosition*uScale,uRoll)+uOffset;
 vWorld=p;
 p=ry(rx(p-uPivot,uOpen.y),uOpen.x)+uPivot;
 vec3 n=rx(aNormal/uScale,uRoll);
 n=ry(rx(n,uOpen.y),uOpen.x);
 p=rx(ry(p,uView.x),uView.y);vNorm=normalize(rx(ry(n,uView.x),uView.y));
 gl_Position=vec4(p.x*uFit/uAspect,p.y*uFit,-p.z*.25,1.0);
}`;
const fragmentShader=`
precision mediump float;
uniform vec3 uColor;
uniform float uKind,uHeight,uMeshFreq;
uniform vec2 uMeshAA;
varying vec3 vNorm,vWorld;
void main(){
 vec3 n=normalize(vNorm);
 vec3 light=normalize(vec3(-.55,.76,1.0));
 vec3 fill=normalize(vec3(.85,-.24,.5));
 float d=max(dot(n,light),0.0),bounce=max(dot(n,fill),0.0);
 float spec=pow(max(dot(n,normalize(light+vec3(0.,0.,1.))),0.0),32.0);
 float facing=clamp(abs(n.z),0.0,1.0);
 float fresnel=pow(1.0-facing,5.0);
 vec3 color=uColor*(.50+.37*d+.10*bounce)+vec3(.10)*spec+vec3(.025)*fresnel;
 if(uKind>0.5&&uKind<1.5){
   // View-dependent, procedural studio environment. This is illustrative,
   // opaque glazing, not optical ray tracing or a claimed glass specification.
   float h=clamp(vWorld.y/uHeight+.5,0.0,1.0);
   vec3 refl=reflect(vec3(0.,0.,-1.),n);
   float sky=clamp(h*.76+.16+refl.y*.38,0.0,1.0);
   vec3 env=mix(vec3(.85,.89,.90),vec3(.47,.68,.82),sky);
   float x=vWorld.x*.85+refl.x*.74+vWorld.y*.22;
   float softbox=smoothstep(-.29,-.20,x)*(1.0-smoothstep(-.06,.065,x));
   float edge=smoothstep(.24,.275,x)*(1.0-smoothstep(.30,.37,x));
   float glassF=.045+.38*fresnel;
   color=mix(uColor*(.79+.15*h),env,.52+glassF*.55);
   color+=vec3(.11,.12,.13)*softbox+vec3(.045)*edge;
   if(uKind>1.2)color=mix(uColor,vec3(.88,.92,.93),.49+.08*(1.0-h));
   color*=.89+.11*facing;
 }
 if(uKind>1.5&&uKind<2.5){
   color=uColor*(.50+.35*d+.12*bounce)+vec3(.18)*spec+vec3(.09)*fresnel;
 }
 if(uKind>2.5&&uKind<3.5){
   // Readable, antialiased illustrative weave at the actual preview scale.
   vec2 f=abs(fract(vWorld.xy*uMeshFreq)-.5);
   vec2 px=max(uMeshAA,vec2(.0001));
   vec2 cover=clamp((min(f+px*.5,vec2(.105))-max(f-px*.5,vec2(-.105)))/px,0.0,1.0);
   float opacity=1.0-(1.0-cover.x)*(1.0-cover.y);
   if(opacity<.025)discard;
   gl_FragColor=vec4(uColor,opacity*.82);return;
 }
 if(uKind>3.5&&uKind<4.5){color=uColor*(.70+.21*d+.06*bounce);}
 gl_FragColor=vec4(clamp(color,0.0,1.0),1.0);
}`;
function compile(gl,type,src){
 const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(e)}
 return sh
}
function Renderer(canvas,asset,onSelect){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true,powerPreference:'low-power'})||canvas.getContext('experimental-webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL unavailable');
 const v=compile(gl,gl.VERTEX_SHADER,vertexShader),f=compile(gl,gl.FRAGMENT_SHADER,fragmentShader),program=gl.createProgram();
 gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const ap=gl.getAttribLocation(program,'aPosition'),an=gl.getAttribLocation(program,'aNormal'),u={};
 for(const n of ['Scale','Offset','Pivot','Open','View','Roll','Fit','Aspect','Color','Kind','Height','MeshFreq','MeshAA'])u[n]=gl.getUniformLocation(program,'u'+n);
 gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(an);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 const parts=Object.create(null),names=['frameTop','frameRight','mullion','sash','seal','glass','handle','hinges','slat','headrail'];
 for(const k of names){const p=asset.parts?.[k];
   if(!p||!Number.isInteger(p.vertices)||p.vertices<1||p.vertices>65535||!Number.isInteger(p.triangles)||p.triangles<1||p.triangles>100000||typeof p.v!=='string'||typeof p.i!=='string'||p.v.length>1050000||p.i.length>800000)throw Error('Invalid mesh');
   const verts=unpack(p.v,Int16Array),indices=unpack(p.i,Uint16Array);
   if(verts.length!==p.vertices*6||indices.length!==p.triangles*3||indices.some(i=>i>=p.vertices))throw Error('Mesh size/index mismatch');
   parts[k]={verts,indices}
 }
 let screenPose=null,screenDraws=0;
 let state=null,items=[],meshBuffers=[],slat=null,headrail=null,cube=null,screenPlane=null,slopeBuffers=[],keyhole=null,frameKey='',raf=0,poses=[],target=[],poseFrom=[],poseStart=0,yaw=-.34,pitch=0,lastFit=1,lastAspect=1,lastRendered=0,frameCount=0,triangles=0,active=true,disposed=false,modelMs=0,drawMs=0;
 const vec=(a,b,c)=>[a,b,c];
 function buffer(data,indices){
   const b=gl.createBuffer(),i=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   const item={b,i,count:indices.length};meshBuffers.push(item);return item
 }
 function fromPart(name,fn){
   const a=parts[name],data=new Float32Array(a.verts.length);
   for(let j=0;j<a.verts.length;j+=6){
     const x=a.verts[j]/10000,y=a.verts[j+1]/10000,z=a.verts[j+2]/10000,nx=a.verts[j+3]/32767,ny=a.verts[j+4]/32767,nz=a.verts[j+5]/32767;
     data.set(fn(x,y,z,nx,ny,nz),j)
   }
   return buffer(data,a.indices)
 }
 function cubeBuffer(){
   const d=[],idx=[];
   const faces=[[[1,0,0],[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]]],[[-1,0,0],[[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]]],[[0,1,0],[[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]]],[[0,-1,0],[[-.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5]]],[[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],[[0,0,-1],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]]];
   for(const [n,p] of faces){let b=d.length/6;for(const x of p)d.push(...x,...n);idx.push(b,b+1,b+2,b,b+2,b+3)}
   return buffer(new Float32Array(d),new Uint16Array(idx))
 }
 function panelBuffer(points){
   const a=points[0],b=points[1],c=points[2],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
   let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const len=Math.hypot(...n)||1;n=n.map(x=>x/len);
   if(n[2]<0)n=n.map(x=>-x);
   return buffer(new Float32Array(points.flatMap(p=>p.concat(n))),new Uint16Array([0,1,2,0,2,3]));
 }
 function discBuffer(){
   const vertices=[0,0,0,0,0,1],indices=[];
   const steps=20;
   for(let i=0;i<=steps;i++){const a=2*Math.PI*i/steps;vertices.push(.5*Math.cos(a),.5*Math.sin(a),0,0,0,1);if(i<steps)indices.push(0,i+1,i+2)}
   return buffer(new Float32Array(vertices),new Uint16Array(indices));
 }
 function clean(){for(const b of meshBuffers){gl.deleteBuffer(b.b);gl.deleteBuffer(b.i)}meshBuffers=[];items=[]}
 function item(b,kind=0,pane=-1,role='frame',scale=[1,1,1],offset=[0,0,0],roll=0){items.push({b,kind,pane,role,scale,offset,roll})}
 function build(s){
   const start=performance.now();clean();
   const w=s.width/100,h=s.height/100,n=s.sashes,cell=w/n;
   const outerEdge=Math.min(.071,cell*.24),sashW=Math.max(.08,cell-outerEdge*1.04),sashH=Math.max(.2,h-.074);
   const f=(sx,sy,shiftX=0,mullion=false)=>(x,y,z,nx,ny,nz)=>{
      const ax=mullion?[x*Math.min(1,cell/.4),Math.min(1,cell/.4)]:axis(x,1.4,w,.071);
      const az=axis(z,1.3,h,.071);
      return [sx*ax[0]+shiftX,sy*az[0],-y,sx*nx/ax[1],sy*nz/az[1],-ny]
   };
   for(const sign of [-1,1]){item(fromPart('frameTop',f(1,sign)));item(fromPart('frameRight',f(sign,1)))}
   for(let i=1;i<n;i++)item(fromPart('mullion',f(1,1,-w/2+i*cell,true)));
   for(let i=0;i<n;i++){
     const pane=s.panes[i],center=-w/2+(i+.5)*cell,flip=pane.hinge==='left'?-1:1;
     const mapper=(handle=false)=>(x,y,z,nx,ny,nz)=>{
       const ax=axis(x,.626,sashW,.112),az=handle?[z,1]:axis(z,1.226,sashH,.112);
       return [center+flip*ax[0],az[0],-y,flip*nx/ax[1],nz/az[1],-ny]
     };
     item(fromPart('sash',mapper()),0,i,'frame');
     item(fromPart('seal',mapper()),0,i,'seal');
     item(fromPart('glass',mapper()),1,i,'glass');
     if(pane.mode!=='fixed'){item(fromPart('handle',mapper(true)),2,i,'handle');item(fromPart('hinges',mapper()),0,-1,'frame')}
   }
   const local=(x,y,z,nx,ny,nz)=>[x,z,-y,nx,nz,-ny];
   slat=fromPart('slat',local);headrail=fromPart('headrail',local);cube=cubeBuffer();keyhole=discBuffer();screenPlane=panelBuffer([[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]]);
   const x=w/2,y=h/2,e=.075,z0=.015,z1=.17;
   slopeBuffers=[
     panelBuffer([[-x,y,z0],[x,y,z0],[x+e,y+e,z1],[-x-e,y+e,z1]]),
     panelBuffer([[-x,-y,z0],[-x,y,z0],[-x-e,y+e,z1],[-x-e,-y,z1]]),
     panelBuffer([[x,y,z0],[x,-y,z0],[x+e,-y,z1],[x+e,y+e,z1]])
   ];
   modelMs=performance.now()-start;
 }
 function palette(role,s){
   if(role==='frame')return rgb(s.color==='#ffffff'?'#f7f8f8':s.color);
   if(role==='seal')return rgb('#444b4c');
   if(role==='glass')return rgb(s.glass==='matte'?'#c9dbe0':s.glass==='tinted'?'#6c8a93':'#9abecf');
   if(role==='handle')return rgb({white:'#dfe4e5',silver:'#aeb8bf',graphite:'#44494e'}[s.handle]||'#dfe4e5');
   if(role==='blinds')return rgb({silver:'#b7bcbe',white:'#eeeeeb',beige:'#d6c3a9',graphite:'#666b6f'}[s.blindColor]||'#b7bcbe');
   if(role==='mesh')return rgb('#43535a');
   if(role==='screenFrame')return rgb('#687579');
   if(role==='sill')return rgb(s.sillColor==='frame'?s.color:'#edf0ef');
   if(role==='slope')return rgb('#f4f1eb');
   if(role==='lock')return rgb('#e0e1de');
   if(role==='keyhole')return rgb('#343b40');
   return rgb('#c3c6c7')
 }
 function drawItem(o,s,scale=o.scale,offset=o.offset,roll=o.roll){
   const p=o.pane,pane=p>=0?s.panes[p]:null,w=s.width/100,h=s.height/100,cell=w/s.sashes;
   const hinge= pane?.hinge==='left'?-1:1,center=-w/2+(p+.5)*cell,half=Math.max(.035,(cell-Math.min(.071,cell*.24)*1.04)/2);
   const pivot=p>=0?[center+hinge*half,-Math.max(.1,(h-.074)/2),.048]:[0,0,0];
   const pose=p>=0?poses[p]||[0,0]:[0,0];
   if(o.role==='mesh')screenPose=pose.slice();
   gl.uniform3fv(u.Scale,scale);gl.uniform3fv(u.Offset,offset);gl.uniform3fv(u.Pivot,pivot);
   gl.uniform2fv(u.Open,pose);gl.uniform1f(u.Roll,roll);gl.uniform3fv(u.Color,palette(o.role,s));gl.uniform1f(u.Kind,o.role==='glass'&&s.glass==='matte'?1.3:o.kind);
   gl.bindBuffer(gl.ARRAY_BUFFER,o.b.b);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(an,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.b.i);gl.drawElements(gl.TRIANGLES,o.b.count,gl.UNSIGNED_SHORT,0);
   triangles+=o.b.count/3
 }
 function resize(){
   const r=canvas.getBoundingClientRect();
   const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760;
   const ratio=Math.min(mobile?1.5:2,devicePixelRatio||1);
   const rasterRatio=Math.min(ratio,1280/Math.max(1,r.width),960/Math.max(1,r.height));
   const w=Math.max(1,Math.round(r.width*rasterRatio)),h=Math.max(1,Math.round(r.height*rasterRatio));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   return {w,h}
 }
 function draw(){
   if(disposed||!state||!active||gl.isContextLost())return;
   const st=performance.now(),s=state,{w,h}=resize();if(w<2||h<2)return;
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
   const width=s.width/100,height=s.height/100,aspect=w/h;
   // One camera scale for the full supported size range. Changing one axis
   // must not rescale the other axis. Reserve room for trim and sash motion.
   const scale=1.74/Math.max(2.48,2.90/aspect);
   lastFit=scale;lastAspect=aspect;gl.uniform1f(u.Fit,scale);gl.uniform1f(u.Aspect,aspect);gl.uniform2f(u.View,yaw,pitch);gl.uniform1f(u.Height,height);
   triangles=0;screenPose=null;screenDraws=0;
   const cssHeight=Math.max(1,canvas.getBoundingClientRect().height);
   const frequency=clamp(cssHeight*scale/(2*3.2),9,150);
   gl.uniform1f(u.MeshFreq,frequency);
   // Analytic box-filter coverage prevents subpixel moire, without a WebGL extension.
   const footprint=2*frequency/(h*scale);gl.uniform2f(u.MeshAA,footprint/Math.max(.5,Math.abs(Math.cos(yaw))),footprint);
   if(s.slopes)for(const b of slopeBuffers)drawItem({b,kind:4,pane:-1,role:'slope'},s,[1,1,1],[0,0,0],0);
   for(const o of items)drawItem(o,s);
   const cell=width/s.sashes;
   for(let i=0;i<s.sashes;i++){
     const cx=-width/2+(i+.5)*cell,innerW=Math.max(.045,cell-Math.min(.234,cell*.65)),innerH=Math.max(.2,height-.26);
     // Generic illustrative keyed safety restrictor: follows the sash, not a
     // certified locking mechanism or promise of a particular hardware model.
     if(s.lock&&s.panes[i].mode!=='fixed'){
       const sign=s.panes[i].hinge==='left'?1:-1;
       const lx=cx+sign*Math.max(.012,cell*.5-.102),ly=-height*.5+.084;
       const bw=Math.min(.056,cell*.23);
       drawItem({b:cube,kind:0,pane:i,role:'lock'},s,[bw,.042,.022],[lx,ly,.071],0);
       drawItem({b:cube,kind:2,pane:i,role:'metal'},s,[bw*.8,.016,.012],[lx,ly+.027,.065],0);
       drawItem({b:keyhole,kind:2,pane:i,role:'metal'},s,[.018,.018,1],[lx,ly,.083],0);
       drawItem({b:cube,kind:0,pane:i,role:'keyhole'},s,[.0045,.011,.001],[lx,ly,.084],0);
     }
     if(s.screen===i+1){
       // Glass is intentionally opaque in this lightweight renderer (z=.029..033).
       // A screen behind that glass was completely occluded. Show its illustrative
       // weave just in front of glazing (z=.041), behind the handle, on the fixed frame.
       const z=.041,border=Math.min(.010,innerW*.12,innerH*.08);
       const mesh={b:screenPlane,kind:3,pane:-1,role:'mesh'};
       gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
       try{drawItem(mesh,s,[innerW,innerH,1],[cx,0,z],0)}finally{gl.depthMask(true);gl.disable(gl.BLEND)}
       for(const sign of [-1,1]){
         drawItem({b:cube,kind:0,pane:-1,role:'screenFrame'},s,[innerW,border,.006],[cx,sign*(innerH-border)/2,z+.004],0);
         drawItem({b:cube,kind:0,pane:-1,role:'screenFrame'},s,[border,innerH,.006],[cx+sign*(innerW-border)/2,0,z+.004],0);
       }
       screenDraws++;
     }
     if(s.blinds){
       const railY=innerH/2-.012;
       drawItem({b:headrail,kind:2,pane:i,role:'blinds'},s,[innerW/.488,1,1],[cx,railY,.075],0);
       const count=Math.max(2,Math.min(65,Math.round(innerH/.025))),spacing=(innerH-.035)/count;
       const deployed=s.blindPosition/100,packed=.0024,dy=packed+(spacing-packed)*deployed;
       for(let n=0;n<count;n++){
          const yy=railY-.032-n*dy;
          drawItem({b:slat,kind:2,pane:i,role:'blinds'},s,[innerW/.483,1,1],[cx,yy,.078],s.blindAngle*Math.PI/180)
       }
     }
   }
   if(s.sill)drawItem({b:cube,kind:0,pane:-1,role:'sill'},s,[width+.10,.035,.23],[0,-height/2-.035,.095],0);
   if(s.outflow)drawItem({b:cube,kind:2,pane:-1,role:'metal'},s,[width+.07,.018,.13],[0,-height/2-.012,-.07],-.13);
   frameCount++;lastRendered=Date.now();drawMs=performance.now()-st;
   canvas.dataset.rendered='true';canvas.dataset.triangles=String(triangles);
 }
 function tick(){
   raf=0;if(!active||disposed)return;
   const t=Math.max(0,Math.min(1,(performance.now()-poseStart)/360)),e=t*t*(3-2*t);let more=false;
   for(let i=0;i<target.length;i++){
     const from=poseFrom[i]||target[i],to=target[i];
     poses[i]=to.map((v,j)=>t>=1?v:from[j]+(v-from[j])*e);
     if(t<1&&to.some((v,j)=>Math.abs(v-from[j])>.0001))more=true;
   }
   draw();if(more)raf=requestAnimationFrame(tick)
 }
 function update(s,demo){
   if(disposed)return;state=s;
   const key=JSON.stringify([s.width,s.height,s.sashes,s.panes.map(p=>[p.mode,p.hinge])]);
   if(key!==frameKey){build(s);frameKey=key;poses=Array.from({length:s.sashes},(_,i)=>poses[i]||[0,0])}
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const next=s.panes.map((p,i)=>{
     if(!demo||demo.index!==i||p.mode==='fixed')return [0,0];
     if(demo.type==='tilt'&&p.mode==='tilt-turn')return [0,.24];
     return [(p.hinge==='left'?-1:1)*.86,0]
   });
   const changed=next.length!==target.length||next.some((v,i)=>!target[i]||v.some((a,j)=>a!==target[i][j]));
   if(changed){poseFrom=next.map((_,i)=>(poses[i]||[0,0]).slice());poseStart=performance.now();target=next}
   if(reduced){poses=target.map(x=>x.slice());poseFrom=poses.map(x=>x.slice());poseStart=0}
   if(raf)cancelAnimationFrame(raf);raf=0;if(active)tick()
 }
 function rotate(delta){yaw=clamp(yaw+delta,-.74,.74);draw()}
 let press=null;
 const handlers=new AbortController();const listen=(type,fn)=>canvas.addEventListener(type,fn,{signal:handlers.signal});
 listen('pointerdown',e=>{if(e.button!==0||press||e.isPrimary===false)return;press={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,drag:false};if(e.pointerType==='mouse'||e.pointerType==='pen')canvas.setPointerCapture?.(e.pointerId)});
 let dragFrame=0;
 function dragDraw(){if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;if(active&&!disposed)draw()})}
 listen('pointermove',e=>{
   if(!press||press.id!==e.pointerId)return;
   const dx=e.clientX-press.x,dy=e.clientY-press.y;
   if(!press.drag){
     if(e.pointerType==='touch'&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)*1.15){press=null;return}
     if(Math.abs(dx)<6||e.pointerType==='touch'&&Math.abs(dx)<Math.abs(dy)*1.15)return;
     press.drag=true;try{canvas.setPointerCapture?.(e.pointerId)}catch{}
   }
   yaw=clamp(press.yaw+dx*(e.pointerType==='touch'?.009:.007),-.74,.74);dragDraw()
 });
 listen('pointercancel',e=>{if(press?.id===e.pointerId)press=null});
 listen('lostpointercapture',e=>{if(press?.id===e.pointerId)press=null});
 listen('pointerup',e=>{if(!press||press.id!==e.pointerId)return;const p=press;press=null;if(p.drag||Math.abs(e.clientY-p.y)>10||Math.abs(e.clientX-p.x)>10||!state)return;const r=canvas.getBoundingClientRect(),nx=((e.clientX-r.left)/r.width*2-1)*lastAspect/lastFit/Math.max(.5,Math.cos(yaw));const w=state.width/100,h=state.height/100,ny=(1-(e.clientY-r.top)/r.height*2)/lastFit;
 if(Math.abs(nx)>w/2+.035||Math.abs(ny)>h/2+.08)return;
 onSelect(clamp(Math.floor((nx+w/2)/w*state.sashes),0,state.sashes-1))});
 return {update,rotate,resetView(){yaw=-.34;pitch=0;draw()},draw,setActive(v){active=v;if(!v&&raf){cancelAnimationFrame(raf);raf=0}else if(v&&state&&!raf)tick()},dispose(){disposed=true;handlers.abort();if(dragFrame)cancelAnimationFrame(dragFrame);if(raf)cancelAnimationFrame(raf);clean();gl.deleteProgram(program)},stats(){return {triangles,frameCount,modelMs,drawMs,lastRendered,yaw,screenPose:screenPose?.slice()||null,screenDraws,accessoryGeometry:{slopes:state?.slopes?3:0,locks:state?.lock?state.panes.filter(p=>p.mode!=='fixed').length:0},canvas:[canvas.width,canvas.height],poses:poses.map(x=>x.slice()),buffers:meshBuffers.length,glError:gl.getError()}}}
}
window.OkoshkoWindow3D={create:Renderer};
})();