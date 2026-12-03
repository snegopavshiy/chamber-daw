/* theory.js — музыкальная теория: ноты, лады, справка. Чистые данные, без зависимостей. */
const NOTES=['До','До♯','Ре','Ре♯','Ми','Фа','Фа♯','Соль','Соль♯','Ля','Ля♯','Си'];
const SCALES={none:{n:'Без подсветки',i:[]},major:{n:'Мажор',i:[0,2,4,5,7,9,11]},minor:{n:'Минор',i:[0,2,3,5,7,8,10]},
 dorian:{n:'Дорийский',i:[0,2,3,5,7,9,10]},phrygian:{n:'Фригийский',i:[0,1,3,5,7,8,10]},domphryg:{n:'Доминант-фригийский',i:[0,1,4,5,7,8,10]},
 lydian:{n:'Лидийский',i:[0,2,4,6,7,9,11]},mixolydian:{n:'Миксолидийский',i:[0,2,4,5,7,9,10]},locrian:{n:'Локрийский',i:[0,1,3,5,6,8,10]}};
const scaleNotes=(r,k)=>SCALES[k].i.map(x=>NOTES[(r+x)%12]);
const MB=(k,t,d)=>'<p><b>'+t+'</b> — '+d+'</p><button data-k="'+k+'">Показать в редакторе</button>';

/* ——— Кварто-квинтовый круг ——— */
/* Порядок тоник по чистым квинтам (по часовой стрелке): До Соль Ре Ля Ми Си Фа♯ До♯ Соль♯ Ре♯ Ля♯ Фа */
const FIFTHS=[0,7,2,9,4,11,6,1,8,3,10,5];
const mod12=i=>((i%12)+12)%12;
const fifthPos=i=>FIFTHS.indexOf(mod12(i));   // позиция тоники на круге, 0 — «12 часов»
const fifthUp=i=>mod12(i+7);                  // доминанта (сосед справа)
const fifthDown=i=>mod12(i+5);                // субдоминанта (сосед слева)
const relMinor=i=>mod12(i+9);                 // параллельный минор (малая терция вниз)
const relMajor=i=>mod12(i+3);                 // параллельный мажор
const fifthsDistance=(a,b)=>{const d=Math.abs(mod12(a-b));return Math.min(d,12-d);};
const MINOR_TYPE=['minor','dorian','phrygian','domphryg','locrian'];
const isMinorMode=k=>MINOR_TYPE.indexOf(k)>=0;
const circleInfo=i=>{i=mod12(i);return{tonic:NOTES[i],major:NOTES[i],minor:NOTES[relMinor(i)],
 dominant:NOTES[fifthUp(i)],subdominant:NOTES[fifthDown(i)],pos:fifthPos(i),
 majorScale:scaleNotes(i,'major'),minorScale:scaleNotes(i,'minor')};};
const circleHTML=(tonic=0,mode='major',size=320)=>{
 const t=mod12(tonic), minor=isMinorMode(mode);
 const c=size/2, R=size*0.40, r=size*0.275, fs=Math.round(size*0.045);
 const xy=(i,rad)=>{const a=(i*30-90)*Math.PI/180;return[c+rad*Math.cos(a),c+rad*Math.sin(a)];};
 let s='<svg viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" role="img" aria-label="Кварто-квинтовый круг: тоники по чистым квинтам">';
 s+='<circle cx="'+c+'" cy="'+c+'" r="'+R+'" fill="none" stroke="currentColor" stroke-opacity="0.35"/>';
 s+='<circle cx="'+c+'" cy="'+c+'" r="'+r+'" fill="none" stroke="currentColor" stroke-opacity="0.35"/>';
 for(let i=0;i<12;i++){
  const n=FIFTHS[i], p=xy(i,R), act=!minor&&n===t;
  s+='<text x="'+p[0].toFixed(1)+'" y="'+p[1].toFixed(1)+'" text-anchor="middle" dominant-baseline="central" font-size="'+fs+'" font-weight="'+(act?'700':'400')+'" fill="'+(act?'#e8590c':'currentColor')+'">'+NOTES[n]+'</text>';
  const m=relMinor(n), q=xy(i,r), mact=minor&&m===t;
  s+='<text x="'+q[0].toFixed(1)+'" y="'+q[1].toFixed(1)+'" text-anchor="middle" dominant-baseline="central" font-size="'+(fs-1)+'" font-weight="'+(mact?'700':'400')+'" fill="'+(mact?'#1971c2':'currentColor')+'">'+NOTES[m]+'</text>';
 }
 s+='<text x="'+c+'" y="'+(c-6)+'" text-anchor="middle" font-size="'+(fs-2)+'" fill="currentColor" fill-opacity="0.6">квинты →</text>';
 s+='<text x="'+c+'" y="'+(c+12)+'" text-anchor="middle" font-size="'+(fs-2)+'" fill="currentColor" fill-opacity="0.6">← кварты</text>';
 return s+'</svg>';
};

const REF=[
{t:'Гаммы',h:'<p><b>Мажор:</b> тон · тон · полутон · тон · тон · тон · полутон</p><p><b>Минор (натуральный):</b> тон · полутон · тон · тон · полутон · тон · тон</p>'},
{t:'Аккорды',h:'<p>Строятся на ступенях 1‑3‑5 (+7 или 9 для краски). Тонический аккорд — от первой ступени, но необязательно.</p><p><b>Мажор:</b> 4 + 3 полутона.<br><b>Минор:</b> 3 + 4 полутона.</p>'},
{t:'Тоника',h:'<p>Домашняя нота. Обычно первая или последняя нота мелодии: остальные ноты стремятся разрешиться в неё.</p>'},
{t:'Кварто-квинтовый круг',h:'<p>Тоники по чистым квинтам: по часовой стрелке — на квинту вверх (До → Соль → Ре …), против часовой — на кварту вниз (До → Фа …).</p>'+circleHTML(0,'major')+'<p>Соседние тональности отличаются одним знаком и одним аккордом — переходы между ними звучат гладко. <b>Доминанта</b> — сосед справа, <b>субдоминанта</b> — сосед слева.</p><p>Внутреннее кольцо — <b>параллельные миноры</b> (на малую терцию ниже): у До мажора — Ля минор, у Соль мажора — Ми минор и т. д.</p><p><button data-k="major">Мажор</button> <button data-k="minor">Минор</button></p>'},
{t:'Лады',h:MB('dorian','Дорийский','минор с повышенной VI ступенью. Благородный, собранный, немного «фолковый». Белые клавиши от Ре (D).')+MB('phrygian','Фригийский','минор с пониженной II ступенью (вторая нота на полтона вниз). Мрачный, «катакомбы», фламенко. Белые клавиши от Ми (E).')+MB('domphryg','Доминант-фригийский','фригийский с повышенной III ступенью. Ещё мрачнее.')+MB('lydian','Лидийский','мажор с повышенной IV ступенью. Светлый, сказочный, «парящий». Белые клавиши от Фа (F).')+MB('mixolydian','Миксолидийский','мажор с пониженной VII ступенью. Драйвовый, «земной», без лишней сладости. Белые клавиши от Соль (G).')+MB('locrian','Локрийский','минор с пониженными II и V ступенями. Тревожный, неустойчивый, «сломанный». Белые клавиши от Си (B).')}
];
(self.__mods=self.__mods||[]).push('theory');