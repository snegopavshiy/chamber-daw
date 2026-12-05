/* debug.js — журнал ошибок. Грузится первым, ни от чего не зависит. */
const APP_VER='0.5.3.9',EXPECT=['instruments','fx','project','engine','exporters','theory','app','helper'];
(function(){
 const L=[],t0=Date.now();let bad=0,panel,pre,badge,cb;
 const fmt=a=>a.map(x=>{try{return typeof x=='string'?x:x instanceof Error?(x.stack||x.message):JSON.stringify(x)}catch(e){return String(x)}}).join(' ');
 const env=()=>['Chamber DAW v'+APP_VER,navigator.userAgent,'screen '+screen.width+'x'+screen.height+' dpr '+devicePixelRatio,'standalone '+(matchMedia('(display-mode: standalone)').matches||!!navigator.standalone),'modules '+(self.__mods||[]).join(','),'state '+(()=>{try{return JSON.stringify(self.__dbgState&&__dbgState())}catch(e){return '?'}})()].join('\n');
 const text=()=>env()+'\n---\n'+L.join('\n');
 const css='position:fixed;z-index:99999;';
 function upd(){if(!bad||!document.body)return;if(!badge){badge=document.createElement('button');badge.style.cssText=css+'left:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));background:#b3261e;color:#fff;border:0;border-radius:10px;padding:8px 12px;font:12px monospace';badge.onclick=open;document.body.appendChild(badge)}badge.textContent='⚠ '+bad}
 function add(lv,m){L.push(((Date.now()-t0)/1000).toFixed(1)+'s '+lv+' '+m);if(L.length>300)L.shift();if(lv=='ERR'||lv=='WARN'){bad++;upd()}if(pre&&panel.style.display!='none')pre.textContent=text()}
 ['log','info','warn','error'].forEach(k=>{const o=console[k];console[k]=(...a)=>{o.apply(console,a);add(k=='error'?'ERR':k=='warn'?'WARN':'LOG',fmt(a))}});
 addEventListener('error',e=>{if(e.target&&e.target!==window){add('ERR','не загрузился файл: '+(e.target.src||e.target.href));return}add('ERR',(e.message||'error')+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno+':'+e.colno+(e.error&&e.error.stack?'\n'+e.error.stack:''))},true);
 addEventListener('unhandledrejection',e=>add('ERR','promise: '+fmt([e.reason])));
 async function copy(){const t=text();let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{ok=document.execCommand('copy')}catch(_){}a.remove()}cb.textContent=ok?'Скопировано ✓':'Выделите текст вручную';setTimeout(()=>cb.textContent='Копировать',1800)}
 function hide(){if(panel)panel.style.display='none';if(self.Debug&&self.Debug.hook)self.Debug.hook(0)}
 function open(){
  if(!panel){panel=document.createElement('div');panel.style.cssText=css+'inset:0;background:#0c0d10;color:#d7dae0;display:flex;flex-direction:column;padding:calc(8px + env(safe-area-inset-top,0px)) 8px calc(8px + env(safe-area-inset-bottom,0px))';
   const bar=document.createElement('div');bar.style.cssText='display:flex;gap:8px;margin-bottom:8px';
   const B=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='flex:1;height:44px;border:1px solid #3a3e48;border-radius:10px;background:#1b1e24;color:#d7dae0;font:14px system-ui';b.onclick=f;bar.appendChild(b);return b};
   cb=B('Копировать',copy);B('Очистить',()=>{L.length=0;bad=0;if(badge){badge.remove();badge=null}pre.textContent=text()});B('Закрыть',hide);
   pre=document.createElement('pre');pre.style.cssText='flex:1;overflow:auto;margin:0;font:11px/1.4 ui-monospace,monospace;white-space:pre-wrap;word-break:break-all;-webkit-user-select:text;user-select:text';
   panel.append(bar,pre);document.body.appendChild(panel)}
  panel.style.display='flex';if(self.Debug&&self.Debug.hook)self.Debug.hook(1);pre.textContent=text();pre.scrollTop=pre.scrollHeight}
 self.Debug={open,text,hide,hook:null};
 add('LOG','старт v'+APP_VER);
 setTimeout(()=>{if(self.__booted)return;const m=EXPECT.filter(x=>!(self.__mods||[]).includes(x));add('ERR','Приложение не запустилось. Не загружены модули: '+(m.join(', ')||'—')+'. Проверьте, что в репозитории есть все файлы.');open()},4000);
})();
