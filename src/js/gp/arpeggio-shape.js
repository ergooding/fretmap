  const tr=gpTr(), P=parseChord(A.name), fr=[null,null,null,null,null,null], more=[];
  for(const n of A.notes||[]){ const i=6-n.s; if(i<0||i>5) continue; if(fr[i]==null) fr[i]=n.f; else if(fr[i]!==n.f&&!more.some(m=>m.i===i&&m.f===n.f)) more.push({i,f:n.f}); }
  const deg=(s,f)=>{const iv=((tr.tuning[s-1]+tr.capo+f-P.root)%12+12)%12; return chordIv(P,iv)[0];};
  const degs=fr.map((f,i)=>f==null?'×':[f,...more.filter(m=>m.i===i).map(m=>m.f)].map(x=>deg(6-i,x)).join('/'));
  return {fr,more,degs,tr};
}
// ---- a chord name's shape (Evan, 2026-12-14: hover a chord name to see its chord diagram). The chord as it's played at that spot
// in the file: the frets of the beat the name was read from, on the track it came from (the chord guitar, or the highway's
// track where that is silent; a tab's names use the tab's notes there). Degrees under the strings, in the named chord.
function gpChordShape(C){
  const g=st.gp, tr=C.tri!=null&&!g.tab?g.song.tracks[C.tri]:gpTr(), P=parseChord(C.name); let fr=C.fr&&C.fr.slice();
