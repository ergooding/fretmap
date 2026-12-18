// ---- checking a proposal against fretmap's own theory and builder
// chord names: the tutor's name must spell exactly the notes its frets play (only the perfect 5th may be left out); when it
// doesn't, fretmap offers its own names for those frets so the tutor can retry with one
const TU_SUFS=['','m','5','6','m6','7','maj7','m7','mmaj7','sus2','sus4','7sus4','7sus2','6sus2','maj7sus2','add9','madd9','add11','madd11','9','m9','maj9','11','m11','m7add11','maj7add11','69','dim','dim7','m7♭5','aug','+7'];
function tuChordNames(fr){
  const M=fr.map((f,i)=>f==null?null:MIDI[i]+f).filter(x=>x!=null), N=M.map(m=>m%12), have=new Set(N), bass=Math.min(...M)%12, out=[]; // the bass is the lowest note sounding, not always the lowest string
  for(const r of have) for(const suf of TU_SUFS){ const rel=CHORD_SUF[suf], want=new Set(rel.map(x=>(r+x)%12));
    if([...have].some(p=>!want.has(p))) continue; const miss=rel.filter(x=>!have.has((r+x)%12)); if(miss.some(x=>x!==7)) continue;
    out.push({name:cbSp(r)+suf+(bass!==r?'/'+noteName(bass,r):''),sc:(bass!==r?2:0)+miss.length+suf.length*0.05}); }
  return out.sort((a,b)=>a.sc-b.sc).map(x=>x.name).filter((x,i,a)=>a.indexOf(x)===i).slice(0,4);
}
function tuChordErr(name,frets){
  const c=parseChord(name), fr=parseFrets(frets);
  if(!fr) return `"${frets}" isn't six frets, string 6 (${STR_NAME[0]}) to string 1 (${STR_NAME[5]}).`;
  const notes=fr.map((f,i)=>f==null?null:MIDI[i]+f).filter(x=>x!=null); if(notes.length<(c&&c.rel.length===2&&c.rel[1]===7?2:3)) return `${frets} plays fewer than ${c&&c.rel.length===2?'two':'three'} strings.`; // a power chord (A5) may be two strings
  const sugg=()=>{const n=tuChordNames(fr); return n.length?` fretmap's names for ${frets}: ${n.join(', ')}. Use one of these, or keep the name and give a shape that matches it.`:` fretmap has no name for ${frets}; use a simpler shape for that bar.`;};
  if(!c) return `fretmap can't read the chord name "${name}".`+sugg();
  const want=new Set(c.rel.map(r=>(c.root+r)%12)), have=new Set(notes.map(m=>m%12));
  const extra=[...have].filter(p=>!want.has(p)); if(extra.length) return `${frets} has ${extra.map(p=>noteName(p,c.root)).join(', ')}, which isn't in ${c.name}.`+sugg();
  const miss=c.rel.filter(r=>r!==7&&!have.has((c.root+r)%12)); if(miss.length) return `${frets} is missing ${miss.map(r=>noteName((c.root+r)%12,c.root)).join(', ')} of ${c.name}.`+sugg();
  if(c.bass!=null&&Math.min(...notes)%12!==c.bass) return `${c.name} needs ${noteName(c.bass,c.root)} lowest, but ${frets} has something else.`+sugg();
  if(c.bass==null&&Math.min(...notes)%12!==c.root) return `${frets} has ${noteName(Math.min(...notes)%12,c.root)} lowest, so it's a slash chord, not ${c.name}.`+sugg();
  return '';
}
tuChordErr.slashFix=function(name,frets){ // a chord named by its root over another bass (D for x-x-x-2-3-2, the top-string triad, A lowest): the same
  // notes are that chord over its bass, so fretmap names it D/A itself rather than send it back (log 2026-12-13, 12-17)
  const c=parseChord(name), fr=parseFrets(frets); if(!c||!fr||c.bass!=null) return null;
  const M=fr.map((f,i)=>f==null?null:MIDI[i]+f).filter(x=>x!=null); if(M.length<2) return null; const b=Math.min(...M)%12; if(b===c.root) return null;
  const fixed=`${c.name}/${noteName(b,c.root)}`; return tuChordErr(fixed,frets)?null:fixed;
};
function tuSongGp(){ const g=st.gp&&st.gp.tab?st.gp.keep:st.gp; return g&&g.song&&!g.off?g:null; } // the open song file, even while a tab plays in its place
// ---- every exercise the tutor creates carries its tempo, chosen from the source song (Evan, 2026-12-18): the song's tempo over the bars
// involved, from the open file (its tempo changes too) or a saved song's tempo when its file isn't open; null with no song
function tuSongTempoOf(sid,a,b){
  const g=tuSongGp(), open=(()=>{try{return tuSongOpen();}catch(e){return null;}})();
  if(g&&(!sid||sid===open)){ const s=g.song, B=s.bars||[], T=(s.tempos||[]).filter(x=>x.bpm>0); if(!B.length||!(s.tempo>0)) return null;
    const A=Math.max(1,Math.min(B.length,a||1)), Z=Math.max(A,Math.min(B.length,b||B.length)), at=t=>{let v=s.tempo; for(const x of T) if(x.t<=t) v=x.bpm; return v;}, vs=[];
    for(let i=A-1;i<Z;i++){ const h=B[i]; vs.push(at(h.start)); for(const x of T) if(x.t>h.start&&x.t<h.start+(h.len||0)) vs.push(x.bpm); }
    return {lo:Math.round(Math.min(...vs)),hi:Math.round(Math.max(...vs)),bars:a!=null||b!=null?(A===Z?`bar ${A}`:`bars ${A}–${Z}`):''}; }
  const sk=sid&&LOG.skills[sid]; if(!sk||!(sk.tempo>0)) return null;
  const L=[sk.tempo,...((sk.gp&&sk.gp.tempos)||[])].filter(x=>x>0).map(Math.round); return {lo:Math.min(...L),hi:Math.max(...L),bars:''};
}
const tuTempoSay=T=>T?`the song is at ${T.lo===T.hi?T.lo:`${T.lo}–${T.hi}`} bpm${T.bars?` in ${T.bars}`:''}`:'';
const TU_OVER=1.15; // how far above the song's own tempo a goal (or a loop's top speed) may go
function tuTempoErrs(it,n,sid){ // what's wrong with an item's tempo against the song it's for
  const out=[], lim=T=>Math.round(T.hi*TU_OVER);
  if(it.ex==='gploop'){ const T=tuSongTempoOf(sid,it.a,it.b); if(Number.isInteger(it.to)&&it.to>Math.round(TU_OVER*100)) out.push(`${n}: to ${it.to}% is far above the song's own speed${T?` (${tuTempoSay(T)})`:''}. Go up to ${Math.round(TU_OVER*100)}% at most, usually 100% or under.`); return out; }
  const T=tuSongTempoOf(sid); if(!T) return out;
  if(it.ex==='tab'){ if(!Number.isInteger(it.tempo)) return out;
    if(it.tempo>lim(T)) out.push(`${n}: tempo ${it.tempo} bpm is far above the song's own tempo (${tuTempoSay(T)}). Write the tab at the song's tempo or under it, at most ${lim(T)}.`);
    else if(Number.isInteger(it.to)&&Math.round(it.tempo*it.to/100)>lim(T)) out.push(`${n}: to ${it.to}% of ${it.tempo} bpm is ${Math.round(it.tempo*it.to/100)} bpm, far above the song's own tempo (${tuTempoSay(T)}); at most ${lim(T)}.`);
    return out; }
  if(Number.isInteger(it.goal)&&it.goal>lim(T)) out.push(`${n}: goal ${it.goal} bpm is far above the song's own tempo (${tuTempoSay(T)}). Aim at the song's tempo or under it, at most ${lim(T)}.`);
  if(Number.isInteger(it.bpm)&&it.bpm>T.hi) out.push(`${n}: bpm ${it.bpm} starts faster than the song itself (${tuTempoSay(T)}). Start under the song's tempo and work up to it.`);
  return out;
}
function tuCheck(P,opt={}){ // opt.link: a page link's drill (opened, not saved: no tempo needed); opt.sid: the song it's for (else tuPropSong)
  const errs=[], checks=[], pos=positions(cur.key), sg=tuSongGp(), file=!!sg;
  const sid=opt.link?null:opt.sid!==undefined?opt.sid:(()=>{try{return tuPropSong(P);}catch(e){return null;}})();
  const tw=(it,n)=>{ if(opt.link) return; if(typeof it.tempo_why!=='string'||!it.tempo_why.trim()) errs.push(`${n}: tempo_why is missing: say in a few words why this tempo, from the song's${(()=>{const T=tuSongTempoOf(sid); return T?` (${tuTempoSay(T)})`:'';})()}.`); errs.push(...tuTempoErrs(it,n,sid)); };
  if(!P||typeof P!=='object') return {errs:['No proposal.'],checks};
  if(typeof P.name!=='string'||!P.name.trim()) errs.push('name is missing.');
  const items=Array.isArray(P.items)?P.items:[]; if(items.length<1||items.length>6) errs.push('A session needs 1 to 6 items.');
  const posOk=v=>Number.isInteger(v)&&(v===-1||pos.some(p=>p.lo===v));
  items.forEach((it,i)=>{
    const n=`Item ${i+1}`, f=TU_FIELDS[it&&it.ex]; if(!f){errs.push(`${n}: ex must be one of box, tech, tones, prog, gploop, tab.`); return;}
    Object.keys(it).filter(k=>!TU_TALK.includes(k)&&k!=='ex'&&it[k]!=null).forEach(k=>{if(!f.includes(k)) errs.push(`${n} (${it.ex}): ${k} isn't one of its fields (${f.join(', ')}).`);});
    if(typeof it.why!=='string'||!it.why.trim()) errs.push(`${n}: why is missing.`);
    if(it.ex==='tab'){ const iv=(k,lo,hi)=>Number.isInteger(it[k])&&it[k]>=lo&&it[k]<=hi;
      if(typeof it.title!=='string'||!it.title.trim()) errs.push(`${n}: a tab needs a title.`);
      tabParse(tuSetOf(it).tab).errs.forEach(e=>errs.push(`${n}: ${e}`));
      if(!iv('from',30,100)) errs.push(`${n}: from must be 30 to 100.`);
      if(!iv('to',it.from||30,150)) errs.push(`${n}: to must be from ${it.from||30} to 150.`);
      if(!iv('step',1,20)) errs.push(`${n}: step must be 1 to 20.`);
      tw(it,n); return; }
    if(it.ex==='gploop'){
      if(!file){errs.push(`${n}: gploop needs a Guitar Pro file open on the highway, and none is.`); return;}
      const B=sg.song.bars.length, iv=(k,lo,hi)=>Number.isInteger(it[k])&&it[k]>=lo&&it[k]<=hi;
      if(!iv('a',1,B)||!iv('b',it.a||1,B)) errs.push(`${n}: a and b must be bar numbers from 1 to ${B}, a no later than b.`);
      if(!iv('from',30,100)) errs.push(`${n}: from must be 30 to 100.`);
      if(!iv('to',it.from||30,150)) errs.push(`${n}: to must be from ${it.from||30} to 150.`);
      if(!iv('step',1,20)) errs.push(`${n}: step must be 1 to 20.`);
      tw(it,n); return;
    }
    for(const k of f){ if(it[k]==null) continue; const L=tuAllowed(it.ex,k,it);
      if(L&&!L.some(([v])=>String(v)===String(it[k]))) errs.push(`${n} (${it.ex}): ${k} "${it[k]}" isn't one of: ${L.map(x=>x[0]).join(', ')}.`); }
    if(it.ex==='tech'&&it.tech==='any') errs.push(`${n}: a tech item needs a technique (altpick or slurs).`);
    if(it.ex==='prog'){ const s=fillSet('prog',tuSetOf(it)); // fields that do nothing with this plan would make the card and the session disagree
      if(it.rpat!=null&&!strums(s)) errs.push(`${n}: rpat only applies with plan strum, both or mix (this plan is ${s.plan}).`);
      else if(strums(s)&&it.rpat==null) errs.push(`${n}: plan ${s.plan} strums, so it needs rpat, one of: ${tuStrum().map(x=>x[0]).join(', ')}.${file?' song_info with what "feel" gives the closest to the song.':''}`);
      if(it.pick!=null&&!picks(s)) errs.push(`${n}: pick only applies with plan arp or both (this plan is ${s.plan}).`);
      if(it.pattern!=null&&!isLinePlan(s.plan)) errs.push(`${n}: pattern only applies with plan line or tones (this plan is ${s.plan}).`); }
    if(it.pos!=null&&!posOk(it.pos)) errs.push(`${n}: pos ${it.pos} isn't a position in ${keyName()} ${modeName()}; use ${pos.map(p=>p.lo).join(', ')} or -1.`);
    if(it.goal!=null&&!(Number.isInteger(it.goal)&&it.goal>=30&&it.goal<=260)) errs.push(`${n}: goal must be a tempo from 30 to 260 bpm.`);
    if(!opt.link){ const T=tuSongTempoOf(sid), from=T?`, chosen from the source song's tempo (${tuTempoSay(T)})`:', chosen from the source song\'s tempo';
      if(it.bpm==null) errs.push(`${n} (${it.ex}): bpm is missing. Every new exercise needs bpm, the tempo it starts at (30 to 260)${from}.`);
      else if(!(Number.isInteger(it.bpm)&&it.bpm>=30&&it.bpm<=260)) errs.push(`${n}: bpm must be a whole number from 30 to 260, the tempo it starts at${from}.`);
      if(it.goal==null) errs.push(`${n} (${it.ex}): goal is missing. Every new exercise needs goal, the tempo a clean run must reach (30 to 260)${from}.`);
      if(Number.isInteger(it.bpm)&&Number.isInteger(it.goal)&&it.bpm>it.goal) errs.push(`${n}: bpm ${it.bpm} is above its goal ${it.goal}; start at the goal or under it.`);
      tw(it,n); }
    else if(it.bpm!=null&&!(Number.isInteger(it.bpm)&&it.bpm>=30&&it.bpm<=260)) errs.push(`${n}: bpm must be a whole number from 30 to 260.`);
    if(it.prog==='new'&&!P.newProgression) errs.push(`${n}: prog is "new", but there's no newProgression.`);
    if(it.chords!=null){ const NB=P.newProgression&&Array.isArray(P.newProgression.bars)?P.newProgression.bars.length:0;
      if(it.prog!=='new') errs.push(`${n}: chords picks bars of newProgression, so it needs prog "new".`);
      else if(!Array.isArray(it.chords)||it.chords.length<2||it.chords.length>16||!it.chords.every(x=>Number.isInteger(x)&&x>=1&&x<=NB)) errs.push(`${n}: chords must list 2 to 16 bar numbers of newProgression, each from 1 to ${NB}.`);
      else if(new Set(it.chords).size<2) errs.push(`${n}: chords needs at least two different chords.`); }
  });
  { // chord work and lead work kept apart: the items may switch between them once, joined by lead-over-the-chords items
    const ks=items.map(it=>{try{return tuKind(it);}catch(e){return '';}}), cl=ks.filter(k=>k==='chords'||k==='lead'); let sw=0; for(let i=1;i<cl.length;i++) if(cl[i]!==cl[i-1]) sw++;
    if(sw>1) errs.push(`The items go back and forth between chord work and lead work (${ks.map((k,i)=>`${i+1}: ${TU_KIND[k]||items[i]&&items[i].ex}`).join(', ')}). Keep them apart: all the chord items together and all the lead items together, joined if you like by Lead over the chords items (tones, or prog with plan line, tones or mix).`); }
  const np=P.newProgression;
  if(np){ const bars=Array.isArray(np.bars)?np.bars:[];
    if(!bars.length||bars.length>16) errs.push('newProgression needs 1 to 16 bars.');
    for(let i=2;i<bars.length;i++) if(bars[i]&&bars[i-1]&&bars[i-2]&&bars[i].name===bars[i-1].name&&bars[i].name===bars[i-2].name){errs.push(`newProgression bars ${i-1}–${i+1} are all ${bars[i].name}: give each chord once, in song order (a chord may repeat twice in a row at most), and use an item's chords to play it in the song's real order.`); break;}
    bars.forEach((b,i)=>{let e=tuChordErr(b&&b.name,b&&b.frets); const fx=e&&tuChordErr.slashFix(b.name,b.frets); if(fx){checks.push(`${esc(b.frets)} has ${esc(fx.split('/').pop())} lowest, so fretmap names bar ${i+1} ${esc(fx)}, not ${esc(b.name)}.`); b.name=fx; e='';} if(e) errs.push(`newProgression bar ${i+1}: ${e}`);});
    if(!items.some(it=>it.prog==='new')) errs.push('newProgression is given, but no item plays over it (prog "new").');
    if(!errs.some(e=>/^newProgression/.test(e))&&bars.length) checks.push(`${esc(np.name||'The new progression')}: ${bars.map(b=>`${esc(parseChord(b.name).name)} (${esc(b.frets)})`).join(', ')}. Each bar’s frets spell its chord.`);
  }
  // the reply must not describe a session other than the one built: a strum or tempo it names has to be in the items
  { const R=[P.reply,P.how_to_use,...items.flatMap(it=>it?[it.focus,it.move_on]:[])].filter(x=>typeof x==='string').join(' ').toLowerCase(), built=items.filter(it=>it&&it.ex==='prog').map(it=>fillSet('prog',tuSetOf(it))).filter(strums);
    const used=new Set(built.map(s=>s.sbg==='boom'?'boom':s.rpat)), nm=id=>id==='boom'?'boom-chuck':RPAT[id]?RPAT[id].name.toLowerCase():id;
    const said=[['boom',/boom[- ]?chuck/],['eighths',/straight (8ths|eighths)/],...Object.values(RPAT).filter(x=>x.name.length>14).map(x=>[x.id,new RegExp(x.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))])];
    for(const [id,re] of said) if(re.test(R)&&!used.has(id)){errs.push(`The reply says ${nm(id)}, but ${used.size?`the session strums ${[...used].map(nm).join(' and ')}`:'no item strums'}. Don't describe the session's settings in the reply: the player's card shows them, built by fretmap.`); break;}
    const tempos=new Set([...items.flatMap(it=>it&&it.ex==='tab'&&it.tempo?[it.tempo,...[it.from,it.to].map(p=>Math.round(it.tempo*p/100))]:[]),...items.flatMap(it=>it?[it.goal,it.bpm]:[]).filter(Boolean),...(()=>{const T=sid&&tuSongTempoOf(sid); return T?[T.lo,T.hi]:[];})(),...(sg?(sg.song.tempos||[]).map(x=>Math.round(x.bpm)):[]),saved.bpm,...(gpOn()?[st.gp.song.tempo]:[]),...(sg?[sg.song.tempo]:[])]);
    const bad=[...R.matchAll(/(\d{2,3})\s*bpm/g)].map(m=>+m[1]).filter(v=>!tempos.has(v));
    if(bad.length) errs.push(`The reply says ${bad[0]} bpm, but no item's bpm or goal is ${bad[0]}, nor the song's tempo. Leave tempos and goals to the card.`);
    const pct=new Set([...items.flatMap(it=>it&&(it.ex==='gploop'||it.ex==='tab')?[it.from,it.to,it.step]:[]),...(gpOn()?[Math.round(saved.gpSpeed*100)]:[])]);
    const badP=[...R.matchAll(/(\d{1,3})\s*%/g)].map(m=>+m[1]).filter(v=>!pct.has(v)&&v!==100);
    if(badP.length) errs.push(`The reply says ${badP[0]}%, but the song loop doesn't use that speed. Leave speeds to the card.`); }
  // the tutor's notes in its words
  const texts=[P.reply||'',P.how_to_use||'',...items.flatMap(it=>it?[it.why,it.focus,it.move_on]:[]).filter(x=>typeof x==='string')].join(' ');
  for(const m of texts.matchAll(/\{\s*(\d+)\s*,\s*(\d+)\s*\}/g)) if(!tuNoteOk([+m[1],+m[2]])) errs.push(`{${m[1]},${m[2]}} isn't a string and fret on a 6-string neck.`);
  tuClaims(P.claims,errs,checks,pos);
  if(!errs.length) checks.push('Every choice is one the builder offers, in positions of the key at the top.');
  return {errs,checks};
}

// claims of theory facts, each recomputed from the neck in the key at the top (propose_session's claims, and check_theory)
function tuClaims(claims,errs,checks,pos){
  const nn=n=>{const iv=tuIv(n[0],n[1]); return `${noteName(tuMidi(n[0],n[1])%12)} (${lab(iv)[0]})`;};
  (Array.isArray(claims)?claims:[]).forEach((c,i)=>{
    const n=`Claim ${i+1}`, notes=Array.isArray(c&&c.notes)?c.notes:[];
    if(c.kind==='inScale'||c.kind==='inPosition'){
      if(!notes.length||!notes.every(tuNoteOk)){errs.push(`${n}: notes must be [string, fret] pairs.`); return;}
      const out=notes.filter(x=>!cur.set.has(tuIv(x[0],x[1])));
      if(out.length){errs.push(`${n}: ${out.map(x=>`{${x[0]},${x[1]}}`).join(', ')} ${out.length>1?'are':'is'} not in ${keyName()} ${modeName()}.`); return;}
      if(c.kind==='inScale'){checks.push(`${[...new Set(notes.map(x=>noteName(tuMidi(x[0],x[1])%12)))].join(', ')}: all in ${keyName()} ${modeName()}.`); return;}
      const p=pos.find(p=>p.lo===c.pos); if(!p){errs.push(`${n}: pos ${c.pos} isn't a position in this key.`); return;}
      const off=notes.filter(x=>x[1]>0&&(x[1]<p.lo||x[1]>p.hi)); if(off.length){errs.push(`${n}: ${off.map(x=>`{${x[0]},${x[1]}}`).join(', ')} ${off.length>1?'are':'is'} outside frets ${p.lo}–${p.hi}.`); return;}
      checks.push(`${notes.length} note${notes.length>1?'s':''} sit in ${posLabel(p)}, all in the key.`); return;}
    if(c.kind==='interval'){
      if(!tuNoteOk(c.from)||!tuNoteOk(c.to)||!Number.isInteger(c.semitones)){errs.push(`${n}: interval needs from, semitones and to.`); return;}
      const a=tuMidi(c.from[0],c.from[1]), b=tuMidi(c.to[0],c.to[1]);
      if(a+c.semitones!==b){errs.push(`${n}: {${c.from}} up ${c.semitones} semitones is ${noteName((a+c.semitones)%12)}, not the note at {${c.to}}, which is ${b-a} semitones up.`); return;}
      checks.push(`${nn(c.from)} up ${c.semitones} semitone${c.semitones===1?'':'s'} is ${nn(c.to)}.`); return;}
    if(c.kind==='chord'){const e=tuChordErr(c.name,c.frets), fx=e&&tuChordErr.slashFix(c.name,c.frets); if(fx){checks.push(`${esc(c.frets)} spells ${esc(fx)}: ${esc(fx.split('/').pop())} is lowest, so not ${esc(parseChord(c.name).name)}.`); c.name=fx; return;} if(e) errs.push(`${n}: ${e}`); else checks.push(`${esc(c.frets)} spells ${esc(parseChord(c.name).name)}.`); return;}
    errs.push(`${n}: kind must be inScale, inPosition, interval or chord.`);
  });
}
