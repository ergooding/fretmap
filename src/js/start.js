(function(){
const OPEN=[4,9,2,7,11,4];
const NF=15; // the neck runs to fret 15, so every key has all five CAGED boxes
const MIDI=[40,45,50,55,59,64];
// ---- tuning: the six open strings as MIDI notes, low to high. OPEN and MIDI hold the guitar's tuning now (setTuning changes them in
// place), so every note name, dot, chord name, voicing and sound follows it. CAGED shapes are standard-tuning shapes: they hold
// unchanged when every string moves alike (half or whole step down: 'shift'), on the top five strings of a drop tuning ('drop':
// its lowest string sits two frets higher than in the shape), and not at all in DADGAD or open tunings ('other'), where the
// positions are plain five-fret windows with no shape names.
const STD_MIDI=[40,45,50,55,59,64];
const TUNINGS=[['std','Standard',[40,45,50,55,59,64]],['half','Half step down',[39,44,49,54,58,63]],['whole','Whole step down',[38,43,48,53,57,62]],
  ['dropD','Drop D',[38,45,50,55,59,64]],['dropCs','Drop C♯',[37,44,49,54,58,63]],['dropC','Drop C',[36,43,48,53,57,62]],
  ['dadgad','DADGAD',[38,45,50,55,57,62]],['openD','Open D',[38,45,50,54,57,62]],['openG','Open G',[38,43,50,55,59,62]],
  ['openE','Open E',[40,47,52,56,59,64]],['openC','Open C',[36,43,48,55,60,64]]];
const REF_OPEN=OPEN.slice(); // the standard-intervals neck the CAGED shapes are read from: OPEN, or for a drop tuning the top five strings' standard
const STR_LET=['E','A','D','G','B','e'], STR_NAME=['low E','A','D','G','B','high E'];
let neckBuilt=false;
function tunKind(m=MIDI){const d=m.map((x,i)=>x-STD_MIDI[i]); if(d.every(x=>x===0)) return 'std'; if(d.every(x=>x===d[0])) return 'shift';
  if(d.slice(2).every(x=>x===d[1])&&d[0]===d[1]-2) return 'drop'; return 'other';}
const tunCaged=()=>tunKind()!=='other';
const tunSame=(a,b)=>!!a&&!!b&&a.length===6&&a.every((x,i)=>x===b[i]);
const tunFind=m=>TUNINGS.find(t=>tunSame(t[2],m))||null;
const tunNotes=(m=MIDI)=>m.map(x=>NOTES[x%12]).join(' ');
const tunLabel=(m=MIDI)=>{const t=tunFind(m), n=t?t[1]:'custom'; return t&&t[0]==='std'?'standard':`${/^[A-Z][a-z]/.test(n)?n[0].toLowerCase()+n.slice(1):n} (${tunNotes(m)})`;}; // "drop D (D A D G B E)", "DADGAD (D A D G A D)"
const tunLH=()=>`${STR_NAME[0]} to ${STR_NAME[5]}`; // the order frets are written in: "low E to high E"
const tunOK=m=>Array.isArray(m)&&m.length===6&&m.every(x=>Number.isInteger(x)&&x>=24&&x<=76)&&m.every((x,i)=>!i||x>m[i-1]-12);
function setTuning(m){
  if(!tunOK(m)) m=STD_MIDI;
  MIDI.splice(0,6,...m); OPEN.splice(0,6,...m.map(x=>x%12));
  const d=m[1]-STD_MIDI[1]; REF_OPEN.splice(0,6,...STD_MIDI.map(x=>(x+d+120)%12));
  const L=m.map(x=>NOTES[x%12]);
  STR_LET.splice(0,6,...L.map((n,i)=>i===5&&n===L[0]?n.toLowerCase():n)); // tab writes the top string small when it shares the low one's name
  STR_NAME.splice(0,6,...L.map((n,i)=>i===0?'low '+n:i===5?'high '+n:n));
  if(neckBuilt) relabelNeck();
  return MIDI.slice();
}
function tunKeyNote(){ // the line "What the neck shows" starts with when the guitar isn't in standard tuning
  const k=tunKind(); if(k==='std') return '';
  return `<p class="hint">Tuned ${esc(tunLabel())}: every dot, fret and chord shape is as played in it. ${k==='shift'?'The CAGED shapes are the same as in standard, each note lower.':k==='drop'?'The CAGED shapes hold on the top five strings; the lowest string is a whole step lower, so its notes sit two frets higher than in the shape.':'The CAGED shapes are standard-tuning shapes and don’t apply here, so the positions are five-fret windows named by their frets.'}</p>`;
}
const pcRef=(s,f)=>(REF_OPEN[s]+f)%12; // the note a CAGED shape's fret names, on the standard-intervals neck
const dropOff=()=>tunKind()==='drop'?((OPEN[0]-REF_OPEN[0]+12)%12===10?2:0):0; // a drop tuning's lowest string: two frets higher for the same note
function refToAct(fr,lo=0,hi=NF){ // a CAGED shape's frets (read on the standard-intervals neck) as played in this tuning; a drop string out of reach is left out
  const k=tunKind(); if(k==='other') return null; const out=fr.slice(), o=dropOff();
  if(o&&out[0]!=null){const f=out[0]+o; out[0]=f>NF||(f>0&&(f<lo||f>hi))?null:f;}
  return out;
}
function actToRef(fr){const o=dropOff(); if(!o||fr[0]==null) return fr; const out=fr.slice(); out[0]=fr[0]-o<0?fr[0]-o+12:fr[0]-o; return out;}
const STR_W=[3.2,2.7,2.2,1.7,1.4,1.1];
const NOTES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const KEY_OPTS=['C','C♯/D♭','D','E♭/D♯','E','F','F♯/G♭','G','A♭/G♯','A','B♭/A♯','B']; // a key's name depends on its scale, so the picker gives both
const IV=[
 ['R','root'],['♭2','minor 2nd'],['2','major 2nd'],['♭3','minor 3rd'],['3','major 3rd'],['4','perfect 4th'],
 ['♭5','diminished 5th'],['5','perfect 5th'],['♭6','minor 6th'],['6','major 6th'],['♭7','minor 7th'],['7','major 7th']];
const IV_ALT={'9':'major 9th','♯2':'augmented 2nd','♯4':'augmented 4th','♯5':'augmented 5th','♭4':'diminished 4th','♭♭7':'diminished 7th'};
const COL=['#E9A93A','#A79BD6','#C9B8F0','#3FA7B8','#7FD3E3','#8CC56F','#E0677A','#F08F5E','#B07CC6','#E0A8EE','#5B8FD0','#98BDF2'];
const FAMS={
 major:{name:'Major (diatonic)',steps:[0,2,4,5,7,9,11],modes:[['Ionian (major)',0],['Dorian',1],['Phrygian',2],['Lydian',3],['Mixolydian',4],['Aeolian (natural minor)',5],['Locrian',6]]},
 pent:{name:'Pentatonic',steps:[0,2,4,7,9],modes:[['Major pentatonic',0],['Minor pentatonic',4],['Suspended',1],['Blues minor (Man Gong)',2],['Blues major (Ritusen)',3]]},
 blues:{name:'Blues',steps:[0,3,5,6,7,10],modes:[['Minor blues',0],['Major blues',1]]},
 harm:{name:'Harmonic minor',steps:[0,2,3,5,7,8,11],modes:[['Harmonic minor',0],['Locrian ♮6',1],['Ionian ♯5',2],['Dorian ♯4',3],['Phrygian dominant',4],['Lydian ♯2',5],['Super Locrian ♭♭7',6]]},
 mel:{name:'Melodic minor',steps:[0,2,3,5,7,9,11],modes:[['Melodic minor',0],['Dorian ♭2',1],['Lydian augmented',2],['Lydian dominant',3],['Mixolydian ♭6',4],['Locrian ♮2',5],['Altered',6]]},
 chrom:{name:'All notes',steps:[0,1,2,3,4,5,6,7,8,9,10,11],modes:[['Chromatic',0]]}
};
const TO_DIATONIC={pent:[0,5,4,5,0],blues:[5,4],chrom:[0]}; // the 7-note mode each smaller scale sits in
const RN_SUF={'':'','m':'','°':'°','+':'+','maj7':'maj7','7':'7','m7':'7','m7♭5':'ø7','°7':'°7','m(maj7)':'(maj7)','+maj7':'+maj7','+7':'+7','7♭5':'7♭5','maj7♭5':'maj7♭5','°(maj7)':'°(maj7)','m6':'6','6':'6','sus4':'sus4','sus2':'sus2'};
const MAJ=[0,2,4,5,7,9,11], ROMAN=['I','II','III','IV','V','VI','VII'];
const QUAL={'4,7':'','3,7':'m','3,6':'°','4,8':'+','4,7,11':'maj7','4,7,10':'7','3,7,10':'m7','3,6,10':'m7♭5','3,6,9':'°7',
 '5,7':'sus4','2,7':'sus2','4,7,9':'6','3,7,11':'m(maj7)','4,8,11':'+maj7','4,8,10':'+7','4,6,10':'7♭5','4,6,11':'maj7♭5','3,6,11':'°(maj7)','3,7,9':'m6'};
const FIXED=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['m7',[0,3,7,10]],['maj7',[0,4,7,11]],['sus4',[0,5,7]],['sus2',[0,2,7]],['m6',[0,3,7,9]]];
const X=null;
// Common movable shapes, as fret offsets from the root on the lowest played string (low E to high E). Listed most common first.
// 'open' marks a shape that only works in open position (barred higher up it needs five fingers).
const SHAPES={
 '4,7':[['E shape',[0,2,2,1,0,0]],['A shape',[X,0,2,2,2,0]],['C shape',[X,0,-1,-3,-2,-3]],['D shape',[X,X,0,2,3,2]],['G shape',[0,-1,-3,-3,-3,0]]],
 '3,7':[['Em shape',[0,2,2,0,0,0]],['Am shape',[X,0,2,2,1,0]],['Dm shape',[X,X,0,2,3,1]]],
 '3,6':[['A shape',[X,0,1,2,1,X]],['D shape',[X,X,0,1,3,1]]],
 '4,8':[['E shape',[0,3,2,1,1,0],'open'],['A shape',[X,0,3,2,2,X]],['D shape',[X,X,0,3,3,2]]],
 '4,7,11':[['Drop 3, root on E',[0,X,1,1,0,X]],['A shape',[X,0,2,1,2,0]],['D shape',[X,X,0,2,2,2]]],
 '4,7,10':[['E7 shape',[0,2,0,1,0,0]],['A7 shape',[X,0,2,0,2,0]],['D7 shape',[X,X,0,2,1,2]]],
 '3,7,10':[['Em7 shape',[0,2,0,0,0,0]],['Am7 shape',[X,0,2,0,1,0]],['Dm7 shape',[X,X,0,2,1,1]]],
 '3,6,10':[['Drop 3, root on E',[0,X,0,0,-1,X]],['A shape',[X,0,1,0,1,X]],['D shape',[X,X,0,1,1,1]]],
 '3,6,9':[['Drop 3, root on E',[0,X,-1,0,-1,X]],['A shape',[X,0,1,-1,1,X]],['D shape',[X,X,0,1,0,1]]],
 '3,7,11':[['Drop 3, root on E',[0,X,1,0,0,X]],['A shape',[X,0,2,1,1,0]],['D shape',[X,X,0,2,2,1]]],
 '3,7,9':[['Drop 3, root on E',[0,X,-1,0,0,X]],['A shape',[X,0,2,2,1,2]]],
 '5,7':[['E shape',[0,2,2,2,0,0]],['A shape',[X,0,2,2,3,0]],['D shape',[X,X,0,2,3,3]]],
 '2,7':[['A shape',[X,0,2,2,0,0]],['D shape',[X,X,0,2,3,0]]]
};
const FTAB={'x32000':[null,3,2,0,0,0],'022000':[0,2,3,0,0,0],'x02000':[null,0,2,0,0,0]}; // open shapes books finger differently
const PATTERNS=[['updown','Up and down'],['strings','Two strings'],['thirds','3rds'],['g3','Groups of 3'],['g4','Groups of 4'],['altpick','Alternate picking'],['slurs','Hammer-ons and pull-offs'],
 ['arp','Arpeggio'],['enclose','Enclose chord tones'],['walk','Chord-tone walk']];
// Common progressions as scale degrees (0 = the tonic), so each one follows the key and mode and is labeled with that mode's numerals.
const PROGS=[
 ['one','One chord',[0]],
 ['two','Two-chord vamp',[0,3]],
 ['145','Three-chord rock',[0,3,4,0]],
 ['pop','Pop',[0,4,5,3]],
 ['sad','Pop, starting on vi',[5,3,0,4]],
 ['50s','Doo-wop (50s)',[0,5,3,4]],
 ['251','Jazz ii V I',[1,4,0,0]],
 ['flat7','Mixolydian rock',[0,6,3,0]],
 ['epic','Minor epic',[0,5,2,6]],
 ['andalusian','Andalusian cadence',[0,6,5,4]],
 ['blues','12-bar blues',[0,0,0,0,3,3,0,0,4,3,0,4]]
];
const PROG_BY={}; PROGS.forEach(([id,name,degs])=>PROG_BY[id]={id,name,degs});
// Progressions named for their own chords keep those chords in any mode: [semitones above the key, triad, 7th chord]
// for each degree they use, with a minor-key version where the progression has one.
const PROG_FIX={
 flat7:{maj:{0:[0,'','7'],6:[10,'','maj7'],3:[5,'','maj7']}},
 epic:{min:{0:[0,'m','m7'],5:[8,'','maj7'],2:[3,'','maj7'],6:[10,'','7']}},
 andalusian:{min:{0:[0,'m','m7'],6:[10,'','7'],5:[8,'','maj7'],4:[7,'','7']}},
 blues:{maj:{0:[0,'','7'],3:[5,'','7'],4:[7,'','7']},min:{0:[0,'m','m7'],3:[5,'m','m7'],4:[7,'','7']}},
 '251':{maj:{1:[2,'m','m7'],4:[7,'','7'],0:[0,'','maj7']},min:{1:[2,'°','m7♭5'],4:[7,'','7'],0:[0,'m','m7']}}
};
function progHome(id,A){ // the mode a progression named for its own chords lives in, seen from a focus with 7 notes A: [steps, name, 'min' or 'maj']
  const fx=PROG_FIX[id], m=A.includes(3)&&!A.includes(4), v=fx[m?'min':'maj']?(m?'min':'maj'):fx.maj?'maj':'min';
  return v==='min'?(id==='251'?[[0,2,3,5,7,8,11],'harmonic minor',v]:[[0,2,3,5,7,8,10],'minor',v]):id==='flat7'?[[0,2,4,5,7,9,10],'Mixolydian',v]:[[0,2,4,5,7,9,11],'major',v];
}
function homeLetter(key,A,H,id){ // a borrowed mode keeps the focus key's letter, unless that needs double sharps or flats (C♯ minor, not D♭ minor)
  const l=letterOf(spellIn(key,A)(key)), lt=H[2]===3&&H[6]===10?[[6,11]]:id==='blues'?[[6,10],[2,3]]:[]; // a minor mode's V takes the raised 7th; a blues's 7th chords, ♭7 and ♭3
  return H.map((x,i)=>[i,x]).concat(lt).every(([i,x])=>Math.abs(accOf(l+i,(key+x)%12))<2)?l:tonicLetter(key,H);
}
function spellAt(key,A,tl){const k=key+':'+A.join()+':'+tl; return SPELL[k]||(SPELL[k]=speller(key,A,tl));}
function progChords(id,k,sev){ // a common progression's chords, bar by bar, in a key and 7-note mode k ({key,fam,mode})
  const P=PROG_BY[id]||PROG_BY.pop, A=steps7(k.fam,k.mode), fx=PROG_FIX[P.id], H=fx&&progHome(P.id,A)[0], hl=fx?homeLetter(k.key,A,H,P.id):null, sp=fx?spellAt(k.key,H,hl):spellIn(k.key,A); // a borrowed chord is spelled from the mode it comes from
  const tl=hl??letterOf(sp(k.key)), at=(p,suf)=>chordIn(parseChord(sp(p)+suf)?sp(p)+suf:NOTES[p]+suf,k.key,tl); // numerals count letters from the tonic as spelled
  if(fx){const set=fx[A.includes(3)&&!A.includes(4)?'min':'maj']||fx.maj||fx.min; return P.degs.map(d=>at((k.key+set[d][0])%12,set[d][sev?2:1]));}
  return P.degs.map(d=>{const r=A[d], q=QUAL[[2,4].concat(sev?[6]:[]).map(j=>(A[(d+j)%7]-r+12)%12).join(',')]; return q!==undefined?at((k.key+r)%12,q):{name:sp((k.key+r)%12)+'*',roman:ROMAN[d]};});
}
function progRomans(id){const M=mineProg(id); if(M){const tl=letterOf(spellIn(cur.key,cur.A7)(cur.key)); return mineBars(M).map(x=>chordIn(x.name,cur.key,tl).roman);} const P=PROG_BY[id]||PROG_BY.pop; if(P.id==='one'&&cur.pchords) return [overList()[D.chord].roman]; return PROG_FIX[P.id]?progChords(P.id,followKey(),D.sev).map(c=>c.roman):P.degs.map(d=>cur.pchords?cur.pchords[d].roman:ROMAN[d]);}
function progLabel(id){const M=mineProg(id); if(M){const n=mineBars(M).map(x=>x.name); return `${esc(M.name)}: ${n.length>8?n.slice(0,8).join(' ')+' …':n.join(' ')}`;} const S=songProg(id); if(S) return `${esc(S.name)}: ${S.chords.length>8?S.chords.slice(0,8).join(' ')+' …':S.chords.join(' ')}`; const P=PROG_BY[id]||PROG_BY.pop; return P.degs.length>6?P.name:`${P.name}: ${progRomans(P.id).join(' ')}`;}
