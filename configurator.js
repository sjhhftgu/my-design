(function controller(){
'use strict';
window.initOkoshkoConfigurator=function({requestService,showToast,prefersReducedMotion,focusDestination}){
 const root=document.querySelector('#configurator'),q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const preview=q('#windowPreview'),area=q('.window-preview-area'),canvas=q('#p9Canvas'),status=q('#p9PreviewStatus'),requestDetails=document.getElementById('requestDetails');
 const colors={'#ffffff':'Белый','#d9c1a7':'Бежевый','#6b4a38':'Коричневый','#3f4549':'Графит'};
 const modes={fixed:'Глухая',turn:'Поворотная','tilt-turn':'Поворотно-откидная'},hinges={left:'слева',right:'справа'};
 const glass={clear:'Прозрачное',matte:'Матовое',tinted:'Тонированное'},pack={one:'Однокамерный',two:'Двухкамерный',energy:'Энергосберегающий (уточнить состав)',ask:'Подобрать со специалистом'};
 const handles={white:'Белые',silver:'Серебристые',graphite:'Графитовые'},blindsColors={silver:'Серебристые',white:'Белые',beige:'Бежевые',graphite:'Графитовые'};
 const extraNames={sill:'Подоконник',outflow:'Отлив',slopes:'Откосы',lock:'Детский замок'};
 const quickNames={closed:'Глухое',left:'Открывается слева',right:'Открывается справа',both:'Открывается справа и слева',all:'Открываются все',custom:'Индивидуально'};
 const defaults=()=>({sashes:2,width:140,height:130,color:'#ffffff',panes:[{mode:'fixed',hinge:'left'},{mode:'fixed',hinge:'right'}],glass:'clear',pack:'ask',handle:'white',screen:0,blinds:false,blindColor:'silver',blindPosition:100,blindAngle:55,sill:false,sillColor:'white',outflow:false,slopes:false,lock:false,qty:1});
 const STORAGE='okoshko-configurator-p9-v1',CART='okoshko-configurator-p9-cart-v1';
 const clamp=(n,min,max,fallback)=>{if(typeof n!=='number'&&(typeof n!=='string'||n.length>16||!/^[-+]?\d+(?:\.\d+)?$/.test(n.trim())))return fallback;const a=Number(n);return Number.isFinite(a)?Math.min(max,Math.max(min,Math.round(a))):fallback};
 const pick=(v,dict,def)=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(dict,v)?v:def;
 function normalize(s){
   if(!s||typeof s!=='object'||Array.isArray(s))return defaults();
   const d=defaults(),n=clamp(s.sashes,1,3,d.sashes);
   d.sashes=n;d.width=clamp(s.width,70,260,140);d.height=clamp(s.height,70,220,130);d.qty=clamp(s.qty,1,20,1);
   d.color=pick(s.color,colors,d.color);
   d.panes=Array.from({length:n},(_,i)=>({mode:pick(s.panes?.[i]?.mode,modes,'fixed'),hinge:pick(s.panes?.[i]?.hinge,hinges,i===n-1?'right':'left')}));
   d.glass=pick(s.glass,glass,d.glass);d.pack=pick(s.pack,pack,d.pack);d.handle=pick(s.handle,handles,d.handle);
   d.screen=clamp(s.screen,0,n,0);if(d.screen&&d.panes[d.screen-1].mode==='fixed')d.screen=0;
   d.blindColor=pick(s.blindColor,blindsColors,d.blindColor);d.blindPosition=clamp(s.blindPosition,0,100,100);d.blindAngle=clamp(s.blindAngle,0,80,55);
   d.sillColor=s.sillColor==='frame'?'frame':'white';
   for(const k of ['blinds','sill','outflow','slopes','lock'])d[k]=s[k]===true;
   if(d.panes.every(p=>p.mode==='fixed'))d.lock=false;
   return d
 }
 const clone=s=>JSON.parse(JSON.stringify(s));
 let storageAvailable=true;
 function read(key,fallback){try{const raw=localStorage.getItem(key);if(raw!==null&&raw.length>131072)return fallback;try{return JSON.parse(raw)??fallback}catch{return fallback}}catch{storageAvailable=false;return fallback}}
 function store(key,v){try{localStorage.setItem(key,JSON.stringify(v));return true}catch{storageAvailable=false;return false}}
 function decodeCart(raw){
   if(!Array.isArray(raw))return null;
   const entries=[];let rejected=Math.max(0,raw.length-12);
   for(const item of raw.slice(0,12)){
     if(!item||typeof item!=='object'||Array.isArray(item)){rejected++;continue}
     const n=normalize(item);
     // A saved order is different from a draft: never turn a damaged record into
     // a new default window. All previous P9 versions wrote normalized entries.
     const fields=Object.keys(n).filter(k=>k!=='panes');
     if(fields.some(k=>item[k]!==n[k])||!Array.isArray(item.panes)||item.panes.length!==n.sashes||n.panes.some((p,i)=>item.panes[i]?.mode!==p.mode||item.panes[i]?.hinge!==p.hinge)){rejected++;continue}
     entries.push(n)
   }
   return {entries,rejected}
 }
 let state=normalize(read(STORAGE,null)),decodedCart=decodeCart(read(CART,[]))||{entries:[],rejected:0},cart=decodedCart.entries,cartRejected=decodedCart.rejected;
 let selected=0,demo=null,renderer=null,loading=false,failed=false,visible=false,updateFrame=0,editIndex=-1,viewMode='auto',lastRequestBlock='';
 let revision=0,renderedRevision=-1,scrollFrame=0;
 const setText=(sel,value)=>{const a=q(sel);if(a&&a.textContent!==String(value))a.textContent=String(value)};
 const draft=new Set(),committers=new Map();
 const commitPending=()=>{for(const el of [...draft])committers.get(el)?.()};
 const setValue=(sel,value)=>{const a=q(sel);if(a&&a.value!==String(value)&&!(draft.has(a)&&document.activeElement===a))a.value=String(value)};
 function mark(group,value){all(group+' .choice').forEach(b=>{const on=b.dataset.value===String(value);b.classList.toggle('active',on);if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(on))})}
 function quickMode(s){
   if(s.panes.every(p=>p.mode==='fixed'))return 'closed';
   if(s.panes.some(p=>p.mode==='tilt-turn'))return 'custom';
   const indexes=s.panes.map((p,i)=>p.mode==='turn'?i:-1).filter(i=>i>=0);
   if(indexes.length===1){const i=indexes[0];if(i===0&&s.panes[i].hinge==='left')return 'left';if(i===s.sashes-1&&s.panes[i].hinge==='right')return 'right';return 'custom'}
   if(s.sashes===3&&indexes.length===3&&s.panes[0].hinge==='left'&&s.panes[2].hinge==='right')return 'all';
   if(indexes.length===2&&indexes[0]===0&&indexes[1]===s.sashes-1&&s.panes[0].hinge==='left'&&s.panes[s.sashes-1].hinge==='right')return 'both';
   return 'custom'
 }
 function setQuick(value){
   const n=state.sashes;
   if(!Object.prototype.hasOwnProperty.call(quickNames,value)||value==='custom'||value==='all'&&n!==3||value==='both'&&n<2)return;
   state.panes=Array.from({length:n},(_,i)=>({mode:(value==='all'||value==='left'&&i===0||value==='right'&&i===n-1||value==='both'&&(i===0||i===n-1))?'turn':'fixed',hinge:value==='right'||i===n-1&&n>1?'right':'left'}));
   if(value==='right')selected=n-1;else selected=0;
   demo=null;change()
 }
 function paneNames(s){return s.panes.map((p,i)=>`${i+1}: ${modes[p.mode].toLowerCase()}${p.mode==='fixed'?'':`, петли ${hinges[p.hinge]}`}`).join('; ')}
 function summary(s){
   const a=[`${s.width} × ${s.height} см`,`${s.sashes} ${s.sashes===1?'створка':'створки'}`,`открывание: ${quickNames[quickMode(s)].toLowerCase()}`,`по створкам: ${paneNames(s)}`,`цвет рамы: ${colors[s.color].toLowerCase()}`,`стеклопакет: ${pack[s.pack].toLowerCase()}`,`стекло: ${glass[s.glass].toLowerCase()}`];
   if(s.panes.some(p=>p.mode!=='fixed'))a.push(`ручки: ${handles[s.handle].toLowerCase()}`);
   if(s.screen)a.push(`москитная сетка: створка ${s.screen}`);
   if(s.blinds)a.push(`жалюзи: ${blindsColors[s.blindColor].toLowerCase()}, спуск ${s.blindPosition}%, угол ${s.blindAngle}°`);
   for(const [k,name] of Object.entries(extraNames))if(s[k])a.push(k==='sill'?`подоконник: ${s.sillColor==='frame'?'в цвет рамы':'белый'}`:name.toLowerCase());
   a.push(`количество: ${s.qty} шт.`);
   return a.join(', ')
 }
 const mainOptimized=new URLSearchParams(location.search).get('hq-main')!=='control';
 let fallbackKey='';
 function fallback(){
   const w=state.width,h=state.height,ratio=w/h;
   const box=area.getBoundingClientRect();
   if(mainOptimized){const key=JSON.stringify([state,selected,demo,box.width,box.height]);if(key===fallbackKey)return;fallbackKey=key}
   const maxW=Math.max(1,box.width-46),maxH=Math.max(1,box.height-40),scale=Math.min(maxW/290,maxH/248,2.1);
   preview.style.setProperty('--sashes',state.sashes);preview.style.setProperty('--frame',state.color);
   preview.style.setProperty('--p9-glass',state.glass==='matte'?'#d4e5e9':state.glass==='tinted'?'#6c909d':'#b6d6e5');
   preview.style.width=w*scale+'px';preview.style.height=h*scale+'px';
   preview.innerHTML=state.panes.map((p,i)=>`<span class="sash ${p.mode==='fixed'?'fixed':p.hinge==='left'?'open-left':'open-right'} ${selected===i?'p9-picked':''} ${demo?.index===i?(demo.type==='tilt'?'p9-demo-tilt':p.hinge==='left'?'p9-demo-left':'p9-demo-right'):''}" data-pane="${i}"><i class="handle"></i>${state.blinds?'<i class="p9-blinds" style="--blind-position:'+state.blindPosition+'%;--blind-color:'+({silver:'#aeb4b6',white:'#e9e9e6',beige:'#d6c3a9',graphite:'#666b6f'}[state.blindColor])+'"></i>':''}</span>`).join('')+(state.screen?`<i class="p9-screen" aria-hidden="true" style="--screen-left:${(state.screen-1)/state.sashes*100}%;--screen-width:${100/state.sashes}%"></i>`:'');
   preview.setAttribute('aria-label',`${state.width} на ${state.height} см, ${state.sashes} створки, ${quickNames[quickMode(state)]}, ${colors[state.color]}${state.screen?`, москитная сетка: створка ${state.screen}`:''}`);
 }
 function render(){
   const n=state.sashes,s=state.panes[selected];if(!s)return;
   mark('#sashChoices',n);mark('#colorChoices',state.color);mark('#openingChoices',quickMode(state));
   all('#openingChoices [data-value]').forEach(b=>{b.hidden=b.dataset.value==='both'&&n<2||b.dataset.value==='all'&&n!==3||b.dataset.value==='custom'&&quickMode(state)!=='custom'});
   all('#p9PaneChoices button').forEach((b,i)=>{b.hidden=i>=n;b.classList.toggle('active',i===selected);b.setAttribute('aria-pressed',String(i===selected))});
   setValue('#p9PaneMode',s.mode);setValue('#p9Hinge',s.hinge);
   q('#p9Hinge').disabled=s.mode==='fixed';q('#p9DemoTurn').disabled=s.mode==='fixed';q('#p9DemoTilt').disabled=s.mode!=='tilt-turn';
   setText('#p9DemoTurn',demo?.index===selected&&demo.type==='turn'?'Закрыть':'Поворот');setText('#p9DemoTilt',demo?.index===selected&&demo.type==='tilt'?'Закрыть':'Откид');
   q('#p9DemoTurn').dataset.demoActive=String(demo?.index===selected&&demo.type==='turn');q('#p9DemoTilt').dataset.demoActive=String(demo?.index===selected&&demo.type==='tilt');
   for(const [id,value] of [['widthRange',state.width],['heightRange',state.height],['p9Width',state.width],['p9Height',state.height],['p9Pack',state.pack],['p9Glass',state.glass],['p9Handle',state.handle],['p9SillColor',state.sillColor],['p9BlindColor',state.blindColor],['p9BlindPosition',state.blindPosition],['p9BlindAngle',state.blindAngle],['p9Qty',state.qty]])setValue('#'+id,value);
   setText('#widthValue',state.width+' см');setText('#heightValue',state.height+' см');
   setText('#summarySize',`${state.width} × ${state.height} см`);setText('#summarySashes',n);setText('#summaryOpening',quickNames[quickMode(state)]);
   setText('#previewLabel',n+(n===1?' створка':' створки'));setText('#p9ColorLabel',colors[state.color]);
   setText('#p9PaneSummary',`${selected+1} · ${modes[s.mode]}`);setText('#p9ViewHint',state.screen?`Сетка: створка ${state.screen} · нажмите для выбора`:`Створка ${selected+1} · свайп ↔ для поворота`);canvas.setAttribute('aria-label',`${state.width} × ${state.height} см; ${state.sashes} ств.; ${quickNames[quickMode(state)]}; ${colors[state.color]}${state.screen?`; москитная сетка: створка ${state.screen}`:''}. Выбор створок доступен в настройках.`);
   setText('#p9BlindPositionLabel',state.blindPosition+'%');setText('#p9BlindAngleLabel',state.blindAngle+'°');
   const screen=q('#p9Screen'),opts=[['0','Без сетки'],...state.panes.map((p,i)=>[String(i+1),`Створка ${i+1}`,p.mode==='fixed'])];
   const signature=JSON.stringify(opts);
   if(screen.dataset.signature!==signature){screen.replaceChildren(...opts.map(([val,label,disabled])=>{const o=new Option(label,val);o.disabled=!!disabled;return o}));screen.dataset.signature=signature}
   screen.value=String(state.screen);
   for(const [id,key] of [['p9Blinds','blinds'],['p9Sill','sill'],['p9Outflow','outflow'],['p9Slopes','slopes'],['p9Lock','lock']])q('#'+id).checked=state[key];
   const fixedOnly=state.panes.every(p=>p.mode==='fixed');
   q('#p9Lock').disabled=fixedOnly;q('#p9Handle').disabled=fixedOnly;q('#p9Screen').disabled=fixedOnly;
   q('#p9Handle').title=fixedOnly?'Ручки доступны на открывающихся створках':'';q('#p9Screen').title=fixedOnly?'Сетка доступна на открывающихся створках':'';
   all('#p9Presets [data-preset]').forEach(b=>{const on=JSON.stringify(state)===JSON.stringify(presetState(b.dataset.preset));b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
   q('#p9BlindFields').hidden=!state.blinds;q('#p9SillField').hidden=!state.sill;
   setText('#p9ShapeHint',state.width/state.sashes<35?'Узкие створки: возможность изготовления уточним при замере.':'Размеры предварительные — специалист подтвердит возможность.');
   const extra=[state.screen,state.blinds,state.sill,state.outflow,state.slopes,state.lock].filter(Boolean).length;
   setText('#p9AdvancedSummary',`${pack[state.pack]}${extra?' · доп. '+extra:''}`);
   setText('#p9CartBadge',cart.reduce((a,x)=>a+x.qty,0)+' шт.'+(storageAvailable?'':' · в этой вкладке'));
   setText('#addConfigToRequest',editIndex>=0?'Сохранить изменения':'Добавить в заявку');q('#p95Editing').hidden=editIndex<0;setText('#p95EditingLabel',editIndex>=0?`Редактируется окно ${editIndex+1}`:'');
   q('#p9GoRequest').disabled=cart.length===0;
   fallback();
 }
 function draw(){
   updateFrame=0;
   if(renderer&&viewMode!=='scheme'&&visible){
     try{if(renderedRevision!==revision){renderer.update(clone(state),demo?{...demo}:null);renderedRevision=revision}else renderer.draw()}
     catch(e){renderer?.dispose();renderer=null;renderedRevision=-1;fallbackMode('3D недоступно · схема',true)}
   }
 }
 function scheduleDraw(){if(!updateFrame)updateFrame=requestAnimationFrame(draw)}
 function change({keepDemo=false,persist=true}={}){
   state=normalize(state);selected=Math.min(selected,state.sashes-1);
   if(!keepDemo||demo?.index!==selected||state.panes[selected].mode==='fixed')demo=null;
   if(persist)store(STORAGE,state);
   revision++;render();scheduleDraw()
 }
 function selectPane(i){if(i<0||i>=state.sashes)return;selected=i;demo=null;q('#p9PaneDetail').open=true;change()}
 function fallbackMode(label,canRetry=false){
   failed=canRetry;status.textContent=label;canvas.hidden=true;preview.hidden=false;area.dataset.mode='scheme';q('#p9RotateLeft').disabled=true;q('#p9RotateRight').disabled=true;q('#p9ViewReset').disabled=true;q('#p9ModeToggle').textContent=canRetry?'Повторить 3D':'3D-вид';q('#p9ModeToggle').title=canRetry?'Повторить загрузку модели':'Показать интерактивную модель';renderer?.setActive(false);
 }
 function readyMode(){
   failed=false;canvas.hidden=false;preview.hidden=true;area.dataset.mode='3d';status.textContent='Интерактивная модель';q('#p9RotateLeft').disabled=false;q('#p9RotateRight').disabled=false;q('#p9ViewReset').disabled=false;q('#p9ModeToggle').textContent='Схема';q('#p9ModeToggle').title='Показать облегчённую схему';renderer.setActive(visible);renderedRevision=-1;scheduleDraw();
 }
 let rendererScriptPromise=null;
 function ensureRenderer(){
   if(window.OkoshkoWindow3D)return Promise.resolve();
   if(rendererScriptPromise)return rendererScriptPromise;
   rendererScriptPromise=new Promise((resolve,reject)=>{
     const script=document.createElement('script');script.src='configurator-3d.js?v=p910';script.async=true;
     let done=false;const finish=error=>{if(done)return;done=true;clearTimeout(timer);script.onload=null;script.onerror=null;
       if(error){script.remove();rendererScriptPromise=null;reject(error)}else resolve()};
     const timer=setTimeout(()=>finish(Error('renderer load timeout')),9000);
     script.onload=()=>finish(window.OkoshkoWindow3D?null:Error('renderer unavailable'));
     script.onerror=()=>finish(Error('renderer script failed'));document.head.appendChild(script)
   });return rendererScriptPromise
 }
 async function load3D(force=false){
   if(loading||!visible&&!force||viewMode==='scheme')return;
   if(renderer){readyMode();return}
   loading=true;failed=false;status.textContent='Загрузка 3D-модели…';q('#p9ModeToggle').disabled=true;
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
   try{
     const [r]=await Promise.all([fetch('assets/configurator/window-mesh.json',{signal:controller.signal,cache:'force-cache'}),ensureRenderer()]);if(!r.ok)throw Error('mesh HTTP '+r.status);
     // Bound network data before JSON parsing, including chunked responses.
     const limit=2*1024*1024,declared=Number(r.headers.get('content-length')||0);if(declared>limit)throw Error('Mesh too large');
     let data;
     if(r.body?.getReader){const reader=r.body.getReader(),decoder=new TextDecoder();let bytes=0,content='';try{while(true){const next=await reader.read();if(next.done)break;bytes+=next.value.byteLength;if(bytes>limit){await reader.cancel();throw Error('Mesh too large')}content+=decoder.decode(next.value,{stream:true})}content+=decoder.decode();data=JSON.parse(content)}finally{reader.releaseLock()}}else{const content=await r.text();if(content.length>limit)throw Error('Mesh too large');data=JSON.parse(content)};if(data.format!=='okoshko-mesh-v1'||!data.parts?.sash)throw Error('mesh format');
     if(!window.OkoshkoWindow3D)throw Error('renderer unavailable');
     renderer=window.OkoshkoWindow3D.create(canvas,data,selectPane);
     if(viewMode!=='scheme')readyMode();else fallbackMode('Схематичный вид');
   }catch(e){fallbackMode('Облегчённая схема · 3D недоступно',true)}
   finally{clearTimeout(timer);controller.abort();loading=false;q('#p9ModeToggle').disabled=false}
 }
 function toggleMode(){
   if(area.dataset.mode==='3d'){viewMode='scheme';fallbackMode('Схематичный вид')}
   else{viewMode='auto';failed=false;load3D(true)}
 }
 function setDimensions(key,value){
   state[key]=clamp(value,key==='width'?70:70,key==='width'?260:220,state[key]);
   demo=null;change()
 }
 function renderCart(){
   const list=q('#p9CartList');list.replaceChildren();
   if(!cart.length){const p=document.createElement('p');p.className='p9-muted';p.textContent='Собранные окна появятся здесь.';list.append(p)}
   cart.forEach((s,i)=>{
     const row=document.createElement('div');row.className='p9-cart-row';
     const info=document.createElement('span');info.textContent=`${i+1}. ${s.width} × ${s.height} см · ${s.sashes} ств. · ${s.qty} шт. · ${colors[s.color]}`;
     const edit=document.createElement('button');edit.type='button';edit.textContent='Изменить';edit.className='p9-quiet';edit.dataset.edit=String(i);edit.setAttribute('aria-label',`Изменить окно ${i+1}`);
     const del=document.createElement('button');del.type='button';del.textContent='Убрать';del.className='p9-quiet';del.dataset.remove=String(i);del.setAttribute('aria-label',`Убрать окно ${i+1}`);
     row.append(info,edit,del);list.append(row)
   });
   setText('#p9CartBadge',cart.reduce((a,x)=>a+x.qty,0)+' шт.'+(storageAvailable?'':' · в этой вкладке'));q('#p9GoRequest').disabled=!cart.length;
   q('#p9ClearCart').disabled=!cart.length;q('#p9CopyCart').disabled=!cart.length;
 }
 const cartNotice=document.getElementById('p94CartNotice');
 let manualConflict=false;
 function syncNotice(){
   const missing=cart.length>0&&(!lastRequestBlock||!requestDetails.value.includes(lastRequestBlock));
   cartNotice.hidden=!missing&&!manualConflict&&!cartRejected;
   const messages=[];
   if(manualConflict)messages.push('Ранее изменённый вручную текст сохранён. Проверьте, нет ли повторяющихся или устаревших размеров.');
   if(missing)messages.push('Сохранённые окна не включены в этот текст. При необходимости восстановите комплектацию.');
   if(cartRejected)messages.push('Некоторые сохранённые комплектации повреждены ('+cartRejected+'). Они не включены в заявку; проверьте список окон.');
   cartNotice.querySelector('span').textContent=messages.join(' ');
   cartNotice.querySelector('#p94RestoreCart').hidden=!missing;
   cartNotice.querySelector('#p94ReviewCart').hidden=!manualConflict&&!cartRejected;
 }
 function syncRequest(selectWindowService=false){
   const start='Окна из конструктора:',end='Конец комплектации окон.';
   let current=requestDetails.value.trim();
   const previous=lastRequestBlock;
   const a=previous?current.indexOf(previous):-1;
   // Remove only the exact block actually generated by this instance. If the
   // customer edited it, preserve their text and explicitly flag it for review.
   if(a>=0)current=(current.slice(0,a)+current.slice(a+previous.length)).trim();
   else if(previous&&current.includes(start)&&current.includes(end))manualConflict=true;
   const block=cart.length?start+'\n'+cart.map((s,i)=>`Окно ${i+1}: ${summary(s).replace(/\.$/,'')}.`).join('\n')+'\nПараметры предварительные; подтвердить после замера.\n'+end:'';
   const next=block&&!current.includes(block)?[current,block].filter(Boolean).join('\n\n'):current;
   const changed=next!==requestDetails.value;
   requestDetails.value=next;lastRequestBlock=block;
   if(cart.length&&selectWindowService)requestService.value='Оконные системы';
   if(changed||selectWindowService)requestDetails.dispatchEvent(new Event('input',{bubbles:true}));
   syncNotice();
 }
 function readSharedCart(){try{const raw=localStorage.getItem(CART);if(raw===null)return {entries:[],rejected:0};if(raw.length>131072)return null;return decodeCart(JSON.parse(raw))}catch{return null}}
 function refreshCart(notify=true){
   if(!storageAvailable)return false;
   const shared=readSharedCart();if(!shared)return false;
   if(JSON.stringify(shared.entries)===JSON.stringify(cart)){if(cartRejected!==shared.rejected){cartRejected=shared.rejected;syncNotice()}return false}
   const editing=editIndex>=0;cart=shared.entries;cartRejected=shared.rejected;editIndex=-1;renderCart();render();syncRequest();
   if(notify)showToast(editing?'Список окон изменён в другой вкладке. Черновик сохранён; выберите окно для редактирования заново.':'Список окон обновлён из другой вкладки.');
   return true;
 }
 addEventListener('storage',e=>{if(e.key===CART||e.key===null)refreshCart()});
 requestDetails.addEventListener('input',syncNotice);
 document.getElementById('p94RestoreCart').addEventListener('click',()=>{refreshCart(false);syncRequest();showToast('Актуальная комплектация добавлена; проверьте текст заявки')});
 document.getElementById('p94ReviewCart').addEventListener('click',()=>{manualConflict=false;cartRejected=0;syncNotice()});
 document.getElementById('resetRequest').addEventListener('click',()=>{manualConflict=false;queueMicrotask(syncNotice)});
 function saveCart(selectWindowService=false){if(store(CART,cart))cartRejected=0;renderCart();syncRequest(selectWindowService)}
 function add(){
   if(refreshCart()){showToast('Список окон изменился в другой вкладке. Проверьте его и повторите действие.');return}
   commitPending();const first=cart.length===0&&!requestDetails.value.trim();
   if(state.width/state.sashes<20){showToast('Уточните ширину: створки слишком узкие для предварительной схемы');return}
   const editingExisting=editIndex>=0;
   if(editIndex>=0){cart[editIndex]=clone(state);editIndex=-1}
   else if(cart.length>=12){showToast('До 12 конфигураций в одной заявке');return}
   else cart.push(clone(state));
   saveCart(first);render();window.okoshkoGoal?.(editingExisting?'window_edited':'window_added');showToast(storageAvailable?'Окно добавлено в заявку — можно собрать ещё':'Окно добавлено. Хранилище недоступно: сохраните заявку до закрытия вкладки.')
 }
 function goRequest(){
   refreshCart();if(!cart.length)return;syncRequest();focusDestination('request',true)
 }
 function presetState(type){
   const d=defaults();
   if(type==='flat'){d.panes[0]={mode:'tilt-turn',hinge:'left'};d.pack='two'}
   else if(type==='house'){d.width=160;d.height=140;d.panes[0]={mode:'tilt-turn',hinge:'left'};d.panes[1]={mode:'turn',hinge:'right'};d.pack='energy'}
   else if(type==='balcony'){d.sashes=3;d.width=210;d.height=140;d.panes=[{mode:'turn',hinge:'left'},{mode:'fixed',hinge:'left'},{mode:'turn',hinge:'right'}]}
   return d;
 }
 function preset(type){draft.clear();state=presetState(type);selected=0;demo=null;change();showToast('Пример комплектации выбран, детали уточним')
 }
 q('#sashChoices').addEventListener('click',e=>{const b=e.target.closest('[data-value]');if(!b)return;const n=clamp(b.dataset.value,1,3,state.sashes);state.sashes=n;state.panes=Array.from({length:n},(_,i)=>state.panes[i]||{mode:'fixed',hinge:i===n-1?'right':'left'});selected=Math.min(selected,n-1);change()});
 q('#openingChoices').addEventListener('click',e=>{const b=e.target.closest('[data-value]');if(b&&!b.hidden&&b.tagName==='BUTTON')setQuick(b.dataset.value)});
 q('#colorChoices').addEventListener('click',e=>{const b=e.target.closest('[data-value]');if(b){state.color=pick(b.dataset.value,colors,state.color);change()}});
 q('#p9PaneChoices').addEventListener('click',e=>{const b=e.target.closest('[data-pane]');if(b&&!b.hidden)selectPane(Number(b.dataset.pane))});
 preview.addEventListener('click',e=>{const b=e.target.closest('[data-pane]');if(b)selectPane(Number(b.dataset.pane))});
 q('#p9PaneMode').addEventListener('change',e=>{state.panes[selected].mode=pick(e.target.value,modes,'fixed');change()});
 q('#p9Hinge').addEventListener('change',e=>{state.panes[selected].hinge=pick(e.target.value,hinges,'left');change()});
 for(const type of ['turn','tilt'])q(type==='turn'?'#p9DemoTurn':'#p9DemoTilt').addEventListener('click',()=>{if(state.panes[selected].mode==='fixed'||type==='tilt'&&state.panes[selected].mode!=='tilt-turn')return;demo=demo?.index===selected&&demo.type===type?null:{index:selected,type};change({keepDemo:true,persist:false})});
 for(const [id,key] of [['widthRange','width'],['heightRange','height']]){
   const range=q('#'+id),numeric=q(key==='width'?'#p9Width':'#p9Height');
   range.addEventListener('input',()=>{draft.delete(numeric);setDimensions(key,range.value)});
   numeric.addEventListener('input',()=>{draft.add(numeric);const v=numeric.valueAsNumber;if(Number.isInteger(v)&&v>=Number(numeric.min)&&v<=Number(numeric.max)){setDimensions(key,v)}});
   const commit=()=>{const v=numeric.valueAsNumber;draft.delete(numeric);if(Number.isFinite(v))setDimensions(key,v);numeric.value=String(state[key]);};
   committers.set(numeric,commit);
   numeric.addEventListener('change',commit);
   numeric.addEventListener('blur',()=>{if(draft.has(numeric))commit();else numeric.value=String(state[key])});
 }
 const selects=[['p9Pack','pack'],['p9Glass','glass'],['p9Handle','handle'],['p9Screen','screen'],['p9BlindColor','blindColor'],['p9SillColor','sillColor']];
 for(const [id,key] of selects)q('#'+id).addEventListener('change',e=>{state[key]=key==='screen'?Number(e.target.value):e.target.value;change({keepDemo:true})});
 for(const [id,key] of [['p9BlindPosition','blindPosition'],['p9BlindAngle','blindAngle']])q('#'+id).addEventListener('input',e=>{state[key]=Number(e.target.value);change({keepDemo:true})});
 const qtyField=q('#p9Qty');
 qtyField.addEventListener('input',()=>{draft.add(qtyField);const v=qtyField.valueAsNumber;if(Number.isInteger(v)&&v>=1&&v<=20){state.qty=v;change({keepDemo:true})}});
 const commitQty=()=>{const v=qtyField.valueAsNumber;draft.delete(qtyField);state.qty=clamp(v,1,20,state.qty);change({keepDemo:true});qtyField.value=String(state.qty)};
 committers.set(qtyField,commitQty);qtyField.addEventListener('change',commitQty);qtyField.addEventListener('blur',()=>{if(draft.has(qtyField))commitQty();else qtyField.value=String(state.qty)});
 for(const [id,key] of [['p9Blinds','blinds'],['p9Sill','sill'],['p9Outflow','outflow'],['p9Slopes','slopes'],['p9Lock','lock']])q('#'+id).addEventListener('change',e=>{state[key]=e.target.checked;change({keepDemo:true})});
 q('#p9ModeToggle').addEventListener('click',toggleMode);q('#p9RotateLeft').addEventListener('click',()=>renderer?.rotate(-.22));q('#p9RotateRight').addEventListener('click',()=>renderer?.rotate(.22));q('#p9ViewReset').addEventListener('click',()=>renderer?.resetView());
 q('#p9Presets').addEventListener('click',e=>{const b=e.target.closest('[data-preset]');if(b)preset(b.dataset.preset)});
 q('#p9Reset').addEventListener('click',()=>{draft.clear();state=defaults();selected=0;demo=null;editIndex=-1;q('#p9PaneDetail').open=false;q('#p9Advanced').open=false;renderer?.resetView();change();showToast('Настройки окна сброшены')});
 q('#p95CancelEdit').addEventListener('click',()=>{if(refreshCart()||editIndex<0)return;state=clone(cart[editIndex]);editIndex=-1;draft.clear();demo=null;change();showToast('Редактирование отменено. Окно в заявке не изменилось');q('#p9Reset').focus({preventScroll:true})});
 q('#addConfigToRequest').addEventListener('click',add);q('#p9GoRequest').addEventListener('click',goRequest);
 q('#p9CartList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
   if((b.dataset.edit!==undefined||b.dataset.remove!==undefined)&&refreshCart()){showToast('Список изменён в другой вкладке; повторите действие.');return}
   if(b.dataset.edit!==undefined){const i=Number(b.dataset.edit);if(!cart[i])return;draft.clear();state=clone(cart[i]);editIndex=i;selected=0;demo=null;change();focusDestination('configurator',true)}
   if(b.dataset.remove!==undefined){const i=Number(b.dataset.remove);if(!cart[i])return;cart.splice(i,1);if(editIndex===i)editIndex=-1;else if(editIndex>i)editIndex--;saveCart();render()}
 });
 q('#p9ClearCart').addEventListener('click',()=>{if(refreshCart())return;cart=[];editIndex=-1;saveCart();render();showToast('Список окон очищен')});
 q('#p9CopyCart').addEventListener('click',async()=>{
   refreshCart();if(!cart.length)return;
   const text=cart.map((s,i)=>`Окно ${i+1}: ${summary(s)}`).join('\n');
   try{if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');await navigator.clipboard.writeText(text);showToast('Комплектация скопирована')}
   catch{showToast('Не удалось скопировать. Текст доступен в заявке.')}
 });
 function active(v){if(v===visible)return;visible=v;if(v)window.okoshko?.releaseOutside();if(renderer){renderer.setActive(v&&viewMode!=='scheme');if(v){renderedRevision=-1;scheduleDraw()}}else if(v&&!failed){if(navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType||'')){viewMode='scheme';fallbackMode('Лёгкая схема · 3D по желанию')}else load3D()}}
 if(window.IntersectionObserver){const obs=new IntersectionObserver(es=>{for(const e of es)if(e.target===area)active(e.isIntersecting)}, {rootMargin:'120px 0px'});obs.observe(area)}
 else{const check=()=>{const r=area.getBoundingClientRect();active(r.bottom>-120&&r.top<innerHeight+120)};addEventListener('scroll',check,{passive:true});addEventListener('resize',check);check()}
 if(window.ResizeObserver){new ResizeObserver(()=>{fallback();scheduleDraw()}).observe(area)}else addEventListener('resize',()=>{fallback();scheduleDraw()},{passive:true});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer?.dispose();renderer=null;renderedRevision=-1;fallbackMode('3D отключено · схема',true)});
 canvas.addEventListener('webglcontextrestored',()=>{failed=false;if(viewMode!=='scheme'&&visible)load3D()});
 addEventListener('pagehide',()=>{renderer?.setActive(false)});
 addEventListener('pageshow',()=>{refreshCart(false);renderer?.setActive(!document.hidden&&visible&&viewMode!=='scheme');if(visible){renderedRevision=-1;scheduleDraw()}});
 document.addEventListener('visibilitychange',()=>{renderer?.setActive(!document.hidden&&visible&&viewMode!=='scheme')});
 // Avoid sticky controls covering the independent floating contact buttons.
 function syncSticky(){
    scrollFrame=0;if(window.okoshko?.heroVisible()){document.body.classList.remove('p9-in-config','p912-config-landscape');return}const r=root.getBoundingClientRect(),inConfig=r.top<innerHeight*.7&&r.bottom>innerHeight*.5,enabled=innerWidth<=760&&innerHeight>=500&&innerHeight>innerWidth&&inConfig;
    document.body.classList.toggle('p9-in-config',enabled);document.body.classList.toggle('p912-config-landscape',inConfig&&innerWidth<=1000&&innerHeight<=520&&innerWidth>innerHeight)
  }
 addEventListener('scroll',()=>{if(!scrollFrame&&(!window.okoshko?.heroVisible()||document.body.classList.contains('p9-in-config')||document.body.classList.contains('p912-config-landscape')))scrollFrame=requestAnimationFrame(syncSticky)},{passive:true});addEventListener('resize',syncSticky);
 root.addEventListener('focusin',e=>{
   if(!e.target.matches('input,select,button,summary')||!e.target.closest('.config-panel')||innerWidth>760||innerHeight<700||innerWidth>innerHeight)return;
   const pr=q('.preview-panel').getBoundingClientRect(),r=e.target.getBoundingClientRect(),header=document.querySelector('#header').getBoundingClientRect().bottom;
   if(pr.top<=header+12&&r.top<pr.bottom+6&&r.bottom>header)scrollBy({top:r.top-pr.bottom-12,behavior:'instant'});
 });
 render();renderCart();if(cart.length)syncRequest(true);else syncNotice();syncSticky();
 window.okoshkoConfig={getState:()=>clone(state),getCart:()=>clone(cart),stats:()=>({revision,renderedRevision,selected,demo:demo?{...demo}:null,visible,loading,failed,mode:area.dataset.mode||'scheme',renderer:renderer?.stats()||null,editIndex}),summary:()=>summary(state),reviewRequest:()=>{if(!manualConflict)return true;syncNotice();cartNotice.scrollIntoView({block:'nearest',behavior:prefersReducedMotion?'auto':'smooth'});showToast('Проверьте изменённую вручную комплектацию и подтвердите текст.');return false}};
}
})();