/* instruments.js — реестр инструментов. Инструмент = {n:'Название',...} (синтез) или {n,play(ctx,pitch,time,dur,dest)} (сэмплер/любой свой звук). Новый инструмент: registerInstrument(id,def). Список в интерфейсе строится из INST автоматически. */
/* ПЛАН: сейчас — синтез. VSCO 2 (SFZ/WAV) и Sonatina Symphonic Orchestra пока не трогаем; сэмплеры подключать через play() + Boot.task(). */
/* Иконки инструментов: контурные SVG 24×24 (обводка currentColor). Свой инструмент задаёт поле ic (содержимое <svg>) в registerInstrument; без него — нота. */
const IC={
 note:'<path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
 strings:'<path d="M12 2.5v6"/><path d="M9.2 9.5c-1.6 1-1.6 3 .2 3.9-2.2 1.2-2.6 4.1-1.1 6 1 1.3 2.3 1.9 3.7 1.9s2.7-.6 3.7-1.9c1.5-1.9 1.1-4.8-1.1-6 1.8-.9 1.8-2.9.2-3.9-.8-.5-1.8-.7-2.8-.7s-2 .2-2.8.7z"/><path d="M10.6 14.2v2.4M13.4 14.2v2.4"/>',
 cello:'<path d="M12 1.5v5.5"/><path d="M9.5 8c-1.7 1.1-1.7 3.2.2 4.1-2.5 1.4-3 4.6-1.4 6.6 1 1.3 2.2 1.8 3.7 1.8s2.7-.5 3.7-1.8c1.6-2 1.1-5.2-1.4-6.6 1.9-.9 1.9-3 .2-4.1-.7-.5-1.7-.7-2.5-.7s-1.8.2-2.5.7z"/><path d="M10.2 16.5h3.6M12 20.5v2"/>',
 bass:'<path d="M12 1.5v6"/><path d="M10.5 8.5 8 12c-1.5 2.2-1.6 5.3-.2 7.2 1 1.4 2.5 2.3 4.2 2.3s3.2-.9 4.2-2.3c1.4-1.9 1.3-5-.2-7.2L13.5 8.5z"/><path d="M12 8.5v10M9.5 18.5h5"/>',
 flute:'<g transform="rotate(-35 12 12)"><rect x="1.5" y="10.5" width="21" height="3" rx="1.5"/><circle cx="7" cy="12" r=".6"/><circle cx="10.5" cy="12" r=".6"/><circle cx="14" cy="12" r=".6"/><circle cx="17.5" cy="12" r=".6"/></g>',
 oboe:'<path d="M12 2v3.5"/><path d="M10.7 5.5h2.6l1.2 12.5h-5z"/><path d="M8.6 18h6.8l1.1 4H7.5z"/><circle cx="12" cy="10" r=".6"/><circle cx="12" cy="13.5" r=".6"/>',
 harp:'<path d="M6 21V5"/><path d="M6 5c4-2.5 9-1 12 3"/><path d="M18 8 11 21"/><path d="M4 21h9"/><path d="M9 4.2V19.5M12 4.4V19M15 5.2v8.1"/>',
 piano:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M12 5v14M16.5 5v14"/>'
};
const INST={
 strings:{n:'Скрипки',ic:IC.strings,w:['sawtooth','sawtooth'],det:6,att:.22,rel:.5,lp:2400,vib:1,pr:48},
 cello:{n:'Виолончель',ic:IC.cello,w:['sawtooth','square'],det:4,att:.15,rel:.4,lp:900,vib:1,pr:42},
 bass:{n:'Контрабас',ic:IC.bass,w:['sawtooth','triangle'],det:3,att:.12,rel:.35,lp:500,vib:1,pr:43},
 flute:{n:'Флейта',ic:IC.flute,w:['sine','triangle'],det:2,att:.07,rel:.25,lp:3500,vib:1,pr:73},
 oboe:{n:'Гобой',ic:IC.oboe,w:['sawtooth','square'],det:3,att:.06,rel:.2,lp:1700,vib:1,pr:68},
 harp:{n:'Арфа',ic:IC.harp,w:['triangle','sine'],det:1,att:.003,rel:1.2,lp:5000,pluck:1,pr:46},
 piano:{n:'Фортепиано',ic:IC.piano,w:['triangle','sine'],det:1,att:.004,rel:1.4,lp:4000,pluck:1,pr:0}
};
function registerInstrument(id,def){INST[id]=def}
const instIcon=(id,sz)=>{sz=sz||24;const X=INST[id];return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+((X&&X.ic)||IC.note)+'</svg>'};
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
