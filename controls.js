/* Focus management and a local Web Animations backend for the original section cues. */
(()=>{
  const $=s=>document.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)];
  const loadPhoto=img=>{img.src=img.dataset.photo;delete img.dataset.photo};
  const photos=all('img[data-photo]');
  if(window.IntersectionObserver){
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);loadPhoto(e.target)}
    },{rootMargin:'600px 0px'});
    photos.forEach(i=>observer.observe(i))
  }else photos.forEach(loadPhoto);
  const menu=$('#mobileMenu'),burger=$('#burger');
  const focusable='a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]';
  const live=el=>el.getClientRects().length&&!el.closest('[inert]')&&getComputedStyle(el).visibility!=='hidden';
  const layers=()=>['#serviceModal','#albumModal','#photoViewer'].map($).filter(Boolean);
  const activeDialog=()=>$('#photoViewer.open')||$('#albumModal.open')||$('#serviceModal.open');
  const active=()=>activeDialog()||$('#mobileMenu.open');
  function syncLayers(){
    const dialog=activeDialog(),menuOpen=menu.classList.contains('open'),blocked=!!dialog||menuOpen;
    for(const selector of ['.topbar','main','.footer','.floating-actions']){const el=$(selector);if(el)el.inert=blocked}
    $('#header').inert=!!dialog;
    menu.inert=!menuOpen||!!dialog;menu.setAttribute('aria-hidden',String(menu.inert));
    for(const el of layers()){el.inert=el!==dialog;el.setAttribute('aria-hidden',String(el.inert))}
    document.documentElement.classList.toggle('modal-lock',blocked);
  }
  window.syncOkoshkoLayers=syncLayers;syncLayers();
  function positionMenu(){if(menu.classList.contains('open')){const h=$('#header'),bottom=h.getBoundingClientRect().bottom;menu.style.setProperty('--menu-y',Math.max(h.offsetHeight,Math.min(innerHeight-44,bottom))+'px')}}
  burger.addEventListener('click',()=>{positionMenu();if(menu.classList.contains('open'))menu.querySelector('a').focus({preventScroll:true})});
  function viewportChanged(){
    if(!burger.offsetWidth)closeMobileMenu(false);
    if(!$('#phoneMenuBtn').offsetWidth)closePhoneMenu(false);
    positionMenu();
    const album=$('#albumModal.open');if(album)album.style.height=album.style.maxHeight=(window.visualViewport?.height||innerHeight)+'px';
    $('#photoViewer.open')?.layoutPhoto?.();
    all('.faq-item.open .faq-answer').forEach(e=>e.style.maxHeight=e.scrollHeight+'px');
  }
  addEventListener('resize',viewportChanged,{passive:true});window.visualViewport?.addEventListener('resize',viewportChanged,{passive:true});
  document.addEventListener('keydown',e=>{
    const top=active();
    if(e.key==='Escape'){
      let handled=true;
      if(top&&top.id==='photoViewer')closePhotoViewer(true);
      else if(top&&top.id==='albumModal')closeAlbum();
      else if(top&&top.id==='serviceModal')closeServiceModal(true);
      else if(top===menu)closeMobileMenu(true);
      else if($('#phoneMenu.open'))closePhoneMenu(true);
      else if($('#sendPicker.open')){setSendPicker(false);$('#sendPickerToggle').focus({preventScroll:true})}
      else handled=false;
      if(handled){e.preventDefault();e.stopImmediatePropagation()}return;
    }
    if(e.key==='Tab'&&top){
      const buttons=all(focusable,top).filter(live);
      if(top===menu)buttons.unshift(...all(focusable,$('#header')).filter(live));
      if(!buttons.length)return;
      const first=buttons[0],last=buttons.at(-1);
      if(!buttons.includes(document.activeElement)||document.activeElement===(e.shiftKey?first:last)){e.preventDefault();(e.shiftKey?last:first).focus()}
    }
  },true);
  const pressed='button.choice,.filter-btn,.city-chip,.smart-option,.scope-toggle';
  function sync(){all(pressed).forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('active')))}
  sync();document.addEventListener('click',e=>{if(e.target.closest(pressed))sync()});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  if(!Element.prototype.animate)return;
  const units={x:'px',y:'px',rotate:'deg',rotateX:'deg',rotateY:'deg',scale:'',scaleX:''};
  function keyframe(opts,step){
    const out={},transform=[];
    for(const [k,value] of Object.entries(opts)){
      if(['ease','duration','delay','onComplete'].includes(k))continue;
      const from=Array.isArray(value)?value[0].from:value.from;
      const to=Array.isArray(value)?value.at(-1).to:value.to;
      const v=step===0?from:(step===1&&Array.isArray(value)?value[0].to:to);
      if(v==null)continue;
      if(k in units){
        const name=k==='x'?'translateX':k==='y'?'translateY':k;
        transform.push(name+'('+v+(typeof v==='number'?units[k]:'')+')')
      }else out[k]=v
    }
    if(transform.length)out.transform=transform.join(' ');
    return out
  }
  window.sectionMotion={
    stagger:(step,o={})=>i=>i*step+(o.start||0),
    animate(items,opts){
      if(!items)return;
      const first=keyframe(opts,0),last=keyframe(opts,2);
      const keys=Object.values(opts).some(Array.isArray)?[first,keyframe(opts,1),last]:[first,last];
      (items instanceof Element?[items]:Array.from(items)).forEach((el,i)=>{
        if(reduce.matches||!el){opts.onComplete?.();return}
        const delay=typeof opts.delay==='function'?opts.delay(i):opts.delay||0;
        const motion=el.animate(keys,{duration:Math.min(880,opts.duration),delay:Math.min(delay,390),fill:'backwards',easing:opts.ease?.startsWith('inOut')?'ease-in-out':'cubic-bezier(.16,1,.3,1)'});
        if(last.transform==='scaleX(1)')el.style.transform=last.transform;
        if(opts.onComplete)motion.onfinish=motion.oncancel=opts.onComplete
      })
    }
  };
})();
