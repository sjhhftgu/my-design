    'use strict';

    const icons = {
      phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.62 2.63a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.85.29 1.73.5 2.63.62A2 2 0 0 1 22 16.9z"/></svg>',
      message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8M8 13h5"/></svg>',
      grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
      window: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 12h18"/></svg>',
      door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 21V3h14v18M9 21V7h7v14"/><path d="M13 14h.01" stroke-width="2.7" stroke-linecap="round"/></svg>',
      balcony: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 12V4h16v8M3 12h18v8H3zM8 12v8M12 12v8M16 12v8"/></svg>',
      quality: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.3 2.2 3.2-.4.4 3.2L20 10.3l-2.1 2.4-.4 3.2-3.2-.4L12 18l-2.3-2.5-3.2.4-.4-3.2L4 10.3 6.1 8l.4-3.2 3.2.4z"/><path d="M9 10.5l2 2 4-4"/></svg>',
      team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20a6 6 0 0 1 12 0M15 15a5 5 0 0 1 6 5"/></svg>',
      home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8v10H3z"/><path d="M9 21v-7h6v7"/></svg>',
      location: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/></svg>',
      search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
      repair: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5-5L12 3.6 9.6 6 7.3 3.7a4 4 0 0 0 5 5L20 16.4 16.4 20l-7.7-7.7"/><path d="M5 14l-3 3 5 5 3-3"/></svg>',
      metal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 20L20 4M7 4h13v13M4 7v13h13"/><circle cx="7" cy="7" r="1.3"/><circle cx="17" cy="17" r="1.3"/></svg>',
      bars: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M12 4v16M17 4v16M3 9h18M3 15h18"/></svg>',
      ceiling: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 6h18M5 10h14M8 14h8"/><path d="M12 14v5M9 19h6"/></svg>',
      gate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M3 13h18M3 17h18"/></svg>',
      shutter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 3h14v18H5zM9 3v18M15 3v18"/><path d="M3 5l2-2M21 5l-2-2"/></svg>',
      blinds: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 4h16M5 8h14M6 12h12M7 16h10M8 20h8"/></svg>',
      curtain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 4h16M6 4v16M18 4v16M6 20c3-2 4-7 4-16M18 20c-3-2-4-7-4-16"/></svg>',
      roller: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 8h16M4 12h16M4 16h16"/><path d="M21 6v12"/></svg>',
      parts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/><circle cx="12" cy="12" r="4"/></svg>',
      plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
      document: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5M9 12h6M9 16h6"/></svg>',
      copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>',
      send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L10 14"/><path d="M22 2l-7 20-5-8-8-5z"/></svg>',
      image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 15l-5-5L5 20"/></svg>',
      users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20a6 6 0 0 1 12 0M14 15a5 5 0 0 1 8 4"/></svg>',
      social: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="6" r="3"/><path d="M9 11h6M12 11v10M8 15h8"/></svg>',
      up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>'
    };

    document.querySelectorAll('[data-icon]').forEach(el => {
      const name = el.dataset.icon;
      if (icons[name]) el.innerHTML = icons[name];
    });

    /* Motion system: Anime.js is enhancement-only; the site stays usable if CDN is unavailable. */
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motion = (!prefersReducedMotion && window.anime && typeof window.anime.animate === 'function') ? window.anime : null;

    function animateServiceCards(cards) {
      if (!cards || !cards.length) return;
      cards.forEach((card, index) => { card.dataset.motionIndex = String(index); });
      if (typeof window.__okoshkoAnimateServiceCards === 'function') {
        window.__okoshkoAnimateServiceCards(cards);
      }
    }


    const services = [
      { id:'windows', title:'Оконные системы', category:'windows', icon:'window', description:'Пластиковые окна ПВХ для квартиры и дома: размеры, створки и стеклопакеты.', points:['Разные размеры и конфигурации','Подбор комплектации','Консультация по заказу'] },
      { id:'balconies', title:'Балконы', category:'windows', icon:'balcony', description:'Остекление, отделка, расширение и реконструкция балконов и лоджий.', points:['Остекление балкона','Расширение и реконструкция','Комплексные работы'] },
      { id:'plates', title:'Реставрация балконных плит', category:'service', icon:'repair', description:'Осмотр балконной плиты и подбор подходящего способа восстановления.', points:['Осмотр конструкции','Подбор способа восстановления','Согласование работ'] },
      { id:'interior-doors', title:'Межкомнатные двери', category:'doors', icon:'door', description:'Межкомнатные двери: подбор модели, размера, комплектующих и установки.', points:['Выбор модели','Подбор размера','Комплектующие и установка'] },
      { id:'entrance-doors', title:'Входные металлические двери', category:'doors', icon:'door', description:'Входные металлические двери: выбор конструкции, отделки и фурнитуры.', points:['Подбор конструкции','Выбор отделки','Фурнитура и установка'] },
      { id:'metal', title:'Металлоконструкции', category:'protection', icon:'metal', description:'Металлоконструкции по размерам объекта: изготовление и монтаж.', points:['Проект под размеры','Подбор исполнения','Монтаж на объекте'] },
      { id:'bars', title:'Решётки', category:'protection', icon:'bars', description:'Оконные решётки: подбор рисунка, изготовление по размерам и установка.', points:['Подбор рисунка','Изготовление по размеру','Установка'] },
      { id:'ceilings', title:'Натяжные потолки', category:'interior', icon:'ceiling', description:'Натяжные потолки: выбор фактуры и подходящего решения для комнаты.', points:['Подбор фактуры','Подбор решения для комнаты','Монтаж'] },
      { id:'gates', title:'Ворота', category:'protection', icon:'gate', description:'Ворота для дома и бизнеса: подбор типа, расчёт по проёму и монтаж.', points:['Подбор типа ворот','Расчёт по проёму','Монтаж конструкции'] },
      { id:'shutters', title:'Ставни', category:'protection', icon:'shutter', description:'Ставни для окон: выбор конструкции и изготовление по размерам проёма.', points:['Подбор конструкции','Изготовление по размеру','Установка'] },
      { id:'blinds', title:'Жалюзи', category:'interior', icon:'blinds', description:'Жалюзи на окна: подбор типа, размера и способа установки.', points:['Подбор типа','Выбор размера','Установка'] },
      { id:'curtains', title:'Рулонные шторы', category:'interior', icon:'curtain', description:'Рулонные шторы для дома и офиса: выбор материала и размера.', points:['Выбор материала','Подбор размера','Установка'] },
      { id:'rollers', title:'Роллеты', category:'protection', icon:'roller', description:'Защитные роллеты для окон, дверей и других проёмов: подбор и монтаж.', points:['Подбор системы','Замеры проёма','Установка'] },
      { id:'components', title:'Комплектующие', category:'service', icon:'parts', description:'Комплектующие для окон и дверей: подбор совместимых деталей.', points:['Подбор совместимых деталей','Консультация','Заказ нужной позиции'] },
      { id:'hardware', title:'Фурнитура', category:'service', icon:'parts', description:'Оконная и дверная фурнитура: подбор элементов и замена деталей.', points:['Подбор элемента','Замена деталей','Консультация'] },
      { id:'adjustments', title:'Регулировки', category:'service', icon:'repair', description:'Регулировка окон и дверей: настройка прижима и работы механизмов.', points:['Проверка работы механизма','Настройка прижима и хода','Рекомендации по эксплуатации'] }
    ];

    const servicesGrid = document.getElementById('servicesGrid');
    const requestService = document.getElementById('requestService');
    const serviceSearch = document.getElementById('serviceSearch');
    const clearSearch = document.getElementById('clearSearch');
    const emptyServices = document.getElementById('emptyServices');
    let activeFilter = 'all';
    let activeModalService = null;

    const serviceCard=(service,index)=>`
        <button class="service-card reveal visible" type="button" id="service-${service.id}" data-service-id="${service.id}">
          <span class="service-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
          <span class="service-icon" aria-hidden="true">${icons[service.icon] || icons.grid}</span>
          <span class="service-title">${service.title}</span>
          <span class="service-description">${service.description}</span>
          <span class="more">Подробнее <span aria-hidden="true">→</span></span>
        </button>
      `;

    function renderServices() {
      const query = serviceSearch.value.trim().toLowerCase();
      const visible = services.filter(service => {
        const matchesFilter = activeFilter === 'all' || service.category === activeFilter;
        const haystack = (service.title + ' ' + service.description + ' ' + service.points.join(' ')).toLowerCase();
        return matchesFilter && haystack.includes(query);
      });

      servicesGrid.innerHTML = visible.map(serviceCard).join('');

      const hasQuery=serviceSearch.value.length>0;clearSearch.hidden=!hasQuery;clearSearch.disabled=!hasQuery;clearSearch.classList.toggle('visible',hasQuery);
      emptyServices.style.display = visible.length ? 'none' : 'block';
      servicesGrid.style.display = visible.length ? 'grid' : 'none';

      const renderedCards = [...servicesGrid.querySelectorAll('[data-service-id]')];
      renderedCards.forEach(card => {
        card.addEventListener('click', () => openServiceModal(card.dataset.serviceId,card));
      });
      animateServiceCards(renderedCards);
    }

    requestService.innerHTML = services.map(s => `<option value="${s.title}">${s.title}</option>`).join('');
    renderServices();

    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(item => item.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.dataset.filter;
        renderServices();
      });
    });

    serviceSearch.addEventListener('input', () => {
      clearSearch.classList.toggle('visible', serviceSearch.value.length > 0);
      renderServices();
    });
    clearSearch.addEventListener('click', () => {
      serviceSearch.value = '';
      clearSearch.classList.remove('visible');
      serviceSearch.focus();
      renderServices();
    });

    const serviceModal = document.getElementById('serviceModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalDescription = document.getElementById('modalDescription');
    const modalIcon = document.getElementById('modalIcon');
    const modalList = document.getElementById('modalList');

    const dialogOpeners=new Map(),dialogFocusFrames=new Map();
    function cancelDialogFocus(el){
      const token=dialogFocusFrames.get(el);
      if(token!==undefined)cancelAnimationFrame(token);
      dialogFocusFrames.delete(el);
    }
    function focusDialog(el,first){
      cancelDialogFocus(el);
      if(!first)return;
      // Opening visibility may take a browser style cycle. Try immediately, then
      // retry only while this is still the active dialog and focus is outside it.
      let attempts=0;
      function attempt(){
        dialogFocusFrames.delete(el);
        if(!el.classList.contains('open')||el.inert||el.contains(document.activeElement))return;
        first.focus({preventScroll:true});
        if(!el.contains(document.activeElement)&&++attempts<12)
          dialogFocusFrames.set(el,requestAnimationFrame(attempt));
      }
      attempt();
    }
    function updateModalLock(){document.body.classList.toggle('modal-open',!!document.querySelector('#serviceModal.open,#albumModal.open,#photoViewer.open'));window.syncOkoshkoLayers?.()}
    function openDialog(el,opener,first){
      closeMobileMenu(false);closePhoneMenu(false);setSendPicker(false);
      if(el.id==='serviceModal'){closePhotoViewer(false);closeAlbum(false)}
      else if(el.id==='albumModal'){closePhotoViewer(false);closeServiceModal(false)}
      if(!el.classList.contains('open'))dialogOpeners.set(el,opener||document.activeElement);
      el.classList.add('open');updateModalLock();focusDialog(el,first);
    }
    function closeDialog(el,restore=true){
      if(!el?.classList.contains('open'))return;
      cancelDialogFocus(el);el.classList.remove('open');updateModalLock();
      const opener=dialogOpeners.get(el);dialogOpeners.delete(el);
      if(restore){
        const fallback=el.id==='serviceModal'?serviceSearch:el.id==='albumModal'?document.getElementById('gallery'):document.getElementById('albumClose');
        const target=opener?.isConnected&&!opener.closest('[inert]')?opener:fallback;
        if(target&&!target.closest('[inert]'))focusRoute(target);
      }
    }
    // All deliberate same-page navigation, including button CTAs, uses one route.
    // The browser still owns history scroll restoration (especially hero midpoint).
    let historyFrame=0,historyRepair=false;
    const validServiceId=id=>id.startsWith('service-')&&services.some(s=>'service-'+s.id===id);
    function routeTarget(id,repair=false){
      let el=document.getElementById(id);
      if(!el&&repair&&validServiceId(id)){
        activeFilter='all';serviceSearch.value='';clearSearch.classList.remove('visible');
        document.querySelectorAll('.filter-btn').forEach(b=>{const on=b.dataset.filter==='all';b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
        renderServices();el=document.getElementById(id);
      }
      return el;
    }
    function routeId(hash){
      try{return decodeURIComponent(hash.replace(/^#/,'')).trim()}catch{return ''}
    }
    function closeNavigationLayers(){
      const hadLock=!!document.querySelector('#mobileMenu.open,#serviceModal.open,#albumModal.open,#photoViewer.open');
      closePhotoViewer(false);closeAlbum(false);closeServiceModal(false);
      closeMobileMenu(false);closePhoneMenu(false);setSendPicker(false);
      return hadLock;
    }
    function focusRoute(el){
      if(!el)return;
      if(!el.matches('button,a[href],input,select,textarea,summary,[tabindex]'))el.tabIndex=-1;
      el.focus({preventScroll:true});
    }
    function scrollRoute(el){
      if(el.id==='home')window.scrollTo({top:0,behavior:'instant'});
      else{
        // If a FAQ accordion is still shrinking when an internal link is
        // followed, its height changes above the destination after the scroll.
        // Settle only in-flight FAQ height transitions before leaving the FAQ.
        if(!el.closest('#faq')){
          for(const answer of document.querySelectorAll('.faq-answer')){
            for(const animation of answer.getAnimations?.()||[]){
              if(animation.transitionProperty==='max-height')try{animation.finish()}catch{}
            }
          }
        }
        el.scrollIntoView({behavior:'instant',block:'start'});
      }
    }
    function cancelHistoryRepair(){if(historyFrame){cancelAnimationFrame(historyFrame);historyFrame=0}historyRepair=false}
    function navigateRoute(id){
      cancelHistoryRepair();
      const el=routeTarget(id,true);if(!el)return false;
      closeNavigationLayers();
      // Same anchor = revisit it, not another history entry.
      const hash='#'+encodeURIComponent(id);
      if(location.hash!==hash){
        try{history.pushState(history.state,'',hash)}catch{location.hash=hash}
      }
      focusRoute(el);scrollRoute(el);return true;
    }
    function focusDestination(id,scroll=false){
      if(scroll){navigateRoute(id);return}
      focusRoute(routeTarget(id,true));
    }
    document.addEventListener('click',e=>{
      const a=e.target.closest?.('a[href^="#"]');
      if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||a.hasAttribute('download')||a.target&&a.target!=='_self')return;
      const id=routeId(a.hash);
      if(!id||!routeTarget(id,false)&&!validServiceId(id))return;
      e.preventDefault();navigateRoute(id);
    },true);
    function historyRoute(){
      const locked=closeNavigationLayers(),id=routeId(location.hash),missing=id&&!routeTarget(id,false);
      historyRepair=historyRepair||locked||!!missing;
      if(historyFrame)cancelAnimationFrame(historyFrame);
      historyFrame=requestAnimationFrame(()=>{
        historyFrame=0;const fix=historyRepair;historyRepair=false;
        const id=routeId(location.hash),el=id&&routeTarget(id,true);
        if(!el)return;focusRoute(el);
        // Restore the exact previous scroll normally. Explicitly repair only
        // locked or filtered-out destinations that native restoration cannot reach.
        if(fix)scrollRoute(el);
      });
    }
    addEventListener('popstate',historyRoute);addEventListener('hashchange',historyRoute);
    addEventListener('pageshow',e=>{
      if(e.persisted){historyRoute();return}
      const id=routeId(location.hash);
      if(validServiceId(id)){const el=routeTarget(id,true);if(el){focusRoute(el);scrollRoute(el)}}
    });
    function openServiceModal(id,opener) {
      activeModalService = services.find(s => s.id === id);
      if (!activeModalService) return;
      modalTitle.textContent = activeModalService.title;
      modalDescription.textContent = activeModalService.description;
      modalIcon.innerHTML = icons[activeModalService.icon] || icons.grid;
      modalList.innerHTML = activeModalService.points.map(point => `<li>${point}</li>`).join('');
      openDialog(serviceModal,opener,document.getElementById('modalClose'));
      serviceModal.querySelector('.modal').scrollTop=0;
    }
    function closeServiceModal(restore=true) {closeDialog(serviceModal,restore)}
    document.getElementById('modalClose').addEventListener('click', closeServiceModal);
    serviceModal.addEventListener('click', e => { if (e.target === serviceModal) closeServiceModal(); });
    document.getElementById('modalAddRequest').addEventListener('click', () => {
      if (!activeModalService) return;
      requestService.value = activeModalService.title;
      invalidateRequest();
      closeServiceModal(false);
      focusDestination('request',true);
      showToast('Услуга добавлена в заявку');
    });

    window.initOkoshkoConfigurator({requestService,showToast,prefersReducedMotion,focusDestination});

    const requestForm = document.getElementById('requestForm');
    const requestResult = document.getElementById('requestResult');
    const requestText = document.getElementById('requestText');
    const clientPhone = document.getElementById('clientPhone');

    function canonicalPhone(raw) {
      const value=raw.trim(); if(value.length>100)return '';
      if(!/^\+?[0-9\s().-]+$/.test(value))return '';
      const digits=value.replace(/\D/g,'');
      if(digits.length===10&&!value.startsWith('+'))return '7'+digits;
      if(digits.length===11&&/^[78]/.test(digits)&&(!value.startsWith('+')||digits[0]==='7'))return '7'+digits.slice(1);
      return '';
    }
    function formatPhone(digits) { return '+7 ('+digits.slice(1,4)+') '+digits.slice(4,7)+'-'+digits.slice(7,9)+'-'+digits.slice(9,11); }
    clientPhone.addEventListener('blur',()=>{const n=canonicalPhone(clientPhone.value);if(n)clientPhone.value=formatPhone(n)});
    clientPhone.addEventListener('input',()=>setFieldError('clientPhone',''));

    function setFieldError(id, message) {
      const target = document.querySelector(`[data-error-for="${id}"]`);
      if (target) target.textContent = message;
      const field=document.getElementById(id);if(field){field.setAttribute('aria-invalid',String(!!message))}
    }
    function validateRequest() {
      let valid = true;
      const name = document.getElementById('clientName').value.trim();
      const phoneDigits = canonicalPhone(clientPhone.value);
      setFieldError('clientName', '');
      setFieldError('clientPhone', '');setFieldError('requestDetails','');
      if (name.length < 2 || name.length > 120) { setFieldError('clientName', 'Имя должно содержать от 2 до 120 символов'); valid = false; }
      if (document.getElementById('requestDetails').value.length > 24000) { setFieldError('requestDetails','Слишком длинная заявка. Сократите комментарий или разделите заказ.');showToast('Слишком длинная заявка. Сократите комментарий или разделите заказ.'); valid = false; }
      if (!phoneDigits) { setFieldError('clientPhone', 'Укажите 10 цифр или полный номер с +7/8'); valid = false; }
      else clientPhone.value=formatPhone(phoneDigits);
      if(!valid)requestForm.querySelector('[aria-invalid=true]')?.focus();
      return valid;
    }
    let selectedCity = 'Алчевск';
    document.querySelectorAll('#cityPicker .city-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#cityPicker .city-chip').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        selectedCity = btn.dataset.city;
        invalidateRequest();
      });
    });

    // Normalize unpaired UTF-16 surrogates before URI encoding. Preserve real Unicode pairs.
    function wellFormed(text) { return typeof text.toWellFormed==='function'?text.toWellFormed():text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g,m=>m.length===2?m:'\uFFFD'); }
    function buildRequestText() {
      const name = wellFormed(document.getElementById('clientName').value.trim());
      const canonical=canonicalPhone(clientPhone.value);
      const phone = canonical?formatPhone(canonical):wellFormed(clientPhone.value.trim());
      const service = requestService.value;
      const office = document.getElementById('requestOffice').value;
      const details = wellFormed(document.getElementById('requestDetails').value.trim()) || 'Детали уточню по телефону';
      return `Здравствуйте. Меня зовут ${name}.\nГород: ${selectedCity}.\nИнтересует: ${service}.\nДетали: ${details}\nУдобный офис: ${office}.\nТелефон для связи: ${phone}.`;
    }

    const sendPicker = document.getElementById('sendPicker');
    const sendPickerToggle = document.getElementById('sendPickerToggle');
    const sendPickerMenu = document.getElementById('sendPickerMenu');

    let pickerGeneration=0;
    function setSendPicker(open) {
      if(sendPicker.classList.contains('open')!==open)pickerGeneration++;
      if(!open&&sendPickerMenu.contains(document.activeElement)&&!requestResult.inert)sendPickerToggle.focus({preventScroll:true});
      sendPicker.classList.toggle('open', open);
      sendPickerToggle.setAttribute('aria-expanded', String(open));sendPickerMenu.inert=!open;sendPickerMenu.setAttribute('aria-hidden',String(!open));
    }

    sendPickerToggle.addEventListener('click', () => {
      setSendPicker(!sendPicker.classList.contains('open'));
    });

    document.addEventListener('click', e => {
      if (!sendPicker.contains(e.target)) setSendPicker(false);
    });

    // Escape is handled by the centralized overlay controller.

    const emailLongHelp = document.getElementById('emailLongHelp');
    const emailLongOpen = document.getElementById('emailLongOpen');
    function setEmailLinks(text) {
      emailLongHelp.hidden = true;
      emailLongOpen.hidden = true;
      emailLongOpen.removeAttribute('href');
      const subject = encodeURIComponent('Новая заявка с сайта ОКОШКО');
      const body = encodeURIComponent(wellFormed(text));
      [
        ['emailTm', 'tm.okoshko@mail.ru'],
        ['emailMebel', 'okoshko_mebel@mail.ru'],
        ['emailLeningrad', 'okoshko_tm@mail.ru']
      ].forEach(([id, email]) => {
        const a = document.getElementById(id), short = `mailto:${email}?subject=${subject}`, full = `${short}&body=${body}`;
        a.dataset.longRequest = String(full.length > 1800);
        a.href = full.length > 1800 ? short : full;
        if(text && full.length > 1800) emailLongHelp.hidden = false;
      });
    }

    function invalidateRequest() {
      if (!requestText.textContent) return;
      requestText.textContent = '';
      requestResult.classList.remove('visible');requestResult.inert=true;requestResult.setAttribute('aria-hidden','true');
      setSendPicker(false);
      setEmailLinks('');
    }
    function currentRequest() {
      if (!requestText.textContent || requestText.textContent !== buildRequestText() || !window.okoshkoConfig.reviewRequest()) {
        invalidateRequest();
        showToast('Подготовьте заявку заново после изменения данных');
        return false;
      }
      return true;
    }
    requestForm.addEventListener('input', e=>{if(e.target.id&&e.target.hasAttribute('aria-invalid'))setFieldError(e.target.id,'');invalidateRequest()});
    requestForm.addEventListener('change', invalidateRequest);
    requestForm.addEventListener('submit', e => {
      e.preventDefault();
      if (!validateRequest() || !window.okoshkoConfig.reviewRequest()) { invalidateRequest(); return; }
      const text = buildRequestText();
      requestText.textContent = text;
      setEmailLinks(text);
      requestResult.classList.add('visible');requestResult.inert=false;requestResult.setAttribute('aria-hidden','false');
      window.okoshkoGoal?.('request_prepared');
      requestResult.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
      setSendPicker(false);
    });

    ['telegramRequest','maxRequest','okRequest','vkRequest'].forEach((id) => {
      document.getElementById(id).addEventListener('click', async e => {
        if (!currentRequest()) { e.preventDefault(); return; }
        const text = requestText.textContent;
        window.okoshkoGoal?.('request_channel_open');
        // Close before awaiting clipboard; an older completion must not close a
        // later picker or move the user back to an obsolete form.
        setSendPicker(false);
        const generation=pickerGeneration,origin=location.hash;
        const stillCurrent=()=>pickerGeneration===generation&&location.hash===origin&&requestText.textContent===text;
        const copied = await copyText(text,stillCurrent);
        if(stillCurrent())showToast(copied ? 'Текст заявки скопирован. Вставь его в открывшийся чат.' : 'Копирование заблокировано. Выделите текст заявки вручную.');
      });
    });

    ['emailTm','emailMebel','emailLeningrad'].forEach((id) => {
      document.getElementById(id).addEventListener('click', e => {
        if (!currentRequest()) { e.preventDefault(); return; }
        if(e.currentTarget.dataset.longRequest!=='true')window.okoshkoGoal?.('request_channel_open');
        if(e.currentTarget.dataset.longRequest==='true'){
          e.preventDefault();emailLongHelp.hidden=false;emailLongOpen.href=e.currentTarget.href;emailLongOpen.hidden=false;
          emailLongOpen.focus({preventScroll:true});
          showToast('Скопируйте полный текст заявки перед открытием письма');
        }
        setSendPicker(false);
      });
    });
    emailLongOpen.addEventListener('click',e=>{if(!currentRequest()||emailLongOpen.hidden)e.preventDefault();else window.okoshkoGoal?.('request_channel_open')});
    document.getElementById('downloadRequest').addEventListener('click',()=>{
      if(!currentRequest())return;
      try {
        const url=URL.createObjectURL(new Blob([requestText.textContent],{type:'text/plain;charset=utf-8'}));
        const a=document.createElement('a');a.href=url;a.download='okoshko-request.txt';document.body.append(a);
        try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
        showToast('Если загрузка недоступна, скопируйте текст заявки вручную');
      }catch{selectRequestText();showToast('Не удалось сохранить файл. Скопируйте выделенный текст.');}
    });

    document.getElementById('copyRequest').addEventListener('click', async () => {
      if (!currentRequest()) return;
      const text=requestText.textContent,context=copyContext();
      const stillCurrent=()=>context()&&requestText.textContent===text;
      const copied = await copyText(text,stillCurrent);
      if(!stillCurrent())return;
      if (copied) window.okoshkoGoal?.('request_copied');
      if (!copied) selectRequestText();
      showToast(copied ? 'Текст заявки скопирован' : 'Копирование заблокировано. Скопируйте выделенный текст вручную.');
    });
    document.getElementById('resetRequest').addEventListener('click', () => {
      requestForm.reset();
      invalidateRequest();
      requestResult.classList.remove('visible');requestResult.inert=true;requestResult.setAttribute('aria-hidden','true');
      requestText.textContent = '';
      document.querySelectorAll('.field-error').forEach(el => setFieldError(el.dataset.errorFor,''));
      selectedCity = 'Алчевск';
      setSendPicker(false);
      document.querySelectorAll('#cityPicker .city-chip').forEach(c => {
        const on=c.dataset.city==='Алчевск';c.classList.toggle('active',on);c.setAttribute('aria-pressed',String(on));
      });
    });

    function selectRequestText() {
      try { const sel=window.getSelection(), range=document.createRange(); range.selectNodeContents(requestText); sel.removeAllRanges(); sel.addRange(range); } catch (_) {}
    }
    function copyContext(){
      const origin=location.hash,focus=document.activeElement,generation=pickerGeneration;
      const layers=()=>[...document.querySelectorAll('#mobileMenu.open,#phoneMenu.open,#sendPicker.open,#serviceModal.open,#albumModal.open,#photoViewer.open')].map(e=>e.id).join('|');
      const opened=layers();
      return ()=>location.hash===origin&&document.activeElement===focus&&pickerGeneration===generation&&layers()===opened;
    }
    async function copyText(text,allowFallback=copyContext()) {
      try {
        if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        if(!allowFallback())return false;
        const area = document.createElement('textarea'), focus=document.activeElement;
        area.value = text;
        area.readOnly = true;
        area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;font-size:16px';
        document.body.appendChild(area);
        try {
          area.focus({preventScroll:true}); area.select(); area.setSelectionRange(0, area.value.length);
          return document.execCommand('copy') === true;
        } catch (_) { return false; }
        finally { area.remove(); try { focus?.focus({preventScroll:true}); } catch (_) {} }
      }
    }
    document.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const context=copyContext(),copied=await copyText(btn.dataset.copy,context);
        if(context())showToast(copied ? 'Номер скопирован' : 'Не удалось скопировать номер.');
      });
    });

    const toast = document.getElementById('toast');
    let toastTimer;
    function showToast(message) {
      clearTimeout(toastTimer);
      toast.textContent = message;
      toast.classList.add('show');
      toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    document.querySelectorAll('.faq-question').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const answer = item.querySelector('.faq-answer');
        const isOpen = item.classList.contains('open');
        document.querySelectorAll('.faq-item').forEach(other => {
          other.classList.remove('open');
          other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
          const closed=other.querySelector('.faq-answer');closed.style.maxHeight=null;closed.inert=true;closed.setAttribute('aria-hidden','true');
        });
        if (!isOpen) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
          answer.inert=false;answer.setAttribute('aria-hidden','false');answer.style.maxHeight = answer.scrollHeight + 'px';
        }
      });
    });
    const initialFaq = document.querySelector('.faq-item.open .faq-answer');
    if (initialFaq) initialFaq.style.maxHeight = initialFaq.scrollHeight + 'px';

    const burger = document.getElementById('burger');
    const mobileMenu = document.getElementById('mobileMenu');
    function closeMobileMenu(restore=false) {
      const wasOpen=mobileMenu.classList.contains('open');
      burger.classList.remove('active');
      mobileMenu.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');burger.setAttribute('aria-label','Открыть меню');
      document.body.classList.remove('menu-open');window.syncOkoshkoLayers?.();if(wasOpen&&restore&&burger.offsetWidth)burger.focus({preventScroll:true});
    }
    burger.addEventListener('click', () => {
      if(!burger.offsetWidth){closeMobileMenu(false);return}
      const open = !mobileMenu.classList.contains('open');
      if(!open){closeMobileMenu(true);return}
      closePhoneMenu(false);setSendPicker(false);
      burger.classList.toggle('active', open);
      mobileMenu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));burger.setAttribute('aria-label','Закрыть меню');
      document.body.classList.toggle('menu-open', open);window.syncOkoshkoLayers?.();
    });
    mobileMenu.querySelectorAll('a:not([href^="#"])').forEach(a => a.addEventListener('click',()=>closeMobileMenu(true)));

    const phoneMenu = document.getElementById('phoneMenu');
    const phoneMenuBtn = document.getElementById('phoneMenuBtn');
    const phonePopover=document.getElementById('phonePopover');
    function closePhoneMenu(restore=false){const wasOpen=phoneMenu.classList.contains('open');phoneMenu.classList.remove('open');phoneMenuBtn.setAttribute('aria-expanded','false');phonePopover.inert=true;phonePopover.setAttribute('aria-hidden','true');if(wasOpen&&restore&&phoneMenuBtn.offsetWidth)phoneMenuBtn.focus({preventScroll:true})}
    phoneMenuBtn.addEventListener('click', e => {
      e.stopPropagation();
      if(!phoneMenuBtn.offsetWidth){closePhoneMenu(false);return}
      const open = !phoneMenu.classList.contains('open');if(!open){closePhoneMenu(true);return}closeMobileMenu(false);setSendPicker(false);
      phoneMenu.classList.add('open');phoneMenuBtn.setAttribute('aria-expanded','true');phonePopover.inert=false;phonePopover.setAttribute('aria-hidden','false');
    });
    document.addEventListener('click', e => {
      if (!phoneMenu.contains(e.target)) {
        closePhoneMenu(false);
      }
    });

    phonePopover.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>closePhoneMenu(true)));
    document.addEventListener('focusin',e=>{
      if(phoneMenu.classList.contains('open')&&!phoneMenu.contains(e.target))closePhoneMenu(false);
      if(sendPicker.classList.contains('open')&&!sendPicker.contains(e.target))setSendPicker(false);
    });

    function updateWorkStatus() {
      const parts = new Intl.DateTimeFormat('ru-RU', {
        timeZone: 'Europe/Moscow', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      const weekday = parts.find(p => p.type === 'weekday')?.value.toLowerCase() || '';
      const hour = Number(parts.find(p => p.type === 'hour')?.value || 0);
      const minute = Number(parts.find(p => p.type === 'minute')?.value || 0);
      const total = hour * 60 + minute;
      const sunday = weekday.startsWith('вс');
      const isOpen = !sunday && total >= 540 && total < 1020;
      const text = isOpen ? `Сейчас открыто до 17:00` : (sunday ? 'Сегодня выходной' : total < 540 ? 'Откроется в 9:00' : 'Сейчас закрыто');
      [['statusDot','workStatus'], ['statusDotBottom','workStatusBottom']].forEach(([dotId, textId]) => {
        const dot = document.getElementById(dotId);
        const label = document.getElementById(textId);
        dot.classList.remove('open','closed');
        dot.classList.add(isOpen ? 'open' : 'closed');
        label.textContent = text;
      });
    }
    updateWorkStatus();
    setInterval(updateWorkStatus, 60000);

    const header = document.getElementById('header');
    const backTop = document.getElementById('backTop');
    let scrollTicking = false,lastScrolled=null,lastBackTop=null;
    function updateScrollUi() {
      const scrolled=window.scrollY>8,showBack=window.scrollY>650;
      if(scrolled!==lastScrolled){header.classList.toggle('scrolled',scrolled);lastScrolled=scrolled}
      if(showBack!==lastBackTop){backTop.tabIndex=showBack?0:-1;backTop.classList.toggle('visible',showBack);lastBackTop=showBack}
      scrollTicking = false;
    }
    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollUi);
      }
    }, { passive: true });
    updateScrollUi();
    backTop.addEventListener('click', () => navigateRoute('home'));

    /* Motion V2 is initialized after the core site logic. */

    /* nav highlight handled by fixNavHighlight below */

    
    /* Theme toggle */
    (function() {
      const root = document.documentElement;
      const themeToggle = document.getElementById('themeToggle');
      if (!themeToggle) return;
      const moonIcon = themeToggle.querySelector('.theme-icon-moon');
      const sunIcon = themeToggle.querySelector('.theme-icon-sun');
      function applyTheme(theme) {
        root.dataset.theme = theme;
        const dark = theme === 'dark';
        if (moonIcon) moonIcon.toggleAttribute('hidden',dark);
        if (sunIcon) sunIcon.toggleAttribute('hidden',!dark);
        const nextLabel=dark?'Включить светлую тему':'Включить тёмную тему';themeToggle.setAttribute('aria-label',nextLabel);themeToggle.title=nextLabel;
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', dark ? '#17110e' : '#f36b21');
        try { localStorage.setItem('okoshko-theme', theme); } catch(_) {}
      }
      let saved = null;
      try { saved = localStorage.getItem('okoshko-theme'); } catch(_) {}
      // Always start light on first visit; only restore if user previously chose a theme
      applyTheme(saved === 'dark' || saved === 'light' ? saved : 'light');
      window.commitOkoshkoTheme = applyTheme;
      themeToggle.addEventListener('click', () => window.okoshko ? window.okoshko.toggle() : applyTheme(root.dataset.theme==='dark'?'light':'dark'));
    })();

    /* Smart advisor */
    const adviceState = { object:'flat', goal:'warm' };
    const objectNames = { flat:'квартиры', house:'частного дома', office:'офиса', shop:'магазина' };
    const advice = {
      warm: {
        title:'Тёплая оконная система',
        description:'Сначала проверь состояние проёмов, уплотнителей и откосов. После замера специалист подберёт конфигурацию под помещение.',
        points:['Уточнить размеры каждого проёма','Проверить состояние откосов и подоконников','Добавить монтаж и регулировку фурнитуры']
      },
      quiet: {
        title:'Решение с акцентом на тишину',
        description:'На итог влияет вся конструкция: стеклопакет, плотность прижима, качество монтажа и состояние откосов.',
        points:['Указать сторону дома и источник шума','Проверить плотность закрывания створок','Обсудить герметизацию монтажного шва']
      },
      safe: {
        title:'Комплекс для защиты проёмов',
        description:'Для защиты стоит рассмотреть входные двери, роллеты, ставни или решётки с учётом типа объекта.',
        points:['Указать размеры и назначение проёма','Выбрать удобный способ открывания','Обсудить монтаж и тип фурнитуры']
      },
      design: {
        title:'Обновление внешнего вида',
        description:'Цвет рамы, двери, жалюзи, рулонные шторы и отделка помогают собрать единое оформление помещения.',
        points:['Подготовить фото помещения','Указать желаемый цвет и стиль','Согласовать комплектующие и монтаж']
      }
    };
    const smartTitle = document.getElementById('smartTitle');
    const smartDescription = document.getElementById('smartDescription');
    const smartList = document.getElementById('smartList');
    const smartBadge = document.getElementById('smartBadge');
    function renderAdvice() {
      if (!smartTitle) return;
      const current = advice[adviceState.goal];
      smartTitle.textContent = current.title;
      smartDescription.textContent = current.description;
      smartBadge.textContent = 'Для ' + objectNames[adviceState.object];
      smartList.innerHTML = current.points.map(point => '<li>' + point + '</li>').join('');
    }
    function bindAdviceGroup(id, key) {
      document.querySelectorAll('#' + id + ' .smart-option').forEach(button => {
        button.addEventListener('click', () => {
          document.querySelectorAll('#' + id + ' .smart-option').forEach(item => item.classList.remove('active'));
          button.classList.add('active');
          adviceState[key] = button.dataset.value;
          renderAdvice();
        });
      });
    }
    bindAdviceGroup('objectOptions','object');
    bindAdviceGroup('goalOptions','goal');
    renderAdvice();
    const addAdviceBtn = document.getElementById('addAdviceToRequest');
    if (addAdviceBtn) {
      addAdviceBtn.addEventListener('click', () => {
        const current = advice[adviceState.goal];
        requestService.value = adviceState.goal === 'safe' ? 'Роллеты' : adviceState.goal === 'design' ? 'Жалюзи' : 'Оконные системы';
        const existing = document.getElementById('requestDetails').value.trim();
        const text = 'Подбор для ' + objectNames[adviceState.object] + ': ' + current.title + '. ' + current.points.join('. ') + '.';
        // Repeated clicks on an identical recommendation/calculation are idempotent.
        const alreadyAdded=existing.split(/\r?\n/).some(line=>line.trim()===text);
        if(!alreadyAdded)document.getElementById('requestDetails').value = existing ? existing + '\n' + text : text;
        invalidateRequest();
        focusDestination('request',true);
        showToast(alreadyAdded?'Рекомендация уже в заявке':'Рекомендация добавлена в заявку');
      });
    }

    /* Scope calculator */
    const scopeType = document.getElementById('scopeType');
    const scopeWidth = document.getElementById('scopeWidth');
    const scopeHeight = document.getElementById('scopeHeight');
    const scopeQty = document.getElementById('scopeQty');
    const scopeOptions = new Set(['Монтаж']);
    function clampNumber(input, fallback) {
      const min = Number(input.min || 0);
      const max = Number(input.max || Number.MAX_SAFE_INTEGER);
      const value = input.valueAsNumber;
      if(!Number.isFinite(value))return fallback;
      return Math.min(max,Math.max(min,Math.round(value)));
    }
    function formatArea(value) { return value.toLocaleString('ru-RU', { minimumFractionDigits:2, maximumFractionDigits:2 }) + ' м²'; }
    function updateScope() {
      if (!scopeWidth) return;
      const width = clampNumber(scopeWidth,140);
      const height = clampNumber(scopeHeight,130);
      const qty = clampNumber(scopeQty,1);
      const one = width * height / 10000;
      const total = one * qty;
      let score = 0;
      if (total > 5) score++;
      if (qty > 3) score++;
      if (scopeOptions.has('Демонтаж')) score++;
      if (scopeOptions.has('Отделка откосов')) score++;
      document.getElementById('scopeAreaOne').textContent = formatArea(one);
      document.getElementById('scopeAreaTotal').textContent = formatArea(total);
      document.getElementById('scopeComplexity').textContent = score >= 3 ? 'Расширенная' : score >= 1 ? 'Средняя' : 'Стандартная';
    }
    if (scopeType) {
      [scopeType,scopeWidth,scopeHeight,scopeQty].forEach(el => el.addEventListener('input', function(e) {
        // Each field is independent; only clamp the field that fired if needed
        updateScope();
      }));
      for(const [el,def] of [[scopeWidth,140],[scopeHeight,130],[scopeQty,1]])el.addEventListener('blur',()=>{el.value=String(clampNumber(el,def));updateScope()});
      document.querySelectorAll('.scope-toggle').forEach(button => {
        button.addEventListener('click', () => {
          const option = button.dataset.scopeOption;
          if (scopeOptions.has(option)) scopeOptions.delete(option); else scopeOptions.add(option);
          button.classList.toggle('active', scopeOptions.has(option));
          updateScope();
        });
      });
      document.getElementById('resetScope').addEventListener('click', () => {
        scopeType.value='Окно'; scopeWidth.value=140; scopeHeight.value=130; scopeQty.value=1;
        scopeOptions.clear(); scopeOptions.add('Монтаж');
        document.querySelectorAll('.scope-toggle').forEach(btn=>{const on=btn.dataset.scopeOption==='Монтаж';btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',String(on))});
        updateScope();
      });
      document.getElementById('addScopeToRequest').addEventListener('click', () => {
        const width = clampNumber(scopeWidth,140);
        const height = clampNumber(scopeHeight,130);
        const qty = clampNumber(scopeQty,1);
        scopeWidth.value=String(width);scopeHeight.value=String(height);scopeQty.value=String(qty);updateScope();
        const optionsText = scopeOptions.size ? [...scopeOptions].join(', ').toLowerCase() : 'без дополнительных работ';
        const text = scopeType.value + ': ' + width + ' × ' + height + ' см, количество: ' + qty + ', ' + optionsText + '. Общая площадь: ' + document.getElementById('scopeAreaTotal').textContent + '.';
        const existing = document.getElementById('requestDetails').value.trim();
        // Repeated clicks on an identical recommendation/calculation are idempotent.
        const alreadyAdded=existing.split(/\r?\n/).some(line=>line.trim()===text);
        if(!alreadyAdded)document.getElementById('requestDetails').value = existing ? existing + '\n' + text : text;
        const scopeServiceIds={'Окно':'windows','Балконный блок':'balconies','Межкомнатная дверь':'interior-doors','Входная дверь':'entrance-doors','Роллета':'rollers','Ворота':'gates'};
      const title=services.find(service=>service.id===scopeServiceIds[scopeType.value])?.title;
      const serviceMatch=[...requestService.options].find(option=>option.value===title);
        if (serviceMatch) requestService.value = serviceMatch.value;
        invalidateRequest();
        focusDestination('request',true);
        showToast(alreadyAdded?'Расчёт уже в заявке':'Расчёт добавлен в заявку');
      });
      updateScope();
    }

    /* Gallery albums */
    const albums = {
      balconies: {
        title: 'Балконы',
        photos: [
          'assets/6c31d61d3c90a8f7e21f.webp',
          'assets/4029cd46478cfc7e2bcc.webp',
          'assets/557b6c3034a83b8ac5ed.webp',
          'assets/4424bb15170cad937584.webp',
          'assets/7e1faedced035ef459bc.webp',
          'assets/274173dc62c03ec4996c.webp',
          'assets/95abc51e8f693b4f576e.webp',
          'assets/04d05a62985dd7fe7570.webp',
        
          'assets/466f93fe5e893536ea71.webp',
          'assets/63f93c3932c0b02a5c0b.webp',
          'assets/16b22943b913d7bbea62.webp',
          'assets/5168cda643a8ff77514e.webp',
          'assets/95face86866d5d725caf.webp'
        ]
      },
      entrance: {
        title: 'Входные двери',
        photos: [
          'assets/6f2a7c97a38b9679de5e.webp',
          'assets/bd5f06bb5c3045b81227.webp',
          'assets/1c80b8f3e48f1f51c888.webp',
          'assets/5f8491f8df8b59d4903b.webp',
          'assets/6e9ce2d7f0230cca9392.webp',
          'assets/abaf3d331fb095ad2e07.webp',
          'assets/be945284e44c8e3bf87f.webp',
        ]
      },
      interior: {
        title: 'Межкомнатные двери',
        photos: [
          'assets/bd5f06bb5c3045b81227.webp',
          'assets/d1cdf31e1a469c12a291.webp',
          'assets/ada9db82e0d9d71241b7.webp',
          'assets/5c822508684e5cc337c0.webp',
          'assets/6e9ce2d7f0230cca9392.webp',
          'assets/57a774dec0f7a81d4ef1.webp',
          'assets/8f3dc04a307c7d8d2781.webp',
          'assets/0f25cccd24031e7bd0c5.webp',
          'assets/8b6751ca4dc2370cf9a4.webp',
          'assets/ce651644c5123f36ea26.jpg',
          'assets/44e1cb77b787163cac33.webp',
          'assets/dc927fda89b1eff5a324.webp',
          'assets/8f88ec248a1e39ba9bd2.webp',
        ]
      },
      windows: {
        title: 'Окна',
        photos: [
          'assets/f55402f8956e330a3e41.webp',
          'assets/e3ec11ce2e30771a9db0.webp',
          'assets/51cfe7b68a1ea19ed179.webp',
          'assets/e4b121b5df5d82f7bfe2.webp',
        ]
      },
      rollers: {
        title: 'Роллеты',
        photos: [
          'assets/1d41742f9070c6a63865.webp',
          'assets/1c80b8f3e48f1f51c888.webp',
          'assets/b04144ca2920b26d3df0.webp',
        ]
      },
      installations: {
        title: 'Инсталляции',
        photos: [
          'assets/59d79cc8509e24b15c2e.webp',
          'assets/eaa41708d6435b994436.webp',
          'assets/e9f4b1aba0dbc4416de1.webp',
          'assets/998273025614371543f6.webp'
        ]
      },
    };
    function openAlbum(key,opener) {
      const album = albums[key];
      const albumModal = document.getElementById('albumModal');
      const albumTitle = document.getElementById('albumTitle');
      const albumGrid = document.getElementById('albumGrid');
      if (!album || !albumModal || !albumGrid) {
        console.warn('Album modal missing or unknown key', key);
        return;
      }
      albumTitle.textContent = album.title;
      albumModal.dataset.currentAlbum = key;
      albumGrid.innerHTML = album.photos.map(function(src, idx) {
        return '<button class="album-thumb" type="button" data-album="' + key + '" data-index="' + idx + '" aria-label="Открыть фото ' + (idx+1) + '"><img src="' + src + '" alt="' + album.title + ' — фото ' + (idx+1) + '" loading="lazy" decoding="async"></button>';
      }).join('');
      openDialog(albumModal,opener,document.getElementById('albumClose'));
      // Size modal to real visible height (iframe / mobile chrome)
      (function sizeAlbumModal() {
        var h = window.innerHeight;
        try {
          if (window.visualViewport && window.visualViewport.height) h = window.visualViewport.height;
        } catch (e) {}
        albumModal.style.height = h + 'px';
        albumModal.style.maxHeight = h + 'px';
        document.documentElement.style.setProperty('--app-vh', h + 'px');
      })();
      albumModal.scrollTop = 0;
      var dialog = albumModal.querySelector('.album-dialog');
      if (dialog) dialog.scrollTop = 0;
      requestAnimationFrame(function() {
        albumModal.scrollTop = 0;
        if (dialog) dialog.scrollTop = 0;
      });
      setTimeout(function() { albumModal.scrollTop = 0; }, 50);
    }
    function openPhotoViewer(src,opener) {
      let viewer = document.getElementById('photoViewer');
      if (!viewer) {
        viewer = document.createElement('div');
        viewer.id = 'photoViewer';
        viewer.className = 'photo-viewer'; viewer.setAttribute('role','dialog'); viewer.setAttribute('aria-modal','true'); viewer.setAttribute('aria-label','Просмотр фото');viewer.inert=true;viewer.setAttribute('aria-hidden','true');
        viewer.innerHTML = '<button class="photo-viewer-close" type="button" aria-label="Закрыть">×</button><div class="photo-viewer-inner"><img alt="Просмотр фото"></div>';
        document.body.appendChild(viewer);
        viewer.addEventListener('click', function(e) {
          if (e.target === viewer || e.target.classList.contains('photo-viewer-close') || e.target.classList.contains('photo-viewer-inner')) {
            closePhotoViewer();
          }
        });
      }
      const img = viewer.querySelector('img');
      const inner = viewer.querySelector('.photo-viewer-inner');
      img.removeAttribute('style');
      img.src = src;
      viewer.scrollTop = 0;
      openDialog(viewer,opener,viewer.querySelector('button'));

      function layoutPhoto() {
        if(!viewer.classList.contains('open')||!inner)return;
        var vh = window.innerHeight;
        try {
          if (window.visualViewport && window.visualViewport.height) {
            vh = window.visualViewport.height;
          }
        } catch (e) {}
        // Always use the current visual viewport; a previously assigned height is stale after rotation.
        viewer.style.height = vh + 'px';
        viewer.style.maxHeight = vh + 'px';
        var ih = img.offsetHeight || 0;
        if (ih > 0 && ih < vh - 48) {
          inner.style.alignItems = 'center';
          inner.style.minHeight = vh + 'px';
          inner.style.paddingTop = '';
        } else {
          inner.style.alignItems = 'flex-start';
          inner.style.minHeight = vh + 'px';
        }
        viewer.scrollTop = 0;
      }
      viewer.layoutPhoto=layoutPhoto;img.onload=layoutPhoto;
      if (img.complete && img.naturalWidth) {
        layoutPhoto();
      } else {
        img.onload = layoutPhoto;
      }
      requestAnimationFrame(layoutPhoto);
    }
    function closePhotoViewer(restore=true) {closeDialog(document.getElementById('photoViewer'),restore)}
    function closeAlbum(restore=true) {
      const albumModal = document.getElementById('albumModal');
      if (!albumModal?.classList.contains('open')) return;
      closePhotoViewer(false);closeDialog(albumModal,restore);
    }
    document.addEventListener('click', function(e) {
      const closeBtn = e.target.closest && e.target.closest('#albumClose');
      if (closeBtn) closeAlbum();
      if (e.target && e.target.id === 'albumModal') closeAlbum();
    });
    // Nested dialogs are closed one layer at a time by controls.js.

    // Album covers
    document.querySelectorAll('.album-cover').forEach(function(item) {
      function open() { openAlbum(item.dataset.album,item); }
      item.addEventListener('click', open);
      item.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
    // Click photo inside album to enlarge
    document.addEventListener('click', function(e) {
      const thumb = e.target.closest && e.target.closest('.album-thumb');
      if (thumb && thumb.dataset.album != null) {
        e.preventDefault();
        const album = albums[thumb.dataset.album];
        const idx = Number(thumb.dataset.index);
        if (album && album.photos[idx]) openPhotoViewer(album.photos[idx],thumb);
      }
    });
    // Escape is handled centrally.

    /* Determine current navigation from the actual viewport, not just changed observer entries. */
    (function fixNavHighlight(){
      const sections=[...document.querySelectorAll('main section[id]')],links=[...document.querySelectorAll('.nav a,.mobile-nav a')];let queued=false,lastActive=null;
      function setActive(id){if(lastActive===id)return;lastActive=id;for(const link of links){const on=link.hash==='#'+id;link.classList.toggle('active',on);if(on)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}}
      function update(){queued=false;if(window.okoshko?.inTimeline()){setActive('home');return}const headerBottom=Math.max(0,header.getBoundingClientRect().bottom),line=Math.min(innerHeight-1,headerBottom+Math.max(20,(innerHeight-headerBottom)*.28));let id='';for(const sec of sections){const r=sec.getBoundingClientRect();if(r.top<=line&&r.bottom>line){id=sec.id;break}}setActive(id)}
      function schedule(){if(!queued){queued=true;requestAnimationFrame(update)}}
      addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('pageshow',schedule);update();
    })();

    document.getElementById('currentYear').textContent = new Date().getFullYear();
  