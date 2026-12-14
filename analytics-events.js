(function(){
'use strict';
const allowed=new Set(["phone_click","telegram_click","vk_click","max_click","ok_click","configurator_open","configurator_use","window_added","window_edited","request_prepared","request_channel_open","request_copied"]);
if(window.parent===window||location.origin!=='https://sjhhftgu.github.io'||!/^\/my-design\/(?:index\.html)?$/.test(location.pathname))return;
const sent=new Set(),once=new Set(['configurator_open','configurator_use']);
function emit(goal){
 if(!allowed.has(goal)||(once.has(goal)&&sent.has(goal)))return;
 if(once.has(goal))sent.add(goal);
 try{window.parent.postMessage({type:'okoshko:goal:v1',goal},'https://okoshkolnr.tilda.ws')}catch{}
}
window.okoshkoGoal=emit;
function attach(){
 const section=document.querySelector('#configurator');
 if(section&&window.IntersectionObserver){
  const target=section.querySelector('.preview-panel')||section.querySelector('h2')||section;
  const io=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){emit('configurator_open');io.disconnect()}},{threshold:.15});
  io.observe(target)
 }
 document.addEventListener('change',e=>{if(e.isTrusted&&e.target.closest('#configurator'))emit('configurator_use')},{passive:true});
 document.addEventListener('click',e=>{
  if(!e.isTrusted||e.defaultPrevented)return;
  if(e.target.closest('#configurator button'))emit('configurator_use');
  const a=e.target.closest('a[href]');if(!a||a.closest('#requestResult')||a.classList.contains('send-option'))return;
  const href=a.getAttribute('href')||'';
  if(/^tel:/i.test(href)){emit('phone_click');return}
  try{const u=new URL(href,location.href),names={'t.me':'telegram_click','vk.ru':'vk_click','vk.com':'vk_click','max.ru':'max_click','ok.ru':'ok_click'};if(u.protocol==='https:'&&names[u.hostname])emit(names[u.hostname])}catch{}
 },{passive:true})
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();