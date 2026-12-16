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
// ---------- typed chords (a song's own progression) ----------
// Chord symbols as people write them: A, E6, Dmaj7, F#m7, Bb, Gsus4, C/G (a slash chord: the note after the slash is the lowest).
// "(A, E6, Dmaj7) x2" repeats a group; each chord gets one bar, so write a chord twice to hold it for two.
const CHORD_SUF={'':[0,4,7],'maj':[0,4,7],'M':[0,4,7],'m':[0,3,7],'min':[0,3,7],'-':[0,3,7],'5':[0,7],
 '6':[0,4,7,9],'m6':[0,3,7,9],'7':[0,4,7,10],'maj7':[0,4,7,11],'M7':[0,4,7,11],'Δ':[0,4,7,11],'Δ7':[0,4,7,11],
 'm7':[0,3,7,10],'min7':[0,3,7,10],'-7':[0,3,7,10],'mmaj7':[0,3,7,11],'m(maj7)':[0,3,7,11],
 'sus2':[0,2,7],'sus4':[0,5,7],'sus':[0,5,7],'7sus4':[0,5,7,10],'add9':[0,2,4,7],'madd9':[0,2,3,7],
 '9':[0,2,4,7,10],'m9':[0,2,3,7,10],'maj9':[0,2,4,7,11],'dim':[0,3,6],'°':[0,3,6],'o':[0,3,6],
 'dim7':[0,3,6,9],'°7':[0,3,6,9],'o7':[0,3,6,9],'m7♭5':[0,3,6,10],'ø':[0,3,6,10],'ø7':[0,3,6,10],'aug':[0,4,8],'+':[0,4,8],
 '+7':[0,4,8,10],'add11':[0,4,5,7],'69':[0,2,4,7,9],'m(add9)':[0,2,3,7],
 'madd11':[0,3,5,7],'m(add11)':[0,3,5,7],'m7add11':[0,3,5,7,10],'m7(add11)':[0,3,5,7,10],'m11':[0,2,3,5,7,10],'11':[0,2,4,5,7,10],
 '6sus2':[0,2,7,9],'7sus2':[0,2,7,10],'maj7sus2':[0,2,7,11],'maj7add11':[0,4,5,7,11],
 '+maj7':[0,4,8,11],'7♭5':[0,4,6,10],'maj7♭5':[0,4,6,11],'°(maj7)':[0,3,6,11]}; // every name QUAL gives a chord reads back
const LETTER={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
// ---------- spelling ----------
// A note's name depends on its key: each scale uses every letter once, so E major has G♯ (not A♭) and D♭ major has G♭.
const LET='CDEFGAB', LETPC=[0,2,4,5,7,9,11];
const accOf=(l,p)=>((p-LETPC[((l%7)+7)%7])%12+18)%12-6; // half steps from a letter's natural note to a pitch
function nm(l,p){const a=accOf(l,p); return LET[((l%7)+7)%7]+(a>0?'♯'.repeat(a):'♭'.repeat(-a));}
const letterOf=name=>LET.indexOf(String(name)[0]);
const rootName=c=>(/^[A-G][♯♭]*/.exec(c.name)||[NOTES[c.root]])[0];
function steps7(fam,mode){const f=FAMS[fam], rot=f.modes[mode][1]; return f.steps.map((_,i)=>(f.steps[(i+rot)%7]-f.steps[rot]+12)%12).sort((a,b)=>a-b);}
function parentMinor(A){for(const fam of ['harm','mel']) for(let m=0;m<7;m++) if(steps7(fam,m).join()===A.join()){const r=FAMS[fam].modes[m][1]; return {rot:r,off:FAMS[fam].steps[r]};} return null;}
function tonicLetter(key,A){ // a natural note keeps its letter; a black key takes the spelling whose scale needs fewer sharps and flats (F♯ and E♭ on a tie)
  if(NOTES[key].length===1) return LET.indexOf(NOTES[key]);
  const pm=parentMinor(A); // harmonic and melodic minor modes take their letters from the natural minor they come from (G♯ harmonic minor, not A♭)
  if(pm) return (tonicLetter((key-pm.off+12)%12,[0,2,3,5,7,8,10])+pm.rot)%7;
  let best=null;
  for(let l=0;l<7;l++){
    if(Math.abs(accOf(l,key))>1) continue;
    let n=0; A.forEach((x,i)=>{const a=Math.abs(accOf(l+i,(key+x)%12)); n+=a+(a>1?2:0);});
    if(!best||n<best.n||(n===best.n&&NOTES[key][0]===LET[l])) best={l,n};
  }
  return best.l;
}
function speller(key,A,tl){ // pitch -> name, seen from a key and its 7-note scale (A: semitones above the key, low to high)
  tl=tl??tonicLetter(key,A); const S=new Set(A);
  return p=>{
    const iv=((p-key)%12+12)%12, i=A.indexOf(iv); if(i>=0) return nm(tl+i,p);
    const n=nm(tl+(+/\d/.exec(labIn(iv,S)[0])[0])-1,p);
    return /♯♯|♭♭|E♯|B♯|F♭|C♭/.test(n)?NOTES[p]:n; // a note outside the key takes its plainest name
  };
}
const SPELL={};
function spellIn(key,A){const k=key+':'+A.join(); return SPELL[k]||(SPELL[k]=speller(key,A));}
function noteName(p,key=cur.key){const o=key===cur.key&&cur.oname&&cur.oname.get(p); return o||spellIn(key,cur.A7)(p);} // a note's name in the focus key (a borrowed note, as the chord that borrows it spells it)
function keyName(key=cur.key){return noteName(key,key);}
function songSpell(sk){ // a song's notes, spelled from its key the way its home chord is written
  const key=sk.key??0, home=(sk.chords||[]).find(n=>{const c=parseChord(n); return c&&c.root===key;});
  return speller(key,sk.minor?steps7('major',5):MAJ,home?letterOf(home):undefined);
}
function songKey(sk){return `${songSpell(sk)(sk.key??0)} ${sk.minor?'minor':'major'}`;}
function chordDeg(r,rel){ // which degree of its chord a note is (1 to 7, or 9), from its distance above the root
  const h=x=>rel.includes(x);
  return [1,2,h(3)||h(4)?9:2,h(4)?2:3,3,4,h(7)?4:5,5,h(4)&&!h(7)?5:6,h(3)&&h(6)&&!h(10)&&!h(11)?7:6,7,7][r];
}
function chordIv(c,r){ // a note's degree in a chord, from its formula: ♯5 in an augmented chord, ♭♭7 in a diminished 7th
  const y=degSym(r,chordDeg(r,c.rel.slice(0,c.core??c.rel.length)));
  return y==='R'?IV[0]:[y,y===IV[r][0]?IV[r][1]:IV_ALT[y]||IV[r][1]];
}
function degSym(r,deg){const a=((r-MAJ[(deg-1)%7])%12+18)%12-6; return deg===1&&!a?'R':(a>0?'♯'.repeat(a):'♭'.repeat(-a))+deg;}
function chordSpell(c){ // each note of a chord with its name and degree, spelled from the chord's root letter
  const L=letterOf(c.name), core=c.core??c.rel.length, base=c.rel.slice(0,core), bl=c.bass!==undefined?letterOf(c.name.split('/')[1]):-1;
  return c.rel.map((r,k)=>{
    const deg=k>=core&&bl>=0?((bl-L+7)%7)+1:chordDeg(r,base), p=(c.root+r)%12;
    return {p,deg,sym:degSym(r,deg),name:L>=0?nm(L+deg-1,p):NOTES[p]};
  });
}
function parseChord(t){
  const m=/^([A-Ga-g])(##|♯♯|bb|♭♭|[#♯b♭]?)([^/]*)(?:\/([A-Ga-g])(##|♯♯|bb|♭♭|[#♯b♭]?))?$/.exec(String(t).trim()); if(!m) return null; // a double sharp or flat too (F♯♯° in G♯ harmonic minor)
  const suf=m[3].replace(/b(?=5)/,'♭').replace(/#(?=5)/,'♯'), rel=CHORD_SUF[suf]; if(!rel) return null;
  const note=(l,a)=>(LETTER[l.toUpperCase()]+(/[#♯]/.test(a)?a.length:/[b♭]/.test(a)?-a.length:0)+24)%12, acc=a=>a?(/[#♯]/.test(a)?'♯':'♭').repeat(a.length):'';
  const root=note(m[1],m[2]), name=m[1].toUpperCase()+acc(m[2])+suf;
  if(!m[4]||note(m[4],m[5])===root) return {root,rel,name};
  return {root,rel,name:`${name}/${m[4].toUpperCase()}${acc(m[5])}`,bass:note(m[4],m[5])}; // a slash chord: the note after the slash is the lowest
}
function parseChords(text){
  // each chord is a bar; [C G] splits one bar between chords, and [C . . G] gives C three beats and G one
  let t=String(text||'').replace(/\[([^\[\]]*)\]/g,(_,g)=>' '+(g.trim().split(/[\s,]+/).filter(Boolean).join('~')||'[]')+' ');
  for(let i=0;i<5&&/\(/.test(t);i++) t=t.replace(/\(([^()]*)\)\s*(?:[x×*]\s*(\d+))?/g,(_,g,n)=>Array(Math.min(+n||1,16)).fill(g).join(','));
  const bars=[], bad=[];
  t.split(/[\s,|]+/).filter(Boolean).forEach(tok=>{
    const rep=/^[x×*](\d+)$/.exec(tok);
    if(rep){const last=bars[bars.length-1]; if(last) for(let i=1;i<Math.min(+rep[1],16);i++) bars.push(last); return;}
    if(tok.includes('~')){
      const names=[]; let ok=true;
      tok.split('~').forEach(x=>{ if(/^[.\/%]$/.test(x)){ if(names.length) names.push(names[names.length-1]); else ok=false; } else {const c=parseChord(x); if(c) names.push(c.name); else {ok=false; bad.push(x);}} });
      if(!ok){ if(!bad.length) bad.push(`[${tok.split('~').join(' ')}]`); return; }
      const segs=[]; names.forEach((n,i)=>{const L=segs[segs.length-1], a=i/names.length, b=(i+1)/names.length; if(L&&L.name===n) L.to=b; else segs.push({name:n,from:a,to:b});});
      bars.push(segs); return;
    }
    const c=parseChord(tok); if(c) bars.push([{name:c.name,from:0,to:1}]); else bad.push(tok);
  });
  const B=bars.slice(0,64);
  return {chords:B.flatMap(b=>b.map(x=>x.name)),bars:B,bad};
}
const RN12=['I','♭II','II','♭III','III','IV','♯IV','V','♭VI','VI','♭VII','VII'];
const DEG12=['1','♭2','2','♭3','3','4','♯4','5','♭6','6','♭7','7'];
function chordIn(name,key,tl=tonicLetter(key,MAJ)){ // a typed chord as a chord of this key, with its roman numeral
  // the numeral counts letters up from the key's tonic letter (tl), with a sharp or flat against the major scale: in C, G♯° is ♯v° and G♭7 is ♭V7
  const c=parseChord(name), d=(c.root-key+12)%12, rel=[...c.rel], suf=c.name.replace(/^[A-G][♯♭]?/,'').replace(/\/.*/,'');
  const deg=(n,p,tab)=>{const i=((letterOf(n)-tl)%7+7)%7, a=((p-key-MAJ[i])%12+18)%12-6; return Math.abs(a)>1?tab[(p-key+12)%12]:(a>0?'♯':a<0?'♭':'')+tab[MAJ[i]];};
  const rn=deg(c.name,c.root,RN12), minor=rel.includes(3)&&!rel.includes(4), q=QUAL[rel.slice(1).join(',')]; // dim, aug and half-diminished get °, + and ø
  const out={root:c.root,rel,name:c.name,roman:(minor?rn.toLowerCase():rn)+(q!==undefined?RN_SUF[q]??q:suf.replace(/^(m|min|-)(?!aj)/,''))};
  if(c.bass!==undefined){ // over another bass note: C/G is C with G lowest; C/B adds the B
    const b=(c.bass-c.root+12)%12; out.bass=c.bass; out.core=rel.length; if(!rel.includes(b)) rel.push(b);
    out.roman+='/'+deg(c.name.split('/')[1],c.bass,DEG12);
  }
  out.tones=rel.map(x=>(d+x)%12); return out;
}
function songProg(id){ // a song with typed chords, used as a progression in Drill
  if(!/^song:/.test(id||'')) return null;
  let sk=null; try{sk=LOG.skills[id];}catch(e){return null;}
  if(!sk||!sk.chords||!sk.chords.length) return null;
  const k=songPart(id), bars=[];
  songParts(sk).forEach((p,j)=>{ if(k<0||j===k) parseChords(p.text).bars.forEach(b=>bars.push({segs:b,part:sk.parts?j:-1})); });
  if(!bars.length) sk.chords.forEach(n=>bars.push({segs:[{name:n,from:0,to:1}],part:-1}));
  const B=bars.slice(0,64);
  return {id,name:sk.name,chords:B.flatMap(b=>b.segs.map(x=>x.name)),bars:B,part:k>=0?sk.parts[k].name:null,voicings:sk.voicings||{}};
}
// ---------- strum patterns for a song and its parts ----------
// A song has one strum pattern; any part can have its own instead. Drill's live pattern belongs to the song,
// or to the part being practiced when that part has its own.
function partStrum(id,k){const sk=LOG.skills[id]; return sk&&sk.parts&&sk.parts[k]&&sk.parts[k].strum||null;}
function strumKey(){const id=songNow(); if(!id) return null; const k=songPart(id); return k>=0&&partStrum(id,k)?`${id}#${k}`:id;}
function strumAt(key){const [id,k]=key.split('#'), sk=LOG.skills[id]; return (k===undefined?sk.strum:sk.parts[+k].strum)||null;}
function writeStrum(key,strum){
  const [id,k]=key.split('#'), sk=LOG.skills[id]; if(!sk) return;
  if(k===undefined){setSong(id,{strum}); return;}
  const parts=songParts(sk).map((p,j)=>{const q={...p}; if(j===+k){if(strum) q.strum=strum; else delete q.strum;} return q;});
  setSong(id,{parts});
}
function patOf(sp){const P=sp&&sp.pat==='custom'&&sp.custom?{id:'custom',name:'Your pattern',res:sp.custom.res,steps:sp.custom.steps}:RPAT[sp&&RPAT[sp.pat]?sp.pat:'faithful']; return {...P,swing:sp&&sp.pat?!!sp.swing:!!P.swing};}
function patFor(part){ // the pattern a bar plays: the live one, its part's own, or the song's
  const id=songNow(), live={...curPat(),swing:!!R.swing,live:true}; if(!id) return live;
  const key=part>=0&&partStrum(id,part)?`${id}#${part}`:id;
  return key===strumKey()?live:patOf(strumAt(key));
}
function songPart(id){ // the part of a song Drill plays, or -1 for the whole song
  const sk=LOG.skills[id], k=(saved.spart||{})[id];
  return sk&&sk.parts&&k>=0&&k<sk.parts.length&&parseChords(sk.parts[k].text).chords.length?k:-1;
}
function parseFrets(t){ // "000220", "x02220", "x 0 2 2 2 0" or "10-12-12-11-10-x", low E to high E
  t=String(t||'').trim().toLowerCase(); if(!t) return null;
  const parts=/[\s,\-\/]/.test(t)?t.split(/[\s,\-\/]+/).filter(Boolean):t.split('');
  if(parts.length!==6) return null;
  const f=parts.map(x=>x==='x'?null:/^\d{1,2}$/.test(x)&&+x<=NF?+x:undefined);
  return f.includes(undefined)||f.every(x=>x===null)?null:f;
}
function autoVoicing(name,key){ // what Fretmap would play for a typed chord in open position
  const c=chordIn(name,key), keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi};
  Object.assign(cur,{chord:c,chordPcs:new Set(c.tones.map(t=>(key+t)%12)),lo:0,hi:4});
  let v=null; try{v=findVoicing();}catch(e){} Object.assign(cur,keep); return v&&v.frets;
}
const fretText=f=>f.map(x=>x===null?'x':x).join(f.some(x=>x>9)?' ':'');
const upDown=X=>X.length<2?X:[...X,...X.slice(1,-1).reverse()];
const GUIDES=[['full','Show whole shape'],['next','Show next note only'],['blind','Hide shape while playing']];
const SUBS=[[1,'Quarters'],[2,'8ths'],[3,'Triplets'],[4,'16ths']];
const pc=(s,f)=>(OPEN[s]+f)%12;
const rnd=n=>Math.floor(Math.random()*n);
const ivOf=(p,key)=>(pc(p.s,p.f)-key+12)%12;

// ---------- persistence ----------
const KEY='fret-iv-v1';
const DRILL_DEF={pattern:'updown',guide:'full',ref:'key',sev:true,sub:2,ramp:0,click:true,notes:true,pad:false,chord:0,resolve:'key',line:'scale',prog:'one',plan:'line',sbg:'',pick:'arp',tech:'any',over:'through',where:'focus',b2:1};
let saved={hits:0,total:0,streak:0,best:0,weights:Array(12).fill(1),sound:true,labels:'iv',bpm:80,
  focus:{key:0,fam:'major',mode:0,pos:-1},drill:{...DRILL_DEF}};
const RHY_DEF={pat:'faithful',custom:{res:8,steps:'x.xx.xxx'},swing:false};
try{const raw=localStorage.getItem(KEY); if(raw){const o=JSON.parse(raw); saved=Object.assign(saved,o);
  if(!o.focus) saved.focus={key:0,fam:'major',mode:0,pos:-1}; saved.drill=Object.assign({...DRILL_DEF,b2:0},o.drill||{}); if(!saved.bpm) saved.bpm=80;}}catch(e){}
if(!tunOK(saved.tune)) saved.tune=STD_MIDI.slice(); setTuning(saved.tune); // the guitar's tuning, low to high, kept with the settings
saved.rhythm=Object.assign({...RHY_DEF},saved.rhythm||{});
saved.fold=saved.fold||{}; // explanation blocks you collapsed
['bshut','vdots','vbuilt','qall','exhow'].forEach(k=>{if(saved.fold[k]===undefined) saved.fold[k]=true;}); // the phone builder and the chord card's explainers start folded
const fold=(k,sum,body)=>`<details class="fold" data-fold="${k}"${saved.fold[k]?'':' open'}><summary>${sum}</summary>${body}</details>`;
if(!FAMS[saved.focus.fam]) saved.focus={key:0,fam:'major',mode:0,pos:-1};
function save(){try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(e){}}
const F=saved.focus, D=saved.drill, R=saved.rhythm;
if(D.prog==='mine-sketch') D.prog='pop'; // a sketch isn't saved, so a reload can't come back to it
// one Add 7ths switch: Explore's chords and Drill's share D.sev
delete saved.lkSev; Object.defineProperty(saved,'lkSev',{get(){return !!D.sev;},set(v){D.sev=!!v;},enumerable:false,configurable:true});
// One builder: what you play over (one chord, a progression or a song), how you play each chord (strummed, picked,
// strummed then picked, a scale line or chord tones), the strum and the pick, the technique, and where on the neck. A scale line or chord tones over
// one chord runs on the scale-line engine; everything else runs on the progression player.
const LINE_PATS=['updown','thirds','g3','g4','strings'], TONE_PATS=['arp','enclose','walk'];
const isLinePlan=p=>p==='line'||p==='tones';
if(!D.b2){ // settings from before the builder: Scale lines become a scale line or chord tones over one chord
  if(D.line==='scale'){D.prog='one'; D.plan=TONE_PATS.includes(D.pattern)?'tones':'line';}
  if(D.pattern==='altpick'||D.pattern==='slurs'){D.tech=D.pattern; D.pattern='updown';}
  D.b2=1;
}
// Strumming can be a strum pattern or boom-chuck, and picking an arpeggio, crosspicking or Travis picking, so Strum,
// then pick pairs any of them. Before Strum and Pick had rows of their own, the bluegrass styles were ways to play each chord.
const PICK_CH=[['arp','Arpeggio'],['roll','Crosspick'],['thumb','Travis']];
const PLAN_OLD={boom:['strum','boom','arp'],roll:['arp','','roll'],thumb:['arp','','thumb']};
function planFix(x){ // an old setup or Drill's own settings, brought up to date in place
  const o=PLAN_OLD[x.plan]; if(o){x.plan=o[0]; x.sbg=o[1]; x.pick=o[2];}
  if(x.sbg!=='boom') x.sbg=''; if(!PICK_CH.some(p=>p[0]===x.pick)) x.pick='arp';
  return x;
}
// triads: which three strings, which inversion, and how each triad is played
const TSTR=[['gbe','G B e',[3,4,5]],['dgb','D G B',[2,3,4]],['adg','A D G',[1,2,3]],['ead','E A D',[0,1,2]]];
const TINV=[['root','Root'],['1st','1st'],['2nd','2nd'],['turn','All in turn'],['close','Closest']];
const TPLAY=[['once','Strum once'],['pattern','Strum pattern'],['pick','Pick']];
planFix(D);
if(!TSTR.some(x=>x[0]===D.tstr)) D.tstr='gbe'; if(!TINV.some(x=>x[0]===D.tinv)) D.tinv='close'; if(!TPLAY.some(x=>x[0]===D.tplay)) D.tplay='once';
const strums=x=>x.plan==='strum'||x.plan==='both'||x.plan==='mix', picks=x=>x.plan==='arp'||x.plan==='both';
const isBG=x=>strums(x)&&x.sbg==='boom'||picks(x)&&x.pick!=='arp'; // a bluegrass style is playing, so the open position
function fixLine(){ // the engine follows the builder; a pattern always fits the way you play
  if(D.plan==='line'&&!LINE_PATS.includes(D.pattern)) D.pattern=LINE_PATS.includes(D.lpat)?D.lpat:'updown';
  if(D.plan==='tones'&&!TONE_PATS.includes(D.pattern)) D.pattern=TONE_PATS.includes(D.tpat)?D.tpat:'arp';
  if(D.plan==='line') D.lpat=D.pattern; if(D.plan==='tones') D.tpat=D.pattern;
  D.line=isLinePlan(D.plan)&&D.prog==='one'?'scale':'prog';
}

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
// ---------- triads: the chord's three notes, one on each of three neighbouring strings ----------
const INV_NAME=['Root position','1st inversion','2nd inversion'];
const tStrings=k=>(TSTR.find(x=>x[0]===k)||TSTR[0])[2];
const tSetName=k=>(TSTR.find(x=>x[0]===k)||TSTR[0])[1];
// each CAGED shape as frets from its root, low E to high e (x: not played): a triad lives inside the shape that has all three of its notes
const CAGED_T={maj:[['C',[null,0,-1,-3,-2,-3]],['A',[null,0,2,2,2,0]],['G',[0,-1,-3,-3,-3,0]],['E',[0,2,2,1,0,0]],['D',[null,null,0,2,3,2]]],
  min:[['Cm',[null,0,-2,-3,-2,0]],['Am',[null,0,2,2,1,0]],['Gm',[0,-2,-3,-3,0,0]],['Em',[0,2,2,0,0,0]],['Dm',[null,null,0,2,3,1]]]};
function triadShape(ch,fr){ // the chord's CAGED shape that holds this triad (C's A shape), or ''
  const r=ch.rel, fam=r[1]===4&&r[2]===7?'maj':r[1]===3&&r[2]===7?'min':null; if(!fam||!tunCaged()) return '';
  fr=actToRef(fr); const pc=pcRef; // the CAGED shapes are read on the standard-intervals neck
  // C and D shapes share their top-string triads an octave apart: the shape whose root sits lower on the neck names it
  let best=null;
  for(const [nm,off] of CAGED_T[fam]){const rs=off.findIndex(o=>o!==null);
    for(let rf=0;rf<=NF;rf++){ if(pc(rs,rf)!==ch.root) continue;
      if(off.some(o=>o!==null&&rf+o<0)) continue;
      if(fr.every((f,s)=>f===null||off[s]!==null&&rf+off[s]===f)&&(!best||rf<best.rf)) best={nm:nm.replace(/m$/,''),rf};}}
  return best?best.nm:'';
}
function triadList(ch,key){
  // every close triad of the chord on these strings, up to fret 15, low to high: one chord note per string, within 4 frets
  const S=tStrings(key), r=ch.rel; if(!r||r.length<3) return [];
  const T=[0,1,2].map(i=>(ch.root+r[i])%12), out=[], seen=new Set();
  const at=(s,p)=>{const L=[]; for(let f=0;f<=NF;f++) if(pc(s,f)===p) L.push(f); return L;};
  for(const perm of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]])
    for(const a of at(S[0],T[perm[0]])) for(const b of at(S[1],T[perm[1]])) for(const c of at(S[2],T[perm[2]])){
      const f3=[a,b,c], fz=f3.filter(f=>f>0); if(fz.length&&Math.max(...fz)-Math.min(...fz)>4) continue;
      if(f3.some(f=>f===0)&&fz.some(f=>f>4)) continue;
      const fr=[null,null,null,null,null,null]; S.forEach((s,i)=>fr[s]=f3[i]);
      const id=fr.join(); if(seen.has(id)||!fingering(fr)) continue; seen.add(id);
      out.push({frets:fr,inv:perm[0],degs:perm,lo:Math.min(...f3),hi:Math.max(...f3),shape:triadShape(ch,fr)});
    }
  return out.sort((x,y)=>x.lo-y.lo||x.hi-y.hi);
}
function triadInBox(v,lo,hi){return v.frets.every(f=>f===null||(f>0?f>=lo&&f<=hi:lo<=1));}
function triadPick(ch,prev,o={}){
  // the triad to play: in the box when one fits, of the inversion asked for; Closest moves the least from the last chord,
  // All in turn goes root, 1st, 2nd up the neck, one a pass
  const key=o.str||D.tstr, inv=o.inv||D.tinv, L=triadList(ch,key); if(!L.length) return null;
  const lo=o.lo??cur.lo, hi=o.hi??cur.hi, whole=o.whole??cur.whole, mid=whole?5:(lo+hi)/2;
  const avg=v=>v.frets.filter(f=>f!==null).reduce((a,f)=>a+f,0)/3, far=v=>Math.abs(avg(v)-mid);
  const box=whole?L:L.filter(v=>triadInBox(v,lo,hi)), P=box.length?box:L, near=A=>A.slice().sort((x,y)=>far(x)-far(y))[0];
  const I={root:0,'1st':1,'2nd':2}[inv];
  if(I!==undefined){const A=P.filter(v=>v.inv===I); return near(A.length?A:L.filter(v=>v.inv===I))||near(P);}
  if(inv==='turn'){
    const r0=L.indexOf(near(P.filter(v=>v.inv===0).length?P.filter(v=>v.inv===0):L.filter(v=>v.inv===0))||near(P)), k=(o.turn??st.tturn??0)%3;
    let i=r0+k; if(i>=L.length) i=Math.max(0,i-3); return L[i];
  }
  if(!prev) return near(P.filter(v=>v.inv===0).length?P.filter(v=>v.inv===0):P);
  const d=v=>v.frets.reduce((a,f,s)=>a+(f===null?0:Math.abs(f-(prev.frets[s]??f))),0);
  return P.slice().sort((x,y)=>d(x)-d(y)||far(x)-far(y))[0];
}
const triName=ch=>{const r=ch.rel, q=r&&r.length>=3?QUAL[`${r[1]},${r[2]}`]:null; return (ch.name.match(/^[A-G][♭♯#b]*/)||[''])[0]+(q??'');}; // G7's triad is G
const triadVoicing=v=>v&&{name:`${INV_NAME[v.inv]} on ${tSetName(D.tstr)}`,frets:v.frets,tri:v};
function qname(q,rel){return q!==null?q:'('+rel.slice(1).map(x=>IV[x][0]).join(' ')+')';}
function buildChords(){
  const key=cur.key, A=[...cur.set].sort((a,b)=>a-b);
  if(A.length===7){
    return A.map((d,i)=>{
      const tones=[0,2,4].concat(D.sev?[6]:[]).map(k=>A[(i+k)%7]);
      const rel=tones.map(t=>(t-d+12)%12);
      const q=QUAL[rel.slice(1).join(',')]??null;
      let rn=ROMAN[i]; if(rel[1]===3) rn=rn.toLowerCase();
      const a=d-MAJ[i], acc=a<0?'♭'.repeat(-a):'♯'.repeat(a);
      return {root:(key+d)%12,tones,rel,name:noteName((key+d)%12)+qname(q,rel),roman:acc+rn+(q===null?'*':(RN_SUF[q]??''))};
    });
  }
  let list=FIXED.filter(([q,r])=>r.every(x=>cur.set.has(x)));
  if(!list.length){ // no standard chord fits: stack every other scale tone from the root
    const r=[A[0],A[2],A[4]].filter(x=>x!==undefined);
    list=[[QUAL[r.slice(1).join(',')]??null,r]];
  }
  return list.map(([q,r])=>({root:key,tones:r,rel:r,name:keyName(key)+qname(q,r),roman:(r[1]===3?'i':'I')+(q===null?'*':(RN_SUF[q]??''))}));
}
function parentChords(){ // a smaller scale borrows the chords of the 7-note mode it sits in, for progressions
  const m=TO_DIATONIC[F.fam]; if(!m) return null;
  const fam=FAMS.major, rot=fam.modes[m[F.mode]||0][1], own=cur.set;
  cur.set=new Set(fam.steps.map((_,i)=>(fam.steps[(i+rot)%7]-fam.steps[rot]+12)%12));
  const out=buildChords(); cur.set=own; return out;
}
let cur={};
function refresh(){
  fixLine();
  if(typeof syncStrum==='function') syncStrum();
  cur.set=scaleSet();
  cur.key=F.key>=0?F.key:(cur.lastKey??0);
  {const fk=followKey(); cur.A7=steps7(fk.fam,fk.mode);} // the 7-note scale that spells every note name
  cur.pos=positions(F.key);
  if(cur.pos.length&&D.where==='open') F.pos=cur.pos[0].lo; // open position and each shape in turn follow the key's boxes
  if(cur.pos.length&&D.where==='cycle'&&!cur.pos.some(p=>p.lo===F.pos)) F.pos=cur.pos[0].lo;
  let p=cur.pos.find(p=>p.lo===F.pos);
  if(!p&&F.pos>=0){const lo=Math.min(NF-4,F.pos); p={lo,hi:lo+4,label:`Frets ${lo}–${lo+4}`,custom:true};}
  cur.custom=p&&p.custom?p:null;
  cur.lo=p?p.lo:0; cur.hi=p?p.hi:NF; cur.whole=!p; cur.posLabel=p?p.label:'Whole neck';
  cur.allowed=[...cur.set].filter(x=>x).sort((a,b)=>a-b);
  cur.chords=buildChords();
  cur.bshape=boxShape(p);
  cur.pchords=cur.chords.length===7?cur.chords:parentChords();
  if(D.chord>=overList().length) D.chord=0;
  cur.chord=cur.chords[D.chord]||cur.chords[0];
  cur.chordPcs=new Set(cur.chord.tones.map(t=>(cur.key+t)%12));
  cur.voicing=cur.whole?neckVoicing():findVoicing();
  cur.prog=null;
  if(/^mine-/.test(D.prog)&&logReady()&&!mineProg(D.prog)) D.prog='pop'; // your progression was deleted
  const song=D.line==='prog'&&songProg(D.prog), mine=D.line==='prog'&&!song&&mineProg(D.prog);
  if(D.line==='prog'&&(cur.pchords||song||mine)){
    // each chord of the progression, voiced inside the box (frets 0–4 gives open chords); a song brings its own chords
    // a bar split between chords gives each chord its own entry, with the part of the bar it covers (from and to, 0 to 1)
    const stl=song&&LOG.skills[song.id]?letterOf(songSpell(LOG.skills[song.id])(cur.key)):undefined; // the song's chords count up from its key as the song spells it
    const ktl=letterOf(spellIn(cur.key,cur.A7)(cur.key));
    const items=mine?mineBars(mine).map(x=>({ch:chordIn(x.name,cur.key,ktl),bar:x.bar,from:x.from,to:x.to,part:-1,own:x.frets})) // your own: each bar keeps the shape you built
      :song?song.bars.flatMap((b,bar)=>b.segs.map(x=>({ch:chordIn(x.name,cur.key,stl),bar,from:x.from,to:x.to,part:b.part})))
      :D.prog==='one'?[{ch:overList()[D.chord],bar:0,from:0,to:1,part:-1}] // one chord: the one picked in the Over row
      :PROG_FIX[D.prog]?progChords(D.prog,followKey(),D.sev).map((ch,bar)=>({ch,bar,from:0,to:1,part:-1}))
      :(PROG_BY[D.prog]||PROG_BY.pop).degs.map((d,bar)=>({ch:cur.pchords[d],bar,from:0,to:1,part:-1}));
    let tprev=null; // triads: each chord's triad, the closest one to the chord before it
    cur.prog=items.map((it,d)=>{
      const ch=it.ch; cur.chord=ch; cur.chordPcs=new Set(ch.tones.map(t=>(cur.key+t)%12));
      if(D.plan==='triads'){const t=triadPick(ch,tprev); if(t){tprev=t; const {own:_o,...rest}=it; return {...rest,d,pcs:cur.chordPcs,voicing:triadVoicing(t)};}}
      const own=song?parseFrets(song.voicings[ch.name]):it.own; // the song's own voicing wins, wherever it sits on the neck; so does each bar of yours
      const {own:_o,...rest}=it;
      return {...rest,d,pcs:cur.chordPcs,voicing:own?{name:`Your voicing for ${song?song.name:mine.name}`,frets:own,own:true}:cur.whole?neckVoicing():findVoicing()};
    });
    cur.nbars=items.length?items[items.length-1].bar+1:0;
    setProgChord(0);
  }
  cur.pset=null; cur.borrow=null; cur.cnote=''; cur.oname=null;
  if(cur.prog&&!song&&PROG_FIX[D.prog]&&F.fam!=='chrom'){
    // a progression named for its own chords can borrow from another mode; while it plays, the neck and the lines use
    // that mode's notes (Minor epic in A major: A minor), and the notes outside your focus are marked. A scale with fewer
    // than 7 notes borrows the whole mode. While a chord with a note of its own sounds, that note takes the place of the
    // scale's note of the same degree: E in A minor takes G♯ (A harmonic minor), and in a blues each 7th chord takes its own Mixolydian
    const fk=followKey(), A=steps7(fk.fam,fk.mode), [H,hn,v]=progHome(D.prog,A), tl=homeLetter(cur.key,A,H,D.prog), hsp=spellAt(cur.key,H,tl), kn=hsp(cur.key);
    const inF=x=>cur.set.has(x), small=cur.set.size!==7, tones=new Set(); cur.prog.forEach(p=>p.ch.tones.forEach(t=>tones.add(t)));
    const isDom=p=>D.prog==='blues'&&v==='maj'&&p.ch.rel.includes(4)&&p.ch.rel.includes(10), allDom=cur.prog.every(isDom); // a blues of 7th chords: each takes its own scale
    const out=[...tones].filter(t=>!inF(t)).sort((a,b)=>a-b), whole=out.length>0&&(small||!allDom&&H.some(x=>!inF(x)));
    const base=whole?H:small?null:[...cur.set].sort((a,b)=>a-b);
    if(base){
      const bs=new Set(base), names=new Map(), harm=[], mix=[], own=[], and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'';
      const modeOf=St=>{const j=St.join(); for(const f of ['major','harm','mel']) for(let m=0;m<7;m++) if(steps7(f,m).join()===j)
        return `${kn} ${f==='major'&&m===0?'major':f==='major'&&m===5?'minor':m===0?FAMS[f].name.toLowerCase():FAMS[f].modes[m][0].replace(/ \(.*\)/,'')}`; return '';};
      cur.prog.forEach(p=>{
        const T=p.ch.tones, r=(p.ch.root-cur.key+12)%12, dom=isDom(p);
        let S=new Set(bs);
        if(dom) S=new Set([0,2,4,5,7,9,10].map(x=>(r+x)%12));
        else T.forEach(t=>{if(S.has(t)) return; const o=base[+/\d/.exec(labIn(t,bs)[0])[0]-1]; if(o!==undefined&&!T.includes(o)&&[1,11].includes((t-o+12)%12)) S.delete(o); S.add(t);});
        const St=[...S].sort((a,b)=>a-b), sp=S.size===7?spellAt(cur.key,St,tl):hsp, adds=St.filter(x=>!bs.has(x)), an=adds.map(x=>sp((cur.key+x)%12));
        T.concat(adds).forEach(t=>{if(!inF(t)&&!names.has((cur.key+t)%12)) names.set((cur.key+t)%12,sp((cur.key+t)%12));});
        if(adds.length){
          p.pset=S; p.src=dom?`${sp(p.ch.root)} Mixolydian`:modeOf(St);
          const list=dom?mix:St.join()==='0,2,3,5,7,8,11'&&adds.join()==='11'?harm:own, said=`${an.join()}|${p.ch.name}`;
          if(!list.some(x=>x.said===said)) list.push({said,name:p.ch.name,an});
        }else if(whole&&T.some(t=>!inF(t))) p.src=`${kn} ${hn}`;
      });
      cur.oname=names;
      const lt=harm.length?harm[0].an[0]:'';
      cur.cnote=[harm.length?`Over ${and(harm.map(x=>x.name))} the neck takes ${lt}, the raised 7th of ${kn} harmonic minor.`:'',
        mix.length?`Each 7th chord takes its own Mixolydian: the neck takes ${and(mix.map(x=>`${and(x.an)} over ${x.name}`))}.`:'',
        ...own.map(x=>`Over ${x.name} the neck takes ${and(x.an)}, from the chord itself.`)].filter(Boolean).join(' ');
      if(whole){
        cur.pset=bs;
        const near=x=>out.some(t=>bs.has(t)&&[1,11].includes((t-x+12)%12));
        cur.borrow={name:`${kn} ${hn}`,out:out.filter(t=>bs.has(t)),was:[...cur.set].sort((a,b)=>a-b).filter(x=>!bs.has(x)&&!tones.has(x)&&near(x))};
      }
    }
  }
}
function dset(){const p=!dset.flat&&cur.prog&&cur.prog[cur.pci]; return p&&p.pset||cur.pset||cur.set;} // the notes Drill draws and plays: the focus scale, the mode a progression borrows from, or the chord's own while it sounds
function chordSrc(){const p=cur.prog&&cur.prog[cur.pci]; return p&&p.src||'';} // the scale the sounding chord takes its notes from outside your focus
function vFrets(v){ // where a voicing sits: its box, or with the whole neck, the frets it actually uses
  if(!cur.whole) return `${cur.lo}–${cur.hi}`;
  const fr=v.frets.filter(f=>f!==null); return `${Math.min(...fr)}–${Math.max(...fr)}`;
}
function neckVoicing(){ // whole neck: the usual shape closest to the nut, open chords first, then each position up the neck
  const keep={lo:cur.lo,hi:cur.hi}; let v=null;
  for(const w of [{lo:0,hi:4},...cur.pos]){Object.assign(cur,{lo:w.lo,hi:w.hi}); v=findVoicing(); if(v) break;}
  Object.assign(cur,keep); return v;
}
function overList(){return D.line==='scale'?cur.chords:cur.pchords||cur.chords;} // the chords One chord can sit on
function setProgChord(i){const p=cur.prog[i]; cur.pci=i; cur.chord=p.ch; cur.chordPcs=p.pcs; cur.voicing=p.voicing;}
refresh();
const st={mode:'explore',visible:new Set(cur.allowed),q:null,timer:null,picking:false,playing:false,idx:-1,count:0,seq:[]};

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

// ---------- build neck ----------
const neck=document.getElementById('neck');
const cells=[], fnums=[], frets=[], inlays=[];
let zoom=[0,NF], wide=false, land=false, horiz=false, woodEl, strsEl, barreEl, lineEl=null;
(function build(){
  woodEl=document.createElement('div'); woodEl.className='wood'; neck.appendChild(woodEl);
  barreEl=document.createElement('div'); barreEl.className='barre'; barreEl.style.display='none'; barreEl.innerHTML='<i></i>'; neck.appendChild(barreEl);
  for(let f=0;f<=NF;f++){
    const n=document.createElement('div');
    n.className='fnum'+([3,5,7,9,12,15].includes(f)?' mark':'');
    n.textContent=f===0?'open':f; if(f===0) n.style.fontSize='.58rem';
    neck.appendChild(n); fnums[f]=n;
    const fr=document.createElement('div'); fr.className='fret'+(f===0?' nut':''); neck.appendChild(fr); frets[f]=fr;
  }
  const inl=(f,a,b)=>{const d=document.createElement('div');d.className='inlay';neck.appendChild(d);inlays.push({el:d,f,a,b});};
  [3,5,7,9,15].forEach(f=>inl(f,2,3)); inl(12,1,2); inl(12,3,4);
  strsEl=document.createElement('div'); strsEl.className='strings';
  STR_W.forEach(w=>{const sp=document.createElement('span');sp.style.setProperty('--w',w+'px');strsEl.appendChild(sp);});
  neck.appendChild(strsEl);
  for(let s=0;s<6;s++){cells[s]=[];
    for(let f=0;f<=NF;f++){
      const b=document.createElement('button');
      b.className='cell'; b.dataset.s=s; b.dataset.f=f;
      b.setAttribute('aria-label',STR_NAME[s]+' string, '+(f?'fret '+f:'open')+', '+NOTES[pc(s,f)]);
      neck.appendChild(b); cells[s][f]=b;
    }}
  if(window.ResizeObserver) new ResizeObserver(sizeDots).observe(neck); else addEventListener('resize',sizeDots);
  neckBuilt=true;
})();
let labelKey=''; // the spelling the cells' names were written in
function relabelNeck(){ // each cell's spoken name: its string, fret and note, spelled in the key as the dots are (G♭ in D♭ major, not F♯)
  const nm=p=>cur.A7?noteName(p):NOTES[p]; labelKey=NOTES.map((_,p)=>nm(p)).join()+STR_NAME.join();
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) cells[s][f].setAttribute('aria-label',STR_NAME[s]+' string, '+(f?'fret '+f:'open')+', '+nm(pc(s,f)));}
function place(el,col,row){el.style.gridColumn=col; el.style.gridRow=row;}
function layoutNeck(){
  neck.classList.toggle('h',horiz);
  neck.style.gridTemplateRows=''; neck.style.gridTemplateColumns='';
  if(!horiz){
    neck.style.gridTemplateColumns='26px repeat(6,minmax(0,1fr))';
    place(woodEl,'2/8',`2/${NF+2}`); place(strsEl,'2/8',`1/${NF+2}`);
    for(let f=0;f<=NF;f++){place(fnums[f],'1',String(f+1)); place(frets[f],'2/8',String(f+1));}
    inlays.forEach(i=>place(i.el,`${i.a+2}/${i.b+3}`,String(i.f+1)));
    for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) place(cells[s][f],String(s+2),String(f+1));
  }else{
    neck.style.gridTemplateRows='repeat(6,minmax(0,1fr)) 26px'+(neck.classList.contains('map')?` 6px repeat(${cmapN},22px)`:'');
    place(woodEl,`2/${NF+2}`,'1/7'); place(strsEl,`1/${NF+2}`,'1/7');
    for(let f=0;f<=NF;f++){place(fnums[f],String(f+1),'7'); place(frets[f],String(f+1),'1/7');}
    inlays.forEach(i=>place(i.el,String(i.f+1),`${6-i.b}/${7-i.a}`));
    for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) place(cells[s][f],String(f+1),String(6-s));
  }
  setZoom(zoom[0],zoom[1],true);
}
function sizeDots(){
  const r=neck.getBoundingClientRect(), n=zoom[1]-zoom[0]+1;
  const mh=neck.classList.contains('map')?6+22*cmapN:0; neck.classList.toggle('narrow',r.width/n<56);
  const d=horiz?Math.min(r.width/n,(r.height-26-mh)/6)*(!wide&&!land?0.84:0.72):Math.min((r.width-26)/6,r.height/n)*0.8;
  neck.style.setProperty('--dot',Math.max(16,Math.min(horiz?64:38,d))+'px');
  if(lineEl) requestAnimationFrame(()=>lkLines());
}
function setZoom(a,b,force){
  if(!force&&zoom[0]===a&&zoom[1]===b) return;
  zoom=[a,b];
  const tpl=Array.from({length:NF+1},(_,f)=>f<a||f>b?'0px':(horiz&&f===0?'minmax(0,.7fr)':'minmax(0,1fr)')).join(' ');
  if(horiz) neck.style.gridTemplateColumns=tpl; else neck.style.gridTemplateRows=tpl;
  const hide=(el,f)=>el.classList.toggle('hid',f<a||f>b);
  for(let f=0;f<=NF;f++){hide(fnums[f],f);hide(frets[f],f);for(let s=0;s<6;s++)hide(cells[s][f],f);}
  inlays.forEach(i=>hide(i.el,i.f));
  sizeDots();
}
let cmapK='', cmapN=2;
function drawCmap(){ // the CAGED map under the neck in Explore: a button for each shape's box, lined up with its frets, in two lanes so overlaps show
  // in Drill it shows while triads play; a gold dot marks each box that holds a triad of the chord (Drill's chord now, Explore's triad view)
  const dr=st.mode==='drill'&&D.line==='prog'&&D.plan==='triads'&&!!cur.prog&&!picking()&&!gpView();
  const on=(st.mode==='explore'&&!exSong()||dr)&&cur.pos.some(p=>p.shape);
  const tch=!on?null:dr?{ch:cur.prog[cur.pci].ch,str:D.tstr}:(()=>{const X=lkShown(); return X&&X.tri?{ch:X.ch,str:saved.lkTstr}:null;})();
  const TL=tch?triadList(tch.ch,tch.str):[], has=p=>TL.some(v=>triadInBox(v,p.lo,p.hi));
  const k=on?cur.pos.map(p=>p.lo+p.shape+(has(p)?'*':'')).join()+'|'+F.pos:'';
  const n=on?cur.pos.length:2;
  if(neck.classList.contains('map')!==on||n!==cmapN){cmapN=n; neck.classList.toggle('map',on); const nb=neck.closest('.neck-box'); nb.classList.toggle('map',on);
    [neck,nb].forEach(e=>e.style.setProperty('--maph',(6+22*n)+'px')); layoutNeck(); sizeDots();}
  if(k===cmapK) return; cmapK=k;
  neck.querySelectorAll('.cmapb').forEach(b=>b.remove());
  if(!on) return;
  // one bar per shape at its true frets, a row each, stepping down the neck in order like a timeline, so overlaps show as shared frets
  cur.pos.forEach((p,i)=>{
    const act=F.pos===p.lo, b=document.createElement('button');
    b.className='cmapb'; b.dataset.lo=p.lo; b.setAttribute('aria-pressed',String(act));
    b.innerHTML=`<b>${esc(p.shape.replace(/m$/,''))}<span class="cm-w"> shape</span></b><span class="cm-f">${has(p)?'<i class="cm-t" aria-label="holds a triad"></i>':''}${p.lo}–${p.hi}</span>`;
    b.dataset.tip=act?`<b>${esc(p.shape)} shape</b>, frets ${p.lo}–${p.hi}. Click again for the whole neck.`:`Show the <b>${esc(p.shape)} shape</b> box, frets ${p.lo}–${p.hi}.`+(has(p)?` The gold dot: a ${esc(triName(tch.ch))} triad on ${tSetName(tch.str)} fits in it.`:'');
    place(b,`${p.lo+1}/${p.hi+2}`,String(i+9));
    b.onclick=()=>{F.pos=act?-1:p.lo; st.picking=false; focusPosChanged(); focusChanged();};
    neck.appendChild(b);
  });
}
function rollNeck(){
  // more frets than fit at a readable size scroll sideways instead of shrinking: always on an upright phone, and in a
  // whole neck in Drill, Explore or the quiz on any screen, which shows about 7 frets (one hand position's reach); Drill follows the line along, the quiz centers its question
  // while a drill plays the whole neck, it zooms to about 7 frets that follow the line; stopped, every fret fits the width,
  // and frets never get narrower than 48px: a narrow window scrolls the neck sideways instead
  const n=zoom[1]-zoom[0]+1, port=!wide&&!land, w=neck.parentElement;
  // a single position picked in Drill, Explore or the quiz shows its frets full size (the box and a fret either side, at least 7)
  // and the rest of the neck scrolls; keepInView brings the box into view and, while a drill plays, follows the line
  if(st.mode==='drill'&&gpView()){w.classList.remove('roll'); if(neck.style.minWidth){neck.style.minWidth=''; sizeDots();} w.scrollLeft=0; return;} // the highway's neck is its own ~7-fret window that follows the music: it fits the width, never scrolls
  const run=st.mode==='drill'&&cur.whole&&!picking()&&(st.playing||st.paused), fit=!port&&!run&&w.clientWidth>0&&n*48>w.clientWidth;
  const bn=Math.max(7,cur.hi-cur.lo+3), box=!port&&!run&&!cur.whole&&!picking()&&['drill','explore','name','find'].includes(st.mode)&&w.clientWidth>0&&n>bn;
  const mw=port&&n>7?n*58+'px':run&&n>7?n*Math.max(64,Math.round(w.clientWidth/7))+'px':box?n*Math.max(64,Math.round(w.clientWidth/bn))+'px':fit?n*48+'px':'';
  w.classList.toggle('roll',!!mw);
  if(mw!==neck.style.minWidth){neck.style.minWidth=mw; sizeDots();}
}
// ---------- layout detection ----------
const appEl=document.querySelector('.app'), layoutBtn=document.getElementById('layoutBtn');
// the header's icons, drawn as line icons of one weight
const ICO=(d,extra='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS={
  help:ICO('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><circle cx="12" cy="16.9" r=".7" fill="currentColor" stroke="none"/>'),
  auto:ICO('<rect x="2.5" y="4.5" width="13.5" height="9.5" rx="1.5"/><path d="M6.5 18h5"/><rect x="16" y="9" width="5.5" height="10.5" rx="1.2"/>'),
  wide:ICO('<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8.5 20h7M12 16.5V20"/>'),
  compact:ICO('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'),
  sound:ICO('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mute:ICO('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  gear:ICO('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.6"/>')};
document.getElementById('glossBtn').innerHTML=ICONS.help;
const mq=matchMedia('(min-width: 1000px) and (orientation: landscape)');
const mqLand=matchMedia('(orientation: landscape) and (max-height: 540px)'); // phones held sideways
if(!saved.layout) saved.layout='auto';
function applyLayout(){
  wide=saved.layout==='wide'||(saved.layout==='auto'&&mq.matches&&!mqLand.matches);
  land=!wide&&mqLand.matches; horiz=true; // the neck lies sideways in every layout, high e on top like the tab
  appEl.classList.toggle('wide',wide); document.documentElement.classList.toggle('wide',wide);
  appEl.classList.toggle('land',land); document.documentElement.classList.toggle('land',land);
  appEl.classList.toggle('port',!wide&&!land); document.documentElement.classList.toggle('port',!wide&&!land); // an upright phone: the page scrolls, tabs at the bottom
  const nav=document.getElementById('modes'), hd=appEl.querySelector('header');
  if(wide) hd.insertBefore(nav,hd.querySelector('.stats')); else appEl.insertBefore(nav,document.getElementById('exstrip'));
  const L={auto:'Layout: automatic',wide:'Layout: desktop',compact:'Layout: phone'}[saved.layout];
  layoutBtn.innerHTML=ICONS[saved.layout]; layoutBtn.setAttribute('aria-label',L);
  layoutNeck();
}
[mq,mqLand].forEach(m=>m.addEventListener?m.addEventListener('change',()=>{applyLayout();render();}):m.addListener(()=>{applyLayout();render();}));
layoutBtn.onclick=()=>{saved.layout={auto:'wide',wide:'compact',compact:'auto'}[saved.layout]; save(); applyLayout(); render();};
applyLayout();
function dot(cell,d){
  // change a dot in place rather than redrawing it, so only a dot that wasn't there before pops in and the neck doesn't flicker
  const el=cell.firstElementChild;
  if(!d){if(el) cell.textContent=''; return;}
  const cls='dot '+(d.cls||''), c=d.c||'var(--pearl)', t=String(d.t);
  if(!el){cell.innerHTML=`<span class="${cls}" style="--c:${c}">${t}</span>`; return;}
  if(el.className!==cls) el.className=cls;
  if(el.style.getPropertyValue('--c')!==c) el.style.setProperty('--c',c);
  if(el.textContent!==t) el.textContent=t;
}
const inWin=f=>f>=cur.lo&&f<=cur.hi;

// ---------- focus controls ----------
const selKey=document.getElementById('selKey'),selFam=document.getElementById('selFam'),selMode=document.getElementById('selMode'),selPos=document.getElementById('selPos');
function fillSelects(){
  selKey.innerHTML='<option value="-1">Random</option>'+KEY_OPTS.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
  selKey.value=F.key;
  selFam.innerHTML=Object.entries(FAMS).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');
  selFam.value=F.fam;
  selMode.innerHTML=FAMS[F.fam].modes.map((m,i)=>`<option value="${i}">${m[0]}</option>`).join('');
  selMode.value=F.mode; selMode.disabled=FAMS[F.fam].modes.length<2;
  selPos.innerHTML='<option value="-1">Whole neck</option>'+cur.pos.map(p=>`<option value="${p.lo}">${p.label}</option>`).join('')
    +(cur.custom?`<option value="${cur.custom.lo}">${cur.custom.label}</option>`:'');
  selPos.value=F.pos;
  const sT=document.getElementById('selTune'), tf=tunFind(MIDI), fileT=gpOn()&&gpSix(gpTr())?gpTr().tuning.slice().reverse():null;
  sT.innerHTML=TUNINGS.map(t=>`<option value="${t[0]}">${t[1]}${fileT&&tunSame(fileT,t[2])?' (from the file)':''}</option>`).join('')
    +(tf?'':`<option value="custom">Custom: ${esc(tunNotes())}${fileT&&tunSame(fileT,MIDI)?' (from the file)':''}</option>`)
    +(fileT&&!tunFind(fileT)&&!tunSame(fileT,MIDI)?`<option value="file">Custom: ${esc(tunNotes(fileT))} (from the file)</option>`:'');
  sT.value=tf?tf[0]:'custom';
}
function tuneTo(m){ // the player's guitar is in this tuning now: the neck, positions, chord names and sounds follow it
  if(!tunOK(m)||tunSame(m,MIDI)) return false;
  setTuning(m); saved.tune=MIDI.slice(); refresh();
  if(F.pos>=0&&!cur.pos.some(p=>p.lo===F.pos)){F.pos=-1; refresh();} // that position isn't one in this tuning
  st.visible=new Set(cur.allowed); save(); return true;
}
function focusSong(){ // the song the focus is on, in Song mode
  if(saved.fmode!=='song') return null;
  const sk=LOG.skills[saved.fsong]; return sk&&sk.kind==='song'&&!sk.gone?{id:saved.fsong,sk}:null;
}
function focusText(){
  const fs=focusSong(), tap=document.querySelector('.app').classList.contains('wide')?'':'. Tap to change.';
  document.querySelectorAll('[data-fm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fm===(fs?'song':'key')));
  document.getElementById('goal').classList.toggle('fsong',!!fs);
  if(fs){const sk=fs.sk;
    document.getElementById('focusTitle').textContent=sk.name;
    document.getElementById('focusSub').textContent=[sk.artist,songKey(sk),sk.capo?`capo ${sk.capo}`:'',sk.tempo?sk.tempo+' bpm':'',cur.posLabel.split(',')[0]].filter(Boolean).join(' · ')+tap;
    return;}
  const k=F.key>=0?keyName(F.key):'Random key';
  const scale=F.fam==='chrom'?'all notes':modeName();
  document.getElementById('focusTitle').textContent=`${k} ${scale}`;
  document.getElementById('focusSub').textContent=cur.posLabel+tap;
}
function fillSongSel(){
  const el=document.getElementById('selSong'), list=songSteps();
  el.innerHTML=list.length?list.map(({id,s})=>`<option value="${esc(id)}"${id===saved.fsong?' selected':''}>${esc(s.name)}${s.artist?' · '+esc(s.artist):''}</option>`).join(''):'<option value="">No songs yet</option>';
}
function setFocusSong(id){
  // Song mode: the focus takes the song's key, and Drill plays its chords with its strum pattern and tempo
  const sk=LOG.skills[id]; if(!sk) return;
  if(saved.fmode!=='song') saved.fkey={key:F.key,fam:F.fam,mode:F.mode,pos:F.pos,line:D.line,prog:songProg(D.prog)?'pop':D.prog};
  saved.fmode='song'; saved.fsong=id;
  if(st.mode==='songs'){st.song=id; st.newSong=false; st.vpick=null;}
  stopMet(); st.paused=false; applySetup(songSetup(sk,id),false); fillSongSel();
  if(st.mode==='drill'){st.picking=false; regen();} else render();
}
function setFocusKey(){
  // back to Key mode: the key, scale, mode and position you had before
  if(saved.fmode!=='song') return;
  saved.fmode='key'; const k=saved.fkey;
  if(k){Object.assign(F,{key:k.key,fam:k.fam,mode:k.mode,pos:k.pos}); if(songProg(D.prog)){D.prog=k.prog||'pop'; if(k.line) D.line=k.line;}}
  stopMet(); st.paused=false; focusChanged();
}
document.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>{
  if(b.dataset.fm==='key') return setFocusKey();
  if(focusSong()) return;
  const list=songSteps(), id=(list.find(x=>x.id===saved.fsong)||list[0]||{}).id;
  if(!id){st.newSong=true; setMode('songs'); return;} // no songs yet: add one first
  setFocusSong(id);
});
document.getElementById('selSong').onchange=e=>{ if(e.target.value) setFocusSong(e.target.value); };
function focusChanged(){
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects();
  if(st.mode==='drill') regen();
  else if(st.mode==='explore'||st.mode==='practice'||st.mode==='songs') render(); else newQuestion();
}
selKey.onchange=()=>{F.key=+selKey.value;focusChanged();};
selFam.onchange=()=>{F.fam=selFam.value;F.mode=0;D.chord=0;focusChanged();};
selMode.onchange=()=>{F.mode=+selMode.value;D.chord=0;focusChanged();};
selPos.onchange=()=>{F.pos=+selPos.value;st.picking=false;focusPosChanged();focusChanged();};
document.getElementById('selTune').onchange=e=>{const v=e.target.value, t=TUNINGS.find(x=>x[0]===v), m=t?t[2]:v==='file'&&gpOn()?gpTr().tuning.slice().reverse():null;
  if(m&&tuneTo(m)){fillSelects(); focusChanged();} else fillSelects();};
document.getElementById('focusBtn').onclick=e=>{
  const g=document.getElementById('focusGrid'); g.hidden=!g.hidden; e.currentTarget.setAttribute('aria-expanded',!g.hidden);
};
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
  const list=cur.pos.map(p=>p.lo); if(st.mode!=='drill') list.unshift(-1);
  let i=list.indexOf(F.pos);
  if(i<0){ // custom or whole: jump to nearest in step direction
    const dir=+b.dataset.step; const c=F.pos<0?(dir>0?-1:99):F.pos;
    const cand=dir>0?list.filter(x=>x>c):list.filter(x=>x<c).reverse();
    F.pos=cand.length?cand[0]:list[dir>0?0:list.length-1];
  } else F.pos=list[(i+ +b.dataset.step+list.length)%list.length];
  st.picking=false; focusPosChanged(); focusChanged();
});

// ---------- quiz ----------
function pickIv(){
  const a=cur.allowed, w=a.map(i=>saved.weights[i]), tot=w.reduce((x,y)=>x+y,0);
  let r=Math.random()*tot;
  for(let i=0;i<a.length;i++){r-=w[i]; if(r<=0) return a[i];}
  return a[a.length-1];
}
function newQuestion(){
  clearTimeout(st.timer);
  const key=F.key>=0?F.key:rnd(12); cur.lastKey=key;
  // only ask what How to find it teaches: an R and a ? (or a right answer) one of its listed shapes connects, inside the position
  let iv, roots, targets, pairs=[];
  for(let tries=0;tries<12&&!pairs.length;tries++){
    iv=pickIv(); const want=(key+iv)%12; roots=[]; targets=[];
    for(let s=0;s<6;s++)for(let f=cur.lo;f<=cur.hi;f++){
      if(pc(s,f)===key) roots.push({s,f});
      if(pc(s,f)===want) targets.push({s,f});
    }
    roots.forEach(r=>targets.forEach(t=>{if(shapeFits(iv,r,t)) pairs.push([r,t]);}));
  }
  let root, cand;
  if(pairs.length){const [r]=pairs[rnd(pairs.length)]; root=r; cand=st.mode==='name'?pairs.filter(([x])=>x===r).map(([,t])=>t):targets;}
  else{ // nothing in the position fits a listed shape: the nearest note, as before
    root=roots[rnd(roots.length)]; cand=targets;
    if(st.mode==='name'){const near=targets.filter(c=>Math.abs(c.s-root.s)<=3&&Math.abs(c.f-root.f)<=4); if(near.length) cand=near;}
  }
  st.q={key,root,iv,target:cand[rnd(cand.length)],answered:false,picked:null};
  render();
  if(st.mode==='name'){const q=st.q; setTimeout(()=>{if(st.q===q){play(q.root);play(q.target,.5);}},60);} else play(root);
}
function record(ok){
  const iv=st.q.iv;
  logAnswer(iv,ok);
  saved.total++;
  if(ok){saved.hits++;saved.streak++;saved.best=Math.max(saved.best,saved.streak);saved.weights[iv]=Math.max(1,saved.weights[iv]-0.5);}
  else{saved.streak=0;saved.weights[iv]=Math.min(5,saved.weights[iv]+1);}
  save();
  if(ok) st.timer=setTimeout(newQuestion,1100);
}

// ---------- drill generation ----------
function boxNotes(){
  if(cur.whole&&(D.line!=='prog'||isLinePlan(D.plan))&&cur.pos.length) return climbNotes();
  const list=[];
  for(let s=0;s<6;s++)for(let f=cur.lo;f<=cur.hi;f++) if(dset().has(ivOf({s,f},cur.key))) list.push({s,f,m:MIDI[s]+capo()+f});
  list.sort((a,b)=>a.m-b.m||b.s-a.s); // same pitch twice: keep the higher string (less stretching)
  return list.filter((n,i)=>i===0||n.m!==list[i-1].m);
}
function climbNotes(){
  // the whole neck as one run: every scale note from the lowest root of the first shape up to the top of the last,
  // shifting up through the shapes in order, so each shape gets its share of the run (each note keeps its box for fingering)
  const S=F.fam==='chrom'?cur.pos.filter(p=>p.lo%4===0):cur.pos, all=[]; // all 12 notes: three boxes, frets 0–4, 4–8 and 8–12
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) if(dset().has(ivOf({s,f},cur.key))) all.push({s,f,m:MIDI[s]+capo()+f});
  const inBox=(n,b)=>n.f>=b.lo-(b.lo?0:1)&&n.f<=b.hi;
  const first=all.filter(n=>inBox(n,S[0])&&pc(n.s,n.f)===cur.key).sort((a,b)=>a.m-b.m)[0];
  const top=Math.max(...all.filter(n=>n.s===5&&inBox(n,S[S.length-1])).map(n=>n.m));
  if(!first||!isFinite(top)) return [];
  const pitches=[...new Set(all.map(n=>n.m))].filter(m=>m>=first.m&&m<=top).sort((a,b)=>a-b), out=[];
  let prev=first;
  pitches.forEach((m,i)=>{
    const b=S[Math.min(S.length-1,Math.floor(i*S.length/pitches.length))];
    const c=i?all.filter(n=>n.m===m&&n.s>=prev.s):[first];
    const run=out.filter(x=>x.s===prev.s).length; // three notes on a string, then cross to the next
    const cost=n=>(n.f<b.lo?b.lo-n.f:n.f>b.hi?n.f-b.hi:0)*3+Math.abs(n.f-prev.f)*0.3+(n.s-prev.s)*0.2+(n.s===prev.s&&run>=3?4:0);
    const n=c.sort((x,y)=>cost(x)-cost(y))[0]; if(!n) return;
    out.push({...n,lo:b.lo}); prev=n;
  });
  return out;
}
function arpNotes(p){
  // the strummed voicing, one string at a time, low to high and back; with no voicing, the chord tones in the box from the lowest root
  if(p.voicing) return upDown(p.voicing.frets.map((f,s)=>f===null?null:{s,f,m:MIDI[s]+capo()+f}).filter(Boolean));
  const T=boxNotes().filter(n=>p.pcs.has(pc(n.s,n.f))), r=T.findIndex(n=>pc(n.s,n.f)===p.ch.root);
  const X=T.slice(Math.max(0,r)); return upDown((X.length>=3?X:T).slice(0,6));
}
// Bluegrass right-hand patterns for each chord of a progression
const TECH={altpick:'alternate picking',slurs:'hammer-ons and pull-offs'};
const nOf=(s,f)=>({s,f,m:MIDI[s]+capo()+f});
function bassOf(v){const s=v.frets.findIndex(f=>f!==null); return nOf(s,v.frets[s]);}
function altOf(p){
  // the alternating bass note: the chord's 5th, or failing that its ♭5, ♯5, 3rd or ♭3, on a bass string (low E, A or D) so the
  // thumb stays below the fingers: on the string below the root when a fretting finger can reach it (C: low E 3rd fret), where
  // the shape already has it (G: open D; G7 323003: B on the A string), on a muted bass string a finger can reach with the
  // shape held (Fmaj7 1x221x: C on the A string 3rd fret), or lower down. Only when none works does the root repeat.
  const v=p.voicing, b=bassOf(v), R=p.ch.root, rel=p.ch.rel.slice(0,p.ch.core||p.ch.rel.length);
  const want=[7,6,8,4,3].filter(i=>rel.includes(i)).map(i=>(R+i)%12).filter(x=>x!==pc(b.s,b.f));
  const top=Math.max(3,...v.frets.filter(f=>f!==null));
  const fits=F=>{const fr=F.filter(x=>x); return !fr.length||Math.max(...fr)-Math.min(...fr)<=3&&!!fingering(F);}; // four frets, four fingers
  const reach=(s,f)=>{if(f===0) return true; const F=v.frets.slice(); F[s]=f; if(fits(F)) return true;
    if(!b.f) return false; F[b.s]=null; return fits(F);}; // the root's finger can move there, as C's does to the low E
  const find=(s,x)=>{for(let f=0;f<=top+2;f++) if(pc(s,f)===x&&reach(s,f)) return nOf(s,f); return null;};
  for(const x of want){
    if(b.s>0){const n=find(b.s-1,x); if(n) return n;}
    for(let s=b.s+1;s<=2;s++) if(v.frets[s]!==null&&pc(s,v.frets[s])===x) return nOf(s,v.frets[s]);
    for(let s=b.s+1;s<=2;s++) if(v.frets[s]===null){const n=find(s,x); if(n) return n;}
    for(let s=b.s-2;s>=0;s--){const n=find(s,x); if(n) return n;}
  }
  for(const x of want) for(let s=b.s+1;s<=Math.min(5,b.s+2);s++) if(v.frets[s]!==null&&pc(s,v.frets[s])===x) return nOf(s,v.frets[s]);
  return b;
}
function walkTo(from,to){
  // a bass run: up to two scale notes stepping from this chord's bass toward the next chord's bass, on the low strings
  if(!to||to.m===from.m) return [];
  const up=to.m>from.m, ms=[];
  for(let m=Math.min(from.m,to.m)+1;m<Math.max(from.m,to.m);m++) if(dset().has(((m-capo()-cur.key)%12+12)%12)) ms.push(m);
  const pick=up?ms.slice(-2):ms.slice(0,2).reverse();
  return pick.map(m=>{let best=null; for(let s=0;s<=2;s++){const f=m-capo()-MIDI[s]; if(f<0||f>5) continue; const c=f+Math.abs(s-from.s)*1.5; if(!best||c<best.c) best={c,n:nOf(s,f)};} return best&&best.n;}).filter(Boolean);
}
function bgBar(style,p,next,bar,ci,head){
  // one bar of a bluegrass pattern over one chord; next is the chord the following bar starts on, when it's a new one
  const v=p.voicing, b=bassOf(v), a=altOf(p), out=[], at=(k,n,x)=>out.push({...x,ci,bar,k,n,bg:style,head:head&&k===0});
  if(style==='boom'){
    // boom-chuck: bass on 1 and 3, the treble strings strummed down on 2 and 4; into a new chord, the bass walks on 3 and 4
    const low=Math.max(b.s,a.s), chuck={frets:v.frets.map((f,s)=>s>low?f:null)};
    const w=next&&next.voicing?walkTo(b,bassOf(next.voicing)):[];
    at(0,4,{...b,pk:'↓'}); at(1,4,{chord:true,strum:'x',v:chuck,down:true});
    if(w.length===2){at(2,4,{...w[0],pk:'↓',walk:true}); at(3,4,{...w[1],pk:'↓',walk:true});}
    else{at(2,4,{...a,pk:'↓'}); if(w.length===1) at(3,4,{...w[0],pk:'↓',walk:true}); else at(3,4,{chord:true,strum:'x',v:chuck,down:true});}
  }else if(style==='roll'){
    // crosspicking: the top three strings of the shape rolled low to high in 8ths (3 + 3 + 2), the pick down on the beat, up on the and
    const S=v.frets.map((f,s)=>f===null?-1:s).filter(s=>s>=0).slice(-3);
    for(let k=0;k<8;k++){const s=S[k%3]??S[S.length-1]; at(k,8,{...nOf(s,v.frets[s]),pk:k%2?'↑':'↓'});}
  }else{
    // Travis picking: the thumb (p) alternates the root and the 5th on the beats, index (i) and middle (m) pick the G and B strings on the ands
    const T=[3,4].map(s=>v.frets[s]!==null?s:null), hi=v.frets.map((f,s)=>f===null||s<=Math.max(b.s,a.s)?-1:s).filter(s=>s>=0);
    const gS=T[0]??hi[0]??5, bS=T[1]??hi[hi.length-1]??5;
    for(let k=0;k<8;k++){
      if(k%2===0) at(k,8,{...(k%4===0?b:a),pk:'p'});
      else{const s=k%4===1?bS:gS; at(k,8,{...nOf(s,v.frets[s]),pk:s===bS?'m':'i'});}
    }
  }
  return out;
}
function barChords(){ // for each bar of the progression: which chord plays at a point in the bar (0 to 1)
  return Array.from({length:cur.nbars},(_,b)=>{const idx=cur.prog.map((p,i)=>p.bar===b?i:-1).filter(i=>i>=0);
    return idx.length?f=>idx.find(i=>f<cur.prog[i].to-1e-9)??idx[idx.length-1]:null;});
}
function withChord(ci,fn){const keep=cur.pci; setProgChord(ci); try{return fn();}finally{setProgChord(keep);}}
function progLine(){
  // a scale line over the changes. Run through: one pass of the pattern, root to root, while the chords go round underneath
  // (each pass picks up the progression where the last one stopped). Restart each chord: the pattern again from each
  // chord's root, one bar (or its share of a split bar) each, and the last bar steps to the key's root
  const L=4*D.sub, B=barChords(), sw=patFor(-1).swing, seq=[];
  if(D.over==='restart'&&D.prog!=='one'){
    const lines={}, lineOf=ci=>lines[ci]||(lines[ci]=withChord(ci,()=>{const r=D.resolve; D.resolve='chord'; try{return genLine();}finally{D.resolve=r;}}));
    for(let b=0;b<cur.nbars;b++){ if(!B[b]) continue; let prev=-1, s0=0;
      for(let k=0;k<L;k++){const ci=B[b](k/L); if(ci!==prev) s0=k; const X=lineOf(ci);
        seq.push(X.length?{...X[(k-s0)%X.length],ci,bar:b,k,n:L,sw,head:ci!==prev}:{rest:true,ci,bar:b,k,n:L,head:ci!==prev}); prev=ci;}}
    return seq.length?withChord(seq[seq.length-1].ci,()=>endOnRoot(seq,L)):seq;
  }
  const r=D.resolve; D.resolve='key'; dset.flat=true; let X; try{X=genLine();}finally{D.resolve=r; dset.flat=false;} // one line in the progression's scale, fitted to each chord below
  const nb=Math.max(1,Math.ceil(X.length/L)), b0=st.pbar||0;
  for(let b=0;b<nb;b++){ const f=B[(b0+b)%cur.nbars]; let prev=-1;
    for(let k=0;k<L;k++){const ci=f?f(k/L):0, j=b*L+k;
      seq.push(j<X.length?{...fitNote(X[j],ci),ci,bar:b,k,n:L,sw,head:ci!==prev}:{rest:true,ci,bar:b,k,n:L,head:ci!==prev}); prev=ci;}}
  return seq;
}
function fitNote(n,ci){
  // a note of the line over a chord that brings a note of its own: the scale's note of that degree moves a half step to it
  // (B♭ to B over G in C minor), on the same string when it can
  const S=cur.prog[ci]&&cur.prog[ci].pset, iv=((n.m-capo()-cur.key)%12+12)%12, B=cur.pset||cur.set;
  if(!S||S.has(iv)) return n;
  const d=[1,-1].find(x=>S.has((iv+x+12)%12)&&!B.has((iv+x+12)%12))??[1,-1].find(x=>S.has((iv+x+12)%12)); if(d===undefined) return n;
  let best=null; for(const s of [n.s,n.s-1,n.s+1]){const f=n.m+d-capo()-MIDI[s]; if(s<0||s>5||f<0||f>Math.max(NF,cur.hi)) continue; const c=Math.abs(f-n.f)+(s===n.s?0:3); if(!best||c<best.c) best={c,s,f};}
  return best?{...n,s:best.s,f:best.f,m:n.m+d}:n;
}
function endOnRoot(seq,L){
  // the loop's last bar: as much of its pattern as fits, then step through the box to the nearest key root
  const P=boxNotes(), at=n=>P.findIndex(p=>p.m===n.m), first=seq.length-L, last=seq.slice(first).filter(n=>!n.rest);
  if(!last.length||pc(last[last.length-1].s,last[last.length-1].f)===cur.key) return seq;
  const roots=P.map((p,i)=>pc(p.s,p.f)===cur.key?i:-1).filter(i=>i>=0); if(!roots.length) return seq;
  for(let t=last.length;t>=1;t--){
    const i=at(last[t-1]); if(i<0) continue;
    const r=roots.reduce((a,b)=>Math.abs(b-i)<Math.abs(a-i)?b:a), dir=Math.sign(r-i), walk=[];
    for(let j=i+dir;dir&&j!==r+dir;j+=dir) walk.push(P[j]);
    if(t+walk.length>L) continue;
    const notes=[...last.slice(0,t),...walk];
    for(let k=0;k<L;k++){const o=seq[first+k], n=notes[k]; seq[first+k]=n?{...n,ci:o.ci,bar:o.bar,k:o.k,n:o.n,sw:o.sw,head:o.head}:{rest:true,ci:o.ci,bar:o.bar,k:o.k,n:o.n,head:o.head};}
    return seq;
  }
  return seq;
}
function chordBox(pcs,P){
  // a chord's own notes in the box, one per pitch, sorted low to high: inside a box, wherever they sit (a tone outside
  // the scale, like G♯ in E over A minor, counts too); on the whole neck, beside the run's notes
  const out=[];
  if(!cur.whole){
    for(let s=0;s<6;s++)for(let f=cur.lo;f<=cur.hi;f++) if(pcs.has(pc(s,f))) out.push({s,f,m:MIDI[s]+capo()+f});
  }else if(P.length){
    for(let m=P[0].m;m<=P[P.length-1].m;m++){ if(!pcs.has(((m-capo())%12+12)%12)) continue;
      const own=P.find(n=>n.m===m); if(own){out.push(own); continue;}
      const nb=P.reduce((a,b)=>Math.abs(b.m-m)<Math.abs(a.m-m)?b:a);
      for(const s of [nb.s,nb.s+1,nb.s-1]){const f=m-capo()-MIDI[s]; if(s>=0&&s<6&&f>=0&&f<=NF){out.push({s,f,m,lo:nb.lo}); break;}}
    }
  }
  out.sort((a,b)=>a.m-b.m||b.s-a.s);
  return out.filter((n,i)=>i===0||n.m!==out[i-1].m);
}
function progTones(){
  // chord tones over the changes: each chord's own notes in the box, bar by bar. The first bar starts on the first
  // chord's lowest root; every later one starts on the tone of its chord closest to the last note, so the line moves
  // smoothly instead of jumping back to each root. Arpeggio runs on through the tones and turns at the box's edges;
  // enclose and the walk pass through the scale's notes on the way.
  const P0=boxNotes(), L=4*D.sub, B=barChords(), sw=patFor(-1).swing, seq=[], PB={}, Pof=ci=>PB[ci]||(PB[ci]=withChord(ci,boxNotes));
  if(P0.length<2) return [];
  let last=null, dir=1;
  const segment=(ci,len)=>{ // one chord's share of a bar, through the scale it takes while it sounds
    const P=Pof(ci), T=chordBox(cur.prog[ci].pcs,P); if(!T.length) return Array(len).fill(null);
    const ti=n=>T.findIndex(t=>t.m===n.m);
    let j;
    if(!last){j=T.findIndex(t=>pc(t.s,t.f)===cur.prog[ci].ch.root); if(j<0) j=0;}
    else{ const C=T.length>1?T.filter(t=>t.m!==last.m):T; // a tone the last chord shares moves on rather than repeating
      const t=C.reduce((a,b)=>{const da=Math.abs(a.m-last.m), db=Math.abs(b.m-last.m); return db<da||(db===da&&Math.sign(b.m-last.m)===dir)?b:a;}); j=ti(t);}
    const step=()=>{let k=j+dir; if(k<0||k>=T.length){dir=-dir; k=j+dir;} j=Math.max(0,Math.min(T.length-1,k)); return T[j];};
    const out=[];
    if(D.pattern==='enclose'){ // the scale note above, the one below, then land on the tone; what doesn't fit a cell carries on through the tones
      let t=T[j];
      while(out.length<len){
        const up=P.find(n=>n.m>t.m), dn=[...P].reverse().find(n=>n.m<t.m), cell=[up,dn].filter(Boolean);
        if(out.length+cell.length+1<=len) out.push(...cell,t); else out.push(t);
        if(out.length<len) t=step();
      }
    }else if(D.pattern==='walk'){ // every beat lands on a tone of the chord; scale notes pass between
      let n=T[j];
      for(let k=0;k<len;k++){
        if(k>0&&k%D.sub===0){const near=T.filter(t=>Math.abs(t.m-n.m)<=5&&t.m!==n.m); n=near.length?near[rnd(near.length)]:T[rnd(T.length)];}
        else if(k>0){const i=P.findIndex(p=>p.m>=n.m), at=i<0?P.length-1:i; n=P[Math.max(0,Math.min(P.length-1,at+[-2,-1,1,2][rnd(4)]))];}
        out.push(n);
      }
    }else{ out.push(T[j]); while(out.length<len) out.push(step()); }
    last=out[out.length-1]; return out;
  };
  for(let b=0;b<cur.nbars;b++){ if(!B[b]) continue;
    const ks=[]; for(let k=0;k<L;k++) ks.push(B[b](k/L));
    for(let k=0;k<L;){const ci=ks[k]; let e=k; while(e<L&&ks[e]===ci) e++;
      segment(ci,e-k).forEach((n,j)=>seq.push(n===null?{rest:true,ci,bar:b,k:k+j,n:L,head:!j}:{...n,ci,bar:b,k:k+j,n:L,sw,head:!j}));
      k=e;}
  }
  return seq;
}
function techMarks(seq,prog){
  // strict alternate picking: down on every beat and every and, up in between; slurs: on each string, notes go in pairs,
  // the first picked and the second hammered on (going up) or pulled off (going down), counted from the low end of the
  // string, so an open string starts a hammer-on and ends a pull-off. Rests and strums break a run.
  if(D.tech==='altpick') return seq.map((n,j)=>n.rest||n.chord?n:{...n,pk:(prog?n.k:j)%2?'↑':'↓'});
  if(D.tech!=='slurs') return seq;
  seq=seq.map(n=>({...n}));
  const note=n=>n&&!n.rest&&!n.chord;
  for(let i=0;i<seq.length;){
    if(!note(seq[i])){i++; continue;}
    const up=i+1<seq.length&&note(seq[i+1])&&seq[i+1].m>seq[i].m; let j=i;
    while(j+1<seq.length&&note(seq[j+1])&&seq[j+1].s===seq[i].s&&(seq[j+1].m>seq[j].m)===up) j++;
    const L=j-i+1;
    for(let k=1;k<L;k++) if(up?k%2===1:(L-1-k)%2===0) seq[i+k].sl=up?'h':'p';
    i=j+1;}
  return seq;
}
function genProg(){
  // every chord gets a bar of the strum pattern, a bar of arpeggio, or both; steps carry their own length (n per bar)
  // a split bar changes chord partway through: each step plays whichever chord covers it (head marks a chord's first step)
  if(!cur.prog) return [];
  if(D.plan==='line') return techMarks(progLine(),true);
  if(D.plan==='tones') return techMarks(progTones(),true);
  const seq=[]; let bar=0;
  // triads: strum each once on the bar's first beat, strum the pattern, or pick its three notes
  const tri=D.plan==='triads', doStrum=tri?D.tplay==='pattern':strums(D), doPick=tri?D.tplay==='pick':picks(D), bgS=!tri&&D.sbg==='boom', bgP=!tri&&D.pick!=='arp';
  for(let b=0;b<cur.nbars;b++){
    const idx=cur.prog.map((p,i)=>p.bar===b?i:-1).filter(i=>i>=0); if(!idx.length) continue;
    const at=f=>idx.find(i=>f<cur.prog[i].to-1e-9)??idx[idx.length-1];
    const P=patFor(cur.prog[idx[0]].part), voiced=idx.every(i=>cur.prog[i].voicing);
    // a bar split between chords falls back to the strum pattern or the arpeggio
    const one=voiced&&idx.length===1, i=idx[0], nx=cur.prog.find(q=>q.bar===(b+1)%cur.nbars), nxt=D.plan==='strum'&&nx&&nx.ch.name!==cur.prog[i].ch.name?nx:null;
    if(tri&&D.tplay==='once'&&voiced){let prev=-1;
      for(let k=0;k<4;k++){const ci=at(k/4); seq.push(ci!==prev?{chord:true,strum:'x',ci,bar,k,n:4,head:true,down:true}:{rest:true,ci,bar,k,n:4}); prev=ci;} bar++; continue;}
    if(doStrum&&bgS&&one){seq.push(...withChord(i,()=>bgBar('boom',cur.prog[i],nxt,bar,i,true))); bar++;} // in Strum, then pick the next bar is the same chord, so no walk
    else if(doStrum&&voiced){ let prev=-1;
      for(let k=0;k<P.res;k++){const ci=at(k/P.res); seq.push({chord:true,strum:stepKind(P.steps[k]),down:stepDown(P.steps[k],k),ci,bar,k,n:P.res,sw:P.swing,live:!!P.live,head:ci!==prev}); prev=ci;} bar++; }
    if(doPick&&bgP&&one){seq.push(...withChord(i,()=>bgBar(D.pick,cur.prog[i],null,bar,i,true))); bar++; continue;}
    if(doPick||!voiced){
      const A={}, L=4*D.sub; idx.forEach(i=>A[i]=withChord(i,()=>arpNotes(cur.prog[i])));
      if(!idx.some(i=>A[i].length)) continue;
      let prev=-1, s0=0;
      for(let k=0;k<L;k++){const ci=at(k/L); if(ci!==prev) s0=k; const a=A[ci];
        seq.push(a.length?{...a[(k-s0)%a.length],ci,bar,k,n:L,sw:P.swing,head:ci!==prev}:{rest:true,ci,bar,k,n:L,head:ci!==prev}); prev=ci;}
      bar++; }
    if(D.plan==='mix'&&voiced){ // then a bar of scale run over the same chord, leading into the next one
      const nci=cur.prog.findIndex(q=>q.bar===(b+1)%cur.nbars), L=4*D.sub, R=withChord(i,()=>runBar(i,nci<0?i:nci,L));
      let prev=-1; for(let k=0;k<L;k++){const ci=at(k/L); seq.push(R[k]?{...R[k],run:true,ci,bar,k,n:L,sw:P.swing,head:ci!==prev}:{rest:true,ci,bar,k,n:L,head:ci!==prev}); prev=ci;}
      bar++; }
  }
  if(D.plan==='mix'&&TECH[D.tech]){ // the technique marks only the scale-run bars
    const m=techMarks(seq.map(n=>n.run?n:{...n,chord:true,keep:1}),true); return m.map((n,j)=>n.keep?seq[j]:n);}
  return seq;
}
function runBar(ci,nci,L){
  // a scale run of L notes, one scale step at a time through the box: it starts on the chord's root (the bass note you
  // just strummed when the box has it) and ends on a note of the next chord, its bass note when the steps allow, so the
  // run leads into the change. Spare steps go away from the target first, or past it and back.
  const P=boxNotes(), n=P.length, here=cur.prog[ci], next=cur.prog[nci];
  if(n<2) return [];
  const iOf=m=>P.findIndex(p=>p.m===m), bassM=v=>{if(!v) return null; const s=v.frets.findIndex(f=>f!==null); return s<0?null:MIDI[s]+capo()+v.frets[s];};
  const roots=P.map((p,i)=>pc(p.s,p.f)===here.ch.root?i:-1).filter(i=>i>=0);
  let a=iOf(bassM(here.voicing));
  if(a<0){const bm=bassM(here.voicing)??P[0].m; a=roots.length?roots.reduce((x,y)=>Math.abs(P[y].m-bm)<Math.abs(P[x].m-bm)?y:x):0;}
  const want=bassM(next.voicing)??P[a].m, tb=iOf(want);
  const tones=P.map((p,i)=>next.pcs.has(pc(p.s,p.f))?i:-1).filter(i=>i>=0);
  const tiers=[tb>=0?[tb]:[],tones.filter(i=>pc(P[i].s,P[i].f)===next.ch.root),tones].map(T=>T.slice().sort((x,y)=>Math.abs(P[x].m-want)-Math.abs(P[y].m-want)));
  const path=t=>{
    const d=Math.abs(t-a), extra=L-1-d; if(extra<0||extra%2) return null;
    const e=extra/2, dir=t>a?1:t<a?-1:(a+e<n?1:-1);
    for(let x=e;x>=0;x--){ // x steps away from the target first, the rest past it and back
      const lo=a-dir*x, over=t+dir*(e-x);
      if(lo<0||lo>=n||over<0||over>=n) continue;
      const out=[]; let i=a; out.push(i);
      for(let k=0;k<x;k++){i-=dir; out.push(i);}
      while(i!==over){i+=dir; out.push(i);}
      while(i!==t){i-=dir; out.push(i);}
      if(out.length===L) return out.map(j=>P[j]);
    }
    return null;
  };
  for(const T of tiers) for(const t of T){const r=path(t); if(r) return r;}
  return [];
}
function genSeq(){
  if(D.line==='prog') return genProg();
  let seq=techMarks(genLine());
  if(!D.pad||!cur.voicing||!seq.length){ // rests after the last root fill out its bar, so every pass starts on beat 1
    while(seq.length%(4*D.sub)) seq.push({rest:true}); return seq;}
  // Chord each bar: every bar opens with the chord on beat 1, and the line fills beats 2 to 4
  const out=[], per=3*D.sub; let i=0;
  while(i<seq.length){
    out.push({chord:true}); for(let r=1;r<D.sub;r++) out.push({rest:true});
    const chunk=seq.slice(i,i+per); i+=per;
    out.push(...chunk); for(let r=chunk.length;r<per;r++) out.push({rest:true});
  }
  return out;
}
function genLine(){
  // every drill starts and ends on a root: it steps in from the nearest root, and from its last note steps through
  // the box's scale notes to the nearest root (the key's root, or the chord's when that's chosen)
  const P=boxNotes(), home=D.resolve==='chord'?cur.chord.root:cur.key;
  const roots=P.map((p,k)=>pc(p.s,p.f)===home?k:-1).filter(k=>k>=0);
  const near=i=>roots.reduce((a,b)=>{const da=Math.abs(a-i),db=Math.abs(b-i);return db<da||(db===da&&b<a)?b:a;});
  let seq=genRaw();
  if(!seq.length||!roots.length) return seq;
  if(['updown','altpick','slurs'].includes(D.pattern)&&P.length>1){ // from the lowest root up to the top, down to the bottom, and back up to the root
    const r=roots[0]; seq=[...P.slice(r),...P.slice(0,-1).reverse(),...P.slice(1,r+1)];
  }else{
    const f=P.findIndex(p=>p.m===seq[0].m);
    if(f>=0){const r=near(f), dir=Math.sign(f-r), lead=[]; for(let i=r;i!==f;i+=dir) lead.push(P[i]); seq=[...lead,...seq];}
  }
  let i=P.findIndex(p=>p.m===seq[seq.length-1].m);
  if(i<0) return seq;
  const best=near(i), dir=Math.sign(best-i);
  while(i!==best){i+=dir; seq.push(P[i]);}
  return seq;
}
function genRaw(){
  const P=boxNotes(), n=P.length, seq=[];
  if(n<2) return P;
  const isC=p=>cur.chordPcs.has(pc(p.s,p.f));
  const upDown=X=>X.length<2?X:[...X,...X.slice(1,-1).reverse()];
  // patterns start on the lowest root (the key's, or the chord's when that's chosen), climb to the top, come down to the
  // bottom and climb back to that root, so a pass starts and ends on it with no lead-in
  const home=D.resolve==='chord'?cur.chord.root:cur.key, isH=p=>pc(p.s,p.f)===home;
  const r=Math.max(0,P.findIndex(isH));
  const fromRoot=(X,h)=>X.length<2||h<0?upDown(X):[...X.slice(h),...X.slice(0,-1).reverse(),...X.slice(1,h+1)];
  const groups=g=>{for(let i=r;i+g<=n;i++)for(let k=0;k<g;k++)seq.push(P[i+k]);
    for(let i=n-1;i-g+1>=0;i--)for(let k=0;k<g;k++)seq.push(P[i-k]);
    for(let i=0;i+g-1<=r;i++)for(let k=0;k<g;k++)seq.push(P[i+k]);};
  switch(D.pattern){
    case 'updown': case 'altpick': case 'slurs': return upDown(P);
    case 'strings':
      for(let a=0;a<5;a++){const X=P.filter(p=>p.s===a||p.s===a+1); if(X.length) (seq.length?upDown(X):fromRoot(X,X.findIndex(isH))).forEach(p=>{if(p!==seq[seq.length-1]) seq.push(p);});} // the first pair starts from its root; no note twice in a row
      return seq;
    case 'thirds':
      for(let i=r;i+2<n;i++) seq.push(P[i],P[i+2]);
      for(let i=n-1;i-2>=0;i--) seq.push(P[i],P[i-2]);
      for(let i=0;i+2<=r;i++) seq.push(P[i],P[i+2]);
      return seq;
    case 'g3': groups(3); return seq;
    case 'g4': groups(4); return seq;
    case 'arp':{const X=P.filter(isC); return fromRoot(X,X.findIndex(isH));}
    case 'enclose':{
      const ks=P.map((p,i)=>isC(p)?i:-1).filter(i=>i>=0);
      const cell=k=>[P[k+1],P[k-1],P[k]].filter(Boolean);
      fromRoot(ks,ks.findIndex(k=>isH(P[k]))).forEach(k=>seq.push(...cell(k)));
      return seq;
    }
    case 'walk':{
      const ks=P.map((p,i)=>isC(p)?i:-1).filter(i=>i>=0);
      const kh=ks.filter(k=>isH(P[k])); let pos=kh.length?kh[rnd(kh.length)]:ks[rnd(ks.length)]; const len=D.sub*8;
      for(let j=0;j<len;j++){
        if(j&&j%D.sub===0){const near=ks.filter(k=>Math.abs(k-pos)<=3&&k!==pos); pos=near.length?near[rnd(near.length)]:ks[rnd(ks.length)];}
        else{const steps=[-2,-1,1,2]; pos=Math.max(0,Math.min(n-1,pos+steps[rnd(4)]));}
        seq.push(P[pos]);
      }
      return seq;
    }
  }
  return P;
}
function regen(){
  st.pbar=0; st.seq=genSeq();
  if(st.playing){met.k=0; met.step=0; logStop(); logStart(); const T=lsDrillTake(); if(T) T.pass++;} // restart the drill on the next step, counted as a fresh downbeat
  st.paused=false; st.resumeK=0;
  render();
}

// ---------- metronome ----------
const met={timer:null,next:0,step:0,k:0,queue:[],raf:0,taps:[],tlen:0,endAt:0,ending:false,done:false};
// the drill timer: once time is up, a scale line finishes its run up and down, which ends on the root, and chords finish
// the current time through the changes; pausing keeps the time that's left
const TIMES=[[0,'No timer'],[30,'30 s'],[60,'1 min'],[120,'2 min'],[180,'3 min'],[300,'5 min'],[600,'10 min']];
const mmss=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
function timerText(){
  if(!saved.timer&&!met.tlen) return '';
  const hw=st.gp&&st.gp.playing, playing=st.playing||hw;
  if(met.ending) return hw?(st.gp.loop?'Time’s up: finishing the loop':'Time’s up: finishing the bar'):D.line==='prog'?'Time’s up: finishing the changes':'Time’s up: finishing the run';
  if(playing&&met.endAt) return `${mmss(Math.min(Math.ceil(met.tlen),Math.ceil(Math.max(0,met.endAt-ac.currentTime))))} left`;
  if(playing&&met.tlen) return `${mmss(met.tlen)} left`;
  if((st.paused||hw===false)&&st.tLeft!=null) return `${mmss(Math.ceil(st.tLeft))} left`; // paused, in Drill or on the highway
  if(st.timeUp) return `Done: ${mmss(st.timeUp)}`;
  return '';
}
function updTimer(){const el=document.getElementById('tleft'); if(!el) return; const t=timerText(); if(el.textContent!==t) el.textContent=t;}
const timeLabel=v=>{const x=TIMES.find(t=>t[0]===(+v||0)); return x?x[1]:mmss(+v);};
// the timer an exercise starts with, in Customize: attr says whose it is (Drill's own, or a session item being edited)
const timerSel=(v,attr,tip)=>`<select class="tsel" ${attr} aria-label="Timer" data-tip="${esc(tip)}">${TIMES.map(([t,l])=>`<option value="${t}"${t===(+v||0)?' selected':''}>${t?'⏱ '+l:l}</option>`).join('')}</select>`;
const timerTip=(name,where)=>`<b>Timer</b>: how long ${name} plays each time ${where}, then it ends cleanly. A scale line finishes its run up and down and ends on the root; chords finish the current time through the changes.`;
const timerHTML=()=>`<select class="tsel" data-tm="1" aria-label="Timer">${TIMES.map(([v,l])=>`<option value="${v}"${v===(saved.timer||0)?' selected':''}>${v?'⏱ '+l:l}</option>`).join('')}</select><span class="tleft" id="tleft" role="timer">${timerText()}</span>`;
function timeUp(t){met.done=true; met.queue.push({t,end:true});}
function startMet(fromK=0){
  ensureAC();
  if(!fromK&&!st.paused&&st.tturn){st.tturn=0; refresh(); st.seq=genSeq();} // All in turn starts again from root position
  if(!st.seq.length||(!fromK&&st.pbar&&!loopOn())){st.pbar=0; st.seq=genSeq();}
  if(loopOn()&&(fromK<st.loop.a||fromK>st.loop.b)) fromK=st.loop.a; // play starts at the loop's first note
  if(!st.seq.length) return;
  logStop(); logStart(); lsBeginD();
  met.tlen=st.paused&&st.tLeft!=null?st.tLeft:(saved.timer||0); met.endAt=0; met.ending=false; met.done=false; st.tLeft=null; st.timeUp=0;
  met.step=D.line==='prog'?-4:-4*D.sub; met.k=fromK<st.seq.length?fromK:0; st.paused=false; met.next=ac.currentTime+0.12; met.queue=[];
  st.playing=true; st.idx=-1;
  met.timer=setInterval(schedule,25); schedule();
  cancelAnimationFrame(met.raf); met.raf=requestAnimationFrame(draw);
  render();
}
function stopMet(){
  logStop(); lsEndD();
  clearInterval(met.timer); cancelAnimationFrame(met.raf);
  st.playing=false; st.paused=false; st.idx=-1; st.count=0; met.queue=[];
  met.tlen=0; met.endAt=0; met.ending=false; met.done=false; st.tLeft=null;
}
function pauseMet(){
  // keep the current note lit; resuming counts in and repeats the bar that was interrupted
  logStop(); lsEndD();
  const bar=4*D.sub, idx=st.idx;
  let k=idx>=0?idx-idx%bar:met.k-met.k%bar;
  if(D.line==='prog'){const j=idx>=0?idx:Math.min(met.k,st.seq.length-1), b=st.seq[j]?st.seq[j].bar:0; k=st.seq.findIndex(n=>n.bar===b);}
  st.tLeft=met.tlen?(met.endAt?Math.max(0.001,met.endAt-ac.currentTime):met.tlen):null; met.ending=false; met.done=false;
  clearInterval(met.timer); cancelAnimationFrame(met.raf);
  st.playing=false; st.paused=true; st.count=0; met.queue=[];
  st.resumeK=Math.max(loopOn()?st.loop.a:0,k);
  render();
}
function togglePlay(){
  if(st.mode==='drill'&&gpView()) return gpToggle();
  if(st.playing) pauseMet(); else startMet(st.paused?st.resumeK:0);
}
function schedule(){
  if(D.line==='prog') return pschedule();
  const sub=D.sub;
  while(met.next<ac.currentTime+0.12&&!met.done){
    const i=met.step, t=met.next;
    const beatNo=Math.floor(i/sub), beat=((i%sub)+sub)%sub===0, bar=beat&&((beatNo%4)+4)%4===0;
    if(D.click||i<0){ if(beat) click(t,bar?1760:1175,bar?0.4:0.25); else if(D.click&&sub>1) click(t,880,0.06); }
    if(i<0){ if(beat) met.queue.push({t,count:beatNo+5}); }
    else{
      if(met.tlen&&!met.endAt) met.endAt=t+met.tlen;
      const late=met.endAt&&t>=met.endAt-0.001; if(late&&!met.ending){met.ending=true; met.queue.push({t,ending:true});}
      if(met.k>=loopEnd()){ if(late){timeUp(t); return;} passEnd(t); } // time's up: the run (or the loop) plays to its end
      const n=st.seq[met.k], lastRoot=late&&n&&!n.rest&&!n.chord&&st.seq.slice(met.k+1,loopEnd()).every(x=>x.rest); // the run's last note rings
      if(n&&n.chord) strum(t,0.2);
      else if(n&&!n.rest&&D.notes) toneAt(MIDI[n.s]+capo()+n.f,t,lastRoot?0.9:n.sl?0.18:0.26); // a hammer-on or pull-off sounds softer than a picked note; the last root rings
      lsExpD(t,met.k); met.queue.push({t,k:met.k}); met.k++;
    }
    met.next+=60/saved.bpm/sub; met.step++;
  }
}
function passEnd(t){
  // after each pass: each shape in turn moves to the next shape, a chord-tone walk makes up a new line, a scale line run
  // through the changes picks the chords up where it left them, and the tempo ramp adds its bpm
  met.k=0; logPass(); {const T=lsDrillTake(); if(T) T.pass++;}
  if(loopOn()){ // a loop repeats the same notes: no new line, no next shape, but the tempo ramp still climbs each time round
    met.k=st.loop.a;
    if(D.ramp){saved.bpm=Math.min(260,saved.bpm+D.ramp); met.queue.push({t,bpm:true});}
    return;
  }
  let fresh=D.pattern==='walk'&&(D.line==='scale'||D.plan==='tones'), shape=false;
  if(D.line==='prog'&&D.plan==='line'&&D.over!=='restart'&&cur.prog&&cur.nbars>1){
    const last=st.seq[st.seq.length-1]; st.pbar=((st.pbar||0)+(last?last.bar+1:0))%cur.nbars; fresh=true;}
  if(D.where==='cycle'&&cycleNext()){fresh=shape=true;}
  if(D.line==='prog'&&D.plan==='triads'&&D.tinv==='turn'){st.tturn=((st.tturn||0)+1)%3; refresh(); fresh=shape=true;} // the next inversion up the neck
  if(fresh){st.seq=genSeq(); met.queue.push({t,newSeq:true,shape});}
  if(D.ramp){saved.bpm=Math.min(260,saved.bpm+D.ramp); met.queue.push({t,bpm:true});}
}
function cycleShapes(){return cur.pos.map(p=>p.lo);} // the shapes each shape in turn goes through: every box
function cycleNext(){
  const S=cycleShapes(); if(S.length<2) return false;
  F.pos=S[(S.indexOf(F.pos)+1)%S.length]; refresh(); save();
  if(lg.cur) (lg.cur.shapes=lg.cur.shapes||[]).includes(F.pos)||lg.cur.shapes.push(F.pos);
  return true;
}
function pschedule(){
  // progressions: a one-bar count-in of four clicks, then each step at its own bar's grid (strum bars 8 or 16, arpeggio bars 4 × notes per beat)
  while(met.next<ac.currentTime+0.12&&!met.done){
    const t0=met.next;
    if(met.step<0){
      click(t0,met.step===-4?1760:1175,met.step===-4?0.4:0.25); met.queue.push({t:t0,count:met.step+5});
      met.next+=60/saved.bpm; met.step++; continue;
    }
    if(met.tlen&&!met.endAt) met.endAt=t0+met.tlen;
    if(met.endAt&&t0>=met.endAt-0.001&&!met.ending){met.ending=true; met.queue.push({t:t0,ending:true});}
    if(met.k>=loopEnd()){ if(met.ending){timeUp(t0); return;} passEnd(t0); }
    const n=st.seq[met.k], dur=60/saved.bpm*4/n.n, per=n.n/4;
    const t=t0+((n.sw??R.swing)&&(n.n===8||n.n===16)&&n.k%2===1?dur/3:0); // shuffle: the second of each pair lands two thirds of the way through
    if(n.k%per===0&&D.click) click(t,n.k===0?1760:1175,n.k===0?0.4:0.25);
    if(D.notes){
      const v=cur.prog[n.ci]&&cur.prog[n.ci].voicing;
      if(n.chord){ if(n.strum!=='.'&&v) rstrum(t,n.v||v,n.down??n.k%2===0,n.strum,dur); }
      else if(!n.rest) toneAt(MIDI[n.s]+capo()+n.f,t,n.sl?0.18:0.26);
    }
    lsExpD(t,met.k); met.queue.push({t,k:met.k}); met.k++;
    met.next+=dur; met.step++;
  }
}
function draw(){
  const now=ac.currentTime; let changed=false, newTab=false, newChord=false, newShape=false;
  while(met.queue.length&&met.queue[0].t<=now){
    const e=met.queue.shift(); changed=true;
    if(e.end){const len=saved.timer||0; stopMet(); st.timeUp=len||1; render(); return;}
    if('count' in e){st.count=e.count; st.dhAt={t:e.t,q:e.count-5,q1:e.count-4};}
    if(e.newSeq) newTab=true;
    if(e.shape) newShape=true;
    if(e.bpm){const b=document.getElementById('bpmVal'); if(b) b.textContent=saved.bpm; save();}
    if('k' in e){st.count=0; st.idx=e.k; {const q=lsQD(e.k), n=st.seq[e.k]; st.dhAt={t:e.t,q,q1:q+(n&&n.n?4/n.n:1/D.sub)};}
      const n=st.seq[e.k]; if(cur.prog&&n&&n.ci!==cur.pci){setProgChord(n.ci); newChord=true;}}
  }
  if(newShape){fillSelects(); render(); updateTab(); met.raf=requestAnimationFrame(draw); return;} // the next shape: everything that names the box
  updTimer();
  if(changed){ if(newTab) renderTab(); renderBoard(); renderPrompt(); updateTab(); updateRGrid();
    if(newChord){renderVoice(); markProgChord();} }
  if(dhOn()) dhDraw(); // the highway scrolls every frame
  {const el=document.getElementById('dtally'); if(el){const x=dTally(); if(el.innerHTML!==x) el.innerHTML=x;}}
  met.raf=requestAnimationFrame(draw);
}

// ---------- strum patterns ----------
// Strum patterns on a grid of 8ths or 16ths. The strumming hand moves in constant motion: even steps are downstrokes, odd steps upstrokes.
// x strum, > accented strum, m muted strum (chuck), . the hand moves past without touching the strings (ghost).
// X, A and M are a strum, accent and chuck the other way: a downstroke on an & in 8ths, say, or an upstroke on a beat.
const RPATS=[
 ['Quarters and 8ths',[
  ['quarters','Quarter notes',8,'x.x.x.x.'],
  ['eighths','Straight 8ths',8,'xxxxxxxx'],
  ['backbeat','8ths, accents on 2 and 4',8,'xx>xxx>x'],
  ['chuck8','8ths, chucks on 2 and 4',8,'xxmxxxmx']]],
 ['Ghost strums',[
  ['faithful','Down, down-up, up-down-up',8,'x.xx.xxx'],
  ['dddu','Down, down-up, down, down-up',8,'x.xxx.xx'],
  ['push','Down, down-up, up-down',8,'x.xx.xx.'],
  ['oneand','Down on 1, then the ands of 2, 3 and 4',8,'x..x.x.x'],
  ['skank','Upstrokes on the ands only',8,'.x.x.x.x']]],
 ['16ths',[
  ['sixteenths','Straight 16ths',16,'xxxxxxxxxxxxxxxx'],
  ['gallop','8th and two 16ths (1 & a)',16,'x.xxx.xxx.xxx.xx'],
  ['revgallop','Two 16ths and an 8th (1 e &)',16,'xxx.xxx.xxx.xxx.'],
  ['funkchuck','1 & a, chucks on 2 and 4',16,'x.xxm.xxx.xxm.xx']]],
 ['Syncopated',[
  ['tresillo','3-3-2 (tresillo)',16,'x.....x.....x...'],
  ['anticip','Push into beat 3',16,'x.x....x..x.x.x.'],
  ['funkstab','Funk stabs',16,'x..x..x...x..x..'],
  ['offbeat16','16th offbeats (e and a)',16,'.x.x.x.x.x.x.x.x']]],
 ['Shuffle',[
  ['shuffle','Shuffle 8ths',8,'xxxxxxxx',true],
  ['shufflefaith','Shuffle: down, down-up, up-down-up',8,'x.xx.xxx',true],
  ['shufflechuck','Shuffle, chucks on 2 and 4',8,'xxmxxxmx',true]]]
];
const RPAT={}; RPATS.forEach(([g,list])=>list.forEach(([id,name,res,steps,swing])=>RPAT[id]={id,name,res,steps,swing:!!swing,group:g}));
if(R.pat!=='custom'&&!RPAT[R.pat]) R.pat='faithful';
const STEP_NAME={x:'strum','>':'accented strum',m:'muted strum (chuck)','.':'ghost, the hand moves past the strings'};
const FLIP_OF={x:'X','>':'A',m:'M',X:'x',A:'>',M:'m'}, stepKind=c=>({X:'x',A:'>',M:'m'}[c]||c); // a step's kind, whichever way it goes
const stepDown=(c,k)=>(k%2===0)!==/[XAM]/.test(c); // which way the hand strums on step k
const stepArrow=(c,k)=>stepKind(c)==='m'?'×':stepDown(c,k)?'↓':'↑';
const nextStep=c=>({'.':'x',x:'>','>':'m',m:'.',X:'A',A:'M',M:'.'}[c]||'x'); // click: strum, accent, chuck, ghost; a flipped step stays flipped
// 8ths to 16ths and back: every step keeps its count and its stroke, so an up on the & in 8ths stays an up in 16ths
function reGrid(steps,res){
  const keep=(c,from,to)=>{const kd=stepKind(c); return kd==='.'||stepDown(c,from)===stepDown(kd,to)?kd:FLIP_OF[kd];};
  if(res===16) return steps.split('').map((c,j)=>keep(c,j,2*j)+'.').join('');
  return steps.split('').filter((c,j)=>j%2===0).map((c,i)=>keep(c,2*i,i)).join('');
}
// while Drill plays a song's chords, its strum pattern is the song's own and is kept with the song
const songNow=()=>D.line==='prog'&&songProg(D.prog)?D.prog:null;
function keepSongStrum(){const key=strumKey(); if(key) writeStrum(key,{pat:R.pat,swing:!!R.swing,custom:{...R.custom}});}
function syncStrum(force){
  // Drill has one live strum pattern. While a song plays, it's the song's own (its "Your pattern" included);
  // the general pattern is set aside and comes back when you switch to anything else.
  try{LOG;}catch(e){return;}
  const id=strumKey(); if(!force&&(R.owner||null)===id) return;
  if(!R.owner) saved.rfree={pat:R.pat,custom:{...R.custom},swing:!!R.swing};
  if(id){const sp=strumAt(id)||{}, pat=sp.pat==='custom'||RPAT[sp.pat]?sp.pat:'faithful', P=RPAT[pat]||RPAT.faithful;
    R.pat=pat==='custom'&&!sp.custom?'faithful':pat; R.custom=sp.custom?{...sp.custom}:{res:P.res,steps:P.steps}; R.swing=sp.pat?!!sp.swing:!!P.swing; R.owner=id;}
  else{const f=saved.rfree; if(f){R.pat=f.pat; R.custom={...f.custom}; R.swing=!!f.swing;} delete R.owner;}
}
function curPat(){return R.pat==='custom'?{id:'custom',name:'Your pattern',res:R.custom.res,steps:R.custom.steps}:RPAT[R.pat];}
function countLabels(res){const sub={4:[],8:['&'],12:['trip','let'],16:['e','&','a']}[res]||['&']; return [1,2,3,4].flatMap(b=>[String(b),...sub]);}
function counting(P){const L=countLabels(P.res); return P.steps.split('').map((c,k)=>c==='.'?`(${L[k]})`:L[k]).join(' ');}
function rstrum(t,ch,down,c,dur){
  c=stepKind(c); if(c==='m'){click(t,150,0.32); click(t+0.004,2600,0.05); return;}
  const vol=c==='>'?0.2:0.12, len=Math.min(1.2,dur*2+0.15), gap=Math.min(0.012,dur/10);
  let j=0; (down?[0,1,2,3,4,5]:[5,4,3,2]).forEach(s=>{const f=ch.frets[s]; if(f!==null) toneAt(MIDI[s]+capo()+f,t+(j++)*gap,down?vol:vol*0.8,len);});
}
// ---------- practice log ----------
// Kept under its own key so a settings reset never touches it. With a GitHub token saved in this browser,
// it also syncs to a private gist, so every device that has the token shares one log.
const LOG_KEY='fret-log-v1', TOKEN_KEY='fret-gist-token', GIST_FILE='fretmap-log.json';
const now=()=>Date.now();
const rid=p=>p+now().toString(36)+Math.random().toString(36).slice(2,6);
let LOG={v:1,sessions:[],skills:{},gist:null};
try{const raw=localStorage.getItem(LOG_KEY); if(raw){const o=JSON.parse(raw); if(o&&o.v===1) LOG=Object.assign(LOG,o);}}catch(e){}
Object.values(LOG.skills).forEach(sk=>{ // older versions read C/G as C: read the parts again
  if(sk&&sk.kind==='song'&&sk.parts&&sk.parts.length){const ch=sk.parts.flatMap(p=>parseChords(p.text).chords); if(ch.length) sk.chords=ch;}});
if(songProg(D.prog)||/^mine-/.test(D.prog)) refresh(); // the first refresh ran before the log, which holds the song's chords and your progressions
function storeLog(){try{localStorage.setItem(LOG_KEY,JSON.stringify(LOG));}catch(e){}}
function saveLog(){storeLog(); syncSoon();}
const lg={cur:null,last:null,quiz:null}; // the running entry, the last finished one, the running quiz entry
const GAP=20*60e3, MIN_SECS=15, QUIZ_GAP=5*60e3;
const dayKey=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const hhmm=t=>{const d=new Date(t);return `${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;};
function sessionFor(t){
  let s=LOG.sessions[LOG.sessions.length-1];
  if(!s||t-s.end>GAP){s={id:rid('s'),start:t,end:t,entries:[]}; LOG.sessions.push(s);}
  return s;
}
function playId(x,pat){ // how each chord is played, as the log names it: the strum pattern or boom, then any pick style but the arpeggio
  const sp=x.sbg==='boom'?'boom':pat, pk=x.pick&&x.pick!=='arp'?x.pick:'';
  if(x.plan==='triads') return `${x.tstr||'gbe'}-${x.tinv||'close'}-${x.tplay||'once'}`;
  return x.plan==='strum'||x.plan==='mix'?sp:x.plan==='arp'?pk||'-':sp+(pk?'+'+pk:'');
}
function skillPlay(p){ // a logged progression's plan, strum and pick, reading the old bluegrass plans as the strum or pick they are now
  const o=PLAN_OLD[p[6]]; if(o) return {plan:o[0],strum:o[1]||null,pick:o[2]};
  const [a,b]=(p[7]||'').split('+');
  return p[6]==='strum'?{plan:'strum',strum:a,pick:null}:p[6]==='arp'?{plan:'arp',strum:null,pick:a==='-'?'arp':a}
    :p[6]==='both'?{plan:'both',strum:a,pick:b||'arp'}:p[6]==='mix'?{plan:'mix',strum:a,pick:null}:{plan:p[6],strum:null,pick:null};
}
function lineId(s){ // a scale line or chord tones over the changes, as the log names it: the pattern, how it meets the changes, the technique
  return `${s.pattern}${s.plan==='line'&&s.over==='restart'&&s.prog!=='one'?'-restart':''}${TECH[s.tech]?'-'+s.tech:''}`;
}
function skillNow(){
  // each shape in turn is one skill (its boxes listed in the log entry); one chord on another degree names the degree
  const k=cur.key, cyc=D.where==='cycle', wh=cyc?'c':cur.whole?'w':cur.lo, where=cyc?'each shape in turn':cur.whole?'whole neck':`frets ${cur.lo}–${cur.hi}`;
  if(D.line==='prog'&&cur.prog){
    const P=curPat(), pat=P.id==='custom'?`custom-${P.res}-${P.steps}`:P.id, tech=TECH[D.tech]?`, ${TECH[D.tech]}`:'';
    const sn=D.sbg==='boom'?'boom-chuck':P.id==='custom'?'your pattern':P.name.toLowerCase(), pn=D.pick!=='arp'?listLabel(PICK_CH,D.pick).toLowerCase():'';
    const plan=D.plan==='arp'?(pn?`, ${pn}`:'')
      :D.plan==='line'?`, ${patLabel(D.pattern).toLowerCase()}${D.over==='restart'&&D.prog!=='one'?' from each chord':''}${tech}`:D.plan==='tones'?`, ${patLabel(D.pattern).toLowerCase()}${tech}`
      :D.plan==='triads'?`, triads on ${tSetName(D.tstr)}, ${listLabel(TINV,D.tinv).toLowerCase()}`
      :`, ${sn}${D.plan==='both'&&pn?`, then ${pn}`:D.plan==='mix'?', then a scale run':''}`;
    const pid=D.prog==='one'&&D.chord?`one-${D.chord}`:D.prog;
    return {id:`prog:${k}:${F.fam}:${F.mode}:${wh}:${pid}:${D.plan}:${isLinePlan(D.plan)?lineId(D):playId(D,pat)}`,kind:'prog',
      name:`${keyName(k)} ${modeName()}: ${progLabel(D.prog)}, ${where}${plan}`};
  }
  const tech=TECH[D.tech]; // a picking or slur drill is its own skill, apart from the box's other patterns
  return {id:`box:${k}:${F.fam}:${F.mode}:${wh}${tech?':'+D.tech:''}`,kind:'box',name:`${keyName(k)} ${F.fam==='chrom'?'all notes':modeName()}, ${where}${tech?', '+tech:''}`};
}
function logStart(){
  const sk=skillNow(), t=now();
  if(!LOG.skills[sk.id]) LOG.skills[sk.id]={kind:sk.kind,name:sk.name};
  lg.cur={skill:sk.id,t0:t,bpm:[saved.bpm,saved.bpm],passes:0,sub:D.sub};
  if(sk.kind==='prog') Object.assign(lg.cur,{prog:D.prog,plan:D.plan,swing:R.swing},isLinePlan(D.plan)?{pattern:D.pattern,tech:D.tech}:{});
  else Object.assign(lg.cur,{pattern:D.pattern,chord:cur.chord.name,tech:D.tech});
  if(D.where==='cycle') lg.cur.shapes=[F.pos];
}
function logPass(){if(lg.cur){lg.cur.passes++; lg.cur.bpm[1]=saved.bpm;}}
const exTag=()=>st.ex&&st.ex.rid?{rid:st.ex.rid,uid:st.ex.uid}:{}; // the session step a run was played in, for the Exercises tab's list of this session's practice
function logStop(){
  const e=lg.cur; lg.cur=null; if(!e) return;
  const t=now(), secs=Math.round((t-e.t0)/1000); if(secs<MIN_SECS) return;
  e.bpm[1]=saved.bpm;
  const out={id:rid('e'),skill:e.skill,t:e.t0,secs,bpm:e.bpm,sub:e.sub,passes:e.passes,...exTag()};
  ['pattern','chord','prog','plan','swing','tech','shapes'].forEach(k=>{if(e[k]!==undefined&&!(k==='tech'&&e[k]==='any')) out[k]=e[k];});
  const s=sessionFor(e.t0); s.entries.push(out); s.end=Math.max(s.end,t);
  lg.last=out; {const T=lsDrillTake(); if(T) T.eidsD.push(out.id);} exRunMark(); saveLog(); tuLinkEntry(out);
}
function logAnswer(iv,ok){
  const t=now(); let q=lg.quiz;
  if(!q||t-q.lastT>QUIZ_GAP||q.m!==st.mode){ // Name it and Find it are logged apart
    if(!LOG.skills.iv) LOG.skills.iv={kind:'iv',name:'Intervals (Name it and Find it)'};
    const e={id:rid('e'),skill:'iv',t,secs:0,asked:0,right:0,miss:{},q:st.mode,...exTag()}; sessionFor(t).entries.push(e);
    q=lg.quiz={id:e.id,lastT:t,m:st.mode};
  }
  const e=findEntry(q.id); if(!e) {lg.quiz=null; return logAnswer(iv,ok);}
  e.secs+=Math.round(Math.min(60,(t-q.lastT)/1000)); e.asked++; if(ok) e.right++; else e.miss[iv]=(e.miss[iv]||0)+1;
  q.lastT=t; const s=LOG.sessions.find(s=>s.entries.includes(e)); if(s) s.end=Math.max(s.end,t);
  if(st.ex&&isQuiz(exOf(st.ex.ex))&&e.asked>=10) exRunMark();
  saveLog();
}
function findEntry(id){for(let i=LOG.sessions.length-1;i>=0;i--){const e=LOG.sessions[i].entries.find(e=>e.id===id); if(e) return e;} return null;}
const score=(b,per=true)=>b?b.bpm*(per?b.sub||1:1):0; // notes per minute, so 80 bpm in 16ths beats 120 bpm in 8ths
function subCounts(id){ // does notes per beat change what a skill plays? Lines and arpeggios, yes; strums, boom-chuck, crosspicking and Travis, no
  const p=id.split(':'); if(p[0]!=='prog') return true; const x=skillPlay(p);
  return isLinePlan(x.plan)||x.plan==='mix'||(x.plan==='arp'||x.plan==='both')&&x.pick==='arp';
}
function bestOf(id){ // fastest run marked clean, in notes per minute (in bpm when notes per beat changes nothing)
  const per=subCounts(id); let b=null;
  LOG.sessions.forEach(s=>s.entries.forEach(e=>{ if(e.skill===id&&e.clean){const x={bpm:e.clean,sub:e.sub,t:e.t}; if(score(x,per)>score(b,per)) b=x;} }));
  return b;
}
// ---- how a run went: one result for every exercise (Evan, 2026-12-14). A Drill run and a highway stretch both show resultHTML and
// record it with gradeEntry; e.clean (the bpm it was clean at) stays what every ✓, best tempo and goal reads. stepProgress is
// what a session step shows. See "Exercise results" in CLAUDE.md for adding an exercise type.
const RESULTS=[['clean','Clean'],['mostly','Mostly'],['notyet','Not yet']], RESULT_WORD={clean:'clean',mostly:'mostly clean',notyet:'not clean yet'};
const gradeOf=e=>e?e.grade||(e.clean?'clean':''):''; // entries from before the three answers have only clean
function gradeEntry(e,v,bpm,pct){ // v '' takes the result back
  if(!e) return; if(v) e.grade=v; else delete e.grade;
  if(v==='clean'){e.clean=bpm; if(pct!=null) e.cleanPct=pct;} else {delete e.clean; delete e.cleanPct;}
}
function resultHTML(o){ // the tally (passes · time) and the three buttons. o: grade, passes, secs, act, id, off (why they're off, or ''), tip(v), sug (a result fretmap heard: a dashed outline)
  const n=o.passes||0, tally=o.secs==null?'':`<span class="rtally"><b>${n} pass${n===1?'':'es'}</b> · <span class="rtime">${minSec(o.secs)}</span></span>`;
  return `<span class="result"${o.id?` id="${o.id}"`:''}>${tally}<span class="rgroup" role="group" aria-label="How did it go?">${RESULTS.map(([v,l])=>`<button class="rg${v==='clean'?' ok':''}${o.sug===v?' sug':''}" data-act="${o.act}" data-v="${v}" aria-pressed="${o.grade===v}"${o.off?' disabled':''} data-tip="${esc(o.off||(o.grade===v?'Click again to take it back.':o.tip(v)+(o.sug===v?' Fretmap’s check of your take suggests this one (dashed outline); it’s still your call.':'')))}">${v==='clean'?'✓ ':''}${l}</button>`).join('')}</span>${o.nk?`<input class="rnote" type="text" data-note="${o.nk}" maxlength="${RUN_NOTE_MAX}" value="${esc(o.note||'')}" placeholder="Comment (optional)" aria-label="Your comment on how it went"${o.off?' disabled':''} data-tip="${esc(o.off||'Optional: a few words on how it went, in your own words. Kept with this result; the tutor reads it.')}">`:''}</span>`;
}
const RUN_NOTE_MAX=200;
const noteFocus=()=>{const a=document.activeElement; return a&&a.classList&&a.classList.contains('rnote')?{k:a.dataset.note,v:a.value,s:a.selectionStart,e:a.selectionEnd}:null;};
function noteRefocus(f){ if(!f) return; const x=document.querySelector(`.rnote[data-note="${f.k}"]`); if(!x||x===document.activeElement||x.disabled) return;
  if(x.value!==f.v) x.value=f.v; x.focus(); try{x.setSelectionRange(f.s,f.e);}catch(e){} } // a redraw while typing keeps the box, its text and the caret
function runNote(v,keep){ const e=lg.last; if(!e) return; v=String(v||'').slice(0,RUN_NOTE_MAX); if(keep) v=v.trim(); if(v) e.note=v; else delete e.note; if(keep) saveLog(); } // Drill: the run just played
addEventListener('input',e=>{ const t=e.target; if(t.classList&&t.classList.contains('rnote')) (t.dataset.note==='gp'?gpNote:runNote)(t.value,false); });
addEventListener('change',e=>{ const t=e.target; if(t.classList&&t.classList.contains('rnote')) (t.dataset.note==='gp'?gpNote:runNote)(t.value,true); });
const minSec=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
function gradeRun(v){ const e=lg.last; if(!e) return; gradeEntry(e,gradeOf(e)===v?'':v,e.bpm[1]); saveLog(); render(); } // Drill: the run just played
const canClean=()=>!st.playing&&lg.last&&lg.last.bpm&&now()-(lg.last.t+lg.last.secs*1000)<10*60e3&&lg.last.skill===skillNow().id;
function addSong(name,artist,link,key,minor,prog,chordText,voicings){
  name=(name||'').trim(); if(!name) return false;
  const slug=(name+' '+(artist||'')).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const id=`song:${slug}`, t=now(), o=LOG.skills[id]&&!LOG.skills[id].gone?LOG.skills[id]:{}; // a deleted song comes back fresh
  const ch=parseChords(chordText), first=ch.chords.length?parseChord(ch.chords[0]):null;
  if(+key<0){key=first?first.root:0; if(first) minor=first.rel.includes(3)&&!first.rel.includes(4)?1:0;} // key from the first chord
  LOG.skills[id]={...o,kind:'song',name,artist:(artist||'').trim(),key:+key||0,minor:!!+minor,prog:PROG_BY[prog]?prog:'pop',added:o.added||t,updated:t,gone:false};
  if(ch.chords.length){LOG.skills[id].chords=ch.chords; LOG.skills[id].chordText=String(chordText).trim().slice(0,400);} else {delete LOG.skills[id].chords; delete LOG.skills[id].chordText;}
  const vs={}; Object.entries(voicings||{}).forEach(([n,f])=>{const x=parseFrets(f); if(x&&ch.chords.includes(n)) vs[n]=fretText(x);});
  if(Object.keys(vs).length) LOG.skills[id].voicings=vs; else delete LOG.skills[id].voicings;
  if(/^https:\/\//.test((link||'').trim())) LOG.skills[id].link=link.trim(); else delete LOG.skills[id].link;
  saveLog(); return id;
}
function songDelete(id){ // a marker stays, so a sync doesn't bring the song back; the practice log keeps its entries
  const sk=LOG.skills[id]; st.songDel=null; if(!sk||sk.kind!=='song'||sk.gone) return render();
  const fid=sk.gp&&sk.gp.id;
  LOG.skills[id]={kind:'song',name:sk.name,artist:sk.artist||'',added:sk.added,updated:now(),gone:true}; saveLog();
  if(fid&&!gpSongOf(fid)&&!(st.gp&&st.gp.fid===fid)) gpDbDel(fid).catch(()=>{}).then(()=>{if(st.gpFiles!==undefined) gpFilesLoad();}); // the open highway keeps its file until ✕
  if(st.song===id){st.song=null; st.vpick=null;}
  if(saved.fmode==='song'&&saved.fsong===id){saved.fsong=null; fillSongSel(); setFocusKey(); if(st.mode!=='songs') return;}
  render();
}
function setSong(id,patch){const sk=LOG.skills[id]; if(!sk) return; Object.assign(sk,patch,{updated:now()}); saveLog();}
// ---- merging two copies of the log (another device's, or an imported file): nothing is ever dropped
function mergeLogs(a,b){
  const sessions={};
  [...(a.sessions||[]),...(b.sessions||[])].forEach(s=>{
    const x=sessions[s.id];
    if(!x){sessions[s.id]={...s,entries:s.entries.map(e=>({...e}))}; return;}
    x.start=Math.min(x.start,s.start); x.end=Math.max(x.end,s.end);
    s.entries.forEach(e=>{const o=x.entries.find(o=>o.id===e.id);
      if(!o) x.entries.push({...e});
      else mergeEntry(o,e);});
    x.entries.sort((p,q)=>p.t-q.t);
  });
  const skills={...(a.skills||{})};
  Object.entries(b.skills||{}).forEach(([id,s])=>{
    const o=skills[id]; if(!o){skills[id]={...s}; return;}
    skills[id]=(s.updated||0)>=(o.updated||0)?{...o,...s}:{...s,...o}; // the newer edit (a song's rating, say) wins
  });
  // sessions you set up, how far you got in each, and your defaults: the newer copy of each wins
  const newer=(x,y,f)=>{const o={...(x||{})}; Object.entries(y||{}).forEach(([id,v])=>{const u=o[id]; if(!u||(v[f]||0)>(u[f]||0)) o[id]=v;}); return o;};
  return {v:1,sessions:Object.values(sessions).sort((p,q)=>p.start-q.start),skills,gist:a.gist||null,
    routines:newer(a.routines,b.routines,'updated'),runs:newer(a.runs,b.runs,'t'),exprefs:newer(a.exprefs,b.exprefs,'updated'),exuser:newer(a.exuser,b.exuser,'updated'),progs:newer(a.progs,b.progs,'updated')};
}
function mergeEntry(o,e){ // the same run in two copies: the fuller one wins, and no mark or comment from either is lost
  const ec=e.grade==='clean'||(!e.grade&&e.clean), oc=o.grade==='clean'||(!o.grade&&o.clean);
  const win=(e.asked||0)>(o.asked||0)||(ec&&!oc)||(e.secs||0)>(o.secs||0)?e:o, lose=win===e?o:e;
  const cl=(ec||oc)?(win===e?ec:oc)?win:lose:null; // a Clean mark on either copy is kept
  const grade=cl?'clean':win.grade||lose.grade, note=win.note||lose.note, m={...lose,...win};
  delete m.grade; delete m.clean; delete m.cleanPct; delete m.note;
  if(grade) m.grade=grade; if(cl){ if(cl.clean!=null) m.clean=cl.clean; if(cl.cleanPct!=null) m.cleanPct=cl.cleanPct; }
  if(note) m.note=note;
  ['secs','passes'].forEach(k=>{const v=Math.max(o[k]||0,e[k]||0); if(v||k in m) m[k]=v;}); // one copy may have seen more of it
  Object.keys(o).forEach(k=>delete o[k]); Object.assign(o,m);
}
function relink(){ if(lg.last) lg.last=findEntry(lg.last.id)||lg.last; } // merging copies entries; keep pointing at the live one
const exportable=()=>({v:1,sessions:LOG.sessions,skills:LOG.skills,routines:LOG.routines,runs:LOG.runs,exprefs:LOG.exprefs,exuser:LOG.exuser,progs:LOG.progs||{}});
function exportLog(){
  const blob=new Blob([JSON.stringify(exportable(),null,1)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`fretmap-log-${dayKey(now())}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function importLog(text){
  let o; try{o=JSON.parse(text);}catch(e){return 'That file isn’t a Fretmap log.';}
  if(!o||o.v!==1||!Array.isArray(o.sessions)) return 'That file isn’t a Fretmap log.';
  LOG=mergeLogs(LOG,o); relink(); saveLog(); return '';
}
// ---- gist sync
const sync={state:'',msg:'',timer:null,busy:false,at:0};
function token(){try{return localStorage.getItem(TOKEN_KEY)||'';}catch(e){return '';}}
function setToken(t){try{t?localStorage.setItem(TOKEN_KEY,t):localStorage.removeItem(TOKEN_KEY);}catch(e){}}
async function gh(path,opt={}){
  const r=await fetch('https://api.github.com'+path,{...opt,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token(),...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(!r.ok){const err=new Error(r.status===401?'GitHub didn’t accept the token. It may have expired.':r.status===403||r.status===404&&path==='/gists'?'The token can’t reach your gists. It needs the gist permission.':`GitHub answered with error ${r.status}.`); err.status=r.status; throw err;}
  return r.json();
}
async function findGist(){
  for(let page=1;page<=5;page++){
    const list=await gh(`/gists?per_page=100&page=${page}`);
    const g=list.find(g=>g.files&&g.files[GIST_FILE]); if(g) return g.id;
    if(list.length<100) break;
  }
  return null;
}
async function readGist(id){
  const g=await gh('/gists/'+id), f=g.files&&g.files[GIST_FILE]; if(!f) return null;
  let txt=f.content; if(f.truncated) txt=await (await fetch(f.raw_url)).text();
  try{const o=JSON.parse(txt); return o&&o.v===1?o:null;}catch(e){return null;}
}
async function syncNow(){
  if(!token()||sync.busy) return;
  sync.busy=true; sync.state='working'; renderSyncState();
  try{
    let id=LOG.gist&&LOG.gist.id, remote=null;
    if(!id) id=await findGist();
    if(id){ try{remote=await readGist(id);}catch(e){ if(e.status===404) id=null; else throw e; } }
    if(remote){LOG=mergeLogs(LOG,remote); relink();}
    const content=JSON.stringify(exportable());
    if(id) await gh('/gists/'+id,{method:'PATCH',body:JSON.stringify({files:{[GIST_FILE]:{content}}})});
    else id=(await gh('/gists',{method:'POST',body:JSON.stringify({description:'Fretmap practice log',public:false,files:{[GIST_FILE]:{content}}})})).id;
    LOG.gist={id}; storeLog(); sync.at=now(); sync.state='ok'; sync.msg='';
  }catch(e){sync.state='err'; sync.msg=e.message||'Sync failed.';}
  sync.busy=false; renderSyncState();
}
function syncSoon(){ if(!token()) return; clearTimeout(sync.timer); sync.timer=setTimeout(syncNow,4000); }
function renderSyncState(){ renderStats(); if(st.setOn) setShow(); else if(st.mode==='practice'){renderPrompt(); renderPanel();} }
// ---- totals for the views
const entriesSince=t=>LOG.sessions.flatMap(s=>s.entries).filter(e=>e.t>=t);
const startOfDay=t=>{const d=new Date(t); d.setHours(0,0,0,0); return d.getTime();};
const mins=list=>Math.round(list.reduce((a,e)=>a+(e.secs||0),0)/60);

// ---------- render ----------
const nextTagEl=document.getElementById('nextTag');
nextTagEl.addEventListener('click',()=>{st.showNext=!st.showNext; renderBoard();});
const promptEl=document.getElementById('prompt'), panel=document.getElementById('panel'), sheetEl=document.getElementById('sheet');
function renderStats(){
  const m=mins(entriesSince(startOfDay(now())));
  document.getElementById('stats').innerHTML=`<b>${m} min</b> today${sync.state==='err'?', <span style="color:var(--bad)">sync failed</span>':''}`;
  const sb=document.getElementById('soundBtn'); sb.innerHTML=saved.sound?ICONS.sound:ICONS.mute; sb.setAttribute('aria-label',saved.sound?'Sound on':'Sound off');
}
function render(){
  document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===st.mode||(b.dataset.mode==='quiz'&&(st.mode==='name'||st.mode==='find'))));
  document.getElementById('goal').hidden=st.mode==='songs'; // a song has its own key, so the focus bar steps aside
  appEl.classList.toggle('m-practice',st.mode==='practice'||st.mode==='songs'); appEl.classList.toggle('m-songs',st.mode==='songs'); appEl.classList.toggle('m-drill',st.mode==='drill');
  if(saved.fmode==='song'&&!focusSong()) saved.fmode='key'; // the song was removed
  if(st.gp) gpKeepPlace();
  const nf=noteFocus();
  fillSongSel(); renderStats(); focusText(); gpHead(); renderBoard(); renderPrompt(); renderPanel(); renderSheet(); renderVoice(); renderHowto(); renderEx(); updateLive(); setShow(); navSync(); padForBar();
  noteRefocus(nf);
}
let pbarSeen=null, pbarRO=null;
function padForBar(){
  // on a phone Drill's play bar is pinned (above the tabs upright, at the foot of the right column sideways), so the page keeps that much room at the bottom
  const pb=!wide?panel.querySelector('.pbar'):null;
  if(pb===pbarSeen) return; pbarSeen=pb;
  if(pbarRO) pbarRO.disconnect();
  const set=()=>appEl.style.setProperty('--pbarh',pb?pb.offsetHeight+'px':'0px'); set();
  if(pb&&window.ResizeObserver){pbarRO=pbarRO||new ResizeObserver(()=>{if(pbarSeen) appEl.style.setProperty('--pbarh',pbarSeen.offsetHeight+'px');}); pbarRO.observe(pb);}
}
const picking=()=>st.mode==='drill'&&st.picking;
function drillLabel(p){
  const ivK=ivOf(p,cur.key), ivC=ivOf(p,cur.chord.root);
  const ref=D.ref==='chord'?ivC:ivK;
  const t=saved.labels==='notes'?noteName(pc(p.s,p.f)):(D.ref==='chord'?chordIv(cur.chord,ivC)[0]:F.fam==='chrom'?IV[ivK][0]:labIn(ivK,dset())[0]);
  return {ref,t};
}
function quizDot(s,f){
  // the quiz's dots: R gold with a pearl ring; the note to name a pearl ? with a gold ring; an answer in its degree's color,
  // ringed green when right and red when wrong; after Find it, the other places that degree sits, faded
  const q=st.q; if(!q) return null;
  if(s===q.root.s&&f===q.root.f) return {t:'R',cls:'root'};
  if(st.mode==='name'){
    if(s!==q.target.s||f!==q.target.f) return null;
    return q.answered?{t:lab(q.iv)[0],c:COL[q.iv],cls:q.picked===q.iv?'right':'wrong'}:{t:'?',cls:'ask'};
  }
  const iv=ivOf({s,f},q.key), out=!cur.whole&&!inWin(f);
  if(q.picked&&q.picked.s===s&&q.picked.f===f) return {t:lab(iv)[0],c:COL[iv],cls:iv===q.iv?'right':'wrong'};
  return q.answered&&iv===q.iv&&!out?{t:lab(iv)[0],c:COL[iv],cls:'faint'}:null;
}
function quizKey(){ // the quiz's key, from the dots it draws
  const q=st.q; if(!q) return '';
  const seen=new Map();
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){const d=quizDot(s,f); if(d&&!seen.has(d.cls)) seen.set(d.cls,d);}
  const g=k=>seen.has(k)?[seen.get(k)]:[], L=lab(q.iv), name=st.mode==='name';
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${nkRow(g('root'),`${keyName(q.key)}, the root. Count up from here, in any octave.`)}
    ${nkRow(g('ask'),'The note to name: which degree of the scale is it?')}
    ${nkRow(g('right'),name?'Right: the dot shows its degree, ringed green.':`Your ${tapWord(false)}, ringed green: right.`)}
    ${nkRow(g('wrong'),name?'Not quite: the dot shows the degree it is, ringed red.':`Your ${tapWord(false)}, ringed red, labeled with the degree it is.`)}
    ${nkRow(g('faint'),`Faded: the other places the ${L[1]} sits${cur.whole?'':' in the position'}.`)}
    </div>${cur.whole?'':`<p class="hint">Shaded frets sit outside the position, ${esc(cur.posLabel)}.</p>`}`);
}
const showChord=()=>{const ct=chordTones(); return ct.length===st.visible.size&&ct.every(x=>st.visible.has(x));}; // Explore's Show: Chord tones
function exploreDot(s,f){
  // Explore draws the scale like Drill draws a line: the root gold with a pearl ring, each degree in its own color,
  // and with Show: Chord tones the rest of the scale as smaller pearl passing tones; notes outside the position fade
  const iv=ivOf({s,f},cur.key), ghost=(!cur.whole&&!inWin(f))?' ghost':'', t=saved.labels==='notes'?noteName(pc(s,f)):lab(iv)[0];
  if(iv===0) return {t,cls:'root'+ghost};
  if(!cur.set.has(iv)) return null;
  const mc=modeColor(), m=mc&&mc.iv===iv&&!picking()?' mcol':'';
  if(picking()||st.visible.has(iv)) return {t,c:COL[iv],cls:ghost+(picking()?' faint':'')+m};
  return showChord()?{t,cls:'pass'+ghost+m}:null;
}
function lineDot(s,f){
  // how Drill draws a note: a solid dot in its degree's color for a chord tone (the root gold with a pearl ring), a smaller pearl dot
  // for a passing tone, a gold ring on the note each pass starts and ends on (the root's own pearl ring already says it), a dashed edge outside the key
  const {ref,t}=drillLabel({s,f}), p=pc(s,f), isC=cur.chordPcs.has(p), root=isC&&ref===0, home=D.resolve==='chord'?cur.chord.root:cur.key;
  const cls=(isC?(root?'root':''):'pass')+(D.line!=='prog'&&p===home&&!root?' home':'')+(F.fam!=='chrom'&&!cur.set.has(ivOf({s,f},cur.key))?' outk':'');
  return {t,c:COL[ref],cls};
}
function renderBoard(){drawBoard(); keepInView();}
let viewKey='';
function snapFret(w,R,x){ // the nearest fret edge to a scroll position, so the first fret shown is whole
  let best=x, d=1e9;
  for(let f=zoom[0];f<=zoom[1];f++){const L=cells[0][f].getBoundingClientRect().left-R.left+w.scrollLeft; if(Math.abs(L-x)<d){d=Math.abs(L-x); best=L;}}
  return Math.max(0,Math.min(w.scrollWidth-w.clientWidth,best));
}
function keepInView(){
  // when the neck scrolls sideways: keep the hand's reach in view while the drill plays (the note now and the next few),
  // and show the focus box, or the start of a whole-neck run, when the view changes
  const w=neck.parentElement; if(w.scrollWidth<=w.clientWidth+1||st.mode==='drill'&&gpView()) return;
  const R=w.getBoundingClientRect(), key=`${st.mode}:${zoom}:${cur.lo}`;
  const to=x=>{try{w.scrollTo({left:x,behavior:'smooth'});}catch(e){w.scrollLeft=x;}};
  if((st.playing||st.paused)&&st.idx>=0&&st.seq&&st.seq.length){
    const fs=[]; for(let k=-1;k<=6;k++){const n=st.seq[st.idx+k]; if(n&&!n.rest&&!n.chord&&n.f!=null) fs.push(n.f);}
    if(fs.length){const a=cells[0][Math.min(...fs)].getBoundingClientRect(), b=cells[0][Math.max(...fs)].getBoundingClientRect();
      if(a.left<R.left+4||b.right>R.right-4) to(w.scrollLeft+(a.left+b.right)/2-R.left-R.width/2);}
    viewKey=key; return;}
  const FP=st.mode==='explore'&&(fingPickAny()||(cbXShown()||{v:{}}).v.frets);
  if(FP){ // a shape from the Fingerings row: bring the whole shape into view
    const fr=FP.filter(f=>f!==null&&f>0), k3=key+':fp:'+FP.join(); if(k3===viewKey||!fr.length) return; viewKey=k3;
    const a=cells[0][Math.min(...fr)].getBoundingClientRect(), b=cells[0][Math.max(...fr)].getBoundingClientRect();
    if(a.left<R.left+4||b.right>R.right-4) to(w.scrollLeft+(a.left+b.right)/2-R.left-R.width/2); return;}
  const q=(st.mode==='name'||st.mode==='find')&&st.q;
  if(q){ // a quiz question: center the R, and the ? beside it
    const k2=key+`:${q.root.s}/${q.root.f}`; if(k2===viewKey) return; viewKey=k2;
    const fs=[q.root.f].concat(st.mode==='name'?[q.target.f]:[]), a=cells[0][Math.min(...fs)].getBoundingClientRect(), b=cells[0][Math.max(...fs)].getBoundingClientRect();
    to(snapFret(w,R,w.scrollLeft+(a.left+b.right)/2-R.left-R.width/2)); return;}
  if(key===viewKey) return; viewKey=key;
  const c=cells[0][Math.max(zoom[0],cur.whole?0:cur.lo-1)]; if(c) to(w.scrollLeft+c.getBoundingClientRect().left-R.left);
}
function drawBoard(){
  const q=st.q, cp=capo();
  {const v=st.mode==='drill'&&gpView(), dh=dhOn(); gpShow(v||dh); neck.closest('.neck-box').classList.toggle('gpn',gvNeck()); if(st.gp&&!gvNeck()) st.gp.gvKey=null; if(dh){dhDraw(); return;} if(v){gpHighway(); return;}} // a Guitar Pro file, or Drill's line on the highway: the highway, and the notation and tab under it
  fnums[0].textContent=cp?`capo ${cp}`:'open';
  if(st.mode!=='drill') nextTagEl.hidden=true;
  if(st.mode==='practice'||st.mode==='songs') return; // the neck is hidden
  if(NOTES.map((_,p)=>noteName(p)).join()+STR_NAME.join()!==labelKey) relabelNeck();
  const songWin=wide&&st.mode==='drill'&&!picking()&&songNow()&&(st.playing||st.paused)&&cur.voicing; // a song playing: about 7 frets that follow the chord
  if(songWin){const fz=cur.voicing.frets.filter(f=>f>0), lo=fz.length?Math.min(...fz):1, a=cur.voicing.frets.includes(0)||lo<=3?0:Math.min(NF-7,lo-1); setZoom(a,a+7);} // open strings keep the nut in view
  else if(st.mode==='drill'&&!picking()&&!wide) setZoom(Math.max(0,cur.lo-1),Math.min(NF,cur.hi+1)); else setZoom(0,NF);
  {const cap=document.getElementById('neckCap'); if(cap){cap.hidden=!songWin; if(songWin) cap.textContent=`Playing: frets ${zoom[0]}–${zoom[1]} follow the chord`;}}
  drawCmap();
  rollNeck();
  {const mc=modeColor(); neck.style.setProperty('--mc',mc?COL[mc.iv]:'transparent');}
  const nowN=(st.playing||st.paused)&&st.idx>=0?st.seq[st.idx]:null;
  // a single note lights up its whole string, so you can see which string to pick
  const lit=st.mode==='drill'&&nowN&&!nowN.chord&&nowN.s!=null&&nowN.f!=null&&D.guide!=='blind'?nowN.s:-1;
  [...strsEl.children].forEach((sp,s)=>{sp.classList.toggle('play',s===lit); if(s===lit) sp.style.setProperty('--c',COL[drillLabel(nowN).ref]);});
  // a scale line plays each pitch once, so a note it skips (the same pitch on the next string) isn't drawn
  const played=st.mode==='drill'&&D.line!=='prog'?new Set(boxNotes().map(n=>n.s+':'+n.f)):null;
  const nextN=nowN?st.seq[(st.idx+1)%st.seq.length]:null;
  const same=(a,s,f)=>a&&a.s===s&&a.f===f;
  const E=exSong(), EV=E&&E.c?(fingPick(E.c,E.key)||exVoicing(E,E.sel)):null, ERel=E&&E.c?exOverRel(E):null;
  // Fingers: the voicing's dots show which finger frets them, the rest of the chord fades, and the next chord previews as dark dots with pearl rings
  // in Strum, then scale the run bar shows degrees, since a run moves through every finger; the next chord's fingers ring the neck
  const FC=st.mode==='explore'&&!E&&fcOn()?fcNow():null, FCF=FC&&FC.ch?fingering(FC.fr):null; // Change the chord: the frets you hold
  const LKX=st.mode==='explore'&&!FC?lkShown():null, LK=st.mode==='explore'&&(lkSel()!==null||LKX)?{p:lkSel(),X:LKX}:null;
  const nowRun=!!(nowN&&nowN.run), FA=st.mode==='drill'&&fingOn()&&!nowRun?fingering(cur.voicing.frets):null;
  const hideAll=FA&&st.playing&&st.idx>=0&&D.guide==='blind';
  const PV=st.mode==='drill'&&D.guide!=='blind'&&previewNow()?nextProg():null, PF=PV?fingering(PV.voicing.frets):null;
  // with Fingerings on, the shape on the neck in Explore shows its fingers and its barre too
  const XF=st.mode==='explore'&&saved.lkFing?(E?(EV?fingering(EV):null):LKX?fingering(LKX.v.frets):null):null, EF=E&&XF&&saved.lkFlab?XF:null;
  // a box picked in Explore's key view: the home chord's shape inside it, big dots in their degree colors, the rest of the box pearl
  const BS=st.mode==='explore'&&!E&&!LK&&!FC&&!picking()&&cur.bshape&&!cbXShown()&&!fingPickAny()?cur.bshape:null, BSF=BS?fingering(BS.frets):null;
  const BA=FA||XF||BSF||FCF;
  updNextTag(!!PV); barreEl.classList.toggle('fadeprev',!!PV);
  barreEl.style.display=BA&&BA.barre&&!hideAll?'':'none';
  if(BA&&BA.barre){const B=BA.barre; if(horiz) place(barreEl,String(B.f+1),`${6-B.b}/${7-B.a}`); else place(barreEl,`${B.a+2}/${B.b+3}`,String(B.f+1));}
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){
    const c=cells[s][f];
    if(E){ // a song: the chosen chord's notes, the rest of the key, and the shape you play
      c.classList.toggle('out',!cur.whole&&!inWin(f));
      const n=pc(s,f), ghost=(!cur.whole&&!inWin(f))?' ghost':'', kiv=(n-E.key+12)%12, inK=E.scale.includes(kiv);
      if(!E.c){dot(c,inK?{t:kiv===0?'R':lab(kiv)[0],c:COL[kiv],cls:(kiv===0?'root':'')+ghost}:null); continue;}
      const civ=(n-E.c.root+12)%12, inC=E.c.rel.includes(civ), ref=saved.exlab==='key'?kiv:civ, inO=E.over.includes(kiv);
      const t=saved.exlab==='notes'?exNote(E,n):saved.exlab==='key'?labIn(kiv,new Set(E.over))[0]:exDeg(E,n)[0];
      const vc=EV&&EV[s]===f?' vc':'';
      if(EF){ // fingers: the shape's dots show which finger frets them, the rest fades behind
        if(vc){dot(c,f===0?{t:'0',c:COL[ref],cls:'openv'+(inK?'':' outk')}:{t:EF.fing[s],c:COL[ref],cls:(ref===0?'root':'')+(inK?'':' outk')});continue;}
        if(f===0&&EV[s]===null){dot(c,{t:'×',cls:'mute'});continue;}
        dot(c,inC?{t,c:COL[ref],cls:(ref===0?'root':'')+ghost+' under'}:null); continue;
      }
      if(inC) dot(c,{t,c:COL[ref],cls:(ref===0?'root':'')+(inK?'':' outk')+ghost+vc});
      else if(inO) dot(c,{t,cls:'pass'+ghost+vc});
      else dot(c,vc?{t,cls:'pass'+ghost+vc}:null);
      continue;
    }
    if(st.mode==='explore'||picking()){
      c.classList.toggle('out',!cur.whole&&!inWin(f)&&!picking());
      if(FC){ // the notes you hold stand out, in the chord's colors; the rest of the scale fades behind them
        const n=pc(s,f), kiv=(n-cur.key+12)%12, ok=F.fam!=='chrom'&&!cur.set.has(kiv)?' outk':'';
        if(FC.fr[s]===f){
          if(!FC.ch){dot(c,{t:cbSp(n),cls:'fcq'+ok}); continue;} // not a chord: plain dots with their note names
          const civ=(n-FC.ch.root+12)%12, FL=saved.lkFing&&saved.lkFlab, t=saved.labels==='notes'?fcNote(FC.ch,n):chordIv(FC.ch,civ)[0];
          dot(c,f===0?{t:FL?'':t,c:COL[civ],cls:'openv'+ok}:{t:FL?(FCF?FCF.fing[s]:''):t,c:COL[civ],cls:'fing'+(civ===0?' root':'')+ok}); continue;}
        if(f===0&&FC.fr[s]==null){dot(c,{t:'×',cls:'mute'}); continue;}
        dot(c,(cur.whole||inWin(f))&&cur.set.has(kiv)?{t:'',c:COL[kiv],cls:'under'}:null); continue;
      }
      if(!st.lkHov&&cbXRing(s,f)){const x=st.cbx.b, on=x.spot&&x.spot.s===s&&x.spot.f===f; dot(c,{t:saved.labels==='notes'?noteName(pc(s,f)):cbSp(x.root),cls:'rpick'+(on?' root':'')}); continue;} // step 1 of the chord builder: the root's spots on the 6th, 5th and 4th strings
      if(BS&&inWin(f)){const iv=ivOf({s,f},cur.key); if(!cur.set.has(iv)){dot(c,null);continue;}
        const t=saved.labels==='notes'?noteName(pc(s,f)):lab(iv)[0];
        const mc=modeColor(), m=mc&&mc.iv===iv?' mcol':''; dot(c,BS.frets[s]===f?{t,c:COL[iv],cls:(iv===0?'root ':'')+'bshape'+m}:{t,cls:'pass'+m}); continue;}
      dot(c,LK?lkDot(s,f,LK):exploreDot(s,f));
    }else if(st.mode==='drill'){
      const out=!inWin(f); c.classList.toggle('out',out);
      const inV=cur.voicing&&cur.voicing.frets[s]===f;
      if(PV&&PV.voicing.frets[s]===f){ // the next chord's preview sits on top
        dot(c,f>0?{t:fingLab()?(PF?PF.fing[s]:''):chordLab(PV.ch,s,f),c:COL[(pc(s,f)-(D.ref==='chord'?PV.ch.root:cur.key)+12)%12],cls:'nextv'}:inV&&FA?{t:'',c:COL[drillLabel({s,f}).ref],cls:'openv nexto'}:{t:'',cls:'blank nexto'});
        continue;}
      const put=(c,d)=>dot(c,d&&PV?{...d,cls:(d.cls||'')+' fadeprev'}:d);
      const isNow=same(nowN,s,f)||(nowN&&nowN.chord&&inV), isNext=same(nextN,s,f)||(nextN&&nextN.chord&&inV);
      const ivK=ivOf({s,f},cur.key), isC=cur.chordPcs.has(pc(s,f)), inS=dset().has(ivK)||(D.line==='prog'&&isC);
      if(FA){
        if(hideAll){dot(c,null);continue;}
        const {ref,t}=drillLabel({s,f}), ok=F.fam!=='chrom'&&!cur.set.has(ivK)?' outk':'';
        if(inV){ // the chord you hold stands out; Labels only changes what its dots say
          const more=(isNow?' now':'')+(st.flashUntil>Date.now()?' vc':'')+ok, FL=fingLab();
          put(c,f===0?{t:FL?'':t,c:COL[ref],cls:'openv'+more}:{t:FL?FA.fing[s]:t,c:COL[ref],cls:'fing'+(ref===0?' root':'')+more});
          continue;
        }
        if(f===zoom[0]&&cur.voicing.frets[s]===null){put(c,{t:'×',cls:'mute'}); continue;}
        put(c,!out&&inS?{t:'',c:COL[ref],cls:'under'+ok}:null); // the rest of the scale, faded and unlabeled behind the chord
        continue;
      }
      if(!isNow&&!isNext&&(out||!inS||(played&&!(inV&&D.pad)&&!played.has(s+':'+f)))){dot(c,null);continue;}
      const {t,c:col,cls:look}=lineDot(s,f);
      let show=true;
      if(st.playing&&st.idx>=0){
        if(D.guide==='next') show=isNow||isNext;
        if(D.guide==='blind') show=false;
      }
      if(!show){dot(c,null);continue;}
      let cls=look;
      if(isNow) cls+=' now'; else if(isNext&&D.guide!=='full') cls+=' nextup';
      if(st.flashUntil>Date.now()&&cur.voicing&&cur.voicing.frets[s]===f) cls+=' vc';
      put(c,{t,c:col,cls});
    }else{ // the quiz: shade the frets outside the position, as Explore and Drill do
      c.classList.toggle('out',!cur.whole&&!inWin(f));
      dot(c,quizDot(s,f));
    }
  }
  lkLines();
}
function ctx(key){return F.fam==='chrom'?'':` in ${keyName(key)} ${modeName()}`;}
function renderPrompt(){
  const q=st.q;
  promptEl.hidden=false;
  if(st.mode==='drill'&&gpView()){promptEl.hidden=true; return;}
  if(st.mode==='practice'){promptEl.hidden=true; return;}
  if(st.mode==='songs'){promptEl.hidden=true; return;}
  if(st.mode==='drill'){
    if(picking()){promptEl.innerHTML=`<span class="big">☝</span><span>${tapWord()} where your index finger sits. The drill uses the 5 frets from there.</span>`;return;}
    promptEl.hidden=true; updateLive(); return; // the song sheet and the practice bar say what's playing
  }
  const E=exSong();
  if(E&&E.c&&wide){promptEl.hidden=true; return;} // the card beside the neck explains the chord and the note you clicked
  if(E&&E.c){
    const t=st.exTap;
    promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${esc(E.sel)}</span><span>`+(t!=null
      ?`<b>${exNote(E,t)}</b> is the ${exDeg(E,t)[1]} of ${esc(E.sel)}${E.c.rel.includes((t-E.c.root+12)%12)?', one of its notes':''}, and ${E.scale.includes((t-E.key+12)%12)?`the ${labIn((t-E.key+12)%12,new Set(E.scale))[1]} of ${E.kname}`:`outside ${E.kname}`}.`
      :`${esc(E.c.roman)} in ${E.kname}. ${tapWord()} a note to see what it is here.`)+`</span>`;
  }else if(E){
    promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${E.sp(E.key)}</span><span>${esc(E.sk.name)} has no chords yet, so this shows the ${songKey(E.sk)} scale.</span>`;
  }else if(st.mode==='explore'){
    if(wide) promptEl.hidden=true; // the card beside the neck says it
    else if(fcOn()){const X=fcNow(); promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${X.ch?esc(X.ch.name):'?'}</span><span>Tap a fret to change that string’s note.</span>`;}
    else if(lkSel()!==null){const p=lkSel(), iv=(p-cur.key+12)%12, L=lab(iv);
      promptEl.innerHTML=`<span class="big" style="color:${COL[iv]}">${noteName(p)}</span><span>${iv?`The ${L[0]} of ${lkScale()}: a ${L[1]}, ${iv} half step${iv>1?'s':''} above ${keyName()}.`:`The root of ${lkScale()}.`} Tap it again to clear.</span>`;}
    else promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${keyName()}</span><span>${lkLocked()?'Tap any note to see how it fits the key.':'Tap any note to make it the key.'}${cur.whole?'':' Faded notes sit outside the position.'}</span>`;
  }else if(wide){
    promptEl.hidden=true; // the card beside the neck asks the question
  }else if(st.mode==='name'){
    const rn=keyName(q.key), L=lab(q.iv);
    promptEl.innerHTML=q.answered
      ?`<span class="big" style="color:${COL[q.iv]}">${L[0]}</span><span>${q.picked===q.iv?'Right.':'Not quite.'} It's the ${term(IVKEY[q.iv],L[1])}${ctx(q.key)}, ${q.iv} half step${q.iv===1?'':'s'} above the root: ${noteName((q.key+q.iv)%12,q.key)}.</span>`
      :`<span class="big">?</span><span>Which degree is the ?${ctx(q.key)}?<br><span class="sub">Counted up from ${rn}, in any octave.</span></span>`;
  }else{
    const L=lab(q.iv);
    const res=q.answered?(q.picked&&ivOf(q.picked,q.key)===q.iv?'Right. ':'Faded dots show where it was. '):'';
    promptEl.innerHTML=`<span class="big" style="color:${COL[q.iv]}">${L[0]}</span><span>${res}Find the ${term(IVKEY[q.iv],L[1])}${ctx(q.key)}${cur.whole?' anywhere':' in the lit frets'}.</span>`;
  }
}
// How to find it: the shapes that put each degree a few frets from the root, read off standard tuning, where
// neighbouring strings are a 4th apart (5 half steps) except G to B, a major 3rd (4)
function shapeText(k,d){
  const fr=d===0?'same fret':`${Math.abs(d)} fret${Math.abs(d)===1?'':'s'} ${d>0?'up':'down'}`;
  if(!k) return `Same string, ${d<0?`${Math.abs(d)} fret${d===-1?'':'s'} below R`:fr}`;
  return `${Math.abs(k)} string${Math.abs(k)===1?'':'s'} ${k>0?'higher':'lower'}, ${fr}`;
}
function ivShapeList(n){ // the shapes How to find it lists for an interval: [strings higher, frets up], counting every string pair as a 4th
  const out=[], same=n%12; // same string: up to 5 frets above R, or a 7th just below it
  if(same>=1&&same<=5) out.push([0,same]); else if(same>=10) out.push([0,same-12]);
  const more=[];
  for(const k of [1,-1,2,-2]){let d=((n-5*k)%12+12)%12; if(d>5) d-=12; if(Math.abs(d)<=3) more.push([k,d]);}
  more.sort((a,b)=>Math.abs(a[1])-Math.abs(b[1]));
  return [...out,...more].slice(0,3);
}
function ivShapes(n){return ivShapeList(n).map(([k,d])=>shapeText(k,d));}
function shapeFits(n,r,t){ // a listed shape takes you from R to this note, with the G–B shift the guide describes
  return ivShapeList(n).some(([k,d])=>{const gb=k>0&&r.s<=3&&r.s+k>=4?1:k<0&&r.s>=4&&r.s+k<=3?-1:0; return t.s-r.s===k&&t.f===r.f+d+gb;});
}
function howtoHTML(){
  const find=st.mode==='find';
  const rows=[...cur.allowed,12].map(i=>{const L=i===12?['8','Octave']:lab(i), c=COL[i%12];
    return `<div class="hrow"><span class="hdeg" style="--c:${c}">${L[0]}</span><div><b>${L[1][0].toUpperCase()+L[1].slice(1)}</b>${ivShapes(i).map(t=>`<small>${t}</small>`).join('')}</div></div>`;}).join('');
  return fold('howto','How to find it',`<p class="hint">Find R first, then ${find?'pick the shape for the degree you\u2019re asked for':'match the ? to a shape'}. Higher means the next thinner string.</p>${rows}
    <p class="hgb"><b>G and B strings:</b> any shape that crosses between them moves one fret. Going up to the B string, add a fret (1 string higher, 1 fret down becomes the same fret). Coming down from B to G, take one away.</p>`);
}
function quizCardHTML(){
  // Quiz's card beside the neck, in the same shape as Explore's note card: the question, then once it's answered (or, in
  // Find it, as soon as the degree is known) what the degree is and how to find it from R; the shapes for every degree fold away
  const q=st.q, L=lab(q.iv), r=keyName(q.key), n=noteName((q.key+q.iv)%12,q.key), Lc=L[1][0].toUpperCase()+L[1].slice(1);
  const hs=`${q.iv} half step${q.iv===1?'':'s'} above ${r}`, what=lkWhat(q.iv,n,r,q.key);
  const all=fold('qall','All the shapes',`<p class="hint">Find R first, then ${st.mode==='find'?'pick the shape for the degree you\u2019re asked for':'match the ? to a shape'}. Higher means the next thinner string.</p>${[...cur.allowed,12].map(i=>{const M=i===12?['8','Octave']:lab(i);
    return `<div class="hrow"><span class="hdeg" style="--c:${COL[i%12]}">${M[0]}</span><div><b>${M[1][0].toUpperCase()+M[1].slice(1)}</b>${ivShapes(i).map(t=>`<small>${t}</small>`).join('')}</div></div>`;}).join('')}`);
  const tail=`${quizKey()}${all}`;
  if(st.mode==='name'){
    if(!q.answered) return `<div class="xnote"><div class="vc-head"><b>?</b><span class="qh">Which degree is the ?${ctx(q.key)}?</span></div>
      <p class="hint">Counted up from ${r}, in any octave. Find R first, then match the ? to a shape. Higher means the next thinner string.</p>${tail}</div>`;
    const ok=q.picked===q.iv;
    return `<div class="xnote"><div class="vc-head"><b>${n}</b><span class="hdeg" style="--c:${COL[q.iv]}">${L[0]}</span><span class="qh">${ok?'Right':'Not quite'}: it’s the ${term(IVKEY[q.iv],L[1])}</span></div>
      <p>${Lc}: ${hs}${ok?'':`. You picked ${lab(q.picked)[0]}`}.</p>${what?`<p>${what}</p>`:''}${findFromR(q.iv)}${tail}</div>`;
  }
  const res=q.answered?(q.picked&&ivOf(q.picked,q.key)===q.iv?'<p><b>Right.</b></p>':'<p><b>Not quite.</b> Faded dots show where it was.</p>'):'';
  return `<div class="xnote"><div class="vc-head"><b style="color:${COL[q.iv]}">${L[0]}</b><span class="qh">Find the ${term(IVKEY[q.iv],L[1])}${ctx(q.key)}${cur.whole?' anywhere':' in the lit frets'}.</span></div>
    ${res}<p>${Lc}: ${hs}.</p>${what?`<p>${what}</p>`:''}${findFromR(q.iv)}${tail}</div>`;
}
function renderHowto(){
  const el=document.getElementById('howto'), show=wide&&(st.mode==='name'||st.mode==='find')&&!!st.q;
  el.hidden=!show; el.innerHTML=show?quizCardHTML():'';
}
function finger(n){
  // a note of the chord shape you're holding takes that shape's finger, as the Fingers labels on the neck show it
  const v=chordPlay()&&!n.run&&(n.v||cur.voicing);
  if(v&&v.frets[n.s]===n.f){const F=fingering(v.frets); if(F) return n.f===0?'o':String(F.fing[n.s]);}
  const lo=n.lo??cur.lo; // a whole-neck run fingers each note in its own box
  if(lo===0) return n.f===0?'o':String(Math.min(4,n.f));
  const o=n.f-lo; return o<0?'1':o>=4?'4+':String(o+1);
}
function chordTones(){ // the chord on the key, as Drill builds its I chord: stacked scale degrees, or the fullest chord a smaller scale holds
  const A=[...cur.set].sort((a,b)=>a-b);
  if(A.length===7) return [A[2],A[4],A[6]];
  if(F.fam!=='chrom'&&cur.chords&&cur.chords.length){const I=cur.chords[0], up=cur.chords.filter(c=>I.rel.every(x=>c.rel.includes(x))); return up.reduce((a,b)=>b.rel.length>a.rel.length?b:a).rel.slice(1);}
  const pick=o=>o.find(x=>cur.set.has(x));
  return [pick([4,3]),pick([7,6,8]),pick([10,11,9])].filter(x=>x!==undefined);
}
// which finger frets each note of a voicing (1 index to 4 pinky): 1 takes the lowest fret and lies flat as a barre when it
// must hold several strings there; the others follow fret by fret, skipping a finger over a two-fret stretch when one is spare
function fingering(frets){
  const key=frets.map(f=>f===null?'x':f).join('');
  if(FTAB[key]) return {fing:FTAB[key].slice(),barre:null};
  const fing=frets.map(f=>f===null?null:f===0?0:undefined);
  const fr=frets.map((f,s)=>({s,f})).filter(n=>n.f!==null&&n.f>0);
  if(!fr.length) return {fing,barre:null};
  const mn=Math.min(...fr.map(n=>n.f)), atMin=fr.filter(n=>n.f===mn), top=Math.max(...fr.map(n=>n.s));
  let barre=null, rest=fr, next=1;
  if(atMin.length>=2){
    const a=atMin[0].s, b=atMin[atMin.length-1].s;
    const flat=frets.slice(a,b+1).every(f=>f!==null&&f>=mn); // nothing open or muted under the barre
    if(flat&&(fr.length>4||(fr.length===4&&b===top))){barre={f:mn,a,b}; rest=fr.filter(n=>n.f!==mn); atMin.forEach(n=>fing[n.s]=1); next=2;}
  }
  rest=rest.slice().sort((x,y)=>x.f-y.f||x.s-y.s);
  if(rest.length>5-next) return null; // more than four fingers: no fingering to show
  let spare=5-next-rest.length;
  rest.forEach((n,i)=>{
    if(i||barre){const df=n.f-(i?rest[i-1].f:mn); if(df>=2&&spare>0){next++; spare--;}}
    fing[n.s]=next++;
  });
  if(!barre&&atMin.length===2&&fr.length===4&&atMin[1].s===top&&fr.every(n=>n.f===mn||n.s>atMin[0].s&&n.s<atMin[1].s)){
    const a=atMin[0].s, b=atMin[1].s; [fing[a],fing[b]]=[fing[b],fing[a]]; // a drop-3 shape such as 3x443x: the index takes the higher string (2x341x)
  }
  return {fing,barre};
}
// what each finger does going from one voicing to the next
function fingerMoves(v1,v2){
  const A=fingering(v1.frets),B=fingering(v2.frets); if(!A||!B) return null;
  const at=(F,v,k)=>F.fing.map((x,s)=>x===k?{s,f:v.frets[s]}:null).filter(Boolean);
  const keep=[],move=[],lift=[],put=[];
  for(let k=1;k<=4;k++){
    const p=at(A,v1,k), q=at(B,v2,k);
    if(!p.length&&!q.length) continue;
    if(!q.length){lift.push(k);continue;}
    if(!p.length){put.push([k,q]);continue;}
    if(p.length===q.length&&p.every((x,i)=>x.s===q[i].s&&x.f===q[i].f)) keep.push(k); else move.push([k,p,q]);
  }
  return {keep,move,lift,put,A,B};
}
const chordPlay=()=>st.mode==='drill'&&D.line==='prog'&&!!cur.prog&&['strum','arp','both','mix','triads'].includes(D.plan);
const fingOn=()=>chordPlay()&&!!cur.voicing&&!picking(); // a held chord: its shape stands out on the neck, the scale faded behind it, whatever the labels say
const fingLab=()=>fingOn()&&saved.fing!==false; // Labels: Fingers puts finger numbers on the shape's dots
function chordLab(ch,s,f){ // a dot's label for a chord that isn't the one held (the next chord's preview), as the Labels choice reads it
  const p=pc(s,f); if(saved.labels==='notes') return noteName(p);
  if(D.ref==='chord'){const iv=(p-ch.root+12)%12; return chordIv(ch,iv)[0];} return lab((p-cur.key+12)%12)[0];
}
const progSame=(a,b)=>!!a&&!!b&&a.ch.name===b.ch.name&&(a.voicing?a.voicing.frets.join():'')===(b.voicing?b.voicing.frets.join():''); // the same chord in the same shape
const nextProg=()=>{ // the next chord that differs from the one you hold (another bar of the same chord is no change)
  if(!cur.prog||cur.prog.length<2) return null;
  for(let i=1;i<cur.prog.length;i++){const p=cur.prog[(cur.pci+i)%cur.prog.length]; if(!progSame(p,cur.prog[cur.pci])) return p;}
  return null;
};
// the next chord previews on the neck in the last beat before a change (stopped, the Next button holds it): it shows as
// dark dots with its fingers and dark rings on its open strings, while the chord you hold fades back
function previewNow(){
  const nx=nextProg(); if(!nx||!nx.voicing||!fingOn()) return false;
  if(!(st.playing||st.paused)||st.idx<0) return !!st.showNext;
  const n=st.seq[st.idx]; if(!n) return false;
  const k0=st.seq.findIndex(x=>x.bar===n.bar), len=st.seq.filter(x=>x.bar===n.bar).length;
  const after=st.seq.find((x,i)=>i>st.idx&&x.bar!==n.bar)||st.seq[0];
  if(after&&progSame(cur.prog[after.ci],cur.prog[n.ci])) return false; // another bar of this chord comes first
  return st.idx-k0>=len-Math.max(1,Math.round(len/4));
}
function updNextTag(on){
  const nx=st.mode==='drill'&&fingOn()&&D.guide!=='blind'?nextProg():null, stopped=!(st.playing||st.paused)||st.idx<0;
  const show=!!(nx&&nx.voicing)&&(stopped||on);
  nextTagEl.hidden=!show; if(!show) return;
  nextTagEl.textContent=on?`Next: ${nx.ch.name}`:`Show next: ${nx.ch.name}`; nextTagEl.setAttribute('aria-pressed',String(!!on));
  nextTagEl.dataset.tip=on?`<b>${esc(nx.ch.name)}</b> comes next: dark dots show its fingers, dark rings its open strings.${stopped?' Click to hide it.':''}`:`Show where your fingers go for <b>${esc(nx.ch.name)}</b>, the next chord. While you play it shows in the last beat before the change.`;
}
function voiceSVG(v,root=cur.chord.root,ch=cur.chord,lab=null,ring=null,from=null){ // ring: a pitch class to circle, as Explore circles the note you clicked; from: the first fret to draw, so shapes in one position line up // lab(s,f) gives {ref,t} for the degree under each string
  const degs=v.frets.map((f,s)=>{if(f===null) return '×'; if(lab) return lab(s,f).t; const iv=(pc(s,f)-root+12)%12; return ch&&ch.root===root?chordIv(ch,iv)[0]:IV[iv][0];});
  return uprightSVG(v.frets,degs,{ring:ring===null?null:v.frets.map((f,s)=>f!==null&&pc(s,f)===ring),from});
}
// the standard upright chord diagram, as in a chord book: low E on the left, the nut (or the first fret's number) on top,
// fingers 1 to 4 on the dots with the barre as one bar, × and open rings above, and each string's degree below
function uprightSVG(fr,degs,o={}){
  const X=[24,48,72,96,120,144], top=34, FH=28, more=o.more||[], fz=fr.filter(f=>f!==null&&f>0).concat(more.map(m=>m.f).filter(f=>f>0)), mx=fz.length?Math.max(...fz):0, mn=fz.length?Math.min(...fz):1;
  const base=mx<=4?1:mn, rows=Math.max(4,mx-base+1), H=top+rows*FH+30;
  const FG=fingering(fr), B=FG&&FG.barre, y=f=>top+(f-base+0.5)*FH;
  let g=`<svg class="updiag" viewBox="0 0 206 ${H}" role="img" aria-label="Chord diagram, ${esc(fretText(fr))}${base>1?', from fret '+base:''}">`;
  g+=`<rect x="${X[0]}" y="${base===1?top-4:top-1}" width="${X[5]-X[0]}" height="${base===1?6:2}" style="fill:var(--ink)"/>`;
  for(let k=1;k<=rows;k++) g+=`<line x1="${X[0]}" x2="${X[5]}" y1="${top+k*FH}" y2="${top+k*FH}" style="stroke:var(--muted)" opacity=".7"/>`;
  X.forEach(x=>g+=`<line x1="${x}" x2="${x}" y1="${top}" y2="${top+rows*FH}" style="stroke:var(--muted)" opacity=".7"/>`);
  if(base>1) g+=`<text x="${X[5]+16}" y="${top+FH/2+5}" font-size="13" style="fill:var(--muted)">${base}fr</text>`;
  const rg=o.ring||[];
  fr.forEach((f,s)=>{const x=X[s];
    if(f===null){g+=`<text x="${x}" y="${top-12}" font-size="14" text-anchor="middle" style="fill:var(--ink)">×</text>`; return;}
    if(f===0){g+=`<circle cx="${x}" cy="${top-16}" r="6" fill="none" style="stroke:var(${rg[s]?'--gold':'--ink'})" stroke-width="${rg[s]?2.6:1.6}"/>`; return;}
    if(rg[s]) g+=`<circle cx="${x}" cy="${y(f)}" r="14" fill="none" style="stroke:var(--gold)" stroke-width="2.6"/>`;
    if(B&&f===B.f&&s>=B.a&&s<=B.b) return;
    const n=FG?FG.fing[s]:'';
    g+=`<circle cx="${x}" cy="${y(f)}" r="10" style="fill:var(--ink)"/><text x="${x}" y="${y(f)+4.5}" font-size="12" font-weight="700" text-anchor="middle" style="fill:var(--surface)">${n||''}</text>`;
  });
  if(B) g+=`<rect x="${X[B.a]-10}" y="${y(B.f)-10}" width="${X[B.b]-X[B.a]+20}" height="20" rx="10" style="fill:var(--ink)"/><text x="${X[B.a]}" y="${y(B.f)+4.5}" font-size="12" font-weight="700" text-anchor="middle" style="fill:var(--surface)">1</text>`;
  for(const m of more) g+=m.f===0?`<circle cx="${X[m.i]}" cy="${top-16}" r="6" fill="none" style="stroke:var(--ink)" stroke-width="1.6"/>`:`<circle cx="${X[m.i]}" cy="${y(m.f)}" r="10" style="fill:var(--ink)"/>`; // a second note on the string: a dot of its own (its finger is the hand's to pick)
  degs.forEach((d,s)=>g+=`<text x="${X[s]}" y="${H-10}" font-size="12" text-anchor="middle" style="fill:var(--muted)">${esc(String(d))}</text>`);
  return g+'</svg>';
}
function ctileHTML(c,name,frets,roman=c.roman,extra=''){ // a chord tile, the same in Songs, Drill and Explore: diagram, name and numeral, shape
  return `${frets?voiceSVG({frets},c.root,c):'<span class="xnone">No shape</span>'}<span class="ct-h"><b>${esc(name)}${roman?`<span class="rn">${roman}</span>`:''}</b>${frets?`<code>${fretText(frets)}</code>`:''}</span>${extra}`;
}
function chordFormula(v){
  const rel=cur.chord.rel, sym=r=>chordIv(cur.chord,r)[0];
  const played=v?new Set(v.frets.map((f,s)=>f===null?null:(pc(s,f)-cur.chord.root+12)%12)):null;
  const chips=rel.map(r=>{const off=played&&!played.has(r);
    return `<span class="fchip${off?' off':''}" style="--c:${COL[r]}" data-tip="<b>${sym(r)}</b>: ${r?chordIv(cur.chord,r)[1]+', '+(/9$/.test(sym(r))?r+12:r)+' half step'+(r===1?'':'s')+' above the root':'the root'}${off?'. This voicing leaves it out.':''}">${sym(r)}</span>`;}).join('');
  const STEP={1:'m2',2:'M2',3:'m3',4:'M3',5:'P4',6:'TT',7:'P5'};
  const ladder=rel.map((r,i)=>{
    const deg=`<span class="st-deg" style="color:${COL[r]}">${sym(r)}</span>`;
    if(!i) return deg;
    const d=r-rel[i-1], k=STEP[d];
    return `<span class="st-step">${k?term(k,k):d}<small>+${d}</small></span>${deg}`;
  }).join('');
  const omitted=played?rel.filter(r=>!played.has(r)).map(sym):[];
  return `<div class="vc-formula"><p class="st-lab">${term('formula','Formula')} <span>(${term(qualityTerm(cur.chord),GLOSS[qualityTerm(cur.chord)].t)})</span></p><div>${chips}</div>
    <p class="st-lab">${term('stack')}, counted in ${term('half','half steps')}</p><div class="stack">${ladder}</div>
    ${omitted.length?`<p>This ${term('voicing')} leaves out the ${omitted.join(', ')}.</p>`:''}</div>`;
}
function renderVoice(){
  const el=document.getElementById('voiceCard');
  if(st.mode==='drill'&&gpView()){el.hidden=true; el.innerHTML=''; return;} // a file's notes have no chord card
  if(wide&&exSong()&&exSong().c){el.hidden=false; el.innerHTML=exCard(exSong(),true); return;}
  if(wide&&st.mode==='explore'&&!exSong()){ // Explore's card: the key and how to read the neck
    if(fcOn()){el.hidden=false; el.innerHTML=fcCardHTML(); return;}
    const PX=lkSel()===null&&st.lkPin&&lkPinned();
    if(PX){el.hidden=false; el.innerHTML=`${lkChordCardHTML(PX)}${exploreKey()}<div class="kc-under">${keyCardHTML(true)}</div>`; return;}
    el.hidden=false; el.innerHTML=lkSel()!==null?lkNoteHTML(lkSel()):`${keyCardHTML()}${exploreKey()}<p class="hint vc-tap">${lkLocked()?'Click any note to see how it fits the key and the chords that use it.':'Click any note to make it the key.'}</p>`; return;}
  const show=wide&&st.mode==='drill'&&!picking()&&D.line!=='prog';
  el.hidden=!show; if(!show) return;
  const v=cur.voicing;
  const ctxt=`${F.fam==='chrom'?'':' in '+keyName()+' '+modeName()}`;
  const head=`<div class="vc-head"><b>${cur.chord.name}</b><b class="rn term" data-term="roman" tabindex="0">${cur.chord.roman}</b><span>${ctxt.trim()}</span></div>`;
  const built=`How ${cur.chord.name} is built`;
  if(!v){el.innerHTML=`${head}${dotsFold()}${fold('vbuilt',built,chordFormula(null))}<p>No playable voicing with the root in the bass fits ${cur.whole?'anywhere on the neck':`frets ${cur.lo}–${cur.hi}. Try the next position`}.</p>`;return;}
  const tabTxt=v.frets.some(f=>f!==null&&f>9)?v.frets.map(f=>f===null?'x':f).join(' '):v.frets.map(f=>f===null?'x':f).join('');
  el.innerHTML=`${head}${dotsFold()}${fold('vbuilt',built,`<p class="vc-shape">${v.own?esc(v.name):`${v.name.startsWith('Drop')?term('drop3',v.name):v.name.startsWith('Found')?v.name:term('shape',v.name)}, frets ${vFrets(v)}`}</p>
    ${chordFormula(v)}`)}
    <button class="vc-diag" aria-label="Play ${cur.chord.name} and show it on the neck">${voiceSVG(v,undefined,undefined,(s,f)=>drillLabel({s,f}))}</button>
    <p><code>${tabTxt}</code><br>${tapWord()} the diagram to hear it and see it on the neck.</p>`;
}
document.getElementById('voiceCard').addEventListener('click',e=>{
  if(e.target.closest('[data-act]')){onClick(e); return;}
  const rb=e.target.closest('[data-rn]');
  if(rb){D.chord=+rb.dataset.rn; refresh(); save(); regen(); return;}
  const ed=e.target.closest('[data-cpedit]');
  if(ed){cpOpen('drill',+ed.dataset.cpedit); return;}
  const pb=e.target.closest('[data-pci]');
  if(pb){showProgChord(+pb.dataset.pci); return;}
  if(!e.target.closest('.vc-diag')) return;
  ensureAC(); strum(ac.currentTime+0.02,0.2);
  st.flashUntil=Date.now()+1600; renderBoard(); setTimeout(renderBoard,1650);
});
function showProgChord(i){
  // outside play, look at (and hear) any chord of the progression
  if(st.playing||!cur.prog[i]) return;
  setProgChord(i); st.paused=false; st.idx=-1; render();
  if(cur.voicing){try{ensureAC(); strum(ac.currentTime+0.02,0.2);}catch(err){}}
}
function progTab(el){
  const keep=cur.pci, P=curPat();
  el.innerHTML='<div class="tabin">'+st.seq.map((n,j)=>{
    const cls=j===0?'':(n.k===0?' bar':(n.k%(n.n/4)===0?' beat':''));
    setProgChord(n.ci);
    if(n.chord){
      const L=countLabels(n.n), arrow=n.strum==='m'?'×':(n.down??n.k%2===0)?'↓':'↑', ghost=n.strum==='.';
      let rows=''; for(let s=5;s>=0;s--){const f=(n.v||cur.voicing).frets[s]; rows+=`<span class="ln">${n.v?(f!==null?'<b>'+f+'</b>':''):!n.head?'':f!==null?'<b>'+f+'</b>':'<b class="mx">x</b>'}</span>`;}
      return `<div class="tcol strumcol${n.head?' chordcol':''}${ghost?' ghost':''}${n.strum==='>'?' acc':''}${cls}" data-j="${j}">${rows}<span class="dg">${arrow}</span><span class="fg">${n.head?cur.chord.roman:L[n.k]}</span></div>`;
    }
    if(n.rest) return `<div class="tcol${cls}" data-j="${j}">${'<span class="ln"></span>'.repeat(6)}<span class="dg">·</span><span class="fg"></span></div>`;
    const {ref,t}=drillLabel(n);
    let rows=''; for(let s=5;s>=0;s--) rows+=`<span class="ln">${s===n.s?`<b>${n.sl?`<i class="sl">${n.sl}</i>`:''}${n.f}</b>`:''}</span>`;
    const head=n.head&&!(j>0&&st.seq[j-1].ci===n.ci&&st.seq[j-1].chord); // name the chord when no strum bar just did
    return `<div class="tcol${head?' chordcol':''}${cls}" data-j="${j}">${rows}<span class="dg" style="color:${COL[ref]}">${t}</span><span class="fg">${head?cur.chord.roman:n.pk||finger(n)}</span></div>`;
  }).join('')+'</div>';
  setProgChord(keep);
}
function renderTab(){
  const el=document.getElementById('tab'); if(!el) return;
  if(D.line==='prog'){ if(cur.prog) progTab(el); else el.innerHTML=''; drawLoop(); updateTab(); lsTabMarksD(); return; }
  const sub=D.sub;
  el.innerHTML='<div class="tabin">'+st.seq.map((n,j)=>{
    const cls=j===0?'':(j%(sub*4)===0?' bar':(j%sub===0?' beat':''));
    if(n.rest) return `<div class="tcol${cls}" data-j="${j}">${'<span class="ln"></span>'.repeat(6)}<span class="dg" style="color:var(--muted)">·</span><span class="fg"></span></div>`;
    if(n.chord){
      let rows=''; for(let s=5;s>=0;s--){const f=cur.voicing.frets[s]; rows+=`<span class="ln">${f===null?'<b class="mx">x</b>':'<b>'+f+'</b>'}</span>`;}
      return `<div class="tcol chordcol${cls}" data-j="${j}">${rows}<span class="dg" style="color:var(--gold)">${cur.chord.roman}</span><span class="fg">strum</span></div>`;
    }
    const {ref,t}=drillLabel(n);
    let rows=''; for(let s=5;s>=0;s--) rows+=`<span class="ln">${s===n.s?`<b>${n.sl?`<i class="sl">${n.sl}</i>`:''}${n.f}</b>`:''}</span>`;
    return `<div class="tcol${cls}" data-j="${j}">${rows}<span class="dg" style="color:${cur.chordPcs.has(pc(n.s,n.f))?COL[ref]:'var(--muted)'}">${t}</span><span class="fg">${n.pk||''}${finger(n)}</span></div>`;
  }).join('')+'</div>';
  drawLoop(); updateTab(); lsTabMarksD();
}
function updateTab(){
  const el=document.getElementById('tab'); if(!el) return;
  el.querySelectorAll('.tcol.now').forEach(c=>c.classList.remove('now'));
  if((!st.playing&&!st.paused)||st.idx<0){ if(!st.lpDrag) el.scrollLeft=loopOn()?Math.max(0,loopX(st.loop.a)-40):0; return;}
  if(st.lpDrag) return;
  const c=el.querySelector(`[data-j="${st.idx}"]`);
  if(c&&st.lpDrag){c.classList.add('now'); return;} // while an edge is dragged, the tab stays where you hold it
  // follow along: when the note now nears an edge, slide so it sits a third of the way in, with what's next in view
  if(c&&!st.lpDrag){c.classList.add('now'); const R=el.getBoundingClientRect(), r=c.getBoundingClientRect();
    if(r.left<R.left+8||r.right>R.left+R.width*.8){const x=Math.max(0,el.scrollLeft+r.left-R.left-R.width/3); try{el.scrollTo({left:x,behavior:'smooth'});}catch(e){el.scrollLeft=x;}}}
}
// Quiz's toolbar: Name it or Find it on the left, the score and Reset on the right
const quizBar=()=>`<div class="toolbar"><div class="tl">${seg('Quiz','quiz',[['name','Name it'],['find','Find it']],st.mode)}</div>
  <div class="tr"><span class="qscore" id="qscore">${saved.total?`<b>${saved.hits}/${saved.total}</b> right · streak <b>${saved.streak}</b>`:'No answers yet'}</span><button class="chip" data-act="reset">Reset</button></div></div>`;
const quizNext=()=>`<button class="btn qnext${st.q&&st.q.answered?' primary':' quiet'}" data-act="next">${st.q&&st.q.answered?'Next':'Skip'}</button>`;
const tapWord=(cap=true)=>wide?(cap?'Click':'click'):(cap?'Tap':'tap'); // desktop hints say click, phone hints say tap
function seg(label,act,list,v){return `<div class="segw" role="group" aria-label="${label}"><span class="seglab">${label}</span><div class="seg">`+list.map(([k,l])=>`<button data-act="${act}" data-v="${k}" aria-pressed="${k===v}">${l}</button>`).join('')+'</div></div>';}
function opts(list,v){return list.map(([k,l])=>`<option value="${k}"${String(k)===String(v)?' selected':''}>${l}</option>`).join('');}
function rgridHTML(P,act='rstep',extra=''){
  const per=P.res/4, L=countLabels(P.res);
  return P.steps.split('').map((c,k)=>{
    const kd=stepKind(c), dn=stepDown(c,k), cls=(k%per===0?' beat onbeat':'')+({'.':' ghost',m:' mute','>':' acc'}[kd]||'')+(kd!=='.'&&dn!==(k%2===0)?' flip':'');
    const dir=`<button class="rdir" data-act="${act==='rstep'?'rdir':'sgdir'}" data-i="${k}"${extra}${kd==='.'?' disabled':''} aria-label="${L[k]}: make it ${dn?'an upstroke':'a downstroke'}">${kd==='.'?'':dn?'↑':'↓'}</button>`;
    return `<div class="rcell${k%per===0?' beat':''}"><button class="rstep${cls}" data-act="${act}" data-i="${k}"${extra} aria-label="${L[k]}, ${dn?'down':'up'}: ${STEP_NAME[kd]}"><b>${kd==='.'?(k%2?'↑':'↓'):stepArrow(c,k)}</b><small>${L[k]}</small></button>${dir}</div>`;
  }).join('');
}
function markProgChord(){
  document.querySelectorAll('[data-pci]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.pci===cur.pci));
  const fk=document.getElementById('fkey'); if(fk) fk.innerHTML=fingOn()?fingKey():'';
  const no=document.getElementById('barNo'); if(no&&cur.prog) no.textContent=`bar ${cur.prog[cur.pci].bar+1} of ${cur.nbars}`;
  if(wide&&songNow()&&document.querySelector('.sc-chart')){const now=cur.prog[cur.pci]; document.querySelectorAll('.sc-bar').forEach((e,b)=>{e.classList.toggle('on',b===now.bar); e.setAttribute('aria-pressed',String(b===now.bar));}); document.querySelectorAll('.sc-s').forEach(e=>e.classList.toggle('now',+e.dataset.i===cur.pci)); const sn=document.querySelector('.sc-now'); if(sn){const nx=nextProg(), card=(lab,p,cls)=>p?`<div class="sc-card${cls}"><small>${lab}</small><b>${esc(p.ch.name)}<i>${esc(p.ch.roman)}</i></b><code>${p.voicing?fretText(p.voicing.frets):'picked'}</code></div>`:''; sn.innerHTML=card('Now',now,' now')+card('Next',nx,'');}}
  {const tn=document.getElementById('triNow'); if(tn) tn.innerHTML=triNowHTML();}
  const strip=document.querySelector('.sh-bars'), b=strip&&strip.querySelector(`[data-pci="${cur.pci}"]`);
  if(wide&&b&&st.playing&&b.scrollIntoView) b.scrollIntoView({block:'nearest'}); // the bar playing stays in view in the column beside the neck
  if(b&&strip.scrollWidth>strip.clientWidth+2) strip.scrollLeft=b.offsetLeft-strip.clientWidth/2+b.offsetWidth/2;
}
function updateRGrid(){
  const g=document.getElementById('rgrid'); if(!g) return;
  g.querySelectorAll('.rstep.now').forEach(e=>e.classList.remove('now'));
  const n=st.playing&&st.idx>=0?st.seq[st.idx]:null;
  if(n&&n.chord&&n.strum!==undefined&&n.live){const e=g.querySelector(`.rstep[data-i="${n.k}"]`); if(e) e.classList.add('now');}
}
function transportHTML(){
  return `<button class="icon" data-act="slower" aria-label="Slower">−</button>
        <button class="bpm" data-act="tap" aria-label="Tap tempo"><span id="bpmVal">${saved.bpm}</span><small>bpm, tap</small></button>
        <button class="icon" data-act="faster" aria-label="Faster">+</button>`;
}
