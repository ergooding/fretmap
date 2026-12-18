// ---- what kind of work an item is, so chord work and lead work stay apart and the card groups them
const TU_TALK=['why','focus','move_on','tempo_why'], TU_KIND={chords:'Chords',lead:'Lead',bridge:'Lead over the chords',song:'The song'};
function tuKind(it){
  if(!it) return '';
  if(it.ex==='gploop') return 'song';
  if(it.ex==='box'||it.ex==='tech') return 'lead';
  if(it.ex==='tones') return 'bridge';
  if(it.ex==='tab'){ const B=tabParse(tuSetOf(it).tab).bars.flatMap(b=>b.beats).filter(x=>!x.rest&&x.notes.length); // chord shapes when most struck beats hold 3 or more notes
    return B.length&&B.filter(x=>x.notes.length>=3).length*2>B.length?'chords':'lead'; }
  if(it.ex==='prog'){ const pl=it.plan||fillSet('prog',tuSetOf(it)).plan; return pl==='line'||pl==='tones'||pl==='mix'?'bridge':'chords'; }
  return '';
}
function tuGuideErrs(P,itemsOnly){ // the session's commentary: how to work through it, and each step's focus and when to move on
  const e=[], items=Array.isArray(P&&P.items)?P.items:[], has=v=>typeof v==='string'&&v.trim().length>0;
  if(!itemsOnly&&!(has(P.how_to_use)&&P.how_to_use.trim().length>=20)) e.push('how_to_use is missing: two to four sentences on how to work through the session (the order, about how long on each part, when to move on, how it leads back to the song).');
  items.forEach((it,i)=>{ if(!it) return; const m=['focus','move_on'].filter(k=>!has(it[k])); if(m.length) e.push(`Item ${i+1}: give ${m.join(' and ')} (focus: what to pay attention to in this step, one sentence; move_on: when it's ready, in a few words).`); });
  return e;
}
