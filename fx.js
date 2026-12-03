/* fx.js — реестр плагинов (эффектов на дорожке). Плагин = {n:'Название',build(ctx,v)->{i,o,set(v)}}: i — вход, o — выход, set — смена параметра 0..1. Новый плагин: registerFX(id,def). */
const FX={
 delay:{n:'Дилей',build:(c,v)=>{const i=c.createGain(),o=c.createGain(),d=c.createDelay(1),f=c.createGain(),w=c.createGain();d.delayTime.value=.3;f.gain.value=.35;i.connect(o);i.connect(d);d.connect(f);f.connect(d);d.connect(w);w.connect(o);const set=v=>{w.gain.value=v};set(v);return{i,o,set}}},
 filter:{n:'Фильтр',build:(c,v)=>{const f=c.createBiquadFilter();f.type='lowpass';f.Q.value=.7;const set=v=>{f.frequency.value=200+v*v*12000};set(v);return{i:f,o:f,set}}}
};
function registerFX(id,def){FX[id]=def}

(self.__mods=self.__mods||[]).push('fx');
