// ---------- your own progressions: saved in the log, so they sync; each keeps the key it was built in and moves with the focus key ----------
const mineList=()=>!logReady()?[]:Object.values(LOG.progs||{}).filter(p=>p&&!p.gone).sort((a,b)=>a.created-b.created);
function mineProg(id){if(id==='mine-sketch'){try{return st.sketch||null;}catch(e){return null;}} /* before start-up finishes there's no sketch yet */ if(!/^mine-/.test(id||'')||!logReady()) return null; const p=LOG.progs&&LOG.progs[id]; return p&&!p.gone?p:null;}
function mineBars(p,key=cur.key){ // its chords in a key, one per bar or two in a split bar: each chord's root and shape move by the same distance
  let d=((key-p.key)%12+12)%12; if(d>6) d-=12;
  const sp=key===cur.key?spellIn(cur.key,cur.A7):spellIn(key,MAJ); // the same spelling as cbSp, which isn't defined yet when the page first loads
  const one=x=>{const c=parseChord(x.name), suf=x.name.replace(/^[A-G][♯♭]?/,'').replace(/\/.*/,''), root=((c?c.root:0)+d+12)%12, fr=parseFrets(x.frets);
    return {name:sp(root)+suf,frets:fr?cbMove(fr,d):null};};
  return p.bars.flatMap((x,bar)=>{const S=x.segs&&x.segs.length>1?x.segs:[x];
    return S.map((y,k)=>({...one(y),bar,from:k/S.length,to:(k+1)/S.length}));});
}
const progName=id=>{const M=mineProg(id); return M?M.name:id==='one'?'One chord':(PROG_BY[id]||PROG_BY.pop).name;};

