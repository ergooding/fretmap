  if(it.ex==='tech'&&!set.pattern) set.pattern='updown';
  if(it.ex==='prog'&&(set.plan==='line'||set.plan==='tones')&&!set.pattern) set.pattern=set.plan==='tones'?'arp':'updown';
  if(it.ex==='prog'){ if(set.rpat==='boom'){set.sbg='boom'; delete set.rpat;} else if(set.rpat!=null) set.sbg=''; } // boom-chuck is Drill's bluegrass strum, not a pattern
  return set;
}
function tuStrumText(s){ // what a strummed item's hand does, from the pattern fretmap will play
  if(!strums(s)) return '';
  if(s.sbg==='boom') return 'Boom-chuck: the bass note on 1 and 3, a strum on 2 and 4';
  const P=RPAT[s.rpat]; if(!P) return '';
  const per=P.res/4, suf={1:[''],2:['','&'],3:['','trip','let'],4:['','e','&','a']}[per]||[''];
  const hits=[...P.steps].map((c,k)=>c==='.'?null:`${Math.floor(k/per)+1}${suf[k%per]||''} ${c==='m'?'chuck':k%2?'up':'down'}${c==='>'?' (accent)':''}`).filter(Boolean);
  return `${rowName(P.name)}${P.swing?', swung':''}: ${hits.join(' · ')}`;
}
// ---- tools the tutor calls before it proposes: facts about the song, every exercise's options, and a draft session it
// edits one change at a time. Each change is checked as it's made and answered with what fretmap will really build.
const TU_RANGE={type:'object',properties:{from_bar:TU_INT,to_bar:TU_INT}};
const TU_TOOLS_MORE=[
  {name:'song_info',description:'Facts fretmap works out from the open Guitar Pro file for bars from_bar to to_bar (song bar numbers). what: chords (the chord track bar by bar, each distinct chord once in song order, and the song order with repeats collapsed), changes (every change between neighbouring chords, hardest first, by how many fingers move and how far the hand shifts), feel (the strum rhythm, straight or swung, and fretmap\'s closest strum patterns with their steps), tab (the open track\'s notes in those bars, up to 16, as a tab exercise\'s bars with the chord names under them per bar, ready to copy into a tab item; simplify makes an easier true version in code), lead_over_chords (each note of the open track in those bars with the chord sounding under it, and whether the note is a tone of that chord or a passing note, plus how many land on chord tones), theory (the song\'s key and scale, the key\'s own chords with numerals and textbook roles, each chord of those bars with its numeral, notes, notes outside the key and a reading of them, chords that are one root with added notes, each change\'s root motion and shared notes, and the song order in numerals: the facts for explaining why the song works).',
