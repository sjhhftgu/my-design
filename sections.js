
(function(){
  'use strict';
  const A = window.sectionMotion;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(hover:none),(pointer:coarse)').matches;
  const mobile = window.matchMedia('(max-width:680px)').matches;
  const tablet = window.matchMedia('(max-width:980px)').matches;
  const canAnime = !!(A && typeof A.animate === 'function' && !reduce);
  const q = (s,r=document) => r.querySelector(s);
  const qa = (s,r=document) => Array.from(r.querySelectorAll(s));
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));

  /* Decorative motion hooks are injected so the business markup stays intact. */
  qa('.section-title').forEach(title => {
    if (!q('.motion-title-line', title)) title.insertAdjacentHTML('beforeend','<span class="motion-title-line" aria-hidden="true"></span>');
  });
  qa('main > .section, main > .trust-strip').forEach(section => {
    if (!q(':scope > .motion-section-edge',section)) section.insertAdjacentHTML('afterbegin','<span class="motion-section-edge" aria-hidden="true"></span>');
  });

  function splitWords(el){
    if (!el) return [];
    if (el.dataset.motionV3Split === '1') return qa('.motion-word-inner',el);
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{
      acceptNode(node){
        if(!/\S/.test(node.nodeValue||'')) return NodeFilter.FILTER_REJECT;
        const p=node.parentElement;
        if(!p || p.closest('[aria-hidden="true"]') || p.classList.contains('motion-word-inner')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node=>{
      const frag=document.createDocumentFragment();
      (node.nodeValue||'').split(/(\s+)/).forEach(part=>{
        if(!part) return;
        if(/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(part)); return; }
        const outer=document.createElement('span'); outer.className='motion-word';
        const inner=document.createElement('span'); inner.className='motion-word-inner'; inner.textContent=part;
        outer.appendChild(inner); frag.appendChild(outer);
      });
      node.replaceWith(frag);
    });
    el.dataset.motionV3Split='1';
    return qa('.motion-word-inner',el);
  }

  const lazyTitles=new URLSearchParams(location.search).get('hq-main')!=='control'&&!reduce&&!!window.IntersectionObserver;
  if(!lazyTitles)qa('.section-title h2').forEach(splitWords);

  if (reduce) {
    const loader=q('#studioLoader'); if(loader) loader.remove();
    qa('.motion-title-line,.motion-section-edge').forEach(el=>el.style.transform='scaleX(1)');
    return;
  }
  if (!canAnime) {
    const loader=q('#studioLoader');
    if(loader) setTimeout(()=>loader.remove(),850);
    qa('#home .reveal').forEach(el=>el.classList.add('visible'));
    qa('.motion-title-line,.motion-section-edge').forEach(el=>el.style.transform='scaleX(1)');
    return;
  }

  /* If Anime.js is unavailable the site remains fully usable; CSS motion still works. */
  function anim(targets, params){
    if(!canAnime) return null;
    try { return A.animate(targets, params); } catch(e) { return null; }
  }
  /* Section title choreography: line masks + depth rather than basic fades. */
  const titleObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting) return;
      titleObserver.unobserve(entry.target);
      const title=entry.target;
      const eyebrow=q('.eyebrow',title);
      const words=lazyTitles?splitWords(q('h2',title)):qa('.motion-word-inner',title);
      const lead=q('.lead',title);
      const rule=q('.motion-title-line',title);
      if(rule) anim(rule,{scaleX:{from:0,to:1},duration:900,ease:'out(5)'});
      anim(eyebrow, mobile
        ? {opacity:{from:0},y:{from:10},duration:430,ease:'out(4)'}
        : {opacity:{from:0},x:{from:-36},letterSpacing:{from:'.22em',to:'.11em'},duration:650,ease:'out(4)'});
      anim(words, mobile
        ? {opacity:{from:0},y:{from:'52%'},rotateX:{from:-18},duration:540,delay:A.stagger(22),ease:'out(5)'}
        : {opacity:{from:0},y:{from:'122%'},rotateX:{from:-62},filter:{from:'blur(7px)',to:'blur(0px)'},duration:900,delay:A.stagger(58),ease:'out(5)'});
      if(lead) anim(lead,{opacity:{from:0},y:{from:mobile?14:24},duration:mobile?480:720,delay:mobile?120:250,ease:'out(4)'});
      const edge=q('.motion-section-edge',title.closest('section'));
      if(edge) anim(edge,{scaleX:{from:0,to:1},duration:1100,ease:'out(5)'});
    });
  },{threshold:mobile?.14:.24,rootMargin:'0px 0px -8% 0px'});
  qa('.section-title').forEach(el=>titleObserver.observe(el));
  if(lazyTitles){
    const prewarm=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){prewarm.unobserve(entry.target);splitWords(q('h2',entry.target))}},{rootMargin:'400px 0px'});
    qa('.section-title').forEach(el=>prewarm.observe(el));
  }

  function observeOnce(target,run,threshold=.13){
    if(!target) return;
    const ob=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting)) return;
      ob.disconnect(); run(target);
    },{threshold,rootMargin:'0px 0px -5% 0px'});
    ob.observe(target);
  }

  /* Trust rail snaps in as one precise sequence. */
  const trust=q('.trust-grid');
  observeOnce(trust,()=>{
    const items=qa('.trust-item',trust);
    anim(items,{opacity:{from:0},y:{from:mobile?18:32},duration:mobile?520:760,delay:A.stagger(mobile?55:105),ease:'out(4)'});
    if(!mobile) anim(qa('.trust-icon',trust),{scale:{from:.5},rotate:{from:-14},duration:780,delay:A.stagger(105),ease:'out(5)'});
  },.2);

  /* Services: directional masks + delayed internal content. */
  const services=q('#servicesGrid');
  let servicesSeen=false;
  function animateServices(cards){
    cards=Array.from(cards||[]); if(!cards.length || !canAnime) return;
    cards.forEach((card,i)=>{
      const kids=qa('.service-index,.service-icon,.service-title,.service-description,.more',card);
      if(mobile){
        anim(card,{opacity:{from:0},y:{from:22},scale:{from:.988},duration:540,delay:i*34,ease:'out(5)'});
        anim(kids,{opacity:{from:0},y:{from:8},duration:380,delay:A.stagger(16,{start:i*34+90}),ease:'out(4)'});
      } else {
        const fromClip = i%2===0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
        anim(card,{opacity:{from:0},clipPath:{from:fromClip,to:'inset(0 0 0 0)'},x:{from:i%2===0?-20:20},duration:900,delay:i*78,ease:'out(5)'});
        anim(kids,{opacity:{from:0},y:{from:18},duration:600,delay:A.stagger(48,{start:i*78+190}),ease:'out(4)'});
      }
    });
  }
  window.__okoshkoAnimateServiceCards=function(cards){
    const list=Array.from(cards||[]); if(!list.length) return;
    const r=services?services.getBoundingClientRect():null;
    if(servicesSeen || (r && r.top<innerHeight*.9 && r.bottom>0)) animateServices(list);
  };
  if(services){
    const ob=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting)) return;
      servicesSeen=true; ob.disconnect(); animateServices(qa('.service-card',services));
    },{threshold:.06});
    ob.observe(services);
  }

  /* Interactive product sections: opposing motion + animated accent edge. */
  [
    ['#configurator','.config-panel',-64], ['#configurator','.preview-panel',64],
    ['#advisor','.smart-card',-64], ['#advisor','.smart-result',64], ['#advisor','.scope-card',0],
    ['#request','.request-copy',-48], ['#request','.request-form',58]
  ].forEach(([sectionSel,targetSel,x])=>{
    const target=q(targetSel,q(sectionSel)||document); if(!target) return;
    observeOnce(target,()=>{
      if(mobile){
        anim(target,{opacity:{from:0},y:{from:24},duration:560,ease:'out(5)'});
        target.style.setProperty('--panel-line','1');
        const children=Array.from(target.children).slice(0,6);
        if(children.length) anim(children,{opacity:{from:0},y:{from:8},duration:360,delay:A.stagger(24,{start:100}),ease:'out(4)'});
      } else {
        anim(target,{opacity:{from:0},x:{from:tablet?0:x},y:{from:tablet?38:0},clipPath:{from:'inset(0 0 12% 0)',to:'inset(0 0 0 0)'},duration:980,ease:'out(5)'});
        target.style.setProperty('--panel-line','1');
        const children=Array.from(target.children).slice(0,8);
        if(children.length) anim(children,{opacity:{from:0},y:{from:18},duration:620,delay:A.stagger(70,{start:220}),ease:'out(4)'});
      }
    },.12);
  });

  /* Portfolio: alternating mask directions and image zoom-out, inspired by architecture portfolios. */
  const gallery=q('.gallery-albums');
  observeOnce(gallery,()=>{
    const covers=qa('.album-cover',gallery);
    covers.forEach((cover,i)=>{
      const img=q('img',cover), cap=q('figcaption',cover);
      if(mobile){
        anim(cover,{opacity:{from:0},y:{from:24},scale:{from:.985},duration:560,delay:i*55,ease:'out(5)'});
        if(img) anim(img,{scale:{from:1.08,to:1},duration:760,delay:i*55+40,ease:'out(4)'});
        if(cap) anim(cap,{opacity:{from:0},y:{from:12},duration:400,delay:i*55+140,ease:'out(4)'});
      } else {
        const clips=['inset(100% 0 0 0)','inset(0 100% 0 0)','inset(0 0 100% 0)','inset(0 0 0 100%)'];
        anim(cover,{opacity:{from:0},clipPath:{from:clips[i%clips.length],to:'inset(0 0 0 0)'},scale:{from:.965},duration:1050,delay:i*115,ease:'out(5)'});
        if(img) anim(img,{scale:{from:1.20,to:1},filter:{from:'saturate(.65) contrast(1.12)',to:'saturate(.88) contrast(1.04)'},duration:1300,delay:i*115+80,ease:'out(4)'});
        if(cap) anim(cap,{opacity:{from:0},y:{from:28},duration:650,delay:i*115+320,ease:'out(4)'});
      }
    });
  },.06);

  /* Offices: orange wipe, photo zoom and copy stagger. */
  const offices=q('.offices-grid');
  observeOnce(offices,()=>{
    qa('.office-card',offices).forEach((card,i)=>{
      const img=q('.office-photo img',card), body=q('.office-body',card), wipe=q('.office-photo',card);
      if(mobile){
        anim(card,{opacity:{from:0},y:{from:24},scale:{from:.988},duration:560,delay:i*80,ease:'out(5)'});
        if(img) anim(img,{scale:{from:1.07,to:1},duration:760,delay:i*80+40,ease:'out(4)'});
        if(body) anim(Array.from(body.children),{opacity:{from:0},y:{from:8},duration:360,delay:A.stagger(24,{start:i*80+110}),ease:'out(4)'});
      } else {
        anim(card,{opacity:{from:0},y:{from:44},scale:{from:.97},duration:900,delay:i*160,ease:'out(5)'});
        if(img) anim(img,{scale:{from:1.16,to:1},duration:1250,delay:i*160+100,ease:'out(4)'});
        if(wipe){
          const pseudo=document.createElement('span'); pseudo.className='motion-office-wipe';
          Object.assign(pseudo.style,{position:'absolute',zIndex:'3',inset:'0',background:'var(--motion-orange)',pointerEvents:'none',transform:'translateX(-102%)'});
          wipe.appendChild(pseudo);
          anim(pseudo,{x:[{from:'-102%',to:'0%'},{to:'102%'}],duration:980,delay:i*160+70,ease:'inOut(4)',onComplete:()=>pseudo.remove()});
        }
        if(body) anim(Array.from(body.children),{opacity:{from:0},y:{from:16},duration:600,delay:A.stagger(70,{start:i*160+300}),ease:'out(4)'});
      }
    });
  },.08);

  /* Reviews: one dominant quote, then supporting cards. */
  const reviews=q('.reviews-grid');
  observeOnce(reviews,()=>{
    const cards=qa('.review-card',reviews);
    if(mobile){
      anim(cards,{opacity:{from:0},y:{from:22},duration:520,delay:A.stagger(70),ease:'out(5)'});
      anim(qa('.review-stars',reviews),{opacity:{from:0},duration:380,delay:A.stagger(70,{start:120}),ease:'out(4)'});
    } else {
      if(cards[0]) anim(cards[0],{opacity:{from:0},x:{from:-60},rotateY:{from:-5},scale:{from:.95},duration:980,ease:'out(5)'});
      if(cards.length>1) anim(cards.slice(1),{opacity:{from:0},x:{from:54},y:{from:18},duration:820,delay:A.stagger(130,{start:170}),ease:'out(5)'});
      anim(qa('.review-stars',reviews),{opacity:{from:0},scale:{from:.75},duration:620,delay:A.stagger(120,{start:280}),ease:'out(5)'});
    }
  },.12);

  /* FAQ / contact: intentionally visible but fast. */
  const faq=q('.faq-wrap');
  observeOnce(faq,()=>{
    anim(qa('.faq-item',faq), mobile
      ? {opacity:{from:0},y:{from:16},duration:460,delay:A.stagger(52),ease:'out(4)'}
      : {opacity:{from:0},x:{from:34},duration:700,delay:A.stagger(85),ease:'out(4)'});
  },.1);
  const contact=q('.contact-banner');
  observeOnce(contact,()=>{
    anim(contact, mobile
      ? {opacity:{from:0},y:{from:20},duration:560,ease:'out(5)'}
      : {opacity:{from:0},clipPath:{from:'inset(0 100% 0 0)',to:'inset(0 0 0 0)'},duration:1050,ease:'out(5)'});
    anim(qa('.social-link',contact), mobile
      ? {opacity:{from:0},y:{from:12},duration:400,delay:A.stagger(45,{start:100}),ease:'out(4)'}
      : {opacity:{from:0},y:{from:28},scale:{from:.92},duration:650,delay:A.stagger(95,{start:300}),ease:'out(4)'});
  },.14);

  /* Scroll-synchronised depth. Direct style writes are rAF-throttled and desktop-only where appropriate. */
  const galleryImgs=qa('.album-cover img');
  const officeImgs=qa('.office-photo img');
  let raf=0;
  function scrollMotion(){
    raf=0;
    const vh=innerHeight||1;
    if(window.okoshko?.inStage())return;
    if(!mobile){
      galleryImgs.forEach((img,i)=>{
        const host=img.parentElement; if(!host) return;
        const r=host.getBoundingClientRect(); if(r.bottom<-100||r.top>vh+100) return;
        const p=clamp((r.top+r.height/2-vh/2)/vh,-1,1);
        img.style.setProperty('--gallery-y',`${(-p*(i%2?22:34)).toFixed(1)}px`);
        img.style.setProperty('--gallery-scale','1.055');
      });
      officeImgs.forEach((img,i)=>{
        const host=img.parentElement; if(!host) return;
        const r=host.getBoundingClientRect(); if(r.bottom<-100||r.top>vh+100) return;
        const p=clamp((r.top+r.height/2-vh/2)/vh,-1,1);
        img.style.transform=`translate3d(0,${(-p*(18+i*4)).toFixed(1)}px,0) scale(1.07)`;
      });
    }
  }
  if(!mobile)addEventListener('scroll',()=>{ if(!raf&&!window.okoshko?.heroVisible()) raf=requestAnimationFrame(scrollMotion); },{passive:true});
  addEventListener('resize',scrollMotion,{passive:true});
  scrollMotion();

  if(!coarse){
    qa('.contact-banner .social-link').forEach(el=>{
      el.addEventListener('pointermove',e=>{
        const r=el.getBoundingClientRect();
        const x=(e.clientX-r.left-r.width/2)*.16, y=(e.clientY-r.top-r.height/2)*.18;
        el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      });
      el.addEventListener('pointerleave',()=>{ el.style.transform='translate3d(0,0,0)'; });
    });
  }

  /* Navigation links appear immediately; never animate an active focus target from zero opacity. */
  /* Click ripple on controls: noticeable, contained and function-safe. */
  document.addEventListener('pointerdown',e=>{
    if(mobile) return;
    const target=e.target.closest('.btn,.filter-btn,.choice,.smart-option,.scope-toggle,.city-chip');
    if(!target||target.disabled) return;
    const r=target.getBoundingClientRect();
    const dot=document.createElement('span'); dot.className='motion-ripple';
    dot.style.left=`${e.clientX-r.left}px`; dot.style.top=`${e.clientY-r.top}px`;
    target.appendChild(dot);
    if(canAnime) anim(dot,{scale:{from:0,to:18},opacity:[{from:.55,to:0}],duration:620,ease:'out(4)',onComplete:()=>dot.remove()});
    else setTimeout(()=>dot.remove(),650);
  },{passive:true});

  /* Modal / album entrance gets a more cinematic scale + mask. */
  const serviceModal=q('#serviceModal');
  if(serviceModal){
    new MutationObserver(()=>{
      if(!serviceModal.classList.contains('open')) return;
      const box=q('.modal',serviceModal);
      if(box) anim(box, mobile
        ? {opacity:{from:0},y:{from:24},scale:{from:.97},duration:460,ease:'out(5)'}
        : {opacity:{from:0},y:{from:44},scale:{from:.90},clipPath:{from:'inset(7% 5% 7% 5% round 28px)',to:'inset(0 0 0 0 round 28px)'},duration:680,ease:'out(5)'});
    }).observe(serviceModal,{attributes:true,attributeFilter:['class']});
  }
  const albumModal=q('#albumModal');
  if(albumModal){
    new MutationObserver(()=>{
      if(!albumModal.classList.contains('open')) return;
      requestAnimationFrame(()=>{
        const thumbs=qa('.album-thumb',albumModal);
        anim(thumbs, mobile
          ? {opacity:{from:0},y:{from:18},duration:460,delay:A.stagger(36),ease:'out(5)'}
          : {opacity:{from:0},y:{from:32},scale:{from:.93},duration:680,delay:A.stagger(55),ease:'out(5)'});
      });
    }).observe(albumModal,{attributes:true,attributeFilter:['class']});
  }

})();
