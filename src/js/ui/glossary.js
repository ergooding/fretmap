const GLOSS_GROUPS=[
 ['Intervals',[
  ['half','Half step','The smallest step in Western music: one fret on the guitar. Also called a semitone. Two half steps make a whole step.'],
  ['interval','Interval','The distance between two notes. It has a size in half steps and a number for how many letter names it spans: C up to E spans C, D, E, so it’s a 3rd.'],
  ['quality','Major, minor, perfect','2nds, 3rds, 6ths, and 7ths come in major and minor versions. Minor is one half step smaller. 4ths, 5ths, and octaves are called perfect. Augmented (♯) is a half step wider than major or perfect; diminished (♭, or ♭♭ for a 7th) is a half step narrower than minor or perfect.'],
  ['m2','Minor 2nd (m2, ♭2)','1 half step: one fret up the same string. The tensest, crunchiest interval.',1],
  ['M2','Major 2nd (M2, 2)','2 half steps, a whole step: two frets up the same string.',2],
  ['m3','Minor 3rd (m3, ♭3)','3 half steps: three frets up the same string, or one string higher and two frets back (one fret back when crossing from G to B). The sound that makes a chord minor. When a scale spells it as ♯2, it’s the same size with a different name.',3],
  ['M3','Major 3rd (M3, 3)','4 half steps: four frets up the same string, or one string higher and one fret back (same fret when crossing from G to B). The sound that makes a chord major.',4],
  ['P4','Perfect 4th (P4, 4)','5 half steps: the same fret on the next string up (one fret higher when crossing from G to B). Most of the guitar is tuned in 4ths.',5],
  ['TT','Tritone (TT, ♭5 or ♯4)','6 half steps, exactly half an octave. The most unstable interval. It sits inside every dominant 7th chord and is what pulls V7 toward I.',6],
  ['P5','Perfect 5th (P5, 5)','7 half steps: next string up, two frets higher (three when crossing from G to B). A power chord is just a root and 5th.',7],
  ['m6','Minor 6th (m6, ♭6)','8 half steps. When a chord spells it as ♯5, as in an augmented chord, it’s the same size with a different name.',8],
  ['M6','Major 6th (M6, 6)','9 half steps. Also the ♭♭7 of a diminished 7th chord.',9],
  ['m7','Minor 7th (m7, ♭7)','10 half steps: two frets below the octave. The 7th in dominant 7, minor 7, and half-diminished chords.',10],
  ['M7','Major 7th (M7, 7)','11 half steps: one fret below the octave. The 7th in a maj7 chord.',11],
  ['octave','Octave','12 half steps: the same note name, higher. On guitar that’s 12 frets up, or two strings up and two frets higher (three when crossing from G to B).',12]
 ]],
 ['Scales and keys',[
  ['root','Root (R)','The home note that a scale or chord is built from. Everything else is measured from it.'],
  ['degree','Scale degree','A note’s place in the scale counted from the root: R, 2, 3, and so on. A ♭ or ♯ in front compares it with the major scale, so ♭3 is a half step lower than the major scale’s 3rd.'],
  ['accidental','♭ ♯ ♮','Flat (♭) lowers a note by one half step, sharp (♯) raises it by one, and natural (♮) cancels a flat or sharp. ♭♭ lowers by two.'],
  ['key','Key','The note and scale a piece of music treats as home.'],
  ['mode','Mode','A scale played from a different note of a parent scale. Dorian uses the same notes as the major scale but starts on its 2nd degree, which gives it a different home note and a different sound.'],
  ['diatonic','Diatonic','Using only the notes of the current scale. Diatonic chords are the chords you can build from those notes alone.'],
  ['pentatonic','Pentatonic','A five-note scale. Minor pentatonic (R ♭3 4 5 ♭7) is the backbone of most rock and blues soloing.'],
  ['position','Position (box)','A hand position covering about five frets across all six strings, with the index finger on the lowest fret. Here the boxes are the CAGED positions: each is built around one shape of the home chord (the C, A, G, E and D shapes), and together they cover the neck. Learn each box, then run through them all on the whole neck.']
 ]],
 ['Chords',[
  ['chordtone','Chord tone','A note that belongs to the chord: its root, 3rd and 5th, plus the 7th in a 7th chord. Other scale notes are passing tones or extensions.'],
  ['passing','Passing tone','A scale note that isn’t in the chord, used to move between chord tones.'],
  ['extension','Extension','A scale note above the 7th, counted an octave up: the 2 becomes the 9th, the 4 the 11th, the 6 the 13th.'],
  ['triad','Triad','A three-note chord: root, 3rd, and 5th.'],
  ['seventh','7th chord','A triad with a 7th added on top, four notes in all.'],
  ['stack','Stacked thirds','How most chords are built: start on the root and pile 3rds on top. Each step is a major 3rd (M3, 4 half steps) or a minor 3rd (m3, 3 half steps), and the mix decides the chord. M3 + m3 is major, m3 + M3 is minor, m3 + m3 is diminished, M3 + M3 is augmented. A 7th chord adds one more 3rd.'],
  ['formula','Chord formula','A chord’s notes written as degrees from its own root. R 3 5 is a major triad, R ♭3 5 minor, R 3 5 ♭7 a dominant 7th.'],
  ['major','Major chord','R 3 5, stacked M3 + m3. Bright and stable.'],
  ['minor','Minor chord (m)','R ♭3 5, stacked m3 + M3. Darker than major.'],
  ['dim','Diminished (°)','R ♭3 ♭5, stacked m3 + m3. Tense and unstable.'],
  ['aug','Augmented (+)','R 3 ♯5, stacked M3 + M3. Symmetrical and restless.'],
  ['maj7','Major 7th (maj7)','A major triad plus a major 7th: R 3 5 7. Lush and settled.'],
  ['dom7','Dominant 7th (7)','A major triad plus a minor 7th: R 3 5 ♭7. Its 3rd and ♭7 form a tritone that wants to resolve, which is the sound of the V chord.'],
  ['min7','Minor 7th (m7)','A minor triad plus a minor 7th: R ♭3 5 ♭7.'],
  ['halfdim','Half-diminished (ø7, m7♭5)','A diminished triad plus a minor 7th: R ♭3 ♭5 ♭7. The vii chord of a major key.'],
  ['dim7','Diminished 7th (°7)','Minor 3rds stacked all the way: R ♭3 ♭5 ♭♭7. It’s symmetrical, so the same shape repeats every 3 frets.'],
  ['sus','Suspended (sus2, sus4)','The 3rd is swapped for a 2nd or 4th, so the chord is neither major nor minor.'],
  ['roman','Roman numerals','Name a chord by the scale degree of its root, so a progression works in any key. Uppercase has a major 3rd, lowercase a minor 3rd. Marks after the numeral give the quality: ° diminished, ø half-diminished, + augmented, 7 or maj7 for the 7th. A ♭ or ♯ in front means the root is lower or higher than in the major scale. * marks a chord with no standard name.'],
  ['voicing','Voicing','One particular way to play a chord’s notes: which strings, which octaves, and in what order. The same chord has many voicings.'],
  ['shape','Chord shape','Movable shapes named after the open chords they come from, as in the CAGED system (C, A, G, E, D). Slide an A shape up the neck and it stays the same kind of chord, rooted on the 5th string.'],
  ['drop3','Drop 3 voicing','A four-note voicing with a string skipped between the bass note and the rest. Common for jazz 7th chords.'],
  ['barre','Barre','One finger pressing several strings at the same fret.']
 ]],
 ['Practice',[
  ['arpeggio','Arpeggio','A chord’s notes played one at a time.'],
  ['progression','Chord progression','A series of chords that repeats, written in roman numerals so it works in any key. I V vi IV in C is C G Am F; in G it’s G D Em C. The same numerals in another mode give different chord qualities, which is much of what makes a mode sound the way it does. A few progressions, like the Andalusian cadence and the 12-bar blues, are defined by their chords, so they keep them in every mode.'],
  ['sequence','Sequence','A short pattern repeated from each scale step, like groups of 3 or 4.'],
  ['enclosure','Enclosure','Approaching a target note from the scale notes above and below it before landing on it. Jazz players often use a chromatic note below instead.'],
  ['resolve','Resolve','Move to a stable note, usually the root, so a line sounds finished.'],
  ['beat','Beat, bar, bpm','The beat is the pulse you tap your foot to. A bar (measure) here is four beats. bpm is beats per minute.'],
  ['subdivision','Subdivision','Splitting each beat into smaller, even notes: 8ths are 2 per beat, triplets 3, 16ths 4.'],
  ['countin','Count-in','A bar of clicks before the drill starts so you can feel the tempo.'],
  ['tab','Tab','Guitar notation: six lines for the strings, high E on top, with fret numbers showing where to play.'],
  ['strum','Strumming pattern','Which beats and in-between beats you strike the strings on, and in which direction. Here a pattern sits on a grid of 8ths or 16ths.'],
  ['motion','Constant motion','The strumming hand never stops: down on the beats (and on the & in 16ths), up on the steps in between: the & in 8ths, the e and a in 16ths, even when it misses the strings. It keeps your time steady and makes the direction of every strum automatic. To strum against it, say all downstrokes, flip a step with the small arrow under it in the strum grid: the hand still moves, coming back up past the strings.'],
  ['counting','Counting 8ths and 16ths','Say the beat number on each beat. 8ths add “and” (&) between beats: 1 & 2 &. 16ths add “e” and “a” as well: 1 e & a 2 e & a.'],
  ['ghost','Ghost strum','The hand keeps moving through the strum but misses the strings, so the motion stays even. Faded in the grid and in brackets when counted.'],
  ['chuck','Chuck (muted strum)','A percussive strum with the fretting hand resting on the strings so they don’t ring. Shown as × in the grid.'],
  ['syncopation','Syncopation','Stressing the in-between beats instead of the beat numbers, often by skipping the strum on a beat. It gives a pattern its push.'],
  ['clean','Clean run','A run with no missed, buzzed, or extra notes, and no rushing or dragging against the click. Your best clean tempo is the honest measure of progress, so only mark a run clean when it was.'],
  ['shuffle','Shuffle (swing) feel','Each pair of notes on the grid is played long then short: the second lands two thirds of the way through the pair, like a triplet with the middle note left out. On the 8ths grid that’s swung 8ths, the usual shuffle; on 16ths it swings the 16ths. Blues and a lot of rock use it.']
 ]]
];
const GLOSS={}; GLOSS_GROUPS.forEach(([g,list])=>list.forEach(([k,t,d,hs])=>GLOSS[k]={t,d,hs}));
function term(k,text){return `<span class="term" data-term="${k}" tabindex="0">${text??GLOSS[k].t}</span>`;}
function qualityTerm(c){
  const r=c.rel.slice(1,c.core).join(',');
  return {'4,7':'major','3,7':'minor','3,6':'dim','4,8':'aug','4,7,11':'maj7','4,7,10':'dom7','3,7,10':'min7','3,6,10':'halfdim','3,6,9':'dim7','5,7':'sus','2,7':'sus'}[r]||'formula';
}
function renderGloss(){
  const el=document.getElementById('gloss');
  el.innerHTML=`<div class="gl-panel" role="dialog" aria-modal="true" aria-label="Glossary">
    <div class="gl-top"><h2>Glossary</h2><button class="icon" data-gl="close" aria-label="Close glossary">✕</button></div>
    <div class="gl-body"><section id="gl-keys"><h3>Keyboard</h3><p class="gl-keys">1 to 5 switch tabs, ← and → step through positions, space plays and pauses a drill, and Esc closes this and the settings.</p></section>${GLOSS_GROUPS.map(([g,list])=>`<section id="gl-${g.split(' ')[0].toLowerCase()}"><h3>${g}</h3>${list.map(([k,t,d,hs])=>
      `<div class="gl-row" id="gl-${k}"><div><b>${t}</b>${hs!==undefined?` <span class="gl-hs">${hs} half step${hs===1?'':'s'}</span>`:''}<p>${d}</p></div>${hs!==undefined?`<button class="icon" data-gl="hear" data-hs="${hs}" aria-label="Hear a ${t}">▶</button>`:''}</div>`).join('')}</section>`).join('')}</div></div>`;
}
function openGloss(k){
  const el=document.getElementById('gloss'); if(!el.innerHTML) renderGloss();
  el.hidden=false; hideTip();
  const row=k&&document.getElementById('gl-'+k);
  el.querySelectorAll('.gl-row.hl').forEach(r=>r.classList.remove('hl'));
  if(row){row.classList.add('hl'); if(row.scrollIntoView) row.scrollIntoView({block:'center'});} else el.querySelector('.gl-body').scrollTop=0;
  el.querySelector('[data-gl="close"]').focus(); navSync();
}
function closeGloss(){document.getElementById('gloss').hidden=true; navSync();}
document.getElementById('gloss').addEventListener('click',e=>{
  if(e.target.id==='gloss'){closeGloss();return;}
  const b=e.target.closest('[data-gl]'); if(!b) return;
  if(b.dataset.gl==='close') closeGloss();
  if(b.dataset.gl==='hear'){const hs=+b.dataset.hs; try{ensureAC(); const t=ac.currentTime+0.02; toneAt(60,t); toneAt(60+hs,t+0.55); toneAt(60,t+1.2,0.2); toneAt(60+hs,t+1.2,0.2);}catch(err){}}
});
document.getElementById('glossBtn').onclick=()=>openGloss();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.getElementById('gloss').hidden) closeGloss();});

// ---------- browser history ----------
// The app stays one page, but each tab, the song open in Songs, the settings sheet and the glossary get an entry in the browser's history, so Back returns to the previous screen.
