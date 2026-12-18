// ---- notes on the neck: string 1 is the high e, as in Guitar Pro; fretmap names them, never the model
function tuMidi(s,f){const tr=gpOn()?gpTr():null; return (tr&&tr.tuning.length===6?tr.tuning[s-1]+tr.capo:MIDI[6-s])+f;}
const tuNoteOk=n=>Array.isArray(n)&&n.length===2&&Number.isInteger(n[0])&&n[0]>=1&&n[0]<=6&&Number.isInteger(n[1])&&n[1]>=0&&n[1]<=24;
const tuIv=(s,f)=>((tuMidi(s,f)-cur.key)%12+12)%12;
function tuNoteHTML(s,f){const iv=tuIv(s,f), p=tuMidi(s,f)%12;
  return `<span class="tun" data-tip="${esc(`${noteName(p)}, the ${lab(iv)[0]} in ${keyName()} ${modeName()}: string ${s} (${STR_NAME[6-s]}), fret ${f}.`)}"><i class="${iv?'':'root'}${cur.set.has(iv)?'':' outk'}" style="--c:${COL[iv]}">${lab(iv)[0]}</i>${noteName(p)}</span>`;}
const tuText=t=>esc(String(t||'')).replace(/\{\s*(\d)\s*,\s*(\d{1,2})\s*\}/g,(m,s,f)=>tuNoteOk([+s,+f])?tuNoteHTML(+s,+f):m);
// a reply as paragraphs, "- " and "1. " lists and **bold**; a last "Offer: " line becomes a button, "Choice: " lines answer buttons (only on the latest reply);
// "Shape: " lines are drawn as chord diagrams and "View: " lines become page links
const tuInl=t=>tuText(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
// a "Shape:" line: frets low E to high e, an optional bar and a caption. fretmap draws it only if it checks out: playable
// (four frets, four fingers), named from its notes, and, with a bar, every fretted note is one the open track plays there
// the six frets in a Shape line, wherever they sit: "x-x-11-10-9-x", "x 0 2 2 1 0" or "x02210" (two-digit frets need
// separators). Nothing is guessed: no pattern, an all-x placeholder, two patterns or a run of more than six values is refused
function tuFindFrets(spec){
  const T='(?<![A-Za-z0-9])(?:[xX]|\\d{1,2})(?![A-Za-z0-9])', runs=[...spec.matchAll(new RegExp(`${T}(?:(?:\\s*-\\s*|\\s+)${T})+`,'g'))].map(m=>m[0]);
  const cand=[];
  for(const r of runs){ const n=r.split(/\s*-\s*|\s+/).length; if(n>6) return {why:`“${r}” has ${n} values, not six`}; if(n===6) cand.push(r); }
  for(const m of spec.matchAll(/(?<![A-Za-z0-9-])[xX0-9]{6}(?![A-Za-z0-9-])/g)) cand.push(m[0]);
  const ph=cand.filter(c=>/^[xX\s-]+$/.test(c)), real=cand.filter(c=>!ph.includes(c));
  if(ph.length&&!real.length) return {why:'the frets were all x, a placeholder', rest:spec.replace(ph[0],'')};
  const frs=[...new Map(real.map(c=>{const fr=parseFrets(c); return fr?[fretText(fr),{c,fr}]:null;}).filter(Boolean)).values()];
  if(!frs.length) return {why:`the line has no six frets (${tunLH()})`};
  if(frs.length>1) return {why:`the line has more than one set of frets (${frs.map(x=>x.c).join(' and ')})`};
  return {fr:frs[0].fr,rest:spec.replace(frs[0].c,'')};
}
function tuShape(spec){
  const F=tuFindFrets(spec), parts=(F.rest==null?spec:F.rest).split('|').map(x=>x.trim()).filter(Boolean), isBar=x=>/^bar\s+\d+$/i.test(x);
  const bar=+((parts.find(isBar)||'').replace(/\D/g,''))||0, cap=parts.filter(x=>!isBar(x)).join(' · ').replace(/^[\s,.;:–—-]+/,'');
  if(!F.fr) return {errs:[F.why],cap,quiet:true};
  const fr=F.fr, errs=[];
  const fz=fr.filter(f=>f!=null&&f>0), FG=fingering(fr), used=FG?new Set(FG.fing.filter(n=>n>0)).size:0;
  if(fr.filter(f=>f!=null).length<2) errs.push('it plays fewer than two strings');
  if(fz.length&&Math.max(...fz)-Math.min(...fz)>3) errs.push(`it spans frets ${Math.min(...fz)}–${Math.max(...fz)}, more than one hand position`);
  if(!FG||used>4) errs.push('it needs more than four fingers');
  if(bar&&gpOn()&&!st.gp.off){ const tr=gpTr(); if(bar>st.gp.song.bars.length) errs.push(`the song has no bar ${bar}`);
    else{ const ct=(()=>{try{return tuChordTrack();}catch(e){return tr;}})(), have=new Set([tr,ct].flatMap(t=>t.beats.filter(b=>b.bar===bar-1)).flatMap(b=>b.notes.map(n=>`${n.s},${n.f}`))); // the open track's notes, or the chord guitar's
      const miss=fr.map((f,i)=>f==null?null:`${6-i},${f}`).filter(x=>x&&!have.has(x)&&!x.endsWith(',0')); if(miss.length) errs.push(`bar ${bar} on ${tr.name||'this track'} doesn’t play ${miss.map(x=>`{${x}}`).join(', ')}`); } }
  if(errs.length) return {errs};
  const sg=bar&&gpOn()&&!st.gp.off?tuSongGrips().find(x=>x.bars.includes(bar)&&x.c.as.every((f,i)=>f===fr[i])):null; // the song's own grip there (grips.js)
  const name=tuChordName(fr)||(sg?sg.c.name:tuPowerName(fr)), degs=fr.map((f,i)=>f==null?'×':lab(tuIv(6-i,f))[0]);
  return {fr,bar,cap,name,grip:sg?sg.c.name:null,svg:uprightSVG(fr,degs),span:fz.length?`${Math.min(...fz)===Math.max(...fz)?'fret '+fz[0]:`frets ${Math.min(...fz)}–${Math.max(...fz)}`}`:'open strings',fingers:used};
}
function tuShapeHTML(spec){ const k=tuShape(spec);
  if(k.errs) return `${k.cap?`<p>${tuInl(k.cap)}</p>`:''}<p class="tu-shx">Shape not drawn: ${esc(k.errs.join('; '))}.</p>`;
  return `<figure class="tu-shape">${k.svg}<figcaption><b>${k.name?esc(k.name):'Shape'}</b>${k.bar?` <span class="hint">· bar ${k.bar}</span>`:''}${k.cap?`<span>${tuInl(k.cap)}</span>`:''}<span class="tu-shok">${k.bar?`✓ Every note is in bar ${k.bar}. `:''}${k.grip?`The song’s own ${esc(k.grip)} grip there. `:''}${k.fingers} finger${k.fingers===1?'':'s'}, ${k.span}.</span></figcaption></figure>`; }
function tuParas(t,live){
  const out=[], choices=[]; let list=null, para=[], offer='';
  const endP=()=>{if(para.length){out.push(`<p>${para.map(tuInl).join('<br>')}</p>`); para=[];}}, endL=()=>{if(list){out.push(`<${list.tag}>${list.items.map(x=>`<li>${tuInl(x)}</li>`).join('')}</${list.tag}>`); list=null;}};
  for(const raw of String(t||'').split('\n')){ const l=raw.trim(); let m;
    if(!l){endP(); endL(); continue;}
    if((m=/^offer:\s*(.+)$/i.exec(l))){endP(); endL(); offer=m[1]; continue;}
    if((m=/^choice:\s*(.+)$/i.exec(l))){endP(); endL(); if(choices.length<4) choices.push(m[1].replace(/\*\*/g,'').trim().slice(0,80)); continue;}
    if((m=/^note:\s*(.+)$/i.exec(l))){endP(); endL(); out.push(`<p class="hint tu-note" data-tip="Kept in your tutor history on this computer, so later conversations can find it.">Remembered: ${tuInl(m[1])}</p>`); continue;}
    if((m=/^shape:\s*(.+)$/i.exec(l))){endP(); endL(); out.push(tuShapeHTML(m[1])); continue;}
    if((m=/^view:\s*(.+)$/i.exec(l))){endP(); endL(); out.push(tuPgHTML(m[1])); continue;}
    if((m=/^staff:\s*(.+)$/i.exec(l))){endP(); endL(); out.push(tuStaffHTML(m[1])); continue;}
    if((m=/^(?:[-•*])\s+(.+)$/.exec(l))||(m=/^\d+[.)]\s+(.+)$/.exec(l))){ const tag=/^\d/.test(l)?'ol':'ul'; endP(); if(list&&list.tag!==tag) endL(); if(!list) list={tag,items:[]}; list.items.push(m[1]); continue;}
    endL(); para.push(l);
  }
  endP(); endL();
  if(choices.length) out.push(live?`<div class="tu-choices">${choices.map(c=>`<button class="btn" data-tu="choice" data-v="${esc(c)}" data-tip="Answer the tutor with this.">${esc(c)}</button>`).join('')}</div>`:`<p class="hint">${choices.map(esc).join(' · ')}</p>`);
  if(offer) out.push(`<div class="tu-offer"><span class="lab">Suggested session</span><p>${tuInl(offer)}</p>${live?'<button class="btn primary" data-tu="offer" data-tip="Ask the tutor to put this session together. You still see it before anything is saved.">Set it up</button>':''}</div>`);
  return out.join('');
}

