/* app.js — интерфейс: таймлайн, редактор нот, меню, настройки. Связывает project.js, engine.js и exporters.js. */
/* ИДЕЯ: Chamber/DAW — мобильная DAW с хорошими звуками; интерфейс мягкий и практичный, «фишки» через настройки. Анализатор — позже (заглушка в #nav). TODO: SW=S.zx после объявления let SW. */
const MAX=84,MIN=36,N=MAX-MIN+1,KW=46;let SW=cl(+S.zx||30,8,100),RH=cl(+S.zy||22,12,48);

/* Палитры дорожек: COL/PAL/tc — в project.js (по умолчанию «дерево»; «Титан» и «Пастель» — заготовки в окне дорожки) */
/* Настройки интерфейса на устройстве (не в проекте): fl — плавающая кнопка Play/Stop, cd — спрашивать при удалении дорожки */
const UI=(()=>{const d={fl:0,cd:1,kn:0,sc:1,fav:[],an:'norm',pal:'wood'};try{return Object.assign(d,JSON.parse(localStorage.getItem('chamberdaw-ui')||'{}'))}catch(e){return d}})(),uiSave=()=>{try{localStorage.setItem('chamberdaw-ui',JSON.stringify(UI))}catch(e){}};
if(!Array.isArray(UI.fav))UI.fav=[];
/* масштаб панелей вокруг редактора: CSS-переменная --ui (style.css) */
const applyScale=()=>document.documentElement.style.setProperty('--ui',cl(+UI.sc||1,.7,1.4));applyScale();
/* анимации: --an — множитель длительности (style.css); «off» = режим энергосбережения (body.eco: без анимаций, размытия и фильтров) */
const AN={fast:.6,norm:1,slow:1.6,off:0};
const applyAnim=()=>{const k=AN[UI.an]!=null?UI.an:'norm';document.documentElement.style.setProperty('--an',AN[k]);document.body.classList.toggle('eco',k=='off')};applyAnim();
/* палитра для новых дорожек (UI.pal, на устройстве); 'wood' — штатные цвета COL без T.col */
const newCol=i=>{const p=PAL[UI.pal];return p&&UI.pal!='wood'?p.c[i%p.c.length]:undefined};


/* ---------- drawing ---------- */
const G=$('G'),K=$('K'),dpr=Math.min(window.devicePixelRatio||1,2);
/* размер меняем только при необходимости (переприсвоение width каждый кадр пересоздавало большой буфер); очистка — вручную */
function size(c,w,h){const e=Math.min(dpr,Math.sqrt(1.4e7/(w*h))),pw=Math.floor(w*e),ph=Math.floor(h*e);if(c.width!=pw||c.height!=ph){c.width=pw;c.height=ph}c.style.width=w+'px';c.style.height=h+'px';const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.globalAlpha=1;x.setLineDash([]);x.setTransform(c.width/w,0,0,c.height/h,0,0);return x}
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
const BLK=[1,3,6,8,10],LAT=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];let drag=null;
function draw(){
 if(S.view!='roll'||!cc())return;const K0=cc().s;
 const cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue(n).trim();
 const W=Math.max(CL()*SW,($('sc').clientWidth||0)-KW),H=N*RH,c=size(G,W,H),k=size(K,KW,H);
 for(let r=0;r<N;r++){const p=MAX-r,b=BLK.includes(p%12);
  c.fillStyle=b?v('--rowb'):v('--rowa');c.fillRect(0,r*RH,W,RH);
  const sc=S.ks&&S.ks!='none'?SCALES[S.ks].i:null,tn=((p-(S.kr|0))%12+12)%12,on=!sc||sc.includes(tn);
  if(sc){c.globalAlpha=tn==0?.22:on?.08:.3;c.fillStyle=on?v('--acc'):v('--bg');c.fillRect(0,r*RH,W,RH);c.globalAlpha=1} /* Заменили #000 на v('--bg') */
  c.fillStyle=v('--line');c.fillRect(0,(r+1)*RH-1,W,p%12==0?1.5:.5);
  k.fillStyle=b?v('--keyb'):v('--key');k.fillRect(0,r*RH,b?KW*.62:KW,RH);
  k.fillStyle=v('--line');k.fillRect(0,(r+1)*RH-1,KW,.5);
  if(sc&&on){k.fillStyle=v('--acc');k.beginPath();k.arc(KW-8,r*RH+RH/2,tn==0?3.5:2,0,7);k.fill()}
  if(UI.kn){k.fillStyle=p%12==0?v('--tx'):v('--mut');k.font='9px system-ui';k.textAlign='right';k.fillText(LAT[p%12]+(Math.floor(p/12)-1),KW-13,r*RH+RH/2+3);k.textAlign='left'}
  else if(p%12==0){k.fillStyle=v('--mut');k.font='10px system-ui';k.fillText('C'+(Math.floor(p/12)-1),KW-22,(r+1)*RH-6)}}
 k.fillStyle=v('--line');k.fillRect(KW-1,0,1,H);
 const bs=SPB();
 for(let s=0;s<=W/SW;s+=S.grid||1){c.fillStyle=v('--line');c.globalAlpha=s%bs==0?1:s%4==0?.7:.3;c.fillRect(s*SW,0,s%bs==0?2:1,H)}
 c.globalAlpha=1;c.fillStyle='rgba(0,0,0,.3)';c.fillRect(CL()*SW,0,W-CL()*SW,H);c.fillStyle=v('--acc');c.fillRect(CL()*SW-1,0,2,H);c.fillStyle=v('--mut');c.font='10px system-ui';
 for(let b=0;b<W/SW/bs;b++)c.fillText(b+1+K0/bs,b*bs*SW+5,11);
 S.tracks.forEach((T,i)=>{if(i==S.cur||!act(T))return;c.globalAlpha=Math.max(.1,.36-.07*Math.abs(i-S.cur));c.fillStyle=tc(T);
  allN(T).forEach(a=>{const n={p:a.p,s:a.s-K0,l:a.l};if(n.s+n.l<=0||n.s>=CL())return;rr(c,n.s*SW+1,(MAX-n.p)*RH+2,n.l*SW-2,RH-4,4);c.fill()})});
 c.globalAlpha=1;c.fillStyle=tc(tr());c.lineWidth=1;
 cc().notes.forEach(n=>{const s=sel.has(n);c.strokeStyle=s?v('--tx'):'rgba(0,0,0,.45)';c.lineWidth=s?2:1;rr(c,n.s*SW+1,(MAX-n.p)*RH+2,n.l*SW-2,RH-4,4);c.fill();c.stroke()}); /* Заменили #fff на v('--tx') */
 if(drag&&drag.t=='box'&&drag.b){const a=drag.a,b=drag.b;c.strokeStyle=v('--acc');c.lineWidth=2;c.setLineDash([6,4]);c.strokeRect(Math.min(a.x,b.x)*SW,Math.min(a.y,b.y)*RH,Math.abs(a.x-b.x)*SW,Math.abs(a.y-b.y)*RH);c.setLineDash([])}
}
function tabs(){
 const t=$('tabs');t.innerHTML='';
 S.tracks.forEach((T,i)=>{const b=document.createElement('button');b.style.setProperty('--c',tc(T));
  b.className=(i==S.cur?'on ':'')+(act(T)?'':'mt');const ic=document.createElement('i');b.appendChild(ic);b.appendChild(document.createTextNode(T.n.slice(0,8)));
  b.onclick=()=>{S.cur=i;sel.clear();ui();draw();save()};t.appendChild(b)});
 const a=document.createElement('button');a.textContent='＋';a.onclick=addT;t.appendChild(a);
}
function ui(){
 const T=tr();
 $('bv').value=S.bpm;$('nu').value=S.num;$('bs').textContent=S.bars;
 const k0=cc();$('lc').classList.toggle('on',!!(S.lr&&k0&&S.lr[0]==k0.s&&S.lr[1]==k0.s+k0.l));$('vf').checked=!!UI.fl;$('kb').classList.toggle('on',!!UI.kn);$('cd').checked=!!UI.cd;document.body.classList.toggle('fl',!!UI.fl);
 document.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m==S.mode));
 $('ln').value=S.len;$('gr').value=S.grid;$('kr').value=S.kr|0;$('ks').value=S.ks||'none';$('lp').classList.toggle('on',S.loop);$('lr').classList.toggle('on',!!S.lr);$('me').classList.toggle('on',S.metro);
 document.body.classList.toggle('hT',!!S.hT);document.body.classList.toggle('hP',!!S.hP);$('vt').checked=!S.hT;$('vp').checked=!S.hP;
 if(S.view=='roll'&&!cc())S.view='tracks';$('tv').hidden=S.view!='tracks';$('ed').hidden=S.view!='roll';$('mx').hidden=S.view!='mix';document.querySelectorAll('#nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v==S.view));
 G.style.touchAction=S.mode=='hand'?'pan-x pan-y':'none';
 tabs();if(S.view=='tracks')renderTL();if(S.view=='mix')renderMX();
}

/* ---------- editing ---------- */
function pos(e){const r=G.getBoundingClientRect(),x=(e.clientX-r.left)/SW,y=(e.clientY-r.top)/RH;return{x,y,s:Math.floor(x),p:MAX-Math.floor(y)}}
const hit=q=>cc().notes.find(n=>n.p==q.p&&q.s>=n.s&&q.s<n.s+n.l);
let lp=null;const lpc=()=>{if(lp){clearTimeout(lp.t);lp=null}};
/* Ввод нот. Правила предсказуемости: ничего не меняется, пока палец не сдвинулся на SLOP px; новая нота создаётся по отпусканию (или при сдвиге), а не по касанию — случайный тап/пинч нот не ставит; выделенные ноты двигаются и растягиваются группой; перерисовка — через rAF. */
const SLOP=8;let dq=0;const drawR=()=>{if(!dq)dq=requestAnimationFrame(()=>{dq=0;draw()})};
function makeNote(q){
 const c0=cc(),g=S.grid;
 if(q.s>=CL()){const nl=Math.ceil((q.s+1)/SPB())*SPB();if(c0.s+nl>32*SPB())return null;snap();c0.l=nl;while(c0.s+c0.l>LN())S.bars++}else snap();
 const s=Math.floor(q.s/g)*g,m={p:q.p,s,l:Math.min(S.len,CL()-s)};c0.notes.push(m);prev(q.p);return m}
G.onpointerdown=e=>{
 if(S.mode=='hand'||!cc())return;
 if(e.pointerType!='mouse'&&!e.isPrimary)return;
 const q=pos(e);
 if(q.s<0||q.p<MIN||q.p>MAX)return;
 if(q.s>=CL()&&S.mode!='draw')return;
 G.setPointerCapture(e.pointerId);
 if(S.mode=='sel'){drag={t:'box',a:q,b:q};sel.clear();draw();return}
 if(S.mode=='erase'){snap();drag={t:'erase',sn:1};const h=hit(q);if(h){cc().notes.splice(cc().notes.indexOf(h),1);draw()}return}
 const n=q.s<CL()?hit(q):null,x0=e.clientX,y0=e.clientY;
 if(n&&sel.size&&!sel.has(n))sel.clear();
 if(n){const edge=Math.min(n.l*.4,18/SW),grp=(sel.has(n)?[...sel]:[n]).map(m=>({m,s0:m.s,p0:m.p,l0:m.l}));
  drag={t:q.x>n.s+n.l-edge?'size':'move',n,q0:q,grp,x0,y0,go:0,sn:0};prev(n.p)}
 else drag={t:'new',q,q0:q,x0,y0,go:0,sn:0,clr:sel.size>0};
 lp={x:x0,y:y0,t:setTimeout(()=>{if(!lp)return;const{x,y}=lp;lp=null;drag=null;if(n&&!sel.has(n))sel=new Set([n]);draw();menu(x,y)},650)};
 draw();
};
/* рамка выделения: у края окна редактор сам листает, чтобы захватить невидимые ноты */
let es=0;
function boxUpd(q){const a=drag.a;drag.b=q;const x1=Math.min(a.x,q.x),x2=Math.max(a.x,q.x),y1=Math.min(a.y,q.y),y2=Math.max(a.y,q.y);
 sel=new Set(cc().notes.filter(m=>m.s<x2&&m.s+m.l>x1&&(MAX-m.p)<y2&&(MAX-m.p)+1>y1));drawR()}
function edge(){es=0;if(!drag||drag.t!='box'||!drag.e)return;
 const sc=$('sc'),r=sc.getBoundingClientRect(),Z=56,f=(v,lo,hi)=>v<lo+Z?-Math.min(1,(lo+Z-v)/Z)*20:v>hi-Z?Math.min(1,(v-hi+Z)/Z)*20:0,
  dx=f(drag.e.x,r.left+KW,r.right),dy=f(drag.e.y,r.top,r.bottom);
 if(dx||dy){const x0=sc.scrollLeft,y0=sc.scrollTop;sc.scrollLeft+=dx;sc.scrollTop+=dy;if(sc.scrollLeft!=x0||sc.scrollTop!=y0)boxUpd(pos({clientX:drag.e.x,clientY:drag.e.y}))}
 es=requestAnimationFrame(edge)}
G.onpointermove=e=>{
 if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>SLOP)lpc();
 if(!drag)return;const q=pos(e),g=S.grid;
 if(drag.t=='box'){drag.e={x:e.clientX,y:e.clientY};boxUpd(q);if(!es)es=requestAnimationFrame(edge);return}
 if(drag.t=='erase'){const h=hit(q);if(h){cc().notes.splice(cc().notes.indexOf(h),1);drawR()}return}
 if(!drag.go){
  if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<SLOP)return;
  drag.go=1;
  if(drag.t=='new'){
   if(drag.clr){drag=null;return}
   const m=makeNote(drag.q);if(!m){drag=null;return}
   drag={t:'move',n:m,q0:drag.q,grp:[{m,s0:m.s,p0:m.p,l0:m.l}],go:1,sn:1}
  }else if(!drag.sn){snap();drag.sn=1}
 }
 const grp=drag.grp,n=drag.n;
 if(drag.t=='size'){
  const lo=Math.max(...grp.map(o=>Math.min(g,o.l0)-o.l0)),hi=Math.min(...grp.map(o=>CL()-o.m.s-o.l0));
  const dl=Math.min(hi,Math.max(lo,Math.round((q.x-drag.q0.x)/g)*g));
  if(grp.some(o=>o.m.l!=o.l0+dl)){grp.forEach(o=>{o.m.l=o.l0+dl});S.len=n.l;drawR()}return}
 const ds=cl(Math.round((q.x-drag.q0.x)/g)*g,-Math.min(...grp.map(o=>o.s0)),Math.max(0,Math.min(...grp.map(o=>CL()-o.m.l-o.s0)))),
  dp=cl(Math.floor(drag.q0.y)-Math.floor(q.y),MIN-Math.min(...grp.map(o=>o.p0)),MAX-Math.max(...grp.map(o=>o.p0))),
  o0=grp.find(o=>o.m==n),np=o0.p0+dp;
 if(grp.some(o=>o.m.s!=o.s0+ds||o.m.p!=o.p0+dp)){const pc=n.p!=np;grp.forEach(o=>{o.m.s=o.s0+ds;o.m.p=o.p0+dp});if(pc)prev(np);drawR()}
};
G.onpointerup=()=>{lpc();const d=drag;drag=null;if(!d)return;
 if(d.t=='new'&&!d.go){if(d.clr)sel.clear();else makeNote(d.q)}
 if(d.t=='box')S.mode='draw';ui();draw();save()};
G.onpointercancel=()=>{lpc();const d=drag;drag=null;if(d){ui();draw();save()}};
K.onpointerdown=e=>{const r=K.getBoundingClientRect(),p=MAX-Math.floor((e.clientY-r.top)/RH);if(p>=MIN&&p<=MAX)prev(p)};

const chg=()=>{ui();draw();save()},zoom=()=>{SW=S.zx;RH=S.zy;draw();save()};
$('pl').onclick=()=>playing?stop():play();
$('rw').onclick=()=>{stop();S.ph=0;$('sc').scrollLeft=0;$('tv').scrollLeft=0;placePH();save()};
$('lp').onclick=()=>{S.loop=!S.loop;chg()};
$('me').onclick=()=>{S.metro=!S.metro;chg()};
$('lc').onclick=()=>{const k=cc();if(!k)return;stop();snap();S.lr=S.lr&&S.lr[0]==k.s&&S.lr[1]==k.s+k.l?null:[k.s,k.s+k.l];chg();toast(S.lr?'Клип зациклен':'Участок снят')};
$('lr').onclick=()=>{if(S.lr){snap();S.lr=null;stop();chg();toast('Участок снят')}else if(S.view=='roll'&&cc()){stop();snap();S.lr=[cc().s,cc().s+cc().l];chg();toast('Клип зациклен')}else toast('Участок: проведите по линейке таймлайна или «Зациклить клип»')};
$('bv').onchange=e=>{stop();S.bpm=cl(+e.target.value||90,40,220);chg()};
$('nu').onchange=e=>{snap();stop();S.num=+e.target.value;fit();chg()};
$('un').onclick=()=>{if(hist.length){fut.push(sn());rs(hist.pop());stop();mix();chg()}};
$('rd').onclick=()=>{if(fut.length){hist.push(sn());rs(fut.pop());stop();mix();chg()}};
$('ln').onchange=e=>{snap();S.len=+e.target.value;save()};
$('gr').onchange=e=>{S.grid=+e.target.value;save();draw()};
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{S.mode=b.dataset.m;if(S.mode!='sel')sel.clear();chg()});
$('xa').onclick=()=>{S.zx=Math.min(80,Math.round(S.zx*1.3));zoom()};
$('xb').onclick=()=>{S.zx=Math.max(10,Math.round(S.zx/1.3));zoom()};
$('ya').onclick=()=>{S.zy=Math.min(44,Math.round(S.zy*1.2));zoom()};
$('yb').onclick=()=>{S.zy=Math.max(12,Math.round(S.zy/1.2));zoom()};
function dup(){if(!sel.size)return;const c=cc(),a=[...sel],s0=Math.min(...a.map(n=>n.s)),e0=Math.max(...a.map(n=>n.s+n.l)),sp=Math.ceil((e0-s0)/SPB())*SPB(),w=Math.ceil((e0+sp)/SPB())*SPB();
 if(c.s+w>32*SPB())return;snap();stop();if(w>c.l)c.l=w;while(c.s+c.l>LN())S.bars++;const k=a.map(n=>({p:n.p,s:n.s+sp,l:n.l}));c.notes.push(...k);sel=new Set(k)}
function del(){snap();cc().notes=cc().notes.filter(n=>!sel.has(n));sel.clear()}
function qz(){snap();const g=S.grid,a=sel.size?[...sel]:cc().notes;a.forEach(n=>{n.s=cl(Math.round(n.s/g)*g,0,CL()-g);n.l=cl(Math.round(n.l/g)*g||g,g,CL()-n.s)})}
function menu(x,y){
 const it=[['Выделить всё',()=>{sel=new Set(cc().notes)}],['Выделить рамкой',()=>{S.mode='sel'}],['Зациклить клип',()=>{const k=cc();stop();snap();S.lr=[k.s,k.s+k.l]}]];
 if(sel.size)it.push(['Копировать вправо',dup],['Квантовать к сетке',qz],['Удалить выделенное',del],['Снять выделение',()=>sel.clear()]);
 else it.push(['Квантовать все ноты',qz]);
 showMenu(x,y,it)}
/* меню: первые 450 мс клики игнорируются (хвост долгого нажатия попадал в пункты), пункт не падает молча, меню сдвинуто от пальца */
function showMenu(x,y,it){
 const m=$('cm');m.innerHTML='<div></div>';const b=m.firstChild;m._t=Date.now();
 it.forEach(([t,f])=>{const k=document.createElement('button');k.textContent=t;k.onclick=()=>{m.hidden=true;try{f()}catch(e){console.error(e)}chg()};b.appendChild(k)});
 m.hidden=false;b.style.left=Math.max(4,Math.min(x+10,innerWidth-224))+'px';b.style.top=Math.max(4,Math.min(y+14,innerHeight-it.length*44-24))+'px';
}
/* системное контекстное меню Android/Firefox отменяло касание (pointercancel) и ломало долгое нажатие */
addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#G,#K,#tv,#cm'))e.preventDefault()},true);
$('cm').onclick=e=>{if(e.target==$('cm'))$('cm').hidden=true};
$('mm').onclick=()=>{$('mn').hidden=false;msg('');$('ai').textContent=audioInfo()};
$('cl').onclick=()=>{$('mn').hidden=true};
$('mn').onclick=e=>{if(e.target==$('mn'))$('mn').hidden=true};
/* системные настройки звука */
$('al').value=AUD.lat;$('ar').value=AUD.sr;$('aq').value=AUD.la;
const aSet=(id,k,re)=>{$(id).onchange=e=>{AUD[k]=k=='lat'?e.target.value:+e.target.value;audioSave();if(re){audioApply();ensure()}$('ai').textContent=audioInfo()}};
aSet('al','lat',1);aSet('ar','sr',1);aSet('aq','la',0);
$('bm').onclick=()=>{if(S.bars>1){snap();stop();S.bars--;fit();chg()}};
$('bp').onclick=()=>{if(S.bars<32){stop();S.bars++;chg()}};
$('xp').onclick=()=>dl('chamber-project.json',JSON.stringify(proj()));
$('xm').onclick=()=>{const m=midi();dl('chamber-song.zip',zip('chamber-song.mid',m),'chamber-song.mid',m)};
$('xw').onclick=async()=>{msg('Рендерю аудио…');try{const b=await render();const w=wav(b);await dl('chamber-mix.zip',zip('chamber-mix.wav',w),'chamber-mix.wav',w)}catch(e){console.error(e);msg('Ошибка: '+(e&&e.message||e))}};
$('lo').onclick=()=>$('lf').click();
$('lf').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{const d=cleanProj(JSON.parse(await f.text()));snap();stop();Object.assign(S,d);S.cc=0;SW=cl(S.zx,8,100);RH=cl(S.zy,12,48);sel.clear();chg();msg('Проект загружен')}
 catch(x){msg('Это не файл проекта')}
 e.target.value='';
};
$('nw').onclick=()=>{snap();stop();S.tracks=[mkT('Дорожка 1','piano',0)];{const c=newCol(0);if(c)S.tracks[0].col=c}S.cur=0;S.bars=4;S.lr=null;sel.clear();chg();$('mn').hidden=true};

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
const LH=64,HW=92,SPx=()=>S.tz/SPB(),LB=(t,c)=>`<label class="lb">${t}<input class="${c}" type="range" min="${c=='p'?-100:0}" max="100"></label>`;
function placePH(){const p=$('tph');if(p)p.style.left=HW+S.ph*SPx()+'px'}
/* участок зацикливания: подсветка дорожек (#lrg) и полоса на линейке (#lrb) */
function placeRG(v){const R=v||S.lr,g=document.getElementById('tg');if(!g)return;let r=g.querySelector('#lrg'),b=g.querySelector('#lrb');
 if(!R){r&&r.remove();b&&b.remove();return}
 const a=R[0]*SPx(),w=(R[1]-R[0])*SPx();
 if(!r){r=document.createElement('div');r.id='lrg';g.appendChild(r)}
 if(!b){const ru=g.querySelector('.ru');if(!ru)return;b=document.createElement('div');b.id='lrb';ru.insertBefore(b,ru.firstChild)}
 r.style.left=HW+a+'px';r.style.width=w+'px';b.style.left=a+'px';b.style.width=w+'px'}
/* nw=1 — дорожка ещё не настроена: окно покажет выбор инструмента, при закрытии флаг снимается */
function addT(){if(S.tracks.length>=12)return;snap();stop();const T=mkT('Дорожка '+(S.tracks.length+1),'strings',S.tracks.length);T.nw=1;{const c=newCol(S.tracks.length);if(c)T.col=c}S.tracks.push(T);S.cur=S.tracks.length-1;sel.clear();chg();sheet(S.cur)}
function clipDraw(cv,T,c,px){const w=Math.max(1,c.l*px),h=LH-8,x=size(cv,w,h);if(!c.notes.length)return;let a=999,z=0;c.notes.forEach(n=>{a=Math.min(a,n.p);z=Math.max(z,n.p)});const r=Math.max(10,z-a+1);x.fillStyle=tc(T);c.notes.forEach(n=>{if(n.s<c.l)x.fillRect(n.s*px,16+(z-n.p)/r*(h-24),Math.max(2,Math.min(n.l,c.l-n.s)*px-1),Math.max(2,(h-24)/r))})}
/* solo — только одна дорожка (включение на другой снимает предыдущую) */
const soloT=T=>{const v=!T.solo;S.tracks.forEach(x=>{x.solo=false});T.solo=v;mix();chg()};
function renderTL(){
 const t=$('tv'),px=SPx(),W=LN()*px+70+(t.clientWidth||0),sl=t.scrollLeft,st=t.scrollTop,g=document.createElement('div'),E=(c,h)=>{const d=document.createElement('div');d.className=c;if(h)d.innerHTML=h;return d};
 g.id='tg';g.style.setProperty('--tz',S.tz+'px');g.style.setProperty('--tn',S.tz/S.num+'px');g.style.gridTemplateColumns=`${HW}px ${W}px`;
 const rc=E('rc','<button>−</button><button>＋</button>'),ru=E('ru');ru.style.width=W+'px';
 rc.children[0].onclick=()=>{S.tz=Math.max(48,Math.round(S.tz/1.3));renderTL();save()};rc.children[1].onclick=()=>{S.tz=Math.min(320,Math.round(S.tz*1.3));renderTL();save()};
 for(let b=0,nb=Math.ceil((W-70)/S.tz);b<nb;b++){const p=document.createElement('span');p.style.left=b*S.tz+'px';p.textContent=b+1;if(b>=S.bars)p.style.opacity=.35;ru.appendChild(p)}
 const ab=document.createElement('button');ab.textContent='＋';ab.style.left=LN()*px+8+'px';ab.onclick=()=>{if(S.bars<32){stop();S.bars++;chg()}};ru.appendChild(ab);
 g.append(rc,ru);
 S.tracks.forEach((T,i)=>{
  const h=E('hd'+(i==S.cur?' cur':''),'<b></b><span><button>M</button><button>S</button></span>');h.dataset.i=i;h.style.setProperty('--c',tc(T));h.firstChild.textContent=T.n;
  const[bm,bs]=h.querySelectorAll('button');bm.className=T.mute?'on':'';bs.className=T.solo?'on':'';
  bm.onclick=()=>{T.mute=!T.mute;mix();chg()};bs.onclick=()=>soloT(T);
  const l=E('ln'+(act(T)?'':' mt'));l.dataset.i=i;l.style.setProperty('--c',tc(T));l.insertAdjacentHTML('beforeend','<s class="pe" style="left:'+LN()*px+'px"></s>');
  l.style.cssText+=`;width:${W}px;background-image:linear-gradient(90deg,var(--line) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:${S.tz}px 100%,${S.tz/S.num}px 100%`;
  const nl=[];T.clips.forEach((c,ci)=>{const e=E('cp','<i></i>');e.dataset.c=c.id;e.firstChild.textContent=T.n;e.style.left=c.s*px+'px';e.style.width=c.l*px+'px';e.style.setProperty('--gx',-c.s*px+'px');l.appendChild(e);{const lb=e.firstChild,ov=T.clips.slice(ci+1).filter(o=>o.s<c.s+c.l&&o.s+o.l>c.s);if(ov.length){const o=Math.min(...ov.map(x=>x.s))-c.s;if(o*px<40)lb.style.display='none';else lb.style.maxWidth=o*px-16+'px'}} /* подпись только на видимой части клипа */
  const n=E('cn'),cv=document.createElement('canvas');n.style.left=e.style.left;n.style.width=e.style.width;n.appendChild(cv);clipDraw(cv,T,c,px);e._cn=n;nl.push(n)});nl.forEach(n=>l.appendChild(n)); /* слой нот — после всех стёкол дорожки */
  g.append(h,l)});
 const ad=E('hd add','＋ Дорожка');ad.onclick=addT;g.append(ad,E('gl'));for(let k=0,n=Math.max(0,Math.ceil((t.clientHeight-30-(S.tracks.length+1)*LH)/LH));k<n;k++)g.append(E('gh'),E('gl'));
 g.querySelectorAll('.gl').forEach(x=>x.style.cssText+=`;width:${W}px;background-image:linear-gradient(90deg,var(--line) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:${S.tz}px 100%,${S.tz/S.num}px 100%`);
 const p=E('');p.id='tph';p.style.zIndex=2;g.appendChild(p);
 t.innerHTML='';t.appendChild(g);t.scrollLeft=sl;t.scrollTop=st;placePH();placeRG();
}
let tg=null,rgd=null,hdg=null;const xs=x=>cl(Math.round((x-document.getElementById('tg').getBoundingClientRect().left-HW)/SPx()/4)*4,0,LN());
const cmenu=(x,y,ti,c)=>showMenu(x,y,[['Открыть в редакторе',()=>{S.cur=ti;S.cc=c.id;go('roll')}],
 ['Зациклить клип',()=>{stop();snap();S.lr=[c.s,c.s+c.l]}],
 ['Дублировать',()=>{if(c.s+c.l*2>32*SPB())return;snap();S.tracks[ti].clips.push({id:uid(),s:c.s+c.l,l:c.l,notes:JSON.parse(JSON.stringify(c.notes))});while(c.s+c.l*2>LN())S.bars++}],
 ['Удалить клип',()=>{snap();const T=S.tracks[ti];T.clips=T.clips.filter(k=>k!=c)}]]);
const emenu=(x,y,ti,s)=>showMenu(x,y,[1,2,4].map(n=>['Новый клип · '+n+' т.',()=>{if(s+n*SPB()>32*SPB())return;snap();S.tracks[ti].clips.push({id:uid(),s,l:n*SPB(),notes:[]});while(s+n*SPB()>LN())S.bars++}]));
$('tv').onpointerdown=e=>{
 if(e.target.closest('button'))return;
 const cp=e.target.closest('.cp'),ln=e.target.closest('.ln'),hd=e.target.closest('.hd'),ru=e.target.closest('.ru');
 if(ru){rgd={x:e.clientX,a:xs(e.clientX),mv:0};try{$('tv').setPointerCapture(e.pointerId)}catch(_){}return}
 if(hd){if(hd.dataset.i!=null)hdg={i:+hd.dataset.i,x:e.clientX,y:e.clientY};return}
 if(!ln)return;const ti=+ln.dataset.i,T=S.tracks[ti],x=e.clientX,y=e.clientY;
 if(cp){const c=T.clips.find(k=>k.id==cp.dataset.c),r=cp.getBoundingClientRect();
  tg={ti,c,el:cp,mv:0,rz:x>r.right-18,x,y,s0:c.s,l0:c.l,t:setTimeout(()=>{tg=null;cmenu(x,y,ti,c)},650)};try{cp.setPointerCapture(e.pointerId)}catch(_){}}
 else{const s=Math.max(0,Math.floor((x-ln.getBoundingClientRect().left)/SPx()/SPB())*SPB());tg={ti,empty:1,x,y,t:setTimeout(()=>{tg=null;emenu(x,y,ti,s)},650)}}
};
$('tv').onpointermove=e=>{
 if(rgd){if(!rgd.mv&&Math.abs(e.clientX-rgd.x)<10)return;if(!rgd.mv)snap();rgd.mv=1;const b=xs(e.clientX);let x1=Math.min(rgd.a,b),x2=Math.max(rgd.a,b);
  if(x2-x1<4){if(x1+4<=LN())x2=x1+4;else x1=x2-4}
  rgd.pv=[x1,x2];placeRG(rgd.pv);return} /* во время протяжки только превью; участок применяется при отпускании */
 if(hdg&&Math.hypot(e.clientX-hdg.x,e.clientY-hdg.y)>10)hdg=null;
 if(!tg)return;const dx=e.clientX-tg.x;
 if(tg.t&&Math.hypot(dx,e.clientY-tg.y)>8){clearTimeout(tg.t);tg.t=0}
 if(!tg.c||tg.t)return;
 if(!tg.mv){tg.mv=1;snap()}
 const ds=Math.round(dx/SPx()/4)*4,c=tg.c,M32=32*SPB();
 if(tg.rz)c.l=Math.max(4,tg.l0+ds);else c.s=Math.max(0,tg.s0+ds);
 if(c.s+c.l>M32){if(tg.rz)c.l=M32-c.s;else c.s=M32-c.l}
 while(c.s+c.l>LN())S.bars++;
 tg.el.style.left=c.s*SPx()+'px';tg.el.style.width=c.l*SPx()+'px';tg.el.style.setProperty('--gx',-c.s*SPx()+'px');{const cn=tg.el._cn;if(cn){cn.style.left=tg.el.style.left;cn.style.width=tg.el.style.width}}
 if(!tg.rz){const L=[...$('tv').querySelectorAll('.ln')],j=L.findIndex(l=>{const r=l.getBoundingClientRect();return e.clientY>=r.top&&e.clientY<r.bottom});
  if(j>=0&&j!=tg.ti){const T0=S.tracks[tg.ti];T0.clips=T0.clips.filter(k=>k!=c);S.tracks[j].clips.push(c);L[j].appendChild(tg.el);if(tg.el._cn)L[j].appendChild(tg.el._cn);tg.ti=j;S.cur=j}}
};
const tvUp=(e,cx)=>{
 if(rgd){const r=rgd;rgd=null;
  if(r.mv){if(cx){if(hist.length)hist.pop();placeRG();return}
   const was=playing;if(was)stop();if(r.pv)S.lr=r.pv;if(was&&S.lr)S.ph=S.lr[0];save();ui();if(was)play()} /* играло — перезапуск с нового участка */
  else if(!cx){const was=playing;if(was)stop();S.ph=r.a;placePH();save();if(was)play()}
  return}
 if(hdg){const h=hdg;hdg=null;if(!cx){S.cur=h.i;sheet(h.i)}}
 if(!tg)return;clearTimeout(tg.t);const g=tg;tg=null;
 if(g.mv){chg();return}
 if(g.t&&g.c){S.cur=g.ti;S.cc=g.c.id;go('roll')}else if(g.t&&g.empty){S.cur=g.ti;ui()}
};
$('tv').onpointerup=e=>tvUp(e,0);$('tv').onpointercancel=e=>tvUp(e,1);
let tsT=null;
const hexOk=s=>{s=String(s||'').trim().toLowerCase();if(s[0]!='#')s='#'+s;if(/^#[0-9a-f]{3}$/.test(s))s='#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3];return /^#[0-9a-f]{6}$/.test(s)?s:null};
/* выбор инструмента: свой лист с иконками; фон размывается плавно (#ip, style.css) */
function pickInst(T,done){
 const h=$('ip'),c=h.firstChild;h.hidden=false;
 c.innerHTML='<b>Инструмент</b><div class="ig">'+Object.keys(INST).map(k=>'<button class="io'+(k==T.inst?' on':'')+'" data-k="'+k+'">'+instIcon(k,30)+'<span>'+INST[k].n+'</span></button>').join('')+'</div>';
 c.querySelectorAll('.io').forEach(b=>b.onclick=()=>{T.inst=b.dataset.k;h.hidden=true;done()});
}
$('ip').onclick=e=>{if(e.target==$('ip')&&Date.now()-($('ip')._t||0)>500)$('ip').hidden=true};
function sheet(i){
 const T=S.tracks[i],h=$('ts'),c=h.firstChild,q=x=>c.querySelector(x);if(h.hidden)h._t=Date.now();h.hidden=false;tsT=T;
 c.innerHTML=`<div class="th"><button class="dot"><i></i><span></span><u>▾</u></button><input type="text" maxlength="14"></div><div class="cpop" hidden></div><button class="ib"></button><div class="tf">${LB('Громкость','v')}${LB('Пан','p')}</div><button class="d dng">Удалить дорожку</button><button class="x">Закрыть</button>`;
 q('input[type=text]').value=T.n;q('.v').value=T.vol*100;q('.p').value=T.pan*100;
 /* цвет: выпадающая палитра (заготовки + избранное + HEX). Избранное хранится на устройстве (UI.fav). Градиенты — в планах */
 const pop=q('.cpop'),sw=x=>`<button class="sc" data-h="${x}" style="background:${x}"></button>`;
 pop.innerHTML=Object.keys(PAL).map(k=>`<div class="sr"><i>${PAL[k].n}</i>${PAL[k].c.map(sw).join('')}</div>`).join('')+'<div class="sr fv"></div><div class="sr hr"><input class="hx" type="text" maxlength="7" placeholder="#rrggbb" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="fa"></button></div>';
 const paint=()=>{const col=tc(T).toLowerCase();c.style.setProperty('--c',col);q('.dot span').textContent=col.toUpperCase();const hx=q('.hx');if(document.activeElement!=hx)hx.value=col;
  pop.querySelectorAll('.sc').forEach(b=>b.classList.toggle('sel',b.dataset.h==col));q('.fa').textContent=UI.fav.includes(col)?'★ Убрать':'☆ В избранное'};
 const pick=x=>{x=hexOk(x);if(!x)return;snap();T.col=x;save();ui();paint()};
 const fv=()=>{q('.fv').innerHTML='<i>Избранное</i>'+(UI.fav.length?UI.fav.map(sw).join(''):'<span class="em">пусто: введите HEX и нажмите ☆</span>');pop.querySelectorAll('.sc').forEach(b=>b.onclick=()=>pick(b.dataset.h));paint()};
 fv();
 q('.dot').onclick=()=>{pop.hidden=!pop.hidden};
 q('.hx').onchange=e=>{const x=hexOk(e.target.value);if(x)pick(x);e.target.value=tc(T)};
 q('.fa').onclick=()=>{const col=tc(T).toLowerCase(),k=UI.fav.indexOf(col);if(k>=0)UI.fav.splice(k,1);else UI.fav=[col].concat(UI.fav).slice(0,16);uiSave();fv()};
 const ibp=()=>{q('.ib').innerHTML=instIcon(T.inst,22)+'<span>'+(INST[T.inst]||INST.piano).n+'</span><u>▾</u>'};ibp();
 q('.ib').onclick=()=>pickInst(T,()=>{save();ibp()});
 q('input[type=text]').oninput=e=>{T.n=e.target.value;save()};
 q('.d').onclick=()=>{if(S.tracks.length<2)return toast('Нужна хотя бы одна дорожка');
  const run=()=>{snap();stop();S.tracks.splice(i,1);S.cur=Math.min(S.cur,S.tracks.length-1);tsT=null;h.hidden=true;chg()};
  UI.cd?showMenu(innerWidth/2-110,innerHeight/2-70,[['Удалить «'+T.n+'»',run],['Отмена',()=>{}]]):run()};
 q('.v').oninput=e=>{T.vol=e.target.value/100;mix();save()};q('.p').oninput=e=>{T.pan=e.target.value/100;mix();save()};
 q('.x').onclick=tsClose;
}
function tsClose(){if(tsT)delete tsT.nw;tsT=null;$('ts').hidden=true;save();ui()}
/* 500 мс после открытия клик по подложке игнорируется: окно открывается на pointerdown, и «хвост» касания (click) попадал в подложку и сразу закрывал окно */
$('ts').onclick=e=>{if(e.target==$('ts')&&Date.now()-($('ts')._t||0)>500)tsClose()};
function go(v){S.view=v;pv=1;ui();if(v=='roll'){draw();const a=cc().notes,z=a.length?Math.max(...a.map(n=>n.p)):77;$('sc').scrollTop=Math.max(0,(MAX-z-4)*RH);$('sc').scrollLeft=0}viewNav()}
$('vt').onchange=e=>{S.hT=!e.target.checked;chg();toast('Вкладки дорожек '+(S.hT?'скрыты':'показаны')+' (в редакторе)')};$('vp').onchange=e=>{S.hP=!e.target.checked;chg();toast('Панель инструментов '+(S.hP?'скрыта':'показана')+' (в редакторе)')};
addEventListener('resize',()=>{if(S.view=='tracks')renderTL()});
/* пока пользователь сам листает/тянет, автослежение за плейхедом молчит 2.5 с — иначе оно выдёргивает прокрутку и мешает работать с клипами */
let uAt=0,pv=1,lst=0;
const uAct=()=>Date.now()-uAt<2500,touch=()=>{uAt=Date.now()};
[$('tv'),$('sc')].forEach(el=>{['pointerdown','wheel','touchstart','touchmove'].forEach(t=>el.addEventListener(t,touch,{passive:true,capture:true}));el.addEventListener('pointermove',e=>{if(e.buttons)touch()},{passive:true,capture:true})});
Hooks.onStart=()=>{$('pl').textContent='■';$('fp').textContent='■';pv=1;lst=0};
Hooks.onStop=()=>{$('pl').textContent='▶';$('fp').textContent='▶';$('ph').style.display='none';placePH()};
Hooks.onTick=st=>{
 const wrap=st<lst-1;lst=st;
 const p=$('tph'),tv=$('tv'),x=HW+st*SPx();
 if(p)p.style.left=x+'px';
 if(S.view=='tracks'){
  const l=tv.scrollLeft,vis=x>=l+HW&&x<=l+tv.clientWidth-40;
  if(!uAct()&&(wrap||pv&&!vis)){tv.scrollLeft=Math.max(0,x-HW-20);pv=1}else pv=vis}
 else if(cc()){const rx=(st-cc().s)*SW,sc=$('sc'),h=$('ph'),on=rx>=0&&rx<=CL()*SW;h.style.display=on?'block':'none';h.style.left=rx+'px';
  if(on){const vx=KW+rx-sc.scrollLeft,vis=vx>=KW&&vx<=sc.clientWidth-20;
   if(!uAct()&&(wrap||pv&&!vis)){sc.scrollLeft=Math.max(0,rx-20);pv=1}else pv=vis}}};
/* полный экран: «принудительный» режим = возврат при первом же касании после выхода */
let fsMsg=0,FA=false;
const fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement;
const exitFS=()=>{try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}};
const goFS=()=>{const e=document.documentElement,f=e.requestFullscreen||e.webkitRequestFullscreen;
 if(!f){if(!fsMsg++)toast('iPhone: «Поделиться → На экран Домой» откроет приложение без панелей');return}
 try{const r=f.call(e,{navigationUI:'hide'});if(r&&r.catch)r.catch(()=>{})}catch(x){}};
const setFA=v=>{FA=v;$('fa').checked=v;try{localStorage.setItem('chamberdaw-fs',v?'1':'0')}catch(x){}};
try{FA=localStorage.getItem('chamberdaw-fs')=='1'}catch(e){}
$('fa').checked=FA;
$('fs').onclick=()=>{if(fsOn()){setFA(false);exitFS()}else goFS()};
$('fa').onchange=e=>{setFA(e.target.checked);FA?goFS():fsOn()&&exitFS()};
/* pointerdown не даёт права на fullscreen для касаний — нужны pointerup/touchend/click; пробуем при каждом жесте */
['pointerup','touchend','click','keydown'].forEach(t=>addEventListener(t,()=>{if(FA&&!fsOn())goFS()},{passive:true,capture:true}));
/* отладка */
$('dg').onclick=()=>{$('mn').hidden=true;Debug.open()};
$('tt').onclick=()=>{console.error('тестовая ошибка из настроек');$('mn').hidden=true;Debug.open()};
$('vf').onchange=e=>{UI.fl=e.target.checked?1:0;uiSave();ui()};$('cd').onchange=e=>{UI.cd=e.target.checked?1:0;uiSave()};
$('fp').onclick=()=>{if(typeof Helper!='undefined'&&Helper.swallow())return;playing?stop():play()}; /* после долгого нажатия (меню помощника) тап не переключает Play */
$('us').value=String(UI.sc);$('us').onchange=e=>{UI.sc=+e.target.value;uiSave();applyScale()};
$('wm').textContent='Chamber/DAW · v'+APP_VER;
$('an').value=UI.an;$('an').onchange=e=>{UI.an=e.target.value;uiSave();applyAnim()};
$('np').innerHTML=Object.keys(PAL).map(k=>'<option value="'+k+'">'+PAL[k].n+'</option>').join('');$('np').value=UI.pal;$('np').onchange=e=>{UI.pal=e.target.value;uiSave()};
$('ap').onclick=()=>{snap();S.tracks.forEach((T,i)=>{const c=newCol(i);if(c)T.col=c;else delete T.col});chg();toast('Палитра применена к проекту')};
$('kb').onclick=()=>{UI.kn=UI.kn?0:1;uiSave();ui();draw()};
$('rs').onclick=()=>{audioApply();ensure();$('ai').textContent=audioInfo();toast('Звук перезапущен')};
self.__dbgState=()=>({view:S.view,tracks:S.tracks.length,bars:S.bars,bpm:S.bpm,cur:S.cur,playing});

self.__booted=true;
(self.__mods=self.__mods||[]).push('app');

/* ---------- жесты: щипок двумя пальцами ---------- */
function pinch(el,cb){
 const P=new Map();let a=null;
 const D=()=>{const[p,q]=[...P.values()];return{dx:Math.max(40,Math.abs(p.x-q.x)),dy:Math.max(40,Math.abs(p.y-q.y)),mx:(p.x+q.x)/2,my:(p.y+q.y)/2}};
 el.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse')return;if(e.isPrimary&&P.size){P.clear();if(a){a=null;cb.end()}}P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(P.size==2){e.stopPropagation();a=D();cb.start(a)}else if(P.size>2)e.stopPropagation()},true);
 el.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(P.size==2&&a){e.stopPropagation();cb.move(D(),a)}},true);
 const up=e=>{if(!P.has(e.pointerId))return;const was=P.size;P.delete(e.pointerId);if(was>=2){e.stopPropagation();if(P.size<2&&a){a=null;cb.end()}}};
 el.addEventListener('pointerup',up,true);el.addEventListener('pointercancel',up,true);
}
let pz=null,pr=0;
pinch($('sc'),{
 start:d=>{if(lp){clearTimeout(lp.t);lp=null}if(drag&&drag.sn&&drag.t!='box'&&hist.length)rs(hist.pop());drag=null;
  const r=G.getBoundingClientRect(),s=$('sc').getBoundingClientRect();pz={sw:SW,rh:RH,dx:d.dx,dy:d.dy,ax:(d.mx-r.left)/SW,ay:(d.my-r.top)/RH,ox:d.mx-s.left,oy:d.my-s.top};draw()},
 move:d=>{if(!pz)return;const p=pz,sw=cl(Math.round(pz.sw*d.dx/pz.dx),8,100),rh=cl(Math.round(pz.rh*d.dy/pz.dy),12,48);if(sw==SW&&rh==RH)return;SW=S.zx=sw;RH=S.zy=rh;
  cancelAnimationFrame(pr);pr=requestAnimationFrame(()=>{draw();const sc=$('sc');sc.scrollLeft=KW+p.ax*SW-p.ox;sc.scrollTop=p.ay*RH-p.oy})},
 end:()=>{pz=null;save()}});
let pt=null;
pinch($('tv'),{
 start:d=>{rgd=null;hdg=null;if(tg){clearTimeout(tg.t);if(tg.mv&&hist.length)rs(hist.pop());tg=null}const t=$('tv'),r=t.getBoundingClientRect();pt={tz:S.tz,dx:d.dx,ax:(t.scrollLeft+d.mx-r.left-HW)/S.tz,ox:d.mx-r.left}},
 move:d=>{if(!pt)return;const p=pt,tz=cl(Math.round(pt.tz*d.dx/pt.dx),48,320);if(tz==S.tz)return;S.tz=tz;
  cancelAnimationFrame(pr);pr=requestAnimationFrame(()=>{renderTL();$('tv').scrollLeft=HW+p.ax*S.tz-p.ox})},
 end:()=>{pt=null;chg()}});

/* ---------- тональность, навигация, микшер, справка ---------- */
$('kr').innerHTML=NOTES.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
$('ks').innerHTML=Object.keys(SCALES).map(k=>`<option value="${k}">${SCALES[k].n}</option>`).join('');
$('kr').onchange=e=>{snap();S.kr=+e.target.value;save();draw()};$('ks').onchange=e=>{snap();S.ks=e.target.value;save();draw()};
const toastEl=document.createElement('div');toastEl.id='toast';document.body.appendChild(toastEl);let tt0=0;
function toast(t){toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(tt0);tt0=setTimeout(()=>toastEl.classList.remove('on'),1800)}
document.querySelectorAll('#nav [data-v]').forEach(b=>b.onclick=()=>{const v=b.dataset.v;
 if(v=='ref')return openRef();if(v=='ana')return toast('Анализатор — скоро');
 if(v=='roll'&&!cc()){const i=S.tracks.findIndex(T=>T.clips.length);if(i<0)return toast('Сначала создайте клип');S.cur=i}
 go(v)});
function renderMX(){
 const t=$('mx');t.innerHTML='';
 S.tracks.forEach(T=>{
  const r=document.createElement('div');r.className='mr';r.style.setProperty('--c',tc(T));
  r.innerHTML='<b></b><button class="m">M</button><button class="s">S</button><label class="lb a">Гр<input class="v" type="range" min="0" max="100"></label><label class="lb c">Пан<input class="p" type="range" min="-100" max="100"></label>';
  const q=x=>r.querySelector(x);q('b').textContent=T.n;q('.v').value=T.vol*100;q('.p').value=T.pan*100;
  q('.m').className='m'+(T.mute?' on':'');q('.s').className='s'+(T.solo?' on':'');
  q('.v').oninput=e=>{T.vol=e.target.value/100;mix();save()};q('.p').oninput=e=>{T.pan=e.target.value/100;mix();save()};
  q('.m').onclick=()=>{T.mute=!T.mute;mix();chg()};q('.s').onclick=()=>soloT(T);
  t.appendChild(r)});
 const m=document.createElement('div');m.className='mr rv';m.style.setProperty('--c','var(--acc)');
 m.innerHTML='<b>Общий реверб</b><label class="lb a">Зал<input type="range" min="0" max="100"></label>';
 const i=m.querySelector('input');i.value=S.rev*100;i.oninput=e=>{snapG('rev');S.rev=e.target.value/100;mix();save()};t.appendChild(m);
}
function openRef(){
 const h=$('rf'),c=h.firstChild;h.hidden=false;
 const cur=S.ks&&S.ks!='none'?NOTES[S.kr|0]+' · '+SCALES[S.ks].n+': '+scaleNotes(S.kr|0,S.ks).join(' '):'не выбрана (выберите в редакторе)';
 c.innerHTML='<b>Музыкальная справка</b><div class="cur">Тональность: '+cur+'</div>'+REF.map(s=>'<details><summary>'+s.t+'</summary>'+s.h+'</details>').join('')+'<button class="x">Закрыть</button>';
 c.querySelector('.x').onclick=()=>{h.hidden=true};
 c.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{S.ks=b.dataset.k;save();ui();draw();h.hidden=true;toast(SCALES[S.ks].n+' от '+NOTES[S.kr|0])});
}
$('rf').onclick=e=>{if(e.target==$('rf'))$('rf').hidden=true};
ui();
/* ---------- навигация: «назад» (History API) ---------- */
/* История = [база, «дом», слой1, слой2…]. Окно/панель/вид — слой; жест «назад» закрывает верхний. На «доме» жест гасится. */
const Nav=(()=>{
 const st=[];let have=1,busy=0,tgt=1,warn=0,openAt=0;
 try{history.replaceState({chb:0},'');history.pushState({chb:1},'')}catch(e){}
 const want=()=>st.length+1;
 function settle(){
  if(busy)return;
  try{
   while(have<want())history.pushState({chb:++have},'');
   if(have>want()){tgt=want();busy=1;history.go(tgt-have);setTimeout(()=>{if(busy){busy=0;have=tgt;settle()}},1000)}
  }catch(e){busy=0}
 }
 addEventListener('popstate',()=>{
  if(busy){busy=0;have=tgt;settle();return}
  have=Math.max(0,have-1);
  {const cm=$('cm');if(!cm.hidden){cm.hidden=true;settle();return}} /* контекстное меню — не слой истории, «назад» просто закрывает его */
  if(Date.now()-openAt<350){settle();return} /* popstate сразу после открытия слоя — ложный: слой не закрываем, историю выравниваем */
  const l=st.pop();
  if(l){try{l.f()}catch(e){console.error(e)}}
  else if(!warn++)toast('Выход — жестом «Домой»');
  settle();
 });
 return{
  open(id,f){const l=st.find(x=>x.id==id);if(l)l.f=f;else{st.push({id,f});openAt=Date.now();settle()}},
  shut(id){const i=st.findIndex(x=>x.id==id);if(i>=0){st.splice(i,1);settle()}}
 };
})();
function viewNav(){S.view!='tracks'?Nav.open('view',()=>go('tracks')):Nav.shut('view')}
/* модалки: слой появляется/исчезает сам по атрибуту hidden — правки каждой кнопки закрытия не нужны */
new MutationObserver(ms=>ms.forEach(m=>{const el=m.target;if(!['mn','ts','rf','cm','ip'].includes(el.id))return;
 if(!el.hidden)el._t=Date.now();if(el.id=='cm')return;if(el.hidden)Nav.shut(el.id);else Nav.open(el.id,()=>{if(el.id=='ts')tsClose();else el.hidden=true})}))
 .observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
/* защита от «призрачного» клика: первые 450 мс после открытия окна/меню клики внутри гасятся */
['mn','ts','rf','cm','ip'].forEach(id=>$(id).addEventListener('click',e=>{if(Date.now()-($(id)._t||0)<450){e.stopImmediatePropagation();e.preventDefault()}},true));
/* body.ov — открыто окно: тяжёлые фильтры под ним отключаются (style.css), чтобы размытие подложки не мигало и не грело */
new MutationObserver(()=>document.body.classList.toggle('ov',['mn','ts','rf','ip'].some(id=>{const e=document.getElementById(id);return e&&!e.hidden}))).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
Debug.hook=on=>on?Nav.open('dbg',()=>Debug.hide()):Nav.shut('dbg');
/* заставка: реальная очередь задач. Boot.task(promise) — для загрузки сэмплов */
const Boot={n:0,d:0,t0:Date.now(),off:0,
 task(p){this.n++;Promise.resolve(p).catch(e=>console.error('boot',e)).then(()=>{this.d++;this.fin()})},
 fin(){const u=$('bu');if(u)u.style.width=this.d/Math.max(1,this.n)*100+'%';if(this.d>=this.n)setTimeout(()=>this.hide('задачи'),Math.max(0,1200-(Date.now()-this.t0)))},
 hide(r){if(this.off)return;this.off=1;console.log('boot: скрыта ('+(r||'?')+') через '+(Date.now()-this.t0)+' мс, '+document.readyState);document.body.classList.add('rdy');const b=$('boot');if(!b)return;b.classList.add('off');setTimeout(()=>b.remove(),800)}};
/* rAF не приходит, пока страница не отрисована (запуск в горизонтали, PWA) — страхуем таймером */
Boot.task(new Promise(r=>{requestAnimationFrame(r);setTimeout(r,400)}));
Boot.task(new Promise(r=>{document.readyState=='complete'?r():addEventListener('load',r,{once:true});setTimeout(r,2500)})); /* ждём полной загрузки страницы */
setTimeout(()=>Boot.hide('предел 6 с'),6000); /* жёсткий предел; при загрузке больших сэмплов увеличить */
/* диагностика мигания заставки: что происходило до её скрытия (смотреть в «Журнал ошибок») */
const bev=[],bor=()=>(screen.orientation&&screen.orientation.type)||'',brec=n=>{if(bev.length<30)bev.push(n+' +'+(Date.now()-Boot.t0)+'мс '+innerWidth+'x'+innerHeight+' '+bor());try{sessionStorage.setItem('chb-ev',bev.join(' | '))}catch(e){}};
try{const n=(performance.getEntriesByType('navigation')[0]||{}).type,c=+(sessionStorage.getItem('chb-loads')||0)+1,pe=sessionStorage.getItem('chb-ev');sessionStorage.setItem('chb-loads',c);
 console.log('boot: старт, nav='+n+', загрузка №'+c+', с прошлой загрузки '+sessionStorage.getItem('chb-gap')+' мс, '+(document.documentElement.className||'заставка вкл')+', '+document.readyState+', '+bor()+' '+innerWidth+'x'+innerHeight+', '+(navigator.serviceWorker&&navigator.serviceWorker.controller?'SW активен':'SW нет'));
 if(pe)console.log('boot: события ПРОШЛОЙ загрузки: '+pe)}catch(e){}
['pagehide','pageshow','visibilitychange','resize','orientationchange'].forEach(e=>addEventListener(e,()=>brec(e)));
try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('controllerchange',()=>brec('SW controllerchange'))}catch(e){}
brec('старт');
['resize','orientationchange','visibilitychange'].forEach(e=>addEventListener(e,()=>{if(Date.now()-Boot.t0>1500)Boot.hide(e)}));