// ---- the song's own grips (Evan, 2026-12-17: the tutor works out the shape the guitarist holds from the tab, so its exercises
// change between the song's real voicings, not stock open shapes). For each chord fretmap names in a bar, every note the chord
// track plays while that chord lasts (strums, the bass note of a boom-chuck, arpeggios, partial strums) is gathered per string;
// a string that plays more than one fret keeps the chord tone held longest with the others (the rest are passing notes). The
// grip is kept only if one hand can hold it (within four frets, four fingers, fretmap's fingering()), its notes are all in
// the tab, and the chord's name spells it (tuChordErr; a power chord may be two strings). Otherwise the fullest single strum
// stands in when it passes the same checks, and failing that a stock shape (Explore's open or CAGED shape), said as such.
const TU_GRIP_LEG='fingers: string 6 to string 1, x muted, o open, 1 index to 4 pinky';
function tuPowerName(fr,m){ // a root and its 5th (octaves allowed), the root lowest → A5; frets on fretmap's neck (m: what each string sounds, as tuChordName)
  const M=fr.map((f,i)=>f==null?null:m&&m[i]!=null?m[i]:MIDI[i]+f).filter(x=>x!=null).sort((a,b)=>a-b); if(M.length<2) return null;
  const pcs=[...new Set(M.map(m=>m%12))], r=M[0]%12;
  return pcs.length===2&&pcs.includes((r+7)%12)?cbSp(r)+'5':null;
}
function tuGripNameErr(name,fr,tun=MIDI){ // '' when the name spells exactly these frets (tun: each string's open pitch, low string first)
  const c=parseChord(name); if(!c) return `fretmap can't read "${name}"`;
  const M=fr.map((f,i)=>f==null?null:tun[i]+f).filter(x=>x!=null);
  if(c.rel.length===2&&c.rel[1]===7){
    if(M.length<2) return 'fewer than two strings';
    if(M.some(m=>m%12!==c.root&&m%12!==(c.root+7)%12)) return `a note outside ${c.name}`;
    if(!M.some(m=>m%12===(c.root+7)%12)) return `no 5th, so it isn’t ${c.name}`;
    if(Math.min(...M)%12!==c.root) return `${c.name} needs its root lowest`; return ''; }
  if(M.length<3) return 'fewer than three strings'; // as tuChordErr, on the pitches that sound: only the perfect 5th may be missing
  const want=new Set(c.rel.map(r=>(c.root+r)%12)), have=new Set(M.map(m=>m%12)), low=Math.min(...M)%12;
  const extra=[...have].filter(p=>!want.has(p)); if(extra.length) return `it has ${extra.map(p=>noteName(p,c.root)).join(', ')}, which isn’t in ${c.name}`;
  const miss=c.rel.filter(r=>r!==7&&!have.has((c.root+r)%12)); if(miss.length) return `it is missing ${miss.map(r=>noteName((c.root+r)%12,c.root)).join(', ')} of ${c.name}`;
  if(low!==(c.bass!=null?c.bass:c.root)) return `${noteName(low,c.root)} is lowest, so it isn’t ${c.name}`;
  return '';
}
function tuGripPlayErr(fr){ // '' when one hand holds it: within four frets, at most four fingers
  const fz=fr.filter(f=>f!=null&&f>0), FG=fingering(fr), used=FG?new Set(FG.fing.filter(n=>n>0)).size:0;
  if(fr.filter(f=>f!=null).length<2) return 'fewer than two strings';
  if(fz.length&&Math.max(...fz)-Math.min(...fz)>3) return `it spans frets ${Math.min(...fz)}–${Math.max(...fz)}`;
  if(!FG||used>4) return 'it needs more than four fingers';
  return '';
}
function tuGripInTab(tr,span,as){ // every note of the grip (frets as played) is played in the span on this track
  const have=new Set(span.filter(b=>!b.voice&&!b.rest).flatMap(b=>b.notes.filter(n=>!n.dead).map(n=>`${n.s},${n.f}`)));
  return as.every((f,i)=>f==null||have.has(`${6-i},${f}`));
}
const TU_GRIP_SH=new Map(); // a chord's standard shapes, worked out once per chord, key and tuning
function tuGripShapes(name){ const k=`${name}|${cur.key}|${MIDI.join()}`; if(TU_GRIP_SH.has(k)) return TU_GRIP_SH.get(k);
  let L=[]; try{ const ch=chordIn(name,cur.key,letterOf(cbSp(cur.key))); L=lkFingList(ch); }catch(e){ L=[]; }
  if(TU_GRIP_SH.size>400) TU_GRIP_SH.clear(); TU_GRIP_SH.set(k,L); return L; }
function tuGripStd(name,fr){ // the standard shape it is, or is part of: {name:'Open'|'E shape', at, frets, exact} or null
  const L=tuGripShapes(name);
  const on=fr.map((f,i)=>f==null?-1:i).filter(i=>i>=0);
  for(const x of L){ if(on.every(i=>x.frets[i]===fr[i])) return {name:x.name,at:x.at,frets:x.frets,exact:x.frets.every((f,i)=>f===fr[i])}; }
  return null;
}
function tuGripStock(name){ const L=tuGripShapes(name); return L.length?L[0]:null; }
function tuFingTxt(fr){ const FG=fingering(fr); if(!FG) return '';
  const t=fr.map((f,i)=>f==null?'x':f===0?'o':String(FG.fing[i]||'?')).join('');
  return FG.barre?`${t}, barre: index across strings ${6-FG.barre.a}–${6-FG.barre.b} at fret ${FG.barre.f}`:t; }
function tuGripOf(tr,span,name,firstAs,named){ // → {fr, as, name, kind, say, from:'tab'|'strum'|'stock', passing:[], why}; named: the name is
  // worked out from the notes (not the file's), so the whole grip may name it with another bass (a boom-chuck's G under a chuck read as G/D)
  const tun=[5,4,3,2,1,0].map(j=>tr.tuning[j]), same=tun.every((m,i)=>m===MIDI[i]); // the hand works on the track's strings (frets from the capo,
  // named as shapes, as the chord lane names them); standard and stock shapes are read on fretmap's neck, which has the track's tuning once the file is open (same)
  const c=parseChord(name), tone=p=>!c||c.rel.some(r=>(c.root+r)%12===p)||c.bass===p, S=[0,1,2,3,4,5].map(()=>new Map());
  for(const b of span){ if(b.voice||b.rest) continue; const ns=b.notes.filter(n=>!n.dead&&n.s>=1&&n.s<=6); if(!ns.length) continue;
    const held=new Set(ns.map(n=>n.s)).size>=2;
    for(const n of ns){ const i=6-n.s, f=n.f+(((tr.tuning[n.s-1]-MIDI[i])%12)+12)%12, k=S[i].get(f)||{f,as:n.f,n:0,held:0,t:b.t,p:(MIDI[i]+f)%12};
      if(!n.tie) k.n++; if(held) k.held++; S[i].set(f,k); } }
  const fr=[null,null,null,null,null,null], as=fr.slice(), passing=[];
  S.forEach((m,i)=>{ const L=[...m.values()]; if(!L.length) return;
    const pick=L.filter(k=>tone(k.p)).sort((a,b)=>b.held-a.held||b.n-a.n||a.t-b.t)[0];
    if(pick){fr[i]=pick.f; as[i]=pick.as;}
    L.filter(k=>k!==pick).forEach(k=>passing.push({s:6-i,f:k.as})); });
  if(named&&c&&same){ const nm=tuChordName(fr)||tuPowerName(fr), d=nm&&parseChord(nm), pcs=x=>[...new Set(x.rel.map(r=>(x.root+r)%12).concat(x.bass!=null?[x.bass]:[]))].sort((a,b)=>a-b).join();
    if(d&&d.name!==c.name&&pcs(d)===pcs(c)&&!tuGripPlayErr(fr)&&!tuGripNameErr(nm,fr)) name=nm; } // the same notes, another bass
  const bad=g=>tuGripPlayErr(g.as)||tuGripNameErr(name,g.as,tun)||(tuGripInTab(tr,span,g.as)?'':'a note isn’t in the tab');
  let g={fr,as,from:'tab'}, why=bad(g);
  if(why&&firstAs){ const f2={fr:firstAs.fr,as:firstAs.as,from:'strum'}, w2=bad(f2); if(!w2){ g=f2; why=`the notes of the whole chord don’t fit one hand (${why}), so this is its fullest strum`; } }
  if(why&&g.from==='tab'){ const S0=same&&tuGripStock(name); if(!S0) return null;
    return {fr:S0.frets.slice(),as:S0.frets.slice(),name,from:'stock',kind:'stock',passing:[],why,say:`stock ${S0.name==='Open'?'open shape':`${S0.name}${S0.at?' at '+S0.at:''}`}, not the tab’s (the tab’s notes for it: ${why})`}; }
  const P=fr=>new Set(fr.map((f,i)=>f==null?null:(MIDI[i]+f)%12).filter(x=>x!=null));
  const n=g.fr.filter(f=>f!=null).length, have=P(g.fr), pow=c&&c.rel.length===2&&c.rel[1]===7;
  const full=!pow&&n>=4&&c&&c.rel.every(r=>r===7||have.has((c.root+r)%12));
  const std=same?tuGripStd(name,g.fr):null, where=x=>x.name==='Open'?'the open shape':`the ${x.name}${x.at?' at '+x.at:''}`;
  const kind=pow?'power':full?'full':'partial';
  const left=std&&!std.exact?std.frets.map((f,i)=>f!=null&&g.fr[i]==null?6-i:0).filter(Boolean):[];
  const own=same?', its own voicing (no standard open or CAGED shape)':''; // shapes are only compared on the track's own tuning
  let say=pow?`power chord, ${n} strings`:full?(std?`full, ${where(std)}${left.length?` without string${left.length>1?'s':''} ${left.join(' and ')}`:''}`:`full${own}`)
    :(std?`partial: ${n} strings of ${where(std)} (${tuFretTxt(std.frets)})`:`partial: ${n} strings${own.replace(' (no standard open or CAGED shape)','')}`);
  if(g.from==='strum') say+=`; ${why}`;
  const pas=g.from==='tab'?passing:[];
  if(pas.length) say+=`; also passing notes ${pas.map(p=>`{${p.s},${p.f}}`).join(' ')}`;
  return {fr:g.fr.slice(),as:g.as.slice(),name,from:g.from,kind,std,passing:pas,say,...(g.from==='strum'?{why}:{})};
}
function tuGripPut(tr,c,span){ // c: one chord of tuBarChordList, given its grip (c.as and c.fr become the grip's)
  const G=tuGripOf(tr,span,c.name,{fr:c.fr,as:c.as},!c.file); if(!G) return c;
  c.name=G.name; c.as=G.as; c.fr=G.fr; c.grip=G; return c;
}
const tuGripKey=c=>`${c.name}@${tuFretTxt(c.fr)}`;
function tuGripSame(seq){ // one grip per chord: a partial grip whose frets agree with a fuller one of the same chord is that grip
  const by=new Map(); for(const c of seq){ const k=tuGripKey(c); if(!by.has(k)) by.set(k,c); }
  const L=[...by.values()], canon=new Map();
  for(const c of L){ const on=c.fr.map((f,i)=>f==null?-1:i).filter(i=>i>=0);
    const big=L.filter(d=>d!==c&&d.name===c.name&&d.fr.filter(f=>f!=null).length>on.length&&on.every(i=>d.fr[i]===c.fr[i])&&!(d.grip&&d.grip.from==='stock'))
      .sort((a,b)=>b.fr.filter(f=>f!=null).length-a.fr.filter(f=>f!=null).length)[0];
    canon.set(tuGripKey(c),big||c); }
  return c=>canon.get(tuGripKey(c))||c;
}
function tuGripLine(c){ return `${c.name} ${tuFretTxt(c.as)}${c.grip?` (${c.grip.say})`:''}`; }
function tuSongGrips(){ // every distinct grip of the open song, with its bars: [{c, bars}], cached on the song
  const g=st.gp; if(!g||!g.song) return [];
  const k=`${g.ti}|${MIDI.join()}|${cur.key}`; if(g.gripsK===k) return g.grips;
  let L=[]; try{ const {seq}=tuSongSeq(1,g.song.bars.length), same=tuGripSame(seq), m=new Map();
    for(const x of seq){ const c=same(x), key=tuGripKey(c); if(!m.has(key)) m.set(key,{c,bars:[]}); const B=m.get(key).bars; if(B[B.length-1]!==x.bar) B.push(x.bar); }
    L=[...m.values()]; }catch(e){ L=[]; }
  g.grips=L; g.gripsK=k; return L;
}
function tuGripsInfo(a,b){ // song_info what "grips"
  const {seq}=tuSongSeq(a,b), same=tuGripSame(seq), m=new Map();
  for(const x of seq){ const c=same(x), k=tuGripKey(c); if(!m.has(k)) m.set(k,{c,bars:[]}); const B=m.get(k).bars; if(B[B.length-1]!==x.bar) B.push(x.bar); }
  return [...m.values()].map(({c,bars})=>({chord:c.name,frets:tuFretTxt(c.as),fingers:tuFingTxt(c.as),grip:c.grip?c.grip.say:'as the strum plays it',
    from:c.grip&&c.grip.from==='stock'?'a stock shape: fretmap could not take this grip from the tab':'the tab',bars:tuBarSpan(bars),
    explore:`View: {"tab":"explore","grip":"${tuFretTxt(c.fr)}"}`}));
}
function tuGripsHTML(){ // About this file's list of grips, as chord tiles, so the player can check them against the tab
  const L=gpOn()&&!st.gp.tab?tuSongGrips():[]; if(!L.length) return '';
  const tiles=L.slice(0,24).map(({c,bars})=>{ let ch=null; try{ch=chordIn(c.name,cur.key,letterOf(cbSp(cur.key)));}catch(e){}
    const st0=c.grip&&c.grip.from==='stock';
    return `<div class="cchip ctile gp-grip${st0?' stock':''}">${ch?ctileHTML(ch,c.name,c.fr,ch.roman,''):`<b>${esc(c.name)}</b>`}<small class="hint">bar${bars.length>1?'s':''} ${esc(tuBarSpan(bars).slice(0,40))}</small><small class="${st0?'ct-out':'hint'}">${esc(c.grip?c.grip.say:'')}</small></div>`; }).join('');
  return fold('gpgrips',`Chord grips from the tab (${L.length})`,`<p class="hint">The shape the chord track holds for each chord, worked out from every note it plays while the chord lasts. The tutor builds chord exercises from these. Red: fretmap couldn’t take a playable grip from the tab, so the tutor gets a stock shape.</p><div class="cchips ctiles">${tiles}</div>${L.length>24?`<p class="hint">and ${L.length-24} more</p>`:''}`);
}
