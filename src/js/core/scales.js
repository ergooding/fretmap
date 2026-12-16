// ---------- scale logic ----------
function scaleSet(){
  const fam=FAMS[F.fam], rot=fam.modes[F.mode][1], s=fam.steps, n=s.length;
  const out=[]; for(let i=0;i<n;i++) out.push((s[(i+rot)%n]-s[rot]+12)%12);
  return new Set(out);
}
function modeName(){return FAMS[F.fam].modes[F.mode][0];}
function lab(iv){return F.fam==='chrom'?IV[iv]:labIn(iv,cur.set);}
// each shape: [name, the string its root sits on, where the box starts relative to that root's fret]
const CAGED={maj:[['C',1,-3],['A',1,-1],['G',0,-3],['E',0,-1],['D',2,-1]],min:[['Cm',1,-3],['Am',1,0],['Gm',0,-3],['Em',0,0],['Dm',2,0]]};
function positions(key){
  const out=[];
  if(key<0||F.fam==='chrom'){
    for(let f=0;f<=NF-4;f++) out.push({lo:f,hi:f+4,label:`Frets ${f}–${f+4}`});
    return out;
  }
  // the CAGED positions: each 5-fret box is built around one shape of the home chord (C, A, G, E and D shapes, or
  // their minor versions), found from where its root sits; a box past fret 11 would run off the 15-fret neck
  const minor=cur.A7.includes(3)&&!cur.A7.includes(4);
  if(!tunCaged()){ // DADGAD and open tunings: CAGED's shapes don't hold, so five five-fret windows an octave, placed as the CAGED boxes
    // would sit from the root on the lowest string, named only by their frets
    const r=(key-OPEN[0]+120)%12;
    for(const d of [-1,1,4,6,9]) for(const o of [0,12,-12]){let lo=r+d+o; if(lo===-1) lo=0; if(lo<0||lo>NF-4||out.some(p=>p.lo===lo)) continue; out.push({lo,hi:lo+4,label:`Frets ${lo}–${lo+4}`});}
    return out.sort((a,b)=>a.lo-b.lo);
  }
  CAGED[minor?'min':'maj'].forEach(([name,s,off])=>{
    for(const r of [0,12]){
      const f=(key-REF_OPEN[s]+120)%12+r; let lo=f+off; if(lo===-1) lo=0; // the open strings stand in for the fret below the nut
      if(lo<0||lo>NF-4||out.some(p=>p.lo===lo)) continue;
      out.push({lo,hi:lo+4,shape:name,label:`${name} shape, frets ${lo}–${lo+4}`});
    }
  });
  return out.sort((a,b)=>a.lo-b.lo);
}
function boxShape(p){
  // the home chord's own CAGED shape inside a box (C major, A shape box: x35553), so the box shows the chord it's built around
  if(!p||!p.shape||F.fam==='chrom'||F.key<0) return null;
  const minor=cur.A7.includes(3)&&!cur.A7.includes(4), rel=minor?'3,7':'4,7', want=new Set([0,minor?3:4,7].map(x=>(cur.key+x)%12));
  const nm=p.shape.replace(/m$/,'')+(minor?'m':'')+' shape', hit=(SHAPES[rel]||[]).find(x=>x[0]===nm);
  const tryOff=off=>{const rs=off.findIndex(o=>o!==null);
    for(let rf=0;rf<=NF;rf++){ if(pcRef(rs,rf)!==cur.key) continue;
      const fr=off.map(o=>o===null?null:rf+o);
      if(fr.some(f=>f!==null&&(f<0||f>NF||(f>0&&(f<p.lo||f>p.hi))||(f===0&&p.lo>1)))) continue;
      if(!fr.every((f,s)=>f===null||want.has(pcRef(s,f)))) continue;
      let a=refToAct(fr,p.lo,p.hi); if(a&&!fingering(a)&&a[0]!=null){a=a.slice(); a[0]=null;} // a drop string the hand can't add is left out
      if(a&&dropOff()){a=a.slice(); for(let s=0;s<3;s++){const lo=a.findIndex(f=>f!=null); if(lo<0||pc(lo,a[lo])===cur.key) break; a[lo]=null;}} // the root stays lowest
      const lo=a?a.findIndex(f=>f!=null):-1;
      if(lo>=0&&pc(lo,a[lo])===cur.key&&[...want].every(x=>a.some((f,s)=>f!=null&&pc(s,f)===x))&&a.every((f,s)=>f===null||want.has(pc(s,f)))&&fingering(a)) return a;}
    return null;};
  let fr=hit?tryOff(hit[1]):null;
  if(!fr){const keep={chord:cur.chord,pcs:cur.chordPcs,lo:cur.lo,hi:cur.hi}; cur.chord=cur.chords[0]; cur.chordPcs=want; cur.lo=p.lo; cur.hi=p.hi;
    const v=findVoicing(); Object.assign(cur,{chord:keep.chord,chordPcs:keep.pcs,lo:keep.lo,hi:keep.hi}); fr=v&&v.frets;}
  if(!fr) return null;
  const s0=fr.findIndex(f=>f!==null);
  return {frets:fr,shape:p.shape,root:{s:s0,f:fr[s0]},name:spellIn(cur.key,cur.A7)(cur.key)+(minor?'m':'')};
}
