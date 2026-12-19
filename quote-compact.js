(()=>{
 'use strict';
 const q=document.querySelector('#quickQuote');if(!q)return;
 const get=id=>q.querySelector('#'+id);
 const types={warm:'Сохранить тепло',quiet:'Уменьшить шум',safe:'Повысить защиту',design:'Обновить интерьер'};
 const notes={warm:'Обсудим стеклопакет, прижим створок и монтаж.',quiet:'Укажи, откуда идёт шум. Специалист подберёт стеклопакет и монтаж под условия.',safe:'Подберём подходящее решение для защиты проёма.',design:'Помогут фото помещения и пример цвета или стиля.'};
 const w=get('quoteWidth'),h=get('quoteHeight'),qty=get('quoteQty'),unknown=get('quoteNoSize'),goal=get('quoteGoal'),out=get('quoteArea'),status=get('quoteStatus'),box=get('quoteDraftBlock'),draft=get('quoteDraft'),max=get('quoteMax');
 let lastCopied='';
 const show=s=>{status.hidden=false;status.textContent=s};
 const changed='Данные изменились. Скопируй обновлённый текст перед отправкой.';
 function stillCurrent(text,tab){const current=message();if(current===text)return true;draft.value=current;try{tab?.close()}catch{}show(changed);return false;}
 const size=input=>input.value&&input.validity.valid?input.valueAsNumber:null;
 const units=()=>Number.isInteger(qty.valueAsNumber)&&qty.validity.valid?qty.valueAsNumber:1;
 function sync(){
  w.disabled=h.disabled=unknown.checked;
  const both=!unknown.checked&&size(w)&&size(h);
  out.value=both?'Общая площадь: '+(size(w)*size(h)*units()/10000).toLocaleString('ru-RU',{maximumFractionDigits:2})+' м²':'';
  const n=get('quoteAdviceText');n.hidden=!notes[goal.value];n.textContent=notes[goal.value]||'';
 }
 function message(){
  const type=get('quoteType').value, width=unknown.checked?null:size(w), height=unknown.checked?null:size(h);
  const object=get('quoteObject').value, work=[...q.querySelectorAll('[data-work]:checked')].map(e=>e.dataset.work);
  const rows=['Здравствуйте! Подскажите, пожалуйста, ориентировочную стоимость.','Что нужно: '+type+'.'];
  rows.push(width&&height?'Размеры: '+width+' × '+height+' см.':width?'Ширина: '+width+' см. Высоту подскажу позже.':height?'Высота: '+height+' см. Ширину подскажу позже.':'Размеры не указаны. Можете подсказать, как их снять?');
  rows.push('Количество: '+units()+'.');
  if(work.length)rows.push('Допработы: '+work.join(', ')+'.');
  if(object)rows.push('Объект: '+object+'.');if(types[goal.value])rows.push('Задача: '+types[goal.value]+'.');
  return rows.join('\n');
 }
 function valid(){const bad=[w,h,qty].find(el=>!el.disabled&&(el.validity.badInput||(el.value&&!el.validity.valid)));if(!bad)return true;
  if(bad===qty)get('quoteExtras').open=true;
  show(bad===qty?'Количество должно быть от 1 до 50.':'Укажи размер от 30 до 1000 см или оставь поле пустым.');bad.focus();bad.reportValidity();return false;}
 function refresh(){sync();if(!box.hidden){const text=message();if(draft.value!==text){draft.value=text;if(lastCopied&&lastCopied!==text)show(changed);}}}
 q.addEventListener('input',refresh);q.addEventListener('change',refresh);sync();
 max.addEventListener('click',async()=>{
  if(!valid())return;const text=message();draft.value=text;box.hidden=false;
  if(!navigator.clipboard?.writeText){show('Скопируй готовый текст вручную и открой MAX ниже.');draft.focus();draft.select();return;}
  max.disabled=true;let tab=null,saved=false;
  try{
   const write=navigator.clipboard.writeText(text);
   try{tab=window.open('about:blank','_blank');if(tab)tab.opener=null;}catch{}
   await write;saved=true;lastCopied=text;if(!stillCurrent(text,tab))return;
   if(tab&&!tab.closed){tab.location.href=max.dataset.destination;try{window.okoshkoGoal?.('max_click')}catch{}show('Текст скопирован. Вставь его в MAX и отправь.');}
   else show('Текст скопирован. Если MAX не открылся, нажми «Открыть MAX» ниже.');
  }catch{try{tab?.close()}catch{}show(saved?'Текст скопирован. Открой MAX по ссылке ниже.':'Браузер не скопировал текст. Выдели его и скопируй вручную.');if(!saved){draft.focus();draft.select();}}
  finally{max.disabled=false;}
 });
 get('quoteCopy').addEventListener('click',async()=>{
  if(!valid())return;const text=message();draft.value=text;
  try{await navigator.clipboard.writeText(text);lastCopied=text;if(stillCurrent(text,null))show('Текст скопирован. Открой MAX, вставь и отправь.');}
  catch{draft.focus();draft.select();show('Текст выделен. Скопируй его вручную.');}
 });
})();