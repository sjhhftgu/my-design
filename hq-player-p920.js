/* HQ studio timeline: real Blender frames, no reduced-resolution atlas. */
(()=>{
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const params=new URLSearchParams(location.search);
const mainMode=params.get('hq-main')==='control'?'control':'optimized';
const coarsePointer=matchMedia('(pointer:coarse)');
const explicitOutput=params.get('hq-output');const output=explicitOutput==='bitmap'?'bitmap':'frame';
const hardware=params.get('hq-hw')==='software'?'software':'auto';
const progressive=params.get('hq-progressive')!=='off',codec=['avc','hevc','av1'].includes(params.get('hq-codec'))?params.get('hq-codec'):'auto';
const retinaPreference=params.get('hq-quality'),retinaManifest=window.filmSetup?.retinaReady||null;
function retinaFor(theme,aspect){
  if(aspect!=='v'||retinaPreference==='standard'||!retinaManifest||hardware==='software'||!['auto','av1','hevc'].includes(codec))return null;
  const c=navigator.connection,mem=navigator.deviceMemory;
  if(c?.saveData||/^(slow-)?2g$/.test(c?.effectiveType||'')||mem>0&&mem<4||matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
  if(retinaPreference!=='retina'&&(!(devicePixelRatio>=2.5&&innerWidth*devicePixelRatio>=1000)||!Number.isFinite(c?.downlink)||c.downlink<8||c.effectiveType==='3g'))return null;
  const entry=retinaManifest[theme+'-v'];
  if(typeof entry==='string')return codec==='hevc'?null:{av1:entry};
  return entry&&typeof entry==='object'?entry:null
}
const netMode=params.get('hq-net')==='control'?'control':'progressive';
const pipeline=['control','incremental','range'].includes(params.get('hq-pipeline'))?params.get('hq-pipeline'):mainMode==='control'?'control':'incremental';
const explicitLayout=params.get('hq-layout'),cacheGroups=[2,3,4].includes(Number(params.get('hq-cache')))?Number(params.get('hq-cache')):null;
function layoutFor(aspect){
 if(aspect!=='v')return 'stream';
 if(explicitLayout==='stream'||explicitLayout==='balanced')return explicitLayout;
 const c=navigator.connection,down=c?.downlink;
 // Network Information API is optional. Unknown portrait links use the
 // seek-friendly balanced layout; fast known links get sequential streaming.
 return !Number.isFinite(down)||down<=4.5||c?.effectiveType==='3g'?'balanced':'stream'
}
const variant=window.filmSetup?.hqVariant||'cinema-dense-v1';
const disabled=params.get('hq')==='off'||typeof Worker==='undefined'||!window.isSecureContext;
function nearest(f,n){
  let a=0,b=f.length-1;
  while(a<b){const m=(a+b)>>1;if(f[m]<n)a=m+1;else b=m}
  return a&&n-f[a-1]<=f[a]-n?a-1:a
}
class HQ {
 constructor(){
  this.generation=0;this.worker=null;this.cache=new Map();this.meta=null;this.tag='';this.error='';this.requestKey='';this.desired=[];this.notify=()=>{};this.target=0;this.lastDisplayed=-1;this.count=0;this.dropped=0;this.peak=0;this.draws=0;this.workerStats=null;this.downloaded=0;this.kind='';this.starts=0;this.timeout=0;this.failures=new Map();this.bitmapFallback=new Set();this.codecFallback=new Map();this.retinaFallback=new Set();this.retinaRequested=false;this.layoutFallback=new Set();this.available=[];this.lastP=null;this.lastPT=0;this.speed=0;this.outputMode=output;
 }
 start(theme,aspect){
  const tag=theme+'-'+aspect;
  if(disabled||this.failures.has(tag))return false;
  if(this.worker&&this.tag===tag)return true;
  this.stop();this.tag=tag;this.error='';this.starts++;this.startedAt=performance.now();this.firstFrameAt=null;this.firstPresentedAt=null;this.duplicateMessages=0;
  const retinaCodecs=this.retinaFallback.has(tag)?null:retinaFor(theme,aspect);this.retinaRequested=!!retinaCodecs;this.outputMode=this.bitmapFallback.has(tag)?'bitmap':output;
  const gen=++this.generation;
  try{
   const w=new Worker('hq-worker-p920.js?v=p920-r1');
   this.worker=w;
   w.onmessage=e=>{
    const m=e.data;
    if(!m||m.generation!==gen||this.worker!==w){m?.frame?.close();return}
    if(m.stats)this.workerStats=m.stats;
    if(m.type==='meta'){
     this.meta=m.meta;clearTimeout(this.timeout);
     this.timeout=setTimeout(()=>{if(!this.cache.size)this.fail('first decoded frame timeout')},12000);
     this.seek(this.pendingP??0,this.pendingDirection??1);
     this.notify()
    }else if(m.type==='frame'){
     if(!this.meta||!this.desired.includes(Math.floor(m.index/this.meta.gop))){m.frame.close();this.dropped++;return}
     const previous=this.cache.get(m.index);
     if(mainMode!=='control'&&previous){m.frame.close();this.duplicateMessages++;return}
     previous?.close();if(this.firstFrameAt===null)this.firstFrameAt=performance.now();
     this.cache.set(m.index,m.frame);this.kind=m.kind;this.count++;this.peak=Math.max(this.peak,this.cache.size);clearTimeout(this.timeout);this.notify()
    }else if(m.type==='availability'){this.available=m.groups;this.partialBytes=m.received;this.notify()
    }else if(m.type==='buffer'){this.partialBytes=m.bytes;
    }else if(m.type==='download'){
     this.downloaded=m.bytes;this.notify()
    }else if(m.type==='group'){this.notify()}
    else if(m.type==='error'){this.fail(m.message)}
   };
   w.onerror=e=>{e.preventDefault();this.fail('worker initialization error: '+(e.message||'unknown'))};
   this.timeout=setTimeout(()=>{if(!this.meta)this.fail('decoder startup timeout')},10000);
   w.postMessage({type:'init',generation:gen,tag,variant,output:this.outputMode,hardware,progressive,netMode,mainMode,pipeline,tier:retinaCodecs?'retina':'standard',retinaCodecs,layout:this.layoutFallback.has(tag)?'stream':layoutFor(aspect),codec:this.codecFallback.get(tag)||codec});
   return true
  }catch(e){this.fail(String(e));return false}
 }
 fail(e){
   const t=this.tag;this.error=String(e).slice(0,240);
   if(t&&this.retinaRequested&&(!this.workerStats||this.workerStats.tier==='retina')&&!this.retinaFallback.has(t)){this.retinaFallback.add(t);this.stop();const [theme,aspect]=t.split('-');this.start(theme,aspect);this.notify();return}
   if(t&&['ladder','balanced'].includes(this.workerStats?.layout)&&!this.layoutFallback.has(t)){this.layoutFallback.add(t);this.stop();const [theme,aspect]=t.split('-');this.start(theme,aspect);this.notify();return}
   const used=this.workerStats?.codec;
   if(t&&used==='av1'&&this.codecFallback.get(t)!=='prefer-hevc'){this.codecFallback.set(t,'prefer-hevc');this.stop();const [theme,aspect]=t.split('-');this.start(theme,aspect);this.notify();return}
   if(t&&used==='hevc'&&this.codecFallback.get(t)!=='avc'){this.codecFallback.set(t,'avc');this.stop();const [theme,aspect]=t.split('-');this.start(theme,aspect);this.notify();return}
   if(t&&!explicitOutput&&this.outputMode==='frame'&&!this.bitmapFallback.has(t)&&/decod|frame|transfer|canvas/i.test(this.error)){
     this.bitmapFallback.add(t);this.stop();const [theme,aspect]=t.split('-');this.start(theme,aspect);this.notify();return
   }
   this.failures.set(t,this.error);
   this.stop();this.notify()
 }
 stop(){
  this.generation++;clearTimeout(this.timeout);
  if(this.worker){this.worker.terminate();this.worker=null}
  for(const f of this.cache.values())f.close();this.cache.clear();
  this.meta=null;this.tag='';this.requestKey='';this.desired=[];this.lastDisplayed=-1;this.downloaded=0;this.partialBytes=0;this.available=[];this.lastP=null;this.lastPT=0;this.speed=0;this.workerStats=null
 }
 seek(p,direction){
  this.pendingP=clamp(p);this.pendingDirection=direction<0?-1:1;
  if(!this.meta||!this.worker)return null;
  const m=this.meta,f=m.frames,n=1+599*this.pendingP,now=performance.now();
  const dp=this.lastP===null?0:this.pendingP-this.lastP;
  if(Math.abs(dp)>.00008){const v=dp/Math.min(200,Math.max(12,now-this.lastPT));this.speed=Math.sign(v)!==Math.sign(this.speed)?v:this.speed*.45+v*.55;this.lastP=this.pendingP;this.lastPT=now}else if(this.lastP===null){this.lastP=this.pendingP;this.lastPT=now}else if(now-this.lastPT>110)this.speed=0;
  const i=nearest(f,n),g=Math.floor(i/m.gop),d=this.pendingDirection;
  this.target=i;
  const max=Math.ceil(f.length/m.gop);
  // Always retain current and previous GOP for instantaneous reversal. A modest
  // look-ahead of two GOPs covers normal fast scrolling without a giant bitmap heap.
  const mobile=(mainMode==='control'?matchMedia('(pointer:coarse)').matches:coarsePointer.matches)||innerWidth<=900;
  const desiredTotal=cacheGroups||(mobile&&navigator.deviceMemory>0&&navigator.deviceMemory<=2?2:this.outputMode==='frame'?3:(mobile?3:4));
  const rasterBudget=(m.tier==='retina'?112:mobile&&navigator.deviceMemory>0&&navigator.deviceMemory<=2?64:mobile?96:128)*1048576;
  const allowed=Math.max(1,Math.floor((rasterBudget-m.bytes)/(m.width*m.height*4*m.gop)));
  const total=Math.min(desiredTotal,allowed);
  const candidates=[g,g+d,g-d,g+2*d,g-2*d];
  if(m.layout!=='stream'&&!this.downloaded&&!this.available.includes(g)&&this.available.length){
    const anchor=this.available.reduce((a,b)=>Math.abs(f[b*m.gop]-n)<Math.abs(f[a*m.gop]-n)?b:a);candidates.splice(1,0,anchor)
  }
  const groups=[...new Set(candidates.filter(x=>x>=0&&x<max))].slice(0,total);
  const lead=m.layout==='balanced'&&!this.downloaded?Math.max(0,Math.min(max-1,g+Math.max(-4,Math.min(4,Math.round(this.speed*Math.min(600,Math.max(220,this.workerStats?.rangeMs||340))*(max-1)))))):g;
  const key=groups.join(',')+':'+lead;
  if(key!==this.requestKey){
   this.requestKey=key;this.desired=groups;
   for(const [j,v] of this.cache)if(!groups.includes(Math.floor(j/m.gop))){v.close();this.cache.delete(j)}
   this.worker.postMessage({type:'want',generation:this.generation,groups,lead,direction:Math.sign(this.speed)})
  }
  let j=this.cache.has(i)?i:-1;
  if(j<0){
   for(const k of this.cache.keys()){
    if(j<0||Math.abs(f[k]-n)<Math.abs(f[j]-n))j=k
   }
   if(j>=0&&this.lastDisplayed>=0&&Math.abs(f[j]-n)>=Math.abs(f[this.lastDisplayed]-n))return null
  }
  if(j<0)return null;
  return {image:this.cache.get(j),index:j,n:f[j],target:f[i],exact:j===i,anchor:m.layout!=='stream'&&!this.downloaded,width:m.width,height:m.height}
 }
 presented(i){this.lastDisplayed=i;this.draws++;if(this.firstPresentedAt===null)this.firstPresentedAt=performance.now()}
 stats(){
  return {mainMode,startedAt:this.startedAt??null,firstFrameAt:this.firstFrameAt??null,firstPresentedAt:this.firstPresentedAt??null,duplicateMessages:this.duplicateMessages||0,enabled:!disabled,active:!!this.worker,tag:this.tag,variant,tier:this.meta?.tier||this.workerStats?.tier||'standard',retinaRequested:this.retinaRequested,resolution:this.meta?[this.meta.width,this.meta.height]:null,transport:this.workerStats?.layout||'stream',available:this.available.length,codec:this.workerStats?.codec||null,partialBytes:this.partialBytes||0,output:this.outputMode,kind:this.kind,frames:this.meta?.frames.length||0,timeline:this.meta?.frames||null,target:this.meta?.frames[this.target]??null,displayed:this.meta?.frames[this.lastDisplayed]??null,cache:this.cache.size,peak:this.peak,bytes:this.meta?.bytes||0,downloaded:this.downloaded,decoded:this.count,draws:this.draws,dropped:this.dropped,starts:this.starts,error:this.error,failures:Object.fromEntries(this.failures),worker:this.workerStats}
 }
}
window.OkoshkoHQ=new HQ();
const low=navigator.connection;
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!low?.saveData&&!/^(slow-)?2g$/.test(low?.effectiveType||'')&&window.filmSetup){
  const theme=document.documentElement.dataset.theme||'light',aspect=matchMedia(filmSetup.media).matches?'v':'h';window.OkoshkoHQ.start(theme,aspect)
}
addEventListener('online',()=>{const q=window.OkoshkoHQ;q.failures.clear();if(!q.worker){q.layoutFallback.clear();q.codecFallback.clear();q.retinaFallback.clear()}q.notify()});
})();
