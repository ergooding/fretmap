// ---- arpeggios: the notes of one chord played one at a time, grouped under a band in the chord's color. The rule errs on the
// side of not grouping, so a run or a melody is never boxed: at least 3 single notes in a row under one chord name, every
// one a tone of that chord, together 3 different tones of it, across at least 3 strings, with at most one half or whole
// step between neighbours (arpeggios skip, runs step). A rest, a note outside the chord, a second step, two notes at once
// or the chord changing ends it.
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
