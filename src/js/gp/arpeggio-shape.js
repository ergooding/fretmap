// ---- an arpeggio band's shape (Evan, 2026-12-14: click a band to get a chord diagram for the arpeggio). The band's own notes,
// frets as played on the open track (counted from its capo; a tuned-down track's shapes, as everywhere), in the upright chord
// diagram: fingers on the dots, each note's degree in the band's chord under its string, the fret number when off the nut.
// A second note on one string is a dot of its own.
function gpArpShape(A){
  const tr=gpTr(), P=parseChord(A.name), fr=[null,null,null,null,null,null], more=[];
  for(const n of A.notes||[]){ const i=6-n.s; if(i<0||i>5) continue; if(fr[i]==null) fr[i]=n.f; else if(fr[i]!==n.f&&!more.some(m=>m.i===i&&m.f===n.f)) more.push({i,f:n.f}); }
  const deg=(s,f)=>{const iv=((tr.tuning[s-1]+tr.capo+f-P.root)%12+12)%12; return chordIv(P,iv)[0];};
  const degs=fr.map((f,i)=>f==null?'×':[f,...more.filter(m=>m.i===i).map(m=>m.f)].map(x=>deg(6-i,x)).join('/'));
  return {fr,more,degs,tr};
}
