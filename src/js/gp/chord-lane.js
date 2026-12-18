// ---- the chord lane: the file's own chord names where it has them; otherwise each chord the chord guitar plays (the
// track with the file's chord names, else the one with the most beats of three or more strings), named from its notes
// as Explore names them and spelled in the key at the top, so the names agree with the neck. Pitches are what sounds
// (tuning and capo included), put on the neck's current strings, so any tuning names right. Two notes a 5th apart with the
// root lowest are a power chord (A5). A bar of single notes that together spell a chord is an arpeggio of it.
function gpChordFr(tr,notes){ // a beat's sounding pitches as frets on the neck's strings, same string order
  const fr=[null,null,null,null,null,null];
  for(const n of notes){ if(n.dead||n.s<1||n.s>6) continue; const i=6-n.s, m=tr.tuning[n.s-1]+tr.capo+n.f; fr[i]=((m-MIDI[i])%12+12)%12; }
  return fr;
}
function gpBarChordList(tr,bs){ // one bar's chords in order: {name, t, src: 'file' | 'notes', arp}
  const out=[], push=(name,t,src,arp,pl)=>{const L=out[out.length-1]; if(!L||L.name!==name) out.push({name,t,src,...(arp?{arp:true}:{}),pl});};
  const sounds=ns=>{const m=[null,null,null,null,null,null]; for(const n of ns) if(!n.dead&&n.s>=1&&n.s<=6) m[6-n.s]=tr.tuning[n.s-1]+tr.capo+n.f; return m;}; // what each string sounds, so the lowest is the bass
  const played=ns=>{const f=[null,null,null,null,null,null]; for(const n of ns) if(!n.dead&&n.s>=1&&n.s<=6&&f[6-n.s]==null) f[6-n.s]=n.f; return f;}; // frets as played on this track, low string first
  for(const b of bs){
    if(b.chordName){push(b.chordName,b.t,'file',false,played(b.notes)); continue;}
    const fr=gpChordFr(tr,b.notes), m=sounds(b.notes), nm=tuChordName(fr,m)||tuPowerName(fr,m); if(nm) push(nm,b.t,'notes',false,played(b.notes)); // named as the tutor's song_info and its check name them
  }
  if(!out.length&&bs.length){ const fr=[null,null,null,null,null,null], m=fr.slice(); // an arpeggio: every note the bar holds, the first on each string
    for(const b of bs){const s=sounds(b.notes); gpChordFr(tr,b.notes).forEach((f,i)=>{if(f!=null&&fr[i]==null){fr[i]=f; m[i]=s[i];}});}
    const nm=tuChordName(fr,m); if(nm) push(nm,bs[0].t,'notes',true,played(bs.flatMap(b=>b.notes))); }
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
