function gpChordFr(tr,notes){ // a beat's sounding pitches as frets on the neck's strings, same string order
  const fr=[null,null,null,null,null,null];
  for(const n of notes){ if(n.dead||n.s<1||n.s>6) continue; const i=6-n.s, m=tr.tuning[n.s-1]+tr.capo+n.f; fr[i]=((m-MIDI[i])%12+12)%12; }
  return fr;
}
function gpBarChordList(tr,bs){ // one bar's chords in order: {name, t, src: 'file' | 'notes', arp}
  const out=[], push=(name,t,src,arp,pl)=>{const L=out[out.length-1]; if(!L||L.name!==name) out.push({name,t,src,...(arp?{arp:true}:{}),pl});};
  const played=ns=>{const f=[null,null,null,null,null,null]; for(const n of ns) if(!n.dead&&n.s>=1&&n.s<=6&&f[6-n.s]==null) f[6-n.s]=n.f; return f;}; // frets as played on this track, low string first
  for(const b of bs){
    if(b.chordName){push(b.chordName,b.t,'file',false,played(b.notes)); continue;}
    const fr=gpChordFr(tr,b.notes), nm=tuChordName(fr); if(nm){push(nm,b.t,'notes',false,played(b.notes)); continue;}
    const ns=b.notes.filter(n=>!n.dead).map(n=>tr.tuning[n.s-1]+tr.capo+n.f).sort((x,y)=>x-y), pcs=[...new Set(ns.map(m=>m%12))];
    if(pcs.length===2&&pcs.includes((ns[0]+7)%12)) push(noteName(ns[0]%12)+'5',b.t,'notes',false,played(b.notes));
  }
  if(!out.length&&bs.length){ const fr=[null,null,null,null,null,null]; // an arpeggio: every note the bar holds, the first on each string
    for(const b of bs) gpChordFr(tr,b.notes).forEach((f,i)=>{if(f!=null&&fr[i]==null) fr[i]=f;});
    const nm=tuChordName(fr); if(nm) push(nm,bs[0].t,'notes',true,played(bs.flatMap(b=>b.notes))); }
  return out;
}
function gpChords(){
  const g=st.gp, s=g.song, ct=g.tab?null:gpChordTrack(s); g.chords=[]; g.chordSrc=null;
  if(g.tab){ const C=s.tabChords||[]; if(!C.length) return; // a tab names its chords itself (the tutor gives them), or has none
    g.bars.forEach(bar=>{const h=s.bars[bar.bi]; for(const c of C.filter(c=>c.bar===bar.bi)){const L=g.chords[g.chords.length-1]; if(L&&L.name===c.name) continue; g.chords.push({q:bar.q0+(c.t-h.start)/GP_TPQ,name:c.name,src:'file'});}});
    g.arps=gpArpFind(g.ev,g.chords,g.total,gpMidi); g.chordSrc={track:'the tab',ti:0,from:'tab'}; return; }
  if(!ct) return;
  const tr=ct.t, own=g.song.tracks[g.ti], by=t=>{const o={}; t.beats.forEach(b=>{ if(!b.voice&&!b.rest&&b.notes.length) (o[b.bar]=o[b.bar]||[]).push(b); }); return o;}, byBar=by(tr), byOwn=own!==tr?by(own):null;
  const files=new Set(); let fell=false;
  g.bars.forEach(bar=>{const h=s.bars[bar.bi], bs=(byBar[bar.bi]||[]).sort((a,b)=>a.t-b.t);
    let L=gpBarChordList(tr,bs), tri=ct.i;
    if(!L.length&&byOwn&&!bs.length){L=gpBarChordList(own,(byOwn[bar.bi]||[]).sort((a,b)=>a.t-b.t)); tri=g.ti; if(L.length) fell=true;} // the chord guitar is silent: the track on the highway
    if(!L.length){const P=g.chords[g.chords.length-1]; if(P&&!P.none) g.chords.push({q:bar.q0,none:true}); return;} // no chord here: the last name stops
    for(const c of L){ const L=g.chords[g.chords.length-1]; files.add(c.src);
      if(L&&L.name===c.name&&!c.arp&&!L.arp) continue; // the same chord carrying on: named once, where it starts
      g.chords.push({q:bar.q0+(c.t-h.start)/GP_TPQ,name:c.name,src:c.src,...(c.arp?{arp:true}:{}),fr:c.pl,tri}); }});
  g.arps=gpArpFind(g.ev,g.chords,g.total,gpMidi);
  g.chordSrc={track:(tr.name||`Track ${ct.i+1}`)+(fell?` (and ${own.name||'the track on the highway'} where it’s silent)`:''),ti:ct.i,from:files.has('file')&&files.has('notes')?'both':files.has('file')?'file':'notes'};
}
// ---- arpeggios: the notes of one chord played one at a time, grouped under a band in the chord's color. The rule errs on the
// side of not grouping, so a run or a melody is never boxed: at least 3 single notes in a row under one chord name, every
// one a tone of that chord, together 3 different tones of it, across at least 3 strings, with at most one half or whole
// step between neighbours (arpeggios skip, runs step). A rest, a note outside the chord, a second step, two notes at once
// or the chord changing ends it.
