/* fx.js — реестр плагинов (эффектов на дорожке). Плагин = {n:'Название',build(ctx,v)->{i,o,set(v)}}: i — вход, o — выход, set — смена параметра 0..1. Новый плагин: registerFX(id,def). */
/* ИДЕЯ: плагины — универсальные компоненты, «фишки» включаются через настройки. Сенды — позже. */
const FX={
 delay:{n:'Дилей',build:(c,v)=>{const i=c.createGain(),o=c.createGain(),d=c.createDelay(1),f=c.createGain(),w=c.createGain();d.delayTime.value=.3;f.gain.value=.35;i.connect(o);i.connect(d);d.connect(f);f.connect(d);d.connect(w);w.connect(o);const set=v=>{w.gain.value=v};set(v);return{i,o,set}}},
 filter:{n:'Фильтр',build:(c,v)=>{const f=c.createBiquadFilter();f.type='lowpass';f.Q.value=.7;const set=v=>{f.frequency.value=200+v*v*12000};set(v);return{i:f,o:f,set}}}
};
function registerFX(id,def){FX[id]=def}

(self.__mods=self.__mods||[]).push('fx');
const IR2=c=>c._ir2||(c._ir2=(()=>{const n=c.sampleRate*2.6|0,b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)}return b})());
registerFX('hall',{n:'Зал',build:(c,v)=>{const i=c.createGain(),o=c.createGain(),cv=c.createConvolver(),w=c.createGain();cv.buffer=IR2(c);i.connect(o);i.connect(cv);cv.connect(w);w.connect(o);const set=v=>{w.gain.value=v*.9};set(v);return{i,o,set}}});
registerFX('warm',{n:'Тёплый тембр',build:(c,v)=>{const a=c.createBiquadFilter(),b=c.createBiquadFilter();a.type='lowshelf';a.frequency.value=220;b.type='highshelf';b.frequency.value=5500;a.connect(b);const set=v=>{a.gain.value=v*5;b.gain.value=-v*8};set(v);return{i:a,o:b,set}}});
registerFX('comp',{n:'Мягкий компрессор',build:(c,v)=>{const k=c.createDynamicsCompressor(),g=c.createGain();k.knee.value=24;k.ratio.value=3;k.attack.value=.02;k.release.value=.3;k.connect(g);const set=v=>{k.threshold.value=-10-v*30;g.gain.value=1+v*.7};set(v);return{i:k,o:g,set}}});
registerFX('sat',{n:'Сатурация',build:(c,v)=>{const i=c.createGain(),o=c.createGain(),pre=c.createGain(),ws=c.createWaveShaper(),post=c.createGain(),dry=c.createGain(),wet=c.createGain(),N=1024,cu=new Float32Array(N);for(let x=0;x<N;x++){cu[x]=Math.tanh((x/(N-1)*2-1)*2.2)}ws.curve=cu;ws.oversample='2x';post.gain.value=.6;i.connect(dry);dry.connect(o);i.connect(pre);pre.connect(ws);ws.connect(post);post.connect(wet);wet.connect(o);const set=v=>{pre.gain.value=1+v*5;wet.gain.value=v;dry.gain.value=1-v*.6};set(v);return{i,o,set}}});
