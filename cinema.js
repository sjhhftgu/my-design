/* One native scroll timeline. Only a decoded frame may change the visible composition. */
(()=>{
  'use strict';
  const $=s=>document.querySelector(s),root=document.documentElement;
  const home=$('#home'),stage=$('.film-stage'),art=$('.film-art'),poster=$('.film-poster');
  const canvas=art.querySelector('canvas');
  let context=null;
  try{context=canvas.getContext('2d',{alpha:false})}catch{/* Static poster is always available. */}
  const copy=$('.film-copy'),actions=$('.hero-actions'),caption=$('.film-caption'),guide=$('.film-guide span');
  const bar=$('.topbar'),nav=$('#header'),progress=$('.film-line i');
  const media=matchMedia(filmSetup.media),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  const field=document.createElement('div');field.className='film-field';
  art.before(field);field.append(art);
  const frames=filmSetup.frames,clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const band=(n,a,b,c,d)=>ease((n-a)/(b-a))*(1-ease((n-c)/(d-c)));
  const shape=()=>media.matches?'v':'h';
  const dims=(t,s,i)=>{const w=filmSetup.rasters[t+'-'+s][i];return [w,s==='v'?Math.round(w*16/9):Math.round(w*9/16)]};
  const bytes=(t,s,i)=>{const [w,h]=dims(t,s,i);return w*h*4};
  const source=(t,s,i)=>'frames/'+t+'-'+s+'/'+String(frames[i]).padStart(4,'0')+(frames[i]===1?'.webp?v=p96':'.avif');
  // AVIF is the efficient animation stream; old image decoders retain the real
  // high-resolution WebP first frame rather than showing a blank page.
  let avifSupport=null;
  const codecProbe=new Image();
  let codecTimer;
  const codecReady=ok=>{if(avifSupport!==null)return;clearTimeout(codecTimer);codecProbe.onload=codecProbe.onerror=null;avifSupport=ok;resize()};
  codecProbe.onload=()=>codecReady(codecProbe.naturalWidth===2);
  codecProbe.onerror=()=>codecReady(false);
  codecTimer=setTimeout(()=>codecReady(false),1600);
  codecProbe.src='data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAHgAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAJm1kYXQSAAoIGAA2iAhoNCAyEBrHh4XhzDDDAoRAAJA1l/A=';
  const weak=()=>!!(connection?.saveData||(navigator.onLine!==false&&/^(slow-)?2g$/.test(connection?.effectiveType||'')));
  function nearest(p){
    const n=1+599*p;
    let lo=0,hi=frames.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid]<n)lo=mid+1;else hi=mid}
    return lo&&n-frames[lo-1]<=frames[lo]-n?lo-1:lo
  }
  let theme=root.dataset.theme,aspect=shape(),epoch=0,raf=0,dirty=true,forcePaint=true;
  let current={theme,aspect,index:0},target=0,direction=1,p=0,inside=true,staticView=false;
  let layout=null,priority=[],budget=0,displayedLabel='',lastY=0,posterLive=true;
  const cache=new Map(),pending=new Map(),failed=new Map();
  let retryTimer=0,quietTimer=0,posterJob='',repaint=false,latency=30;
  let velocity=0,lastMotion=0,moving=false,quality='poster',actionsBlocked=null;
  const proxyCache=new Map(),proxyJobs=new Map(),proxyFailures=new Map();
  const proxyIndices=Array.from({length:75},(_,i)=>2*i).concat(149);
  let proxyGeneration=0,proxyIdle=0,proxyRetry=0,proxyDraws=0,proxyPeak=0,proxyErrors=0,totalPeak=0;
  const proxyDims=()=>aspect==='v'?[324,576]:[576,324];
  const scrubbing=()=>lastMotion>0&&performance.now()-lastMotion<160;
  function proxyBytes(){return (proxyCache.size+proxyJobs.size)*324*576*4*20}
  function proxyClear(){
    if(filmSetup.firstProxy){filmSetup.firstProxy.controller.abort();filmSetup.firstProxy=null}
    proxyGeneration++;clearTimeout(proxyRetry);proxyRetry=0;clearTimeout(proxyIdle);proxyIdle=0;
    for(const job of proxyJobs.values())job.abort();proxyJobs.clear();
    for(const img of proxyCache.values())release(img);proxyCache.clear();proxyFailures.clear()
  }
  function proxyAllowed(){return !!(layout?.small&&inside&&!staticView&&context&&avifSupport===true&&!document.hidden&&!weak())}
  function proxyChoice(i){
    if(!layout?.small||staticView)return null;
    let best=null;
    for(const [sheet,img] of proxyCache){
      for(let j=0;j<19;j++){
        const index=proxyIndices[sheet*19+j];if(index===undefined)break;
        const d=Math.abs(i-index);
        if(!best||d<best.distance||(d===best.distance&&direction*(index-best.index)>0))best={img,index,j,distance:d}
      }
    }
    return best
  }
  function proxyPump(){
    if(!proxyAllowed()||navigator.onLine===false||(!p&&posterLive&&!poster.complete))return;
    const nearestSlot=Math.min(75,Math.round(target/2)),chunk=Math.min(3,Math.floor(nearestSlot/19));
    const order=[...new Set([chunk,0,Math.min(3,chunk+1),Math.max(0,chunk-1),1,2,3])];
    const limit=proxyCache.size||chunk!==0?2:1;
    for(const sheet of order){
      if(proxyJobs.size>=limit)break;
      const fail=proxyFailures.get(sheet);
      if(proxyCache.has(sheet)||proxyJobs.has(sheet)||fail?.count>=2||fail?.due>performance.now())continue;
      const controller=new AbortController(),version=proxyGeneration,tag=theme+'-'+aspect;
      const [w,h]=proxyDims();proxyJobs.set(sheet,controller);proxyPeak=Math.max(proxyPeak,proxyBytes());totalPeak=Math.max(totalPeak,resident()+proxyBytes());
      (async()=>{
        const timer=setTimeout(()=>controller.abort(),12000);
        try{
          let blob=null;
          const early=filmSetup.firstProxy;
          if(sheet===0&&early?.tag===tag){
            filmSetup.firstProxy=null;
            const cancelEarly=()=>early.controller.abort();
            controller.signal.addEventListener('abort',cancelEarly,{once:true});
            try{blob=await early.promise}finally{controller.signal.removeEventListener('abort',cancelEarly)}
          }
          if(controller.signal.aborted)return;
          if(!blob){
            const response=await fetch('frames/proxy-v1/'+tag+'-'+sheet+'.webp',{signal:controller.signal,cache:'force-cache',priority:sheet===chunk?'high':'low'});
            if(!response.ok)throw Error('proxy '+response.status);
            blob=await response.blob();
          }
          const img=await decode(blob,controller.signal);
          if(version!==proxyGeneration||controller.signal.aborted){release(img);return}
          if(img.width!==w*4||img.height!==h*5){release(img);throw Error('proxy dimensions')}
          proxyJobs.delete(sheet);proxyCache.set(sheet,img);proxyFailures.delete(sheet);schedule()
        }catch(error){
          if(version===proxyGeneration){proxyErrors++;const count=(proxyFailures.get(sheet)?.count||0)+1;proxyFailures.set(sheet,{count,due:performance.now()+500});clearTimeout(proxyRetry);proxyRetry=setTimeout(proxyPump,550)}
        }finally{
          clearTimeout(timer);if(proxyJobs.get(sheet)===controller)proxyJobs.delete(sheet);
          if(version===proxyGeneration)proxyPump()
        }
      })()
    }
  }
  let posterFailed=poster.complete&&!poster.naturalWidth,posterAlarm=0,posterRetry=0,posterRetryCount=0,posterRetryKey='',bitmapDisabled=false,suspended=null;
  const measureLog={decode:[],draw:[],peakBytes:0,peakJobs:0,fetches:0,aborts:0,errors:0,closed:0,drawn:0};
  const record=(k,n)=>{const list=measureLog[k];list.push(+n.toFixed(3));if(list.length>500)list.shift()};
  function release(image){if(image?.close){image.close();measureLog.closed++}else if(image)image.removeAttribute('src')}
  function drop(key){release(cache.get(key).img);cache.delete(key)}
  function resident(){
    // Reserve a native-size backing store even when antialiasing into a smaller surface.
    let n=1600*900*4+4; // conservative reservation for the largest native canvas/poster
    for(const item of pending.values())n+=item.size;
    for(const item of cache.values())n+=item.size;
    return n
  }
  function sample(){
    measureLog.peakBytes=Math.max(measureLog.peakBytes,resident());
    measureLog.peakJobs=Math.max(measureLog.peakJobs,pending.size);totalPeak=Math.max(totalPeak,resident()+proxyBytes())
  }
  function room(n,requested=null){
    // A larger native raster fits fewer decoded neighbors. Never evict a more
    // valuable cached image just to reload a less valuable speculative image.
    const rank=i=>{const r=priority.indexOf(i);return r<0?Infinity:r};
    while(resident()+n>budget && cache.size){
      const candidates=[...cache.keys()].filter(i=>i!==target&&(requested===null||rank(i)>rank(requested)));
      if(!candidates.length)break;
      const evict=candidates.reduce((a,b)=>rank(b)>rank(a)?b:a);
      drop(evict)
    }
    return resident()+n<=budget
  }
  function touch(i){const a=cache.get(i);cache.delete(i);cache.set(i,a);return a.img}
  function cancel(job){if(!job.controller.signal.aborted){job.controller.abort();measureLog.aborts++}}
  function invalidate(){
    proxyClear();epoch++;priority=[];failed.clear();clearTimeout(retryTimer);retryTimer=0;posterJob='';clearTimeout(posterRetry);posterRetry=0;posterRetryCount=0;posterRetryKey='';
    for(const job of pending.values())cancel(job);
    for(const key of cache.keys())drop(key)
  }
  function deadline(promise,signal,ms,onLate){
    return new Promise((resolve,reject)=>{
      let done=false,timer;
      function finish(error,value){
        if(done){if(!error&&onLate)onLate(value);return}
        done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);
        error?reject(error):resolve(value)
      }
      const abort=()=>finish(Object.assign(Error('aborted'),{name:'AbortError'}));
      Promise.resolve(promise).then(value=>finish(null,value),error=>finish(error));
      if(signal?.aborted){abort();return}
      signal?.addEventListener('abort',abort,{once:true});
      timer=setTimeout(()=>finish(Object.assign(Error('decode timeout'),{name:'DecodeTimeout'})),ms)
    })
  }
  async function decode(blob,signal){
    if(window.createImageBitmap&&!bitmapDisabled){
      try{return await deadline(Promise.resolve().then(()=>createImageBitmap(blob)),signal,1800,release)}
      catch(error){
        if(signal.aborted)throw error;
        if(error.name==='DecodeTimeout')bitmapDisabled=true;
        /* Some WebKit builds only decode WebP via Image. */
      }
    }
    const img=new Image(),src=URL.createObjectURL(blob);
    try{
      const task=img.decode?(img.src=src,img.decode()):new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=src});
      await deadline(task,signal,2200);
      if(signal.aborted)throw Object.assign(Error('aborted'),{name:'AbortError'});
      return img
    }catch(error){img.removeAttribute('src');throw error}
    finally{img.onload=img.onerror=null;URL.revokeObjectURL(src)}
  }
  function fetchFrame(i){
    if(frames[i]!==1&&avifSupport!==true)return false;
    const [width,height]=dims(theme,aspect,i),size=bytes(theme,aspect,i),version=epoch,url=source(theme,aspect,i);
    if(!room(size,i))return false;
    const controller=new AbortController(),job={i,size,controller,version};
    const started=performance.now();
    const {signal}=controller;
    pending.set(i,job);measureLog.fetches++;sample();
    (async()=>{
      const timer=setTimeout(()=>controller.abort(),9000);
      try{
        const response=await fetch(url,{signal,priority:i===target?'high':'low',cache:'force-cache'});
        if(!response.ok)throw Error('frame '+response.status);
        const blob=await response.blob();
        if(version!==epoch||signal.aborted)return;
        const start=performance.now(),img=await decode(blob,signal);
        record('decode',performance.now()-start);
        if(version!==epoch||signal.aborted){release(img);return}
        if(img.width!==width||img.height!==height){release(img);throw Error('unexpected frame dimensions')}
        pending.delete(i);
        cache.set(i,{img,size});failed.delete(i);
        latency=latency*.72+(performance.now()-started)*.28;
        if(i===target||moving)schedule()
      }catch(error){
        if(version===epoch&&!job.cancelled&&(priority.includes(i)||i===target)){
          measureLog.errors++;
          const count=(failed.get(i)?.count||0)+1;
          // The first missing poster has no usable image to preserve. Keep a longer,
          // still bounded recovery window; normal frame and theme retry limits stay unchanged.
          const initial=posterLive&&posterFailed&&!poster.naturalWidth&&inside&&i===0&&i===target&&theme===root.dataset.theme;
          const max=initial?8:(i===target&&theme!==root.dataset.theme)?2:3;
          const delay=initial?Math.min(640,320*2**(count-1)):320*2**(count-1);
          failed.set(i,{count,due:count>=max?Infinity:performance.now()+delay});
          if(i===target&&count>=max&&theme!==root.dataset.theme){
            theme=root.dataset.theme;invalidate();schedule()
          }
        }
      }finally{
        clearTimeout(timer);
        if(pending.get(i)===job)pending.delete(i);
        sample();pump()
      }
    })();
    return true
  }
  function isCurrent(){return current.index===target&&current.theme===theme&&current.aspect===aspect}
  // The initial frame is only current when a real poster has loaded (or its native load is still pending).
  function readyCurrent(){return isCurrent()&&quality!=='proxy'&&(!posterLive||!posterFailed||!!poster.naturalWidth)}
  function armRetry(){
    clearTimeout(retryTimer);retryTimer=0;
    if(navigator.onLine===false)return;
    const now=performance.now();
    const due=Math.min(Infinity,...priority.map(i=>failed.get(i)?.due??Infinity).filter(t=>t>now));
    if(Number.isFinite(due))retryTimer=setTimeout(()=>{retryTimer=0;schedule()},Math.max(1,due-now+4))
  }
  function pump(){
    if(!context||navigator.onLine===false){armRetry();return}
    if(scrubbing()&&proxyAllowed()&&proxyChoice(target)?.distance<=1){armRetry();return}
    const limit=layout?.small?2:3;
    for(const i of priority){
      if(pending.size>=limit)break;
      if(cache.has(i)||pending.has(i)||(i===target&&readyCurrent()&&!repaint))continue;
      if((failed.get(i)?.due??0)>performance.now())continue;
      if(!fetchFrame(i))break
    }
    armRetry()
  }
  function rasterSize(t,a,i){return dims(t,a,i)} // native pixels; no second resize
  function posterFallback(){
    const wanted=theme,version=epoch,orientation=aspect,key=wanted+orientation;
    if(posterRetryKey!==key){posterRetryKey=key;posterRetryCount=0;clearTimeout(posterRetry);posterRetry=0}
    const same=current.theme===wanted;
    if(same){
      current={theme:wanted,aspect:orientation,index:0};compose();forcePaint=false;
      if(poster.naturalWidth||!posterFailed)return;
    }
    const retryLimit=same?8:3;
    if(posterJob===key||posterRetry||posterRetryCount>=retryLimit||navigator.onLine===false)return;
    posterJob=key;posterRetryCount++;
    const img=new Image();
    let done=false;
    const finish=ok=>{
      if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;
      if(version!==epoch||theme!==wanted||aspect!==orientation)return;
      posterJob='';
      if(ok){
        const src=source(wanted,orientation,0);
        // Change source to a successfully decoded URL. A previously failed native image may require an explicit reload.
        const h=source(wanted,'h',0),v=source(wanted,'v',0);
        const pic=poster.closest('picture'),sourceEl=pic.querySelector('source');
        if(same&&posterFailed){sourceEl.removeAttribute('srcset');poster.removeAttribute('src')}
        sourceEl.srcset=v;poster.src=h;
        posterFailed=false;posterRetryCount=0;
        current={theme:wanted,aspect:orientation,index:0};
        if(root.dataset.theme!==wanted)window.commitOkoshkoTheme(wanted);
        compose();forcePaint=false
      }else if(!same){
        theme=current.theme;posterRetryCount=0;schedule()
      }else if(posterRetryCount<retryLimit){
        posterRetry=setTimeout(()=>{posterRetry=0;schedule()},Math.min(640,320*2**(posterRetryCount-1)))
      }
    };
    const timer=setTimeout(()=>finish(false),4000);
    img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=source(wanted,orientation,0);
    compose();forcePaint=false
  }
  function plan(){
    if(!context){posterFallback();return}
    if(forcePaint){
      compose();const size=rasterSize(current.theme,current.aspect,current.index);
      repaint=!posterLive&&isCurrent()&&(canvas.width!==size[0]||canvas.height!==size[1]);
      forcePaint=false
    }
    const active=moving&&performance.now()-lastMotion<155;
    proxyPump();
    const newBudget=(layout.small?(proxyCache.size?18:30):60)*1048576;
    if(budget!==newBudget){budget=newBudget;room(0)}
    priority=[target];
    const add=i=>{if(i>=0&&i<frames.length&&!priority.includes(i))priority.push(i)};
    if(!staticView&&inside&&p<1&&(p>0||layout.small)){
      // A slow connection cannot service 44 unique images/s. Look ahead by measured
      // request latency and let the existing transfers finish, rather than starving
      // the decoder by cancelling every time the requested scroll position changes.
      const lead=Math.min(18,Math.max(1,Math.round(Math.abs(velocity)*latency)));
      if(active&&lead>=3){
        const ahead=target+direction*lead;
        add(ahead);add(ahead+direction*Math.max(2,Math.round(lead/2)));
        if(priority.length>1&&!layout.small){const next=priority.splice(1,1)[0];priority.unshift(next)}
      }
      const offsets=layout.small?(p===0?[1,2]:[1,-1,2,-2]):[1,-1,2,-2,3,-3,4,5,6];
      for(const offset of offsets)add(target+direction*offset)
      // Bound the priority window to the real decoded memory budget. Do not
      // cycle through more neighbors than can coexist in the cache.
      const frameBytes=bytes(theme,aspect,target);
      const capacity=Math.max(1,Math.floor((budget-(1600*900*4+4))/frameBytes));
      priority=priority.slice(0,capacity);
    }
    // A real discontinuity can discard obsolete transfers. Normal continuous
    // scrolling (including reversal) does not repeatedly abort in-flight work.
    if(!active)for(const job of pending.values()){
      if(!priority.includes(job.i)&&Math.abs(job.i-target)>24){job.cancelled=true;cancel(job)}
    }
    let paintIndex=cache.has(target)?target:null,proxy=null;
    const candidate=proxyAllowed()&&(p>0||!posterLive)?proxyChoice(target):null;
    // While the finger is moving, prefer a ready low-cost raster; on settle the native frame wins.
    if(candidate&&(!readyCurrent()||scrubbing()&&current.index!==target)&&
      (scrubbing()||paintIndex===null)&&
      (candidate.distance<=1||candidate.distance<=12&&candidate.distance<Math.abs(current.index-target))){
      proxy=candidate;paintIndex=candidate.index
    }
    if(paintIndex===null&&active&&!failed.has(target)&&current.theme===theme&&current.aspect===aspect){
      const dir=Math.sign(target-current.index);
      const viable=[...cache.keys()].filter(i=>dir*(i-current.index)>0&&dir*(target-i)>=0&&Math.abs(i-target)<=20);
      if(viable.length)paintIndex=viable.reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b)
    }
    const nextQuality=proxy?'proxy':'native';
    if(paintIndex!==null&&(paintIndex!==current.index||current.theme!==theme||current.aspect!==aspect||quality!==nextQuality||repaint||(posterLive&&posterFailed&&!poster.naturalWidth))){
      const img=proxy?proxy.img:touch(paintIndex);
      const start=performance.now();
      current={theme,aspect,index:paintIndex};
      compose();
      const [width,height]=proxy?proxyDims():rasterSize(theme,aspect,paintIndex);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
      context.imageSmoothingEnabled=true;
      context.imageSmoothingQuality='high';
      if(proxy){context.drawImage(img,(proxy.j%4)*width,Math.floor(proxy.j/4)*height,width,height,0,0,width,height);proxyDraws++}
      else context.drawImage(img,0,0,width,height);
      quality=nextQuality;
      if(posterLive){clearTimeout(posterAlarm);clearTimeout(posterRetry);poster.closest('picture').remove();posterLive=false;canvas.hidden=false}
      if(root.dataset.theme!==theme)window.commitOkoshkoTheme(theme);
      canvas.dataset.frame=frames[paintIndex];canvas.dataset.theme=theme;canvas.dataset.aspect=aspect;
      repaint=false;measureLog.drawn++;record('draw',performance.now()-start)
    }
    sample();pump()
  }
  // Never adjust color or draw type on the render. The macro segment alone fills the viewport.
  function compose(){
    const n=frames[current.index],v=current.aspect==='v';
    const {w,h,barHeight,textBottom}=layout;
    const intro=1-ease((n-18)/38);
    const macro=Math.max(band(n,43,82,158,190),band(n,432,460,485,509));
    const section=band(n,180,206,426,448),blind=ease((n-523)/13);
    const introSpace=barHeight*intro;
    const strip=staticView?(v?45:0):h<480?43:61;
    const view=h-strip-introSpace;
    const a=v?9/16:16/9,wide=w/a;
    let baseHeight,x,y;
    if(v){
      // Camera 9:16 leaves its upper third clear on wide shots. Fit the actual window
      // between the measured CTA and controls, then open up for the section.
      const free=Math.max(80,view-textBottom);
      const first=Math.min(wide*1.10,free/.525);
      const normal=Math.min(wide*1.03,view*(1.03-.07*section));
      baseHeight=first*intro+normal*(1-intro);
      x=w*.495;
      y=(textBottom+free*.50-first*.07)*intro+(view*(.47+.06*section-.04*blind))*(1-intro)
    }else{
      baseHeight=Math.min(view*1.04,wide*1.04,940);
      if(h<=350&&w<=850&&n>=536)baseHeight*=1+0.12*ease((n-536)/49);
      const mid=w/2+Math.min(w*.213,325);
      x=mid-baseHeight*a*.116;
      y=view*.50+baseHeight*.012;
      if(section){x-=Math.min(36,w*.024)*section}
    }
    stage.style.setProperty('--rim-start',(strip+(h<480?32:64))*macro+'px');
    stage.style.setProperty('--rim-end',(strip-3)*macro+'px');
    const fill=Math.max((h-strip),wide);
    const height=baseHeight+(fill-baseHeight)*macro;
    const width=height*a;
    const left=x*(1-macro)+w*.5*macro-width*.5;
    // On entry the rail comes in through the top of the original 16:9 frame.
    const entry=v?0:band(n,500,510,521,534);
    const top=(y*(1-macro)+(h-strip)*.5*macro-height*.5)*(1-entry);
    // Fixed logical geometry on phones: zoom via compositor instead of changing box dimensions each frame.
    if(layout.small){
      const bw=v?810:1600,bh=v?1440:900;
      art.style.width=bw+'px';art.style.height=bh+'px';art.style.transformOrigin='0 0';
      art.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+width/bw+','+height/bh+')';
    }else{
      art.style.width=width+'px';art.style.height=height+'px';art.style.transformOrigin='';
      art.style.transform='translate3d('+left+'px,'+top+'px,0)';
    }
    // Feather only the empty studio perimeter, never the detail in a close-up.
    const rim=(1-macro)*(1-entry)*3;
    const mask='linear-gradient(transparent,black '+rim+'%,black '+(100-rim)+'%,transparent),linear-gradient(90deg,transparent,black '+rim+'%,black '+(100-rim)+'%,transparent)';
    art.style.maskImage=mask;art.style.maskComposite='intersect';
    stage.style.setProperty('--intro',intro.toFixed(4));
    if(actionsBlocked!==(intro<.25)){
      actionsBlocked=intro<.25;actions.inert=actionsBlocked;
      actions.querySelectorAll('a').forEach(el=>el.tabIndex=actionsBlocked?-1:0);
      copy.style.pointerEvents=actionsBlocked?'none':'';
      copy.querySelector('.hero-copy').style.pointerEvents=actionsBlocked?'none':'auto';
    }
    const phase=n<240?['Угловой разрез','Профиль и\nстеклопакет']:n<360?['Устройство окна','Стекло и\nпрофиль']:n<500?['Сборка','Соединение\nдеталей']:['На створках','Алюминиевые\nжалюзи'];
    if(displayedLabel!==phase[0]){
      displayedLabel=phase[0];caption.firstElementChild.textContent=phase[0];
      caption.lastElementChild.textContent=phase[1].replace('\n',v?' ':'\n')
    }else if(v!==layout.lastPortrait)caption.lastElementChild.textContent=phase[1].replace('\n',v?' ':'\n');
    layout.lastPortrait=v;
    caption.style.opacity=String(Math.max(section,blind));
    const message=n<50?'Листайте вниз':n<180?'Приближение':n<240?'Разрез':n<360?'Разборка':n<500?'Сборка':n<536?'Установка':n<585?'Спуск жалюзи':'Окно в сборе';
    if(guide.textContent!==message)guide.textContent=message;
    stage.dataset.frame=n;stage.dataset.aspect=current.aspect;
    return {width,height}
  }
  function measure(){
    const old=layout,oldStatic=staticView;
    const v=shape(),small=v==='v'||innerWidth<=1000||matchMedia('(pointer:coarse)').matches;
    const actualHeight=Math.round(window.visualViewport?.height||innerHeight);
    const stable=old&&innerWidth===old.innerWidth&&Math.abs(old.screenHeight-actualHeight)<150&&small;
    const vh=actualHeight;
    const bh=bar.offsetHeight,nh=nav.offsetHeight;
    staticView=reduced.matches||weak()||!context||avifSupport===false;
    if(v!==aspect||oldStatic!==staticView){invalidate();aspect=v}
    home.classList.toggle('static',staticView);
    const span=staticView?0:stable&&!oldStatic?old.span:filmSetup.travel();
    const h=Math.max(180,vh-nh-(staticView?bh:0));
    // Browser toolbar events often repeat identical dimensions; avoid needless layout writes.
    const measuredText=copy.offsetTop+copy.firstElementChild.offsetHeight;
    if(old&&oldStatic===staticView&&v===aspect&&old.innerWidth===innerWidth&&old.screenHeight===vh&&old.start===bh&&old.h===h&&old.span===span&&old.w===stage.clientWidth&&old.textBottom===measuredText){dirty=false;return}
    home.style.setProperty('--film-height',(vh-nh)+'px');
    root.style.setProperty('--nav-height',nh+'px');
    root.style.setProperty('--bar',bh+'px');
    home.style.height=h+span+'px';
    const w=stage.clientWidth;
    layout={small,w,h,innerWidth,screenHeight:vh,start:bh,barHeight:staticView?0:bh,span,
      textBottom:copy.offsetTop+copy.firstElementChild.offsetHeight};
    budget=(small?(proxyCache.size?18:30):60)*1048576;
    if(old&&oldStatic!==staticView){
      const wasInHero=lastY<=old.start+old.span+old.h-1;
      if(staticView&&wasInHero){
        const anchor=Math.min(lastY,bh);
        suspended={p,anchor};scrollTo({top:anchor,behavior:'instant'})
      }else if(!staticView&&wasInHero){
        const phase=suspended&&Math.abs(lastY-suspended.anchor)<8?suspended.p:0;
        suspended=null;scrollTo({top:bh*Number(phase>0)+phase*span,behavior:'instant'})
      }else{
        suspended=null;
        const delta=bh+span+h-(old.start+old.span+old.h);
        scrollTo({top:Math.max(0,lastY+delta),behavior:'instant'})
      }
    }else if(old&&old.span&&span&&!stable&&(Math.abs(old.span-span)>1||Math.abs(old.start-bh)>1)&&lastY>old.start&&lastY<=old.start+old.span+1){
      scrollTo({top:bh+p*span,behavior:'instant'})
    }
    room(0);dirty=false;forcePaint=true
  }
  function update(){
    raf=0;
    if(dirty)measure();
    const y=scrollY,{span,start,h}=layout;
    const before=p;lastY=y;
    p=span?clamp((y-start)/span):0;
    const next=nearest(p);
    if(p!==before){
      const now=performance.now(),dt=now-lastMotion,step=next-target;
      direction=p>before?1:-1;
      moving=lastMotion>0&&dt<155&&Math.abs(step)<=18;
      velocity=moving?(velocity*.45+step/Math.max(12,dt)*.55):0;
      lastMotion=now;
      clearTimeout(quietTimer);quietTimer=setTimeout(()=>{moving=false;velocity=0;schedule()},160)
    }
    if(next!==target){
      if(failed.get(next)?.due===Infinity)failed.delete(next);
      repaint=false;target=next
    }
    const active=y<=span+start+h-1;
    if(active!==inside||forcePaint)document.body.classList.toggle('show-film',active);
    if(active!==inside){clearTimeout(proxyIdle);proxyIdle=0;if(!active)proxyIdle=setTimeout(()=>{if(!inside)proxyClear()},20000)}
    inside=active;
    if(p!==before||forcePaint)progress.style.transform='scaleX('+p+')';
    if(inside||forcePaint||theme!==root.dataset.theme||!isCurrent())plan();
    if(!inside&&isCurrent()&&cache.size){for(const key of cache.keys())drop(key)}
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(update)}
  function resize(){dirty=true;schedule()}
  function toggle(){
    theme=theme==='dark'?'light':'dark';
    invalidate();repaint=false;schedule()
  }
  window.okoshko={
    toggle,inStage:()=>inside,
    stats:()=>({p,span:layout?.span,start:layout?.start,frame:frames[current.index],target:frames[target],aspect:current.aspect,theme:current.theme,
      wanted:theme,staticView,avifSupport,epoch,inFlight:pending.size,cache:cache.size,budget:(layout?.small?30:60)*1048576,workingBudget:budget,residentBytes:resident(),quality,proxySheets:proxyCache.size,proxyInFlight:proxyJobs.size,proxyBytes:proxyBytes(),proxyPeak,proxyDraws,proxyErrors,totalResidentBytes:resident()+proxyBytes(),totalPeak,...measureLog})
  };
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',resize,{passive:true});
  addEventListener('pageshow',resize);
  window.visualViewport?.addEventListener('resize',resize,{passive:true});
  for(const m of [media,reduced])m.addEventListener?.('change',resize);
  connection?.addEventListener?.('change',resize);
  addEventListener('online',()=>{failed.clear();posterRetryCount=0;clearTimeout(posterRetry);posterRetry=0;resize()});
  addEventListener('offline',()=>{resize()});
  // Resolution can change without a CSS-viewport resize (monitor/DPR changes).
  let resolution,knownDpr=devicePixelRatio||1;
  function watchResolution(){
    if(resolution?.removeEventListener)resolution.removeEventListener('change',watchResolution);
    else resolution?.removeListener?.(watchResolution);
    knownDpr=devicePixelRatio||1;
    resolution=matchMedia('(resolution: '+knownDpr+'dppx)');
    if(resolution.addEventListener)resolution.addEventListener('change',watchResolution);
    else resolution.addListener?.(watchResolution);
    resize()
  }
  watchResolution();
  // Some browser/monitor combinations do not fire a resolution media event.
  setInterval(()=>{if(!document.hidden&&(devicePixelRatio||1)!==knownDpr)watchResolution()},120);
  if(window.ResizeObserver){
    const observer=new ResizeObserver(resize);
    for(const el of [nav,bar,copy.firstElementChild])observer.observe(el)
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resize();else proxyClear()});
  poster.addEventListener('error',()=>{if(posterLive){posterFailed=true;schedule()}});
  poster.addEventListener('load',()=>{if(posterLive){posterFailed=false;posterRetryCount=0;clearTimeout(posterAlarm);schedule()}});
  if(!poster.naturalWidth)posterAlarm=setTimeout(()=>{if(posterLive&&!poster.naturalWidth){posterFailed=true;schedule()}},1500);
  update()
})();
