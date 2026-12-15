/* One native scroll timeline. Only a decoded frame may change the visible composition. */
(()=>{
  'use strict';
  const $=s=>document.querySelector(s),root=document.documentElement;
  const home=$('#home'),stage=$('.film-stage'),art=$('.film-art'),poster=$('.film-poster');
  const canvas=art.querySelector('canvas');
  let context=null;
  try{context=canvas.getContext('2d',{alpha:false,desynchronized:new URLSearchParams(location.search).get('hq-latency')==='low'})}catch{/* Static poster is always available. */}
  const copy=$('.film-copy'),actions=$('.hero-actions'),caption=$('.film-caption'),guide=$('.film-guide span');
  const bar=$('.topbar'),nav=$('#header'),progress=$('.film-line i');
  const media=matchMedia(filmSetup.media),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  const field=document.createElement('div');field.className='film-field';
  art.before(field);field.append(art);
  const frames=filmSetup.frames,clamp=x=>Math.max(0,Math.min(1,x));
  const hq=window.OkoshkoHQ,legacyReducedQuality=false;
  const settings=new URLSearchParams(location.search),smoothScrub=settings.get('hq-scrub')!=='direct',stepMask=settings.get('hq-mask')==='step',optimized=settings.get('hq-opt')!=='off';
  const mainOptimized=settings.get('hq-main')!=='control';
  const adaptiveBoot=settings.get('hq-bootplan')!=='control';
  const phaseWarm=settings.get('hq-phase')==='warm';
  const compactCount=0; // Sparse-pack experiment is not shipped.
  const compactBridge=settings.get('hq-compact-bridge')==='on';
  const prefixPolicy=settings.get('hq-prefix')||'settled';
  const prefixMode=['auto','settled'].includes(prefixPolicy)&&!compactCount&&!['visual','control'].includes(settings.get('hq-bootorder'));
  let prefixCuts=0;
  const progressTimeout=settings.get('hq-boot-timeout')!=='fixed';
  const urgentBoot=settings.get('hq-urgent')!=='off';
  const coordinatedBridge=settings.get('hq-bridge')==='coordinated'||settings.get('hq-bridge')!=='off'&&settings.get('hq-pipeline')!=='control'&&mainOptimized;
  let visualP=0,visualTick=0,visualStarted=false,scrollGoalChanged=0;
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
  let theme=root.dataset.theme,aspect=shape(),epoch=0,raf=0,dirty=true,forcePaint=true,pageParked=false;
  let current={theme,aspect,index:0},target=0,direction=1,p=0,inside=true,staticView=false;
  let layout=null,priority=[],budget=0,displayedLabel='',lastY=0,posterLive=true;
  const cache=new Map(),pending=new Map(),failed=new Map();
  let retryTimer=0,quietTimer=0,posterJob='',repaint=false,latency=30;
  let velocity=0,lastMotion=0,moving=false,quality='poster',actionsBlocked=null;
  const proxyCache=new Map(),proxyJobs=new Map(),proxyFailures=new Map();
  // Quality atlas: every source frame, 960x540 or 540x960, with a bounded rolling cache.
  // The tiny complete timeline is an independent fallback while a detail page is in flight.
  const fluidMode=new URLSearchParams(location.search).get('fluid')||'auto';
  const detailCache=new Map(),detailFailures=new Map();
  const detailBytes=960*540*4*12;
  let detailJob=null,detailCount=0,detailErrors=0,detailRetry=0;
  const detailDims=()=>aspect==='v'?[540,960,4,3]:[960,540,3,4];
  const detailLimit=()=>preferExactLow?(layout?.small?1:2):(layout?.small?2:3);
  const detailEnabled=()=>fluidMode!=='coarse'&&fluidMode!=='nativepack'&&proxyAllowed()&&proxyCache.size>0&&fullLowReady();
  // Pack contains the byte-identical original AVIF/WebP files, not another lossy encode.
  // The complete compressed track costs <2 MiB; decoded rasters still obey the native cache budget.
  let nativePack=null,packJob=null,packFailures=0,packRetry=0,packHits=0,packDecodeAvg=12;
  const packEnabled=()=>!['coarse','detail'].includes(fluidMode)&&proxyAllowed()&&fullLowReady();
  function packClear(){
    if(packJob){packJob.abort();packJob=null}
    clearTimeout(packRetry);packRetry=0;nativePack=null;packFailures=0;packDecodeAvg=12
  }
  function packedAvailable(i){const a=nativePack;return !!(a&&a.tag===theme+'-'+aspect&&a.offsets&&a.offsets[i+1]<=a.received)}
  function packedBlob(i){
    const pack=nativePack;
    if(!packedAvailable(i))return null;
    return new Blob([pack.data.subarray(pack.offsets[i],pack.offsets[i+1])],{type:frames[i]===1?'image/webp':'image/avif'})
  }
  function nativePackPump(){
    if(!packEnabled()||navigator.onLine===false||packJob||nativePack?.complete||packFailures>=2||!proxyCache.size||preferExactLow&&scrubbing())return;
    if(proxyCache.size<4&&(connection?.effectiveType==='3g'||connection?.downlink<2))return;
    const controller=new AbortController(),generation=proxyGeneration,tag=theme+'-'+aspect;
    packJob=controller;const signal=controller.signal;
    (async()=>{
      const timer=setTimeout(()=>controller.abort(),18000);
      try{
        const res=await fetch('frames/native-v1/'+tag+'.bin',{signal,cache:'force-cache',priority:'low'});
        if(!res.ok)throw Error('native pack '+res.status);
        const encoding=res.headers.get('content-encoding');const expected=encoding&&encoding!=='identity'?0:Number(res.headers.get('content-length')||0),max=4*1024*1024,header=8+frames.length*4;
        if(expected>max||expected&&expected<header)throw Error('native pack size');
        const pack={tag,data:new Uint8Array(expected||max),offsets:null,received:0,complete:false};
        if(generation!==proxyGeneration||signal.aborted)return;
        nativePack=pack;
        const validate=()=>{
          if(pack.offsets||pack.received<header)return;
          const v=new DataView(pack.data.buffer);
          if(String.fromCharCode(...pack.data.subarray(0,4))!=='OKP1'||v.getUint32(4,true)!==frames.length)throw Error('pack signature');
          const o=[header];for(let i=0;i<frames.length;i++){const n=v.getUint32(8+4*i,true);if(n<32||n>512*1024)throw Error('pack image size');o.push(o[i]+n)}
          if(o.at(-1)>pack.data.length||expected&&o.at(-1)!==expected)throw Error('pack length');pack.offsets=o
        };
        if(res.body?.getReader){
          const reader=res.body.getReader();
          try{while(true){
            const q=await reader.read();if(q.done)break;
            if(signal.aborted||generation!==proxyGeneration)return;
            if(pack.received+q.value.length>pack.data.length)throw Error('pack overflow');
            pack.data.set(q.value,pack.received);pack.received+=q.value.length;validate();
          }}finally{reader.releaseLock()}
        }else{const b=new Uint8Array(await res.arrayBuffer());if(b.length>pack.data.length)throw Error('pack overflow');pack.data.set(b);pack.received=b.length;validate()}
        if(generation!==proxyGeneration||signal.aborted)return;
        if(!pack.offsets||pack.offsets.at(-1)!==pack.received)throw Error('truncated pack');
        pack.complete=true;packFailures=0;schedule()
      }catch(e){
        if(generation===proxyGeneration){nativePack=null;packFailures++;clearTimeout(packRetry);if(packFailures<2)packRetry=setTimeout(nativePackPump,1200)}
      }finally{clearTimeout(timer);if(packJob===controller)packJob=null}
    })()
  }
  function detailClear(){
    clearTimeout(detailRetry);detailRetry=0;
    if(detailJob){detailJob.controller.abort();detailJob=null}
    for(const img of detailCache.values())release(img);
    detailCache.clear();detailFailures.clear()
  }
  function detailChoice(i){
    const sheet=Math.floor(i/12),img=detailCache.get(sheet);if(!img)return null;
    return {img,index:i,j:i%12,distance:0,detail:true}
  }
  function detailPump(){
    if(!detailEnabled()||navigator.onLine===false||detailJob)return;
    const page=Math.floor(target/12),offset=target%12;
    const next=page+direction,prev=page-direction;
    const order=[page,next,prev].filter(i=>i>=0&&i<Math.ceil(frames.length/12));
    const now=performance.now();
    const sheet=order.find(i=>!detailCache.has(i)&&(detailFailures.get(i)?.count||0)<2&&(detailFailures.get(i)?.due||0)<=now);
    if(sheet===undefined)return;
    // Do not sacrifice the currently displayed detail page for speculation.
    if(detailCache.size>=detailLimit()){
      const displayPage=Math.floor(current.index/12);
      if(detailLimit()===1&&sheet!==page)return;
      const keys=[...detailCache.keys()].filter(k=>k!==page&&(sheet===page||k!==displayPage));
      if(!keys.length)return;
      const worst=keys.reduce((a,b)=>Math.abs(b-page)>Math.abs(a-page)?b:a);
      if(sheet!==page&&Math.abs(worst-page)<=Math.abs(sheet-page)&&worst!==prev)return;
      release(detailCache.get(worst));detailCache.delete(worst)
    }
    const controller=new AbortController(),generation=proxyGeneration,tag=theme+'-'+aspect;
    const job={controller,sheet};detailJob=job;
    const [w,h,cols,rows]=detailDims();totalPeak=Math.max(totalPeak,resident()+proxyBytes());
    (async()=>{
      const timer=setTimeout(()=>controller.abort(),10000);
      try{
        const r=await fetch('frames/fluid-v1/'+tag+'-'+sheet+'.webp',{signal:controller.signal,cache:'force-cache',priority:sheet===page?'high':'low'});
        if(!r.ok)throw Error('detail '+r.status);
        const img=await decode(await r.blob(),controller.signal);
        if(controller.signal.aborted||generation!==proxyGeneration){release(img);return}
        if(img.width!==w*cols||img.height!==h*rows){release(img);throw Error('detail dimensions')}
        detailCache.set(sheet,img);detailFailures.delete(sheet);schedule()
      }catch(e){
        if(generation===proxyGeneration&&!controller.signal.aborted){
          detailErrors++;const count=(detailFailures.get(sheet)?.count||0)+1;detailFailures.set(sheet,{count,due:performance.now()+1000});
          clearTimeout(detailRetry);detailRetry=setTimeout(()=>{detailRetry=0;detailPump()},1100)
        }
      }finally{
        clearTimeout(timer);if(detailJob===job)detailJob=null;
        if(generation===proxyGeneration&&detailCache.has(Math.floor(target/12)))detailPump()
      }
    })()
  }
  const proxyIndices=Array.from({length:75},(_,i)=>2*i).concat(149);
  const oddIndices=Array.from({length:74},(_,i)=>2*i+1);
  const canFullLow=()=>!(navigator.deviceMemory&&navigator.deviceMemory<=2);
  let preferExactLow=false,slowVotes=0,measuredKbps=0;
  const evenCount=()=>[0,1,2,3].filter(k=>proxyCache.has(k)).length;
  const oddCount=()=>[4,5,6,7].filter(k=>proxyCache.has(k)).length;
  const settledPage=k=>proxyCache.has(k)||(proxyFailures.get(k)?.count||0)>=2;
  const baseReady=()=>[0,1,2,3].every(settledPage);
  const fullLowReady=()=>!preferExactLow||[4,5,6,7].every(settledPage);
  let proxyGeneration=0,proxyIdle=0,proxyRetry=0,proxyDraws=0,proxyPeak=0,proxyErrors=0,totalPeak=0;
  const proxyDims=()=>aspect==='v'?[324,576]:[576,324];
  const scrubbing=()=>lastMotion>0&&performance.now()-lastMotion<160;
  function proxyBytes(){return (proxyCache.size+proxyJobs.size)*324*576*4*20+(detailCache.size+Number(!!detailJob))*detailBytes+(nativePack?.data.byteLength||0)}
  function proxyClear(){
    if(filmSetup.firstProxy){filmSetup.firstProxy.controller.abort();filmSetup.firstProxy=null}
    detailClear();packClear();proxyGeneration++;clearTimeout(proxyRetry);proxyRetry=0;clearTimeout(proxyIdle);proxyIdle=0;
    for(const job of proxyJobs.values())job.abort();proxyJobs.clear();
    for(const img of proxyCache.values())release(img);proxyCache.clear();proxyFailures.clear()
  }
  function proxyAllowed(){return !!(legacyReducedQuality&&layout&&inside&&!staticView&&context&&avifSupport===true&&!document.hidden&&!weak())}
  function proxyChoice(i){
    if(!layout||staticView)return null;
    let best=null;
    for(const [sheet,img] of proxyCache){
      for(let j=0;j<19;j++){
        const index=sheet<4?proxyIndices[sheet*19+j]:oddIndices[(sheet-4)*19+j];if(index===undefined)break;
        const d=Math.abs(i-index);
        if(!best||d<best.distance||(d===best.distance&&direction*(index-best.index)>0))best={img,index,j,distance:d}
      }
    }
    return best
  }
  function proxyPump(){
    if(!proxyAllowed()||navigator.onLine===false||(!p&&posterLive&&!poster.complete))return;
    const nearestSlot=Math.min(75,Math.round(target/2)),chunk=Math.min(3,Math.floor(nearestSlot/19));
    const mainOrder=[...new Set([chunk,0,Math.min(3,chunk+1),Math.max(0,chunk-1),1,2,3])];
    const order=preferExactLow&&baseReady()?[...mainOrder,...mainOrder.map(x=>x+4)]:mainOrder;
    const limit=proxyCache.size||chunk!==0?2:1;
    for(const sheet of order){
      if(proxyJobs.size>=limit)break;
      const fail=proxyFailures.get(sheet);
      if(proxyCache.has(sheet)||proxyJobs.has(sheet)||fail?.count>=2||fail?.due>performance.now())continue;
      const controller=new AbortController(),version=proxyGeneration,tag=theme+'-'+aspect,started=performance.now();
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
            const response=await fetch((sheet<4?'frames/proxy-v1/':'frames/proxy-odd-v1/')+tag+'-'+(sheet%4)+'.webp',{signal:controller.signal,cache:'force-cache',priority:sheet===chunk?'high':'low'});
            if(!response.ok)throw Error('proxy '+response.status);
            blob=await response.blob();
          }
          if(sheet<4&&!preferExactLow&&canFullLow()){
            const address=new URL('frames/proxy-v1/'+tag+'-'+sheet+'.webp',location.href).href;
            const timing=performance.getEntriesByName(address,'resource').at(-1);
            const transferMs=timing?timing.responseEnd-timing.responseStart:0;
            if(timing&&timing.transferSize>0&&timing.encodedBodySize>30000&&transferMs>65){
              measuredKbps=timing.encodedBodySize*8/transferMs;
              if(measuredKbps<3600)slowVotes++;else slowVotes=Math.max(0,slowVotes-1);
            }
            if(slowVotes>=2){preferExactLow=true;detailClear();packClear()}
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
  const measureLog={decode:[],draw:[],peakBytes:0,peakJobs:0,fetches:0,aborts:0,errors:0,closed:0,drawn:0,urgentFetches:0,backgroundParks:0};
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
  function hqBytes(){return ((hq?.cache.size||0)+(hq?.history.size||0)+Number(!!hq?.snapshotJob))*(hq?.meta?.width||0)*(hq?.meta?.height||0)*4+(hq?.meta?.bytes||0)+(boot?.data?.byteLength||0)}
  function sample(){
    measureLog.peakBytes=Math.max(measureLog.peakBytes,resident());
    measureLog.peakJobs=Math.max(measureLog.peakJobs,pending.size);totalPeak=Math.max(totalPeak,resident()+proxyBytes()+hqBytes())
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
    resetBoot();hq?.stop();proxyClear();epoch++;priority=[];failed.clear();clearTimeout(retryTimer);retryTimer=0;posterJob='';clearTimeout(posterRetry);posterRetry=0;posterRetryCount=0;posterRetryKey='';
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
  // The startup bridge packages the existing originals without re-encoding.
  // Never send a lower-resolution proxy. HQ always retains its complete timeline.
  let boot=null,bootFailures=0,bootBytes=0,bootHits=0,bootTimeouts=0,bootFailureReason='';
  function resetBoot(){boot?.controller.abort();boot=null;bootFailures=0;bootFailureReason=''}
  function bootAvailable(i){return !!(boot?.index&&boot.index[i][1]>0&&boot.index[i][0]+boot.index[i][1]<=boot.received)}
  function bootBlob(i){if(!bootAvailable(i))return null;const [o,n]=boot.index[i];return new Blob([boot.data.subarray(o,o+n)],{type:frames[i]===1?'image/webp':'image/avif'})}
  function bootPump(){
    if(document.hidden||pageParked||!bootMode()||!inside||staticView||avifSupport!==true||navigator.onLine===false||boot||bootFailures||hq?.worker)return;
    const controller=new AbortController(),tag=theme+'-'+aspect,version=epoch,header=8+8*frames.length;
    const job=boot={controller,tag,version,index:null,data:null,received:0,complete:false,compact:compactCount,readyAt:null,firstByteAt:null,firstBytes:0,rate:0,coverage:0,ordered:null,reader:null,cut:null,plan:150};let timer,idleTimer;
    const timeout=reason=>{if(boot===job&&!job.complete&&!controller.signal.aborted){bootTimeouts++;bootFailureReason=reason;controller.abort()}};
    const touch=()=>{if(progressTimeout){clearTimeout(idleTimer);idleTimer=setTimeout(()=>timeout('no progress'),6500)}};
    (async()=>{try{
      timer=setTimeout(()=>timeout('total time limit'),progressTimeout?45000:13000);touch();
      const r=await fetch('frames/'+(job.compact?'boot-compact'+job.compact:settings.get('hq-bootorder')==='visual'?'boot-visual':settings.get('hq-bootorder')==='control'?'boot-p921':'boot-p922')+'/'+tag+'.bin',{signal:controller.signal,cache:'force-cache',priority:'high'});
      if(!r.ok)throw Error('bootstrap '+r.status);touch();
      // Fetch exposes decompressed bytes; Content-Length may describe the encoded wire body.
      const encoding=r.headers.get('content-encoding'),expected=encoding&&encoding!=='identity'?0:Number(r.headers.get('content-length')||0),max=3*1024*1024;
      if(!Number.isSafeInteger(expected)||expected<0||expected>max||expected&&expected<header)throw Error('bootstrap size');
      job.data=new Uint8Array(expected||max);
      const accept=b=>{
        if(job.received+b.length>job.data.length)throw Error('bootstrap overflow');
        job.data.set(b,job.received);job.received+=b.length;bootBytes+=b.length;if(b.length){
          touch();const now=performance.now();
          if(job.firstByteAt===null){job.firstByteAt=now;job.firstBytes=job.received}
          else if(now-job.firstByteAt>=300)job.rate=(job.received-job.firstBytes)*1000/(now-job.firstByteAt)
        }
        if(!job.index&&job.received>=header){
          const v=new DataView(job.data.buffer);if(String.fromCharCode(...job.data.subarray(0,4))!==(job.compact?'OKS1':'OKB1')||v.getUint32(4,true)!==frames.length)throw Error('bootstrap signature');
          const ix=[];for(let i=0;i<frames.length;i++){const o=v.getUint32(8+8*i,true),n=v.getUint32(12+8*i,true);if(job.compact&&o===0&&n===0){ix.push([0,0]);continue}if(o<header||n<32||n>512*1024||o+n>job.data.length)throw Error('bootstrap index');ix.push([o,n])}
          const present=ix.filter(x=>x[1]>0);if(present.length!==(job.compact||frames.length)||!ix[0][1]||!ix.at(-1)[1])throw Error('bootstrap coverage');
          let end=header;for(const [o,n] of present.sort((a,b)=>a[0]-b[0])){if(o!==end)throw Error('bootstrap gap');end+=n}if(expected&&end!==expected)throw Error('bootstrap length');job.end=end;job.index=ix;job.ordered=present
        }
        if(job.ordered)while(job.coverage<job.ordered.length&&job.ordered[job.coverage][0]+job.ordered[job.coverage][1]<=job.received)job.coverage++;
        schedule()
      };
      if(r.body){const reader=r.body.getReader();job.reader=reader;try{while(true){const q=await reader.read();if(version!==epoch||boot!==job)return;if(controller.signal.aborted)throw Error('bootstrap aborted');if(q.done||job.cut)break;accept(q.value)}}finally{job.reader=null;reader.releaseLock()}}
      else {const b=new Uint8Array(await r.arrayBuffer());if(version!==epoch||boot!==job)return;if(controller.signal.aborted)throw Error('bootstrap aborted');accept(b)}
      if(version!==epoch||boot!==job||controller.signal.aborted)return;
      if(!job.index||(!job.cut&&job.received!==job.end)||job.cut&&(job.coverage<job.cut.minimum||job.received>=job.end))throw Error('bootstrap truncated');
      if(job.cut){prefixCuts++;job.data=job.data.slice(0,job.received)}
      job.complete=true;job.readyAt=performance.now();bootFailureReason='';schedule()
    }catch(e){if(version===epoch&&boot===job){bootFailures++;bootFailureReason=bootFailureReason||String(e?.message||e).slice(0,120);boot=null;schedule()}}
    finally{clearTimeout(timer);clearTimeout(idleTimer)}})()
  }
  function adaptivePrefix(){
    const job=boot;
    if(!prefixMode||!job?.reader||!job.index||job.complete||job.cut||job.received>=job.end||!inside||staticView||pageParked||document.hidden||job.tag!==theme+'-'+aspect||!job.rate||job.coverage<18)return;
    // Use observed transfer rate, not a model name or an optimistic network hint.
    // First 48/80 complete originals in the existing pack span the whole timeline.
    job.plan=job.rate<=400000?48:job.rate<=800000?80:150;
    if(job.plan===150)return;
    // In the settled policy, don't trade the coverage of an ongoing swipe for
    // earlier video. Only a deliberate stop inside the animation authorizes a cut.
    if(prefixPolicy==='settled'&&(p<=0||performance.now()-lastMotion<155))return;
    if(!job.warmAttempted&&!hq?.worker){
      job.warmAttempted=true;hq?.start(theme,aspect,true)
    }
    // Never cut an ordinary response on a guess: a same-generation, configured
    // held decoder must have confirmed metadata, and the full anchor prefix must exist.
    if(!hq?.held||!hq.meta||hq.tag!==job.tag||job.coverage<job.plan)return;
    job.cut={minimum:job.plan,coverage:job.coverage,bytes:job.received,rate:Math.round(job.rate),at:performance.now()};
    job.reader.cancel('adaptive HQ handoff').catch(()=>{})
  }
  function bootMode(){return !!hq?.bootstrapFor(aspect)}
  function bootWaiting(){return bootMode()&&navigator.onLine!==false&&avifSupport!==false&&!bootFailures&&!boot?.complete&&inside&&!staticView}
  // One exact original may bypass the pack after a deliberate seek settles.
  // Do not create competing requests during a continuous swipe.
  // Keep the exact original anchors useful until HQ bytes have arrived.
  // During motion avoid making the HQ transfer compete with speculative AVIF requests.
  function anchorBridge(){return !!((compactBridge&&boot?.compact||prefixMode&&boot?.cut)&&boot.complete&&hq?.worker&&!hq.downloaded&&inside&&!staticView&&!document.hidden&&!pageParked&&p>0)}
  function anchorMotion(){return anchorBridge()&&performance.now()-lastMotion<155}
  function urgentTarget(i){return urgentBoot&&i===target&&p>0&&inside&&!document.hidden&&bootWaiting()&&!bootAvailable(i)&&performance.now()-lastMotion>=155&&!cache.has(i)&&!readyCurrent()}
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
        let blob=bootBlob(i);if(blob)bootHits++;else blob=packedBlob(i);const fromPack=!!blob;
        if(blob)packHits++;else{if(urgentTarget(i))measureLog.urgentFetches++;const response=await fetch(url,{signal,priority:i===target?'high':'low',cache:'force-cache'});if(!response.ok)throw Error('frame '+response.status);blob=await response.blob()}
        if(version!==epoch||signal.aborted)return;
        const start=performance.now(),img=await decode(blob,signal);
        const decodedMs=performance.now()-start;record('decode',decodedMs);if(fromPack)packDecodeAvg=packDecodeAvg*.82+decodedMs*.18;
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
  function readyCurrent(){return isCurrent()&&(quality==='native'||quality==='poster')&&(!posterLive||!posterFailed||!!poster.naturalWidth)}
  function armRetry(){
    clearTimeout(retryTimer);retryTimer=0;
    if(navigator.onLine===false)return;
    const now=performance.now();
    const due=Math.min(Infinity,...priority.map(i=>failed.get(i)?.due??Infinity).filter(t=>t>now));
    if(Number.isFinite(due))retryTimer=setTimeout(()=>{retryTimer=0;schedule()},Math.max(1,due-now+4))
  }
  function pump(){
    if(document.hidden||pageParked)return;
    if(!context||navigator.onLine===false){armRetry();return}
    const canNative=!!(packEnabled()&&nativePack?.offsets&&packDecodeAvg<(layout.small?28:37));
    const movingNow=scrubbing()&&proxyAllowed()&&(detailChoice(target)||proxyChoice(target))?.distance<=1;
    if(movingNow&&!canNative){armRetry();return}
    const limit=mainOptimized&&hq?.worker&&!hq.cache.size&&!hq.downloaded&&posterLive&&!posterFailed?1:canNative&&!layout.small?2:proxyCache.size?1:layout?.small?2:3;
    for(const i of priority){
      if(pending.size>=limit)break;
      if(cache.has(i)||pending.has(i)||(i===target&&readyCurrent()&&!repaint))continue;
      if(movingNow&&!packedAvailable(i))continue;
      if((failed.get(i)?.due??0)>performance.now())continue;
      if(bootWaiting()&&!bootAvailable(i)&&!urgentTarget(i))continue;
      if(anchorBridge()&&!bootAvailable(i)&&(anchorMotion()||i!==target))continue;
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
      posterJob='';if(pageParked||document.hidden)return;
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
  function paintHQ(f){
    if(!f||!f.image)return false;
    if(p===0&&posterLive&&!posterFailed&&poster.naturalWidth&&current.theme===theme&&current.aspect===aspect&&hq?.meta?.tier!=='retina')return true;
    if(current.n===f.n&&current.theme===theme&&current.aspect===aspect&&quality==='hq'&&!repaint&&canvas.width===f.width&&canvas.height===f.height)return true;
    const start=performance.now();
    try{
      if(canvas.width!==f.width||canvas.height!==f.height){canvas.width=f.width;canvas.height=f.height}
      context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
      context.drawImage(f.image,0,0,f.width,f.height);
    }catch(e){hq?.fail('canvas draw: '+e.message);return false}
    current={theme,aspect,index:nearest((f.n-1)/599),n:f.n};compose();quality='hq';
    if(posterLive){clearTimeout(posterAlarm);clearTimeout(posterRetry);poster.closest('picture').remove();posterLive=false;canvas.hidden=false}
    if(root.dataset.theme!==theme)window.commitOkoshkoTheme(theme);
    canvas.dataset.frame=f.n;canvas.dataset.theme=theme;canvas.dataset.aspect=aspect;
    hq?.presented(f.index,f.history===true);repaint=false;measureLog.drawn++;const drawMs=performance.now()-start;record('draw',drawMs);if(!f.history)hq?.observeDraw(drawMs);sample();return true
  }
  function trimBridge(center){
    priority=[];
    if(anchorMotion()){
      // Keep already decoded anchors, no new speculative network requests.
      priority=[];for(const job of pending.values())if(!bootAvailable(job.i)){job.cancelled=true;cancel(job)}return
    }
    if(!coordinatedBridge||hq?.downloaded){for(const job of pending.values()){job.cancelled=true;cancel(job)}for(const key of cache.keys())drop(key);return}
    // Keep at most one useful nearby still and one already-started nearby job.
    // Do not start a speculative replacement while the HQ image is sufficient.
    const near=[...cache.keys()].filter(i=>Math.abs(i-center)<=2).sort((a,b)=>Math.abs(a-center)-Math.abs(b-center));
    for(const key of cache.keys())if(key!==near[0])drop(key);
    const keep=[...pending.values()].filter(j=>!j.controller.signal.aborted&&Math.abs(j.i-center)<=2).sort((a,b)=>Math.abs(a.i-center)-Math.abs(b.i-center))[0];
    for(const job of pending.values())if(job!==keep){job.cancelled=true;cancel(job)}
  }
  function plan(){
    if(document.hidden||pageParked)return;
    if(!context){posterFallback();return}
    if(forcePaint){
      compose();const size=quality==='hq'&&hq?.meta&&hq.tag===current.theme+'-'+current.aspect?[hq.meta.width,hq.meta.height]:rasterSize(current.theme,current.aspect,current.index);
      repaint=!posterLive&&isCurrent()&&(canvas.width!==size[0]||canvas.height!==size[1]);
      forcePaint=false
    }
    const active=moving&&performance.now()-lastMotion<155;
    if(!bootMode()&&boot&&!boot.complete)resetBoot();bootPump();adaptivePrefix();
    // Metadata and decoder setup can overlap the last part of the original
    // image pack; the worker is forbidden to fetch video until released.
    if(phaseWarm&&bootWaiting()&&boot?.index&&!boot.warmAttempted&&boot.received>=boot.end*.72&&p>.02&&!hq?.worker){
      boot.warmAttempted=true;hq?.start(theme,aspect,true)
    }
    if(!bootWaiting()&&!legacyReducedQuality&&!staticView&&inside&&!document.hidden&&hq?.start(theme,aspect)){
      const frame=hq.seek(visualP,direction),goal=1+599*visualP;
      const same=current.theme===theme&&current.aspect===aspect;
      const distance=same?Math.abs((current.n??frames[current.index])-goal):Infinity;
      // If a video GOP is still in flight, use only an original full-size AVIF.
      // Never magnify a small atlas; keep the best available full-resolution image.
      const stillIndex=nearest(visualP),stillDistance=Math.abs(frames[stillIndex]-goal);
      const error=frame?Math.abs(frame.n-goal):Infinity;
      const accept=frame&&(frame.exact||error<=Math.min(frame.anchor&&active?90:7,distance+0.1)&&(!cache.has(stillIndex)||error<=stillDistance+1));
      if(accept&&paintHQ(frame)){
        // A sparse full-size keyframe is a useful bridge, but never block exact
        // stills when the user has stopped or the nearest key is too far.
        if(!frame.anchor||error<=7||(active&&error<=28)){
          trimBridge(stillIndex);return
        }
      }
      if(same&&distance<=6&&quality==='hq'){if(coordinatedBridge)trimBridge(stillIndex);return;}
      target=stillIndex;
      // The visible real poster is already exact. Give the first video packets a
      // bounded head start instead of competing with invisible speculative stills.
      if(mainOptimized&&p===0&&posterLive&&!posterFailed&&current.theme===theme&&current.aspect===aspect&&performance.now()-hq.startedAt<900){
        priority=[];return
      }
    }
    if(legacyReducedQuality){proxyPump();detailPump();nativePackPump()}
    const newBudget=(layout.small?(proxyCache.size?18:30):(proxyCache.size?30:60))*1048576;
    if(budget!==newBudget){budget=newBudget;room(0)}
    priority=[target];
    const add=i=>{if(i>=0&&i<frames.length&&!priority.includes(i))priority.push(i)};
    if(!staticView&&inside&&p<1&&(p>0||!proxyCache.size)){
      // A slow connection cannot service 44 unique images/s. Look ahead by measured
      // request latency and let the existing transfers finish, rather than starving
      // the decoder by cancelling every time the requested scroll position changes.
      const lead=Math.min(18,Math.max(1,Math.round(Math.abs(velocity)*latency)));
      if(active&&lead>=3){
        const ahead=target+direction*lead;
        add(ahead);add(ahead+direction*Math.max(2,Math.round(lead/2)));
        // Exact target always precedes speculative look-ahead.
      }
      const offsets=layout.small?(p===0?[1,2]:[1,-1,2,-2]):[1,-1,2,-2,3,-3,4,5,6];
      for(const offset of offsets)add(target+direction*offset)
      // Bound the priority window to the real decoded memory budget. Do not
      // cycle through more neighbors than can coexist in the cache.
      const frameBytes=bytes(theme,aspect,target);
      const capacity=Math.max(1,Math.floor((budget-(1600*900*4+4))/frameBytes));
      priority=priority.slice(0,optimized&&hq?.worker&&hq.meta&&!hq.downloaded?Math.min(capacity,coordinatedBridge&&hq.cache.size?1:2):capacity);
    }
    if((bootWaiting()||anchorBridge())&&boot?.index){
      const available=frames.map((_,i)=>i).filter(bootAvailable);
      if(!adaptiveBoot){
        available.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target));
        priority=[target,...available.filter(i=>i!==target).slice(0,2)].filter(i=>bootAvailable(i))
      }else{
        const goal=1+599*p,rank=(i,n)=>Math.abs(frames[i]-n);
        const best=(n,list)=>list.reduce((a,b)=>a===undefined||rank(b,n)<rank(a,n)?b:a,undefined);
        const usable=available.filter(i=>!(i===0&&posterLive&&!posterFailed&&poster.naturalWidth));
        const first=best(goal,usable);
        const look=active?Math.min(18,Math.max(3,Math.abs(velocity)*Math.max(24,Math.min(70,packDecodeAvg*2))*4)):0;
        const ahead=best(goal+direction*look,usable.filter(i=>i!==first));
        const behind=best(goal-direction*8,usable.filter(i=>i!==first&&i!==ahead));
        priority=[...new Set([...((urgentTarget(target)||anchorBridge()&&!anchorMotion())?[target]:[]),first,ahead,behind,...usable.sort((a,b)=>rank(a,goal)-rank(b,goal))].filter(Number.isInteger))].slice(0,4)
      }
    }
    // A real discontinuity can discard obsolete transfers. Normal continuous
    // scrolling (including reversal) does not repeatedly abort in-flight work.
    if(!active)for(const job of pending.values()){
      if(!priority.includes(job.i)&&Math.abs(job.i-target)>24){job.cancelled=true;cancel(job)}
    }
    let paintIndex=cache.has(target)?target:null,proxy=null;
    const candidate=proxyAllowed()&&(p>0||!posterLive)?(detailChoice(target)||proxyChoice(target)):null;
    // While the finger is moving, prefer a ready low-cost raster; on settle the native frame wins.
    if(candidate&&(!readyCurrent()||scrubbing()&&current.index!==target)&&
      paintIndex===null&&
      (candidate.distance<=1||candidate.distance<=12&&candidate.distance<Math.abs(current.index-target))){
      proxy=candidate;paintIndex=candidate.index
    }
    if(paintIndex===null&&active&&!failed.has(target)&&current.theme===theme&&current.aspect===aspect){
      const dir=Math.sign(target-current.index);
      const viable=[...cache.keys()].filter(i=>dir*(i-current.index)>0&&dir*(target-i)>=0&&Math.abs(i-target)<=20);
      if(viable.length)paintIndex=viable.reduce((a,b)=>Math.abs(a-target)<Math.abs(b-target)?a:b)
    }
    if(paintIndex===null&&(bootWaiting()||anchorBridge())&&cache.size&&current.theme===theme&&current.aspect===aspect){
      const distance=i=>adaptiveBoot?Math.abs(frames[i]-(1+599*p)):Math.abs(i-target);
      const i=[...cache.keys()].sort((a,b)=>distance(a)-distance(b))[0];
      if(distance(i)<distance(current.index))paintIndex=i
    }
    const nextQuality=proxy?(proxy.detail?'detail':'proxy'):'native';
    if(paintIndex!==null&&(paintIndex!==current.index||current.theme!==theme||current.aspect!==aspect||quality!==nextQuality||repaint||(posterLive&&posterFailed&&!poster.naturalWidth))){
      const img=proxy?proxy.img:touch(paintIndex);
      const start=performance.now();
      const change=paintIndex!==current.index||current.theme!==theme||current.aspect!==aspect;
      current={theme,aspect,index:paintIndex};
      if(change||repaint)compose();
      const [width,height]=rasterSize(theme,aspect,paintIndex);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
      context.imageSmoothingEnabled=true;
      context.imageSmoothingQuality='medium';
      if(proxy){const [pw,ph,cols]=proxy.detail?detailDims():[...proxyDims(),4];context.drawImage(img,(proxy.j%cols)*pw,Math.floor(proxy.j/cols)*ph,pw,ph,0,0,width,height);if(proxy.detail)detailCount++;else proxyDraws++}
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
    const n=current.n??frames[current.index],v=current.aspect==='v';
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
    const maskRim=Math.round((strip+(h<480?32:64))*macro)+'px',maskEnd=Math.round((strip-3)*macro)+'px';
    if(layout.maskRim!==maskRim){stage.style.setProperty('--rim-start',maskRim);stage.style.setProperty('--rim-end',maskEnd);layout.maskRim=maskRim}
    const fill=Math.max((h-strip),wide);
    const height=baseHeight+(fill-baseHeight)*macro;
    const width=height*a;
    const left=x*(1-macro)+w*.5*macro-width*.5;
    // On entry the rail comes in through the top of the original 16:9 frame.
    const entry=v?0:band(n,500,510,521,534);
    const top=(y*(1-macro)+(h-strip)*.5*macro-height*.5)*(1-entry);
    // Fixed logical geometry on phones: zoom via compositor instead of changing box dimensions each frame.
    {
      const bw=v?810:1600,bh=v?1440:900;
      if(layout.artShape!==current.aspect||art.style.width!==bw+'px'){art.style.width=bw+'px';art.style.height=bh+'px';art.style.transformOrigin='0 0';layout.artShape=current.aspect}
      const transform='translate3d('+left+'px,'+top+'px,0) scale('+width/bw+','+height/bh+')';
      if(!mainOptimized||layout.lastTransform!==transform){art.style.transform=transform;layout.lastTransform=transform}
    }
    // Feather only the empty studio perimeter, never the detail in a close-up.
    const rawRim=(1-macro)*(1-entry)*3;
    const rim=stepMask?Math.round(rawRim*4)/4:rawRim;
    const mask='linear-gradient(transparent,black '+rim+'%,black '+(100-rim)+'%,transparent),linear-gradient(90deg,transparent,black '+rim+'%,black '+(100-rim)+'%,transparent)';
    if(layout.lastMask!==mask){art.style.maskImage=mask;art.style.maskComposite='intersect';layout.lastMask=mask}
    if(layout.intro!==intro){stage.style.setProperty('--intro',intro.toFixed(4));layout.intro=intro}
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
    const captionAlpha=Math.max(section,blind);if(layout.captionAlpha!==captionAlpha){caption.style.opacity=String(captionAlpha);layout.captionAlpha=captionAlpha}
    const message=n<50?'Листайте вниз':n<180?'Приближение':n<240?'Разрез':n<360?'Разборка':n<500?'Сборка':n<536?'Установка':n<585?'Спуск жалюзи':'Окно в сборе';
    if(guide.textContent!==message)guide.textContent=message;
    if(!mainOptimized||stage.dataset.frame!==String(n))stage.dataset.frame=n;if(stage.dataset.aspect!==current.aspect)stage.dataset.aspect=current.aspect;
    return {width,height}
  }
  function measure(){
    const old=layout,oldStatic=staticView;
    const v=shape(),small=v==='v'||innerWidth<=1000||matchMedia('(pointer:coarse)').matches;
    const actualHeight=Math.round(window.visualViewport?.height||innerHeight);
    const stable=old&&innerWidth===old.innerWidth&&Math.abs(old.screenHeight-actualHeight)<150&&small;
    const vh=actualHeight;
    const bh=bar.offsetHeight,nh=nav.offsetHeight;
    staticView=reduced.matches||weak()||!context||(avifSupport===false&&(!hq?.stats().enabled||hq?.failures.has(theme+'-'+v)));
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
    budget=(small?(proxyCache.size?18:30):(proxyCache.size?30:60))*1048576;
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
    raf=0;if(pageParked||document.hidden)return;
    if(dirty)measure();
    const y=scrollY,{span,start,h}=layout;
    const before=p;lastY=y;
    p=span?clamp((y-start)/span):0;
    const next=nearest(p);
    if(p!==before){
      const now=performance.now(),dt=now-lastMotion,step=next-target;scrollGoalChanged=now;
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
    if(active!==inside){clearTimeout(proxyIdle);proxyIdle=0;if(!active)proxyIdle=setTimeout(()=>{if(!inside){if(boot&&!boot.complete)resetBoot();proxyClear();hq?.suspend()}},750)}
    inside=active;
    const now=performance.now(),delta=p-visualP,dt=Math.min(40,Math.max(1,now-visualTick||16));visualTick=now;
    if(!visualStarted||!smoothScrub||legacyReducedQuality||staticView||!inside||Math.abs(delta)>.18||!hq?.worker||hq.held){visualP=p;visualStarted=true}
    else if(Math.abs(delta)<.0011||now-scrollGoalChanged>110){visualP=p}
    else {
      // Absorb coarse wheel steps over a few refreshes, not a long scroll-jacking timeline.
      const tau=layout.small?(optimized?10:22):36;visualP+=delta*(1-Math.exp(-dt/tau));
      if(Math.abs(p-visualP)>.045)visualP=p-Math.sign(p-visualP)*.045;
      if(Math.abs(p-visualP)>.0011)schedule();else visualP=p
    }
    if(p!==before||forcePaint||Math.abs(delta)>.0011)progress.style.transform='scaleX('+visualP+')';
    if(inside||forcePaint||theme!==root.dataset.theme||!isCurrent())plan();
    if(inside&&!staticView&&!document.hidden&&!moving&&p>0&&performance.now()-lastMotion>=160&&quality==='hq'&&current.theme===theme&&current.aspect===aspect&&hq?.meta?.frames[hq.target]===current.n)hq.remember(canvas);
    if(!inside&&isCurrent()&&cache.size){for(const key of cache.keys())drop(key)}
  }
  function schedule(){if(!raf&&!pageParked&&!document.hidden)raf=requestAnimationFrame(update)}
  function resize(){dirty=true;schedule()}
  function toggle(){
    theme=theme==='dark'?'light':'dark';
    invalidate();repaint=false;schedule()
  }
  window.okoshko={
    toggle,inStage:()=>inside,inTimeline:()=>!!layout&&scrollY<=layout.start+layout.span,heroVisible:()=>!!layout&&scrollY<=layout.start+layout.span+layout.h-1,releaseOutside:()=>{if(layout&&scrollY>layout.start+layout.span+layout.h-1){if(boot&&!boot.complete)resetBoot();hq?.suspend();proxyClear()}},
    stats:()=>({p,visualP,span:layout?.span,start:layout?.start,frame:current.n??frames[current.index],target:(hq?.tag===theme+'-'+aspect&&hq?.meta&&!hq.held)?hq.meta.frames[hq.target]:frames[target],aspect:current.aspect,theme:current.theme,
      wanted:theme,staticView,pageParked,avifSupport,epoch,inFlight:pending.size,cache:cache.size,budget:(layout?.small?30:60)*1048576,workingBudget:budget,residentBytes:resident(),quality,proxySheets:evenCount(),oddSheets:oddCount(),fullLow:preferExactLow,slowVotes,measuredKbps,proxyInFlight:proxyJobs.size,proxyBytes:proxyBytes(),proxyPeak,proxyDraws,proxyErrors,detailCount,detailErrors,detailSheets:detailCache.size,detailInFlight:Number(!!detailJob),packHits,packDecodeAvg,packReady:!!nativePack?.complete,packFailures,totalResidentBytes:resident()+proxyBytes()+hqBytes(),totalPeak:Math.max(totalPeak,resident()+proxyBytes()+hqBytes()),hq:hq?.stats(),bootstrap:{mode:bootMode(),compact:compactCount,prefix:prefixMode,prefixPolicy:prefixMode?prefixPolicy:'off',prefixCuts,coverage:boot?.coverage??0,rate:Math.round(boot?.rate||0),planned:boot?.plan??150,cut:boot?.cut||null,anchorBridge:anchorBridge(),readyAt:boot?.readyAt??null,bytes:bootBytes,hits:bootHits,ready:!!boot?.complete,failures:bootFailures,timeouts:bootTimeouts,reason:bootFailureReason},...measureLog})
  };
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',resize,{passive:true});
  addEventListener('pageshow',()=>{pageParked=false;resize()});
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
  function park(){
    if(raf){cancelAnimationFrame(raf);raf=0}clearTimeout(proxyIdle);proxyIdle=0;
    if(boot)resetBoot();
    priority=[];clearTimeout(retryTimer);retryTimer=0;clearTimeout(quietTimer);quietTimer=0;
    for(const job of pending.values()){job.cancelled=true;cancel(job)}
    for(const key of cache.keys())drop(key);
    failed.clear();moving=false;velocity=0;
    proxyClear();hq?.stop();measureLog.backgroundParks++
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)park();else resize()});
  addEventListener('pagehide',()=>{pageParked=true;park()});
  poster.addEventListener('error',()=>{if(posterLive){posterFailed=true;schedule()}});
  poster.addEventListener('load',()=>{if(posterLive){posterFailed=false;posterRetryCount=0;clearTimeout(posterAlarm);schedule()}});
  if(!poster.naturalWidth)posterAlarm=setTimeout(()=>{if(posterLive&&!poster.naturalWidth){posterFailed=true;schedule()}},1500);
  if(hq)hq.notify=schedule;
  update()
})();
