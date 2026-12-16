function gpArpFind(ev,chords,end,midiOf){ // ev: {q0, q1, notes}; chords: {q, name} or {q, none}, in order
  const out=[];
  chords.forEach((c,i)=>{ if(c.none) return; const P=parseChord(c.name); if(!P) return;
    const tones=new Set([...P.rel.map(r=>(P.root+r)%12),...(P.bass!=null?[P.bass]:[])]), q1=i+1<chords.length?chords[i+1].q:end;
    let run=[], steps=0;
    const close=()=>{ const ns=run.map(e=>e.n);
      if(run.length>=3&&new Set(ns.map(n=>n.s)).size>=3&&new Set(ns.map(n=>midiOf(n)%12)).size>=3)
        out.push({name:c.name,root:P.root,a:run[0].e.q0,b:run[run.length-1].e.q0,s0:Math.min(...ns.map(n=>n.s)),s1:Math.max(...ns.map(n=>n.s)),n:run.length,notes:ns.map(n=>({s:n.s,f:n.f}))});
      run=[]; steps=0; };
    for(const e of ev){ if(e.q0<c.q-1e-6) continue; if(e.q0>=q1-1e-6) break;
      const ns=e.notes.filter(n=>!n.tie); if(!ns.length) continue; // a tied note rings on: it neither adds nor breaks
      if(ns.length>1||ns[0].dead||!tones.has(midiOf(ns[0])%12)){close(); continue;}
      const L=run[run.length-1];
      if(L){ if(L.e.q1<e.q0-.26) close(); // a rest
        else if(Math.abs(midiOf(ns[0])-midiOf(L.n))<=2&&++steps>1){const keep=run.pop(); close(); run=[keep]; steps=1;} }
      run.push({e,n:ns[0]}); }
    close(); });
  return out;
}
// ---- a simplified accompaniment (Evan, 2026-12-13): the chords named above the highway, as a part of their own to play
// along with the recording. Roots (the bass note: the root, or the note after a slash), power chords (root and 5th, the
// octave where it fits; a chord with a ♭5 or ♯5 keeps it) or strummed chords (a full shape with the bass note lowest, every
// tone in it; a 7th, 6th or 9th chord may leave out its perfect 5th). One strike on every beat (a dotted quarter in 6/8),
// and on each chord change. The song's bars, repeats and tempo changes are the file's own, so it follows the recording.
