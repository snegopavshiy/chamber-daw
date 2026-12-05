/* exporters.js — офлайн-рендер, WAV, MIDI, ZIP, сохранение файлов. Зависит от engine.js и project.js. */
async function render(){
 const sr=+AUD.sr||(ctx&&ctx.sampleRate)||44100,d=60/S.bpm/4,c=new OfflineAudioContext(2,Math.ceil((LN()*d+3)*sr),sr),X=mk(c);
 S.tracks.forEach((T,i)=>{if(act(T))allN(T).forEach(n=>voice(c,T.inst,n.p,n.s*d,n.l*d*.97,X.t[i].g))});
 return c.startRendering();
}
function wav(buf){
 const ch=[buf.getChannelData(0),buf.getChannelData(1)],n=buf.length,sr=buf.sampleRate,o=new DataView(new ArrayBuffer(44+n*4));
 const W=(i,s)=>{for(let k=0;k<s.length;k++)o.setUint8(i+k,s.charCodeAt(k))};
 W(0,'RIFF');o.setUint32(4,36+n*4,true);W(8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,2,true);o.setUint32(24,sr,true);o.setUint32(28,sr*4,true);o.setUint16(32,4,true);o.setUint16(34,16,true);W(36,'data');o.setUint32(40,n*4,true);
 for(let i=0;i<n;i++)for(let k=0;k<2;k++)o.setInt16(44+i*4+k*2,cl(ch[k][i],-1,1)*32767,true);
 return new Uint8Array(o.buffer);
}
function midi(){
 const E=new TextEncoder(),v=n=>{const b=[n&127];while(n>>=7)b.unshift(n&127|128);return b};
 const u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255],u16=n=>[n>>8,n&255];
 const trk=ev=>{let b=[];ev.forEach(e=>{b=b.concat(e)});b.push(0,255,47,0);return[...E.encode('MTrk'),...u32(b.length),...b]};
 const mpq=Math.round(6e7/S.bpm);
 let out=[...E.encode('MThd'),...u32(6),...u16(1),...u16(S.tracks.length+1),...u16(480)];
 out=out.concat(trk([[0,255,81,3,mpq>>16&255,mpq>>8&255,mpq&255],[0,255,88,4,S.num,2,24,8]]));
 S.tracks.forEach((T,i)=>{
  const ch=i<9?i:Math.min(15,i+1),nm=E.encode(T.n.slice(0,30)),ev=[[0,255,3,nm.length,...nm],[0,192|ch,(INST[T.inst]||INST.piano).pr]],q=[];
  allN(T).forEach(n=>q.push([n.s*120,1,n.p],[(n.s+n.l)*120,0,n.p]));
  q.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let last=0;
  q.forEach(([t,on,p])=>{ev.push([...v(t-last),(on?144:128)|ch,p,on?90:0]);last=t});
  out=out.concat(trk(ev))});
 return new Uint8Array(out);
}
function crc(b){const t=crc.t||(crc.t=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0}));let c=-1;for(const x of b)c=t[(c^x)&255]^(c>>>8);return(c^-1)>>>0}
function zip(nm,b){
 const A=new TextEncoder().encode(nm),L=b.length,c=crc(b),P=(a,n,v)=>{for(let i=0;i<n;i++)a.push(v>>>(8*i)&255)},h=[],z=[],e=[];
 P(h,4,0x04034b50);P(h,2,20);P(h,2,0);P(h,2,0);P(h,2,0);P(h,2,0x21);P(h,4,c);P(h,4,L);P(h,4,L);P(h,2,A.length);P(h,2,0);A.forEach(x=>h.push(x));
 P(z,4,0x02014b50);P(z,2,20);P(z,2,20);P(z,2,0);P(z,2,0);P(z,2,0);P(z,2,0x21);P(z,4,c);P(z,4,L);P(z,4,L);P(z,2,A.length);P(z,2,0);P(z,2,0);P(z,2,0);P(z,2,0);P(z,4,0);P(z,4,0);A.forEach(x=>z.push(x));
 P(e,4,0x06054b50);P(e,2,0);P(e,2,0);P(e,2,1);P(e,2,1);P(e,4,z.length);P(e,4,h.length+L);P(e,2,0);
 const o=new Uint8Array(h.length+L+z.length+e.length);o.set(h);o.set(b,h.length);o.set(z,h.length+L);o.set(e,h.length+L+z.length);return o;
}
const msg=t=>{$('ms').textContent=t};
async function dl(f,data,f2,data2){
 let D=null;try{D=window.claude&&await claude.use('downloads')}catch(e){D=null}
 try{
  if(D){await D.save({filename:f,data})}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data2||data]));a.download=f2||f;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9e4)}
  msg('Готово: '+(D?f:f2||f))}catch(e){msg(e&&e.code=='declined'?'Отменено':'Не удалось сохранить')}
}


(self.__mods=self.__mods||[]).push('exporters');
