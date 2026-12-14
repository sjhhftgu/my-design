(function(){
'use strict';
const allowed=new Set(["phone_click","telegram_click","vk_click","max_click","ok_click","configurator_open","configurator_use","window_added","window_edited","request_prepared","request_channel_open","request_copied"]);
if(window.parent===window||location.origin!=='https://sjhhftgu.github.io'||!/^\/my-design\/(?:index\.html)?$/.test(location.pathname))return;
const sent=new Set(),once=new Set(['configurator_open','configurator_use']);
const parentOrigin='https://okoshkolnr.tilda.ws';
let permitted=false,footerButton=null,visible=false,connected=false,observer;
function post(data){try{window.parent.postMessage(data,parentOrigin)}catch{}}
function ready(){if(!connected)post({type:'okoshko:analytics:ready:v2'})}
function footer(){
 if(footerButton)return true;
 const bottom=document.querySelector('.footer-bottom');if(!bottom)return false;
 const b=document.createElement('button');b.id='okoshko-cookie-settings-footer';b.type='button';
 b.textContent='Настройки cookie';b.style.cssText='background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:4px 0;text-decoration:underline;text-underline-offset:3px;text-align:left';
 b.addEventListener('click',()=>post({type:'okoshko:analytics:open:v2'}));bottom.appendChild(b);footerButton=b;return true
}
window.addEventListener('message',e=>{
 if(e.origin!==parentOrigin||e.source!==window.parent||!e.data||typeof e.data!=='object')return;
 if(e.data.type==='okoshko:analytics:state:v2'&&typeof e.data.allowed==='boolean'){
  connected=true;permitted=e.data.allowed;
  if(footer())post({type:'okoshko:analytics:footer:v2'});
  if(permitted&&visible)emit('configurator_open')
 }
 if(e.data.type==='okoshko:analytics:focus:v2')footerButton?.focus({preventScroll:true})
});
function emit(goal){
 if(!permitted||!allowed.has(goal)||(once.has(goal)&&sent.has(goal)))return;
 if(once.has(goal))sent.add(goal);
 if(goal==='configurator_open')observer?.disconnect();
 try{window.parent.postMessage({type:'okoshko:goal:v1',goal},'https://okoshkolnr.tilda.ws')}catch{}
}
window.okoshkoGoal=emit;
function attach(){
 ready();for(const ms of [150,500,1500,3500])setTimeout(ready,ms);
 const section=document.querySelector('#configurator');
 if(section&&window.IntersectionObserver){
  const target=section.querySelector('.preview-panel')||section.querySelector('h2')||section;
  observer=new IntersectionObserver(entries=>{visible=entries.some(x=>x.isIntersecting);if(visible&&permitted)emit('configurator_open')},{threshold:.15});
  observer.observe(target)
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