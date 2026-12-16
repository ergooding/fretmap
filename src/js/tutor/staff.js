// doesn't match what is written. The neck's tuning; an optional capo. Up to 8 bars.
const TU_ST_F=['time','tempo','bars','chord_names','key','notes','degrees','capo'];
function tuStaffSig(key){ // a key like "A minor", "D Dorian" or "F♯" → the key signature, speller and name, as gpSig gives them
  if(key==null) return {S:gpSig()};
  const m=/^\s*([A-G])([♯#♭b]?)\s*(.*?)\s*$/.exec(String(key)); if(!m) return {err:`key "${key}" isn’t a key like A minor, D Dorian or G`};
  const pc=tuPgPc(m[1]+m[2]), w=m[3].toLowerCase(), mds=FAMS.major.modes;
  const mi=!w||w==='major'?0:w==='minor'?5:mds.findIndex(x=>x[0].toLowerCase().split(' ')[0]===w); if(mi<0) return {err:`key "${key}": the mode must be major, minor or one of ${mds.map(x=>x[0].split(' ')[0]).join(', ')}`};
  const A=steps7('major',mi), tl=LET.indexOf(m[1]), sp=speller(pc,A,tl), acc=[0,0,0,0,0,0,0];
  A.forEach((x,i)=>{acc[(tl+i)%7]=accOf(tl+i,(pc+x)%12);});
  const ok=acc.every(a=>Math.abs(a)<=1)&&!(acc.some(a=>a>0)&&acc.some(a=>a<0)); if(!ok) return {err:`key "${key}" needs double sharps or flats; spell it the usual way (like G♭ or F♯)`};
  return {S:{acc,n:acc.reduce((a,b)=>a+b,0),sp,name:`${sp(pc)} ${mi===0&&(!w||w==='major')?'major':mi===5&&w==='minor'?'minor':mds[mi][0].split(' ')[0]}`,pc,tl}};
}
function tuStaffDeg(name,S){ // a written note's degree in the key, from its letter: "♭3", "5"
  const pc=S.pc!=null?S.pc:cur.key, tl=S.tl!=null?S.tl:LET.indexOf(S.sp(cur.key)[0]), L=LET.indexOf(name[0]), d=((L-tl)%7+7)%7;
  const p=tuPgPc(name.replace(/\d+$/,'').replace(/♯♯|♭♭/,'')), a=(((p-pc-MAJ[d])%12)+18)%12-6; return (a<0?'♭'.repeat(-a):'♯'.repeat(a))+(d+1);
}
function tuStaff(spec){ // → {T (the tab), S, M (the notation, one model a row of bars), names, degs, label, cap} or {errs, cap}
  const P=tuPgParse(spec); if(P.errs) return {errs:P.errs.map(e=>e.replace(/controls, like .*/,'the staff, like {"time":"4/4","bars":["8:3/2 8:3/4 4:2/5 2:2/3"]}')),cap:P.cap};
  const o=P.o, cap=P.cap, errs=[];
  if(!o||typeof o!=='object'||Array.isArray(o)) return {errs:['it must be a JSON object'],cap};
  Object.keys(o).filter(k=>!TU_ST_F.includes(k)).forEach(k=>errs.push(`${k} isn’t a staff field (${TU_ST_F.join(', ')})`));
  if(!Array.isArray(o.bars)||!o.bars.length||o.bars.length>8) errs.push('bars: 1 to 8 bars of beats');
  if(o.capo!=null&&!(Number.isInteger(o.capo)&&o.capo>=0&&o.capo<=12)) errs.push('capo is 0 to 12');
  if(o.tempo!=null&&!(Number.isInteger(o.tempo)&&o.tempo>=30&&o.tempo<=260)) errs.push('tempo is 30 to 260 bpm');
  const K=tuStaffSig(o.key); if(K.err) errs.push(K.err);
  if(errs.length) return {errs,cap};
  const T={name:'Staff',time:o.time||'4/4',tempo:o.tempo||90,tuning:MIDI.slice(),capo:o.capo||0,bars:o.bars.map(String),...(o.chord_names!=null?{chords:o.chord_names}:{})};
  const PT=tabParse(T); if(PT.errs.length) return {errs:PT.errs.map(e=>e.replace(/^chord_names/,'chord_names')),cap};
  // the notation, as the highway works it out, from a song of its own (the page's open file is put back after)
  const was=st.gp, S=K.S; let M;
  try{ st.gp={song:tabSong(T),name:'',ti:0,cur:-1,playing:false,loop:null,win:0,lap:null,tab:true}; gpBuild(); st.gp.arps=[];
    M=gpSheetModel(0,st.gp.bars.length,S); M.g=st.gp; }
  finally{ st.gp=was; }
  const heads=M.bars.flatMap(b=>b.voices.flatMap(v=>v.items.flatMap(it=>it.rest?[]:it.heads.filter(h=>!h.dead&&!h.tie))));
  const pn=h=>h.name.replace(/-?\d+$/,''), names=[...new Set(heads.map(pn))], degs=[...new Set(heads.map(h=>tuStaffDeg(pn(h),S)))];
  const ord=(a,b)=>+a.replace(/\D/g,'')-+b.replace(/\D/g,'')||a.length-b.length;
  if(o.notes!=null){ const c=(Array.isArray(o.notes)?o.notes:String(o.notes).split(/[\s,]+/)).filter(Boolean).map(x=>tuPgAcc(String(x).trim()));
    const miss=c.filter(x=>!names.includes(x)), extra=names.filter(x=>!c.includes(x));
    if(miss.length||extra.length) errs.push(`notes says ${c.join(' ')}, but the staff, spelled in ${S.name}, has ${names.join(' ')}`); }
  if(o.degrees!=null){ const c=(Array.isArray(o.degrees)?o.degrees:String(o.degrees).split(/[\s,]+/)).filter(Boolean).map(x=>tuPgDeg(x)||`"${x}"`);
    const miss=c.filter(x=>!degs.includes(x)), extra=degs.filter(x=>!c.includes(x));
    if(miss.length||extra.length) errs.push(`degrees says ${c.join(' ')}, but the staff has ${degs.slice().sort(ord).join(' ')} in ${S.name}`); }
  if(/\{\s*\d\s*,\s*\d{1,2}\s*\}/.test(cap)) errs.push('the caption names notes as {string,fret}; the staff shows them');
  if(errs.length) return {errs,cap};
  const n=PT.bars.length, b0=PT.bars[0], tn=tunLabel();
  const label=`${n} bar${n>1?'s':''} of ${b0.num}/${b0.den}${o.tempo?` · ${o.tempo} bpm`:''} · ${S.name}${/^standard/i.test(tn)?'':` · ${tn}`}${T.capo?` · capo ${T.capo}`:''}`;
  return {T,S,M,PT,names,degs:degs.sort(ord),label,cap};
}
const tuStCache=new Map();
function tuStaffImgs(k,W){ // the notation as pictures, a row of bars each, W px wide (null where the browser can't draw)
  const key=JSON.stringify([k.T,k.S.name,W,MIDI.join()]); if(tuStCache.has(key)) return tuStCache.get(key);
  const g=k.M.g, need=b=>Math.max(130,b.voices.reduce((a,v)=>Math.max(a,v.items.length),0)*22+40), L=W<640?7:9, hx=8*L+Math.abs(k.S.n)*1.05*L;
  const per=Math.max(1,Math.min(4,Math.floor((W-hx)/Math.max(...k.M.bars.map(need))))), out=[];
  const was=st.gp;
  try{ st.gp=g; for(let u0=0;u0<g.bars.length;u0+=per){ const M=gpSheetModel(u0,per,k.S); if(u0) M.noTime0=!M.bars[0].time||g.bars[u0-1].num===M.bars[0].num&&g.bars[u0-1].den===M.bars[0].den;
      const c=document.createElement('canvas'); let url=null; try{ if(document.body.getBoundingClientRect().width&&gpSheetDraw(c,g,M,W)) url=c.toDataURL('image/png'); }catch(e){} out.push({url,h:parseFloat(c.style.height)||0,a:u0+1,b:Math.min(g.bars.length,u0+per)}); } }
  finally{ st.gp=was; }
  tuStCache.set(key,out); if(tuStCache.size>60) tuStCache.delete(tuStCache.keys().next().value); return out;
}
const tuStaffW=()=>{const el=document.getElementById('tuLog'), w=el&&el.clientWidth||(saved.tuW||440)-24; return Math.max(260,Math.min(900,Math.round((w-34)/20)*20));};
function tuStaffHTML(spec){ const k=tuStaff(spec);
  if(k.errs) return `${k.cap?`<p>${tuInl(k.cap)}</p>`:''}<p class="tu-shx">Staff not drawn: ${esc(k.errs.join('; '))}.</p>`;
  const W=tuStaffW(), im=tuStaffImgs(k,W), alt=`Notation and tab: ${k.label}. Notes ${k.names.join(' ')}.`;
  const pics=im.some(x=>x.url)?im.map(x=>`<img src="${x.url}" width="${W}" height="${Math.round(x.h)}" alt="${esc(alt)} Bars ${x.a}–${x.b}.">`).join(''):`<pre class="tu-tab">${esc(tabAscii(k.T))}</pre>`;
  return `<figure class="tu-staff">${pics}<figcaption>${k.cap?`<span>${tuInl(k.cap)}</span>`:''}<span class="tu-shok">${esc(k.label)} · degrees ${esc(k.degs.join(' '))}</span></figcaption></figure>`; }

// ---- page links (Evan, 2026-12-14): a reply line "View: {json} | caption" becomes a button that sets fretmap's controls in
// bulk to show what the tutor means: the tab, key, scale and mode, position, dot labels, Explore's degrees, clicked note and
// chord, one Drill exercise (opened, not saved) and the open song's zoom and Simplify. tuPg checks it in a sandbox (the page
// is put back as it was), writes the button's label itself from what the page will then show, and refuses a caption whose
// key, mode or degrees disagree with it. tuPgGo applies it; the first link keeps the player's setup for "Back to where you were".
