// ---- song facts worked out from the file: key, tuning, capo, tempo, meter, sections, play order, the other guitar's chords
function tuChordName(fr){ // frets low E to high e (null = not played), named as Explore names them; null for fewer than 3 notes
  const N=fr.map((f,s)=>f==null?null:pc(s,f)).filter(x=>x!=null); if(new Set(N).size<3) return null;
  const nm=cbNameIt(fr); if(!nm) return null;
  const ch=chordIn(cbSp(nm.root)+nm.suf.replace('6/9','69')+(N[0]!==nm.root?'/'+cbSp(N[0]):''),cur.key,letterOf(cbSp(cur.key)));
  return ch&&ch.name?ch.name.replace(/69(?=\/|$)/,'6/9'):null;
}
const tuFretTxt=fr=>{const t=fr.map(f=>f==null?'x':f); return t.join(t.some(f=>f>9)?'-':'');};
function tuStdFr(tr,notes){ // a beat's notes: as (frets as played on the track) and fr (frets on fretmap's neck, in its tuning, for the same
  // notes: the same frets when the neck has the track's tuning, as it does once the file is open)
  const fr=[null,null,null,null,null,null], as=[null,null,null,null,null,null];
  for(const n of notes){ if(n.dead||n.s<1||n.s>6) continue; const i=6-n.s; as[i]=n.f; fr[i]=n.f+(((tr.tuning[n.s-1]-MIDI[i])%12)+12)%12; }
  return {fr,as};
}
function tuBarChordList(tr,beats,h){ // a bar's chords in order: {name, as (frets as played), fr (on fretmap's neck), t, arp}; the fullest voicing of each
  const out=[]; const bs=beats.filter(b=>!b.voice&&!b.rest&&b.notes.length).sort((a,b)=>a.t-b.t);
  for(const b of bs){ const {fr,as}=tuStdFr(tr,b.notes), nm=b.chordName||tuChordName(fr); if(!nm) continue; const L=out[out.length-1];
    if(L&&L.name===nm){ if(as.filter(f=>f!=null).length>L.as.filter(f=>f!=null).length){L.as=as; L.fr=fr;} continue; }
    out.push({name:nm,as,fr,t:b.t}); }
  if(!out.length&&bs.length){ const fr=[null,null,null,null,null,null], as=fr.slice(); // an arpeggio: every note the bar holds
    for(const b of bs){const x=tuStdFr(tr,b.notes); x.fr.forEach((f,i)=>{if(f!=null&&fr[i]==null){fr[i]=f; as[i]=x.as[i];}});}
    const nm=tuChordName(fr); if(nm) out.push({name:nm,as,fr,t:bs[0].t,arp:true}); }
  return out;
}
function tuBarChords(tr,beats,h){ // the chords the other guitar plays in a bar: each change with its count, or what an arpeggio spells
  const unit=GP_TPQ*4/h.den;
  return tuBarChordList(tr,beats,h).map((c,i)=>c.arp?`${c.name}, arpeggiated (${tuFretTxt(c.as)})`:i?`${c.name} (${tuFretTxt(c.as)}) on ${tuCount(c.t-h.start,unit)}`:`${c.name} (${tuFretTxt(c.as)})`).join(', then ');
}
