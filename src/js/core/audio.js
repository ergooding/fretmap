// ---------- audio ----------
let ac=null;
function ensureAC(){ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==='suspended') ac.resume(); return ac;}
function toneAt(midi,t,vol=0.28,len=1.5){
  try{
    const f=440*Math.pow(2,(midi-69)/12);
    const o=ac.createOscillator(), o2=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter(), g2=ac.createGain();
    o.type='triangle'; o.frequency.value=f; o2.type='sine'; o2.frequency.value=f*2; g2.gain.value=0.25;
    lp.type='lowpass'; lp.frequency.setValueAtTime(3200,t); lp.frequency.exponentialRampToValueAtTime(700,t+1);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.006); g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(ac.destination);
    o.start(t); o2.start(t); o.stop(t+len+0.1); o2.stop(t+len+0.1);
  }catch(e){}
}
function tone(midi,delay=0){if(!saved.sound) return; try{ensureAC(); toneAt(midi,ac.currentTime+delay);}catch(e){}}
function click(t,freq,vol){
  const o=ac.createOscillator(), g=ac.createGain();
  o.type='sine'; o.frequency.value=freq;
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.002); g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+0.06);
}
function capo(){
  if(st.mode==='songs'){const sk=LOG.skills[st.song]; return sk&&sk.kind==='song'&&sk.capo||0;} // the song open in the Songs tab
  const fs=focusSong(); return fs&&fs.sk.capo||0;
} // a capo'd song: frets count from the capo, and every note sounds that much higher
const play=(p,d)=>tone(MIDI[p.s]+capo()+p.f,d);
function voicingOK(frets,R,want,fifths){
  const played=frets.map((f,s)=>f===null?null:pc(s,f)).filter(x=>x!==null);
  if(!played.length||played[0]!==R) return false;           // root in the bass (or a slash chord's own bass note)
  if(played.some(x=>!want.has(x))) return false;
  if(cur.need!=null&&!played.includes(cur.need)) return false; // Explore's chords must play the note you clicked
  const missing=[...want].filter(x=>!played.includes(x));
  return missing.every(x=>want.size>=4&&fifths.has(x));      // a chord of 4 or more notes may drop a perfect 5th, never a ♭5 or ♯5
}
function voicingsUp(ch,key,top){ // findVoicing in each five-fret window from the open strings up to fret top, each shape once, low to high:
  // [{v, low, hi, open}] (Explore's chord shapes and a song's voicing choices both start here; each labels and keeps its own)
  const keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi}, out=[];
  Object.assign(cur,{chord:ch,chordPcs:new Set(ch.tones.map(t=>(key+t)%12))});
  try{ for(let lo=0;lo<=top;lo++){
    Object.assign(cur,{lo,hi:lo+4}); let v=null; try{v=findVoicing();}catch(e){}
    if(!v||out.some(o=>fretText(o.v.frets)===fretText(v.frets))) continue;
    const fr=v.frets.filter(f=>f), low=fr.length?Math.min(...fr):0, hi=fr.length?Math.max(...fr):0;
    out.push({v,low,hi,open:v.frets.includes(0)&&low<=4});
  } } finally { Object.assign(cur,keep); }
  return out;
}
function findVoicing(){
  const ch=cur.chord, R=ch.root, B=ch.bass??R, want=cur.chordPcs, lo=cur.lo, hi=cur.hi;
  const fifths=new Set(ch.rel.filter(r=>r===7).map(r=>(R+r)%12));
  const inPos=f=>f===0?lo<=1:(f>=Math.max(1,lo-1)&&f<=hi);
  let best=null;
  const withBass=frets=>{ // a slash chord: put its bass note under the shape, or start the shape from it
    if(B===R) return [frets];
    const out=[], s0=frets.findIndex(f=>f!==null);
    for(const s of [s0-1,s0-2]) if(s>=0) for(let f=0;f<=NF;f++) if(inPos(f)&&pc(s,f)===B) out.push(frets.map((x,i)=>i===s?f:x));
    for(let s=s0+1;s<6;s++) if(frets[s]!==null&&pc(s,frets[s])===B){if(frets.slice(s).filter(f=>f!==null).length>=4) out.push(frets.map((f,i)=>i<s?null:f)); break;}
    return out;
  };
  (tunCaged()?SHAPES[ch.rel.slice(1,ch.core).join(',')]||[]:[]).forEach(([name,off,open],pri)=>{ // the stock shapes are standard-tuning shapes
    const rs=off.findIndex(o=>o!==null);
    for(let rf=0;rf<=NF;rf++){
      if(pcRef(rs,rf)!==R||open&&rf) continue;
      const base=refToAct(off.map(o=>o===null?null:rf+o));
      if(!base||!base.some(f=>f!==null)||base.some(f=>f!==null&&(f<0||f>NF||!inPos(f)))) continue;
      withBass(base).forEach((frets,k)=>{
        if(!voicingOK(frets,B,want,fifths)) return;
        const fr=frets.filter(f=>f!==null&&f>0); if(fr.length&&Math.max(...fr)-Math.min(...fr)>4) return;
        if(!fingering(frets)) return; // four fingers can't hold it
        const score=pri*10+k+frets.filter(f=>f!==null&&f>0&&f<lo).length*3;
        if(!best||score<best.score) best={name,frets,score};
      });
    }
  });
  if(best) return best;
  // no stock shape fits this box: search for a playable voicing inside it
  const opts=[0,1,2,3,4,5].map(s=>{const o=[null]; for(let f=0;f<=hi;f++) if(inPos(f)&&want.has(pc(s,f))) o.push(f); return o;});
  const cur6=Array(6);
  (function rec(s){
    if(s===6){
      const frets=cur6.slice(), idx=frets.map((f,i)=>f===null?-1:i).filter(i=>i>=0);
      if(idx.length<Math.min(4,want.size+1)&&idx.length<3) return;
      if(idx.length<3) return;
      const first=idx[0], last=idx[idx.length-1];
      const gaps=last-first+1-idx.length; if(gaps>1) return;
      if(!voicingOK(frets,B,want,fifths)) return;
      const fr=frets.filter(f=>f!==null&&f>0);
      const span=fr.length?Math.max(...fr)-Math.min(...fr):0; if(span>3) return;
      if(!fingering(frets)) return; // four fingers can't hold it (a barre can't lie over an open or muted string)
      const pcs=frets.map((f,i)=>f===null?null:pc(i,f)).filter(x=>x!==null);
      const dup=pcs.length-new Set(pcs).size;
      const score=100-idx.length*6+span*2+gaps*4+first*2+dup;
      if(!best||score<best.score) best={name:'Found in this position',frets,score};
      return;
    }
    for(const f of opts[s]){cur6[s]=f; rec(s+1);}
  })(0);
  return best;
}
function strum(t,vol=0.16){const v=cur.voicing; if(!v) return; let j=0; v.frets.forEach((f,s)=>{if(f!==null) toneAt(MIDI[s]+capo()+f,t+(j++)*0.03,vol);});}

