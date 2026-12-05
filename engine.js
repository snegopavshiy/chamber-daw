/* engine.js — звуковой движок: граф дорожек и плагинов, планировщик, play/stop. Зависит от project.js, instruments.js, fx.js. С экраном общается только через Hooks (onStart/onStop/onTick), UI их назначает. */
/* ПЛАН: сенды и анализатор (AnalyserNode на мастере) — позже; точка вставки — mk(). Цель: стабильность и плавность звука. */
const Hooks={onStart(){},onStop(){},onTick(){}};
let ctx,M,playing=false,nl=0,t0=0,timer=0,passes=0,p0=0;
/* Системные настройки звука — на устройстве (не в проекте): lat — latencyHint (имя или секунды), sr — частота (0 = авто), la — упреждение планировщика, с */
const AUD=(()=>{const d={lat:'interactive',sr:0,la:.35};try{return Object.assign(d,JSON.parse(localStorage.getItem('chamberdaw-audio')||'{}'))}catch(e){return d}})();
const audioSave=()=>{try{localStorage.setItem('chamberdaw-audio',JSON.stringify(AUD))}catch(e){}};
function newCtx(){
 const C=window.AudioContext||window.webkitAudioContext,o={latencyHint:isNaN(+AUD.lat)?AUD.lat:+AUD.lat};
 if(+AUD.sr>0)o.sampleRate=+AUD.sr;
 try{return new C(o)}catch(e){console.warn('AudioContext: параметры не приняты ('+(e&&e.message)+'), взяты стандартные');return new C()}
}
/* применить смену lat/sr: контекст закрывается и пересоздаётся при следующем ensure() */
function audioApply(){stop();M=null;if(ctx){try{const p=ctx.close();p&&p.catch&&p.catch(()=>{})}catch(e){}ctx=null}}
function audioInfo(){
 if(!ctx)return 'Движок запустится при первом воспроизведении.';
 const f=x=>x?(x*1000).toFixed(1)+' мс':'—';
 return 'Сейчас: '+ctx.sampleRate+' Гц · базовая задержка '+f(ctx.baseLatency)+' · вывод '+f(ctx.outputLatency)+' · '+ctx.state;
}
/* участок зацикливания S.lr=[a,b] в шагах; нет/некорректен — весь проект */
const rg=()=>{const l=LN(),r=S.lr;return r&&r[0]<l&&r[1]>r[0]?[r[0],Math.min(r[1],l)]:[0,l]};
const act=T=>!T.mute&&(!S.tracks.some(x=>x.solo)||T.solo);
function mk(c){
 const m=c.createGain();m.gain.value=.9;m.connect(c.destination);
 if(!c._ir){const n=c.sampleRate*2.2|0,b=c.createBuffer(2,n,c.sampleRate);
  for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.5)}c._ir=b}
 const cv=c.createConvolver();cv.buffer=c._ir;const w=c.createGain();w.gain.value=S.rev;m.connect(cv);cv.connect(w);w.connect(c.destination);
 const t=S.tracks.map(T=>{const g=c.createGain(),p=c.createStereoPanner(),fx=[];g.gain.value=act(T)?T.vol:0;p.pan.value=T.pan;let l=g;T.fx.forEach(x=>{const b=FX[x.t].build(c,x.v);l.connect(b.i);l=b.o;fx.push(b)});l.connect(p);p.connect(m);return{g,p,fx}});
 return{m,w,t};
}
function ramp(p,v,k){const n=ctx.currentTime;p.cancelScheduledValues(n);p.setValueAtTime(p.value,n);p.setTargetAtTime(v,n,k)}
function mix(){if(!M)return;S.tracks.forEach((T,i)=>{const x=M.t[i];if(x){ramp(x.g.gain,act(T)?T.vol:0,.02);ramp(x.p.pan,T.pan,.02);x.fx.forEach((b,j)=>T.fx[j]&&b.set(T.fx[j].v))}});ramp(M.w.gain,S.rev,.05)}
/* снять граф: плавно заглушить и отсоединить от выхода — иначе каждый play/stop оставлял живой ревербератор (накопление нагрузки → пропадание звука) */
function drop(G){if(!G)return;try{G.m.gain.setTargetAtTime(0,ctx.currentTime,.03)}catch(e){}setTimeout(()=>{try{G.m.disconnect();G.w.disconnect()}catch(e){}},800)}
/* контекст мог уснуть/прерваться/закрыться (фон, блокировка экрана, смена устройства вывода) — будим на любом жесте и по таймеру */
function wake(){
 if(!ctx)return;
 if(ctx.state=='closed'){if(playing){playing=false;clearInterval(timer);Hooks.onStop()}M=null;ctx=null;return}
 if(ctx.state!='running'){try{const p=ctx.resume();p&&p.catch&&p.catch(()=>{})}catch(e){}}
}
['pointerdown','touchend','keydown','visibilitychange','pageshow','focus'].forEach(t=>addEventListener(t,wake,{passive:true,capture:true}));
setInterval(wake,3000);
function ensure(){
 if(ctx&&ctx.state=='closed'){ctx=null;M=null}
 if(!ctx){const c=ctx=newCtx();c.onstatechange=()=>console.log('audio: '+c.state)}
 if(ctx.state!='running')wake();
 if(!M||M.t.length!=S.tracks.length){drop(M);M=mk(ctx)}
}
function click(t,acc){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=acc?1500:1000;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.06)}
function prev(p){ensure();voice(ctx,tr().inst,p,ctx.currentTime+.01,.35,M.t[S.cur].g)}
function sched(){
 const[ra,rb]=rg(),d=60/S.bpm/4,ld=(rb-ra)*d;
 while(nl<ctx.currentTime+(+AUD.la||.35)){
  if(!S.loop&&passes>=1)return;
  const f=passes?ra:p0;
  S.tracks.forEach((T,i)=>{const x=M.t[i];if(x&&act(T))allN(T).forEach(n=>{if(n.s>=f&&n.s<rb)voice(ctx,T.inst,n.p,nl+(n.s-ra)*d,Math.min(n.l,rb-n.s)*d*.97,x.g)})});
  if(S.metro)for(let k=0;k*4<rb;k++){const s=k*4;if(s>=f)click(nl+(s-ra)*d,k%S.num==0)}
  nl+=ld;passes++}
}
function play(){ensure();const[ra,rb]=rg(),d=60/S.bpm/4;p0=S.ph>=ra&&S.ph<rb?S.ph:ra;t0=nl=ctx.currentTime+.1-(p0-ra)*d;passes=0;playing=true;sched();timer=setInterval(sched,40);Hooks.onStart();raf()}
function stop(){
 if(!playing)return;playing=false;clearInterval(timer);
 drop(M);M=null;
 Hooks.onStop();
}
function raf(){
 if(!playing)return;
 const[ra,rb]=rg(),d=60/S.bpm/4,el=Math.max(0,ctx.currentTime-t0),ld=(rb-ra)*d;
 if(!S.loop&&el>=ld){stop();return}
 const st=ra+(el%ld)/d;Hooks.onTick(st);
 requestAnimationFrame(raf);
}


(self.__mods=self.__mods||[]).push('engine');
