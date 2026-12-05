/* helper.js — плавающий помощник редактирования. Отдельный модуль: можно развивать независимо от app.js.
   Кнопка #fp (включается в Настройки → Вид): тап — Play/Stop (обработчик в app.js), долгое нажатие (HOLD мс) — веер инструментов.
   При бездействии (IDLE мс) кнопка уходит в тень (класс .idle); просыпается только от касания самой кнопки/веера, не от касаний по экрану.
   Добавить свой инструмент:  Helper.register({id, label, icon, run(), on(), show()})
   id — уникальное имя; label — подпись; icon — содержимое svg 24×24 (контур); run() — действие;
   on() — подсветка (необязательно); show() — когда показывать (необязательно, например S.view=='roll').
   Зависит от project.js ($, S, sel) и app.js (chg, toast) — вызовы только во время работы, порядок загрузки: после app.js. */
const Helper=(()=>{
 const tools=[],HOLD=450,IDLE=3500,fp=$('fp'),hp=document.createElement('div');
 let hold=0,swal=0,idle=0,shut=0;hp.id='hp';document.body.appendChild(hp);
 const svg=p=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
 const vis=()=>tools.filter(t=>!t.show||t.show());
 function register(t){const i=tools.findIndex(x=>x.id==t.id);if(i>=0)tools[i]=t;else tools.push(t)}
 function build(){hp.innerHTML='';vis().forEach(t=>{const b=document.createElement('button');b.title=t.label||t.id;b.innerHTML=svg(t.icon||'');b.classList.toggle('on',!!(t.on&&t.on()));b.onclick=()=>{close();try{t.run()}catch(e){console.error(e)}};hp.appendChild(b)})}
 function open(){build();if(!hp.children.length){toast('Инструменты помощника — в редакторе');return}hp.classList.add('open');clearTimeout(shut);shut=setTimeout(close,6000)}
 function close(){hp.classList.remove('open');clearTimeout(shut)}
 function wake(){fp.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{if(!hp.classList.contains('open')&&!document.body.classList.contains('ov'))fp.classList.add('idle')},IDLE)}
 fp.addEventListener('pointerdown',()=>{wake();clearTimeout(hold);hold=setTimeout(()=>{hold=0;swal=1;try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}open()},HOLD)});
 ['pointerup','pointercancel','pointerleave'].forEach(t=>fp.addEventListener(t,()=>{clearTimeout(hold);if(swal)setTimeout(()=>{swal=0},350)}));
 fp.addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('pointerdown',e=>{if(hp.classList.contains('open')&&!(e.target.closest&&e.target.closest('#hp,#fp')))close()},{capture:true,passive:true});
 wake();
 return{register,open,close,wake,tools,swallow(){const s=swal;swal=0;return s}};
})();

/* инструменты по умолчанию: режимы редактора (те же, что кнопки панели) */
(()=>{
 const mode=m=>()=>{S.mode=m;if(m!='sel')sel.clear();chg()},inRoll=()=>S.view=='roll';
 [['draw','Карандаш','<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z"/><path d="M14.5 6.5l3 3"/>'],
  ['erase','Ластик','<path d="M7 21h13"/><path d="M5.5 15.5l9-9a2 2 0 012.8 0l2.2 2.2a2 2 0 010 2.8L11 20.5H8l-2.5-2.5a2 2 0 010-2.5z"/>'],
  ['hand','Рука (прокрутка)','<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'],
  ['sel','Выделение рамкой','<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 3"/>']
 ].forEach(([id,label,icon])=>Helper.register({id,label,icon,run:mode(id),on:()=>S.mode==id,show:inRoll}));
})();

(self.__mods=self.__mods||[]).push('helper');
