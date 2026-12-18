// ---------- tooltips (mouse hover and keyboard focus) ----------
const PAT_TIP={updown:'Every scale note in the box: from the root up to the top, down to the bottom, and back up to the root.',
 strings:'Two strings at a time, up and back, so each string pair locks in on its own.',
 thirds:'Skip every other note (1–3, 2–4, 3–5…) to hear the scale in 3rds.',
 thirdsX:'Skip every other note of the scale. Only a 7-note scale makes every skip a 3rd: here some skips are bigger or smaller, such as the 3rds and 4ths of a pentatonic.',
 g3:'Runs of three notes from the root, moving up one note each time to the top, then the same coming down, and back up to the root.',
 g4:'Runs of four notes from the root, moving up one note each time to the top, then the same coming down, and back up to the root.',
 altpick:'Up and down the scale from the root with strict alternate picking: down, up, down, up on every note, even across strings. The tab shows each stroke.',
 slurs:'Up and down the scale from the root, picking only the first of each pair of notes on a string: going up, hammer on the next one (h); coming down, pull off to it (p).',
 arp:'Only the chord tones in the box, from the root up to the top, down to the bottom, and back to the root.',
 enclose:'Approach each chord tone from the scale note above, then below, then land on it.',
 walk:'A new random line every pass that lands on a chord tone on each beat.'};
const GUIDE_TIP={full:'The whole box stays visible while you play.',next:'While playing, only the current note and the next one are shown.',
 blind:'While playing, the shape is hidden. Follow the tab or play it from memory.'};
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
function formulaText(c){return c.rel.map(r=>chordIv(c,r)[0]).join(' ');}
function degreeText(p){
  const ivK=ivOf(p,cur.key), n=noteName(pc(p.s,p.f));
  let t=`<b>${n}</b>: ${lab(ivK)[1]} of ${keyName()}`;
  if(!cur.set.has(ivK)) t+=`, outside ${modeName()}`;
  if(st.mode==='drill'&&!picking()){
    const ivC=ivOf(p,cur.chord.root);
    t+=cur.chordPcs.has(pc(p.s,p.f))?`, and the ${chordIv(cur.chord,ivC)[1]} of the ${cur.chord.name} chord`:`. Not in the ${cur.chord.name} chord`;
  }
  return t+'.';
}
function cellTip(el){
  const p={s:+el.dataset.s,f:+el.dataset.f}, where=`${STR_NAME[p.s]} string, ${p.f?'fret '+p.f:'open'}`;
  if((st.mode==='name'||st.mode==='find')&&st.q&&!st.q.answered) return where+'.';  // no hints mid-question
  return `${degreeText(p)}<br>${where}.`;
}
function tabTip(el){
  const n=st.seq[+el.dataset.j]; if(!n) return '';
  if(n.rest){let i=+el.dataset.j-1; while(i>=0&&st.seq[i].rest) i--; // a rest right after a strum lets the chord ring
    if(st.seq[i]&&st.seq[i].chord) return `<b>Rest</b>: let the chord ring${!cur.prog&&D.pad?' until the line comes in on beat 2':''}.`;
    return '<b>Rest</b>: the line has finished, so let the last note ring to the end of the bar.';}
  if(cur.prog&&n.ci!==undefined){
    const keep=cur.pci; setProgChord(n.ci); let t;
    if(n.chord){const L=countLabels(n.n)[n.k], dir=(n.down??n.k%2===0)?'down':'up';
      t=`<b>${cur.chord.name}</b> (${cur.chord.roman}), ${n.strum==='.'?`(${L})`:L}: ${n.strum==='.'?`ghost, the hand moves ${dir} past the strings`:`${STEP_NAME[n.strum]}, ${dir}`}.`+(n.head?` Voicing ${cur.voicing.frets.map(f=>f===null?'x':f).join(' ')}, low to high.`:'');}
    else t=`${degreeText(n)}<br>${STR_NAME[n.s]} string, fret ${n.f}, finger ${finger(n)}.`;
    setProgChord(keep); return t;
  }
  if(n.rest) return 'Rest.';
  if(n.chord) return `Strum <b>${cur.chord.name}</b> (${cur.chord.roman}): ${cur.voicing.frets.map(f=>f===null?'x':f).join(' ')}, low to high.`;
  return `${degreeText(n)}<br>${STR_NAME[n.s]} string, fret ${n.f}, finger ${finger(n)}.`;
}
const TIPS=[
 ['[data-term]',el=>{const g=GLOSS[el.dataset.term];return `<b>${g.t}</b><br>${g.d}<br><span style="opacity:.7">Click for the full glossary.</span>`;}],
 ['[data-tip]',el=>el.dataset.tip],
 ['.cell',cellTip],
 ['.tcol',tabTip],
 ['#modes [data-mode="explore"]',()=>focusSong()?'<b>Explore</b>: what each chord of your song does in its key, and what to play over it. Shortcut: 1.':`<b>Explore</b>: see every degree of the scale around the key. ${saved.lkLock===false?'Click a note to make it the key.':'Click a note to see how it fits the key and the chords that use it.'} Shortcut: 1.`],
 ['[data-act="lock"][data-v="on"]',()=>'<b>Explain it</b>: clicking a note keeps the key and position, explains the note against the root, and shows the chords that use it.'],
 ['[data-act="lock"][data-v="chord"]',()=>'<b>Change the chord</b>: clicking a fret moves that string’s note there, and clicking a sounding note mutes the string. The card names the chord, or shows ? when the notes don’t make one.'],
 ['[data-act="fcset"]',el=>el.dataset.k?`Start from <b>${esc(el.dataset.k)}</b> as it sits in this position, then change its notes.`:'Mute every string and start from nothing.'],
 ['[data-act="fchear"]',()=>'Hear the notes you fretted, low to high.'],
 ['[data-act="lock"][data-v="off"]',()=>'<b>Make it the key</b>: clicking a note makes it the new key, keeping the scale and mode.'],
 ['[data-act="lkfv"]',el=>{const fr=JSON.parse(el.dataset.j), FA=fingering(fr); return `<b>${esc(el.getAttribute('aria-label'))}</b>. Fingers, ${esc(tunLH())}: ${fr.map((f,s)=>f===null?'×':f===0?'open':FA.fing[s]).join(' ')}${FA.barre?`, finger 1 barred across fret ${FA.barre.f}`:''}. ${wide?'Hover to see it on the neck; click to hear it and keep it there.':'Tap to hear it and see it on the neck.'}`;}],
 ['[data-act="labels"][data-v="fing"]',()=>'<b>Fingers</b>: label a chord\'s dots by the finger that frets them (1 index, 2 middle, 3 ring, 4 pinky, 0 open), with its barre, and list its common shapes up the neck.'],
 ['[data-act="exlab"][data-v="fing"]',()=>'<b>Fingers</b>: label a chord\'s dots by the finger that frets them (1 index, 2 middle, 3 ring, 4 pinky, 0 open), with its barre, and list its common shapes up the neck.'],
 ['[data-act="lktri"]',el=>el.dataset.v==='tri'?'<b>Triads</b>: the chord as three notes on three neighbouring strings, every inversion up the neck. The others show as rings on the neck.':'<b>Full shapes</b>: the chord’s common shapes up the neck, with fingers.'],
 ['[data-act="lktstr"]',el=>`Triads on the ${esc((TSTR.find(x=>x[0]===el.dataset.v)||TSTR[0])[1])} strings. ${TSTR_TIP[el.dataset.v]||''}`],
 ['select[data-set="tplay"]',()=>'<b>Each triad</b>: strum it once and let it ring, strum it in the pattern from the Strum row, or pick its three notes one at a time.'],
 ['[data-act="lksev"]',()=>`<b>Add 7ths</b>: also show the 4-note 7th chords. The same switch as in Drill. Currently ${D.sev?'on':'off (triads)'}.`],
 ['[data-act="lkch"]',el=>`<b>${esc(el.dataset.k)}</b>: ${wide?'hover to see it on the neck, click to hear it and keep it there':'tap to hear it and see it on the neck'}.`],
 ['#modes [data-mode="quiz"]',()=>'<b>Quiz</b>: Name it asks which degree a note is; Find it asks you to click where a degree sits. Shortcut: 2.'],
 ['[data-act="quiz"][data-v="name"]',()=>'<b>Name it</b>: say which degree the ? note is, counted up from the root.'],
 ['[data-act="quiz"][data-v="find"]',()=>'<b>Find it</b>: click where a given degree sits inside the lit frets.'],
 ['#modes [data-mode="drill"]',()=>'<b>Drill</b>: pick a box, then play scale lines over a chord, or strum and arpeggiate a chord progression, with the metronome. Shortcut: 3.'],
 ['[data-act="spown"]',()=>{const id=songNow(), S=id&&songProg(id); return S&&strumKey()!==id?`${esc(S.part)} has its own strum pattern, saved with it. Click to go back to the song's pattern.`:`Give ${S?esc(S.part):'this part'} its own strum pattern, starting from the song's. The rest of the song keeps the song's pattern.`;}],
 ['[data-act="pown"]',el=>{const sk=LOG.skills[st.song], p=sk&&songParts(sk)[+el.dataset.part]; return p&&p.strum?`${esc(p.name)} has its own strum pattern. Click to use the song's pattern instead.`:`Give ${p?esc(p.name):'this part'} its own strum pattern, starting from the song's. Every other part keeps the song's pattern.`;}],
 ['[data-act="sheet"]',()=>'Drill settings: what you play, what you hear, what the neck shows, and the tempo ramp.'],
 ['[data-act="sheetclose"]',()=>'Close the settings. Esc does it too.'],
 ['[data-pci]',el=>{const p=cur.prog&&cur.prog[+el.dataset.pci]; if(!p) return ''; return `<b>${p.ch.name}</b> (${p.ch.roman}): ${formulaText(p.ch)}${p.voicing?', played '+p.voicing.frets.map(f=>f===null?'x':f).join(' '):''}.${p.voicing&&p.voicing.own?' Your own voicing.':''}${st.playing?'':' Click to hear it and see it on the neck.'}`;}],
 ['#modes [data-mode="practice"]',()=>'<b>Exercises</b>: your practice sessions and the library of exercises. Each exercise opens Drill with its choices as chips, so you can switch between them as you play. Shortcut: 4.'],
 ['[data-act="songform"]',()=>'Add a song you’re learning, with its chords, in the Songs tab.'],
 ['[data-act="songadd"]',()=>'Add this song. It shows up in Drill’s progression menu and in the Your songs exercise.'],
 ['[data-act="songcancel"]',()=>'Close the form without adding a song.'],
 ['[data-act="rate"]',el=>`Rate how well you play it: ${el.dataset.v} of 5. Click your current rating again to lower it.`],
 ['[data-act="songplay"]',el=>{const sk=LOG.skills[el.dataset.id]; return sk?`Practice: open Drill on ${esc(sk.name)}’s ${sk.chords&&sk.chords.length?'chords':'key and progression'}, in open position: strum each chord, then arpeggiate it.`:'';}],
 ['[data-act="songopen"]',el=>{const sk=LOG.skills[el.dataset.id]; return sk?`Open ${esc(sk.name)} in the Songs tab to change its chords, voicings and strum pattern.`:'';}],
 ['#modes [data-mode="songs"]',()=>'<b>Songs</b>: your songs, with their chords in parts, a voicing for each chord, and a strum pattern. Practice takes one straight to Drill. Shortcut: 5.'],
 ['[data-act="partadd"]',()=>'Add another part, like a chorus or bridge. Parts play one after another when you practice.'],
 ['[data-act="partdel"]',()=>'Remove this part and its chords from the song.'],
 ['[data-act="vpick"]',el=>`Pick how to play <b>${esc(el.dataset.n)}</b> in this song.${el.classList.contains('own')?' Gold frets mean it’s your own choice.':''}`],
 ['[data-act="vset"]',el=>`Play ${esc(el.closest('.vpop').getAttribute('aria-label').replace('Voicing for ',''))} as ${esc(el.dataset.f)}, ${esc(tunLH())}, whenever you practice this song. You’ll hear it.`],
 ['[data-act="vtype"]',()=>`Use the frets typed here, ${tunLH()}.`],
 ['[data-act="vhear"]',()=>'Hear the typed shape, or the current one.'],
 ['[data-act="vclear"]',()=>'Forget your voicing and let Fretmap pick a shape for each box.'],
 ['[data-sg="pat"]',()=>{const sk=LOG.skills[st.song], P=sk&&songPat(sk); return P?`<b>${P.name}</b>: ${counting(P)}. Saved with this song.`:'';}],
 ['[data-act="sgstep"]',el=>{const sk=LOG.skills[st.song], P=songPat(sk), k=+el.dataset.i; const c=P.steps[k]; return `<b>${countLabels(P.res)[k]}</b>, ${stepDown(c,k)?'down':'up'}: ${STEP_NAME[stepKind(c)]}. Click to cycle strum, accent, chuck, ghost. The arrow under it flips the stroke.`;}],
 ['[data-act="sgdir"],[data-act="rdir"]',el=>{const k=+el.dataset.i, P=el.dataset.act==='rdir'?curPat():(()=>{const sk=LOG.skills[st.song], sp=el.dataset.sp!==undefined?partStrum(st.song,+el.dataset.sp):sk.strum; return patOf(sp);})(), c=P.steps[k], dn=stepDown(c,k);
   return c==='.'?'A ghost has no stroke. Click the step above to strum it.':`Make <b>${countLabels(P.res)[k]}</b> ${dn?'an upstroke':'a downstroke'}. ${dn===(k%2===0)?'The hand still moves in constant motion, so it goes '+(dn?'up':'down')+' past the strings before it.':'That’s the usual way for this step.'}`;}],
 ['[data-act="sgres"][data-v="8"]',()=>'Put the song’s pattern on 8 steps a bar.'],
 ['[data-act="sgres"][data-v="16"]',()=>'Put the song’s pattern on 16 steps a bar.'],
 ['[data-act="sgswing"]',()=>'Shuffle feel for this song: the second strum of each pair lands late.'],
 ['[data-sf="key"]',()=>'The song’s key. Roman numerals in Drill count from it.'],
 ['[data-sf="minor"]',()=>'Whether the song is in a major or a minor key.'],
 ['[data-sf="capo"]',()=>'The fret the capo sits on. Type chords and shapes as you play them with the capo on, the way most tabs write them. Fretmap counts frets from the capo and plays every note that many half steps higher, so it matches the recording.'],
 ['[data-sf="tempo"]',()=>'The song’s tempo. Practice starts Drill at it, and the song gets its ✓ in Your songs when a run is clean at it.'],
 ['[data-sf="prog"]',()=>'With no chords typed yet, practice this common progression in the song’s key.'],
 ['[data-act="lgtoken"]',()=>'Save the token in this browser and sync now. It finds your existing Fretmap gist, or makes a new private one.'],
 ['[data-act="lgsync"]',()=>'Merge this browser’s log with the gist now. Nothing is ever deleted by a sync.'],
 ['[data-act="lgforget"]',()=>'Remove the token from this browser. Your log and the gist stay as they are.'],
 ['[data-act="lgexport"]',()=>'Download your whole log as a file.'],
 ['[data-act="lgimport"]',()=>'Merge a log file into this one. Nothing already here is lost.'],
 ['.rstep',el=>{const P=curPat(),k=+el.dataset.i,c=P.steps[k];
   return `<b>${countLabels(P.res)[k]}</b>, ${stepDown(c,k)?'down':'up'}: ${STEP_NAME[stepKind(c)]}. Click to cycle strum, accent, chuck, ghost. The arrow under it flips the stroke${R.pat==='custom'?'':'. This turns the pattern into your own'}.`;}],
 ['[data-act="rres"][data-v="8"]',()=>'Put your pattern on 8 steps a bar: 1 & 2 & 3 & 4 &.'],
 ['[data-act="rres"][data-v="16"]',()=>'Put your pattern on 16 steps a bar: 1 e & a, four times.'],
 ['[data-act="rtog"][data-k="swing"]',()=>'Shuffle feel: the second note of each pair lands late, two thirds of the way through the pair, like a triplet with the middle note left out.'],
 ['#focusBtn',()=>(focusSong()?'Your focus is a song: every tab uses its key, and Drill plays its chords with its strum pattern and tempo.':'Your focus: every tab uses this key, scale, mode, and position, so it stays put as you move between them.')+(wide?'':' Tap to show or hide the settings.')],
 ['[data-fm="key"]',()=>'Focus on a key, scale, mode and position.'+(focusSong()?' Puts back the ones you had before picking a song.':'')],
 ['[data-fm="song"]',()=>songSteps().length?'Focus on one of your songs: its key for every tab, and its chords, strum pattern and tempo in Drill.':'Focus on one of your songs. Add one in the Songs tab first.'],
 ['#selSong',()=>'The song to focus on. Its key sets every tab, and Drill plays its chords.'],
 ['[data-step="-1"]',()=>'Previous position. Shortcut: ←'],
 ['[data-step="1"]',()=>'Next position. Shortcut: →'],
 ['#selKey',()=>'The key center. Random picks a new key for each quiz question.'],
 ['#selFam',()=>'The scale family. Each family has its own set of modes.'],
 ['[data-act="feel"]',el=>el.dataset.v==='shuffle'?'<b>Shuffle</b>: the second note of each pair lands late, two thirds of the way through the pair, like a triplet with the middle note left out.':'<b>Straight</b>: notes split each beat evenly.'],
 ['select[data-set="sub"]',()=>'<b>Notes a beat</b>: how many notes to play on each beat.'],
 ['#exSong',()=>'The song this session is for. The Exercises tab lists the session under it. No song puts it under Not tied to a song.'],
 ['#selMode',()=>`<b>${esc(modeName())}</b>: R ${cur.allowed.map(i=>lab(i)[0]).join(' ')}${F.fam==='pent'&&PENT_TXT[F.mode]?'. '+PENT_TXT[F.mode]:''}`],
 ['#selPos',()=>'A 5-fret box built around one CAGED shape of the home chord, or the whole neck: in Drill, scale lines then run up through every shape, and strummed chords take the usual shape closest to the nut.'],
 ['#stats',()=>'Your quiz score and streak from Name it and Find it, and your practice time today.'],
 ['#layoutBtn',()=>`Layout: ${{auto:'automatic, based on the window shape',wide:'always desktop',compact:'always phone (sideways phones get a horizontal neck)'}[saved.layout]}. Click to switch.`],
 ['#soundBtn',()=>`Note sounds are ${saved.sound?'on':'off'} for tapping and quizzes. The drill has its own Click and Notes switches.`],
 ['[data-act="exch"]',el=>{const E=exSong(), n=el.dataset.n, k=E&&E.kOf(n), c=k?chordIn(n,k.key,letterOf(k.sp(k.key))):chordIn(n,cur.key);return `<b>${esc(n)}</b> (${esc(c.roman)}): ${chordSpell(c).map(x=>x.name).join(' ')}. Click to see it on the neck${saved.sound?' and hear it':''}.`;}],
 ['[data-act="exhear"]',()=>'Hear the shape ringed on the neck. Set your own shape for a chord in the Songs tab.'],
 ['[data-act="exlab"][data-v="chord"]',()=>'Count every dot from the chord\'s root, so you see its 3rd, 5th and 7th, and the 2, 4 and 6 around them.'],
 ['[data-act="exlab"][data-v="key"]',()=>'Count every dot from the key\'s root, the way the scale is numbered.'],
 ['[data-act="exlab"][data-v="notes"]',()=>'Label each dot by its note name.'],
 ['[data-act="iv"]',el=>{const i=+el.dataset.i;return `<b>${lab(i)[1]}</b>: ${noteName((cur.key+i)%12)} in ${keyName()}. Click to ${st.visible.has(i)?'hide':'show'} it.`;}],
 ['[data-act="show"][data-v="all"]',()=>'Show every note of the scale.'],
 ['[data-act="show"][data-v="chord"]',()=>'Show only the chord tones above the root (3rd, 5th and 7th, or the nearest notes the scale has), so the chord inside the scale stands out.'],
 ['[data-act="labels"][data-v="iv"]',()=>'Label each dot by its scale degree.'],
 ['[data-act="labels"][data-v="notes"]',()=>'Label each dot by its note name.'],
 ['[data-act="answer"]',el=>`${lab(+el.dataset.i)[1]}`],
 ['[data-act="hear"]',()=>'Hear the root and the ? note again.'],
 ['[data-act="reset"]',()=>'Clear your score, streaks, and the record of which intervals you miss.'],
 ['[data-act="next"]',()=>st.q&&st.q.answered?'Next question. Intervals you miss come up more often.':'Skip this one. Skipping doesn’t count against you.'],
 ['[data-rn]',el=>{const c=cur.chords[+el.dataset.rn];return `<b>${c.name}</b>: ${formulaText(c)}. Click to drill over it.`;}],
 ['[data-act="sev"]',()=>`Build 4-note 7th chords. Currently ${D.sev?'on':'off (triads)'}.`],
 ['[data-set="guide"]',()=>GUIDE_TIP[D.guide]],
 ['[data-act="slower"]',()=>'4 bpm slower.'],
 ['[data-act="faster"]',()=>'4 bpm faster.'],
 ['.tsel',()=>`<b>Timer</b>: play for this long, then end cleanly. A scale line finishes its run up and down and ends on the root; chords finish the current time through the changes; on the note highway a loop finishes its pass and a song the bar it's in. Pause keeps the time that's left.${saved.timer?` Set to ${mmss(saved.timer)}.`:''}`],
 ['[data-act="tap"]',()=>`${tapWord()} this a few times in rhythm to set the tempo.`],
 ['[data-set="sub"]',()=>D.line==='prog'?'How many arpeggio notes to play per beat.':'How many drill notes to play per beat.'],
 ['[data-act="play"]',()=>st.playing?'Pause. Shortcut: space':st.paused?'Resume with a one-bar count-in, repeating the bar you paused in. Shortcut: space':'Start, with a one-bar count-in. Shortcut: space'],
 ['[data-act="restart"]',()=>'Start over from the beginning of the drill.'],
 ['[data-k="click"]',()=>'The metronome click. The count-in always clicks.'],
 ['[data-k="notes"]',()=>D.line==='prog'?'Hear the strums and arpeggio notes as they come up.':'Hear each drill note as it comes up.'],
 ['[data-k="pad"]',()=>'Put the chord in the drill: strum it on beat 1 of every bar and play the line on beats 2 to 4.'],
 ['[data-act="resolve"][data-v="key"]',()=>`Start and end every pass on the key root, ${keyName()}.`],
 ['[data-act="resolve"][data-v="chord"]',()=>`Start and end every pass on the chord root, ${rootName(cur.chord)}.`],
 ['[data-act="gpview"][data-v="neck"]',()=>'<b>Fretboard</b>: the neck lights the notes playing now; the faded ones come next. The strip, the loop, the notation and tab, the results and your takes stay.'],
 ['[data-act="gpview"][data-v="hw"]',()=>'<b>Highway</b>: the notes scroll left to the gold now line, string by string, with notation and tab under them.'],
 ['[data-act="dview"][data-v="neck"]',()=>'<b>Fretboard</b>: the neck with the line lit, and the tab under it.'],
 ['[data-act="dview"][data-v="hw"]',()=>'<b>Highway</b>: the same notes scroll left to a now line, string by string, with notation and tab under them. Everything around it stays: the rows, the loop, the timer, Clean / Mostly / Not yet and your takes.'],
 ['[data-act="lbl"][data-v="key"]',()=>`Label degrees from the key root, ${keyName()}.`],
 ['[data-act="lbl"][data-v="chord"]',()=>`Label degrees from the chord root, ${rootName(cur.chord)}, so the same notes read as chord tones and extensions.`],
 ['[data-act="lbl"][data-v="notes"]',()=>'Label each note by name.'],
 ['[data-act="lbl"][data-v="fing"]',()=>'<b>Fingers</b>: number the chord shape’s dots by the finger that frets them: 1 index to 4 pinky.'],
 ['[data-set="ramp"]',()=>'Raise the tempo automatically after every full pass.'],
 ['[data-act="keepbox"]',()=>'Go back to the current box.'],
 ['.vc-diag',()=>'Click to hear this voicing and see it ringed on the neck.'],
 ['#glossBtn',()=>'Glossary: what the intervals, chord symbols, and practice terms mean.'],
 ['#setBtn',()=>st.setOn?'Close Settings and go back.':'Settings: audio input, sound and backing, the tutor, sync and storage, display.']
];
const TIP_SEL=TIPS.map(t=>t[0]).join(',');
const tipEl=document.getElementById('tip');
let tipTarget=null, tipTimer=null;
function tipFor(el){for(const [sel,fn] of TIPS) if(el.matches(sel)) return fn(el); return '';}
function showTip(el){
  if(!document.body.contains(el)) return;
  const html=tipFor(el); if(!html) return;
  tipEl.innerHTML=html; tipEl.classList.add('on');
  const r=el.getBoundingClientRect(), t=tipEl.getBoundingClientRect();
  let x=r.left+r.width/2-t.width/2, y=r.top-t.height-8;
  if(y<8) y=r.bottom+8;
  const m=el.closest('.smenu'); // in an open menu the tip sits beside it, so it doesn't cover the other choices
  if(m){const M=m.getBoundingClientRect(); x=M.right+8+t.width<=innerWidth-8?M.right+8:M.left-8-t.width; y=Math.max(8,Math.min(innerHeight-t.height-8,r.top+r.height/2-t.height/2));}
  x=Math.max(8,Math.min(innerWidth-t.width-8,x));
  tipEl.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
  clearTimeout(tipBrief); if(el.hasAttribute('data-tip-brief')) tipBrief=setTimeout(()=>{if(tipTarget===el) hideTip();},2500);
}
let tipBrief=null; // a data-tip-brief tip (the tutor box's Enter hint) shows for a moment, then gets out of the way
function hideTip(){clearTimeout(tipTimer); clearTimeout(tipBrief); tipTarget=null; tipEl.classList.remove('on');}
const noHover=matchMedia('(hover: none)').matches; // a touch screen: a tip shows on a long press, never from a tap
let lpTimer=null, lpShown=false;
document.addEventListener('pointerdown',e=>{
  clearTimeout(lpTimer); if(e.pointerType==='mouse') return;
  const t=e.target.closest&&e.target.closest(TIP_SEL); if(!t||t.closest('[data-term]')) return;
  lpTimer=setTimeout(()=>{lpShown=true; tipTarget=t; showTip(t);},520);
},true);
['pointerup','pointercancel','pointermove'].forEach(ev=>document.addEventListener(ev,e=>{if(ev!=='pointermove'||Math.abs(e.movementX||0)+Math.abs(e.movementY||0)>6) clearTimeout(lpTimer);},true));
document.addEventListener('click',e=>{if(lpShown){lpShown=false; e.preventDefault(); e.stopPropagation();}},true); // the press only showed the tip
document.addEventListener('contextmenu',e=>{if(lpShown||(noHover&&e.target.closest&&e.target.closest(TIP_SEL))) e.preventDefault();});
document.addEventListener('pointerover',e=>{
  if(noHover||(e.pointerType&&e.pointerType!=='mouse')) return;
  const t=e.target.closest(TIP_SEL);
  if(t===tipTarget) return;
  hideTip(); if(!t) return;
  tipTarget=t; tipTimer=setTimeout(()=>showTip(t),tipEl.classList.contains('on')?0:380);
});
document.addEventListener('pointerout',e=>{if(e.pointerType&&e.pointerType!=='mouse') return; if(tipTarget&&!tipTarget.contains(e.relatedTarget)) hideTip();});
document.addEventListener('pointerdown',e=>{ if(!tipTarget||lpShown) return; if(!tipTarget.contains(e.target)||tipTarget.hasAttribute('data-tip-brief')){ hideTip(); return;} setTimeout(()=>{if(tipTarget&&document.body.contains(tipTarget)) showTip(tipTarget); else hideTip();},30); });
const briefSeen=new Set(); // a brief tip comes up on focus once a visit (the tutor box gets focus back after every answer); hover still shows it
document.addEventListener('focusin',e=>{const t=e.target.closest&&e.target.closest(TIP_SEL); if(t&&t.matches(':focus-visible')){ if(t.hasAttribute('data-tip-brief')){ if(briefSeen.has(t.dataset.tip)) return; briefSeen.add(t.dataset.tip); } tipTarget=t; showTip(t);}});
document.addEventListener('focusout',e=>{ if(!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('[data-term]'))) hideTip(); });
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-term]'); if(!t) return;
  e.stopPropagation();
  // first tap shows the definition (hover already does on desktop); clicking while it's showing opens the glossary
  if(tipTarget===t&&tipEl.classList.contains('on')){openGloss(t.dataset.term);return;}
  clearTimeout(tipTimer); tipTarget=t; showTip(t);
},true);
document.addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('[data-term]'); if(t&&e.key==='Enter') openGloss(t.dataset.term);});
addEventListener('scroll',hideTip,true);
document.addEventListener('input',e=>{if(e.target.hasAttribute&&e.target.hasAttribute('data-tip-brief')&&tipEl.classList.contains('on')) hideTip();},true); // typing hides the hint at once
addEventListener('resize',hideTip);


