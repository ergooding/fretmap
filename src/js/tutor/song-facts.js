// ---- song facts worked out from the file: key, tuning, capo, tempo, meter, sections, play order, the other guitar's chords
function tuChordName(fr,m){ // frets low E to high e (null = not played), named as Explore names them; null for fewer than 3 notes. m: what
  // each string sounds (MIDI) when the track's tuning isn't the neck's, so the lowest note sounding is the bass
  const {N,ch}=cbChordIn(fr,m); return new Set(N).size>=3&&ch&&ch.name?ch.name:null;
}
const tuFretTxt=fr=>{const t=fr.map(f=>f==null?'x':f); return t.join(t.some(f=>f>9)?'-':'');};
function tuStdFr(tr,notes){ // a beat's notes: as (frets as played on the track) and fr (frets on fretmap's neck, in its tuning, for the same
  // notes: the same frets when the neck has the track's tuning, as it does once the file is open)
  const fr=[null,null,null,null,null,null], as=[null,null,null,null,null,null], m=as.slice();
  for(const n of notes){ if(n.dead||n.s<1||n.s>6) continue; const i=6-n.s; as[i]=n.f; fr[i]=n.f+(((tr.tuning[n.s-1]-MIDI[i])%12)+12)%12; m[i]=tr.tuning[n.s-1]+n.f; }
  return {fr,as,m};
}
function tuBarChordList(tr,beats,h){ // a bar's chords in order: {name, as (frets as played), fr (on fretmap's neck), t, arp}; the fullest voicing of each
  const out=[]; const bs=beats.filter(b=>!b.voice&&!b.rest&&b.notes.length).sort((a,b)=>a.t-b.t);
  for(const b of bs){ const {fr,as,m}=tuStdFr(tr,b.notes), nm=b.chordName||tuChordName(fr,m)||tuPowerName(fr,m); if(!nm) continue; const L=out[out.length-1];
    if(L&&L.name===nm){ if(as.filter(f=>f!=null).length>L.as.filter(f=>f!=null).length){L.as=as; L.fr=fr;} continue; }
    out.push({name:nm,as,fr,t:b.t,...(b.chordName?{file:true}:{})}); }
  if(!out.length&&bs.length){ const fr=[null,null,null,null,null,null], as=fr.slice(), m=fr.slice(); // an arpeggio: every note the bar holds
    for(const b of bs){const x=tuStdFr(tr,b.notes); x.fr.forEach((f,i)=>{if(f!=null&&fr[i]==null){fr[i]=f; as[i]=x.as[i]; m[i]=x.m[i];}});}
    const nm=tuChordName(fr,m); if(nm) out.push({name:nm,as,fr,t:bs[0].t,arp:true}); }
  out.forEach((c,i)=>{ const t1=i+1<out.length?out[i+1].t:Infinity; tuGripPut(tr,c,c.arp?bs:bs.filter(b=>(i?b.t>=c.t:true)&&b.t<t1)); }); // the grip held while each chord lasts (grips.js)
  return out;
}
function tuBarChords(tr,beats,h){ // the chords the other guitar plays in a bar: each change with its count, or what an arpeggio spells
  const unit=GP_TPQ*4/h.den;
  return tuBarChordList(tr,beats,h).map((c,i)=>c.arp?`${c.name}, arpeggiated (${tuFretTxt(c.as)})`:i?`${c.name} (${tuFretTxt(c.as)}) on ${tuCount(c.t-h.start,unit)}`:`${c.name} (${tuFretTxt(c.as)})`).join(', then ');
}
