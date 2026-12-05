/* project.js — модель проекта: состояние S, дорожки/клипы/ноты, автосохранение, история (отмена/повтор). Не знает про звук и экран. Движок читает S: bpm,num,bars,rev,loop,metro,ph,tracks[{inst,vol,pan,mute,solo,fx,clips}]. */
/* ИДЕЯ: надёжность прежде всего — автосохранение, отмена/повтор. TODO: поле version и миграции формата проекта. */
/* COL — цвета дорожек по умолчанию («благородное дерево»). PAL — заготовки в окне дорожки (T.col — свой цвет, перекрывает COL[ci]); tc(T) — итоговый цвет */
const COL=['#d9a066','#c1783f','#e2c18d','#a8643a','#b5835a','#d08a5c','#8c5a3c','#c9a27a'];
const PAL={wood:{n:'Дерево',c:COL.slice()},titan:{n:'Титан',c:['#94a3b8','#64748b','#475569','#334155','#1e293b','#0f172a','#cbd5e1','#475569']},pastel:{n:'Пастель',c:['#8fb8ff','#ffb089','#8fe0c0','#e8cf7a','#c4a6ff','#ff9ec0','#7fd6e6','#b8bfcc']}};
const tc=T=>T.col||COL[T.ci%COL.length];
const mkT=(n,inst,i,notes)=>({n,inst,mute:false,solo:false,vol:.8,pan:0,ci:i%COL.length,fx:[],clips:notes?[{id:1,s:0,l:64,notes}]:[]});
let S={lr:null,hT:false,hP:false,tz:120,ph:0,bpm:90,bars:4,num:4,len:4,grid:1,mode:'draw',cur:0,loop:true,metro:false,rev:.3,zx:30,zy:22,tracks:[
 mkT('Скрипка','strings',0,[{p:74,s:0,l:4},{p:77,s:4,l:4},{p:81,s:8,l:4},{p:79,s:12,l:2},{p:77,s:14,l:2},{p:76,s:16,l:8},{p:74,s:24,l:8}]),
 mkT('Виолончель','cello',1,[{p:50,s:0,l:16},{p:45,s:16,l:16}]),
 mkT('Флейта','flute',2),mkT('Фортепиано','piano',3)]};
/* cleanProj(d): проверка и приведение проекта (из файла или localStorage) к безопасному виду; бросает исключение, если это не проект. Функция-объявление (hoisting) и без зависимостей от поздних const — вызывается при старте до их инициализации */
function cleanProj(d){
 if(!d||!Array.isArray(d.tracks)||!d.tracks.length)throw new Error('не проект');
 const n=(x,a,b,f)=>{x=+x;return isFinite(x)?Math.max(a,Math.min(b,x)):f},id=()=>Math.random().toString(36).slice(2,8);
 const o={},num=Math.round(n(d.num,2,7,4)),spb=num*4;
 o.num=num;o.bpm=n(d.bpm,40,220,90);o.bars=Math.round(n(d.bars,1,32,4));
 o.len=[1,2,4,8,12,16].includes(+d.len)?+d.len:4;o.grid=[1,2,4].includes(+d.grid)?+d.grid:1;
 o.rev=n(d.rev,0,1,.3);o.zx=n(d.zx,8,100,30);o.zy=n(d.zy,12,48,22);o.tz=n(d.tz,48,320,120);
 o.kr=Math.round(n(d.kr,0,11,0));o.ks=typeof SCALES!='undefined'&&SCALES[d.ks]?d.ks:'none';
 o.loop=d.loop!==false;o.metro=!!d.metro;o.hT=!!d.hT;o.hP=!!d.hP;
 let end=0;
 o.tracks=d.tracks.slice(0,12).map((T,i)=>{T=T||{};
  const t={n:String(T.n==null?'Дорожка':T.n).slice(0,14),inst:INST[T.inst]?T.inst:'piano',mute:!!T.mute,solo:!!T.solo,vol:n(T.vol,0,1,.8),pan:n(T.pan,-1,1,0),ci:Math.round(n(T.ci,0,COL.length-1,i%COL.length)),col:/^#[0-9a-f]{6}$/i.test(T.col)?T.col:undefined,
   fx:(Array.isArray(T.fx)?T.fx:[]).filter(x=>x&&FX[x.t]).slice(0,12).map(x=>({t:x.t,v:n(x.v,0,1,.4)}))};
  const src=Array.isArray(T.clips)?T.clips:[{id:1,s:0,l:o.bars*spb,notes:T.notes}],seen=new Set();
  t.clips=src.slice(0,200).filter(c=>c).map(c=>{let k=c.id;if(k==null||seen.has(String(k)))k=id();seen.add(String(k));
   const cs=Math.floor(n(c.s,0,32*spb-1,0)),cl_=Math.floor(n(c.l,1,32*spb-cs,spb));end=Math.max(end,cs+cl_);
   /* 36–84 — диапазон редактора (MIN/MAX в app.js) */
   return{id:k,s:cs,l:cl_,notes:(Array.isArray(c.notes)?c.notes:[]).slice(0,5000).filter(m=>m).map(m=>({p:Math.round(n(m.p,36,84,60)),s:Math.floor(n(m.s,0,32*spb,0)),l:Math.max(1,Math.floor(n(m.l,1,32*spb,1)))})).filter(m=>m.s<cl_)}});
  return t});
 o.bars=Math.min(32,Math.max(o.bars,Math.ceil(end/spb)));
 o.cur=Math.round(n(d.cur,0,o.tracks.length-1,0));o.ph=Math.floor(n(d.ph,0,o.bars*spb,0));
 const r=d.lr;o.lr=Array.isArray(r)&&isFinite(+r[0])&&isFinite(+r[1])&&+r[0]>=0&&+r[1]-+r[0]>=1&&+r[1]<=o.bars*spb?[+r[0],+r[1]]:null;
 return o;
}
try{const d=JSON.parse(localStorage.getItem('chamberdaw2')||'null');if(d&&Array.isArray(d.tracks)&&d.tracks.length)S=Object.assign(S,cleanProj(d))}catch(e){}
S.mode='draw';S.view='tracks';S.tracks.forEach(T=>{T.fx=T.fx||[];if(!T.clips){T.clips=[{id:1,s:0,l:S.bars*S.num*4,notes:T.notes||[]}];delete T.notes}});
/* $(id): если элемента нет в разметке — предупреждение в журнал и пустая заглушка (запись свойств/вызовы безопасны), чтобы одна лишняя привязка не роняла весь app.js */
const $=id=>document.getElementById(id)||(console.warn('нет элемента #'+id),{style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},appendChild(){},querySelector(){return null},querySelectorAll(){return[]},click(){},setAttribute(){}}),tr=()=>S.tracks[S.cur],SPB=()=>S.num*4,LN=()=>S.bars*SPB(),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const cc=()=>tr().clips.find(c=>c.id==S.cc)||tr().clips[0],CL=()=>cc().l,uid=()=>Math.random().toString(36).slice(2,8);
const allN=T=>{const r=[];T.clips.forEach(c=>c.notes.forEach(n=>{if(n.s<c.l)r.push({p:n.p,s:n.s+c.s,l:Math.min(n.l,c.l-n.s)})}));return r};
const proj=()=>{const{bpm,bars,num,len,grid,rev,zx,zy,cur,tracks,loop,metro,hT,hP,tz,ph,kr,ks,lr}=S;return{bpm,bars,num,len,grid,rev,zx,zy,cur,tracks,loop,metro,hT,hP,tz,ph,kr,ks,lr}};
function save(){try{localStorage.setItem('chamberdaw2',JSON.stringify(proj()))}catch(e){}}
let hist=[],fut=[],sel=new Set();
/* слепок истории: дорожки + общие параметры (реверб, тональность, длина новой ноты, участок lr). Перед любым изменением S.lr вызывать snap() */
const sn=()=>JSON.stringify({t:S.tracks,b:S.bars,n:S.num,p:S.bpm,c:S.cur,r:S.rev,k:S.kr,s:S.ks,l:S.len,z:S.lr});
function clampLR(){if(S.lr&&S.lr[1]>LN())S.lr=LN()-S.lr[0]>=4?[S.lr[0],LN()]:null}
function rs(s){const d=JSON.parse(s);S.tracks=d.t;S.bars=d.b;S.num=d.n;S.bpm=d.p;S.cur=Math.min(d.c,d.t.length-1);if(d.r!=null)S.rev=d.r;if(d.k!=null)S.kr=d.k;if(d.s!=null)S.ks=d.s;if(d.l!=null)S.len=d.l;if('z' in d)S.lr=d.z;clampLR();sel.clear()}
function snap(){hist.push(sn());if(hist.length>60)hist.shift();fut=[]}
/* snapG(ключ): для слайдеров — один слепок на жест (пауза >1.5 с или другой ключ = новый) */
let sgT=0,sgK='';function snapG(k){const t=Date.now();if(k!=sgK||t-sgT>1500)snap();sgK=k;sgT=t}
function fit(){S.tracks.forEach(T=>{T.clips=T.clips.filter(c=>c.s<LN());T.clips.forEach(c=>{c.l=Math.min(c.l,LN()-c.s);c.notes=c.notes.filter(n=>n.s<c.l)})});clampLR();sel.clear()}


(self.__mods=self.__mods||[]).push('project');