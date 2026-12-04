/* instruments.js — реестр инструментов. Инструмент = {n:'Название',...} (синтез) или {n,play(ctx,pitch,time,dur,dest)} (сэмплер/любой свой звук). Новый инструмент: registerInstrument(id,def). Список в интерфейсе строится из INST автоматически. */
/* ПЛАН: сейчас — синтез. VSCO 2 (SFZ/WAV) и Sonatina Symphonic Orchestra пока не трогаем; сэмплеры подключать через play() + Boot.task(). */
const INST={
 strings:{n:'Скрипки',w:['sawtooth','sawtooth'],det:6,att:.22,rel:.5,lp:2400,vib:1,pr:48},
 cello:{n:'Виолончель',w:['sawtooth','square'],det:4,att:.15,rel:.4,lp:900,vib:1,pr:42},
 bass:{n:'Контрабас',w:['sawtooth','triangle'],det:3,att:.12,rel:.35,lp:500,vib:1,pr:43},
 flute:{n:'Флейта',w:['sine','triangle'],det:2,att:.07,rel:.25,lp:3500,vib:1,pr:73},
 oboe:{n:'Гобой',w:['sawtooth','square'],det:3,att:.06,rel:.2,lp:1700,vib:1,pr:68},
 harp:{n:'Арфа',w:['triangle','sine'],det:1,att:.003,rel:1.2,lp:5000,pluck:1,pr:46},
 piano:{n:'Фортепиано',w:['triangle','sine'],det:1,att:.004,rel:1.4,lp:4000,pluck:1,pr:0}
};
function registerInstrument(id,def){INST[id]=def}
function voice(c,name,p,t,dur,dest){
 const X=INST[name];if(X&&X.play)return X.play(c,p,t,dur,dest);
 const I=INST[name]||INST.piano,f=440*Math.pow(2,(p-69)/12),g=c.createGain(),lp=c.createBiquadFilter(),v=.2/I.w.length;
 lp.type='lowpass';lp.frequency.value=I.lp;lp.connect(g);g.connect(dest);
 const end=t+dur+I.rel;
 I.w.forEach((w,i)=>{const o=c.createOscillator();o.type=w;o.frequency.value=f;o.detune.value=i?I.det:-I.det;
  if(I.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.2;lg.gain.value=f*.004;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(end+.1)}
  o.connect(lp);o.start(t);o.stop(end+.1)});
 g.gain.setValueAtTime(0.0001,t);
 g.gain.linearRampToValueAtTime(v*2,t+I.att);
 if(I.pluck){g.gain.exponentialRampToValueAtTime(0.0005,t+Math.max(dur,.4)+I.rel)}
 else{g.gain.setValueAtTime(v*2,Math.max(t+I.att,t+dur));g.gain.linearRampToValueAtTime(0.0001,end)}
}

(self.__mods=self.__mods||[]).push('instruments');
