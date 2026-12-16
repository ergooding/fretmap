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
// ---------- exercises and practice sessions ----------
// Seven exercises, each a family of Drill setups. An exercise's main choices show as chips in Drill's exercise panel,
// so you switch between them without leaving it, and a chip gets a ✓ once a run of it is marked clean at the goal tempo.
// A practice session is a named, ordered list of exercises, each with its own settings, and it remembers where you
// stopped. Sessions live in the practice log, so they sync between devices with it.
// The chords of a scale that has fewer than 7 notes come from the 7-note scale it sits in
// (minor pentatonic and minor blues sit in Aeolian, major pentatonic in Ionian, and so on).
function followKey(){
  const seven=FAMS[F.fam].steps.length===7;
  return {key:cur.key,fam:seven?F.fam:'major',mode:seven?F.mode:(TO_DIATONIC[F.fam]||[0])[F.mode]||0};
}
function progNames(k,prog){const M=mineProg(prog); if(M) return mineBars(M,k.key).map(x=>x.name); return !PROG_FIX[prog]&&cur.pchords?(PROG_BY[prog]||PROG_BY.pop).degs.map(d=>cur.pchords[d].name):progChords(prog,k,D.sev).map(c=>c.name);} // chord names of a progression, as Add 7ths builds them and its numerals read
function setupSkill(s){
  const wh=s.where==='cycle'?'c':s.pos, line=s.line||(isLinePlan(s.plan)&&s.prog==='one'?'scale':'prog');
  return line==='prog'?`prog:${s.key}:${s.fam}:${s.mode}:${wh}:${s.prog==='one'&&+s.chord?'one-'+s.chord:s.prog}:${s.plan}:${isLinePlan(s.plan)?lineId(s):playId(s,s.rpat)}`
    :`box:${s.key}:${s.fam}:${s.mode}:${wh}${TECH[s.tech]?':'+s.tech:TECH[s.pattern]?':'+s.pattern:''}`;
}
function stepState(s){ const id=setupSkill(s); // a song's changes, clean at its goal: any clean run at the goal or faster
  return {best:bestOf(id),done:LOG.sessions.some(x=>x.entries.some(e=>e.skill===id&&e.clean>=s.goal))}; }
function songSteps(){
  return Object.entries(LOG.skills).filter(([id,s])=>s.kind==='song'&&!s.gone).sort((a,b)=>(a[1].added||0)-(b[1].added||0)).map(([id,s])=>({id,s}));
}
function songSetup(s,id){const sp=s.strum, rpat=!sp?'faithful':sp.pat==='custom'&&sp.custom?`custom-${sp.custom.res}-${sp.custom.steps}`:sp.pat; return {strum:sp,key:s.key??0,fam:'major',mode:s.minor?5:0,pos:0,line:'prog',prog:s.chords&&s.chords.length&&id?id:PROG_BY[s.prog]?s.prog:'pop',plan:'both',rpat,sev:false,goal:s.tempo||80,tempo:s.tempo||0};}
function applySetup(s,nav){ // a song's setup: its key, open position, its chords and strum pattern
  F.key=s.key; F.fam=s.fam; F.mode=s.mode; F.pos=s.pos;
  D.line=s.line; D.guide='full'; D.prog=s.prog; D.plan=s.plan;
  if(s.sev!==undefined) D.sev=s.sev;
  refresh(); if(songNow()) syncStrum(true); // a song loads its own strum pattern, as saved with it
  if(!songNow()){R.pat=s.rpat; R.swing=!!(RPAT[s.rpat]&&RPAT[s.rpat].swing);}
  if(s.tempo) saved.bpm=s.tempo; // a song starts at its own tempo
  st.visible=new Set(cur.allowed); fillSelects(); save();
  if(nav!==false) document.querySelector('#modes [data-mode="drill"]').click();
}
// a key to the neck drawn with the neck's own dots: one row per kind of dot
const nkHas=(d,k)=>new RegExp('\\b'+k+'\\b').test(d.cls);
const nkRow=(list,txt)=>list.length?`<div class="nk"><span class="nk-d">${list.map(d=>`<span class="dot ${d.cls}" style="--c:${d.c||'var(--pearl)'}">${d.t}</span>`).join('')}</span><span>${txt}</span></div>`:'';
function dotsFold(){ // the key for a scale line, folded until you open it
  const notes=boxNotes(), per=[0,0,0,0,0,0], seen=new Map(), home=D.resolve==='chord'?cur.chord.root:cur.key;
  notes.forEach(n=>{per[n.s]++; const p=pc(n.s,n.f); if(!seen.has(p)) seen.set(p,{p,...lineDot(n.s,n.f),ord:(p-cur.chord.root+12)%12});});
  const all=[...seen.values()].sort((a,b)=>a.ord-b.ord), has=nkHas, row=nkRow;
  const root=all.filter(d=>has(d,'root')), tones=all.filter(d=>!has(d,'root')&&!has(d,'pass')), pass=all.filter(d=>has(d,'pass'));
  const ring=all.filter(d=>has(d,'home')), out=all.filter(d=>has(d,'outk')), hn=noteName(home);
  const ends=root.some(d=>d.p===home)?`, where each pass starts and ends`:'';
  const scale=F.fam==='chrom'?'the chromatic scale':dset()!==cur.set?'the scale':`${keyName()} ${modeName()}`;
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${row(root,`${noteName(root[0]?root[0].p:home)}, ${D.ref==='chord'?'the root of '+cur.chord.name:'the root of the key'}${ends}.`)}
    ${row(tones,`${root.length?'The other':'The'} ${term('chordtone','chord tones')} of ${cur.chord.name}, each degree in its own color.`)}
    ${row(pass,`${term('passing','Passing tones')}: the rest of ${scale}, in pearl.`)}
    ${row(ring.slice(0,1),`The gold ring marks ${hn}, where each pass starts and ends.`)}
    ${row(out.slice(0,1),`A dashed edge marks a note from outside ${keyName()} ${modeName()}.`)}
    </div><p class="hint">${saved.labels==='notes'?'The dots show note names.':`The labels count from ${D.ref==='chord'?`${rootName(cur.chord)}, the root of ${cur.chord.name}`:`${keyName()}, the key`}.`}${cur.whole?'':` Notes on each string, ${tunLH()}: ${per.join(' ')}.`}${D.pad&&!cur.voicing?' No voicing fits this box, so the chord step is skipped.':''}${wide?'':' Tap the chord in the Over row again to hear it.'}</p>`);
}
function fingKey(){ // the key for a strummed or picked chord with Fingers on, from the dots the neck draws
  const v=cur.voicing, FA=v&&fingering(v.frets); if(!FA) return '';
  const ch=cur.chord, root=[], tones=[], open=[], out=[]; let mute=false;
  v.frets.forEach((f,s)=>{
    if(f===null){mute=true; return;}
    const {ref,t}=drillLabel({s,f}), p=pc(s,f), ok=F.fam!=='chrom'&&!cur.set.has(ivOf({s,f},cur.key))?' outk':'', FL=fingLab();
    const d=f===0?{t:FL?'':t,c:COL[ref],cls:'openv'+ok,p}:{t:FL?FA.fing[s]:t,c:COL[ref],cls:'fing'+(ref===0?' root':'')+ok,p};
    (f===0?open:ref===0?root:tones).push(d); if(ok&&!out.some(x=>x.p===p)) out.push(d);
  });
  const fnum=fingLab()?'The number is the finger that frets it: 1 index, 2 middle, 3 ring, 4 pinky.':'';
  const und=(()=>{for(let s=0;s<6;s++)for(let f=Math.max(1,zoom[0]);f<=zoom[1];f++){if(v.frets[s]===f||!inWin(f)) continue; const iv=ivOf({s,f},cur.key); if(dset().has(iv)){const {ref}=drillLabel({s,f}); return [{t:'',c:COL[ref],cls:'under'}];}} return [];})();
  const first=l=>(l.filter(d=>!/outk/.test(d.cls)).concat(l)).slice(0,1), scale=`${keyName()} ${modeName()}`, B=cur.borrow;
  const rootTxt=D.ref==='chord'?`the root of ${ch.name}`:'the root of the key';
  const nx=nextProg(), nxOn=nx&&nx.voicing&&nx.ch.name!==ch.name&&D.guide!=='blind';
  const nf=nxOn&&fingering(nx.voicing.frets), nfin=nf?nf.fing.find(x=>x>0)||1:1;
  const outNames=[...new Set(out.map(d=>noteName(d.p)))], and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'';
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${nkRow(first(root),`${noteName(root[0]?root[0].p:ch.root)}, ${rootTxt}. ${fnum}`)}
    ${nkRow(first(tones),`The ${root.length?'other ':''}notes of ${ch.name}, each degree in its own color.${root.length?'':' '+fnum}`)}
    ${nkRow(first(open),'An open string: let it ring without fretting it.')}
    ${nkRow(und,`Faded: the rest of ${scale}, behind the chord.`)}
    ${mute?nkRow([{t:'×',cls:'mute'}],'Don’t play this string.'):''}
    ${FA.barre?`<div class="nk"><span class="nk-d"><span class="nk-bar"></span></span><span>A ${term('barre','barre')}: finger 1 lies flat across these strings at fret ${FA.barre.f}.</span></div>`:''}
    ${nkRow(first(out),`A dashed edge marks a note from outside ${scale}: ${and(outNames)}${chordSrc()?`, which ${ch.name} borrows from ${chordSrc()}`:''}.`)}
    ${nxOn?`<div class="nk"><span class="nk-d"><span class="dot nextv" style="--c:var(--pearl)">${nfin}</span><span class="dot blank nexto"></span></span><span>${esc(nx.ch.name)}, the next chord: dark dots show ${fingLab()?'its fingers':'its notes'} and dark rings its open strings. They show in the last beat before the change, while ${ch.name} fades back. Show next in the neck’s corner holds them.</span></div>`:''}
    </div><p class="hint">${D.ref==='chord'?`Colors count from each chord’s root.`:`Colors count from ${keyName()}, the key.`}${D.plan==='mix'&&fingLab()?' In the scale-run bar the dots show degrees instead of fingers.':''}</p>`);
}
// ---------- Explore, locked: a click explains the note against the key's root and lists the chords of the key that use it ----------
function lkLocked(){return st.mode==='explore'&&!exSong()&&saved.lkLock!==false;}
// Click a note › Change the chord: a click sets the note its string plays (or mutes it), and the card names what you fretted
const fcOn=()=>st.mode==='explore'&&!exSong()&&saved.lkChg===true;
const FC_NONE=[null,null,null,null,null,null];
function fcFr(){ // the frets you hold, low E first; it starts as the key's first chord in your position
  if(!Array.isArray(saved.fcFr)||saved.fcFr.length!==6){const x=lkChords().find(c=>c.v); saved.fcFr=x?x.v.frets.slice():FC_NONE.slice();}
  return saved.fcFr;
}
function fcNow(){ // what you fretted, named when the notes make a chord (the lowest note is the root when it can be)
  const fr=fcFr(), N=fr.map((f,s)=>f==null?null:pc(s,f)).filter(x=>x!=null), nm=cbNameIt(fr);
  if(!nm) return {fr,N,ch:null};
  const bass=N[0], R0=cbSp(nm.root)+nm.suf.replace('6/9','69'), ch=chordIn(R0+(bass!==nm.root?'/'+cbSp(bass):''),cur.key,letterOf(cbSp(cur.key)));
  ch.name=ch.name.replace(/69(?=\/|$)/,'6/9');
  return {fr,N,ch};
}
const fcNote=(ch,n)=>(chordSpell(ch).find(z=>z.p===n)||{name:noteName(n)}).name;
function fcCardHTML(){
  const X=fcNow(), fr=X.fr, tap=wide?'Click':'Tap', FL=!!(saved.lkFing&&saved.lkFlab);
  const starts=lkChords().filter(x=>x.v).map(x=>`<button class="chip" data-act="fcset" data-k="${esc(x.ch.name)}" aria-pressed="${fretText(x.v.frets)===fretText(fr)}">${esc(x.ch.name)}</button>`).join('')
    +`<button class="chip" data-act="fcset" data-k="">Clear</button>`;
  const tail=`<p class="hint">${tap} a fret to move that string’s note there. ${tap} a sounding note to mute its string.</p><div class="fc-from"><p class="xn-lab">Start from</p><div class="row">${starts}</div></div>`;
  if(X.ch){
    const outs=[...new Set(X.N)].filter(p=>!cur.set.has((p-cur.key+12)%12)).map(p=>fcNote(X.ch,p));
    return lkChordCardHTML({ch:X.ch,v:{frets:fr}},{sub:outs.length?`outside ${esc(lkScale())}: ${outs.map(esc).join(', ')}`:null,hear:'fchear'})+tail;
  }
  if(!X.N.length) return `<div class="vc-head"><b>–</b><span>every string is muted</span></div>${tail}`;
  const S=fr.map((f,s)=>f==null?null:{s,f}).filter(Boolean);
  const kd=n=>{const iv=(n-cur.key+12)%12; return cur.set.has(iv)?lab(iv)[0]:'–';};
  return `<div class="vc-head"><b>?</b><span>not a chord</span></div>
    <div class="cc-tab" style="--n:${S.length}"><span class="cc-l">String</span>${S.map(n=>`<span>${STR_LET[n.s]}</span>`).join('')}<span class="cc-l">Note</span>${S.map(n=>`<b>${esc(cbSp(pc(n.s,n.f)))}</b>`).join('')}<span class="cc-l">In key</span>${S.map(n=>`<span>${kd(pc(n.s,n.f))}</span>`).join('')}</div>
    <p>Frets <code>${fretText(fr)}</code>. These notes don’t make a chord, so there’s no fingering${FL?' and the dots show note names':''}.</p>
    <div class="row"><button class="chip" data-act="fchear" data-tip="Hear the notes you fretted, low to high.">▶ Hear it</button></div>${tail}`;
}
function lkSel(){ // the note you clicked, while the key is locked and the note is still in the scale
  if(!lkLocked()||st.lkSel==null) return null;
  return cur.set.has((st.lkSel-cur.key+12)%12)?st.lkSel:null;
}
function lkScale(){return F.fam==='chrom'?keyName():`${keyName()} ${modeName()}`;}
function lkWin(){ // where the shapes stay: the position, or on Whole neck the 5 frets around your click
  if(!cur.whole) return {lo:cur.lo,hi:cur.hi};
  const f=st.lkAt?st.lkAt.f:0, lo=Math.max(0,Math.min(8,f-2)); return {lo,hi:lo+4};
}
function lkVoicing(ch,p){ // a shape of the chord inside the window, root in the bass, that plays the note you clicked
  const keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi}, w=lkWin(); let v=null;
  Object.assign(cur,{chord:ch,chordPcs:new Set(ch.tones.map(t=>(cur.key+t)%12)),lo:w.lo,hi:w.hi}); cur.need=p;
  try{v=findVoicing();}catch(e){v=null;} finally{cur.need=null; Object.assign(cur,keep);}
  return v;
}
let lkCache={k:'',v:[]};
function lkChords(){ // the key's chords, triads (and 7ths with Add 7ths), each voiced in the position; once you click a note, only the ones
  // that hold it, root first, then as its 3rd, 5th and 7th
  const p=lkSel(); if(!lkLocked()||F.fam==='chrom') return [];
  const w=lkWin(), k=[cur.key,F.fam,F.mode,w.lo,w.hi,p,!!saved.lkSev].join('|');
  if(lkCache.k===k) return lkCache.v;
  const keep=D.sev, out=[];
  try{ for(const sev of saved.lkSev?[false,true]:[false]){
    D.sev=sev; const list=cur.set.size===7?buildChords():parentChords()||[];
    list.forEach((ch,i)=>{const ci=p===null?null:(p-ch.root+12)%12; if(p===null||ch.rel.includes(ci)) out.push({ch,ci,sev,i});});
  }} finally{D.sev=keep;}
  out.sort((a,b)=>p===null?a.i-b.i||a.sev-b.sev:chordDeg(a.ci,a.ch.rel)-chordDeg(b.ci,b.ch.rel)||a.sev-b.sev);
  out.forEach(x=>x.v=lkVoicing(x.ch,p));
  lkCache={k,v:out}; return out;
}
function lkShown(){ // the chord on the neck: the one under the pointer, else the chord builder's, else the one you clicked
  if(st.lkHov==null){const c=cbXShown(); if(c) return c;}
  const k=st.lkHov??st.lkPin; if(!k) return null;
  const x=lkChords().find(c=>c.ch.name===k); if(!x) return null;
  const fv=k===st.lkPin?fingPick(x.ch,cur.key):null;
  if(lkTriOn()&&k===st.lkPin){ // triads: the one you picked, else the one in your position; the others show as rings
    const L=triadList(x.ch,saved.lkTstr), t=fv?L.find(v=>fretText(v.frets)===fretText(fv)):triadPick(x.ch,null,{str:saved.lkTstr,inv:'close'});
    if(t) return {...x,v:{frets:t.frets},fv:true,tri:t,others:L.filter(v=>v!==t&&fretText(v.frets)!==fretText(t.frets))};}
  if(fv) return {...x,v:{frets:fv},fv:true};
  return x.v?x:null;
}
function lkPinned(){ // the chord you clicked, in the shape on the neck: a shape or triad you picked, else its own
  const x=lkChords().find(c=>c.ch.name===st.lkPin); if(!x) return null;
  const s=st.lkHov==null?lkShown():null; return s&&s.ch===x.ch?s:x;
}
const lkTriOn=()=>!!(saved.lkFing&&saved.lkTri);
const fingPickAny=()=>saved.lkFing?(st.lkFh??st.lkFv):null;
function fingPick(ch,key){ // the shape from the Fingerings row on the neck: the one under the pointer, else the one you clicked, if it's this chord's
  const fv=saved.lkFing?(st.lkFh??st.lkFv):null; if(!fv||!ch) return null;
  const want=new Set(ch.tones.map(t=>(key+t)%12)); return fv.every((f,s)=>f===null||want.has(pc(s,f)))?fv:null;
}
// the open chords everyone learns first; one is used only when its notes and bass match the chord exactly
const OPEN_STD=['x32010','x32000','x32310','x02220','x02210','x02020','x02010','x02120','320003','320001','320002','022100','022000','020100','020000','021100',
  'xx0232','xx0231','xx0212','xx0211','xx0222','xx3210','x21202'].map(parseFrets);
function stdOpen(ch,key){
  const want=new Set(ch.tones.map(t=>(key+t)%12)), bass=ch.bass??ch.root;
  return OPEN_STD.find(fr=>{const ps=fr.map((f,s)=>f===null?null:pc(s,f)).filter(x=>x!==null), got=new Set(ps);
    return ps[0]===bass&&got.size===want.size&&[...want].every(x=>got.has(x));})||null;
}
function lkFingList(ch,key=cur.key){ // the common shapes of a chord up the neck: open, then the named CAGED shapes, low to high, inside frets 0-15
  const out=[], keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi};
  Object.assign(cur,{chord:ch,chordPcs:new Set(ch.tones.map(t=>(key+t)%12))});
  for(const lo of [0,1,2,3,4,5,6,7,8]){
    Object.assign(cur,{lo,hi:lo+4}); let v=null; try{v=findVoicing();}catch(e){}
    if(!v||out.some(o=>fretText(o.frets)===fretText(v.frets))) continue;
    const fr=v.frets.filter(f=>f), low=fr.length?Math.min(...fr):0, hi=fr.length?Math.max(...fr):0, open=v.frets.includes(0)&&low<=4;
    if(hi>NF||(!open&&!/shape/.test(v.name))) continue;
    out.push({name:open?'Open':v.name.replace(/ shape.*/,' shape'),at:open?'':`fret ${low}`,frets:v.frets,barre:!!(fingering(v.frets)||{}).barre});
  }
  Object.assign(cur,keep);
  const so=stdOpen(ch,key);
  if(so){const t=fretText(so), L=out.filter(v=>v.name!=='Open'&&fretText(v.frets)!==t); L.unshift({name:'Open',at:'',frets:so,barre:!!(fingering(so)||{}).barre}); return L;}
  return out;
}
function lkDot(s,f,{p,X}){
  const q=pc(s,f), sel=q===p, ghost=(!cur.whole&&!inWin(f))?' ghost':'';
  if(X){ // a chord shows: its shape in its own colors, counted from its root as Drill does; the scale fades behind it
    const fr=X.v.frets[s];
    if(fr===f){const ci=(q-X.ch.root+12)%12, FN=saved.lkFing&&saved.lkFlab?fingering(X.v.frets):null, t=FN?(f===0?'0':String(FN.fing[s]??'')):saved.labels==='notes'?noteName(q):chordIv(X.ch,ci)[0], ok=F.fam!=='chrom'&&!cur.set.has((q-cur.key+12)%12)?' outk':'';
      const mc=modeColor(), m=mc&&mc.iv===(q-cur.key+12)%12?' mcol':'';
      return {t,c:COL[ci],cls:(f===0?'openv':ci===0?'root':'')+(sel?' pick':'')+ok+m};}
    if(X.others){const o=X.others.find(v=>v.frets[s]===f); if(o){const ci=(q-X.ch.root+12)%12; return {t:chordIv(X.ch,ci)[0],c:COL[ci],cls:'tring'};}} // the chord's other triads on these strings
    if(f===0&&fr===null&&!X.tri) return {t:'×',cls:'mute'};
    const iv=ivOf({s,f},cur.key); if(!cur.set.has(iv)) return null; // the rest of the key: small, faded and unlabeled, so the chord stands out
    const mc=modeColor(); return {t:'',cls:'kfade'+ghost+(mc&&mc.iv===iv?' mcol':'')};
  }
  let d=exploreDot(s,f);
  if(!d&&sel){const iv=(q-cur.key+12)%12; d={t:saved.labels==='notes'?noteName(q):lab(iv)[0],c:COL[iv],cls:(iv===0?'root':'')+ghost};} // a hidden degree still shows the note you clicked
  return d?{...d,cls:(d.cls||'')+(sel?' pick':' dim')}:null;
}
function lkPairs(){ // each R in the window joined to each copy of the note that a How to find it shape reaches
  const p=lkSel(); if(p===null||lkShown()) return [];
  const iv=(p-cur.key+12)%12; if(!iv) return [];
  const w=lkWin(), at=[]; for(let s=0;s<6;s++)for(let f=w.lo;f<=w.hi;f++) at.push({s,f});
  const roots=at.filter(x=>pc(x.s,x.f)===cur.key), out=[];
  at.filter(x=>pc(x.s,x.f)===p).forEach(t=>roots.forEach(r=>{if(shapeFits(iv,r,t)) out.push([r,t]);}));
  return out;
}
function lkLines(){
  if(!lineEl){lineEl=document.createElementNS('http://www.w3.org/2000/svg','svg'); lineEl.setAttribute('class','exlines'); lineEl.setAttribute('aria-hidden','true'); neck.appendChild(lineEl);}
  const P=st.mode==='explore'?lkPairs():[];
  if(!P.length){if(lineEl.firstChild) lineEl.innerHTML=''; return;}
  const R=neck.getBoundingClientRect(), r=(parseFloat(getComputedStyle(neck).getPropertyValue('--dot'))||30)/2;
  const ctr=x=>{const b=cells[x.s][x.f].getBoundingClientRect(); return [b.left+b.width/2-R.left,b.top+b.height/2-R.top];};
  let o=''; P.forEach(([a,b])=>{const [x1,y1]=ctr(a),[x2,y2]=ctr(b),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy); if(L<2*r+12) return;
    const ux=dx/L,uy=dy/L,m=r+6; o+=`<line x1="${(x1+ux*m).toFixed(1)}" y1="${(y1+uy*m).toFixed(1)}" x2="${(x2-ux*m).toFixed(1)}" y2="${(y2-uy*m).toFixed(1)}"/>`;});
  lineEl.setAttribute('width',R.width); lineEl.setAttribute('height',R.height); lineEl.innerHTML=o;
}
const lkAnd=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'';
const lkShift=(n,d)=>d>0?(n.endsWith('♭')?n.slice(0,-1):n.endsWith('♯')?n.slice(0,-1)+'𝄪':n+'♯'):(n.endsWith('♯')?n.slice(0,-1):n+'♭'); // a letter raised or lowered a half step
function lkWhat(iv,n,r,key){ // what a degree tends to do in the scale, in a sentence ('' when there's nothing short to say)
  const S=cur.set, H=cur.chords&&cur.chords[0];
  if(!iv) return `${n} is home: lines feel finished when they land on it.`;
  if(F.fam==='chrom') return '';
  if((iv===3||iv===4)&&!S.has(7-iv)) return `The ${iv===3?'minor':'major'} 3rd makes the scale sound ${iv===3?'minor':'major'}. A ${iv===3?'major':'minor'} 3rd, ${lkShift(n,iv===3?1:-1)}, would make it ${iv===3?'major':'minor'}.`;
  if(iv===7&&H&&H.root===key&&H.rel.includes(7)) return `The 5th is the steadiest note after the root, and part of ${H.name}, the chord on ${r}.`;
  if(iv===11) return `A half step below ${r}, it pulls up to it strongly. It’s called the leading tone.`;
  if(iv===10) return `A whole step below ${r}, it leads back up to it, more gently than a major 7th would.`;
  if(iv===1) return `A half step above ${r}, it leans back down to it.`;
  return '';
}
const findFromR=iv=>`<div><p class="xn-lab">Find it from R</p><p class="xn-list">${ivShapeList(iv).map(([k,d])=>`<span>${shapeText(k,d)}</span>`).join('')}</p>
    <p class="hgb"><b>G and B strings:</b> any shape that crosses between them moves one fret. Going up to the B string, add a fret; coming down from B to G, take one away.</p></div>`;
function lkNoteHTML(p){
  // what the note is against the root, what that degree tends to do, its neighbors, whether your pentatonic has it, where it sits, and how to find it from R
  const iv=(p-cur.key+12)%12, L=lab(iv), n=noteName(p), r=keyName(), chrom=F.fam==='chrom', S=cur.set, scale=lkScale();
  const A=[...S].sort((a,b)=>a-b), i=A.indexOf(iv), N=A.length, steps=d=>d===1?'a half step':d===2?'a whole step':`${d} half steps`;
  const what=lkWhat(iv,n,r,cur.key);
  const nb=chrom||N<3?'':`Its neighbors in the scale are ${noteName((cur.key+A[(i-1+N)%N])%12)}, ${steps((iv-A[(i-1+N)%N]+12)%12)} below, and ${noteName((cur.key+A[(i+1)%N])%12)}, ${steps((A[(i+1)%N]-iv+12)%12)} above.`;
  let pent='';
  if(!chrom&&N>5){
    const maj=[0,2,4,7,9], min=[0,3,5,7,10], fits=P=>P.every(x=>S.has(x));
    const P=S.has(4)&&fits(maj)?['major',maj]:S.has(3)&&!S.has(4)&&fits(min)?['minor',min]:null;
    if(P){const pn=`${r} ${P[0]} pentatonic`, add=A.filter(x=>!P[1].includes(x)).map(x=>noteName((cur.key+x)%12));
      pent=P[1].includes(iv)?`Also in ${pn}.`:`Not in ${pn}: ${lkAnd(add)} ${add.length>1?'are the notes':'is the note'} ${scale} adds to it.`;}
  }
  const w=lkWin(), at=[]; for(let s=0;s<6;s++)for(let f=w.lo;f<=w.hi;f++) if(pc(s,f)===p) at.push(`${STR_NAME[s]} ${f?'fret '+f:'open'}`);
  const find=iv?findFromR(iv):'';
  return `<div class="xnote"><div class="vc-head"><b>${n}</b><span class="hdeg" style="--c:${COL[iv]}">${L[0]}</span><span>${iv?`the ${L[0]} of ${esc(scale)}`:`the root of ${esc(scale)}`}</span></div>
    ${iv?`<p>${term(IVKEY[iv],L[1][0].toUpperCase()+L[1].slice(1))}: ${iv} half step${iv>1?'s':''} above ${r}.</p>`:''}
    ${what?`<p>${what}</p>`:''}${nb?`<p>${nb}</p>`:''}${pent?`<p class="xn-pent">${pent}</p>`:''}
    ${at.length?`<div><p class="xn-lab">${cur.whole?'Near where you clicked':'In this position'}</p><p>${at.join(' · ')}</p></div>`:''}
    ${find}<p class="hint">${wide?'Click':'Tap'} ${n} again to clear it.</p>${exploreKey()}</div>`;
}
function xTabsHTML(){return lkChordsHTML();} // the key's chords under the neck (Change the chord, under Click a note, builds chords now)
function lkChordsHTML(tabbed){
  if(!lkLocked()) return '';
  const p=lkSel(), n=p===null?'':noteName(p);
  if(F.fam==='chrom'&&p===null) return '';
  if(F.fam==='chrom') return `<div class="xch"><p class="hint">All notes has no chords of its own. Pick a scale to see the chords that use ${n}.</p></div>`;
  const L=lkChords(), par=cur.set.size!==7, pm=par&&TO_DIATONIC[F.fam]?FAMS.major.modes[TO_DIATONIC[F.fam][F.mode]||0][0]:'';
  const from=par?`${keyName()} ${pm}`:lkScale(), role=x=>chordIv(x.ch,x.ci), w=lkWin();
  if(!L.length&&p!==null) return `<div class="xch"><p class="hint">None of the chords of ${esc(from)}, the scale ${esc(lkScale())} sits in, use ${n}.${F.fam==='blues'?' It’s the note the blues adds, so play it in passing between its neighbors.':''}</p></div>`;
  const tri=p===null?[]:L.filter(x=>!x.sev).map(x=>`${x.ci?'the '+role(x)[1]:'the root'} of ${x.ch.name}`);
  const cards=L.map(x=>{const R_=p===null?null:role(x), on=st.lkPin===x.ch.name;
    return `<button class="shape xshape" data-act="lkch" data-k="${esc(x.ch.name)}" aria-pressed="${on}">${x.v?voiceSVG(x.v,x.ch.root,x.ch,null,p,w.lo):`<span class="xnone">No shape with ${esc(x.ch.name)}’s root in the bass fits frets ${w.lo}–${w.hi}.</span>`}
      <b>${esc(x.ch.name)}<span class="rn">${esc(x.ch.roman)}</span></b>
      ${p===null?`<span class="xrole">${x.ch.rel.map(r=>noteName((x.ch.root+r)%12)).join(' · ')}</span>`:`<span class="xrole"><span class="hdeg" style="--c:${COL[x.ci]}">${R_[0]}</span>${n} is its ${x.ci?R_[1]:'root'}</span>`}${x.v?`<code>${fretText(x.v.frets)}</code>`:''}</button>`;}).join('');
  return `<div class="xch"><div class="xch-top"><div>${tabbed&&p===null?'':`<b>${p===null?`Chords of ${esc(from)}`:`Chords in ${esc(from)} that use ${n}`}</b>`}${p===null?`<p class="hint">${fcOn()?`${wide?'Click':'Tap'} a chord to start from it, then change its notes on the neck.`:`${wide?'Click':'Tap'} a note on the neck to see the ones that use it.`}${tunKind()==='std'?'':` Shapes and frets are in ${esc(tunLabel())} tuning.`}</p>`:''}${tri.length?`<p class="hint">Same note, different job: ${n} is ${lkAnd(tri)}.</p>`:''}</div>
    <span class="xsw"><button class="chip" data-act="cpnew" data-id="explore" data-tip="Type a few chords and hear them loop. Nothing is saved until you ask.">Sketch a progression</button><span class="swl">Add 7ths<button class="sw sm" data-act="lksev" aria-pressed="${!!saved.lkSev}" aria-label="Add 7ths"></button></span></span></div>
    ${par?`<p class="hint">${esc(lkScale())} sits inside ${esc(from)}, so these are its chords.</p>`:''}
    <div class="shapes xshapes">${cards}</div>
    <p class="hint">${wide?'Hover a chord to see it on the neck; click it to hear it and keep it there.':'Tap a chord to hear it and see it on the neck.'} Each shape stays ${cur.whole?(st.lkAt&&p!==null?'near where you clicked':`inside frets ${w.lo}–${w.hi}`):`inside ${esc(cur.posLabel)}`}.</p>${lkFingHTML(L)}</div>`;
}
function lkFingHTML(L){
  if(!saved.lkFing) return '';
  const x=st.lkPin&&L.find(c=>c.ch.name===st.lkPin);
  if(!x) return `<div class="xfing"><p class="hint">${wide?'Click':'Tap'} a chord above to see its common fingerings up the neck.</p></div>`;
  return fingRowHTML(x.ch,x.ch.name,cur.key,lkWin());
}
function triRowHTML(ch,key,w){ // the Fingerings row as triads: the chord on three strings, every inversion up the neck
  const name=triName(ch), L=triadList(ch,saved.lkTstr), X=lkShown(), now=X&&X.tri?fretText(X.tri.frets):null;
  const tiles=L.map(v=>{const t=fretText(v.frets), degs=v.frets.map((f,s)=>f===null?'×':chordIv(ch,(pc(s,f)-ch.root+12)%12)[0]), inPos=w&&triadInBox(v,w.lo,w.hi);
    const fz=v.frets.filter(f=>f!==null), lo=Math.min(...fz), hi=Math.max(...fz);
    return `<button class="cchip ctile fv" data-act="lkfv" data-f="${t}" data-j="${JSON.stringify(v.frets)}" aria-pressed="${t===now}" aria-label="${esc(name)}, ${INV_NAME[v.inv]}, ${t}">${uprightSVG(v.frets,degs)}<span class="fv-h"><b>${esc(name)}</b><span class="ct-inv">${INV_NAME[v.inv]}<br>frets ${lo===hi?lo:lo+'–'+hi}${v.shape?` · ${v.shape} shape`:''}</span>${inPos?'<span class="ftags"><span class="intag">In your position</span></span>':''}</span></button>`;}).join('');
  return tiles?`<div class="cchips ctiles fvrow">${tiles}</div><p class="hint">Rings on the neck: the other ${esc(name)} triads on ${tSetName(saved.lkTstr)}. A gold dot on a shape below the neck means that box holds one.</p>`
    :`<p class="hint">${esc(ch.name)} has no three-note triad to show.</p>`;
}
function fingRowHTML(ch,name,key,w){ // the Fingerings row: a chord's common shapes, low to high, with finger numbers
  const sw=`<span class="sp"></span>${seg('Shapes','lktri',[['full','Full shapes'],['tri','Triads']],saved.lkTri?'tri':'full')}${saved.lkTri?seg('Strings','lktstr',TSTR.map(x=>[x[0],x[1]]),saved.lkTstr||'gbe'):''}`;
  if(saved.lkTri) return `<div class="xfing"><div class="xf-top"><b>${esc(triName(ch))} up the neck</b>${sw}</div>${triRowHTML(ch,key,w)}</div>`;
  const list=lkFingList(ch,key), now=st.lkFv?fretText(st.lkFv):null;
  const fl=v=>{const FA=fingering(v.frets); return (s,f)=>({ref:(pc(s,f)-ch.root+12)%12,t:f===0?'0':String(FA.fing[s]??'')});};
  const tiles=list.map(v=>{const t=fretText(v.frets), fr=v.frets.filter(f=>f), lo=fr.length?Math.min(...fr):0, hi=fr.length?Math.max(...fr):0, inPos=w&&lo>=w.lo&&hi<=w.hi;
    return `<button class="cchip ctile fv" data-act="lkfv" data-f="${t}" data-j="${JSON.stringify(v.frets)}" aria-pressed="${t===now}" aria-label="${esc(name)}, ${esc(v.name)}${v.at?' '+v.at:''}, ${t}">${voiceSVG(v,ch.root,ch,fl(v))}<span class="fv-h"><b>${esc(v.name)}${v.at?`<span class="fat">${v.at}</span>`:''}</b><span class="ftags"><code>${t}</code>${v.barre?'<span class="btag">Barre</span>':''}${inPos?'<span class="intag">In your position</span>':''}</span></span></button>`;}).join('');
  if(!list.length) return `<div class="xfing"><div class="xf-top"><b>${esc(name)} up the neck</b>${sw}</div><p class="hint">No common shape of ${esc(name)} fits below fret 15.</p></div>`;
  return `<div class="xfing"><div class="xf-top"><b>${esc(name)} up the neck</b>${sw}<span class="hint xf-note">${list.length===1?'1 common shape':list.length+' common shapes, low to high'}. Numbers are fingers: 1 index to 4 pinky.</span></div>
    <div class="cchips ctiles fvrow">${tiles}</div>
    <p class="hint">${wide?'Hover a shape to see it on the neck; click it to hear it and keep it there. Click it again to go back.':'Tap a shape to hear it and see it on the neck. Tap it again to go back.'}</p></div>`;
}
function exFingHTML(E){ // the Fingerings row for the song's chosen chord
  if(!saved.lkFing||!E.c) return '';
  return fingRowHTML(E.c,E.sel,E.key,cur.whole?null:{lo:cur.lo,hi:cur.hi});
}
function fingOff(){saved.lkFing=false; saved.lkFlab=false; st.lkFv=null; st.lkFh=null;} // Degrees or Notes: back to the chord's own shape
panel.addEventListener('mouseover',e=>{ if(st.mode!=='explore') return;
  if(wide){const fb=e.target.closest&&e.target.closest('[data-act="lkfv"]'), fv=fb?JSON.parse(fb.dataset.j):null; if(JSON.stringify(fv)!==JSON.stringify(st.lkFh??null)){st.lkFh=fv; renderBoard();} if(fb) return;}
  if(!lkLocked()) return;
  const b=e.target.closest&&e.target.closest('[data-act="lkch"]'), k=b?b.dataset.k:null; if(k!==(st.lkHov??null)){st.lkHov=k; renderBoard();}});
panel.addEventListener('mouseleave',()=>{if(st.lkHov!=null){st.lkHov=null; renderBoard();}});
function exploreKey(){ // Explore's key, from the dots it draws
  const seen=new Map(); let ghost=null;
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){
    const d=exploreDot(s,f); if(!d) continue; const iv=ivOf({s,f},cur.key);
    if(nkHas(d,'ghost')){if(!ghost&&!nkHas(d,'root')&&!nkHas(d,'pass')) ghost=d; continue;}
    if(!seen.has(iv)) seen.set(iv,{...d,iv});
  }
  const all=[...seen.values()].sort((a,b)=>a.iv-b.iv), chord=showChord();
  const root=all.filter(d=>nkHas(d,'root')), tones=all.filter(d=>!nkHas(d,'root')&&!nkHas(d,'pass')), pass=all.filter(d=>nkHas(d,'pass'));
  const scale=F.fam==='chrom'?'the chromatic scale':`${keyName()} ${modeName()}`, rel=[0,...chordTones()], name=keyName()+qname(QUAL[rel.slice(1).join(',')]??null,rel);
  const hid=chord?[]:cur.allowed.filter(i=>!st.visible.has(i)).map(i=>lab(i)[0]), list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${nkRow(root,`${keyName()}, the root of the key.`)}
    ${nkRow(tones,chord?`The ${root.length?'other ':''}${term('chordtone','chord tones')} of ${name}, the chord built on ${keyName()}, each degree in its own color.`:`The ${root.length?'other ':''}notes of ${scale}, each degree in its own color.`)}
    ${nkRow(pass,`${term('passing','Passing tones')}: the rest of ${scale}, in pearl.`)}
    ${nkRow(ghost?[ghost]:[],`Faded: outside the position, ${esc(cur.posLabel)}.`)}
    </div><p class="hint">${saved.labels==='notes'?'The dots show note names.':`The labels count from ${keyName()}, the key.`}${hid.length?` Hidden: ${list(hid)}. ${tapWord()} ${hid.length>1?'their chips':'its chip'} under the neck to show ${hid.length>1?'them':'it'}.`:''}</p>`);
}
const PENT_TXT=['The major scale without its 4th and 7th, so no note clashes with a major chord.',
  'The natural minor scale without its 2nd and ♭6: the rock and blues box.',
  'No 3rd, so it is neither major nor minor. It fits sus chords, and Dorian or Mixolydian tunes.',
  'Minor pentatonic with a ♭6 in place of the 5th: a darker minor sound.',
  'Major pentatonic with a 4th in place of the 3rd: bright, but without the major 3rd.'];
const MODE_TXT={Dorian:'Natural minor with a raised 6th.',Phrygian:'Natural minor with a lowered 2nd.',Lydian:'Major with a raised 4th.',
  Mixolydian:'Major with a lowered 7th.',Aeolian:'The natural minor scale. Its ♭6 is what sets it apart from Dorian.',Locrian:'Phrygian with a lowered 5th.'};
function modeColor(){ // the note that gives the mode in the top bar its sound, as [degree in the key, its label], or null
  if(F.fam!=='major'||F.key<0) return null;
  const m=modeName().replace(/ \(.*\)/,''), c=MODE_COLOR[m]; return c?{iv:c[0],sym:c[1],mode:m}:null;
}
const strName=s=>['6th','5th','4th','3rd','2nd','1st'][s]+' string';
function lkChordCardHTML(x,O={}){ // Explore's card for the chord you clicked: the same card as Drill's, with its notes as a table
  const ch=x.ch, sp=chordSpell(ch), A=new Set(cur.A7), mc=modeColor(), v=x.v;
  const cols=sp.map(n=>`<b style="--c:${COL[(n.p-ch.root+12)%12]}">${esc(n.name)}</b>`).join('');
  const inCh=sp.map(n=>`<span>${n.sym}</span>`).join(''), inKey=sp.map(n=>{const iv=(n.p-cur.key+12)%12; return `<span>${cur.set.has(iv)?lab(iv)[0]:'–'}</span>`;}).join('');
  const holds=mc&&sp.find(n=>(n.p-cur.key+12)%12===mc.iv);
  let o=`<div class="vc-head"><b>${esc(ch.name)}</b><b class="rn">${esc(ch.roman)}</b><span>${O.sub||'in '+esc(lkScale())}</span></div>
    <div class="cc-tab" style="--n:${sp.length}"><span class="cc-l">Note</span>${cols}<span class="cc-l">In ${esc(ch.name)}</span>${inCh}<span class="cc-l">In key</span>${inKey}</div>`;
  if(x.tri){ // a triad: its three strings, low to high, with the note and the degree on each
    const S=x.tri.frets.map((f,s)=>f===null?null:{s,f}).filter(Boolean), nm=n=>{const q=pc(n.s,n.f); return (sp.find(z=>z.p===q)||{name:noteName(q)}).name;};
    const dg=n=>chordIv(ch,(pc(n.s,n.f)-ch.root+12)%12)[0], top=dg(S[2]), bot=dg(S[0]);
    o=`<div class="vc-head"><b>${esc(triName(ch))}</b><b class="rn">${esc(bareRoman(ch.roman))}</b><span>in ${esc(lkScale())} · triad</span></div>
      <div class="cc-tab" style="--n:3"><span class="cc-l">String</span>${S.map(n=>`<span>${STR_LET[n.s]}</span>`).join('')}<span class="cc-l">Note</span>${S.map(n=>`<b style="--c:${COL[(pc(n.s,n.f)-ch.root+12)%12]}">${esc(nm(n))}</b>`).join('')}<span class="cc-l">In ${esc(triName(ch))}</span>${S.map(n=>`<span>${dg(n)}</span>`).join('')}</div>
      <p class="kc-mode">${INV_NAME[x.tri.inv]}: ${bot} on the bottom, ${top} on top.</p>`;}
  else if(holds) o+=`<p class="kc-mode">${esc(holds.name)} is the ${mc.mode} color note.</p>`;
  if(v){const degs=v.frets.map((f,s)=>f===null?'×':chordIv(ch,(pc(s,f)-ch.root+12)%12)[0]);
    o+=fold('vshape',`Chord shape <code>${fretText(v.frets)}</code>`,`<div class="kc-diag">${uprightSVG(v.frets,degs)}<p class="hint">Dots: fingers · below: degrees</p></div>`);
    o+=`<div class="row"><button class="chip" data-act="${O.hear||'lkhear'}" data-tip="Hear ${esc(ch.name)} in this shape.">▶ Hear it</button></div>`;}
  const keep=cur.chord; cur.chord=ch; const built=chordFormula(v||null); cur.chord=keep;
  o+=fold('vbuilt',`How ${esc(ch.name)} is built`,built);
  return o;
}
function keyCardHTML(brief){ // Explore's card for the key: where you are, the chord shape the box is built around, and the mode's color note
  const mn=modeName().replace(/ \(.*\)/,''), short=F.fam==='chrom'?'All notes':mn==='Ionian'?'major':mn==='Aeolian'&&F.fam==='major'?'minor':mn;
  const B=cur.bshape, mc=modeColor();
  let o=`<div class="vc-head"><b>${keyName()}</b><span>${esc(short)}</span></div>`;
  if(brief) return o+(mc?`<p class="kc-mode">${MODE_TXT[mc.mode]} Color note: <b>${noteName((cur.key+mc.iv)%12,cur.key)}</b>, ringed on the neck.</p>`:'');
  o+=`<dl class="kc-rows"><dt>Position</dt><dd>${esc(cur.posLabel)}</dd>${B?`<dt>Root</dt><dd>${strName(B.root.s)}, ${B.root.f?'fret '+B.root.f:'open'}</dd>`:''}</dl>`;
  if(mc) o+=`<p class="kc-mode"><b>${mc.mode}</b>: ${MODE_TXT[mc.mode]} Color note: <b>${noteName((cur.key+mc.iv)%12,cur.key)}</b>, ringed on the neck.</p>`;
  if(B){const degs=B.frets.map((f,s)=>f===null?'×':lab(ivOf({s,f},cur.key))[0]);
    o+=fold('vshape',`Chord shape <code>${fretText(B.frets)}</code>`,`<div class="kc-diag">${uprightSVG(B.frets,degs)}<p class="hint">Dots: fingers · below: degrees</p></div>`);}
  return o;
}
function songNote(){
  // in free Drill, a song you're playing says its goal tempo and how close you are
  if(st.ex) return '';
  const id=skillNow().id, song=songSteps().find(({id:i,s:x})=>setupSkill(songSetup(x,i))===id);
  if(!song) return '';
  const step=songSetup(song.s,song.id), {best:b,done}=stepState(step);
  return `<div class="pathnote" data-tip="${done?'Done: a run is marked clean at the song’s tempo.':`Play a run at the song’s tempo, then ${tapWord(false)} Mark last run clean if it was clean.`}"><span><b>${done?'✓ ':''}${esc(song.s.name)}: play the changes</b> · goal ${step.goal} bpm${b?`, best ${b.bpm}`:''}</span></div>`;
}
const PLAY_CH=[['strum','Strum'],['arp','Pick'],['both','Strum, then pick'],['mix','Strum, then scale'],['triads','Triads'],['line','Scale line'],['tones','Chord tones']];
const WHERE=[['focus','Follow the focus'],['open','Open position'],['cycle','Each shape in turn'],['whole','Whole neck']];
function setWhere(v){
  // where on the neck: the focus position, the open position, a new CAGED shape each pass, or the whole neck;
  // leaving the others for Follow the focus brings back the position you had
  if(D.where==='focus'&&F.pos>=0) D.wpos=F.pos;
  D.where=v;
  if(v==='focus'){ if(D.wpos!==undefined&&D.wpos>=0) F.pos=D.wpos; }
  else if(v==='whole') F.pos=-1;
  else if(v==='open') F.pos=openBox();
  else if(v==='cycle'&&!cycleShapes().includes(F.pos)) F.pos=cycleShapes()[0]??0;
  refresh(); fillSelects();
}
function focusPosChanged(){ // the position picked in the bar at the top: Where follows it, except each shape in turn
  if(D.where==='cycle'&&F.pos>=0) return;
  D.where=F.pos<0?'whole':'focus'; if(F.pos>=0) D.wpos=F.pos;
}
function setPlay(fn){
  // how you play each chord, the strum or the pick; a bluegrass style moves to the open position, and leaving it goes back
  const was=isBG(D); fn(); const now=isBG(D);
  if(now&&!was&&D.where!=='open'){D.bgFrom=D.where; setWhere('open');}
  else if(!now&&was&&D.where==='open'&&D.bgFrom){setWhere(D.bgFrom); delete D.bgFrom;}
  refresh();
}
function setPlan(v){setPlay(()=>{D.plan=v; if(PLAN_OLD[v]) planFix(D);});}
function setStrum(v){setPlay(()=>{if(v==='boom') D.sbg='boom'; else{D.sbg=''; if(RPAT[v]||v==='custom'){R.pat=v; if(RPAT[v]) R.swing=!!RPAT[v].swing;}}});}
const RPAT_LIST=RPATS.flatMap(([g,list])=>list.map(p=>[p[0],p[1]]));
const patLabel=v=>v==='thirds'&&cur.set.size!==7?'Skip a note':(PATTERNS.find(p=>p[0]===v)||[v,v])[1];
const pats=list=>()=>list.map(v=>[v,patLabel(v)]);
const TECH_CH=[['any','Any picking'],['altpick','Strict alternate'],['slurs','Hammer-ons and pull-offs']];
const OVER_CH=[['through','Run through'],['restart','Restart each chord']];
const RPAT_DEF=['eighths','backbeat','chuck8','faithful','tresillo']; // the strum chips the Strum row shows; its All 21 patterns menu has the rest
const strumArrows=P=>P&&P.steps?P.steps.split('').map((c,k)=>c==='.'?' ':stepDown(c,k)?'↓':'↑').join('').replace(/ +/g,'  ').trim():''; // D DU UDU as ↓ ↓↑ ↑↓↑: a gap where the hand misses
const rowName=n=>n.replace(/^8ths, (.)/,(m,c)=>c.toUpperCase()); // in the Strum row, the 8ths patterns go by their accents
const STRUM_ROW=()=>[...RPAT_LIST.filter(([v])=>RPAT_DEF.includes(v)).map(([v,n])=>[v,rowName(n)]),['boom','Boom-chuck']];
// Every exercise is a setup of the one builder. The six starting points keep their names, and each counts its ✓ over the
// chips of its own rows; the setups you save yourself live under Yours.
const BUILD_DEF={tstr:'gbe',tinv:'close',tplay:'once',prog:'one',chord:0,plan:'line',sbg:'',pick:'arp',pattern:'updown',tech:'any',over:'through',where:'focus',sub:2,goal:80};
const EXS=[
  {id:'box',name:'Box patterns',grp:'Starting points',unit:'patterns',
    rows:[{k:'pattern',name:'Line',all:pats(LINE_PATS)}],def:{prog:'one',plan:'line',pattern:'thirds',goal:80}},
  {id:'tones',name:'Chord tones',grp:'Starting points',unit:'patterns',
    rows:[{k:'pattern',name:'Chord tones',all:pats(TONE_PATS)}],def:{prog:'pop',plan:'tones',pattern:'arp',sev:false,goal:70}},
  {id:'tech',name:'Picking technique',grp:'Starting points',unit:'techniques',
    rows:[{k:'tech',name:'Technique',all:()=>TECH_CH.slice(1)}],def:{prog:'one',plan:'line',pattern:'updown',tech:'altpick',goal:100}},
  {id:'home',name:'Home chord',grp:'Starting points',unit:'shapes',
    rows:[{k:'pos',name:'Shapes, one per pass',all:()=>cur.pos.map(p=>[String(p.lo),p.shape?`${p.shape} shape`:`Frets ${p.lo}–${p.hi}`])}],def:{prog:'one',plan:'both',rpat:'quarters',where:'cycle',goal:80}},
  {id:'prog',name:'Progressions',grp:'Starting points',unit:'choices',
    rows:[{k:'prog',name:'Over',all:()=>PROGS.map(p=>[p[0],p[1]])},
      {k:'plan',name:'Play',all:()=>PLAY_CH},
      {k:'rpat',name:'Strum',all:STRUM_ROW},
      {k:'pick',name:'Pick',all:()=>PICK_CH}],
    def:{prog:'pop',plan:'both',rpat:'backbeat',sev:false,goal:80}},
  {id:'songs',name:'Your songs',grp:'Starting points',unit:'songs',
    rows:[{k:'song',name:'Song',all:()=>songSteps().map(({id,s})=>[id,s.name])}],def:{song:'',plan:'both'}},
  {id:'quiz',name:'Interval quiz',grp:'Ear',unit:'quizzes',
    rows:[{k:'quiz',name:'Quiz',all:()=>[['name','Name it'],['find','Find it']]}],def:{quiz:'name',goal:90}}];
const EX_BY=Object.fromEntries(EXS.map(E=>[E.id,E]));
const GPLOOP_EX={id:'gploop',name:'Song loop',grp:'',unit:'loops',rows:[],def:{from:60,to:85,step:5},loop:true}; // bars of a Guitar Pro file, faster after each clean stretch (the tutor makes these)
function userEx(id){ // a setup you saved: an exercise of its own, with one ✓ for the whole setup
  const u=/^u:/.test(id||'')&&LOG.exuser&&LOG.exuser[id.slice(2)]; if(!u||u.gone) return null;
  return {id,name:u.name,grp:'Yours',unit:'setups',rows:[],def:{...u.set},user:u};
}
const exOf=id=>EX_BY[id]||userEx(id)||(id==='gploop'?GPLOOP_EX:id==='tab'?TAB_EX:null);
const userExs=()=>Object.values(LOG.exuser||{}).filter(u=>!u.gone).sort((a,b)=>(a.created||0)-(b.created||0)).map(u=>exOf('u:'+u.id));
const isQuiz=E=>E.id==='quiz', pct=E=>isQuiz(E)?'%':'';
function fillSet(ex,set){ // an exercise's settings: the builder's, the exercise's, your saved defaults for it, then the session's own
  const E=exOf(ex), pref=E.user?{}:(LOG.exprefs[ex]||{}).set||{}, s={...BUILD_DEF,...E.def,key:null,pos:null,...pref,...(set||{})};
  if(TECH[s.pattern]){s.tech=s.pattern; s.pattern='updown';} // picking technique was a pattern before it was its own row
  delete s.chips; // which chips an exercise showed, from before every exercise showed them all
  return planFix(s);
}
const rowAll=r=>r.all().map(([v,l])=>[String(v),l]);
const rowChips=r=>rowAll(r);
const rowLabel=(r,v)=>(rowAll(r).find(x=>x[0]===String(v))||[v,r.k==='prog'?choiceProg(v):String(v)])[1];
const choiceProg=v=>{const M=mineProg(v), S=/^song:/.test(v||'')&&LOG.skills[v]; return M?M.name:S?S.name:String(v);}; // your own progression or a song's chords, by name, never its id
const listLabel=(list,v)=>(list.find(x=>String(x[0])===String(v))||[v,String(v)])[1];
// the choice that's playing now, read from Drill itself, so the ⚙ settings and the focus bar change it too
function exNow(E,k){
  if(k==='pattern') return D.pattern; if(k==='tech') return D.tech;
  if(k==='prog') return D.prog; if(k==='plan') return D.plan; if(k==='rpat') return D.sbg==='boom'?'boom':R.pat; if(k==='pick') return D.pick;
  if(k==='pos') return String(F.pos); if(k==='song') return D.prog;
  if(k==='quiz') return st.mode;
  return '';
}
const entryTech=e=>e.tech||(TECH[e.pattern]?e.pattern:'any'), entryPat=e=>TECH[e.pattern]?'updown':e.pattern;
function chipDone(E,k,v,goal,s){
  const es=LOG.sessions.flatMap(x=>x.entries);
  if(E.id==='quiz') return es.some(e=>e.skill==='iv'&&e.q===v&&e.asked>=20&&e.right*100>=goal*e.asked);
  if(E.id==='songs'){const sk=LOG.skills[v]; return !!sk&&!sk.gone&&stepState(songSetup(sk,v)).done;}
  const cl=es.filter(e=>e.clean>=goal), deep=e=>(e.sub||1)>=(s.sub||2);
  // a line pattern or technique counts in any key and box, over one chord or the changes
  if(k==='pattern') return cl.some(e=>entryPat(e)===v&&deep(e)&&(e.skill.startsWith('box:')||isLinePlan(e.plan)));
  if(k==='tech') return cl.some(e=>entryTech(e)===v&&deep(e));
  const P=e=>e.skill.split(':'); // prog:key:fam:mode:box:progression:plan:strum
  if(k==='pos') return cl.some(e=>{const p=P(e); return p[0]==='prog'&&p[1]===String(cur.key)&&p[2]===F.fam&&p[3]===String(F.mode)&&(p[4]===v||p[4]==='c'&&(e.shapes||[]).map(String).includes(v))&&p[5]==='one';});
  // a progression, a way to play each chord, a strum or a pick counts in any key and box, with any of the other choices
  return cl.some(e=>{const p=P(e); if(p[0]!=='prog'||!PROG_BY[p[5]]) return false; const x=skillPlay(p);
    return k==='prog'?p[5]===v:k==='plan'?x.plan===v:k==='rpat'?x.strum===v:k==='pick'?x.pick===v:false;});
}
function setupRun(s,e){ // is this logged run a run of setup s, in any key and box
    const p=e.skill.split(':');
    if(isLinePlan(s.plan)&&s.prog==='one') return p[0]==='box'&&entryPat(e)===s.pattern&&entryTech(e)===(s.tech||'any')&&(e.sub||1)>=(s.sub||2);
    const pid=s.prog==='one'&&+s.chord?'one-'+s.chord:s.prog;
    if(p[0]!=='prog'||p[5]!==pid) return false; if(isLinePlan(s.plan)) return p[6]===s.plan&&p[7]===lineId(s);
    const x=skillPlay(p); return x.plan===s.plan&&(!strums(s)||x.strum===(s.sbg==='boom'?'boom':s.rpat))&&(!picks(s)||x.pick===s.pick);
}
function stepProgress(E,s){ // where one exercise step stands, for its header and the session list: {done, frac (0-1), text}
  // a Drill step is the setup it plays (any key and box): best clean tempo against the goal, else the last result.
  // A song loop or tab: its speed against the top. The interval quiz: its best score. Your songs: how many are clean.
  if(E.loop) return {done:(s.now||s.from)>=s.to,frac:Math.min(1,(s.now||s.from)/s.to),text:(s.now||s.from)>=s.to?`✓ at ${s.to}%, the top speed`:`at ${s.now||s.from}% of ${s.to}%`};
  if(E.id==='songs'){const p=exProgress(E,s); return {done:p.m>0&&p.n===p.m,frac:p.m?p.n/p.m:0,text:p.m?`${p.n} of ${p.m} songs clean`:'No songs yet'};}
  const es=LOG.sessions.flatMap(x=>x.entries);
  if(isQuiz(E)){const q=es.filter(e=>e.skill==='iv'&&e.q===s.quiz&&e.asked>=20), b=Math.max(0,...q.map(e=>Math.round(e.right*100/e.asked)));
    return {done:b>=s.goal,frac:Math.min(1,b/s.goal),text:!q.length?'Not played yet':b>=s.goal?`✓ ${b}% right`:`best ${b}% of ${s.goal}%`};}
  const mine=es.filter(e=>e.bpm&&setupRun(s,e)).sort((a,b)=>a.t-b.t), best=Math.max(0,...mine.map(e=>e.clean||0)), last=mine[mine.length-1];
  const lastTx=last?`last ${RESULT_WORD[gradeOf(last)]||'run'} at ${last.bpm[1]} bpm`:'';
  return {done:best>=s.goal,frac:Math.min(1,best/s.goal),text:!last?'Not played yet':best>=s.goal?`✓ clean at ${best} bpm`:best?`best clean ${best} of ${s.goal} bpm`:lastTx};
}
function exProgress(E,s){ // how much of a library exercise's chips are ✓ (for Your songs and the tutor's overview); one step's own progress is stepProgress
  let n=0,m=0; E.rows.forEach(r=>rowAll(r).forEach(([v])=>{m++; if(chipDone(E,r.k,v,s.goal,s)) n++;}));
  return {n,m};
}
// ---- practice sessions
const STARTER={id:'weeknight',name:'Weeknight',created:0,updated:0,items:[{uid:'w1',ex:'box',set:{}},{uid:'w2',ex:'tech',set:{}},{uid:'w3',ex:'prog',set:{}},{uid:'w4',ex:'songs',set:{}}]};
['routines','runs','exprefs','exuser'].forEach(k=>{if(!LOG[k]) LOG[k]={};});
if(!LOG.routines.weeknight) LOG.routines.weeknight=JSON.parse(JSON.stringify(STARTER)); // the same id on every device, so syncing never doubles it
const routines=()=>Object.values(LOG.routines).filter(r=>!r.gone).sort((a,b)=>(a.created||0)-(b.created||0));
function openRoutine(){const list=routines(); return list.find(r=>r.id===saved.rid)||list[0]||null;}
function touch(r){r.updated=now(); saveLog();}
const runOf=r=>LOG.runs[r.id]||{at:0,done:[],t:0};
function setRun(r,patch){LOG.runs[r.id]={...runOf(r),...patch,t:now()}; saveLog();}
const runDone=r=>{const d=runOf(r).done||[]; return r.items.length>0&&r.items.every(x=>d.includes(x.uid));};
function exRunMark(){ // a run logged during a session's exercise marks it done for this time through
  const r=st.ex&&st.ex.rid&&LOG.routines[st.ex.rid]; if(!r) return;
  const run=runOf(r), i=r.items.findIndex(x=>x.uid===st.ex.uid); if(i<0) return;
  LOG.runs[r.id]={...run,at:i,done:[...new Set([...(run.done||[]),st.ex.uid])],t:now()};
}
function dayText(t){
  const d=Math.round((startOfDay(now())-startOfDay(t))/864e5);
  return d<=0?'today':d===1?'yesterday':d<7?new Date(t).toLocaleDateString('en-US',{weekday:'long'}):new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'});
}
function itemLabel(r,it){ // a step's name: your own progression or song by its name, a loop by its bars, else the exercise's name plus its main choice when the session has it more than once
  const E=exOf(it.ex); if(!E) return '';
  const s=fillSet(it.ex,it.set), own=mineProg(s.prog)||/^song:/.test(s.prog||'')&&LOG.skills[s.prog]?choiceProg(s.prog):'';
  if(E.loop) return s.tab?`Tab: ${s.tab.name||'tab'}`:`Song loop, bars ${s.a}–${s.b}`;
  if(own&&E.rows.some(x=>x.k==='prog')) return own;
  if(own&&s.prog!=='one') return `${E.name} over ${own}`;
  const twice=r.items.filter(x=>x.ex===it.ex).length>1;
  if(!twice||!E.rows.length) return E.name;
  const main=E.rows[0].k==='pos'?'':rowLabel(E.rows[0],s[E.rows[0].k]);
  return main?`${E.name} · ${main}`:E.name;
}
function buildText(s){
  // a setup in words: the chords, how each is played, the technique and where
  const S=/^song:/.test(s.prog||'')&&LOG.skills[s.prog];
  const ov=overList(), ch=s.prog==='one'?`One chord, ${bareRoman((ov[+s.chord||0]||ov[0]).roman)}`:S?esc(S.name):esc(progName(s.prog));
  const play=s.plan==='line'?`scale line, ${patLabel(s.pattern).toLowerCase()}${s.over==='restart'&&s.prog!=='one'?' from each chord':''}`
    :s.plan==='tones'?`chord tones, ${patLabel(s.pattern).toLowerCase()}`:esc(playBits(s,!!S).map(x=>x.replace(/^8ths, /,'')).join(' · ').toLowerCase());
  const tech=isLinePlan(s.plan)&&TECH[s.tech]?` · ${listLabel(TECH_CH,s.tech).toLowerCase()}`:'';
  const where=s.where&&s.where!=='focus'?` · ${listLabel(WHERE,s.where).toLowerCase()}`:s.pos!=null?` · ${+s.pos<0?'whole neck':((positions(s.key??cur.key).find(p=>p.lo===+s.pos)||{label:`frets ${s.pos}–${+s.pos+4}`}).label)}`:'';
  return `${ch} · ${play}${tech}${where}`;
}
function exSummary(E,s){
  if(E.loop) return gpLoopSum(s);
  const key=s.key!=null?`key of ${keyName(s.key)} · `:'', goal=`goal ${s.goal}${pct(E)}`;
  if(E.id==='songs'){const sk=LOG.skills[s.song]; return sk&&!sk.gone?esc(sk.name):songSteps().length?'Your songs, in the order you added them':'Add a song in the Songs tab first';}
  if(isQuiz(E)) return `${rowLabel(E.rows[0],s.quiz)} · ${goal} right`;
  return `${key}${buildText(s)} · ${goal}${+s.timer?` · ${timeLabel(s.timer)} timer`:''}`;
}
// ---- starting and leaving an exercise
function leaveSongFocus(){ // an exercise that isn't a song puts the focus back on the key you had
  if(saved.fmode!=='song') return; saved.fmode='key'; const k=saved.fkey;
  if(k) Object.assign(F,{key:k.key,fam:k.fam,mode:k.mode,pos:k.pos});
  if(songProg(D.prog)) D.prog=k&&k.prog||'pop';
}
const openBox=()=>(cur.pos[0]||{lo:0}).lo; // bluegrass styles play in the lowest box, next to the open strings
function toDrill(){ if(st.mode!=='drill') setMode('drill'); else {st.picking=false; regen();} }
function exStart(o){ // one entry in the browser's history for the whole switch
  const busy=st.navBusy; st.navBusy=true;
  try{exStartNow(o);}finally{st.navBusy=busy;}
  navSync();
}
function applyBuild(s){
  // a setup onto Drill: the chords, how to play each, the pattern, technique and strum, then where on the neck
  D.guide='full';
  if(s.prog==='one'||PROG_BY[s.prog]||mineProg(s.prog)) D.prog=s.prog; else if(!songProg(D.prog)) D.prog='pop';
  D.chord=+s.chord||0; D.plan=PLAY_CH.some(p=>p[0]===s.plan)?s.plan:'both'; D.sbg=s.sbg==='boom'?'boom':''; D.pick=PICK_CH.some(p=>p[0]===s.pick)?s.pick:'arp';
  if(s.pattern) D.pattern=s.pattern;
  if(s.plan==='triads'){if(TSTR.some(x=>x[0]===s.tstr)) D.tstr=s.tstr; if(TINV.some(x=>x[0]===s.tinv)) D.tinv=s.tinv; if(TPLAY.some(x=>x[0]===s.tplay)) D.tplay=s.tplay;}
  D.tech=TECH[s.tech]?s.tech:'any'; D.over=s.over==='restart'?'restart':'through';
  if(s.sub) D.sub=+s.sub; if(s.sev!==undefined) D.sev=!!s.sev; D.resolve=s.resolve==='chord'?'chord':'key';
  if(s.key!=null) F.key=+s.key;
  if(s.fam&&FAMS[s.fam]&&FAMS[s.fam].modes[+s.mode]){F.fam=s.fam; F.mode=+s.mode;}
  refresh();
  if(RPAT[s.rpat]&&!songNow()){R.pat=s.rpat; R.swing=!!RPAT[s.rpat].swing;}
  const w=WHERE.some(x=>x[0]===s.where)?s.where:'focus';
  if(s.pos!=null&&w!=='open'&&w!=='whole') F.pos=+s.pos;
  delete D.bgFrom;
  if(w==='focus'){D.where=F.pos<0?'whole':'focus'; if(F.pos>=0) D.wpos=F.pos;
    if(isBG(D)&&s.pos==null){D.bgFrom=D.where; setWhere('open');}} // a bluegrass style plays in the open position, unless the exercise has its own box
  else setWhere(w);
  refresh();
}
function exStartNow(o){
  const E=exOf(o.ex); if(!E) return;
  const s=fillSet(o.ex,o.set);
  stopMet(); st.paused=false; st.sheet=false; st.picking=false; st.bnew=null; st.edit=null; st.pmenu=null;
  if(st.gp&&st.gp.tab&&!(E.tab&&st.gp.name===tabName(s))) tabPutBack(); // a tab gives the highway back to the song file
  st.ex={rid:o.rid||null,uid:o.uid||null,ex:o.ex,base:s,goal:s.goal};
  if(E.tab||E.loop){saved.timer=+s.timer||0; st.tLeft=null; st.timeUp=0;} // a tab or song loop runs on its own timer too
  if(E.tab){st.gpErr=''; if(tabOpen(s)) gpLoopApply(); else toDrill(); return;}
  if(E.loop){st.gpErr=''; if(gpLoopReady(s)) gpLoopApply(); else toDrill(); return;}
  if(isQuiz(E)){ if(st.mode!==s.quiz) setMode(s.quiz); else render(); return; }
  saved.timer=+s.timer||0; st.tLeft=null; st.timeUp=0; // each exercise runs on its own timer, or none
  if(E.id==='songs'){
    const list=rowChips(E.rows[0],s), id=LOG.skills[s.song]&&!LOG.skills[s.song].gone?s.song:(list[0]||[])[0];
    if(id){setFocusSong(id); setPlay(()=>{D.plan=s.plan||D.plan; D.sbg=s.sbg; D.pick=s.pick;}); toDrill();} else {leaveSongFocus(); refresh(); fillSelects(); toDrill();}
    return;
  }
  const song=/^song:/.test(s.prog)&&LOG.skills[s.prog]&&!LOG.skills[s.prog].gone; // a setup you saved over one of your songs
  if(song) setFocusSong(s.prog); else leaveSongFocus();
  applyBuild(song?{...s,key:null,pos:null}:s);
  st.visible=new Set(cur.allowed); fillSelects(); save();
  toDrill();
}
function exGo(r,i){const it=r&&r.items[i]; if(!it||!exOf(it.ex)) return; saved.rid=r.id; setRun(r,{at:i}); exStart({rid:r.id,uid:it.uid,ex:it.ex,set:it.set});}
function exEnd(){if(st.gp&&st.gp.tab) tabPutBack(); st.ex=null; st.bnew=null; st.edit=null; st.pmenu=null;}
function bchoose(k,v){
  // a chip in the builder: switch that choice and keep playing
  if(k==='quiz'){if(st.mode!==v) setMode(v); return;}
  if(k==='chord'&&D.prog==='one'&&+v===D.chord&&!st.playing){strumNow(); return;} // the chord that's on: hear it
  if(k==='wpos'||k==='ekey'){if(st.edit) editPick(k,v); return;}
  switch(k){
    case 'prog': if(saved.fmode==='song') saved.fmode='key'; D.prog=v; break; // a common progression stays in the song's key
    case 'chord': if(D.prog!=='one'){if(saved.fmode==='song') saved.fmode='key'; D.prog='one';} D.chord=+v; break;
    case 'spart': if(!songProg(D.prog)) return; saved.spart={...(saved.spart||{}),[D.prog]:+v}; break;
    case 'plan': setPlan(v); break;
    case 'pick': setPlay(()=>{D.pick=v;}); break;
    case 'tstr': D.tstr=v; break;
    case 'tinv': D.tinv=v; st.tturn=0; break;
    case 'tplay': D.tplay=v; break;
    case 'lpat': case 'tpat': D.pattern=v; break;
    case 'tech': D.tech=v; break;
    case 'over': D.over=v; break;
    case 'rpat': setStrum(v); keepSongStrum(); break; // a song keeps the pattern you pick for it
    case 'where': setWhere(v); break;
    case 'pos': F.pos=+v; break;
    default: return;
  }
  refresh(); fillSelects(); save(); regen();
}
function bsong(id){ // a song from the Chords row's menu: its key and chords, keeping how you play each chord
  if(!LOG.skills[id]) return;
  const plan=D.plan, sbg=D.sbg, pick=D.pick; setFocusSong(id);
  if(D.plan!==plan){setPlay(()=>{D.plan=plan; D.sbg=sbg; D.pick=pick;}); save(); if(st.mode==='drill') regen(); else render();}
}
function captureBuild(){
  const s={prog:D.prog,chord:D.chord,plan:D.plan,sbg:D.sbg,pick:D.pick,tech:D.tech,over:D.over,where:D.where,sub:D.sub,sev:D.sev,resolve:D.resolve,timer:saved.timer||0};
  if(isLinePlan(D.plan)) s.pattern=D.pattern;
  if(D.plan==='triads') Object.assign(s,{tstr:D.tstr,tinv:D.tinv,tplay:D.tplay});
  if(RPAT[R.pat]&&!songNow()) s.rpat=R.pat;
  return s;
}
function exCapture(){ // the exercise's settings as Drill has them now, to compare with or save to the session
  const E=exOf(st.ex.ex), b=st.ex.base, s={...b,goal:st.ex.goal};
  if(isQuiz(E)){if(st.mode==='name'||st.mode==='find') s.quiz=st.mode; return s;}
  Object.assign(s,captureBuild());
  if(!isLinePlan(D.plan)) s.pattern=b.pattern;
  if(!RPAT[s.rpat]) s.rpat=b.rpat;
  if(songProg(D.prog)&&(E.id==='songs'||!/^song:/.test(b.prog||''))){s.prog=b.prog; if(E.id==='songs') s.song=D.prog;} // the song is the focus's, not the setup's
  s.pos=D.where==='focus'&&b.pos!=null?F.pos:b.pos; // each shape in turn moves every pass; the start stays
  if(D.where==='focus'&&b.where!=='focus'&&b.where) s.pos=F.pos;
  if(D.where==='whole'&&(b.where||'focus')==='focus'&&b.pos==null) s.where=b.where; // following a focus that's the whole neck is still following the focus
  return s;
}
const EX_KEYS=['fam','mode','tstr','tinv','tplay','prog','chord','plan','sbg','pick','pattern','tech','over','rpat','where','pos','sub','sev','resolve','song','quiz','goal','timer'];
function exChange(){ // what's different from the session's settings for this exercise, in words, or ''
  if(!st.ex||!st.ex.rid) return '';
  const E=exOf(st.ex.ex), b=st.ex.base, c=exCapture();
  if(isQuiz(E)) return c.quiz!==b.quiz?`You changed the quiz from ${rowLabel(E.rows[0],b.quiz)}.`:c.goal!==b.goal?`You changed the goal from ${b.goal}%.`:'';
  const ov=overList(), lab={prog:['chords',v=>progName(v)],chord:['the chord',v=>(ov[+v]||ov[0]).name],plan:['how you play each chord',v=>listLabel(PLAY_CH,v)],
    pattern:[D.plan==='tones'?'the chord-tone pattern':'the line',patLabel],over:['how the line meets the changes',v=>listLabel(OVER_CH,v)],tech:['the technique',v=>listLabel(TECH_CH,v)],
    sbg:['the strum',v=>v==='boom'?'Boom-chuck':'a strum pattern'],rpat:['the strum pattern',v=>RPAT[v]?RPAT[v].name:v],pick:['the pick',v=>listLabel(PICK_CH,v)],tstr:['the strings',v=>tSetName(v)],tinv:['the inversion',v=>listLabel(TINV,v)],tplay:['how each triad is played',v=>listLabel(TPLAY,v)],where:['where you play',v=>listLabel(WHERE,v)]};
  const live=k=>k==='chord'?c.prog==='one':k==='pattern'?isLinePlan(c.plan):k==='over'?c.plan==='line'&&c.prog!=='one':k==='tech'?isLinePlan(c.plan)
    :k==='sbg'?strums(c):k==='rpat'?strums(c)&&c.sbg!=='boom'&&!songNow():k==='pick'?picks(c):['tstr','tinv','tplay'].includes(k)?c.plan==='triads':true;
  for(const k of Object.keys(lab)){ if(!live(k)||E.id==='songs'&&k==='prog'||k==='rpat'&&b.rpat==null) continue; // a setup with no strum of its own keeps whatever strum is on
    if(String(c[k]??'')!==String(b[k]??'')) return `You changed ${lab[k][0]} from ${esc(lab[k][1](b[k]))}.`; }
  if(c.goal!==b.goal) return `You changed the goal from ${b.goal}${pct(E)}.`;
  if((+c.timer||0)!==(+b.timer||0)) return `You changed the timer from ${timeLabel(b.timer)}.`;
  if(['pos','sub','sev','resolve'].some(k=>b[k]!==undefined&&b[k]!==null&&String(c[k])!==String(b[k]))) return 'You changed this exercise’s settings.';
  return '';
}
function exSave(){
  const r=st.ex&&LOG.routines[st.ex.rid], it=r&&r.items.find(x=>x.uid===st.ex.uid); if(!it) return;
  const c=exCapture(), set={}; EX_KEYS.forEach(k=>{if(c[k]!==undefined&&c[k]!==null) set[k]=c[k];});
  if(c.key!=null) set.key=c.key; if(st.ex.base.pos==null&&c.pos===st.ex.base.pos) delete set.pos;
  it.set=set; touch(r); st.ex.base=fillSet(it.ex,set);
}
function saveNewEx(name){
  // Save as a new exercise: this setup, under Yours in the library
  name=String(name||'').trim().slice(0,60); if(!name) return false;
  const id=rid('x'), t=now(), set={...captureBuild(),goal:st.ex?st.ex.goal:Math.max(40,Math.min(260,saved.bpm))};
  if(songNow()) set.prog=songNow();
  LOG.exuser[id]={id,name,set,created:t,updated:t}; saveLog(); return id;
}
// ---- the builder: one set of rows for every exercise and for Drill's own tab. Each row folds to show only what's picked.
const exHeadEl=document.getElementById('exhead'), exStripEl=document.getElementById('exstrip');
const BROW={prog:'prog',plan:'plan',rpat:'rpat',tech:'tech',pos:'pos',lpat:'pattern',tpat:'pattern'};
function exRowFor(E,k){ // the exercise's own row behind a builder row, whose chips it picks and counts
  const r=E&&E.rows.find(r=>r.k===BROW[k]); if(!r) return null;
  if(r.k==='pattern'&&!rowAll(r).some(([v])=>(k==='lpat'?LINE_PATS:TONE_PATS).includes(v))) return null;
  return r;
}
const bareRoman=r=>r.replace(/(\(maj7\)|maj7♭5|maj7|7♭5|7|6|sus4|sus2)$/,''); // the numeral alone; the chord name beside it gives the quality
function liveV(){return {tstr:D.tstr,tinv:D.tinv,tplay:D.tplay,prog:D.prog,chord:D.chord,plan:D.plan,sbg:D.sbg,pick:D.pick,pattern:D.pattern,tech:D.tech,over:D.over,rpat:R.pat,where:D.where,pos:F.pos,sev:D.sev};}
function bRows(V,live){
  // the rows a setup shows: V is Drill itself (live) or a setup being customized in the Exercises tab
  const S=live&&songProg(V.prog), sk=S&&LOG.skills[V.prog];
  const parts=S&&sk.parts?sk.parts.map((p,k)=>[String(k),p.name]).filter(([k])=>parseChords(sk.parts[+k].text).chords.length):[];
  // what you play comes first, then what it goes over: one chord, a progression or a song, all in one dropdown
  const rows=[{k:'plan',name:'Play'}];
  if(V.plan==='line') rows.push({k:'lpat',name:'Line',sub:1});
  if(V.plan==='tones') rows.push({k:'tpat',name:'Chord tones',sub:1});
  if(strums(V)||V.plan==='triads'&&V.tplay==='pattern') rows.push({k:'rpat',name:'Strum',sub:1});
  if(isLinePlan(V.plan)||V.plan==='mix') rows.push({k:'tech',name:'Technique',sub:1});
  if(picks(V)) rows.push({k:'pick',name:'Pick',sub:1});
  if(V.plan==='triads'){rows.push({k:'tstr',name:'Strings',sub:1}); rows.push({k:'tinv',name:'Inversion',sub:1});}
  rows.push({k:'prog',name:'Over'});
  if(parts.length>1) rows.push({k:'spart',name:'Part',sub:1,list:[['-1','Whole song'],...parts]});
  rows.push({k:'where',name:'Where'});
  if(V.where==='cycle') rows.push({k:'pos',name:'Shapes, one per pass',sub:1});
  return rows;
}
const boxesOf=(V,live)=>live?cur.pos:positions(V.key!=null?+V.key:cur.key);
function bList(r,V,live){ // a row's chips, as [value, label]
  switch(r.k){
    case 'prog':{const L=PROGS.map(p=>[p[0],p[1]]), sk=!live&&/^song:/.test(V.prog||'')&&LOG.skills[V.prog]; if(!live) mineList().forEach(p=>L.push([p.id,p.name])); return sk?[[V.prog,sk.name],...L]:L;}
    case 'chord': {const other=!live&&V.key!=null&&+V.key!==cur.key; return overList().map((c,i)=>[String(i),other?bareRoman(c.roman):`${c.name} · ${bareRoman(c.roman)}`]);}
    case 'spart': return r.list;
    case 'plan': return PLAY_CH;
    case 'lpat': return LINE_PATS.map(v=>[v,patLabel(v)]);
    case 'tpat': return TONE_PATS.map(v=>[v,patLabel(v)]);
    case 'tech': return TECH_CH;
    case 'rpat':{ // the common patterns and boom-chuck; one picked from the menu joins them. A song shows its own pattern
      if(live&&songNow()) return [[R.pat,R.pat==='custom'?'Your pattern':RPAT[R.pat].name],['boom','Boom-chuck']];
      const L=STRUM_ROW(), x=RPAT[V.rpat]&&!RPAT_DEF.includes(V.rpat)?[V.rpat,rowName(RPAT[V.rpat].name)]:live&&V.rpat==='custom'?['custom','Your pattern']:null;
      if(x) L.splice(L.length-1,0,x); return L;}
    case 'pick': return PICK_CH;
    case 'tstr': return TSTR.map(x=>[x[0],x[1]]);
    case 'tinv': return TINV;
    case 'where': return WHERE;
    case 'pos': return boxesOf(V,live).map(p=>[String(p.lo),p.shape?`${p.shape} shape`:`Frets ${p.lo}–${p.hi}`]);
    case 'song': return [['','The first song'],...songSteps().map(({id,s})=>[id,s.name])];
    case 'quiz': return EX_BY.quiz.rows[0].all();
  }
  return [];
}
function bNow(k,V,live){
  if(k==='rpat') return V.sbg==='boom'?'boom':String(V.rpat);
  if(k==='spart') return String(songProg(D.prog)?songPart(D.prog):-1);
  return String({tstr:V.tstr||'gbe',tinv:V.tinv||'close',prog:V.prog,chord:V.chord,plan:V.plan,pick:V.pick,lpat:V.pattern,tpat:V.pattern,tech:V.tech,where:V.where,pos:V.pos,song:V.song||'',quiz:V.quiz}[k]);
}
function scaleRun(n){const A=[...cur.set].sort((a,b)=>a-b); return Array.from({length:n},(_,i)=>noteName((cur.key+A[i%A.length])%12));}
const PROG_TIP={one:'Stay on a single chord the whole time, picked in the Over row. The easiest way to learn a box.',
 two:'Two chords back and forth, I and IV in a major key: the simplest change to hear and to play over.',
 '145':'I, IV and V in a major key, the three chords of early rock and roll, folk and country.',
 pop:'The four chords behind hundreds of songs, I V vi IV in a major key.',
 sad:'The pop chords starting on vi, so they sound sadder: vi IV I V in a major key.',
 '50s':'The doo-wop changes of 1950s ballads, I vi IV V in a major key.',
 '251':'ii V I in a major key, ii° V i in a minor one: the most common move in jazz, two chords that lead home.',
 flat7:'I ♭VII IV I, a rock sound: the ♭VII chord comes from the Mixolydian mode.',
 epic:'i ♭VI ♭III ♭VII, a minor-key sound from film scores and power ballads.',
 andalusian:'i ♭VII ♭VI V, four chords stepping down, heard in flamenco and many rock songs.',
 blues:'Twelve bars of I, IV and V (i, iv and V in a minor key): the form behind most blues and early rock and roll.'};
const PLAN_TIP={strum:'Strum each chord, in the pattern picked in the Strum row.',both:'A bar of strumming, then a bar picking the same shape. The Strum and Pick rows choose each one, so any strum pairs with any pick.',
 mix:'A bar of strumming, then a bar running up or down the scale from the chord’s root to a note of the next chord, so the run leads into the change.',
 arp:'Hold the chord shape and pick it, in the style picked in the Pick row.',
 triads:'Each chord as a triad: its root, 3rd and 5th, one on each of three neighbouring strings. The Strings and Inversion rows choose where.'};
const TSTR_TIP={gbe:'The top three strings, where most rhythm fills and lead triads sit.',dgb:'The middle strings: a fuller sound that still cuts through.',adg:'Lower and warmer, good for riffs.',ead:'The three lowest strings: deep, close to power chords.'};
const TINV_TIP={root:'The root on the lowest of the three strings.','1st':'The 3rd on the lowest string.','2nd':'The 5th on the lowest string.',
 turn:'Root position, then 1st inversion, then 2nd, one each time through, moving up the neck.',close:'Each chord takes the triad nearest to the one before it, so your hand moves as little as possible.'};
const PICK_TIP={arp:'Pick the chord’s notes one string at a time, low to high and back down.',roll:'Bluegrass crosspicking. Roll across three strings with strict alternate picking, in groups of 3, 3 and 2, so it sounds like a banjo roll.',
 thumb:'Travis picking. Your thumb swaps between two bass notes on every beat while your fingers pick the high strings in between.'};
const BOOM_TIP='Bluegrass rhythm. A bass note on beats 1 and 3, a short strum of the high strings on 2 and 4, and the bass walks into each new chord.';
const LINE_TIP={updown:'Every note of the scale in this box, from the root to the highest note, down to the lowest, and back to the root.',
 thirds:'Play a note, skip the next one, then step back to the note you skipped and skip again. You hear pairs a 3rd apart, the sound chords are made of.',
 g3:'Three scale notes in a row, then start again one note higher.',g4:'Four scale notes in a row, then start again one note higher.',
 strings:'The notes on two neighbouring strings only, down and back up, then the next pair over. Each part of the box sticks on its own.',
 arp:'Only the chord’s notes, one at a time, up and down the box.',
 enclose:'Sneak up on each chord note: play the scale note just above it, then the one just below, then land on it.',
 walk:'A new made-up line every pass. Any scale note can pass by, but every beat lands on a note of the chord. The closest thing here to improvising.'};
const TECH_TIP={any:'Pick however feels natural.',
 altpick:'Down, up, down, up, with no exceptions, even when you change strings. In 8ths that’s down on the beat, up on the “and”; in 16ths down on 1 and &, up on e and a; in quarter notes down on 1 and 3, up on 2 and 4; in triplets the stroke flips each beat: 1↓ trip↑ let↓, 2↑ trip↓ let↑. It builds speed and even timing, and it’s the core of bluegrass flatpicking.',
 slurs:'Pick only the first of each pair of notes on a string. Going up, hammer a finger down for the next note (h). Coming down, pull it off (p).'};
const WHERE_TIP={focus:'Use the position picked in the bar at the top.',open:'The first few frets, using open strings, where the first chords you learned live.',
 cycle:'One pass in each CAGED shape, moving up the neck. CAGED names the shapes of the C, A, G, E and D chords, which fit together to cover the neck.',
 whole:'One run through every shape, low to high.'};
function bTip(k,v,l,done,goal){
  // what a chip does, in plain words, with the notes it starts on in this key when that helps
  const ex=t=>`<span class="tex">${t}</span>`, key=keyName(), ok=done?` ✓ Clean at ${goal} bpm or better.`:'';
  const first=cur.prog?cur.prog[0].ch:cur.chord, names=c=>chordSpell(c).map(x=>x.name);
  let t='';
  if(k==='prog'&&mineProg(v)){const M=mineProg(v); t=`your own progression${M.from&&PROG_BY[M.from]?`, started from ${esc(PROG_BY[M.from].name)}`:''}. Each bar plays the shape you built, and moves with the key.`+ex(`In ${key}: ${progNames(followKey(),v).map(esc).join(' ')}${M.bars.length<=8?` (${progRomans(v).join(' ')})`:''}`);}
  else if(k==='prog'){const P=PROG_BY[v]; t=`${PROG_TIP[v]||''}`+(v==='one'?'':ex(`In ${key}: ${progNames(followKey(),v).join(' ')}${P.degs.length<=8?` (${progRomans(v).join(' ')})`:''}`));}
  else if(k==='chord'){const ov=overList(), c=ov[+v]; t=`is built from ${formulaText(c)}. Roman numerals count chords up the key: I is built on its 1st note, V on its 5th. Capitals are major chords, small letters minor; ° marks a diminished chord and + an augmented one.`
    +(ov.length===7?ex(`In ${key}: ${[0,1,4].map(i=>`${ov[i].roman.replace(/[^iIvV°+♭♯]/g,'')} is ${ov[i].name}`).join(', ')}`):'')+(+v===D.chord&&!st.playing?' Click again to hear it.':'');}
  else if(k==='spart') t=v==='-1'?'Every part of the song, one after another.':'Only this part, so you can work on it on its own.';
  else if(k==='plan') t=v==='line'?(D.prog==='one'?'Play a scale pattern, chosen in the Line row, over the chord.':'Play a scale pattern, chosen in the Line row, while the chords change underneath.')
    :v==='tones'?(D.prog==='one'?'Play only the notes of the chord, one at a time, in the pattern chosen in the Chord tones row.':'Play only the notes of whichever chord is sounding, so your line changes with each chord.')
    :PLAN_TIP[v];
  else if(k==='lpat'){const N=scaleRun(12), seven=cur.set.size===7;
    t=v==='thirds'&&!seven?PAT_TIP.thirdsX:LINE_TIP[v];
    const e={updown:N.slice(0,10).join(' ')+'…',thirds:[0,1,2,3].map(i=>`${N[i]} ${N[i+2]}`).join(', ')+'…',g3:[0,1,2].map(i=>N.slice(i,i+3).join(' ')).join(', ')+'…',g4:[0,1,2].map(i=>N.slice(i,i+4).join(' ')).join(', ')+'…'}[v];
    if(e) t+=ex(e);}
  else if(k==='tpat'){t=LINE_TIP[v]; const n=names(first);
    if(v==='arp') t+=ex(`Over ${esc(first.name)}: ${n.join(' ')} ${n.join(' ')}…`);
    if(v==='enclose'&&n[1]){const A=[...cur.set].sort((a,b)=>a-b), tp=(first.root+first.rel[1])%12, iv=(tp-cur.key+12)%12,
      up=A.find(x=>x>iv)??A[0]+12, dn=[...A].reverse().find(x=>x<iv)??A[A.length-1]-12;
      t+=ex(`To land on ${n[1]}: ${noteName((cur.key+up)%12)}, ${noteName((cur.key+dn+12)%12)}, ${n[1]}`);}}
  else if(k==='tech') t=TECH_TIP[v];
  else if(k==='over') t=v==='restart'?'Start the pattern again from each new chord’s root. It’s easier to hear each chord change.':'One long pass of the pattern while the chords go round underneath. It sounds the most like a solo.';
  else if(k==='rpat'){
    if(v==='boom') t=BOOM_TIP+ex('Boom, chuck, boom, chuck');
    else{const P=v==='custom'?(R.pat==='custom'?curPat():{...R.custom,id:'custom'}):RPAT[v], sw=v==='custom'||v===R.pat?!!R.swing:!!P.swing; t=`${v==='custom'?'The pattern you make by clicking the steps in the strum card. ':''}${counting(P)}. A number is a strum on the beat${P.res===16?(sw?', e, & and a split the beat, shuffled: the e lands late, two thirds of the way from the beat to the &, and the a two thirds of the way from the & to the next beat':', e, & and a split the beat in four'):(sw?', & is the strum between beats, shuffled: it lands late, two thirds of the way to the next beat':', & is the strum halfway to the next beat')}, and a count in brackets is a miss: the hand keeps moving but skips the strings.${songNow()?' It’s saved with the song.':''}`;}}
  else if(k==='pick') t=PICK_TIP[v];
  else if(k==='tstr') t=TSTR_TIP[v];
  else if(k==='tinv'){t=TINV_TIP[v]; const c=cur.prog?cur.prog[0].ch:cur.chord, x=['root','1st','2nd'].includes(v)?triadPick(c,null,{inv:v}):null;
    if(x) t+=ex(`${esc(c.name)} on ${tSetName(D.tstr)}: ${fretText(x.frets)}`);}
  else if(k==='where') t=WHERE_TIP[v]+(v==='cycle'&&cur.pos.some(p=>p.shape)?ex(`In ${key}: ${cur.pos.map(p=>p.shape+' shape').join(', ')}`):'');
  else if(k==='pos'){const p=cur.pos.find(p=>p.lo===+v); t=`${p?`frets ${p.lo}–${p.hi}`:''}: the pass in this shape.${+v===F.pos?' It’s the one playing now.':' Click to jump to it.'}`;}
  return `<b>${l}</b>${k==='chord'||k==='pos'?'':':'} ${t}${ok}`;
}
function pill(c,m,label,pressed,groups,tip,cols){
  // a dropdown pill and its menu: a long list (every strum pattern, the boxes, the keys) behind one chip that shows the pick
  const id=(c.live?'':'e-')+m, open=st.pmenu===id;
  const menu=open?`<div class="smenu${cols?' cols2':''}" role="menu" aria-label="${esc(label)}">${groups.map(([g,list])=>`<div class="mg">${g?`<small>${g}</small>`:''}${list.map(([v,l,row,on,t])=>`<button class="mi" role="menuitemradio" data-act="${c.act}" data-row="${row}" data-v="${esc(v)}" aria-checked="${!!on}" data-tip="${esc(t)}">${esc(l)}</button>`).join('')}</div>`).join('')}</div>`:'';
  return `<span class="spick"><button class="chip songpick" data-act="pmenu" data-m="${id}" aria-haspopup="menu" aria-expanded="${open}" aria-pressed="${!!pressed}" data-tip="${esc(tip)}">${esc(label)} ▾</button></span>${menu}`;
}
function rowsHTML(c){
  // the builder's rows, one dropdown each. c.V is the setup they show, c.live says it's Drill's own, c.act is what an option does,
  // c.E and c.s give an exercise's ✓, c.edit is Customize, where Follow the focus can pin a box (c.pin)
  const {V,live,act}=c, S=live&&songProg(D.prog);
  return (c.rows||bRows(V,live)).map(r=>{
    const now=bNow(r.k,V,live);
    let list=bList(r,V,live);
    if(r.k==='prog'&&S) list=list.filter(([v])=>v!==D.prog);
    if(r.k==='where'&&c.edit) list=list.filter(([v])=>v!=='focus');
    const seg=r.k==='lpat'&&V.prog!=='one'?`<div class="swrow"><span class="lab">Over the changes</span><div class="seg" role="group" aria-label="Over the changes">${OVER_CH.map(([v,l])=>`<button data-act="${act}" data-row="over" data-v="${v}" aria-pressed="${V.over===v}" data-tip="${esc(bTip('over',v,l))}">${l}</button>`).join('')}</div></div>`:'';
    const sev=r.k==='prog'&&V.plan!=='triads'&&!mineProg(V.prog)&&(!live||cur.set.size===7||D.line==='prog'&&cur.prog)?`<span class="swl">Add 7ths<button class="sw sm" data-act="${live?'sev':act}" data-row="sev" aria-pressed="${!!V.sev}" aria-label="Add 7ths" data-tip="<b>Add 7ths</b>: play 4-note 7th chords, like Am7 and Gmaj7, instead of 3-note triads."></button></span>`:'';
    const {groups,pick}=rowOptions(c,r,now,list), ctl=wide?rowMenu(c,r,groups,pick):rowSelect(r,groups,pick);
    return `<div class="brow drop${r.sub?' sub':''} rel" role="group" aria-label="${r.name}">${ctl}${sev||seg?`<div class="dx">${sev}${seg}</div>`:''}</div>`;
  }).join('');
}
function rowOptions(c,r,now,list){
  // a row's choices, grouped: its own list plus your songs, every strum pattern, or a box to pin. Each keeps its tooltip and ✓
  const {V,live,act,E,s}=c, xr=exRowFor(E,r.k);
  const o=(v,l,on,tip,a=act,row=r.k,id='',cls='')=>({v,l,on,tip,a,row,id,cls});
  const mk=(v,l)=>{const done=!!xr&&!!s&&chipDone(E,xr.k,v,s.goal,s); return o(v,l+(done?' ✓':''),v===now,bTip(r.k,v,esc(l),done,s&&s.goal));};
  let mine=list.map(([v,l])=>mk(v,l));
  let groups=[['',mine]];
  const one=r.k==='prog'?bList({k:'chord'},V,live).map(([v,l])=>({...o(v,l,V.prog==='one'&&String(V.chord)===v,bTip('chord',v,esc(l)),act,'chord'),face:`${l}, one chord`})):null;
  if(one){mine=mine.filter(x=>x.v!=='one'); groups=[['One chord',one],['Progressions',mine]];}
  const yours=r.k==='prog'&&(live||act==='echip')?[...(live&&st.sketch?[o('mine-sketch','Sketch (not saved)',D.prog==='mine-sketch','<b>Your sketch</b>: the chords you sketched, not saved yet. Edit it to save it under Yours.')]:[]),...mineList().map(p=>mk(p.id,p.name)),o('','+ Sketch a progression…',false,'<b>Sketch a progression</b>: type chords or start from any progression, hear them loop, then play them here or save them.','cpnew',r.k,live?'drill':'cedit','add')]:null;
  if(r.k==='prog'&&!live&&yours) groups=[['One chord',one],['Progressions',mine.filter(x=>!mineProg(x.v))],['Your progressions',yours]];
  if(r.k==='prog'&&live) groups=[['One chord',one],['Progressions',mine],['Your progressions',yours],['Your songs',[...songSteps().map(({id,s:k})=>o('',k.name+(k.artist?` · ${k.artist}`:''),id===D.prog,`<b>${esc(k.name)}</b>: play over its chords, in its key.`,'bsongpick',r.k,id)),
    o('','+ Add a song in the Songs tab',false,'Add a song you’re learning, with its chords, in the Songs tab.','songform',r.k,'','add')]]];
  if(r.k==='rpat'){
    groups=[...RPATS.map(([g,L])=>[g,L.map(p=>mk(p[0],p[1]))]),['Bluegrass',[mk('boom','Boom-chuck')]],...(live?[['Your own',[mk('custom','Your pattern')]]]:[])];
    const seen=new Set(groups.flatMap(g=>g[1].map(x=>x.v))), miss=mine.filter(x=>!seen.has(x.v)); if(miss.length) groups.unshift(['',miss]);
    groups.forEach(g=>g[1].forEach(x=>{const P=x.v==='custom'?(live?curPat():null):RPAT[x.v], a=strumArrows(P); if(a){x.face=a; x.arr=a;}}));}
  if(r.k==='where'&&c.edit){const on=x=>V.where==='focus'&&String(c.pin??'')===x;
    groups=[['Follow the focus',[o('','Follow the focus',on(''),'<b>Follow the focus</b>: use whatever box is picked in the bar at the top.',act,'wpos'),
      ...boxesOf(V,live).map(p=>o(String(p.lo),p.label,on(String(p.lo)),`<b>${esc(p.label)}</b>: always start ${esc(E?E.name:'it')} in this box.`,act,'wpos'))]],['Somewhere else',mine]];}
  if(r.k==='plan'&&live){ // a Guitar Pro file plays from here too: open one, or swap back to the one that's open
    const F_=st.gp&&st.gp.song, on=gpView(); if(on) groups.forEach(g=>g[1].forEach(x=>x.on=false));
    groups.push(['From a file',[o('',F_?`Guitar Pro file: ${F_.title||st.gp.name}`:'Guitar Pro file…',on,F_?`<b>Guitar Pro file</b>: back to ${esc(st.gp.name)} on the note highway, where you left it.`:'<b>Guitar Pro file</b>: open a Guitar Pro file (.gp3, .gp4, .gp5, .gpx or .gp) from this computer and play along with its notes on a scrolling highway. It’s read here and never uploaded; this browser keeps it until you close it.','gpopen',r.k,'','add')]]);}
  const every=groups.flatMap(g=>g[1]);
  return {groups,pick:every.find(x=>x.on)||every[0]};
}
function rowSelect(r,groups,pick){ // a phone gets the native dropdown, which is easiest to use by touch
  const opt=x=>`<option data-act="${x.a}" data-row="${x.row}" data-v="${esc(x.v)}"${x.id?` data-id="${esc(x.id)}"`:''}${x===pick?' selected':''}>${esc(x.l)}${x.arr?'  '+esc(x.arr):''}</option>`;
  const opts=groups.map(([g,L])=>g?`<optgroup label="${esc(g)}">${L.map(opt).join('')}</optgroup>`:L.map(opt).join('')).join('');
  return `<label class="dl"><span class="blab">${r.name}</span><select class="bsel" data-row="${r.k}" aria-label="${r.name}" data-tip="${esc(pick?pick.tip:r.name)}">${opts}</select></label>`;
}
function rowMenu(c,r,groups,pick){
  // a desktop dropdown opens a menu of its own, so every choice keeps its tooltip while you look through them
  const id=(c.live?'':'e-')+r.k, open=st.pmenu===id, n=groups.reduce((a,g)=>a+g[1].length,0);
  const item=x=>`<button class="mi${x.cls?' '+x.cls:''}" role="menuitemradio" data-act="${x.a}" data-row="${x.row}" data-v="${esc(x.v)}"${x.id?` data-id="${esc(x.id)}"`:''} aria-checked="${x===pick}" data-tip="${esc(x.tip)}">${esc(x.l)}${x.arr?`<span class="marr">${esc(x.arr)}</span>`:''}</button>`;
  const menu=`<div class="smenu${n>12?' cols2':''}${r.k==='rpat'?' arrw':''}" role="menu" aria-label="${r.name}"${open?'':' hidden'}>${groups.map(([g,L])=>`<div class="mg">${g?`<small>${esc(g)}</small>`:''}${L.map(item).join('')}</div>`).join('')}</div>`;
  return `<div class="dl"><span class="blab">${r.name}</span><button class="dd" data-act="pmenu" data-m="${id}" aria-haspopup="menu" aria-expanded="${open}" aria-label="${r.name}: ${esc(pick?pick.face||pick.l:'')}" data-tip="${esc(pick?pick.tip:r.name)}">${esc(pick?pick.face||pick.l:'')}</button></div>${menu}`;
}
function dropPick(sel){ // a dropdown's option does what its chip would: hand it to the click handler, then keep focus on the dropdown
  const o=sel.selectedOptions[0]; if(!o) return;
  const b=document.createElement('button'), row=sel.dataset.row, inEx=!!sel.closest('#exhead'); Object.assign(b.dataset,o.dataset);
  onClick({target:b});
  const n=(inEx?exHeadEl:document).querySelector(`select.bsel[data-row="${row}"]`); if(n) n.focus({preventScroll:true});
}
function keyLine(c,key){
  const on=x=>String(key??'')===x;
  return `<div class="eline rel"><span class="lab">Key</span>${pill(c,'key',key==null?'Follow the focus':keyName(+key),key!=null,
    [['',[['','Follow the focus','ekey',on(''),'Play in the key picked in the bar at the top.']]],['',KEY_OPTS.map((n,i)=>[String(i),n,'ekey',on(String(i)),`Always play this exercise in ${n}.`])]],
    '<b>Key</b>: follow the key in the bar at the top, or always play this exercise in one key.',true)}</div>`;
}
function goalLine(E,goal,act,save,cancel,saveLabel,saveTip,tm){ // tm: the exercise's timer pick, when it plays on a beat
  const q=isQuiz(E), g=E.id==='songs'?`<span class="hint">Goal: each song’s own tempo</span>`
    :`<span class="gstep"><button data-act="${act}" data-v="-5" aria-label="Lower the goal" data-tip="Lower the goal by 5${q?' percent':' bpm'}.">−</button><b>goal ${goal}${q?'%':' bpm'}</b><button data-act="${act}" data-v="5" aria-label="Raise the goal" data-tip="Raise the goal by 5${q?' percent':' bpm'}.">+</button></span>`;
  return `<div class="eline"><span class="lab">Goal</span>${g}${tm||''}<span class="sp"></span><button class="btn" data-act="${cancel}" data-tip="Put everything back the way it was.">Cancel</button><button class="btn primary" data-act="${save}" data-tip="${esc(saveTip)}">${saveLabel}</button></div>`;
}
function editWhere(E,rid,uid){ // whose settings Customize changes
  const r=rid&&LOG.routines[rid];
  return r?{lab:`for ${esc(r.name)}, exercise ${r.items.findIndex(x=>x.uid===uid)+1}`,save:`Save to ${esc(r.name)}`,tip:`Keep these settings for this exercise in ${esc(r.name)}.`}
    :E.user?{lab:'',save:'Save',tip:`Save ${esc(E.name)}.`}:{lab:'your default',save:'Save as default',tip:`${esc(E.name)} starts this way when you try it, and when you add it to a session.`};
}
function builderHTML(){
  if(gpLoopS()&&!gpView()) return gpLoopNeedHTML(); // a song loop from a session, without its file
  if(gpView()) return gpLoopHeadHTML()+(st.gp.jam?jmBuilderHTML():st.gp.tab?tabBuilderHTML():gpBuilderHTML()); // a Guitar Pro file has rows of its own; a tab shows itself
  const E=st.ex&&exOf(st.ex.ex), s=E?{...st.ex.base,goal:st.ex.goal}:null;
  const ctx={V:liveV(),live:true,act:'bchip',E,s,fold:true,edit:!!st.edit,pin:st.edit&&st.edit.pos};
  const rows=rowsHTML(ctx);
  const gear=wide?`<button class="icon gear" data-act="sheet" aria-haspopup="dialog" aria-label="More settings" data-tip="More settings: the click, what the neck shows while playing, and the tempo ramp.">⚙</button>`:'';
  const steps=stepCardLeft()?strumCard():''; // on a desktop the strum steps sit under the Strum row
  if(E&&st.edit){ // Customize: the same rows set where the exercise starts, and the neck plays what you pick
    const w=editWhere(E,st.ex.rid,st.ex.uid);
    return `<div class="exh-top"><span class="lab">Customize</span><span class="sp"></span>${gear}</div><div class="exh-title"><b>${esc(E.name)}</b><small>${w.lab}</small></div>
      ${E.user?`<input id="edName" class="ename" value="${esc(st.edit.name)}" maxlength="60" aria-label="Name" data-tip="The exercise’s name, under Yours in the Exercises tab.">`:''}
      <p class="hint">${tapWord()} a chip to start ${esc(E.name)} there. The neck plays what you pick.</p>${rows}
      ${E.id==='songs'?'':keyLine(ctx,st.edit.key)}${goalLine(E,st.ex.goal,'exgoal','edsave','edcancel',w.save,w.tip,timerSel(saved.timer,'data-tm="1"',timerTip(esc(E.name),'you start it')))}`;
  }
  const nw=st.bnew?`<div class="bnew"><input id="bName" value="${esc(st.bnew.name)}" maxlength="60" aria-label="Name for the new exercise"><button class="btn primary" data-act="bnewok" data-tip="Save this setup under Yours in the Exercises tab.">Save</button><button class="btn" data-act="bnewno" data-tip="Don’t save it.">Cancel</button></div>`
    :`<button class="chip" data-act="bnew" data-tip="Keep this setup as an exercise of your own, under Yours in the Exercises tab, to start it again or add it to a session.">Save as a new exercise</button>`;
  const msg=st.bmsg?`<span class="bmsg">${st.bmsg}</span>`:'';
  if(!E) return wide?`${rows}${steps}<div class="bfoot">${nw}${msg}${gear}</div>` // on a phone the whole builder folds away above the neck
    :`<details class="bwrap" data-fold="bshut"${saved.fold.bshut?'':' open'}><summary>What to play <span class="hint">· ${buildText(captureBuild())}</span></summary>${rows}<div class="bfoot">${nw}${msg}</div></details>`;
  const pr=stepProgress(E,E.id==='songs'?s:{...captureBuild(),goal:s.goal}), ch=exChange(), r=st.ex.rid&&LOG.routines[st.ex.rid];
  const goal=E.id==='songs'?`<span class="hint">Goal: each song’s own tempo</span>`
    :`<span class="gstep"><button data-act="exgoal" data-v="-5" aria-label="Lower the goal" data-tip="Lower the goal by 5 bpm.">−</button><b>goal ${s.goal}</b><button data-act="exgoal" data-v="5" aria-label="Raise the goal" data-tip="Raise the goal by 5 bpm.">+</button></span>`;
  const saveRow=ch&&r?`<div class="exsave"><button class="chip" data-act="exsave" data-tip="${esc(`Keep these choices for this exercise in ${r.name}, so it starts this way next time.`)}">Save to session</button><span>${ch} Save keeps it for next time.</span></div>`:'';
  const close=st.ex.rid?'':`<button class="icon sm" data-act="exclose" aria-label="Close the exercise" data-tip="Close the exercise. Drill keeps these settings.">✕</button>`;
  return `<div class="exh-top"><span class="lab">Exercise</span><span class="sp"></span><button class="chip" data-act="excust" data-tip="${esc(custTip(E,r))}">Customize</button>${close}</div>
    <div class="exh-title"><b>${esc(E.name)}</b><small>${pr.text}</small></div>${exTipHTML()}${rows}${steps}
    <div class="exh-goal">${goal}</div>${saveRow}<div class="bfoot">${nw}${msg}${gear}</div>`;
}
function exTipHTML(){ // a tutor session's words for this step: what kind of work, what to focus on, when to move on, and how to use the session
  const r=st.ex&&st.ex.rid&&LOG.routines[st.ex.rid], it=r&&r.items.find(x=>x.uid===st.ex.uid), t=it&&it.tip;
  if(!(t&&(t.focus||t.moveOn))&&!(r&&r.how)) return '';
  return `<div class="extip">${t&&t.kind&&TU_KIND[t.kind]?`<span class="chip sm on">${esc(TU_KIND[t.kind])}</span>`:''}${t&&t.focus?`<p><b>Focus:</b> ${tuText(t.focus)}</p>`:''}${t&&t.moveOn?`<p><b>Move on when:</b> ${tuText(t.moveOn)}</p>`:''}${r.how?fold('exhow','How to use this session',`<p class="hint">${tuText(r.how)}</p>`):''}</div>`;
}
const custTip=(E,r)=>E.user?`Rename ${E.name}, or change where it starts and its goal. The rows switch to editing in place.`
  :`Change where ${E.name} starts and its goal${r?`, for this exercise in ${r.name}`:', as your default'}. The rows switch to editing in place.`;
function exHeadHTML(){ // the interval quiz's panel
  const E=exOf(st.ex.ex), s={...st.ex.base,goal:st.ex.goal}, pr=stepProgress(E,{...s,quiz:st.mode});
  const rows=E.rows.map(r=>{
    const now=String(exNow(E,r.k)), chips=rowAll(r);
    const html=chips.map(([v,l])=>{const done=chipDone(E,r.k,v,s.goal,s);
      return `<button class="chip exc${done?' done':''}" data-act="exchip" data-row="${r.k}" data-v="${esc(v)}" aria-pressed="${v===now}" data-tip="${esc(`<b>${esc(l)}</b>: ${v==='name'?'say which degree the ? note is':'click where a degree sits'}.${done?` ✓ At least ${s.goal}% right in a quiz of 20 or more.`:''}`)}">${esc(l)}</button>`;}).join('');
    return `<div class="exrow" role="group" aria-label="${r.name}"><span class="lab">${r.name}</span><div class="row">${html}</div></div>`;
  }).join('');
  const ch=exChange(), r=st.ex.rid&&LOG.routines[st.ex.rid];
  const saveRow=ch&&r?`<div class="exsave"><button class="chip" data-act="exsave" data-tip="${esc(`Keep these choices for this exercise in ${r.name}, so it starts this way next time.`)}">Save to session</button><span>${ch} Save keeps it for next time.</span></div>`:'';
  if(st.edit){const w=editWhere(E,st.ex.rid,st.ex.uid);
    return `<div class="exh-top"><span class="lab">Customize</span></div><div class="exh-title"><b>${E.name}</b><small>${w.lab}</small></div><p class="hint">${tapWord()} a quiz to start ${E.name} there.</p>${rows}${goalLine(E,st.ex.goal,'exgoal','edsave','edcancel',w.save,w.tip)}`;}
  const close=st.ex.rid?'':`<button class="icon sm" data-act="exclose" aria-label="Close the exercise" data-tip="Close the exercise and go back to the Quiz’s own controls.">✕</button>`;
  return `<div class="exh-top"><span class="lab">Exercise</span><span class="sp"></span><button class="chip" data-act="excust" data-tip="${esc(custTip(E,r))}">Customize</button>${close}</div>
    <div class="exh-title"><b>${E.name}</b><small>${pr.text}</small></div>${rows}
    <div class="exh-goal"><span class="gstep"><button data-act="exgoal" data-v="-5" aria-label="Lower the goal" data-tip="Lower the goal by 5 percent.">−</button><b>goal ${s.goal}%</b><button data-act="exgoal" data-v="5" aria-label="Raise the goal" data-tip="Raise the goal by 5 percent.">+</button></span></div>${saveRow}`;
}
function exStripHTML(){
  const r=LOG.routines[st.ex.rid], run=runOf(r), i=r.items.findIndex(x=>x.uid===st.ex.uid);
  const steps=r.items.map((it,k)=>{if(!exOf(it.ex)) return ''; const done=(run.done||[]).includes(it.uid)&&k!==i;
    return `<button class="exstep${done?' done':''}" data-act="exgo" data-i="${k}"${k===i?' aria-current="step"':''} data-tip="${esc(`${esc(itemLabel(r,it))}: ${exSummary(exOf(it.ex),fillSet(it.ex,it.set))}`)}"><i>${done?'✓':k+1}</i>${esc(itemLabel(r,it))}</button>`;}).join('');
  return `<button class="icon sm" data-act="exprev" aria-label="Previous exercise" data-tip="The previous exercise in ${esc(r.name)}."${i<=0?' disabled':''}>‹</button><b>${esc(r.name)}</b>
    <div class="exsteps">${steps}</div>
    <button class="icon sm" data-act="exnext" aria-label="Next exercise" data-tip="The next exercise in ${esc(r.name)}."${i>=r.items.length-1?' disabled':''}>›</button>
    <button class="chip" data-act="exleave" data-tip="Leave ${esc(r.name)}. Your place is kept, so Resume brings you back here.">Leave session</button>`;
}
function renderEx(){
  if(st.ex){ // a session or exercise that went away, or a mode it doesn't belong in
    const r=st.ex.rid&&LOG.routines[st.ex.rid], gone=st.ex.rid&&(!r||r.gone||!r.items.some(x=>x.uid===st.ex.uid));
    const fits=isQuiz(exOf(st.ex.ex))?st.mode==='name'||st.mode==='find':st.mode==='drill';
    if(gone||!fits&&st.mode!=='practice'&&st.mode!=='songs') st.ex=null;
  }
  const quiz=!!st.ex&&(st.mode==='name'||st.mode==='find')&&isQuiz(exOf(st.ex.ex)), show=st.mode==='drill'&&!picking()||quiz;
  const top=exHeadEl.scrollTop;
  exHeadEl.hidden=!show; exHeadEl.innerHTML=show?(quiz?exHeadHTML():builderHTML()+(lsDrillOn()&&!st.edit?lsPanelHTML():'')):'';
  exHeadEl.classList.toggle('free',show&&!st.ex); exHeadEl.setAttribute('aria-label',st.ex?'Exercise':'What to play'); exHeadEl.scrollTop=top;
  const strip=show&&!!st.ex&&!!st.ex.rid;
  exStripEl.hidden=!strip; exStripEl.innerHTML=strip?exStripHTML():'';
  appEl.classList.toggle('has-ex',show); appEl.classList.toggle('has-strip',strip);
}
// ---- the Exercises tab (Evan approved layout A, 2026-12-14; mockup https://claude.ai/artifact/8LT9VpMCuauqQ8Ha6ok7vj): pick up where
// you stopped and your sessions grouped by song on the left, the open session in the middle (steps under the tutor's kinds, with
// Focus and Move on when), this session's practice and the library, folded as Add an exercise, on the right
const kindLabel=k=>{try{return TU_KIND[k]||'';}catch(e){return '';}}; // the tutor's section comes later in the file
const talkText=t=>{try{return tuText(t);}catch(e){return esc(t);}};
const isSong=id=>!!id&&!!LOG.skills[id]&&LOG.skills[id].kind==='song'&&!LOG.skills[id].gone;
function routineSong(r){ // the song a session is for: the one it was made or set for, else the file its song loop plays, else a song it names
  if(r.song!==undefined) return isSong(r.song)?r.song:null; // '' = set to no song in Edit
  const songs=songSteps(), lc=x=>String(x||'').toLowerCase().trim();
  for(const it of r.items){ const s=it.set||{};
    if(it.ex==='gploop'&&s.file){const m=songs.find(({s:sk})=>sk.gp&&sk.gp.file===s.file); if(m) return m.id;}
    if(isSong(s.prog)) return s.prog; if(it.ex==='songs'&&isSong(s.song)) return s.song; }
  const names=[lc(r.name),...r.items.map(it=>{const M=mineProg((it.set||{}).prog); return M?lc(M.name):'';}).filter(Boolean)];
  const by=test=>songs.filter(({s})=>lc(s.name).length>=3&&names.some(n=>test(n,lc(s.name)))).sort((a,b)=>b.s.name.length-a.s.name.length)[0];
  const m=by((n,x)=>n.startsWith(x))||by((n,x)=>new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`).test(n));
  return m?m.id:null;
}
function shortName(r,sid){ // a session's name without its song's name in front
  const n=sid&&LOG.skills[sid].name, m=n&&r.name.match(new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\s*[:\\-–—·]\\s*(.+)$`,'i'));
  return m?m[1].charAt(0).toUpperCase()+m[1].slice(1):r.name;
}
function stepRun(o,e){ // is this logged run a run of session step o ({it, E, s})
  const s=o.s;
  if(o.E.loop) return s.tab?e.skill.startsWith(`tab:${gpSlug(s.tab.name||'tab')}:`):/^gp:/.test(e.skill)&&!!e.bars&&e.bars[0]===+s.a&&e.bars[1]===+s.b&&e.skill.split(':')[2]===String(s.ti||0);
  if(isQuiz(o.E)) return e.skill==='iv'&&e.q===s.quiz;
  return o.E.id!=='songs'&&!!e.bpm&&setupRun(s,e);
}
function sessRuns(r){ // this session's runs, newest first: tagged with it (from 2026-12-14), else a run of one of its steps since it was made
  const its=r.items.filter(it=>exOf(it.ex)).map(it=>({it,E:exOf(it.ex),s:fillSet(it.ex,it.set)})), out=[];
  LOG.sessions.forEach(x=>x.entries.forEach(e=>{
    const o=e.rid?e.rid===r.id&&(its.find(o=>o.it.uid===e.uid)||{it:null}):e.t>=(r.created||0)&&its.find(o=>stepRun(o,e));
    if(o) out.push({e,it:o.it});}));
  return out.sort((a,b)=>b.e.t-a.e.t);
}
function runRowHTML(r,{e,it}){
  const sp=(a,u)=>a&&a.length?`${a[0]===a[1]?a[1]:`${a[0]}→${a[1]}`}${u}`:'', g=gradeOf(e), gl=(RESULTS.find(x=>x[0]===g)||[])[1];
  const how=e.skill==='iv'?`${e.right} of ${e.asked} right`:e.pct?sp(e.pct,'%'):sp(e.bpm,' bpm');
  return `<li><span><b>${dayText(e.t)}</b> · ${esc(it?itemLabel(r,it):'a step since removed')}</span><span class="exrun-r">${Math.max(1,Math.round((e.secs||0)/60))} min${how?` · ${how}`:''}${gl?` · <b class="${g==='clean'?'ok':''}">${gl}</b>`:''}${e.note?` · <span class="exrun-n">“${esc(e.note)}”</span>`:''}${LS.byE.has(e.id)?` <button class="icon sm" data-act="gplsopen" data-id="${LS.byE.get(e.id)}" aria-label="Play the take" data-tip="Play the take recorded on this run, on the highway with its marks.">▶</button>`:''}</span></li>`;
}
function exItemHTML(r,it,k,next){
  const E=exOf(it.ex); if(!E) return ''; // a saved setup you deleted
  const s=fillSet(it.ex,it.set), pr=stepProgress(E,s), all=pr.done, name=esc(itemLabel(r,it)), t=it.tip||{};
  const mk=all?'<span class="mk ok">✓</span>':next?'<span class="mk">▶</span>':`<span class="mk">${k+1}</span>`;
  if(st.exEdit&&st.cedit&&st.cedit.uid===it.uid) return ceditHTML(r,it,k);
  if(st.exEdit) return `<div class="exi edit" draggable="true" data-i="${k}"><span class="grip" aria-hidden="true">⋮⋮</span>
    <span class="tx"><b>${name}</b>${sumChips(E,s)}<small>${goalText(E,s)}</small></span>
    <span class="row exi-acts"><button class="icon sm" data-act="exup" data-i="${k}" aria-label="Move up" data-tip="Move ${name} up."${k?'':' disabled'}>↑</button><button class="icon sm" data-act="exdown" data-i="${k}" aria-label="Move down" data-tip="Move ${name} down."${k<r.items.length-1?'':' disabled'}>↓</button>
    ${E.loop?'':`<button class="chip" data-act="excusti" data-i="${k}" data-tip="Change where ${name} starts here and its goal. It opens right in the list.">Customize</button>`}<button class="icon sm" data-act="exdel" data-i="${k}" aria-label="Remove" data-tip="Remove ${name} from ${esc(r.name)}. Your progress stays.">✕</button></span></div>`;
  const kd=kindLabel(t.kind);
  return `<div class="exi${next?' next':''}">${mk}<span class="tx">${kd?`<span class="exkind">${kd}</span>`:''}<b>${name}</b>${sumChips(E,s)}<small>${goalText(E,s)}</small>
    ${t.focus?`<small class="extalk"><b>Focus:</b> ${talkText(t.focus)}</small>`:''}${t.moveOn?`<small class="extalk"><b>Move on when:</b> ${talkText(t.moveOn)}</small>`:''}
    <span class="exprog"><span class="bar"><i style="width:${Math.round(pr.frac*100)}%"></i></span><small>${pr.text}</small></span></span>
    <button class="btn" data-act="exitem" data-i="${k}" data-tip="Open ${name} in ${isQuiz(E)?'Quiz':'Drill'}, set up as this session has it.">Start</button></div>`;
}
function exStepsHTML(r,at){ // the steps, each with the tutor's kind (Chords, Lead, Lead over the chords, The song) on it
  return r.items.map((it,k)=>exItemHTML(r,it,k,at===k)).join('');
}
const foldAt=(k,sum,body,open)=>`<details class="fold" data-fold="${k}"${(saved.fold[k]===undefined?open:!saved.fold[k])?' open':''}><summary>${sum}</summary>${body}</details>`; // like fold, but starts shut unless open
function exSessBtn(x,r,sid){
  const run=runOf(x), fin=runDone(x), n=shortName(x,sid);
  return `<button class="exsess-item" data-act="exsel" data-id="${esc(x.id)}" aria-pressed="${!!r&&x.id===r.id}" data-tip="Open ${esc(x.name)}."><b>${esc(n)}</b><small>${x.items.length} step${x.items.length===1?'':'s'} · ${run.t?`${dayText(run.t)} · ${fin?'finished':`stopped at ${(run.at||0)+1}`}`:'not played yet'}</small></button>`;
}
function exGroupsHTML(r){ // your sessions by song, the ones with no song, then the finished ones; a search lists every match instead
  const list=routines(), q=(st.exQ||'').trim().toLowerCase(), song=new Map(list.map(x=>[x.id,routineSong(x)]));
  const sname=x=>song.get(x.id)?LOG.skills[song.get(x.id)].name:'';
  if(q){const hit=list.filter(x=>(x.name+' '+sname(x)).toLowerCase().includes(q));
    return hit.length?hit.map(x=>exSessBtn(x,r,null)).join(''):'<p class="hint">No session matches.</p>';}
  const last=x=>runOf(x).t||x.created||0, groups=new Map(), done=[];
  list.forEach(x=>{if(runDone(x)&&!(r&&x.id===r.id)) {done.push(x); return;} const g=song.get(x.id)||''; if(!groups.has(g)) groups.set(g,[]); groups.get(g).push(x);});
  const order=[...groups.keys()].sort((a,b)=>(!a)-(!b)||Math.max(...groups.get(b).map(last))-Math.max(...groups.get(a).map(last)));
  const grp=(k,label,xs,sid)=>{const t=Math.max(...xs.map(x=>runOf(x).t||0)), has=!!sid&&!!r&&xs.some(x=>x.id===r.id); // only the open session's song starts open
    return foldAt(k,`<b title="${esc(label)}">${esc(label)}</b><small>${xs.length}${t?` · ${dayText(t)}`:''}</small>`,`<div class="exsess-list">${xs.sort((a,b)=>last(b)-last(a)).map(x=>exSessBtn(x,r,sid)).join('')}</div>`,has);};
  return order.map(g=>grp(`exg:${g||'none'}`,g?LOG.skills[g].name:'Not tied to a song',groups.get(g),g||null)).join('')
    +(done.length?grp('exg:done','Finished',done,null):'');
}
function exPageHTML(){
  const list=routines(), r=openRoutine(), today=mins(entriesSince(startOfDay(now())));
  const pick=list.filter(x=>runOf(x).t&&!runDone(x)&&x.items.length&&!(r&&x.id===r.id)).sort((a,b)=>runOf(b).t-runOf(a).t)[0]; // the open session has its own Resume
  const pat=pick?Math.min(runOf(pick).at||0,pick.items.length-1):0;
  const sess=`<section class="exsess">${pick?`<div class="expick"><p class="st-lab">Pick up where you stopped</p><b>${esc(pick.name)}</b>
      <small>${dayText(runOf(pick).t)} · stopped at ${pat+1} of ${pick.items.length}, ${esc(itemLabel(pick,pick.items[pat]))}</small>
      <span><button class="btn primary" data-act="expick" data-id="${esc(pick.id)}" data-tip="Open step ${pat+1} of ${esc(pick.name)}, where you stopped.">▶ Resume at ${pat+1}</button></span></div>`:''}
    <input type="search" class="sl-find" id="exFind" placeholder="Find a session or song (${list.length})" value="${esc(st.exQ||'')}" aria-label="Find a session or song" autocomplete="off">
    <p class="st-lab">Practice sessions, by song</p><div class="exgroups" id="exGroups">${exGroupsHTML(r)}</div>
    <button class="exsess-item add" data-act="exnew" data-tip="Start a new practice session and name it.">+ New session</button>
    <p class="hint">${today} min practiced today. A clean run at the goal tempo counts in every session.</p></section>`;
  let open='';
  if(!r) open=`<section class="exopen"><p class="hint">No practice sessions yet. Make one with + New session, then add exercises from Add an exercise.</p></section>`;
  else if(st.exEdit){
    const sid=routineSong(r);
    open=`<section class="exopen"><div class="exs-head"><span class="st-lab">Edit session</span><span class="sp"></span><button class="btn primary" data-act="exdone" data-tip="Finish editing.">Done</button></div>
      <label class="st-lab" for="exName">Name</label><input id="exName" value="${esc(r.name)}" maxlength="60" aria-label="Session name">
      <label class="st-lab" for="exSong">Song</label><select id="exSong" aria-label="The song this session is for">${[['','No song'],...songSteps().map(({id,s})=>[id,s.name])].map(([v,l])=>`<option value="${esc(v)}"${(sid||'')===v?' selected':''}>${esc(l)}</option>`).join('')}</select>
      <div class="exlist" id="exList">${r.items.map((it,k)=>exItemHTML(r,it,k,false)).join('')||'<p class="hint">No exercises yet. Add some from Add an exercise.</p>'}</div>
      ${st.exUndo&&st.exUndo.rid===r.id&&exOf(st.exUndo.it.ex)?`<p class="hint exundo" role="status">Removed ${exOf(st.exUndo.it.ex).name}. <button class="chip" data-act="exundo" data-tip="Put ${exOf(st.exUndo.it.ex).name} back where it was.">Undo</button></p>`:''}
      <div class="row"><button class="chip" data-act="exdup" data-tip="Make a copy of ${esc(r.name)} with the same exercises and settings.">Duplicate session</button><button class="chip" data-act="exrm" data-tip="Delete ${esc(r.name)}. Your ✓ progress stays.">Delete session</button></div>
      ${st.exConfirm?`<div class="exconfirm" role="alertdialog" aria-label="Delete ${esc(r.name)}"><span><b>Delete ${esc(r.name)}?</b> Your ✓ progress stays.</span><span class="row"><button class="btn" data-act="exrmno" data-tip="Keep the session.">Cancel</button><button class="btn danger" data-act="exrmyes" data-tip="Delete ${esc(r.name)} on every device that syncs.">Delete</button></span></div>`:''}</section>`;
  }else{
    const run=runOf(r), fin=runDone(r), at=Math.min(run.at||0,Math.max(0,r.items.length-1)), started=!!run.t&&!fin, sid=routineSong(r);
    const go=r.items.length?(started?`<button class="btn primary" data-act="exresume" data-tip="Open step ${at+1}, where you stopped.">▶ Resume at ${at+1}</button>`:`<button class="btn primary" data-act="exover" data-tip="Start ${esc(r.name)} from its first step.">▶ Start</button>`):'';
    const when=run.t?`last played ${dayText(run.t)}, ${fin?'finished':`stopped at ${esc(itemLabel(r,r.items[at]||r.items[0]||{ex:'box'}))}`}`:'not played yet';
    const sub=[sid?esc(LOG.skills[sid].name):'',r.from==='tutor'?'from the tutor':'',when].filter(Boolean).join(' · ');
    open=`<section class="exopen"><div class="exs-head"><b>${esc(r.name)}</b><span class="sp"></span><button class="chip" data-act="exedit" data-tip="Rename ${esc(r.name)}, set its song, reorder or remove its steps, and customize each one.">Edit</button>${started?`<button class="btn" data-act="exover" data-tip="Start ${esc(r.name)} again from its first step.">Start over</button>`:''}${go}</div>
      <p class="hint">${sub.charAt(0).toUpperCase()+sub.slice(1)}.${sid?` <button class="chip sm" data-act="exsong" data-id="${esc(sid)}" data-tip="Open ${esc(LOG.skills[sid].name)} in the Songs tab.">Open the song</button>`:''}</p>
      ${r.how?fold('exhow','How to use this session',`<p class="hint">${talkText(r.how)}</p>`):''}
      <p class="hint">Exercises set to Follow the focus play in the key and position in the bar above.</p>
      <div class="exlist">${exStepsHTML(r,started?at:-1)||'<p class="hint">No exercises yet. Add some from Add an exercise.</p>'}</div></section>`;
  }
  const tile=E=>{
      const inR=!!r&&r.items.some(x=>x.ex===E.id), del=E.user&&st.exDel===E.id;
      const blurb=E.id==='songs'?'<span class="sumc"><span class="chip sm">A song</span><span class="chip sm">Its own strum</span></span>':isQuiz(E)?'<span class="sumc"><span class="chip sm">Name it</span><span class="chip sm">Find it</span></span>':sumChips(E,fillSet(E.id));
      return `<div class="extile${inR?' in':''}" draggable="true" data-ex="${esc(E.id)}"><span class="tx"><span class="et-h"><b>${esc(E.name)}</b>${inR?`<span class="intag">In ${esc(r.name)}</span>`:''}</span>${blurb}</span>
        <span class="et-f"><button class="chip" data-act="extry" data-ex="${esc(E.id)}" data-tip="Try ${esc(E.name)} on its own, outside a session.">Try</button>
        <button class="chip add" data-act="exadd" data-ex="${esc(E.id)}" data-tip="${r?`Add ${esc(E.name)} to the end of ${esc(r.name)}${inR?' again, with its own settings':''}.`:`Start a new session with ${esc(E.name)}.`}">${inR?'+ Add again':'+ Add'}</button>
        ${E.user?`<button class="${del?'btn danger sm':'icon sm'}" data-act="exudel" data-ex="${esc(E.id)}" aria-label="Delete ${esc(E.name)}" data-tip="${del?`Delete ${esc(E.name)} for good, and take it out of every session.`:`Delete ${esc(E.name)}. Click again to confirm.`}">${del?'Delete':'✕'}</button>`:''}</span></div>`;};
  const mine=userExs(), runs=r?sessRuns(r):[];
  const done=r?`<section class="exruns"><p class="st-lab">This session’s practice</p>${runs.length?`<ul class="exrun">${runs.slice(0,8).map(x=>runRowHTML(r,x)).join('')}</ul>${runs.length>8?`<p class="hint">And ${runs.length-8} earlier.</p>`:''}`:'<p class="hint">Nothing played yet. Each run of a step shows up here, from the practice log.</p>'}</section>`:'';
  const lib=`<section class="exlib">${done}${foldAt('exlib',`Add an exercise${r?` <small>to ${esc(r.name)}</small>`:''}`,`<p class="hint">Each one opens the same rows in Drill, set up its way.</p>
    <div class="exgrp">Starting points</div>${EXS.filter(E=>E.grp==='Starting points').map(tile).join('')}
    <div class="exgrp">Yours</div>${mine.length?mine.map(tile).join(''):'<p class="hint">Set Drill up the way you like, then Save as a new exercise, and it shows up here.</p>'}
    <div class="exgrp">Ear</div>${EXS.filter(E=>E.grp==='Ear').map(tile).join('')}
    <button class="chip add" data-act="exbuild" data-tip="Open Drill with its rows, to build a setup and save it as an exercise of your own.">+ Build an exercise</button>`,!r||!r.items.length)}
    <p class="psync lsline"><span class="sval">${token()?({working:'Syncing…',ok:`Synced at ${hhmm(sync.at)}.`,err:'<span style="color:var(--bad)">Sync failed.</span>'}[sync.state]||'Gist sync is on.'):'Sync and backup'}</span><button class="chip" data-act="setopen" data-v="data" data-tip="Gist sync, export and import are in Settings › Sync and storage.">Settings ›</button></p></section>`;
  return `<div class="expage">${sess}<div class="exmain">${open}${lib}</div></div>`;
}
function exNewRoutine(name,items){
  const id=rid('r'), t=now(), r={id,name,created:t,updated:t,items:items||[]};
  LOG.routines[id]=r; saved.rid=id; saveLog(); save(); return r;
}
const newUid=()=>rid('i');
function exMove(r,from,to){
  if(from===to||from<0||to<0||from>=r.items.length||to>r.items.length) return;
  const [it]=r.items.splice(from,1); r.items.splice(to>from?to-1:to,0,it); touch(r);
}
// ---- Customize: where an exercise starts and its goal, for one session item, as your default, or your own setup's.
// In Drill the exercise's own rows switch to editing in place and the neck plays what you pick; Cancel puts Drill back.
// In the Exercises tab a session's exercise opens the same rows right in the list.
function editStart(){
  if(!st.ex) return; const b=st.ex.base, E=exOf(st.ex.ex);
  st.edit={snap:JSON.parse(JSON.stringify({D,F,R,bpm:saved.bpm,timer:saved.timer||0,goal:st.ex.goal,fmode:saved.fmode,fsong:saved.fsong,fkey:saved.fkey,spart:saved.spart,mode:st.mode})),
    key:b.key??null,pos:(b.where||'focus')==='focus'&&b.pos!=null?+b.pos:null,name:E.name};
  st.pmenu=null; st.bnew=null; render();
}
function editCancel(){
  const e=st.edit; if(!e) return; st.edit=null; st.pmenu=null; const o=e.snap;
  [[D,o.D],[F,o.F],[R,o.R]].forEach(([a,b])=>{Object.keys(a).forEach(k=>delete a[k]); Object.assign(a,b);});
  Object.assign(saved,{bpm:o.bpm,timer:o.timer||0,fmode:o.fmode,fsong:o.fsong,fkey:o.fkey,spart:o.spart}); if(st.ex) st.ex.goal=o.goal;
  refresh(); fillSelects(); save();
  if(st.mode!==o.mode) setMode(o.mode); else regen();
}
function editSave(){
  const e=st.edit; if(!e||!st.ex) return; const E=exOf(st.ex.ex), c=exCapture(), set={};
  EX_KEYS.forEach(k=>{if(c[k]!==undefined&&c[k]!==null) set[k]=c[k];});
  if(!isQuiz(E)&&E.id!=='songs'){ // the key and box it's pinned to; each shape in turn starts in the shape playing now
    delete set.pos; if(e.key!=null) set.key=e.key;
    const pos=D.where==='focus'?e.pos:D.where==='cycle'?F.pos:null; if(pos!=null) set.pos=pos;
  }
  st.edit=null; st.pmenu=null;
  const r=st.ex.rid&&LOG.routines[st.ex.rid], it=r&&r.items.find(x=>x.uid===st.ex.uid);
  if(it){it.set=set; touch(r);}
  else if(E.user){const nm=String(e.name||'').replace(/[<>&"]/g,'').trim().slice(0,60); E.user.set=set; if(nm) E.user.name=nm; E.user.updated=now(); saveLog();}
  else{LOG.exprefs[st.ex.ex]={set,updated:now()}; saveLog();}
  st.ex.base=fillSet(st.ex.ex,it?set:null); save(); render();
}
function editPick(k,v){ // the Key and Follow the focus menus in Drill's Customize
  const e=st.edit;
  if(k==='ekey'){e.key=v===''?null:+v; if(e.key!=null) F.key=e.key; refresh();
    if(e.pos!=null&&!cur.pos.some(p=>p.lo===e.pos)) e.pos=null;} // the boxes move with the key
  else{e.pos=v===''?null:+v; if(D.where!=='focus') setWhere('focus'); if(e.pos!=null) F.pos=e.pos;}
  refresh(); fillSelects(); save(); regen();
}
function ceditStart(r,it){
  const d=fillSet(it.ex,it.set);
  if((d.where||'focus')==='focus'&&d.pos!=null&&+d.pos<0){d.where='whole'; d.pos=null;}
  st.cedit={rid:r.id,uid:it.uid,ex:it.ex,d}; st.pmenu=null; render();
}
function cchoose(k,v){
  // a chip in an exercise opened for editing in the Exercises tab: it changes where that exercise starts
  const c=st.cedit; if(!c) return; const d=c.d;
  switch(k){
    case 'prog': d.prog=v; if(v!=='one') d.chord=0; break;
    case 'chord': d.prog='one'; d.chord=+v; break;
    case 'plan': d.plan=v; {const lp=v==='tones'?TONE_PATS:LINE_PATS; if(isLinePlan(v)&&!lp.includes(d.pattern)) d.pattern=lp[0];} break;
    case 'lpat': case 'tpat': d.pattern=v; break;
    case 'tech': d.tech=v; break;
    case 'over': d.over=v; break;
    case 'rpat': if(v==='boom') d.sbg='boom'; else{d.sbg=''; if(RPAT[v]) d.rpat=v;} break;
    case 'pick': d.pick=v; break;
    case 'tstr': d.tstr=v; break;
    case 'tinv': d.tinv=v; break;
    case 'where': d.where=v; if(v!=='cycle') d.pos=null; break;
    case 'wpos': d.where='focus'; d.pos=v===''?null:+v; break;
    case 'pos': d.pos=+v; break;
    case 'ekey': d.key=v===''?null:+v; if(d.pos!=null&&!positions(d.key??cur.key).some(p=>p.lo===+d.pos)) d.pos=null; break;
    case 'sev': d.sev=!d.sev; break;
    case 'song': d.song=v; break;
    case 'quiz': d.quiz=v; break;
    default: return;
  }
  render();
}
function ceditSave(){
  const c=st.cedit, r=c&&LOG.routines[c.rid], it=r&&r.items.find(x=>x.uid===c.uid); st.cedit=null; st.pmenu=null; if(!it){render(); return;}
  const set={}; [...EX_KEYS,'key'].forEach(k=>{const v=c.d[k]; if(v!==undefined&&v!==null&&v!=='') set[k]=v;});
  it.set=set; touch(r); if(st.ex&&st.ex.uid===c.uid) st.ex.base=fillSet(it.ex,set); render();
}
function ceditHTML(r,it,k){
  const c=st.cedit, E=exOf(it.ex), d=c.d, ctx={V:{...d,rpat:d.rpat||R.pat},live:false,act:'echip',E,s:d,edit:true,pin:(d.where||'focus')==='focus'?d.pos:null};
  if(isQuiz(E)) ctx.rows=[{k:'quiz',name:'Quiz'}];
  else if(E.id==='songs') ctx.rows=[{k:'song',name:'Song'},...bRows(ctx.V,false).filter(x=>['plan','rpat','pick'].includes(x.k))];
  return `<div class="exi open" data-i="${k}"><span class="mk">${k+1}</span><div class="tx ed"><div class="exh-title"><b>${esc(E.name)}</b><small>Customize · for ${esc(r.name)}</small></div>
    ${rowsHTML(ctx)}${mineEditBar(d.prog,'cedit')}${isQuiz(E)||E.id==='songs'?'':keyLine(ctx,d.key)}${goalLine(E,d.goal,'ecgoal','ecsave','eccancel','Save',`Keep these settings for ${esc(E.name)} in ${esc(r.name)}.`,isQuiz(E)?'':timerSel(d.timer,'data-ectm="1"',timerTip(esc(E.name),`you reach it in ${esc(r.name)}`)))}</div></div>`;
}
// what an exercise starts with, as the chips it shows in Drill
function playBits(s,song){
  const out=[listLabel(PLAY_CH,s.plan)];
  if(s.plan==='line'){out.push(patLabel(s.pattern)); if(s.over==='restart'&&s.prog!=='one') out.push('From each chord');}
  if(s.plan==='tones') out.push(patLabel(s.pattern));
  if(s.plan==='triads'){out.push(tSetName(s.tstr)); out.push(listLabel(TINV,s.tinv||'close'));}
  if(isLinePlan(s.plan)&&TECH[s.tech]) out.push(listLabel(TECH_CH,s.tech));
  if(strums(s)){if(s.sbg==='boom') out.push('Boom-chuck'); else if(!song&&RPAT[s.rpat]) out.push(rowName(RPAT[s.rpat].name));}
  if(picks(s)&&s.pick!=='arp') out.push(listLabel(PICK_CH,s.pick));
  return out;
}
function sumList(E,s){
  if(E.loop) return gpLoopChips(s);
  if(E.id==='songs'){const sk=LOG.skills[s.song]; return [sk&&!sk.gone?sk.name:'Your songs, in order',...playBits(s,true)];}
  if(isQuiz(E)) return [rowLabel(E.rows[0],s.quiz)];
  const S=/^song:/.test(s.prog||'')&&LOG.skills[s.prog], ov=overList();
  const out=[s.prog==='one'?`One chord, ${bareRoman((ov[+s.chord||0]||ov[0]).roman)}`:S?S.name:progName(s.prog),...playBits(s,!!S)];
  if(s.where&&s.where!=='focus') out.push(listLabel(WHERE,s.where));
  else if(s.pos!=null) out.push(+s.pos<0?'Whole neck':(positions(s.key??cur.key).find(p=>p.lo===+s.pos)||{label:`Frets ${s.pos}–${+s.pos+4}`}).label);
  if(s.key!=null) out.push(`Key of ${keyName(+s.key)}${s.fam&&FAMS[s.fam]&&FAMS[s.fam].modes[+s.mode]?' '+FAMS[s.fam].modes[+s.mode][0].replace(/ \(.*/,''):''}`);
  return out;
}
const sumChips=(E,s)=>`<span class="sumc">${sumList(E,s).map(x=>`<span class="chip sm">${esc(x)}</span>`).join('')}</span>`;
const goalText=(E,s)=>(E.loop?`speed ${s.now||s.from}% now, up to ${s.to}%`:E.id==='songs'?'each song’s own tempo':`goal ${s.goal}${isQuiz(E)?'% right':' bpm'}`)+(!isQuiz(E)&&+s.timer?` · ⏱ ${timeLabel(s.timer)}`:'');
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.spm!=null){st.spm=null; render(); const n=document.querySelector('[data-act=spmenu]'); if(n) n.focus({preventScroll:true});} });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.pmenu){const m=st.pmenu; st.pmenu=null; if(st.mode==='practice') render(); else renderEx();
  const n=document.querySelector(`[data-act="pmenu"][data-m="${m}"]`); if(n) n.focus(); e.stopPropagation();} },true);
document.addEventListener('click',e=>{ if(st.spm!=null&&!e.target.closest('.sbp')){st.spm=null; render();} });
document.addEventListener('click',e=>{ if(st.pmenu&&!e.target.closest('.smenu,[data-act="pmenu"]')&&!e.target.closest('button')){st.pmenu=null; if(st.mode==='practice') render(); else renderEx();} });
exHeadEl.addEventListener('input',e=>{ if(e.target.id==='edName'&&st.edit) st.edit.name=e.target.value; });
exHeadEl.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.id==='bName'){e.preventDefault(); const b=exHeadEl.querySelector('[data-act="bnewok"]'); if(b) b.click();} });
// ---------- songs tab ----------
// A list of your songs, and the open song: its details, its chords split into parts, a voicing for each chord, and its strum pattern.
function songParts(sk){ return sk.parts&&sk.parts.length?sk.parts:[{name:'Verse',text:sk.chordText||''}]; }
// ---------- explore a song ----------
// In Song mode, Explore explains the song: what key it's in, what each chord does there, and what to play over it.
const MODE_COLOR={Dorian:[9,'6'],Phrygian:[1,'♭2'],Lydian:[6,'♯4'],Mixolydian:[10,'♭7'],Aeolian:[8,'♭6'],Locrian:[6,'♭5']}; // the note that gives each mode its sound
function exSong(){
  if(st.mode!=='explore') return null;
  const fs=focusSong(); if(!fs) return null;
  const sk=fs.sk, parts=songParts(sk).map(p=>({name:p.name,chords:parseChords(p.text).chords}));
  if(!parts.some(p=>p.chords.length)&&sk.chords&&sk.chords.length) parts.splice(0,parts.length,{name:'Chords',chords:sk.chords});
  const seq=parts.flatMap(p=>p.chords), names=[...new Set(seq)];
  // a part in a key of its own (a key change fretmap found in the song's file): its chords are numbered in that key
  const mk=(k,m)=>({key:k,minor:m,sp:songSpell({...sk,key:k,minor:m}),scale:m?[0,2,3,5,7,8,10]:MAJ,kname:songKey({...sk,key:k,minor:m})}), k0=mk(sk.key??0,!!sk.minor);
  const kd=sk.gp&&sk.gp.kd&&kdK(sk.gp.kd); parts.forEach(p=>{const x=kd&&kd.secs.find(y=>y.name===p.name); p.k=x&&(x.key!==k0.key||x.minor!==k0.minor)?mk(x.key,x.minor):null;});
  const kOf=n=>{const ks=parts.filter(p=>p.chords.includes(n)).map(p=>p.k); return ks.length&&ks.every(k=>k&&k.key===ks[0].key&&k.minor===ks[0].minor)?ks[0]:k0;}; // only where every use of the chord is in that key
  const sel=names.includes(st.exName)?st.exName:names[0]||null, K=sel?kOf(sel):k0, key=K.key, minor=K.minor, scale=K.scale;
  const c=sel?chordIn(sel,key,letterOf(K.sp(key))):null;
  // the notes to play over the chosen chord: the key, with each chord note from outside it replacing the key's note
  // of the same letter (E in A minor turns G into G♯; B♭ in C turns B into B♭)
  const sp=K.sp, cs=c?chordSpell(c):null, kl=letterOf(sp(key));
  let over=[...scale]; const swaps=[];
  if(c) cs.forEach(x=>{
    const t=(x.p-key+12)%12; if(over.includes(t)) return;
    const y=scale[(letterOf(x.name)-kl+7)%7];
    if(!c.tones.includes(y)){over=over.filter(z=>z!==y); swaps.push([t,y]);}
    over.push(t);
  });
  return {id:fs.id,sk,key,minor,parts,seq,names,scale,sel,c,cs,sp,over,swaps,k0,kOf,kname:K.kname,inSec:K!==k0?parts.filter(p=>p.k&&p.chords.includes(sel)).map(p=>p.name):null};
}
function labIn(iv,S){ // a degree's name in a scale: in a 7-note scale each note takes the next letter, so sharps where it calls for them
  const h=x=>S.has(x);
  if(S.size===7&&h(iv)){
    const i=[...S].sort((a,b)=>a-b).indexOf(iv), y=degSym(iv,i+1);
    if(Math.abs(((iv-MAJ[i])%12+18)%12-6)<=2) return y===IV[iv][0]?IV[iv]:[y,IV_ALT[y]||IV[iv][1]];
  }
  if(iv===6&&!h(5)&&(h(7)||!h(3))) return ['♯4','augmented 4th'];
  if(iv===8&&!h(7)&&h(9)) return ['♯5','augmented 5th'];
  if(iv===3&&h(4)&&!h(2)) return ['♯2','augmented 2nd'];
  return IV[iv];
}
function exOverRel(E){return new Set(E.over.map(t=>(t+E.key-E.c.root+24)%12));}
function exOverMode(E){ // name the notes over an outside chord as a mode of its root, when they make one
  const R=[...exOverRel(E)].sort((a,b)=>a-b).join();
  for(const f of ['major','harm','mel']) for(let i=0;i<7;i++) if(steps7(f,i).join()===R) return FAMS[f].modes[i][0].replace(/ \(.*\)/,'');
  return null;
}
function exNote(E,p){const x=E.cs&&E.cs.find(y=>y.p===p); return x?x.name:E.sp(p);} // chord notes spelled from the chord, the rest from the key
function exDeg(E,p){ // a note's degree name counted from the chosen chord: from its formula when it's a chord note
  const r=(p-E.c.root+12)%12, x=E.cs.find(y=>y.p===p);
  if(!x) return labIn(r,exOverRel(E));
  return x.sym==='R'?IV[0]:[x.sym,x.sym===IV[r][0]?IV[r][1]:IV_ALT[x.sym]||IV[r][1]];
}
function exVoicing(E,n){const own=E.sk.voicings&&E.sk.voicings[n]; return (own&&parseFrets(own))||autoVoicing(n,E.key);}
function exInKey(E,c){return c.tones.every(t=>E.scale.includes(t));}
function exRole(E,c){ // what the chord does in the song's key
  const d=(c.root-E.key+12)%12, home=E.sp(E.key)+(E.minor?'m':''), hm=c.rel.includes(3)&&!c.rel.includes(4);
  if(exInKey(E,c)){
    const sh=c.tones.filter(t=>[0,E.minor?3:4,7].includes(t)).map(t=>E.sp((E.key+t)%12)); // the notes it has in common with the home chord
    const shares=`it shares ${['no notes','one note','two notes','three notes'][sh.length]} with ${home}${sh.length?` (${sh.length>1?sh.slice(0,-1).join(', ')+' and '+sh[sh.length-1]:sh[0]})`:''}`;
    const M={0:'Home. The song rests here, and lines feel finished when they land on its root.',
      2:'Moves away from home, and usually sets up the V chord.',4:`A soft stand-in for home: ${shares}.`,
      5:'Moves away from home: a lift that wants to come back.',7:`The tension chord. It pulls back home to ${home}.`,
      9:`Home's minor cousin: ${shares}, with a sadder sound.`,11:`Tense and unstable. It pulls hard to ${home}.`};
    const m={0:M[0],2:'Tense and unstable. It usually leads to the v or V chord.',3:`The relative major: brighter, and ${shares}.`,
      5:'Moves away from home, darker.',7:`Leans back toward home, ${home}, more gently than a major V.`,
      8:`A lift away from home, and ${shares}.`,10:`One step below home. It rocks back to ${home}.`};
    return (E.minor?m:M)[d];
  }
  const par=E.minor?MAJ:[0,2,3,5,7,8,10];
  if(E.minor&&d===7&&!hm) return `The major V, borrowed from harmonic minor. Its raised note, ${E.sp((E.key+11)%12)}, pulls hard to ${home}.`;
  if(c.tones.every(t=>par.includes(t))) return `Borrowed from ${E.sp(E.key)} ${E.minor?'major':'minor'}, the key with the same root. A common way to add color.`;
  // a secondary dominant is a major triad or dominant 7th (no major 7th) a 5th above a major or minor chord of the key,
  // spelled a 4th up from its root letter: D7 in C is the V of G, but G♭ (whose target would be C♭) is not
  const core=c.rel.slice(0,c.core??c.rel.length), has=x=>core.includes(x), tgt=(d+5)%12;
  const dom=has(4)&&has(7)&&!has(11)&&(has(10)||core.length===3), tn=nm(letterOf(c.name)+3,(c.root+5)%12);
  if(dom&&tgt!==0&&E.scale.includes(tgt)&&E.scale.includes((tgt+7)%12)&&tn===E.sp((E.key+tgt)%12)) return `A secondary dominant: the V of ${tn}, so it pulls toward that chord.`;
  return 'From outside the key. It adds a color the key on its own doesn\'t have.';
}
function exCard(E,side=false){ // side: the card beside the neck on a desktop, with the head every card has and the note you clicked
  const c=E.c, sel=E.sel, key=E.key, kname=E.kname, cn=rootName(c), N=p=>exNote(E,p);
  const pcs=c.rel.map(r=>(c.root+r)%12), outs=c.tones.filter(t=>!E.scale.includes(t));
  const notes=E.cs.map((x,k)=>`<span class="exn${E.scale.includes(c.tones[k])?'':' outk'}" style="--c:${x.sym==='R'?'var(--gold)':COL[c.rel[k]]}"><b>${x.name}</b><small>${x.sym} of ${esc(cn)} · ${E.scale.includes(c.tones[k])?labIn(c.tones[k],new Set(E.scale))[0]+' in key':'outside the key'}</small></span>`).join('');
  let over;
  if(!outs.length){
    const deg=E.scale.indexOf((c.root-key+12)%12), mode=FAMS.major.modes[((E.minor?5:0)+deg)%7][0].replace(/ \(.*\)/,''), col=MODE_COLOR[mode];
    over=`Over it, play the ${kname} scale as usual. Starting from ${cn} it's ${term('mode',cn+' '+mode)}`
      +(col?`, and its ${col[1]} (${E.sp((c.root+col[0])%12)}) is the note that gives that sound.`:'.')
      +` Land on ${pcs.map(N).join(', ')} when the chord changes.`;
  }else{
    const sw=outs.map(t=>{const p=(key+t)%12, w=E.swaps.find(x=>x[0]===t); return w?`${N(p)} instead of ${E.sp((key+w[1])%12)}`:N(p);}), m=exOverMode(E);
    over=`${outs.length===1?'One of its notes is':'Some of its notes are'} outside ${kname}. While it rings, play ${sw.join(' and ')}, and keep the rest of the key`
      +(m?`. That makes ${term('mode',cn+' '+m)}, shown in pearl on the neck.`:'. The pearl dots on the neck show the result.')
      +` Its own notes, ${pcs.map(N).join(', ')}, are the safest landing spots.`;
  }
  const at=E.seq.indexOf(sel), nx=E.seq.slice(at+1).find(n=>n!==sel)||E.seq.find(n=>n!==sel);
  let next='';
  if(nx){
    const C2=chordIn(nx,key,letterOf(E.sp(key))), ns=chordSpell(C2), npcs=ns.map(x=>x.p), keep=pcs.filter(p=>npcs.includes(p)), N2=p=>ns.find(x=>x.p===p).name;
    const moves=pcs.filter(p=>!npcs.includes(p)).map(p=>{let b=null; npcs.forEach(q=>{const dd=((q-p+18)%12)-6; if(!b||Math.abs(dd)<Math.abs(b.d)) b={q,d:dd};}); return b&&Math.abs(b.d)<=2?`${N(p)} to ${N2(b.q)}`:null;}).filter(Boolean);
    next=`<p>Next comes <b>${esc(nx)}</b> (${esc(C2.roman)}). ${keep.length?`They share ${keep.map(N).join(' and ')}, so ${keep.length>1?'those notes':'that note'} can ring across the change`:'They share no notes'}${moves.length?`, and ${moves.join(', ')} ${moves.length>1?'are':'is'} a step away`:''}.</p>`;
  }
  const f=(st.lkFv&&fingPick(c,key))||exVoicing(E,sel), EF=saved.lkFing&&saved.lkFlab; // a shape clicked in the Fingerings row is the one you play
  const from=saved.exlab==='notes'?'':saved.exlab==='key'?`, counted from ${E.sp(key)}`:`, counted from ${cn}`;
  const legend=`<p class="hint">On the neck: colored dots are its notes and pearl dots are the other notes to play over it${from}.${outs.length?' A dashed edge marks a note from outside the key.':''} ${EF?'The shape you play shows which finger frets each note, 1 index to 4 pinky, with its barre; the rest of the chord fades behind it.':'Gold rings are the shape you play.'}</p>`;
  const t=st.exTap, tapped=t==null?`<p class="hint vc-tap">${tapWord()} a note on the neck to see what it is here.</p>`
    :`<p class="xn-pent"><b>${exNote(E,t)}</b> is the ${exDeg(E,t)[1]} of ${esc(sel)}${c.rel.includes((t-c.root+12)%12)?', one of its notes':''}, and ${E.scale.includes((t-E.key+12)%12)?`the ${labIn((t-E.key+12)%12,new Set(E.scale))[1]} of ${kname}`:`outside ${kname}`}.</p>`;
  if(side) return `<div class="xnote ex-side"><div class="vc-head"><b>${esc(sel)}</b><span class="rn">${esc(c.roman)}</span><span>in ${kname} · ${esc(E.sk.name)}</span></div>
    ${E.inSec?`<p class="hint">Played only in ${esc(E.inSec.join(', '))}, where the song changes key to ${kname}, so its numeral counts from there.</p>`:''}${outs.length?'<p class="ex-tag out">Outside the key</p>':''}<p>${exRole(E,c)}${c.bass!==undefined?` ${N(c.bass)} is its lowest note: ${c.rel.slice(0,c.core).includes((c.bass-c.root+12)%12)?`the chord's own ${exDeg(E,c.bass)[1]}, moved to the bottom`:'an extra note under the chord'}.`:''}</p>
    <div class="exns">${notes}</div><p>${over}</p>${next}
    <div class="row ex-play">${f?`<code>${fretText(f)}</code><button class="chip" data-act="exhear">Hear it</button>`:''}</div>${tapped}${fold('vdots','What the neck shows',legend)}</div>`;
  return `<div class="ex-card"><div class="ex-head"><b class="ex-name">${esc(sel)}</b><span class="rn">${esc(c.roman)}</span><span class="ex-tag${outs.length?' out':''}">${outs.length?'Outside the key':'In the key'}</span></div>
    ${E.inSec?`<p class="hint">Played only in ${esc(E.inSec.join(', '))}, where the song changes key to ${kname}, so its numeral counts from there.</p>`:''}<p>${exRole(E,c)}${c.bass!==undefined?` ${N(c.bass)} is its lowest note: ${c.rel.slice(0,c.core).includes((c.bass-c.root+12)%12)?`the chord's own ${exDeg(E,c.bass)[1]}, moved to the bottom`:'an extra note under the chord'}.`:''}</p><div class="exns">${notes}</div><p>${over}</p>${next}
    <div class="row ex-play">${f?`<code>${fretText(f)}</code><button class="btn" data-act="exhear">Hear it</button>`:''}</div>${legend}</div>`;
}
function exploreSongHTML(E){
  const sk=E.sk, K0=E.k0, key=K0.key, kname=songKey(sk);
  if(!E.names.length) return `<p class="hint">${esc(sk.name)} has no chords yet. Add them in the Songs tab, and Explore will show what each one does in ${kname} and what to play over it.</p><div class="actions"><button class="btn" data-act="songopen" data-id="${esc(E.id)}">Open in Songs</button></div>`;
  const pent=(K0.minor?[0,3,5,7,10]:[0,2,4,7,9]).map(x=>K0.sp((key+x)%12)).join(' '), rel=K0.sp((key+(K0.minor?3:9))%12);
  const homeC=E.names.find(n=>chordIn(n,key,letterOf(K0.sp(key))).roman.replace(/[^IViv♭♯]/g,'')===(K0.minor?'i':'I'));
  const cp=sk.capo?`<p class="ex-sum">Played with a capo on fret ${sk.capo}: everything here is in the shapes you play, in ${kname}. It sounds ${sk.capo} half step${sk.capo>1?'s':''} higher, in ${songKey({key:(key+sk.capo)%12,minor:K0.minor})}.</p>`:'';
  const moves=E.parts.filter(p=>p.k&&p.chords.length).map(p=>`${esc(p.name)} changes key to ${p.k.kname}`);
  const sum=`${cp}<p class="ex-sum"><b>${esc(sk.name)}</b> is in <b>${kname}</b>${homeC?`, so ${esc(homeC)} is home`:''}. Over the whole song, play ${kname} pentatonic (${pent}): the same notes as ${rel} ${K0.minor?'major':'minor'} pentatonic${K0.minor?'':', so your minor pentatonic shapes work with '+rel+' as the root'}.${moves.length?` ${moves.join('; ')}: its chords are numbered in that key.`:''}</p>`;
  const cIn=(n,k)=>chordIn(n,k.key,letterOf(k.sp(k.key))), outOf=(c,k)=>!c.tones.every(t=>k.scale.includes(t)); // a chord in the key it's played in
  const chips=E.names.map(n=>{const k=E.kOf(n), c=cIn(n,k), out=outOf(c,k);
    return wide?`<button class="cchip ex-ch ctile${out?' outk':''}" data-act="exch" data-n="${esc(n)}" aria-pressed="${n===E.sel}">${ctileHTML(c,n,exVoicing(E,n),esc(c.roman),out?'<small class="ct-out">Outside the key</small>':'')}</button>`
      :`<button class="cchip ex-ch${out?' outk':''}" data-act="exch" data-n="${esc(n)}" aria-pressed="${n===E.sel}"><b>${esc(n)}</b><small>${esc(c.roman)}${out?' · outside':''}</small></button>`;}).join('');
  const parts=E.parts.filter(p=>p.chords.length).map(p=>`<div class="ex-part"><span class="seglab">${esc(p.name)}</span>${p.k?`<span class="ex-kc">Key change: ${p.k.kname}</span>`:''}<div class="sh-bars ex-bars">${p.chords.map(n=>`<button class="bar" data-act="exch" data-n="${esc(n)}" aria-pressed="${n===E.sel}"><span class="nm">${esc(n)}</span><span class="rn">${esc(cIn(n,p.k||K0).roman)}</span></button>`).join('')}</div></div>`).join('');
  const fs=saved.lkFing&&E.c;
  return `<div class="toolbar"><div class="tl">${seg('Labels','exlab',[['chord','From the chord'],['key','From the key'],['notes','Notes'],['fing','Fingers']],saved.lkFing&&saved.lkFlab?'fing':saved.exlab||'chord')}</div></div>
    <div class="ex-song">${sum}${wide?`<div class="xch"><div class="xch-top"><b>Chords in ${esc(sk.name)}</b></div><div class="cchips ctiles">${chips}</div><p class="hint">Click a chord to hear it and see what it does; the card beside the neck explains it.</p>${exFingHTML(E)}</div>`
      :`<div class="cchips">${chips}</div>${exFingHTML(E)}${exCard(E)}`}<div class="ex-parts">${parts}</div></div>`;
}
function saveParts(id,parts){
  const sk=LOG.skills[id]; if(!sk) return;
  const chords=parts.flatMap(p=>parseChords(p.text).chords);
  const patch={parts:parts.map(p=>({name:String(p.name||'Part').trim().slice(0,40)||'Part',text:String(p.text||'').trim().slice(0,1200),...(p.strum?{strum:p.strum}:{})}))};
  if(chords.length){
    if(!sk.chords||!sk.chords.length){const f=parseChord(chords[0]); patch.key=f.root; patch.minor=f.rel.includes(3)&&!f.rel.includes(4);} // the key starts from the first chord
    patch.chords=chords; patch.chordText=patch.parts.map(p=>p.text).filter(Boolean).join(' | ').slice(0,400);
  }else{delete sk.chords; delete sk.chordText;}
  setSong(id,patch);
}
function songPat(sk){return patOf(sk.strum);}
function setSongStrum(id,strum,k=-1){
  const key=k>=0?`${id}#${k}`:id; writeStrum(key,strum);
  if(strumKey()===key){R.pat=strum.pat; if(strum.custom) R.custom={...strum.custom}; R.swing=!!strum.swing; save();} // Drill is playing this pattern
}
function setPartOwn(id,k,on){ // give a part its own strum pattern, starting from the song's, or go back to the song's
  writeStrum(`${id}#${k}`,on?{...(LOG.skills[id].strum||{pat:'faithful',swing:false})}:null);
  if(songNow()===id){syncStrum(true); save();}
}
function voicingChoices(name,key){
  // a few playable shapes up the neck, from the same search Drill uses for a box
  const c=chordIn(name,key), keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi}, out=[];
  Object.assign(cur,{chord:c,chordPcs:new Set(c.tones.map(t=>(key+t)%12))});
  for(const lo of [0,1,2,3,4,5,6,7,8,9,10]){
    Object.assign(cur,{lo,hi:lo+4}); let v=null; try{v=findVoicing();}catch(e){}
    if(v&&!out.some(o=>fretText(o.frets)===fretText(v.frets))){
      const fr=v.frets.filter(f=>f), low=fr.length?Math.min(...fr):0, open=v.frets.includes(0)&&low<=4;
      out.push({name:open?'Open position':`${/shape/.test(v.name)?v.name:'Shape'}, fret ${low}`,frets:v.frets});
    }
    if(out.length>=4) break;
  }
  Object.assign(cur,keep); return out;
}
function chordChips(sk,k,text){
  const key=sk.key??0, names=[...new Set(parseChords(text).chords)];
  return names.map(n=>{const own=sk.voicings&&sk.voicings[n], f=own?parseFrets(own):autoVoicing(n,key), on=!!(st.vpick&&st.vpick.n===n&&st.vpick.part===k);
    if(wide){const c=chordIn(n,key); return `<button class="cchip ctile${own?' own':''}" data-act="vpick" data-n="${esc(n)}" data-part="${k}" aria-pressed="${on}">${ctileHTML(c,n,f)}</button>`;}
    return `<button class="cchip${own?' own':''}" data-act="vpick" data-n="${esc(n)}" data-part="${k}" aria-pressed="${on}"><b>${esc(n)}</b><small>${f?fretText(f):'no shape'}</small></button>`;}).join('');
}
function vpickHTML(sk,n){
  const key=sk.key??0, c=chordIn(n,key), own=sk.voicings&&sk.voicings[n], ownF=own&&parseFrets(own), list=voicingChoices(n,key);
  if(ownF&&!list.some(v=>fretText(v.frets)===fretText(ownF))) list.push({name:'Yours',frets:ownF});
  const now_=ownF?fretText(ownF):(list[0]?fretText(list[0].frets):'');
  return `<div class="vpop" role="group" aria-label="Voicing for ${esc(n)}"><div class="vp-top"><b>${esc(n)} in this song</b>${own?`<button class="chip" data-act="vclear" data-n="${esc(n)}">Let Fretmap choose</button>`:''}</div>
    <div class="shapes">${list.map(v=>{const t=fretText(v.frets); return `<button class="shape" data-act="vset" data-n="${esc(n)}" data-f="${t}" aria-pressed="${t===now_}" aria-label="${esc(v.name)}, ${t}">${voiceSVG(v,c.root,c)}<code>${t}</code><span>${esc(t===fretText(ownF||[])?'Yours':v.name)}</span></button>`;}).join('')}</div>
    <div class="vp-type"><label class="seglab" for="vType">Or type</label><input id="vType" value="${own?esc(own):''}" placeholder="${now_||'x02220'}" autocomplete="off" spellcheck="false" aria-label="${esc(n)} voicing, ${esc(tunLH())}"><button class="btn" data-act="vtype" data-n="${esc(n)}">Use it</button><button class="btn" data-act="vhear" data-n="${esc(n)}">Hear it</button></div>
    <p class="hint" id="vMsg" role="status">Frets from ${tunLH()}. x mutes a string.</p></div>`;
}
function partGoHTML(id,sk,p,k){ // a part's practice control: Song (its Guitar Pro file) or Drill (its chords with the metronome); a song without a file has only Drill
  const drillTip=`Drill ${esc(p.name)}’s chords to the metronome, to get used to them: in this order, with its repeats and the shapes shown here, one down strum on each beat (quarter notes). Change the Strum row in Drill to play the song’s pattern.`;
  const drill=`data-act="songplay" data-id="${esc(id)}" data-part="${k}" data-how="drill"`;
  if(!sk.gp) return `<button class="chip sb-drill" ${drill} data-tip="${drillTip}">▶ Drill this part</button>`;
  const has=songPartFile(id), open=st.spm===k;
  const menu=open?`<div class="smenu sbmenu" role="menu" aria-label="Practice ${esc(p.name)}">
      <button class="mi" role="menuitem" data-act="songplay" data-id="${esc(id)}" data-part="${k}" data-how="song"${has?'':' disabled'} data-tip="${has?`Open the song’s Guitar Pro file on the note highway, looped on ${esc(p.name)}’s section. If the file has no section that matches this part, Drill plays its chords instead.`:`${esc(sk.gp.file)} isn’t in this browser. Add it again with Add the file… above.`}">Song</button>
      <button class="mi" role="menuitem" ${drill} data-tip="${drillTip}">Drill</button></div>`:'';
  return `<span class="sbp"><button class="chip sb-drill" data-act="spmenu" data-part="${k}" aria-haspopup="menu" aria-expanded="${open}" data-tip="Practice ${esc(p.name)}: Song plays it on the Guitar Pro file, Drill practices its chords with the metronome.">▶ Practice this part ▾</button>${menu}</span>`;
}
function songKeyLine(id,sk){ // what fretmap worked out from the song's file, and the way back to it once you set the key yourself
  const K=kdK(sk.gp.kd), you=sk.keyBy==='you'&&(sk.key!==K.key||!!sk.minor!==K.minor), kc=K.secs.filter(x=>x.key!==(sk.key??0)||x.minor!==!!sk.minor);
  return `<p class="hint se-kd">${you?`You set the key. Fretmap worked out ${esc(keySay(K))} from the file.`:`Key worked out from the file: ${esc(keySay(K))}.`}${kc.length?` Key change${kc.length>1?'s':''}: ${kc.map(x=>`${esc(x.name)} in ${keyText(x.key,x.minor)}`).join('; ')}.`:''}${you?` <button class="chip" data-act="songkeydet" data-id="${esc(id)}" data-tip="Put back the key fretmap worked out from the file.">Use detected (${keyText(K.key,K.minor)})</button>`:''}</p>`;
}
function songEditor(id){
  const sk=LOG.skills[id], parts=songParts(sk), key=sk.key??0, r=sk.rating||0;
  const rate=[1,2,3,4,5].map(x=>`<button data-act="rate" data-id="${esc(id)}" data-v="${x}" aria-pressed="${r>=x}" aria-label="${x} of 5">★</button>`).join('');
  const head=`<div class="se-head">
      <label class="field">Title<input data-sf="name" value="${esc(sk.name)}" autocomplete="off"></label>
      <label class="field">Artist<input data-sf="artist" value="${esc(sk.artist||'')}" autocomplete="off"></label>
      <label class="field grow">Songsterr link<input data-sf="link" inputmode="url" value="${esc(sk.link||'')}" placeholder="https://www.songsterr.com/…" autocomplete="off"></label>
      <button class="btn primary se-go" data-act="songplay" data-id="${esc(id)}">▶ Practice</button><button class="btn se-go" data-act="songexplore" data-id="${esc(id)}" data-tip="See what each chord does in the key, and what to play over it, in Explore.">Explore</button></div>
    <p class="hint bad" id="sfMsg" role="status"></p>
    <div class="se-meta"><label class="field">Key<select data-sf="key">${KEY_OPTS.map((x,i)=>`<option value="${i}"${i===key?' selected':''}>${x}</option>`).join('')}</select></label>
      <label class="field">Tempo (bpm)<input data-sf="tempo" type="number" inputmode="numeric" min="30" max="260" step="1" value="${sk.tempo||''}" placeholder="80" class="tempo-in"></label>
      <label class="field">Capo<select data-sf="capo">${[0,1,2,3,4,5,6,7,8,9].map(i=>`<option value="${i}"${i===(sk.capo||0)?' selected':''}>${i?'Fret '+i:'None'}</option>`).join('')}</select></label>
      <label class="field">Major or minor<select data-sf="minor"><option value="0">Major</option><option value="1"${sk.minor?' selected':''}>Minor</option></select></label>
      <span class="field">How well you play it<span class="stars" role="group" aria-label="How well you play it">${rate}</span></span>
      ${sk.link?`<a class="se-link" href="${esc(sk.link)}" target="_blank" rel="noopener" data-tip="Open the tab in Songsterr">Open in Songsterr ↗</a>`:''}<button class="chip se-del" data-act="songdel" data-id="${esc(id)}" data-tip="Delete ${esc(sk.name)} from your songs. You’re asked first.">Delete song</button></div>
    ${sk.gp&&sk.gp.kd?songKeyLine(id,sk):''}
    ${st.songDel===id?`<div class="exconfirm" role="alertdialog" aria-label="Delete ${esc(sk.name)}"><span><b>Delete ${esc(sk.name)}?</b> Its chords, parts and strum pattern go${sk.gp?', and its Guitar Pro file is removed from this browser':''}. Your practice history stays.</span><span class="row"><button class="btn" data-act="songdelno" data-tip="Keep the song.">Cancel</button><button class="btn danger" data-act="songdelyes" data-id="${esc(id)}" data-tip="Delete ${esc(sk.name)} on every device that syncs.">Delete</button></span></div>`:''}`;
  const G=sk.gp, has=G&&(st.gpFiles||[]).some(f=>f.id===G.id), kb=G&&Math.max(1,Math.round(G.size/1024));
  const fileRow=!G?'':`<div class="gp-file"><span class="gpb">${esc((G.file.match(/\.(gp\d?)$/i)||[,'GP'])[1].toUpperCase())}</span><b>${esc(G.file)}</b><small>${kb} KB · ${has?'kept in this browser':st.gpFiles?'not in this browser: it was added on another device, or removed':''}</small><span class="sp"></span>
      ${has?`<button class="btn primary" data-act="gpplay" data-id="${esc(id)}" data-tip="Open the file on Drill’s note highway.">▶ Play along</button><button class="chip" data-act="gpplayacc" data-id="${esc(id)}" data-tip="Open the file on the highway as a simplified accompaniment to play along with the recording: roots, power chords or strummed chords (pick under Track), at the file’s tempo.">Simplified accompaniment</button>`:''}<button class="chip" data-act="gprepl" data-id="${esc(id)}">${has?'Replace file…':'Add the file…'}</button>${has?`<button class="chip" data-act="gpfdel" data-id="${esc(G.id)}" data-tip="Remove the file from this browser. The song keeps its chords and parts.">Remove file</button>`:''}</div>
    <p class="hint">${[`Tuning ${esc(G.tuning||'standard')}`,G.meters&&G.meters.length?`Time ${esc(G.meters.join(', '))}`:'',G.tempos&&G.tempos.length>1?`Tempo changes ${esc(G.tempos.join(', '))} bpm`:'',G.tracks?`Tracks ${G.tracks.map(t=>esc(t[0]||'Untitled')).join(', ')}`:'',G.album?`Album ${esc(G.album)}`:''].filter(Boolean).join(' · ')}${G.chordsFrom==='notes'&&G.tracks&&G.tracks[G.chordTrack]?`. The chords were worked out from the notes on the ${esc(G.tracks[G.chordTrack][0]||'guitar')} track, so check them against the recording.`:G.chordsFrom==='file'?'. The chords are the file’s own chord names.':G.chordsFrom==='none'?'. The file has no chords fretmap could find: practice it with Play along.':''}</p>`;
  const partsHTML=parts.map((p,k)=>{
    const pc=parseChords(p.text), n=pc.bars.length;
    return `<section class="sbox"><div class="sb-top"><input class="pname" data-part-name="${k}" value="${esc(p.name)}" aria-label="Part name" autocomplete="off"><small id="pbars${k}">${n?`${n} bar${n>1?'s':''}`:'type its chords'}</small>${n?partGoHTML(id,sk,p,k):''}${parts.length>1?`<button class="chip" data-act="partdel" data-part="${k}">Remove</button>`:''}</div>
      <textarea data-part="${k}" rows="2" placeholder="(A, E6, Dmaj7) x2, A, E6, D, A" aria-label="${esc(p.name)} chords, a bar each" spellcheck="false">${esc(p.text)}</textarea>
      <p class="hint bad" id="pbad${k}">${pc.bad.length?`Fretmap can't read ${pc.bad.slice(0,4).map(x=>`“${esc(x)}”`).join(', ')}. Write chords like A, E6, Dmaj7, F#m, Bb7 or C/G.`:''}</p>
      <div class="cchips" id="cchips${k}" role="group" aria-label="Chords in ${esc(p.name)}, tap one to pick its voicing">${chordChips(sk,k,p.text)}</div>
      ${st.vpick&&st.vpick.part===k&&pc.chords.includes(st.vpick.n)?vpickHTML(sk,st.vpick.n):''}
      <div class="row pstrum"><button class="chip tog" data-act="pown" data-part="${k}" aria-pressed="${!!p.strum}">Own strum pattern</button>${p.strum?'':`<small>Uses the song's strum pattern</small>`}</div>
      ${p.strum?strumEditor(p.strum,k):''}</section>`;
  }).join('');
  const strumBox=`<section class="sbox"><div class="sb-top"><b>Strum pattern</b><small>${parts.some(p=>p.strum)?'used for every part without its own':'used for every part whenever you practice this song'}</small></div>
    ${strumEditor(sk.strum,-1)}</section>`;
  const noChords=!parts.some(p=>parseChords(p.text).chords.length);
  const progPick=noChords?`<label class="field se-prog">Until you type chords, practice<select data-sf="prog">${PROGS.map(([pid,name])=>`<option value="${pid}"${pid===sk.prog?' selected':''}>${name}</option>`).join('')}</select></label>`:'';
  return `${head}${fileRow}${partsHTML}<div class="row"><button class="chip" data-act="partadd">+ Add a part</button></div>
    <p class="hint">Each chord is one bar, so write a chord twice to hold it for two bars. Square brackets share a bar: [C G] gives each chord two beats, and [C . . G] gives C three beats and G one. Round brackets with x2 repeat a phrase. Parts play one after another when you practice.</p>${progPick}${strumBox}`;
}
function strumEditor(sp,k){ // pick and edit a strum pattern: the song's (k = -1) or a part's own
  const P=patOf(sp), x=k>=0?` data-sp="${k}"`:'';
  const groups=RPATS.map(([g,list])=>`<optgroup label="${g}">${list.map(o=>`<option value="${o[0]}"${o[0]===P.id?' selected':''}>${o[1]}</option>`).join('')}</optgroup>`).join('')
    +`<optgroup label="Edit the grid to make your own"><option value="custom"${P.id==='custom'?' selected':''}>Your pattern</option></optgroup>`;
  const sw=seg('Grid','sgres',[['8','8ths'],['16','16ths']],String(P.res)).replace(/data-act="sgres"/g,'data-act="sgres"'+x);
  return `<div class="row"><select data-sg="pat"${x} aria-label="${k>=0?'Part':'Song'} strum pattern">${groups}</select>${P.id==='custom'?sw:''}<button class="chip tog" data-act="sgswing"${x} aria-pressed="${P.swing}">Shuffle feel</button></div>
    <div class="rgrid r${P.res}" style="--n:${P.res}">${rgridHTML(P,'sgstep',x)}</div><p class="hint">Count: ${counting(P)}</p>`;
}
function newSongHTML(){
  const any=songSteps().length, pf=st.newSong&&st.prefill||{};
  return `<div class="lg-add"><p class="st-lab">Add a song</p>
    <input id="sgName" placeholder="Song title" aria-label="Song title" value="${esc(pf.name||'')}"><input id="sgArtist" placeholder="Artist" aria-label="Artist" value="${esc(pf.artist||'')}">
    <input id="sgLink" placeholder="Songsterr link (optional)" aria-label="Songsterr link" inputmode="url" value="${esc(pf.link||'')}">
    ${pf.link?`<p class="hint">Find it on <a href="${esc(pf.link)}" target="_blank" rel="noopener">Songsterr</a>, then paste the song's own link above and type its chords below.</p>`:''}
    <label class="st-lab" for="sgChords">Verse chords, a bar each (optional)</label>
    <textarea id="sgChords" rows="2" placeholder="(A, E6, Dmaj7) x2, A, E6, D, A" spellcheck="false"></textarea>
    <div class="actions">${any?'<button class="btn" data-act="songcancel">Cancel</button>':''}<button class="btn primary" data-act="songadd">Add song</button></div>
    <p class="hint" id="sgMsg" role="status" style="color:var(--bad)"></p></div>`;
}
function songsPage(){
  const list=songSteps();
  if(st.song&&!(LOG.skills[st.song]&&!LOG.skills[st.song].gone)) st.song=null;
  if(!st.song&&!st.newSong&&list.length) st.song=list[0].id;
  if(st.gpFiles===undefined) gpFilesLoad();
  const pane=st.songPane==='imp'&&st.imp?gpImpHTML():st.songPane==='files'?gpFilesHTML():st.newSong||!st.song?newSongHTML():songEditor(st.song);
  const nf=(st.gpFiles||[]).length;
  return `<div class="songs${st.gpDrop?' drop-on':''}"><nav class="songlist sl2" aria-label="Your songs">
    <input type="search" class="sl-find" id="slFind" placeholder="Find a song (${list.length})" value="${esc(st.songQ||'')}" aria-label="Find a song" autocomplete="off">
    <div class="sl-wrap"><table class="sl-t"><thead><tr><th>Song</th><th class="c-a">Artist</th><th>Key</th><th class="c-b n">bpm</th><th>File</th></tr></thead><tbody id="slRows">${songRows(list)}</tbody></table></div>
    <div class="sl-acts"><button class="chip" data-act="songform" aria-pressed="${!!(st.newSong&&!st.songPane||!list.length)}">+ Add a song</button><button class="chip" data-act="gpadd" data-tip="Pick one or many Guitar Pro files (.gp3, .gp4, .gp5, .gpx or .gp). Each becomes a song, filled in from the file; the files are kept in this browser, never uploaded."><b>+ Add Guitar Pro files…</b></button>${nf?`<button class="chip" data-act="gpfiles" aria-pressed="${st.songPane==='files'}">Files (${nf})</button>`:''}</div>
    <p class="hint">or drop Guitar Pro files on this tab</p></nav>
    <div class="song-ed">${pane}</div></div>`;
}
function songRows(list){ // a line per song, by title; the search matches title or artist
  const q=(st.songQ||'').trim().toLowerCase(), short=sk=>songKey(sk).replace(' major','').replace(' minor','m');
  const rows=list.slice().sort((a,b)=>a.s.name.localeCompare(b.s.name)).filter(({s})=>!q||`${s.name} ${s.artist||''}`.toLowerCase().includes(q));
  return rows.map(({id,s})=>`<tr class="${id===st.song&&!st.newSong&&!st.songPane?'on':''}${st.gpNew&&st.gpNew.has(id)?' new':''}"><td><button class="sl-b" data-act="songopen" data-id="${esc(id)}" title="${esc(s.name)}">${esc(s.name)}</button></td><td class="c-a m">${esc(s.artist||'')}</td><td${s.gp&&s.gp.kd&&s.keyBy!=='you'?` data-tip="${esc('Worked out from the file: '+keySay(kdK(s.gp.kd)))}"`:''}>${esc(short(s))}${s.gp&&s.gp.kd&&s.keyBy!=='you'&&s.gp.kd.conf==='not sure'?' ?':''}</td><td class="c-b n">${s.tempo||''}</td><td>${s.gp?'<span class="gpb" data-tip="Has a Guitar Pro file">GP</span>':''}</td></tr>`).join('')
    ||`<tr><td colspan="5" class="m">${list.length?'No song matches.':'No songs yet.'}</td></tr>`;
}
function syncHTML(){
  const backup=`<p class="st-lab">Backup</p>
    <div class="actions"><button class="btn" data-act="lgexport">Export file</button><button class="btn" data-act="lgimport">Import file</button></div>
    <input type="file" id="lgFile" accept="application/json,.json" hidden>
    ${st.importMsg?`<p class="hint">${st.importMsg}</p>`:''}`;
  if(!token()) return `<p class="lg-sum">Your log lives in this browser. To share it between your PC and your phone, Fretmap can keep a copy in a private gist on your GitHub account.</p>
    <ol class="lg-steps"><li><a href="https://github.com/settings/tokens/new?scopes=gist&amp;description=Fretmap%20practice%20log" target="_blank" rel="noopener" data-tip="Opens GitHub's new token page with only the gist permission ticked.">Create a GitHub token</a> with only <b>gist</b> ticked, and pick how long it lasts.</li>
      <li>Paste it below and save. Do the same once on each device.</li></ol>
    <div class="drow"><input id="lgToken" type="password" placeholder="Paste the token" aria-label="GitHub token" autocomplete="off"><button class="btn primary" data-act="lgtoken">Save and sync</button></div>
    <p class="hint">The token stays in this browser and only goes to GitHub.</p>${backup}`;
  const state={working:'Syncing…',ok:`Synced at ${hhmm(sync.at)}.`,err:`<span style="color:var(--bad)">${esc(sync.msg)}</span>`}[sync.state]||'Not synced yet on this visit.';
  return `<p class="lg-sum">${state}${LOG.gist?` Your log is in <a href="https://gist.github.com/${esc(LOG.gist.id)}" target="_blank" rel="noopener" data-tip="Your private gist on GitHub">this private gist</a>.`:''}</p>
    <p class="hint">Fretmap syncs when it opens, a few seconds after each run, and when you switch away from it.</p>
    <div class="actions"><button class="btn primary" data-act="lgsync"${sync.busy?' disabled':''}>Sync now</button><button class="btn" data-act="lgforget">Forget token</button></div>${backup}`;
}
const dTally=()=>{const e=lg.cur; if(!e) return ''; const n=e.passes||0; return `<b>${n} pass${n===1?'':'es'}</b> · <span class="rtime">${minSec(Math.max(0,(now()-e.t0)/1000))}</span>`;}; // Drill's run so far, while it plays (the highway shows its stretch the same way)
const cleanChip=()=>canClean()?resultHTML({grade:gradeOf(lg.last),passes:lg.last.passes,secs:lg.last.secs,act:'grade',id:'runres',sug:lsSugD(),note:lg.last.note,nk:'run',tip:v=>v==='clean'?`That run was ${term('clean','clean')}: logged clean at ${lg.last.bpm[1]} bpm. An exercise’s chip gets a ✓ when a run of it is clean at the goal tempo. Shortcut: C.`:v==='mostly'?'Nearly clean: a slip or two. Logged, not counted as clean.':'Not clean yet. Logged, not counted as clean.'}):'';
const RAMPS=[[0,'Off'],[2,'+2 bpm a pass'],[4,'+4 bpm a pass'],[8,'+8 bpm a pass']];
function renderSheet(){
  // what you play: the chord chips for scale lines, or one tile per bar for a progression or song
  const el=sheetEl, show=st.mode==='drill'&&!picking()&&!gpView();
  el.hidden=!show; if(!show){el.innerHTML=''; return;}
  // the builder above picks the chords, how to play each and the pattern; this says what's playing
  if(D.line!=='prog'){
    if(wide){const sn=songNote(); el.hidden=!sn; el.innerHTML=sn; return;} // the chord card below says the rest
    el.innerHTML=`${songNote()}
      <div class="sh-head"><b class="sh-name">${cur.chord.name}</b><span>${cur.chord.roman?cur.chord.roman+' in ':'Over '}${keyName()} ${F.fam==='chrom'?'':esc(modeName())}</span></div>
      ${dotsFold()}`;
    return;
  }
  if(!cur.prog){el.innerHTML=`<p class="hint">Progressions are built from the chords of a 7-note scale. Pick a mode of Major, Harmonic minor, or Melodic minor in the focus settings.</p>`; return;}
  const S=songProg(D.prog), sk=S&&LOG.skills[D.prog], n=cur.nbars;
  const sub=S?`${sk.artist?esc(sk.artist)+' · ':''}${S.part?esc(S.part)+' · ':''}${n} bar${n>1?'s':''}`:`${progRomans(D.prog).join(' ')} · ${n} bar${n>1?'s':''}`;
  const part=p=>p.to-p.from<1?` <span class="bt">${beatsText(p.to-p.from)}</span>`:'';
  const tri=D.plan==='triads', tnm=p=>tri&&p.voicing&&p.voicing.tri?triName(p.ch):p.ch.name;
  const tx=p=>tri&&p.voicing&&p.voicing.tri?`<small class="ct-inv">${INV_NAME[p.voicing.tri.inv]}${p.voicing.tri.shape?`<br>in ${esc(triName(p.ch))}’s ${p.voicing.tri.shape} shape`:''}</small>`:'';
  const tiles=cur.prog.map((p,i)=>`<button class="bar${p.voicing&&p.voicing.own?' own':''}${p.to-p.from<1?' split'+(p.from>0?' cont':''):''}${wide?' ctile':''}" data-pci="${i}" aria-pressed="${i===cur.pci}">${wide
    ?ctileHTML(p.ch,tnm(p),p.voicing?p.voicing.frets:null,p.ch.roman+part(p),p.voicing?tx(p):'<small class="ct-out">Picked: no shape fits here</small>')+(p.from===0?`<span class="bar-ed" data-cpedit="${p.bar}" role="button" aria-label="Edit bar ${p.bar+1}">Edit</span>`:'')
    :`<span class="nm">${esc(tnm(p))}</span><span class="rn">${p.ch.roman}${part(p)}</span><span class="fr${p.voicing&&p.voicing.frets.some(x=>x>9)?' long':''}">${p.voicing?fretText(p.voicing.frets):'picked'}</span>`}</button>`).join('');
  const missing=[...new Set(cur.prog.filter(p=>!p.voicing).map(p=>p.ch.name))];
  const and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'', nm=l=>and(l.map(iv=>noteName((cur.key+iv)%12)));
  const B=cur.borrow, fo=`${keyName()} ${esc(modeName()).replace(/^[A-Z](?=[a-z]+ (pentatonic|blues))/,c=>c.toLowerCase())}`;
  const borrow=[B?`Borrowed from ${B.name}: ${B.out.length?`these chords use ${nm(B.out)}${B.was.length?` where ${fo} has ${nm(B.was)}`:`, which ${fo} doesn’t have`}, so `:''}the neck shows ${B.name}'s notes.`:'',
    cur.cnote,B||cur.cnote?'Dashed dots are outside your focus.':''].filter(Boolean).join(' ');
  const notes=[borrow,missing.length&&D.plan!=='arp'&&!isLinePlan(D.plan)?`No voicing of ${missing.map(esc).join(', ')} fits this box, so ${missing.length===1?'it is':'they are'} picked instead.`:'',
    cur.chords.length!==7&&!S&&!mineProg(D.prog)&&!PROG_FIX[D.prog]?`${esc(modeName())} has too few notes to build these chords, so they come from ${keyName()} ${FAMS.major.modes[TO_DIATONIC[F.fam][F.mode]||0][0]}, the nearest 7-note mode${F.fam==='blues'?' (the blue note sits outside it)':''}.`:''].filter(Boolean).join(' ');
  const title=`<b class="sh-title sh-static">${S?esc(S.name):D.prog==='one'?`${esc(cur.prog[0].ch.name)}, one chord`:esc(progName(D.prog))}</b>`;
  if(S&&wide){el.innerHTML=`${songNote()}${songChartHTML(S)}${notes?`<p class="hint">${notes}</p>`:''}<div id="fkey">${fingOn()?fingKey():''}</div>`; scFit(); return;}
  el.innerHTML=`${songNote()}${tri?triCardsHTML():''}
    <div class="sh-top">${title}<span class="sh-sub">${sub}</span><span class="sh-no" id="barNo">bar ${cur.prog[cur.pci].bar+1} of ${n}</span></div>
    <div class="sh-bars" role="group" aria-label="Bars, one chord each">${tiles}</div>
    ${mineProg(D.prog)?mineEditBar(D.prog,'drill'):`<div class="sh-edit"><button class="chip" data-act="cpedit" data-tip="Change any bar's chord and where it sits on the neck, in a pop-up. Use it to save it as your own.">✎ Edit progression</button><span class="hint">Editing makes it your own, starting from ${S?esc(S.name):D.prog==='one'?esc(cur.prog[0].ch.name):esc(progName(D.prog))}.</span></div>`}
    ${notes?`<p class="hint">${notes}</p>`:''}
    <div id="fkey">${fingOn()?fingKey():''}</div>`;
}
function triNowHTML(){ // triads: the one playing and the one next, with its inversion and frets
  const now=cur.prog[cur.pci], nx=nextProg();
  const card=(lab,p,cls)=>p&&p.voicing&&p.voicing.tri?`<div class="sc-card${cls}"><small>${lab}</small><b>${esc(triName(p.ch))}<i>${esc(bareRoman(p.ch.roman))}</i></b><span>${INV_NAME[p.voicing.tri.inv]}</span><code>${fretText(p.voicing.frets)}</code></div>`:'';
  return card('Now',now,' now')+card('Next',nx,'');
}
function triCardsHTML(){
  // triads: what each inversion choice means, the triad now and next, and whether one box holds them all
  const T=cur.prog.filter(p=>p.voicing&&p.voicing.tri), all=!cur.whole&&T.length===cur.prog.length&&T.every(p=>triadInBox(p.voicing,cur.lo,cur.hi));
  const rows=TINV.map(([v,l])=>`<dt${v===D.tinv?' class="on"':''}>${l}</dt><dd${v===D.tinv?' class="on"':''}>${{root:'R on the lowest string','1st':'3 on the lowest string','2nd':'5 on the lowest string',turn:'Root, 1st, 2nd, up the neck',close:'Nearest triad to the last chord'}[v]}</dd>`).join('');
  return `<div class="tri-inv"><span class="seglab">Inversion choices</span><dl>${rows}</dl></div>
    ${wide?`<div class="sc-now tri-now" id="triNow">${triNowHTML()}</div>`:''}
    ${all?`<p class="hint">All ${T.length===1?'of it fits':`${T.length} fit`} inside the ${esc(cur.posLabel.replace(/, frets.*$/,''))} box.</p>`:''}`;
}
function songChartHTML(S){
  // a song on a desktop: a compact chart, four bars a line, with the chord now and the one next
  const n=cur.nbars, now=cur.prog[cur.pci], partName=S.part||(()=>{const sk=LOG.skills[S.id], P=songParts(sk); return now.part>=0&&P[now.part]?P[now.part].name:'';})();
  const bars=[]; for(let b=0;b<n;b++) bars.push(cur.prog.map((p,i)=>({p,i})).filter(x=>x.p.bar===b));
  // each chord takes the share of the bar it lasts; scFit picks 4, 2 or 1 bars a line so every name shows in full
  const cells=bars.map((L,b)=>`<button class="sc-bar${b===now.bar?' on':''}" data-pci="${L[0].i}" aria-pressed="${b===now.bar}" aria-label="Bar ${b+1}: ${L.map(x=>esc(x.p.ch.name)).join(', ')}"><small aria-hidden="true">${b+1}</small><span class="sc-slots">${L.map(x=>`<span class="sc-s${x.i===cur.pci?' now':''}" data-i="${x.i}" style="flex:${Math.round(((x.p.to??1)-(x.p.from??0))*1000)/1000} 1 0"><b>${esc(x.p.ch.name)}</b><i>${esc(x.p.ch.roman)}</i></span>`).join('')}</span></button>`).join('');
  const nx=nextProg(), card=(lab,p,cls)=>p?`<div class="sc-card${cls}"><small>${lab}</small><b>${esc(p.ch.name)}<i>${esc(p.ch.roman)}</i></b><code>${p.voicing?fretText(p.voicing.frets):'picked'}</code></div>`:'';
  return `<div class="sh-top"><b class="sh-title sh-static">${esc(S.name)}</b>${partName?`<span class="sh-sub">· ${esc(partName)}</span>`:''}<span class="sh-no" id="barNo">bar ${now.bar+1} of ${n}</span></div>
    <div class="sc-chart c4" role="group" aria-label="Bars">${cells}</div>
    <div class="sc-now">${card('Now',now,' now')}${card('Next',nx,'')}</div>
    <div class="sh-edit"><button class="chip" data-act="songedit" data-tip="Change the chords, bars and voicings in a pop-up. They save to the song.">✎ Edit song chords</button><button class="chip" data-act="songexplore" data-id="${esc(S.id)}" data-tip="See what each chord does in the key, and what to play over it, in Explore.">Explain in Explore</button></div>`;
}
function scFit(){ // the song chart: the most bars a line (4, 2 or 1) that shows every bar's chord names in full; at 1, a bar too wide wraps
  const c=document.querySelector('.sc-chart'); if(!c) return;
  c.classList.add('fit'); let n=4;
  for(n of [4,2,1]){ c.style.setProperty('--scc',n); c.classList.remove('c4','c2','c1'); c.classList.add('c'+n);
    if([...c.querySelectorAll('.sc-slots')].every(e=>{const L=e.lastElementChild; return !L||L.getBoundingClientRect().right<=e.getBoundingClientRect().right+.5;})) break; }
  c.classList.remove('fit'); if(scRO&&!c._ro){c._ro=1; scRO.observe(c);}
}
var scRO=window.ResizeObserver?new ResizeObserver(E=>E.forEach(e=>{const c=e.target, w=Math.round(e.contentRect.width); if(c._w!==w){c._w=w; scFit();}})):null; // refit when the column's width changes
function strumOwnerHTML(){
  // where the live pattern is saved: the song, or the part being practiced; a part can take its own pattern here
  const id=songNow(); if(!id) return '';
  const S=songProg(id), k=songPart(id), sk=LOG.skills[id], key=strumKey();
  const own=k>=0?`<button class="chip tog" data-act="spown" aria-pressed="${key!==id}">Own pattern for ${esc(S.part)}</button>`:'';
  const others=k<0&&sk.parts?sk.parts.filter(p=>p.strum).map(p=>esc(p.name)):[];
  return `${own}<span class="saved-with" data-tip="Changes to the strum pattern are kept here, and used whenever you practice it.">Saved with ${key!==id?esc(S.part):esc(S.name)}${others.length?`. ${others.join(' and ')} ${others.length>1?'have their':'has its'} own`:''}</span>`;
}
function beatsText(f){const b=Math.round(f*4*1000)/1000; return Number.isInteger(b)?`${b} beat${b===1?'':'s'}`:`${b} beats`;}
const BG_HOW={
  boom:`<b>Boom-chuck.</b> Pick the chord's root on beat 1 and its 5th on beat 3 (the 3rd when the shape can't reach a 5th on a bass string), and strum just the treble strings on 2 and 4, all with downstrokes. In the bar before a new chord, the bass walks to that chord's root on beats 3 and 4.`,
  roll:`<b>Crosspicking.</b> Roll across the top three strings of each shape, low to high, in 8ths: two rolls of three and one of two fill the bar. Keep the pick strict: down on every beat, up on every and.`,
  thumb:`<b>Travis picking.</b> The thumb (p) alternates the root and the 5th on every beat (the 3rd when the shape can't reach a 5th on a bass string). The index finger (i) picks the G string and the middle finger (m) the B string, on the ands.`};
const stepCardLeft=()=>wide&&st.mode==='drill'&&D.line==='prog'&&!!cur.prog&&(D.plan==='triads'?D.tplay==='pattern':strums(D)&&D.sbg!=='boom')&&!st.edit&&!songNow(); // a song's chart takes the column, so its steps stay under the neck
function strumCard(){
  const pk=picks(D)&&D.pick!=='arp'?BG_HOW[D.pick]:'', boom=strums(D)&&D.sbg==='boom';
  const how=list=>`<div class="strum-card"><p class="hint">${list.filter(Boolean).join(' ')} The tab shows the ${D.pick==='thumb'&&pk?'finger':'pick stroke'} for each ${D.plan==='mix'?'boom-chuck ':''}note.</p></div>`;
  const run=D.plan==='mix'?'<b>Then a scale run.</b> The next bar steps through the scale from the chord’s root to a note of the next chord, so the run leads into the change.':'';
  const bm=D.plan==='both'?BG_HOW.boom.replace(/ In the bar before.*$/,' The bass doesn’t walk here, since the next bar picks the same chord.')
    :D.plan==='mix'?BG_HOW.boom.replace(/ In the bar before.*$/,' The bass doesn’t walk here, since a scale run leads into the next chord instead.'):BG_HOW.boom;
  if(boom||D.plan==='arp'&&pk) return how([boom?bm:'',D.plan==='both'?(pk||`<b>Then pick.</b> The next bar ${term('arpeggio','picks')} the same shape one string at a time.`):D.plan==='mix'?run:pk]);
  if(D.plan==='triads'&&D.tplay!=='pattern') return `<div class="strum-card"><p class="hint">${D.tplay==='pick'?'Each triad is picked one string at a time, low to high and back.':'Each triad is strummed once, on beat 1, and rings for the bar.'} Change it with Each triad in the practice bar.</p></div>`;
  if(D.plan==='arp') return `<div class="strum-card"><p class="hint">Each chord is ${term('arpeggio','picked')} one string at a time, so there is no strum pattern. Pick <b>Strum</b> in the Play row to strum.</p></div>`;
  if(isLinePlan(D.plan)){const S=songProg(D.prog), what=S?esc(S.name)+'’s chords':`${cur.prog.map(p=>esc(p.ch.name)).join(' ')}`;
    return `<div class="strum-card"><p class="hint">${D.plan==='tones'?`${{arp:'Each bar plays the notes of its chord one at a time',enclose:'Each bar circles the notes of its chord, stepping in from the scale note above and the one below',walk:'Each bar makes up a line that lands on a note of its chord on every beat'}[D.pattern]||'Each bar plays the notes of its chord'}, over ${what}. After the first bar, each chord starts on its note closest to where you are. Solid dots are the chord playing now.`
      :D.over==='restart'?`Each chord starts ${patLabel(D.pattern).toLowerCase()} again from its own root, over ${what}. The last bar steps home to ${keyName()}.`
      :`One pass of ${patLabel(D.pattern).toLowerCase()}, ${keyName()} to ${keyName()}, while ${what} go round underneath. Each pass picks the chords up where the last one stopped.`}${TECH[D.tech]?` The tab shows ${D.tech==='altpick'?'each pick stroke':'each hammer-on (h) and pull-off (p)'}.`:''}</p></div>`;}
  // the pattern is picked in the Strum row; the card shows its steps, and clicking a step makes it your own
  const P=curPat();
  return `<div class="strum-card"><div class="row sc-top"><span class="seglab">Strum</span><b class="scname" id="scname">${R.pat==='custom'?'Your pattern':esc(P.name)}</b>${R.pat==='custom'?seg('Grid','rres',[['8','8ths'],['16','16ths']],String(P.res)):''}${strumOwnerHTML()}</div>
    <div class="rgrid r${P.res}" id="rgrid" style="--n:${P.res}">${rgridHTML(P)}</div><p class="hint">Click a step to change it, or the small arrow under it to make it a downstroke or an upstroke.${pk||run?' '+(pk||run):''}</p></div>`;
}
const subUsed=()=>!(D.line==='prog'&&cur.prog)||isLinePlan(D.plan)||D.plan==='mix'||picks(D)&&D.pick==='arp'||D.plan==='triads'&&D.tplay==='pick'; // notes a beat matters: a line, a run or a picked chord
const SUB_FACE={1:'Quarters',2:'8ths',3:'Triplets',4:'16ths'};
function pbarHTML(){
  // everything you touch while practicing, in one bar; on a desktop it also holds the feel and the notes a beat, pinned under the column
  const xtra=wide?`${seg('Feel','feel',[['straight','Straight'],['shuffle','Shuffle']],R.swing?'shuffle':'straight')}
    ${D.plan==='triads'&&D.line==='prog'?`<label class="segw"><span class="seglab">Each triad</span><select data-set="tplay" aria-label="Each triad">${TPLAY.map(([k,l])=>`<option value="${k}"${k===D.tplay?' selected':''}>${l}</option>`).join('')}</select></label>`:''}
    ${subUsed()?`<label class="segw"><span class="seglab">Notes a beat</span><select data-set="sub" aria-label="Notes a beat">${SUBS.map(([k])=>`<option value="${k}"${k===D.sub?' selected':''}>${SUB_FACE[k]}</option>`).join('')}</select></label>`:''}`:'';
  return `<div class="pbar${wide?' pin':''}" id="pbar">${transportHTML()}
    <button class="btn primary play" data-act="play">${st.playing?'❚❚ Pause':st.paused?'▶ Resume':'▶ Play'}</button>
    ${st.paused?'<button class="icon" data-act="restart" aria-label="Restart from the top">⏮</button>':''}
    ${xtra}<span class="pcount" id="pcount"></span>${st.playing&&lg.cur?`<span class="result"><span class="rtally" id="dtally">${dTally()}</span></span>`:''}${cleanChip()}${lsBarHTML()}${wide?'<span class="sp"></span>':''}${timerHTML()}
    ${wide?'':'<button class="icon gear" data-act="sheet" aria-label="Drill settings" aria-haspopup="dialog">⚙</button>'}</div>`;
}
function updateLive(){
  // the count in the practice bar: the count-in, the strum count with the current step lit, or what to pick
  const el=document.getElementById('pcount'); if(!el) return;
  if(st.mode==='drill'&&gpView()) return gpMarkBars();
  const n=st.playing&&st.idx>=0?st.seq[st.idx]:null;
  if(st.playing&&st.count){el.innerHTML=`Count-in <b class="on">${st.count}</b>`; return;}
  if(D.line!=='prog'||!cur.prog){el.innerHTML=''; return;}
  if(wide&&songNow()&&n&&n.bar!=null){const b=n.bar-(st.seq[0].bar||0), per=n.n/4; el.innerHTML=`<span class="pc2">Bar ${b+1} of ${cur.nbars}<br>beat <b class="on">${Math.floor(n.k/per)+1}</b></span>`; return;}
  const bg=n?!!n.bg||D.plan==='triads'&&D.tplay==='once':D.plan==='triads'?D.tplay==='once':strums(D)?D.sbg==='boom':D.plan==='arp'&&D.pick!=='arp'; // a bluegrass bar, or a triad strummed once, counts its beats
  if(bg){const L=countLabels(n?n.n:4); el.innerHTML=L.map((l,k)=>n&&k===n.k?`<b class="on">${l}</b>`:l).join(' '); return;}
  if(n&&!n.chord){el.innerHTML=`${isLinePlan(D.plan)?'Over':n.run?'Scale over':'Pick'} <b>${esc(D.plan==='triads'?triName(cur.chord):cur.chord.name)}</b>`; return;}
  if(D.plan==='arp'||isLinePlan(D.plan)||D.plan==='triads'&&D.tplay==='pick'){el.innerHTML=''; return;}
  const P=curPat(), L=countLabels(P.res);
  el.innerHTML=P.steps.split('').map((c,k)=>n&&k===n.k?`<b class="on">${L[k]}</b>`:c==='.'?`<span class="gh">(${L[k]})</span>`:k%(P.res/4)===0?`<b>${L[k]}</b>`:L[k]).join(' ');
}
const lblSeg=label=>seg(label,'lbl',[['key','Key'],['chord','Chord'],['notes','Notes']].concat(chordPlay()?[['fing','Fingers']]:[]),chordPlay()&&saved.fing!==false?'fing':saved.labels==='notes'?'notes':D.ref);
function setsHTML(){
  // Drill settings, grouped by what they change
  if(!st.sheet) return '';
  const prog=D.line==='prog'&&cur.prog;
  const line=(label,ctl)=>`<div class="set"><span>${label}</span>${ctl}</div>`;
  const sw=(act,k,on,label)=>line(label,`<button class="sw" data-act="${act}" data-k="${k}" aria-pressed="${on}" aria-label="${label}"></button>`);
  if(st.mode==='drill'&&gpView()) return `<div class="sets-wrap"><div class="sets" role="dialog" aria-modal="true" aria-label="Drill settings"><div class="sets-top"><b>Drill settings</b><button class="icon" data-act="sheetclose" aria-label="Close settings">✕</button></div><section><h4>What you hear</h4>${sw('tog','click',D.click,'Click')}${sw('tog','notes',D.notes,'Play the notes')}</section></div></div>`;
  const subRow=wide?'':line(prog&&picks(D)?'Picked notes per beat':'Notes per beat',`<select data-set="sub" aria-label="${prog&&picks(D)?'Picked notes per beat':'Notes per beat'}">${opts(SUBS,D.sub)}</select>`); // on a desktop it's on the practice bar
  const play=prog?[ // Add 7ths sits on the Over row
      !wide&&D.plan==='triads'?line('Each triad',`<select data-set="tplay" aria-label="Each triad">${opts(TPLAY,D.tplay)}</select>`):'', // on a desktop it's on the practice bar
      subUsed()?subRow:'']
    :[subRow,sw('tog','pad',D.pad,'Strum the chord each bar'),line('Start and end on',seg('','resolve',[['key','Key root'],['chord','Chord root']],D.resolve))];
  const hear=[sw('tog','click',D.click,'Click'),sw('tog','notes',D.notes,'Play the notes'),prog&&!wide?sw('rtog','swing',R.swing,'Shuffle feel'):''];
  const neck=[wide?'':line('Dot labels',lblSeg('')), wide?'':line('View',viewSeg('')), // on a desktop, Labels and View sit in the toolbar under the neck
    line('While playing',`<select data-set="guide" aria-label="While playing">${opts(GUIDES,D.guide)}</select>`)];
  const fast=[line('Tempo ramp',`<select data-set="ramp" aria-label="Tempo ramp">${opts(RAMPS,D.ramp)}</select>`)];
  const grp=(h,list)=>list.some(Boolean)?`<section><h4>${h}</h4>${list.join('')}</section>`:''; // a group with nothing in it has no heading
  return `<div class="sets-wrap"><div class="sets" role="dialog" aria-modal="true" aria-label="Drill settings">
    <div class="sets-top"><b>Drill settings</b><button class="icon" data-act="sheetclose" aria-label="Close settings">✕</button></div>
    ${grp('What you play',play)}${grp('What you hear',hear)}${grp('What the neck shows',neck)}${grp('Getting faster',fast)}</div></div>`;
}
function renderPanel(){
  const q=st.q;
  if(st.mode==='practice'){panel.innerHTML=exPageHTML(); return;}
  if(st.mode==='songs'){panel.innerHTML=songsPage(); return;}
  if(st.mode==='drill'){
    if(gpView()){panel.innerHTML=gpPanelHTML(); gpMarkBars(); return;} // a Guitar Pro file: its bars and the play bar
    if(picking()){
      panel.innerHTML=`<p class="hint">Scale notes for ${keyName()} ${F.fam==='chrom'?'':modeName()} are shown faintly. Pick a spot near the root to start.</p>
        ${!cur.whole?'<div class="actions"><button class="btn" data-act="keepbox">Keep '+cur.posLabel.split(',')[0]+'</button></div>':''}`;
      return;
    }
    if(wide){ // on a desktop the toolbar sits under the neck: dot labels and settings on the left, tempo and Play on the right
      const tb=`<div class="toolbar"><div class="tl">${lblSeg('Labels')}</div><div class="tr">${viewSeg()}</div></div>`, card=D.line==='prog'&&cur.prog&&!stepCardLeft()?strumCard():'';
      panel.innerHTML=`${tb}${card}${D.line==='prog'&&!cur.prog?'':'<div class="tab" id="tab"></div>'}${pbarHTML()}${setsHTML()}`;
      renderTab(); if(D.line==='prog'&&cur.prog) updateRGrid(); return;
    }
    if(D.line==='prog'&&cur.prog){panel.innerHTML=`${strumCard()}<div class="tab" id="tab"></div>${pbarHTML()}${setsHTML()}`; renderTab(); updateRGrid(); return;}
    panel.innerHTML=`${D.line==='prog'?'':'<div class="tab" id="tab"></div>'}${pbarHTML()}${setsHTML()}`;
    renderTab();
    return;
  }
  if(st.mode==='explore'&&exSong()){panel.innerHTML=exploreSongHTML(exSong()); return;}
  if(st.mode==='explore'){
    // one toolbar under the neck: how the neck looks on the left, what a click does on the right; then the degrees shown
    const ivs=cur.allowed.map(i=>`<button class="ivchip" style="--c:${COL[i]}" data-act="iv" data-i="${i}" aria-pressed="${st.visible.has(i)}" aria-label="${lab(i)[1]}">${lab(i)[0]}</button>`).join('');
    panel.innerHTML=`<div class="toolbar xtool"><div class="tl">${seg('Show','show',[['all','Whole scale'],['chord','Chord tones']],showChord()?'chord':'all')}
      ${seg('Labels','labels',[['iv','Degrees'],['notes','Notes'],['fing','Fingers']],saved.lkFing&&saved.lkFlab?'fing':saved.labels==='notes'?'notes':'iv')}</div>
      <div class="tr">${seg('Click a note','lock',[['on','Explain it'],['off','Make it the key'],['chord','Change the chord']],saved.lkChg?'chord':saved.lkLock===false?'off':'on')}</div></div>
      <div class="row degrow"><span class="seglab">Degrees</span><button class="ivchip" style="--c:${COL[0]}" aria-pressed="true" disabled aria-label="root, always shown" data-tip="R, the root, always shows.">R</button>${ivs}</div>${wide?'':`<div class="xkey">${fcOn()?fcCardHTML():lkSel()!==null?lkNoteHTML(lkSel()):(()=>{const PX=st.lkPin&&lkPinned(); return PX?lkChordCardHTML(PX):keyCardHTML()+exploreKey();})()}</div>`}${xTabsHTML()}`;
  }else if(st.mode==='name'){
    const n=cur.allowed.length+1, cols=Math.min(n,n>8?6:n);
    const btns=cur.allowed.map(i=>{let cls='ans';
      if(q.answered) cls+=i===q.iv?' right':i===q.picked?' wrong':' dim';
      return `<button class="${cls}" style="--c:${COL[i]}" data-act="answer" data-i="${i}" ${q.answered?'disabled':''} aria-label="${lab(i)[1]}">${q.answered&&i===q.iv?'✓ ':''}${lab(i)[0]}</button>`;}).join('');
    const hear=`<button class="ans hear" data-act="hear" aria-label="Hear it again">${ICONS.sound}<span>Hear it</span></button>`;
    panel.innerHTML=wide?`${quizBar()}<div class="answers" style="--n:${n-1}">${btns}${hear}${quizNext()}</div>`
      :`${quizBar()}<div class="answers" style="grid-template-columns:repeat(${cols},1fr)">${btns}${hear}</div>
      <div class="actions">${quizNext()}</div><div class="howto">${quizKey()}${howtoHTML()}</div>`;
  }else{
    panel.innerHTML=`${quizBar()}<div class="qfind"><p class="hint">${tapWord()} the fretboard. Any octave counts${cur.whole?'':', as long as it’s inside the lit frets'}.</p>${quizNext()}</div>${wide?'':`<div class="howto">${quizKey()}${howtoHTML()}</div>`}`;
  }
}

// ---------- events ----------
function setMode(m){
  if(m==='quiz') m=saved.quiz==='find'?'find':'name'; // Name it and Find it share the Quiz tab, which remembers the last one
  if(m==='name'||m==='find') saved.quiz=m;
  if(st.setOn) setClose(true); // a tab button closes Settings
  clearTimeout(st.timer); stopMet(); gpStop(); st.mode=m; st.q=null; st.sheet=false; st.exTap=null; panel.scrollTop=0; if(!wide){try{scrollTo(0,0);}catch(e){}}
  if(m==='songs'&&focusSong()&&st.song!==saved.fsong){st.song=saved.fsong; st.vpick=null;} // the Songs tab opens on the song in focus
  if(st.mode==='explore'||st.mode==='practice'||st.mode==='songs') render();
  else if(st.mode==='drill'){st.picking=false; st.seq=genSeq(); render();}
  else newQuestion();
}
document.getElementById('modes').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return;
  if(st.ex&&!(b.dataset.mode==='quiz'&&isQuiz(exOf(st.ex.ex)))) exEnd(); // a tab opens on its own controls; a session keeps your place
  setMode(b.dataset.mode);});
document.getElementById('soundBtn').addEventListener('click',()=>{saved.sound=!saved.sound;save();renderStats();if(saved.sound)tone(57);});
neck.addEventListener('click',e=>{
  const c=e.target.closest('.cell'); if(!c||gvNeck()) return; // a file on the fretboard: the neck only shows
  const p={s:+c.dataset.s,f:+c.dataset.f};
  if(st.mode==='drill'){
    if(picking()){F.pos=Math.min(p.f,8); st.picking=false; focusPosChanged(); refresh(); fillSelects(); save(); st.seq=genSeq(); play(p); render(); return;}
    if(!st.playing) play(p);
    return;
  }
  if(st.mode==='explore'&&cbXRing(p.s,p.f)){cbXAct({dataset:{cb:'spot',s:String(p.s),f:String(p.f)}}); return;} // a gold ring: the chord builder's root spot
  if(fcOn()){const fr=fcFr(); fr[p.s]=fr[p.s]===p.f?null:p.f; if(fr[p.s]!=null) play(p); save(); render(); return;} // Change the chord: the string plays here now, or rests
  play(p);
  if(st.mode==='explore'&&exSong()){st.exTap=pc(p.s,p.f); renderPrompt(); renderVoice(); return;} // a song keeps its key: the tap just says what the note is
  if(st.mode==='explore') st.cbx.on=false; // a note: the neck goes back to the key
  if(st.mode==='explore'&&lkLocked()){ // locked: the click explains the note; click it again to clear it
    if(!cur.set.has(ivOf(p,cur.key))) return;
    const q=pc(p.s,p.f), same=lkSel()===q&&(!cur.whole||(st.lkAt&&st.lkAt.s===p.s&&st.lkAt.f===p.f));
    st.lkSel=same?null:q; st.lkAt=same?null:p; st.lkPin=null; st.lkHov=null; render(); return;}
  if(st.mode==='explore'){F.key=pc(p.s,p.f);refresh();fillSelects();save();render();return;}
  if(st.mode==='find'){
    const q=st.q; if(q.answered) return;
    if(!cur.whole&&!inWin(p.f)){const fl=wide?document.getElementById('howto'):promptEl; fl.classList.remove('flash');void fl.offsetWidth;fl.classList.add('flash');return;}
    if(p.s===q.root.s&&p.f===q.root.f) return;
    q.picked=p; q.answered=true; record(ivOf(p,q.key)===q.iv); render();
  }
});
panel.addEventListener('input',e=>{ // a part's chord chips follow the chords as they're typed
  const k=e.target.dataset.part; if(k===undefined||e.target.tagName!=='TEXTAREA'||!st.song) return;
  const sk=LOG.skills[st.song], box=document.getElementById('cchips'+k), pc=parseChords(e.target.value);
  if(box) box.innerHTML=chordChips(sk,+k,e.target.value);
  const nb=document.getElementById('pbars'+k); if(nb) nb.textContent=pc.bars.length?`${pc.bars.length} bar${pc.bars.length>1?'s':''}`:'type its chords';
});
function songChange(e){
  // the open song saves as you go: each field when you leave it
  const id=st.song, sk=id&&LOG.skills[id], t=e.target; if(!sk) return false;
  if(t.dataset.sf){const f=t.dataset.sf, v=t.value.trim();
    if(f==='name'){if(!v){render(); return true;} setSong(id,{name:v.slice(0,120)});}
    else if(f==='artist') setSong(id,{artist:v.slice(0,120)});
    else if(f==='link'){if(v&&!/^https:\/\//.test(v)){const m=document.getElementById('sfMsg'); if(m) m.textContent='A link needs to start with https://, so it wasn’t saved.'; return true;} if(v) setSong(id,{link:v}); else {delete sk.link; setSong(id,{});}}
    else if(f==='key') setSong(id,{key:+v,...(sk.gp?{keyBy:'you'}:{})}); // with a file, your key wins over the one worked out
    else if(f==='minor') setSong(id,{minor:v==='1',...(sk.gp?{keyBy:'you'}:{})});
    else if(f==='capo'){const c=+v; if(c>0&&c<=9) setSong(id,{capo:c}); else {delete sk.capo; setSong(id,{});}}
    else if(f==='prog') setSong(id,{prog:PROG_BY[v]?v:'pop'});
    else if(f==='tempo'){const n=Math.round(+v); if(v&&!(n>=30&&n<=260)){const m=document.getElementById('sfMsg'); if(m) m.textContent='Tempo needs to be between 30 and 260 bpm.'; return true;} if(n) setSong(id,{tempo:n}); else {delete sk.tempo; setSong(id,{});}}
    const fs=focusSong(); if(fs&&fs.id===id&&(f==='key'||f==='minor')){F.key=sk.key; F.fam='major'; F.mode=sk.minor?5:0; fillSelects();}
    if(D.line==='prog'&&D.prog===id||fs&&fs.id===id) refresh();
    render(); return true;}
  if(t.dataset.part!==undefined||t.dataset.partName!==undefined){
    const parts=songParts(sk).map(p=>({...p})), k=+(t.dataset.part??t.dataset.partName);
    if(t.dataset.partName!==undefined) parts[k].name=t.value; else{
      const bad=parseChords(t.value).bad, el=document.getElementById('pbad'+k);
      if(bad.length){if(el) el.textContent=`Fretmap can't read ${bad.slice(0,4).map(x=>`“${x}”`).join(', ')}. Write chords like A, E6, Dmaj7, F#m, Bb7 or C/G.`; return true;} // keep what's typed, don't save it yet
      parts[k].text=t.value;}
    saveParts(id,parts); if(D.line==='prog'&&D.prog===id) refresh(); render(); return true;}
  if(t.dataset.sg==='pat'){const v=t.value, k=t.dataset.sp!==undefined?+t.dataset.sp:-1, sp=(k>=0?partStrum(id,k):sk.strum)||null, P=patOf(sp);
    const own=sp&&sp.custom; // "Your pattern" is kept while another one is picked
    setSongStrum(id,v==='custom'?{pat:'custom',swing:P.swing,custom:own?{...own}:{res:P.res,steps:P.steps}}:{pat:v,swing:!!RPAT[v].swing,...(own?{custom:{...own}}:{})},k);
    if(songNow()===id) regen(); else render(); return true;}
  return false;
}
const onChange=e=>{
  if(e.target.classList&&e.target.classList.contains('gpsel')) return; // the file's own rows
  if(e.target.classList&&e.target.classList.contains('bsel')){dropPick(e.target); return;}
  if(e.target.id==='lgFile'){const f=e.target.files[0]; if(!f) return;
    f.text().then(t=>{const err=importLog(t); st.importMsg=err||`Imported ${f.name}.`; render();}); return;}
  if(st.mode==='songs'&&songChange(e)) return;
  if(e.target.id==='exSong'){const r=openRoutine(); if(r){r.song=e.target.value; touch(r);} render(); return;}
  if(e.target.id==='exName'){const r=openRoutine(), v=e.target.value.trim(); if(r&&v&&v!==r.name){r.name=v.slice(0,60); touch(r);} render(); return;}
  if(e.target.dataset.ectm){if(st.cedit){st.cedit.d.timer=+e.target.value||0; render();} return;}
  if(e.target.dataset.tm){saved.timer=+e.target.value||0; save(); // a new time starts now
    if(st.playing||st.gp&&st.gp.playing){met.tlen=saved.timer; met.endAt=saved.timer?ac.currentTime+saved.timer:0; met.ending=false; if(st.gp) st.gp.stopAt=0;}
    else{st.tLeft=(st.paused||st.gp&&st.tLeft!=null)&&saved.timer?saved.timer:null; st.timeUp=0;}
    {const L=gpLoopS(); if(L){L.timer=saved.timer; const it=gpLoopItem(); if(it){it.set={...it.set,timer:saved.timer}; touch(LOG.routines[st.ex.rid]); saveLog();}}} // a session's tab or song loop keeps its own time
    document.querySelectorAll('select[data-tm]').forEach(x=>{if(x!==e.target) x.value=String(saved.timer);}); // the play bar and Customize show the same time
    if(st.ex&&!st.edit) renderEx(); // a session's exercise offers to keep the new time
    updTimer(); return;}
  const k=e.target.dataset.set; if(!k) return;
  const v=e.target.value;
  if(k==='rpat'){R.pat=v; if(RPAT[v]) R.swing=RPAT[v].swing; save(); keepSongStrum(); regen(); return;}
  if(k==='prog'){
    if(songProg(v)){setFocusSong(v); return;}
    if(saved.fmode==='song') saved.fmode='key'; // stays in the song's key, now playing a common progression
    D.prog=v; refresh(); save(); regen(); return;}
  D[k]=(k==='sub'||k==='ramp')?+v:v; save();
  if(k==='pattern'||k==='sub'||k==='tplay') regen(); else render();
  if(e.target.closest('.sets')) keepSets(`[data-set="${k}"]`);
};
[panel,sheetEl,exHeadEl,document.getElementById('setpage')].forEach(el=>el.addEventListener('change',onChange));
function keepSets(sel){ // the settings sheet redraws with every change; keep its scroll and focus
  const box=document.querySelector('.sets'), top=st.setsTop||0;
  if(box) box.scrollTop=top;
  const n=document.querySelector('.sets '+sel); if(n) n.focus({preventScroll:true});
}
// in the Exercises tab, drag a session's exercises to reorder them, or drag one in from the library
panel.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('.exi.edit,.extile'); if(!t) return;
  st.drag=t.dataset.ex?{ex:t.dataset.ex}:{i:+t.dataset.i}; try{e.dataTransfer.setData('text/plain',t.dataset.ex||t.dataset.i); e.dataTransfer.effectAllowed='copyMove';}catch(err){}});
panel.addEventListener('dragover',e=>{if(!st.drag||!(e.target.closest&&e.target.closest('.exlist'))) return; e.preventDefault();
  const row=e.target.closest('.exi'); panel.querySelectorAll('.exi.drop').forEach(x=>{if(x!==row) x.classList.remove('drop');}); if(row) row.classList.add('drop');});
panel.addEventListener('drop',e=>{const d=st.drag; st.drag=null; if(!d||!(e.target.closest&&e.target.closest('.exlist'))) return; e.preventDefault();
  const r=openRoutine(); if(!r) return; const row=e.target.closest('.exi.edit'), to=row?+row.dataset.i:r.items.length;
  if(d.ex){r.items.splice(to,0,{uid:newUid(),ex:d.ex,set:{}}); touch(r);} else exMove(r,d.i,to);
  render();});
panel.addEventListener('dragend',()=>{st.drag=null; panel.querySelectorAll('.exi.drop').forEach(x=>x.classList.remove('drop'));});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.fold; if(k&&!!saved.fold[k]===e.target.open){saved.fold[k]=!e.target.open; save();}},true);
panel.addEventListener('toggle',e=>{ if(e.target.classList&&e.target.classList.contains('psync')) st.syncOpen=e.target.open; },true);
const onClick=e=>{
  if(e.target.closest&&e.target.closest('[data-cb]')) return; // the chord builder handles its own
  if(e.target.classList.contains('sets-wrap')){st.sheet=false; render(); return;}
  const b=e.target.closest('button'); if(!b) return;
  const act=b.dataset.act, i=+b.dataset.i;
  if(act&&act.startsWith('gp')&&gpAct(act,b)){if(st.pmenu){st.pmenu=null; renderEx();} return;}
  if(st.exDel&&act!=='exudel') st.exDel=null;
  if(st.pmenu&&act!=='pmenu'){st.pmenu=null; if(act!=='bchip'&&act!=='echip'){if(st.mode==='practice') render(); else renderEx();}} // a click anywhere else closes a dropdown menu
  if(st.bmsg&&act!=='bnewok') st.bmsg='';
  if(b.closest('.sets')){ // keep the sheet where it was after it redraws
    st.setsTop=b.closest('.sets').scrollTop;
    const sel=`[data-act="${act}"]${b.dataset.k?`[data-k="${b.dataset.k}"]`:''}${b.dataset.v?`[data-v="${b.dataset.v}"]`:''}`;
    setTimeout(()=>keepSets(sel),0);
  }
  const ed=e.target.closest('[data-cpedit]'); if(ed){cpOpen('drill',+ed.dataset.cpedit); return;} // a bar's Edit tag
  const pb=b.dataset.pci!==undefined?b:null;
  if(pb){showProgChord(+pb.dataset.pci); return;}
  switch(act){
    case 'sheet': st.sheet=true; st.setsTop=0; render(); {const c=document.querySelector('[data-act="sheetclose"]'); if(c) c.focus();} return;
    case 'sheetclose': st.sheet=false; render(); {const g=document.querySelector('[data-act="sheet"]'); if(g) g.focus();} return;
    case 'sev': D.sev=!D.sev; refresh(); save(); regen(); return;
    case 'tog': D[b.dataset.k]=!D[b.dataset.k]; save(); if(b.dataset.k==='pad') regen(); else render(); return;
    case 'resolve': D.resolve=b.dataset.v; save(); regen(); return;
    case 'dview': saved.dView=b.dataset.v==='hw'?'hw':''; save(); render(); return;
    case 'lbl': if(b.dataset.v==='fing'){saved.fing=true; save(); render(); return;}
      if(chordPlay()) saved.fing=false;
      if(b.dataset.v==='notes') saved.labels='notes'; else {saved.labels='iv'; D.ref=b.dataset.v;} save(); render(); return;
    case 'play': togglePlay(); return;
    case 'grade': gradeRun(b.dataset.v); return;
    case 'exchip': if(st.ex) bchoose(b.dataset.row,b.dataset.v); return;
    case 'bchip': if(gpView()&&b.dataset.row==='plan') gpSwap(false); bchoose(b.dataset.row,b.dataset.v); return;
    case 'cpnew': cpOpen(b.dataset.id==='cedit'?'cedit':b.dataset.id==='explore'?'explore':'drill',0); return;
    case 'cpedit': st.cpDel=null; if(b.dataset.id==='cedit'){cpOpen('cedit',0); return;} cpOpen('drill',cur.prog&&cur.prog[cur.pci]?cur.prog[cur.pci].bar:0); return;
    case 'cpdel': if(st.cpDel!==b.dataset.id){st.cpDel=b.dataset.id; render(); return;} mineDelete(b.dataset.id); return;
    case 'bsongpick': bsong(b.dataset.id); return;
    case 'bnew': st.bnew={name:buildText(captureBuild()).replace(/&amp;/g,'&').split(' · ').slice(0,2).join(' · ').slice(0,60)}; st.bmsg=''; renderEx(); {const n=document.getElementById('bName'); if(n){n.focus(); n.select();}} return;
    case 'bnewno': st.bnew=null; renderEx(); return;
    case 'bnewok':{const el=document.getElementById('bName'), name=(el?el.value:'').replace(/[<>&"]/g,'').trim();
      if(!name){if(el) el.focus(); return;}
      saveNewEx(name); st.bnew=null; st.bmsg=`Saved as ${esc(name)}, under Yours in the Exercises tab.`; renderEx(); return;}
    case 'exgoal':{if(!st.ex) return; const q=isQuiz(exOf(st.ex.ex)); st.ex.goal=Math.max(q?50:30,Math.min(q?100:260,st.ex.goal+(+b.dataset.v))); render(); return;}
    case 'exsave': exSave(); render(); return;
    case 'exclose': exEnd(); render(); return;
    case 'excust': editStart(); {const n=exHeadEl.querySelector('.chip.bc,.chip.exc'); if(n) n.focus({preventScroll:true});} return;
    case 'edsave': editSave(); return;
    case 'edcancel': editCancel(); return;
    case 'pmenu':{const m=b.dataset.m; st.pmenu=st.pmenu===m?null:m; if(st.mode==='practice') render(); else renderEx();
      const mm=st.pmenu&&document.querySelector('.smenu:not([hidden])'); if(mm&&mm.scrollIntoView) mm.scrollIntoView({block:'nearest'});
      const n=document.querySelector(st.pmenu?'.smenu:not([hidden]) .mi[aria-checked="true"],.smenu:not([hidden]) .mi':`[data-act="pmenu"][data-m="${m}"]`); if(n) n.focus({preventScroll:true}); return;}
    case 'echip': cchoose(b.dataset.row,b.dataset.v); return;
    case 'ecsave': ceditSave(); return;
    case 'eccancel': st.cedit=null; render(); return;
    case 'ecgoal':{const c=st.cedit; if(!c) return; const q=isQuiz(exOf(c.ex)); c.d.goal=Math.max(q?50:30,Math.min(q?100:260,c.d.goal+(+b.dataset.v))); render(); return;}
    case 'exgo': case 'exprev': case 'exnext':{const r=st.ex&&LOG.routines[st.ex.rid]; if(!r) return; const k=r.items.findIndex(x=>x.uid===st.ex.uid);
      exGo(r,act==='exgo'?i:act==='exprev'?k-1:k+1); return;}
    case 'exleave': exEnd(); setMode('practice'); return;
    case 'exsel': saved.rid=b.dataset.id; st.exEdit=false; st.exUndo=null; st.exConfirm=false; st.cedit=null; save(); render(); return;
    case 'exnew':{exNewRoutine(`Session ${routines().length+1}`); st.exEdit=true; st.exConfirm=false; render(); const el=document.getElementById('exName'); if(el){el.focus(); el.select();} return;}
    case 'exedit': st.exEdit=true; st.exConfirm=false; render(); return;
    case 'exdone': st.exEdit=false; st.exUndo=null; st.exConfirm=false; st.cedit=null; render(); return;
    case 'exup': case 'exdown':{const r=openRoutine(); if(r) exMove(r,i,act==='exup'?i-1:i+2); render(); return;}
    case 'excusti':{const r=openRoutine(), it=r&&r.items[i]; if(it) ceditStart(r,it); return;}
    case 'exdel':{const r=openRoutine(); if(!r||!r.items[i]) return; st.exUndo={rid:r.id,k:i,it:r.items[i]}; r.items.splice(i,1); touch(r); render(); return;}
    case 'exundo':{const u=st.exUndo, r=openRoutine(); st.exUndo=null; if(!u||!r||r.id!==u.rid) return render(); r.items.splice(Math.min(u.k,r.items.length),0,u.it); touch(r); render(); return;}
    case 'exdup':{const r=openRoutine(); if(!r) return; exNewRoutine(`${r.name} copy`,r.items.map(it=>({uid:newUid(),ex:it.ex,set:JSON.parse(JSON.stringify(it.set||{}))}))); render(); return;}
    case 'exrm': st.exConfirm=true; render(); return;
    case 'exrmno': st.exConfirm=false; render(); return;
    case 'exrmyes':{const r=openRoutine(); if(!r) return; r.gone=true; r.items=[]; touch(r); // kept as a marker, so a sync doesn't bring it back
      if(st.ex&&st.ex.rid===r.id) st.ex=null; st.exConfirm=false; st.exEdit=false; saved.rid=null; save(); render(); return;}
    case 'exitem': exGo(openRoutine(),i); return;
    case 'expick':{const r=LOG.routines[b.dataset.id]; if(r){st.exEdit=false; exGo(r,Math.min(runOf(r).at||0,r.items.length-1));} return;}
    case 'exsong':{const id=b.dataset.id; if(!isSong(id)) return; setMode('songs'); st.song=id; st.newSong=false; st.vpick=null; st.songPane=null; render(); return;}
    case 'exresume':{const r=openRoutine(); if(r) exGo(r,Math.min(runOf(r).at||0,r.items.length-1)); return;}
    case 'exover':{const r=openRoutine(); if(!r||!r.items.length) return; LOG.runs[r.id]={at:0,done:[],t:0}; exGo(r,0); return;}
    case 'extry': exStart({ex:b.dataset.ex}); return;
    case 'exbuild': exEnd(); setMode('drill'); return;
    case 'exudel':{const id=b.dataset.ex, u=LOG.exuser[id.slice(2)]; if(!u) return;
      if(st.exDel!==id){st.exDel=id; render(); return;}
      st.exDel=null; Object.assign(u,{gone:true,updated:now()}); routines().forEach(r=>{const n=r.items.length; r.items=r.items.filter(x=>x.ex!==id); if(r.items.length!==n) r.updated=now();});
      if(st.ex&&st.ex.ex===id) st.ex=null; saveLog(); render(); return;}
    case 'exadd':{const r=openRoutine()||exNewRoutine('My session'); r.items.push({uid:newUid(),ex:b.dataset.ex,set:{}}); touch(r); render(); return;}
    case 'songopen': st.song=b.dataset.id; st.newSong=false; st.vpick=null; st.songPane=null; if(st.gpNew) st.gpNew.delete(st.song);
      if(focusSong()&&saved.fsong!==st.song){setFocusSong(st.song);} // in Song mode, the open song is the focus
      if(st.mode!=='songs') setMode('songs'); else render(); return;
    case 'songform': st.newSong=true; st.songPane=null; st.prefill=null; st.vpick=null; if(st.mode!=='songs') setMode('songs'); else render(); {const el=document.getElementById('sgName'); if(el) el.focus();} return;
    case 'songcancel': st.newSong=false; st.prefill=null; render(); return;
    case 'songdel': st.songDel=b.dataset.id; render(); return;
    case 'songdelno': st.songDel=null; render(); return;
    case 'songdelyes': songDelete(b.dataset.id); return;
    case 'songadd':{
      const val=id=>{const el=document.getElementById(id); return el?el.value:'';};
      const say=m=>{const el=document.getElementById('sgMsg'); if(el) el.textContent=m;}; // nothing typed is lost
      const text=val('sgChords'), bad=parseChords(text).bad;
      if(!val('sgName').trim()){say('Give it a title first.'); return;}
      if(bad.length){say(`Fretmap can't read ${bad.slice(0,4).map(x=>`“${x}”`).join(', ')}. Write chords like A, E6, Dmaj7, F#m, Bb7 or C/G.`); return;}
      const id=addSong(val('sgName'),val('sgArtist'),val('sgLink'),-1,0,'pop',text,{});
      saveParts(id,[{name:'Verse',text}]); st.song=id; st.newSong=false; st.prefill=null; render(); return;}
    case 'songkeydet':{const id=b.dataset.id, sk=LOG.skills[id], K=sk&&sk.gp&&kdK(sk.gp.kd); if(!K) return; delete sk.keyBy; setSong(id,{key:K.key,minor:K.minor});
      const fs=focusSong(); if(fs&&fs.id===id){F.key=K.key; F.fam='major'; F.mode=K.minor?5:0; fillSelects(); refresh();}
      if(st.gp&&!st.gp.tab&&st.gp.fid===sk.gp.id) st.gp.guess=gpKeyOf(st.gp); render(); return;}
    case 'rate':{const id=b.dataset.id, r=+b.dataset.v, sk=LOG.skills[id]; if(sk) setSong(id,{rating:sk.rating===r?r-1:r}); render(); return;}
    case 'songedit': cpOpen('song',cur.prog&&cur.prog[cur.pci]?cur.prog[cur.pci].bar:0); return;
    case 'songexplore':{const id=b.dataset.id; if(!LOG.skills[id]) return; if(saved.fmode!=='song'||saved.fsong!==id) setFocusSong(id); setMode('explore'); return;}
    case 'songplay':{const id=b.dataset.id; if(!LOG.skills[id]) return;
      if(saved.fmode!=='song') saved.fkey={key:F.key,fam:F.fam,mode:F.mode,pos:F.pos,line:D.line,prog:songProg(D.prog)?'pop':D.prog}; // Practice puts the focus on the song
      saved.fmode='song'; saved.fsong=id;
      const how=b.dataset.how; st.spm=null;
      if(how) saved.spart={...(saved.spart||{}),[id]:+b.dataset.part}; // a part's Song or Drill: only that part; Practice keeps the part picked last
      if(how==='song'&&songPartFile(id)){gpOpenSongPart(id,+b.dataset.part); return;} // the song's Guitar Pro file, looped on the part's bars
      if(how==='drill'){if(st.gp&&!st.gp.off) gpSwap(false); applySetup({...songSetup(LOG.skills[id],id),plan:'strum'},false); D.sbg=''; R.pat='quarters'; R.swing=false; save(); // its chords, a down strum a beat to the click (not saved to the song)
        document.querySelector('#modes [data-mode="drill"]').click(); return;}
      applySetup(songSetup(LOG.skills[id],id)); return;}
    case 'spmenu':{const k=+b.dataset.part; st.spm=st.spm===k?null:k; render(); const n=st.spm!=null&&document.querySelector('.sbmenu .mi:not([disabled])'); if(n) n.focus({preventScroll:true}); return;}
    case 'partadd':{const sk=LOG.skills[st.song]; if(!sk) return; const parts=songParts(sk).map(p=>({...p})), used=new Set(parts.map(p=>p.name));
      parts.push({name:['Chorus','Bridge','Intro','Outro','Solo'].find(x=>!used.has(x))||`Part ${parts.length+1}`,text:''}); saveParts(st.song,parts); render();
      {const ta=document.querySelector(`textarea[data-part="${parts.length-1}"]`); if(ta) ta.focus();} return;}
    case 'partdel':{const sk=LOG.skills[st.song]; if(!sk) return; const parts=songParts(sk).filter((p,k)=>k!==+b.dataset.part); st.vpick=null; saveParts(st.song,parts); if(D.line==='prog'&&D.prog===st.song) refresh(); render(); return;}
    case 'vpick':{const n=b.dataset.n, k=+b.dataset.part; st.vpick=st.vpick&&st.vpick.n===n&&st.vpick.part===k?null:{n,part:k}; render(); return;}
    case 'vset': case 'vtype': case 'vclear':{
      const sk=LOG.skills[st.song], n=b.dataset.n; if(!sk) return;
      let f=act==='vset'?parseFrets(b.dataset.f):act==='vtype'?parseFrets((document.getElementById('vType')||{}).value):null;
      if(act==='vtype'&&!f){const m=document.getElementById('vMsg'); if(m){m.textContent=`That needs six strings, ${tunLH()}, such as x32010 or x02220.`; m.style.color='var(--bad)';} return;}
      const vs={...(sk.voicings||{})}; if(f) vs[n]=fretText(f); else delete vs[n];
      setSong(st.song,{voicings:vs}); if(D.line==='prog'&&D.prog===st.song) refresh();
      if(f) hearFrets(f); render(); return;}
    case 'vhear':{const sk=LOG.skills[st.song], n=b.dataset.n, typed=parseFrets((document.getElementById('vType')||{}).value);
      const f=typed||(sk.voicings&&sk.voicings[n]&&parseFrets(sk.voicings[n]))||autoVoicing(n,sk.key??0); if(f) hearFrets(f); return;}
    case 'sgstep': case 'sgdir': case 'sgres': case 'sgswing':{ // the song's strum pattern, or a part's own (data-sp)
      const sk=LOG.skills[st.song]; if(!sk) return; const k=b.dataset.sp!==undefined?+b.dataset.sp:-1, sp=(k>=0?partStrum(st.song,k):sk.strum)||null, P=patOf(sp);
      if(act==='sgstep'||act==='sgdir'){const c=P.steps[i], nx=act==='sgstep'?nextStep(c):FLIP_OF[c]; if(!nx) return; setSongStrum(st.song,{pat:'custom',swing:P.swing,custom:{res:P.res,steps:P.steps.slice(0,i)+nx+P.steps.slice(i+1)}},k);}
      else if(act==='sgres'){const res=+b.dataset.v; if(res===P.res) return; setSongStrum(st.song,{pat:'custom',swing:P.swing,custom:{res,steps:reGrid(P.steps,res)}},k);}
      else setSongStrum(st.song,{...(sp&&sp.pat?sp:{pat:P.id}),swing:!P.swing},k);
      if(songNow()===st.song) regen(); else render(); return;}
    case 'pown':{const k=+b.dataset.part; if(!LOG.skills[st.song]) return; setPartOwn(st.song,k,!partStrum(st.song,k)); if(songNow()===st.song) regen(); else render(); return;}
    case 'spown':{const id=songNow(), k=id?songPart(id):-1; if(k<0) return; setPartOwn(id,k,!partStrum(id,k)); regen(); return;}
    case 'lgtoken':{const t=(document.getElementById('lgToken').value||'').trim(); if(!t) return; setToken(t); sync.state=''; render(); syncNow(); return;}
    case 'lgsync': syncNow(); return;
    case 'setopen': setOpen(b.dataset.v); return;
    case 'lgforget': setToken(''); sync.state=''; render(); return;
    case 'lgexport': exportLog(); return;
    case 'lgimport': document.getElementById('lgFile').click(); return;
    case 'rstep': case 'rdir':{ // a step's kind (strum, accent, chuck, ghost), or the way it's strummed
      const P=curPat(), c0=P.steps[i]; if(act==='rdir'&&!FLIP_OF[c0]) return;
      if(R.pat!=='custom'){R.custom={res:P.res,steps:P.steps}; R.pat='custom';}
      const c=R.custom.steps[i], nx=act==='rdir'?FLIP_OF[c]:nextStep(c);
      R.custom.steps=R.custom.steps.slice(0,i)+nx+R.custom.steps.slice(i+1); save(); keepSongStrum();
      st.seq=genSeq(); if(st.playing){logStop(); logStart();} render(); // same length, so a running drill carries on with the new pattern
      if(D.notes&&nx!=='.'&&cur.voicing&&!st.playing) try{ensureAC(); rstrum(ac.currentTime+0.02,cur.voicing,stepDown(nx,i),nx,0.3);}catch(err){} // hear the new step
      return;}
    case 'rres':{
      const res=+b.dataset.v, sp=R.custom.steps; if(res===R.custom.res) return;
      R.custom={res,steps:reGrid(sp,res)};
      save(); keepSongStrum(); regen(); return;}
    case 'feel':{ // the practice bar's Feel: straight or shuffled
      R.swing=b.dataset.v==='shuffle'; save(); keepSongStrum(); if(st.playing){logStop(); logStart();} render(); return;}
    case 'rtog':{
      const k=b.dataset.k; R[k]=!R[k]; save(); keepSongStrum();
      if(st.playing){logStop(); logStart();}
      render(); return;}
    case 'restart': stopMet(); startMet(0); return;
    case 'slower': case 'faster':
      saved.bpm=Math.max(30,Math.min(260,saved.bpm+(act==='faster'?4:-4))); save(); document.getElementById('bpmVal').textContent=saved.bpm; return;
    case 'tap':{
      const now=performance.now(); met.taps=met.taps.filter(t=>now-t<2500); met.taps.push(now);
      if(met.taps.length>=2){const d=(met.taps[met.taps.length-1]-met.taps[0])/(met.taps.length-1); saved.bpm=Math.max(30,Math.min(260,Math.round(60000/d))); save(); document.getElementById('bpmVal').textContent=saved.bpm;}
      return;}
    case 'keepbox': st.picking=false; st.seq=genSeq(); render(); return;
    case 'exch':{const E=exSong(); if(!E) return; if(st.exName!==b.dataset.n){st.lkFv=null; st.lkFh=null;} st.exName=b.dataset.n; st.exTap=null; render();
      if(saved.sound){const f=exVoicing(E,b.dataset.n); if(f) hearFrets(f);}
      if(b.closest('.cchips')){const el=[...document.querySelectorAll('.cchips [data-act="exch"]')].find(x=>x.dataset.n===b.dataset.n); if(el) el.focus();} return;}
    case 'fcset':{const k=b.dataset.k, x=k&&lkChords().find(c=>c.ch.name===k); saved.fcFr=x&&x.v?x.v.frets.slice():FC_NONE.slice(); if(x&&x.v&&saved.sound) hearFrets(saved.fcFr); break;}
    case 'fchear':{const fr=fcFr(); if(fr.some(f=>f!=null)) hearFrets(fr); return;}
    case 'lkhear':{const x=st.lkPin&&lkChords().find(c=>c.ch.name===st.lkPin), f=x&&(fingPick(x.ch,cur.key)||(x.v&&x.v.frets)); if(f) hearFrets(f); return;}
    case 'exhear':{const E=exSong(); const f=E&&E.sel&&((st.lkFv&&E.c&&fingPick(E.c,E.key))||exVoicing(E,E.sel)); if(f) hearFrets(f); return;}
    case 'exlab': if(b.dataset.v==='fing'){saved.lkFing=saved.lkFlab=true; break;} fingOff(); saved.exlab=b.dataset.v; break;
    case 'lksev': D.sev=!D.sev; st.lkPin=null; st.lkHov=null; refresh(); break;
    case 'lkch':{const k=b.dataset.k; st.cbx.on=false;
      if(fcOn()){const x=lkChords().find(c=>c.ch.name===k); if(x&&x.v){saved.fcFr=x.v.frets.slice(); if(saved.sound) hearFrets(saved.fcFr);} st.lkHov=null; break;} st.lkPin=st.lkPin===k?null:k; st.lkHov=null; st.lkFv=null; st.lkFh=null;
      const x=st.lkPin&&lkChords().find(c=>c.ch.name===k); if(x&&x.v&&saved.sound) hearFrets(x.v.frets); break;}
    case 'iv': st.visible.has(i)?st.visible.delete(i):st.visible.add(i); break;
    case 'show': st.visible=new Set(b.dataset.v==='chord'?chordTones():cur.allowed); break;
    case 'labels': if(b.dataset.v==='fing'){saved.lkFing=saved.lkFlab=true; break;} fingOff(); saved.labels=b.dataset.v; break; // Fingers: finger numbers on the chord's dots, and its shapes up the neck
    case 'lktri': saved.lkTri=b.dataset.v==='tri'; st.lkFv=null; st.lkFh=null; break;
    case 'lktstr': saved.lkTstr=b.dataset.v; st.lkFv=null; st.lkFh=null; break;
    case 'lkfv':{const t=b.dataset.f; st.cbx.on=false; st.lkFv=st.lkFv&&fretText(st.lkFv)===t?null:JSON.parse(b.dataset.j); st.lkFh=null; if(st.lkFv&&saved.sound) hearFrets(st.lkFv); break;}
    case 'lock': st.cbx.on=false; saved.lkChg=b.dataset.v==='chord'; saved.lkLock=b.dataset.v!=='off'; st.lkSel=null; st.lkAt=null; st.lkPin=null; st.lkHov=null; break;
    case 'answer':{const q=st.q;if(q.answered)return;q.picked=i;q.answered=true;record(i===q.iv);play(q.root);play(q.target,.45);break;}
    case 'hear': play(st.q.root);play(st.q.target,.5); return;
    case 'quiz': if(b.dataset.v!==st.mode) setMode(b.dataset.v); return;
    case 'next': newQuestion(); return;
    case 'reset': saved.hits=0;saved.total=0;saved.streak=0;saved.best=0;saved.weights=Array(12).fill(1); break;
    default: return;
  }
  save(); render();
};
[panel,sheetEl,exHeadEl,exStripEl,document.getElementById('setpage')].forEach(el=>el.addEventListener('click',onClick));
panel.addEventListener('click',e=>{const tr=e.target.closest&&e.target.closest('.sl-t tbody tr'); if(tr&&!e.target.closest('button')){const b=tr.querySelector('.sl-b'); if(b) b.click();}});
panel.addEventListener('input',e=>{if(e.target.id==='exFind'){st.exQ=e.target.value; const t=document.getElementById('exGroups'); if(t) t.innerHTML=exGroupsHTML(openRoutine()); return;}
  if(e.target.id!=='slFind') return; st.songQ=e.target.value; const t=document.getElementById('slRows'); if(t) t.innerHTML=songRows(songSteps());});
function hearFrets(f){ try{ensureAC(); let j=0; f.forEach((x,s)=>{if(x!==null) toneAt(MIDI[s]+capo()+x,ac.currentTime+0.02+(j++)*0.03,0.16);});}catch(err){} }
function strumNow(){ if(!cur.voicing) return; try{ensureAC(); strum(ac.currentTime+0.02,0.2);}catch(err){} st.flashUntil=Date.now()+1600; renderBoard(); setTimeout(renderBoard,1650); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.sheet&&document.getElementById('gloss').hidden){st.sheet=false; render(); const g=document.querySelector('[data-act="sheet"]'); if(g) g.focus();} });
// Space always plays or pauses the drill while the page has focus, whatever control was last clicked.
// Captured before buttons and menus see it, so it never also re-clicks a focused button.
let spaceHandled=false;
const typingIn=t=>!!t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.tagName==='INPUT'&&!/^(checkbox|radio|range|button|submit|reset|color|file)$/i.test(t.type)||!!(t.closest&&t.closest('#tutor'))||!!st.setOn);
document.addEventListener('keydown',e=>{
  if(e.key!==' '||typingIn(e.target)||e.metaKey||e.ctrlKey||e.altKey||st.mode!=='drill'||picking()||!document.getElementById('gloss').hidden||cpOpen_()) return;
  e.preventDefault(); e.stopPropagation(); spaceHandled=true;
  if(!e.repeat){ if(document.activeElement&&document.activeElement!==document.body) document.activeElement.blur(); togglePlay(); }
},true);
document.addEventListener('keyup',e=>{ if(e.key===' '&&spaceHandled){ e.preventDefault(); e.stopPropagation(); spaceHandled=false; } },true);
document.addEventListener('keypress',e=>{ if(e.key===' '&&spaceHandled){ e.preventDefault(); e.stopPropagation(); } },true);
document.addEventListener('keydown',e=>{
  const tag=e.target.tagName;
  if(e.key===' '||typingIn(e.target)||tag==='SELECT'||tag==='INPUT'||tag==='TEXTAREA'||e.metaKey||e.ctrlKey||e.altKey||cpOpen_()) return;
  else if((e.key==='ArrowRight'||e.key==='ArrowLeft')){ e.preventDefault(); document.querySelector(`[data-step="${e.key==='ArrowRight'?1:-1}"]`).click(); }
  else if('12345'.includes(e.key)&&e.key.length===1){ document.querySelectorAll('#modes button')[+e.key-1].click(); }
});
document.addEventListener('keydown',e=>{ // Drill's own (the highway's are in its block): C marks the run just played Clean; + − zoom Drill's highway
  if(st.mode!=='drill'||gpView()||typingIn(e.target)||e.metaKey||e.ctrlKey||e.altKey||cpOpen_()||!document.getElementById('gloss').hidden) return; const k=e.key;
  if((k==='c'||k==='C')&&canClean()){ e.preventDefault(); if(gradeOf(lg.last)!=='clean') gradeRun('clean'); return; }
  if(dhOn()&&(k==='+'||k==='='||k==='-')){ e.preventDefault(); const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(k==='-'?1:-1)))]); }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&st.playing) pauseMet(); if(document.hidden&&st.gp&&st.gp.playing) gpPause(); if(document.hidden) syncNow();});



// ---------- glossary ----------
const IVKEY=['root','m2','M2','m3','M3','P4','TT','P5','m6','M6','m7','M7'];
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
const exKey=()=>st.ex?`${st.ex.rid||''}/${st.ex.uid||st.ex.ex}`:null;
function navNow(){return {mode:st.mode,song:st.mode==='songs'?(st.newSong?'+':st.song||null):null,sheet:!!st.sheet&&st.mode==='drill',gloss:!document.getElementById('gloss').hidden,ex:exKey(),set:!!st.setOn};}
const navKey=s=>s?[s.mode,s.song,s.sheet,s.gloss,s.ex||'',!!s.set].join('|'):'';
function navSync(){
  if(st.navBusy||!window.history||!history.replaceState) return;
  const now=navNow(), hs=history.state, was=hs&&hs.fm;
  if(!was){history.replaceState({fm:now},''); return;} // the entry the page loaded into
  if(navKey(now)===navKey(was)) return;
  // closing the sheet or the glossary steps back over the entry that opening it added
  if(hs.pushed&&(was.sheet||was.gloss||was.set)&&navKey({...was,sheet:now.sheet,gloss:now.gloss,set:now.set})===navKey(now)){st.navSelf=true; history.back(); return;}
  history.pushState({fm:now,pushed:true},'');
}
addEventListener('popstate',e=>{
  const s=e.state&&e.state.fm; if(!s) return;
  if(st.navSelf){ st.navSelf=false; const n=navNow(); if(navKey(n)!==navKey(s)) history.pushState({fm:n,pushed:true},''); return; } // our own step back, after closing something; something opened since keeps its entry
  st.navBusy=true;
  try{
    if(!s.gloss&&!document.getElementById('gloss').hidden) closeGloss();
    if((s.ex||null)!==exKey()){ // back into an exercise, or out of one
      const [r_,u]=(s.ex||'/').split('/'), r=r_&&LOG.routines[r_], k=r?r.items.findIndex(x=>x.uid===u):-1;
      if(k>=0) exGo(r,k); else if(!r_&&exOf(u)) exStart({ex:u}); else st.ex=null;
    }
    if(s.mode!==st.mode) setMode(s.mode);
    if(s.mode==='songs'){
      st.newSong=s.song==='+'; st.vpick=null;
      if(s.song&&s.song!=='+'&&LOG.skills[s.song]){st.song=s.song; if(focusSong()&&saved.fsong!==s.song) setFocusSong(s.song);}
    }
    if(!!s.set!==!!st.setOn){ if(s.set) st.setOn=true; else setClose(true); }
    st.sheet=s.sheet&&st.mode==='drill'; render();
    if(s.gloss&&document.getElementById('gloss').hidden) openGloss();
  }finally{st.navBusy=false;}
  const now=navNow(); if(navKey(now)!==navKey(s)) history.replaceState({...e.state,fm:now},''); // the song it named is gone
});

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
}
function hideTip(){clearTimeout(tipTimer); tipTarget=null; tipEl.classList.remove('on');}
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
document.addEventListener('pointerdown',e=>{ if(!tipTarget||lpShown) return; if(!tipTarget.contains(e.target)){ hideTip(); return;} setTimeout(()=>{if(tipTarget&&document.body.contains(tipTarget)) showTip(tipTarget); else hideTip();},30); });
document.addEventListener('focusin',e=>{const t=e.target.closest&&e.target.closest(TIP_SEL); if(t&&t.matches(':focus-visible')){tipTarget=t; showTip(t);}});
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
addEventListener('resize',hideTip);


// ---------- loop a section of the tab ----------
// Drag the gold edges at either end of the tab to choose a section; Play then repeats only those notes.
// The loop belongs to the tab it was drawn on: a new line (a new key, pattern or box) clears it.
const loopOn=()=>!!(st.loop&&st.loop.seq===st.seq&&st.loop.b<st.seq.length);
const loopEnd=()=>loopOn()?st.loop.b+1:st.seq.length;
const tabCols=()=>{const el=document.getElementById('tab'); return el?[...el.querySelectorAll('.tcol')]:[];};
function colEdges(){ // the left edge of each column, and of the end of the tab, measured inside .tabin; edges sit midway in the gaps
  const C=tabCols(); if(!C.length) return [];
  const L=C.map(c=>c.offsetLeft), R=C.map(c=>c.offsetLeft+c.offsetWidth), E=[L[0]-3];
  for(let j=1;j<C.length;j++) E.push((R[j-1]+L[j])/2);
  E.push(R[C.length-1]+3); return E;
}
const loopX=j=>{const E=colEdges(); return E[j]||0;};
function lpWhere(j){ // bar and beat of note j, counted from 1
  const n=st.seq[j]; if(!n) return '';
  if(D.line==='prog'&&n.bar!=null) return `bar ${n.bar-(st.seq[0].bar||0)+1}, beat ${Math.floor(n.k/(n.n/4))+1}`;
  const per=4*D.sub; return `bar ${Math.floor(j/per)+1}, beat ${Math.floor((j%per)/D.sub)+1}`;
}
function loopText(){
  if(!loopOn()) return `<span>Drag the gold edges of the tab to loop part of it.</span>`;
  const {a,b}=st.loop, cnt=st.seq.slice(a,b+1).filter(n=>!n.rest).length, all=st.seq.filter(n=>!n.rest).length;
  return `<span>Looping <b>${lpWhere(a)}</b> to <b>${lpWhere(b)}</b> · ${cnt} of ${all} ${st.seq.some(n=>n.chord)?'steps':'notes'}</span><button class="chip" data-lp="clear">Whole tab</button>`;
}
function drawLoop(){
  const el=document.getElementById('tab'); if(!el) return;
  const tin=el.querySelector('.tabin'); if(!tin||!st.seq.length) return;
  const E=colEdges(), on=loopOn(), a=on?st.loop.a:0, b=on?st.loop.b:st.seq.length-1, x0=E[a], x1=E[b+1], W=tin.scrollWidth;
  let lp=tin.querySelector('.lp');
  if(!lp){lp=document.createElement('div'); lp.className='lp';
    lp.innerHTML=`<div class="lp-shade l"></div><div class="lp-shade r"></div><div class="lp-band"></div>
      <div class="lp-h" data-h="a" tabindex="0" role="slider" aria-label="Loop start"></div><div class="lp-h" data-h="b" tabindex="0" role="slider" aria-label="Loop end"></div>`;
    tin.appendChild(lp);}
  lp.classList.toggle('off',!on); lp.style.width=W+'px';
  const q=s=>lp.querySelector(s);
  Object.assign(q('.lp-shade.l').style,{left:'0px',width:(on?x0:0)+'px'});
  Object.assign(q('.lp-shade.r').style,{left:x1+'px',width:(on?Math.max(0,W-x1):0)+'px'});
  Object.assign(q('.lp-band').style,{left:x0+'px',width:(x1-x0)+'px'});
  q('[data-h="a"]').style.left=x0+'px'; q('[data-h="b"]').style.left=x1+'px';
  q('[data-h="a"]').setAttribute('aria-valuetext',lpWhere(a)); q('[data-h="b"]').setAttribute('aria-valuetext',lpWhere(b));
  let note=el.nextElementSibling;
  if(!note||!note.classList.contains('lp-note')){note=document.createElement('p'); note.className='lp-note'; el.after(note);}
  note.innerHTML=loopText();
}
function setLoop(a,b){
  const N=st.seq.length; a=Math.max(0,Math.min(a,N-1)); b=Math.max(a,Math.min(b,N-1));
  st.loop=a===0&&b===N-1?null:{a,b,seq:st.seq};
  if(st.paused&&loopOn()&&(st.resumeK<a||st.resumeK>b)) st.resumeK=a; // a paused drill resumes inside the loop
  drawLoop();
}
document.addEventListener('pointerdown',e=>{
  const h=e.target.closest('.lp-h'); if(!h) return;
  e.preventDefault(); h.setPointerCapture(e.pointerId);
  const el=document.getElementById('tab'), side=h.dataset.h;
  st.lpDrag={side,x:e.clientX}; h.classList.add('drag'); el.classList.add('lpdrag');
  const cur0=()=>loopOn()?st.loop:{a:0,b:st.seq.length-1};
  const pick=()=>{ // snap the edge to the gap nearest the pointer
    const tin=el.querySelector('.tabin'), x=st.lpDrag.x-tin.getBoundingClientRect().left, E=colEdges(), {a,b}=cur0();
    let best=0,bd=1e9; E.forEach((v,i)=>{const d=Math.abs(v-x); if(d<bd){bd=d;best=i;}});
    if(side==='a') setLoop(Math.min(best,b),b); else setLoop(a,Math.max(best-1,a));
  };
  const roll=()=>{ // near an edge of the strip, the tab scrolls so the loop can reach notes out of view
    if(!st.lpDrag) return; const R=el.getBoundingClientRect(), x=st.lpDrag.x;
    const v=x<R.left+40?-Math.ceil((R.left+40-x)/4):x>R.right-40?Math.ceil((x-R.right+40)/4):0;
    if(v){el.scrollLeft+=v; pick();}
    st.lpRaf=requestAnimationFrame(roll);
  };
  const move=ev=>{st.lpDrag.x=ev.clientX; pick();};
  const up=()=>{h.removeEventListener('pointermove',move); h.removeEventListener('pointerup',up); h.removeEventListener('pointercancel',up);
    cancelAnimationFrame(st.lpRaf); st.lpDrag=null; h.classList.remove('drag'); el.classList.remove('lpdrag'); drawLoop();};
  h.addEventListener('pointermove',move); h.addEventListener('pointerup',up); h.addEventListener('pointercancel',up);
  roll();
});
document.addEventListener('keydown',e=>{ // arrow keys move a focused edge one note
  const h=e.target.closest&&e.target.closest('.lp-h'); if(!h||!/^Arrow(Left|Right)$/.test(e.key)) return;
  e.preventDefault(); const d=e.key==='ArrowLeft'?-1:1, {a,b}=loopOn()?st.loop:{a:0,b:st.seq.length-1};
  if(h.dataset.h==='a') setLoop(Math.min(a+d,b),b); else setLoop(a,Math.max(b+d,a));
  const n=document.querySelector(`.lp-h[data-h="${h.dataset.h}"]`); if(n) n.focus();
});
document.addEventListener('click',e=>{if(e.target.closest('[data-lp="clear"]')){st.loop=null; drawLoop(); const el=document.getElementById('tab'); if(el&&!st.playing) el.scrollLeft=0;}});
window.addEventListener('resize',()=>drawLoop());
function logReady(){try{return !!LOG;}catch(e){return false;}}
// ---------- the chord builder: where the root sits, then a chord on that root, then a voicing in that spot ----------
// Explore keeps one on the page, with step 1 on the big neck. Drill's progression builder opens one in a pop-up, a bar at a time.
const CB_TYPES=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['sus2',[0,2,7]],['sus4',[0,5,7]],['add9',[0,2,4,7]],
 ['6',[0,4,7,9]],['m6',[0,3,7,9]],['9',[0,2,4,7,10]],['7sus4',[0,5,7,10]],['m7♭5',[0,3,6,10]],['°7',[0,3,6,9]],['°',[0,3,6]],['+',[0,4,8]],['5',[0,7]]];
// the names a shape is checked against, so a shape is only offered when it reads as the chord picked (a G6 that is really Em7/G isn't)
const CB_NAMING=CB_TYPES.concat([['m(add9)',[0,2,3,7]],['m(maj7)',[0,3,7,11]],['+7',[0,4,8,10]],['maj9',[0,2,4,7,11]],['m9',[0,2,3,7,10]],['6/9',[0,2,4,7,9]],['add11',[0,4,5,7]]]);
const CB_SN=['6th','5th','4th','3rd','2nd','1st'];
const cbIv=suf=>(CB_TYPES.find(t=>t[0]===suf)||[0,[0,4,7]])[1];
const cbSp=p=>spellIn(cur.key,cur.A7)(p); // note names as the focus key spells them
const cbName=(root,suf)=>cbSp(root)+suf;
const cbCh=(root,suf)=>chordIn(cbName(root,suf),cur.key,letterOf(cbSp(cur.key)));
const cbSpotName=sp=>`${CB_SN[sp.s]} string, ${sp.f?'fret '+sp.f:'open'}`;
const cbFt=fr=>fr.map(x=>x==null?'x':x).join(fr.some(x=>x>9)?' ':'');
function cbSuf(name){ // a chord name's type, as one of the builder's: Bdim is B°, F♯m7b5 is F♯m7♭5
  const c=parseChord(name); if(!c) return null; const j=c.rel.slice().sort((a,b)=>a-b).join();
  const t=CB_TYPES.find(t=>t[1].join()===j); return t?t[0]:null;
}
function cbNameIt(fr){ // the simplest name for what sounds, with the lowest note as the root when it can be
  const N=fr.map((f,s)=>f==null?null:pc(s,f)).filter(x=>x!=null); if(!N.length) return null;
  const pcs=[...new Set(N)], bass=N[0]; let best=null;
  for(const r of pcs){const rel=pcs.map(p=>(p-r+12)%12).sort((a,b)=>a-b), j=rel.join();
    CB_NAMING.forEach(([suf,iv],i)=>{const no5=iv.includes(7)&&iv.length>3&&!rel.includes(7)&&rel.concat(7).sort((a,b)=>a-b).join()===iv.join();
      if(j!==iv.join()&&!no5) return; const sc=(no5?1:0)+(r!==bass?2:0)+i*0.01;
      if(!best||sc<best.sc) best={sc,root:r,suf};});}
  return best;
}
function cbFing(fr){ // fingers 1 to 4, low fret first; a barre only when the notes on the lowest fret need one
  const F=fr.map((f,s)=>({f,s})).filter(x=>x.f>0); if(!F.length) return {n:0,fing:fr.map(()=>null),barre:null};
  const mn=Math.min(...F.map(x=>x.f)), at=F.filter(x=>x.f===mn), lo=at[0].s, hi=at[at.length-1].s;
  const under=fr.some((f,s)=>s>lo&&s<hi&&f!=null&&f<mn); // an open string or a lower note inside the barre would be stopped by it
  const barre=at.length>=2&&!under&&(F.length>4||at.length>=3);
  const fing=fr.map(()=>null); let k=1;
  if(barre){at.forEach(x=>fing[x.s]=1); k=2;}
  F.filter(x=>!(barre&&x.f===mn)).sort((a,b)=>a.f-b.f||a.s-b.s).forEach(x=>{fing[x.s]=k++;});
  return {n:k-1,fing,barre:barre?{f:mn,lo,hi}:null};
}
const cbCache={};
function cbVoicings(root,suf,rs,rf){
  // the root on string rs at fret rf is the bass: lower strings rest, each higher string rests or plays a chord tone near the root.
  // Every chord tone sounds (a 7th, 6th or 9th chord may leave out its 5th), fretted notes span four frets, four fingers at most.
  const key=[root,suf,rs,rf].join('|'); if(cbCache[key]) return cbCache[key];
  const iv=cbIv(suf), tones=iv.map(x=>(root+x)%12), opt5=iv.length>3&&iv.includes(7);
  const lo=Math.max(0,rf-3), hi=Math.min(15,rf+4), out=[];
  const opts=s=>{if(s<rs) return [null]; if(s===rs) return [rf]; const L=[null]; for(let f=lo;f<=hi;f++) if(tones.includes(pc(s,f))) L.push(f); if(lo>0&&rf<=4&&tones.includes(OPEN[s])) L.push(0); return L;};
  const O=[0,1,2,3,4,5].map(opts), fr=[];
  (function rec(s){
    if(s===6){
      const snd=fr.filter(f=>f!=null); if(snd.length<3) return;
      const fz=fr.filter(f=>f>0), span=fz.length?Math.max(...fz)-Math.min(...fz):0; if(span>3) return;
      let top=5; while(fr[top]==null) top--;
      const inner=fr.slice(rs,top+1).filter(f=>f==null).length; if(inner>1) return;
      const have=new Set(fr.map((f,i)=>f==null?null:pc(i,f)).filter(x=>x!=null));
      const miss=tones.filter(t=>!have.has(t)); if(miss.length&&!(opt5&&miss.length===1&&miss[0]===(root+7)%12)) return;
      const fg=cbFing(fr); if(fg.n>4) return;
      const nm=cbNameIt(fr); if(!nm||nm.root!==root||nm.suf!==suf) return;
      out.push({fr:[...fr],fg,miss:miss.length,snd:snd.length,inner,span});
      return;
    }
    for(const f of O[s]){fr[s]=f; rec(s+1);}
  })(0);
  // the most useful first: more strings, no gaps, every tone, a small stretch; open strings far from the nut sound odd; a power chord is best on three strings
  out.forEach(v=>{const mx=Math.max(0,...v.fr.filter(f=>f>0)); v.score=(suf==='5'?-Math.abs(v.snd-3)*3:v.snd*3)-v.inner*4-v.miss*3-v.span-v.fg.n*0.5+(v.fg.barre?0.5:0)-(v.fr.includes(0)&&mx>=5?4:0);});
  out.sort((a,b)=>b.score-a.score);
  const seen=new Set(), keep=[]; for(const v of out){const k=v.fr.join(); if(!seen.has(k)){seen.add(k); keep.push(v);} if(keep.length>=6) break;}
  return cbCache[key]=keep;
}
function cbDescribe(v){
  const p=[v.snd===6?'All 6 strings':`${v.snd} strings`];
  if(v.fg.barre) p.push(`barre at ${v.fg.barre.f}`);
  if(v.fr.includes(0)) p.push('open strings');
  if(v.inner) p.push('one string muted inside');
  if(v.miss) p.push('no 5th');
  return p.join(' · ');
}
function cbSpots(root){const out=[]; for(const s of [0,1,2]) for(let f=0;f<=12;f++) if(pc(s,f)===root) out.push({s,f}); return out;} // 6th string first, then 5th, then 4th, low to high on each
function cbFirst(root,suf,near){ // a spot and voicing for a chord, closest to fret `near` (lowest first without one)
  const L=cbSpots(root).map(sp=>({spot:sp,v:cbVoicings(root,suf,sp.s,sp.f)[0]})).filter(x=>x.v);
  if(!L.length) return null;
  const at=x=>{const fz=x.v.fr.filter(f=>f>0); return fz.length?(Math.min(...fz)+Math.max(...fz))/2:0;};
  L.sort((a,b)=>near==null?a.spot.f-b.spot.f||a.spot.s-b.spot.s:Math.abs(at(a)-near)-Math.abs(at(b)-near)||a.spot.s-b.spot.s);
  return L[0];
}
function cbFrom(name,frets){ // a chord and its frets as a bar of the builder: its root spot when the bass is the root on the 6th, 5th or 4th string
  const c=parseChord(name), suf=cbSuf(name)??(c&&c.rel.includes(3)&&!c.rel.includes(4)?'m':''), root=c?c.root:cur.key;
  if(!frets){const ff=cbFirst(root,suf); return {root,suf,spot:ff&&ff.spot,fr:ff&&ff.v.fr};}
  const s=frets.findIndex(f=>f!==null), spot=s>=0&&s<=2&&pc(s,frets[s])===root&&frets[s]<=12?{s,f:frets[s]}:null;
  return {root,suf,spot,fr:frets.slice()};
}
function cbMove(fr,d){ // a shape moved d frets, kept on the neck
  let x=fr.map(f=>f==null?null:f+d); const fz=x.filter(f=>f!=null);
  if(fz.length&&Math.min(...fz)<0) x=x.map(f=>f==null?null:f+12);
  const gz=x.filter(f=>f!=null); if(gz.length&&Math.max(...gz)>15&&Math.min(...gz)>=12) x=x.map(f=>f==null?null:f-12);
  return x;
}
// ---- the upright chord box: strings top to bottom, the nut (or the first fret's number) on top ----
function cbBox(fr,root,suf,mode){
  const fg=cbFing(fr), fz=fr.filter(f=>f>0), mx=fz.length?Math.max(...fz):0, mn=fz.length?Math.min(...fz):1;
  const base=mx<=5?1:mn, W=136, H=140, x0=30, dx=19, y0=26, dy=22, rows=5, ch=cbCh(root,suf);
  let g=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ch.name)} chord box, ${cbFt(fr)}">`;
  g+=base===1?`<rect x="${x0-1}" y="${y0-4}" width="${dx*5+2}" height="5" style="fill:var(--ink)"/>`:`<text x="${x0-11}" y="${y0+dy*0.65}" text-anchor="end" font-size="11" font-weight="600" style="fill:var(--ink)">${base}fr</text>`;
  for(let r=0;r<=rows;r++) g+=`<line x1="${x0}" x2="${x0+dx*5}" y1="${y0+r*dy}" y2="${y0+r*dy}" style="stroke:var(--ink)" stroke-width="${r?1:1.2}" opacity=".7"/>`;
  for(let s=0;s<6;s++) g+=`<line x1="${x0+s*dx}" x2="${x0+s*dx}" y1="${y0}" y2="${y0+rows*dy}" style="stroke:var(--ink)" stroke-width="${1.6-s*0.15}" opacity=".8"/>`;
  if(fg.barre){const b=fg.barre, y=y0+(b.f-base+0.5)*dy; g+=`<rect x="${x0+b.lo*dx-7}" y="${y-7}" width="${(b.hi-b.lo)*dx+14}" height="14" rx="7" style="fill:var(--ink)" opacity=".85"/>`;}
  fr.forEach((f,s)=>{const x=x0+s*dx;
    if(f==null){g+=`<text x="${x}" y="${y0-9}" text-anchor="middle" font-size="12" style="fill:var(--ink)" opacity=".7">×</text>`; return;}
    const iv=(pc(s,f)-root+12)%12, d=chordIv(ch,iv)[0];
    if(f===0){g+=`<circle cx="${x}" cy="${y0-12}" r="5" fill="none" stroke="${iv===0?COL[0]:'currentColor'}" stroke-width="${iv===0?2.4:1.4}"/>`; return;}
    const y=y0+(f-base+0.5)*dy, lab=mode==='deg'?d:(fg.fing[s]||''), deg=mode==='deg'||iv===0;
    g+=`<circle cx="${x}" cy="${y}" r="8.2" style="fill:${deg?COL[mode==='deg'?iv:0]:'var(--ink)'}"/><text x="${x}" y="${y+3.6}" text-anchor="middle" font-size="${String(lab).length>1?8:10}" font-weight="700" style="fill:${deg?'#14110d':'var(--surface)'}">${lab}</text>`;});
  return g+'</svg>';
}
// ---- a small sideways neck, frets 0 to 12, drawn like the big one: step 1 in the pop-up, where there's no big neck ----
function cbNeckSVG(b,step){
  const O=34, G=44, RH=24, P=16, N=12, W=O+G*N+6, H=P+RH*5+RH/2+22, sy=s=>P+(5-s)*RH, fx=f=>f===0?O/2:O+(f-0.5)*G;
  let o=`<svg class="cb-nsvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="The neck, frets 0 to 12">`;
  o+=`<rect x="${O}" y="${P-RH/2}" width="${G*N}" height="${RH*6}" rx="5" style="fill:var(--wood)"/>`;
  if(b.spot&&b.fr){const fz=b.fr.filter(f=>f>0); if(fz.length){const a=Math.min(...fz), z=Math.max(...fz); o+=`<rect x="${O+(a-1)*G}" y="${P-RH/2}" width="${(z-a+1)*G}" height="${RH*6}" fill="#F5E6C4" opacity=".1"/>`;}}
  for(let k=1;k<=N;k++) o+=`<line x1="${O+k*G}" y1="${P-RH/2}" x2="${O+k*G}" y2="${P+RH*5.5}" style="stroke:var(--fret)" stroke-width="2"/>`;
  o+=`<line x1="${O}" y1="${P-RH/2}" x2="${O}" y2="${P+RH*5.5}" style="stroke:var(--pearl)" stroke-width="7"/>`;
  [3,5,7,9].forEach(f=>o+=`<circle cx="${fx(f)}" cy="${P+2.5*RH}" r="5" style="fill:var(--pearl)" opacity=".55"/>`);
  [1.5,3.5].forEach(k=>o+=`<circle cx="${fx(12)}" cy="${P+k*RH}" r="5" style="fill:var(--pearl)" opacity=".55"/>`);
  for(let s=0;s<6;s++) o+=`<line x1="0" y1="${sy(s)}" x2="${O+G*N}" y2="${sy(s)}" stroke="#cfc8b8" stroke-width="${STR_W[s]}"/>`;
  const ly=P+RH*5.5+15;
  for(let f=0;f<=N;f++){const m=[3,5,7,9,12].includes(f); o+=`<text x="${fx(f)}" y="${ly}" text-anchor="middle" font-size="${f?11:9}" style="fill:var(${m?'--ink':'--muted'})"${m?' font-weight="600"':''}>${f||'open'}</text>`;}
  const ch=b.fr?cbCh(b.root,b.suf):null, FG=b.fr?cbFing(b.fr):null;
  if(step!==1&&FG&&FG.barre){const B=FG.barre; o+=`<rect x="${fx(B.f)-7}" y="${sy(B.hi)-8}" width="14" height="${sy(B.lo)-sy(B.hi)+16}" rx="7" fill="#2a1d12" style="stroke:var(--pearl)" stroke-width="2" opacity=".9"/>`;}
  for(let s=0;s<6;s++){
    if(step===1&&s<=2) for(let f=0;f<=N;f++){ if(pc(s,f)!==b.root) continue;
      const on=b.spot&&b.spot.s===s&&b.spot.f===f, x=fx(f), y=sy(s);
      o+=`<g class="cb-ring${on?' on':''}" data-cb="spot" data-tip="${esc(`<b>${cbSpotName({s,f})}</b>: build the chord with its root here.`)}" data-s="${s}" data-f="${f}" role="button" tabindex="0" aria-pressed="${!!on}" aria-label="Root on the ${cbSpotName({s,f})}"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="10.5" font-weight="700">${esc(cbSp(b.root))}</text></g>`;}
    if(step===1||!b.fr) continue;
    const f=b.fr[s], y=sy(s);
    if(f==null){o+=`<text x="${O/2}" y="${y+5}" text-anchor="middle" font-size="15" style="fill:var(--ink)" opacity=".8">×</text>`; continue;}
    const iv=(pc(s,f)-b.root+12)%12, t=chordIv(ch,iv)[0], x=fx(f);
    if(f===0){o+=`<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${COL[iv]}" stroke-width="3"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="10" font-weight="700" style="fill:var(--ink)">${t}</text>`; continue;}
    if(iv===0) o+=`<circle cx="${x}" cy="${y}" r="13" style="fill:var(--pearl)"/>`;
    o+=`<circle cx="${x}" cy="${y}" r="10.5" fill="${COL[iv]}"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="${t.length>1?9:11}" font-weight="700" fill="#14110d">${t}</text>`;
  }
  return o+'</svg>';
}
// ---- the builder's three steps. b: {root,suf,spot,fr} (the chord being built); ui: {step,mode}; o.id names its folds; o.big: step 1 uses the big neck ----
const cbFolds=id=>(saved.cbFold=saved.cbFold||{})[id]||(saved.cbFold[id]={});
const CB_STEP_TIP=['<b>Root</b>: where the chord’s root sits, on the 6th, 5th or 4th string. It’s the lowest note.','<b>Chord</b>: the chords on this root that fit in this spot.','<b>Voicing</b>: the ways to play the chord with its root in this spot.'];
function cbTip(root,suf,n){const ch=cbCh(root,suf); return `<b>${ch.name}</b> (${ch.roman}): ${formulaText(ch)}. ${n} voicing${n>1?'s':''} here.`;}
function cbHTML(b,ui,o){
  const fold=cbFolds(o.id), rn=(r,s)=>esc(cbCh(r,s).roman), tap=wide?'Click':'Tap', R=esc(cbSp(b.root));
  const isOn=v=>!!b.fr&&v.fr.join()===b.fr.join();
  const steps=[[1,'Root',b.spot?cbSpotName(b.spot):'not picked',!!b.spot],[2,'Chord',b.spot?esc(cbName(b.root,b.suf)):'—',!!b.fr],[3,'Voicing',b.fr?cbFt(b.fr):'—',!!b.fr]]
    .map(([n,l,v,done],i)=>`${i?'<span class="cb-sep" aria-hidden="true">›</span>':''}<button class="cb-step${ui.step===n?' on':''}${done?' done':''}" data-cb="step" data-n="${n}" data-tip="${esc(CB_STEP_TIP[n-1])}" aria-current="${ui.step===n?'step':'false'}"><span class="n">${done?'✓':n}</span><b>${l}</b><small>${v}</small></button>`).join('');
  const roots=Array.from({length:12},(_,i)=>(cur.key+i)%12).sort((x,y)=>x-y).map(p=>`<option value="${p}"${p===b.root?' selected':''}>${esc(cbSp(p))}</option>`).join('');
  const hint1=o.big?(ui.step===1?(o.on?`${tap} a gold ring on the neck above, or pick from the list.`:`Pick from the list, or ${tap.toLowerCase()} Root to ring its spots on the neck.`):'Click Root above to see the root spots on the neck again.'):(ui.step===1?`${tap} a gold ring on the neck, or pick from the list.`:'The shaded frets are where the voicing sits.');
  const p1=`<div class="cb-panel"><div class="cb-ph"><h3>1 · Where the ${R} root sits</h3><label class="cb-root"><span class="blab">Root</span><select class="cb-rootsel" aria-label="Root" data-tip="<b>Root</b>: the note the chord is built on. Its spots on the 6th, 5th and 4th strings are listed below.">${roots}</select></label><span class="hint">${hint1}</span></div>
    ${o.big?'':`<div class="cb-neck">${cbNeckSVG(b,ui.step)}</div>`}
    <div class="cb-rlist" role="group" aria-label="Root spots">${cbSpots(b.root).map(sp=>`<button class="chip" data-cb="spot" data-s="${sp.s}" data-f="${sp.f}" data-tip="${esc(`<b>${cbSpotName(sp)}</b>: build the chord with its root here, as the lowest note.`)}" aria-pressed="${!!(b.spot&&b.spot.s===sp.s&&b.spot.f===sp.f)}">${cbSpotName(sp)}</button>`).join('')}</div></div>`;
  const drawer=(p,head,short,peek,hint,body,on)=>`<div class="cb-panel cb-drawer${fold[p]?' shut':''}${on?'':' off'}"><div class="cb-dh"><button class="cb-fold" data-cb="fold" data-p="${p}" data-tip="Open or close this step. Closed, it shows its choices in one line." aria-expanded="${!fold[p]}"><span class="cb-chev" aria-hidden="true"></span><h3>${head}</h3><h3 class="short">${short}</h3></button><div class="cb-peek" role="group">${peek}</div>${hint}</div><div class="cb-dbody"><div class="cb-dinner">${body}</div></div></div>`;
  let p2, p3;
  if(!b.spot) p2=drawer('p2','2 · Chords on this root','2 · Chord','<p class="cb-none">Pick where the root sits first.</p>','','<p class="cb-none">Pick where the root sits first.</p>',false);
  else{
    const have=CB_TYPES.map(([suf])=>({suf,V:cbVoicings(b.root,suf,b.spot.s,b.spot.f)})).filter(c=>c.V.length);
    const pills=have.map(c=>{const on=c.suf===b.suf&&!!b.fr; return `<button class="chip" data-cb="suf" data-suf="${esc(c.suf)}" data-tip="${esc(cbTip(b.root,c.suf,c.V.length))}" aria-pressed="${on}">${on?'✓ ':''}${esc(cbName(b.root,c.suf))}</button>`;}).join('');
    const cards=have.map(c=>`<button class="cb-cc" data-cb="suf" data-suf="${esc(c.suf)}" data-tip="${esc(cbTip(b.root,c.suf,c.V.length))}" aria-pressed="${c.suf===b.suf&&!!b.fr}"><b>${esc(cbName(b.root,c.suf))}</b><span class="cb-rn">${rn(b.root,c.suf)}</span>${cbBox(c.V[0].fr,b.root,c.suf,ui.mode)}<small>${c.V.length} voicing${c.V.length>1?'s':''}</small></button>`).join('');
    p2=drawer('p2',`2 · ${R} chords with the root on the ${cbSpotName(b.spot)}`,'2 · Chord',pills,`<span class="hint">${have.length} of ${CB_TYPES.length} chord types fit here</span>`,
      `<div class="cb-car"><button class="cb-arr" data-cb="scroll" data-dir="-1" aria-label="Scroll left" data-tip="Back to the first chords.">‹</button><div class="cb-track">${cards}</div><button class="cb-arr" data-cb="scroll" data-dir="1" aria-label="Scroll right" data-tip="More chords on this root.">›</button></div>`,true);
  }
  const labs=`<span class="hint cb-labs">Labels in the dots: <button class="chip" data-cb="mode" data-v="fing" data-tip="Number each dot with the finger that frets it: 1 index to 4 pinky." aria-pressed="${ui.mode!=='deg'}">Fingers</button> <button class="chip" data-cb="mode" data-v="deg" data-tip="Label each dot with its degree in the chord: R, 3, 5 and so on." aria-pressed="${ui.mode==='deg'}">Degrees</button></span>`;
  if(!b.fr){const why=b.spot?`No ${esc(cbName(b.root,b.suf))} shape fits with the root here. Pick another chord.`:'Pick a root spot and a chord first.';
    p3=drawer('p3','3 · Voicings in this spot','3 · Voicing',`<p class="cb-none">${why}</p>`,labs,`<p class="cb-none">${why}</p>`,false);}
  else{
    const V=b.spot?cbVoicings(b.root,b.suf,b.spot.s,b.spot.f):[], mine=!V.some(isOn), ch=cbCh(b.root,b.suf), iv=cbIv(b.suf);
    const own={fr:b.fr,fg:cbFing(b.fr),snd:b.fr.filter(f=>f!=null).length,inner:0,miss:0}, L=mine?[own,...V]:V;
    const pills=L.map((v,i)=>{const on=isOn(v); return `<button class="chip" data-cb="v" data-i="${i}" data-tip="${esc(`<b>${cbFt(v.fr)}</b>: ${v===own?'the voicing you had':cbDescribe(v)}. Frets from ${tunLH()}.`)}" aria-pressed="${on}">${on?'✓ ':''}<code>${cbFt(v.fr)}</code>${on?`<small>${v===own?'the one you had':cbDescribe(v)}</small>`:''}</button>`;}).join('');
    const cards=L.map((v,i)=>`<button class="cb-vc" data-cb="v" data-i="${i}" data-tip="${esc(`<b>${cbFt(v.fr)}</b>: ${v===own?'the voicing you had':cbDescribe(v)}. Frets from ${tunLH()}.`)}" aria-pressed="${isOn(v)}">${cbBox(v.fr,b.root,b.suf,ui.mode)}<code>${cbFt(v.fr)}</code><small>${v===own?'The voicing you had':cbDescribe(v)}</small></button>`).join('');
    const tones=iv.map(x=>{const p=(b.root+x)%12, inV=b.fr.some((f,s)=>f!=null&&pc(s,f)===p), d=chordIv(ch,x); return `<span class="cb-tone" style="--c:${COL[x]}${inV?'':';opacity:.45'}"><b>${esc(cbSp(p))}</b><small>${x?d[0]:'root'}${inV?'':' (left out)'}</small></span>`;}).join('');
    p3=drawer('p3',`3 · ${esc(ch.name)} voicings${b.spot?` with the root on the ${cbSpotName(b.spot)}`:''}`,'3 · Voicing',pills,labs,
      `<div class="cb-vs">${cards}</div><div class="cb-res"><span class="cb-nm">${esc(ch.name)}</span><span class="cb-rn big">${esc(ch.roman)}</span><div class="cb-tones">${tones}</div><button class="btn primary cb-hear" data-cb="hear" data-tip="Hear the chord, strummed low to high.">▶ Hear it</button></div>`,true);
  }
  return `<div class="cb" data-cbid="${o.id}"><div class="cb-steps">${steps}</div>${p1}${p2}${p3}</div>`;
}
function cbAct(el,b,ui,o){ // a click in the builder: returns true when it changed something to redraw
  const k=el.dataset.cb, hear=fr=>{if(fr&&saved.sound) hearFrets(fr);};
  if(k==='step'){ui.step=+el.dataset.n; if(ui.step>1){cbFolds(o.id)['p'+ui.step]=false; save();} return true;}
  if(k==='fold'){const f=cbFolds(o.id); f[el.dataset.p]=!f[el.dataset.p]; save(); return true;}
  if(k==='mode'){ui.mode=el.dataset.v; return true;}
  if(k==='scroll'){const t=el.parentElement.querySelector('.cb-track'); if(t) t.scrollLeft+=+el.dataset.dir*400; return false;}
  if(k==='hear'){if(b.fr) hearFrets(b.fr); return false;}
  if(k==='spot'){b.spot={s:+el.dataset.s,f:+el.dataset.f}; const V=cbVoicings(b.root,b.suf,b.spot.s,b.spot.f); b.fr=V[0]?V[0].fr.slice():null; ui.step=2; hear(b.fr); return true;}
  if(k==='suf'){b.suf=el.dataset.suf; const V=b.spot?cbVoicings(b.root,b.suf,b.spot.s,b.spot.f):[]; b.fr=V[0]?V[0].fr.slice():null; ui.step=3; hear(b.fr); return true;}
  if(k==='v'){const V=b.spot?cbVoicings(b.root,b.suf,b.spot.s,b.spot.f):[], mine=b.fr&&!V.some(v=>v.fr.join()===b.fr.join()), L=mine?[{fr:b.fr},...V]:V, v=L[+el.dataset.i];
    if(v){b.fr=v.fr.slice(); ui.step=3; hear(b.fr);} return true;}
  return false;
}
function cbRedraw(host,draw){ // redraw, keeping the strips where they were scrolled and the focus on the same control
  const box=host.querySelector('.cb'), sc=box?[...box.querySelectorAll('.cb-track,.cb-peek,.cb-neck')].map(x=>x.scrollLeft):[];
  const a=document.activeElement, key=a&&box&&box.contains(a)&&a.dataset&&a.dataset.cb?['cb','n','p','suf','i','s','f','v','dir'].map(k=>a.dataset[k]??'').join('|'):null;
  draw();
  const nb=host.querySelector('.cb'); if(!nb) return;
  [...nb.querySelectorAll('.cb-track,.cb-peek,.cb-neck')].forEach((x,i)=>{if(sc[i]!=null) x.scrollLeft=sc[i];});
  if(key){const m=[...nb.querySelectorAll('[data-cb]')].find(x=>['cb','n','p','suf','i','s','f','v','dir'].map(k=>x.dataset[k]??'').join('|')===key); if(m) m.focus({preventScroll:true});}
}

// ---- Explore's builder: always on the page; step 1 rings the root spots on the big neck, and the chord you build shows there ----
// on: the builder is what you're working with, so the neck shows its rings or its chord; a click on a chord card, a shape or a note hands the neck back
st.cbx={b:{root:null,suf:'',spot:null,fr:null},ui:{step:1,mode:'fing'},on:false,rootSet:false};
function cbX(){const x=st.cbx; if(x.b.root==null||(!x.b.spot&&!x.rootSet)) x.b.root=cur.key; return x;} // until you pick, the root is the key's
const cbXOn=()=>st.mode==='explore'&&!exSong();
function cbXShown(){ // the built chord as Explore's neck shows it
  const x=cbX(); if(!cbXOn()||!x.on||!x.b.fr||x.ui.step===1) return null;
  return {ch:cbCh(x.b.root,x.b.suf),v:{frets:x.b.fr},cb:true};
}
function cbXRing(s,f){const x=cbX(); return cbXOn()&&x.on&&x.ui.step===1&&s<=2&&f<=12&&pc(s,f)===x.b.root;}
function cbXAct(el){
  const x=cbX();
  if(el.dataset.cb==='clear'){x.b.spot=null; x.b.fr=null; x.ui.step=1; x.rootSet=false;}
  else if(!cbAct(el,x.b,x.ui,{id:'explore'})&&x.on) return;
  x.on=true;
  st.lkPin=null; st.lkHov=null; st.lkFv=null; st.lkFh=null;
  cbRedraw(panel,()=>{renderPanel(); renderBoard();});
}
function cbXRoot(v){const x=cbX(); x.b.root=+v; x.rootSet=true; x.on=true; x.b.spot=null; x.b.fr=null; x.ui.step=1; st.lkPin=null; cbRedraw(panel,()=>{renderPanel(); renderBoard();});}
panel.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cb]'); if(el&&el.closest('#cbX')) cbXAct(el);});
panel.addEventListener('change',e=>{if(e.target.classList.contains('cb-rootsel')&&e.target.closest('#cbX')) cbXRoot(e.target.value);});

// ---------- your own progressions: saved in the log, so they sync; each keeps the key it was built in and moves with the focus key ----------
const mineList=()=>!logReady()?[]:Object.values(LOG.progs||{}).filter(p=>p&&!p.gone).sort((a,b)=>a.created-b.created);
function mineProg(id){if(id==='mine-sketch'){try{return st.sketch||null;}catch(e){return null;}} /* before start-up finishes there's no sketch yet */ if(!/^mine-/.test(id||'')||!logReady()) return null; const p=LOG.progs&&LOG.progs[id]; return p&&!p.gone?p:null;}
function mineBars(p,key=cur.key){ // its chords in a key, one per bar or two in a split bar: each chord's root and shape move by the same distance
  let d=((key-p.key)%12+12)%12; if(d>6) d-=12;
  const sp=key===cur.key?spellIn(cur.key,cur.A7):spellIn(key,MAJ); // the same spelling as cbSp, which isn't defined yet when the page first loads
  const one=x=>{const c=parseChord(x.name), suf=x.name.replace(/^[A-G][♯♭]?/,'').replace(/\/.*/,''), root=((c?c.root:0)+d+12)%12, fr=parseFrets(x.frets);
    return {name:sp(root)+suf,frets:fr?cbMove(fr,d):null};};
  return p.bars.flatMap((x,bar)=>{const S=x.segs&&x.segs.length>1?x.segs:[x];
    return S.map((y,k)=>({...one(y),bar,from:k/S.length,to:(k+1)/S.length}));});
}
const progName=id=>{const M=mineProg(id); return M?M.name:id==='one'?'One chord':(PROG_BY[id]||PROG_BY.pop).name;};

// ---------- the progression builder pop-up: the bars on the left, the chord builder for the bar you pick on the right ----------
let CP=null; // {id, name, from, bars:[{root,suf,spot,fr}], sel, ui, ctx, msg}
const cpEl=document.getElementById('cpm');
const cpOpen_=()=>!cpEl.hidden;
function cpBarsOf(id){ // a progression's bars as the builder's, voiced the way Drill voices them when it's the one playing
  if(id===D.prog&&cur.prog&&D.line==='prog') return cur.prog.map(p=>({...cbFrom(p.ch.name,p.voicing?p.voicing.frets:null),join:p.from>0}));
  const M=mineProg(id); if(M) return mineBars(M).map(x=>({...cbFrom(x.name,x.frets),join:x.from>0}));
  const names=id==='one'?[cur.chord.name]:progNames(followKey(),id); let near=null;
  return names.map(n=>{const c=parseChord(n), suf=cbSuf(n)??'', ff=c&&cbFirst(c.root,suf,near); if(ff){const fz=ff.v.fr.filter(f=>f>0); near=fz.length?Math.min(...fz):near;}
    return {root:c?c.root:cur.key,suf,spot:ff&&ff.spot,fr:ff&&ff.v.fr};});
}
function numToName(tok,key=cur.key){ // a roman numeral typed in the sketch, as a chord name in the key: vi is Am in C, ♭VII is B♭
  const m=/^([♭b#♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(.*)$/.exec(tok); if(!m) return null;
  const R=['I','II','III','IV','V','VI','VII'], i=R.indexOf(m[2].toUpperCase()), acc=/[#♯]/.test(m[1])?1:m[1]?-1:0, low=m[2]!==m[2].toUpperCase();
  const tl=letterOf(spellIn(key,MAJ)(key)), root=(key+MAJ[i]+acc+12)%12, nmR=nm(tl+i,root);
  let x=m[3].replace(/^o/,'°');
  const suf=low?(/^[°ø]/.test(x)?x:x.startsWith('maj')?'m'+x:'m'+x):x;
  return parseChord(nmR+suf)?nmR+suf:null;
}
function cpText(){ // the sketch's chords as you'd type them: one name a bar, [G G7] for a split bar
  return cpGroups().map(g=>g.length>1?`[${g.map(i=>cpSlotName(CP.bars[i])).join(' ')}]`:cpSlotName(CP.bars[g[0]])).join(' ');
}
const cpSlotName=x=>cbName(x.root,x.suf);
function cpGroups(){const G=[]; CP.bars.forEach((x,i)=>{if(x.join&&G.length&&G[G.length-1].length<4) G[G.length-1].push(i); else G.push([i]);}); return G;} // slots grouped into bars
function cpFromText(t){ // the typed chords: each keeps its voicing when the same chord sits in the same place
  const pre=String(t).replace(/[^\s\[\],|]+/g,tok=>parseChord(tok)?tok:numToName(tok)||tok), P=parseChords(pre);
  if(P.bad.length){CP.msg=`Not a chord: ${P.bad.slice(0,3).map(esc).join(', ')}`; return false;}
  if(!P.bars.length){CP.msg='Type at least one chord.'; return false;}
  const old=CP.bars; let near=null, j=0;
  CP.bars=P.bars.flatMap(segs=>segs.map((x,k)=>{const o=old[j++], c=parseChord(x.name), suf=cbSuf(x.name)??(c.rel.includes(3)&&!c.rel.includes(4)?'m':'');
    if(o&&o.root===c.root&&o.suf===suf&&o.fr){const fz=o.fr.filter(f=>f>0); if(fz.length) near=Math.min(...fz); return {...o,join:k>0};}
    const ff=cbFirst(c.root,suf,near); if(ff){const fz=ff.v.fr.filter(f=>f>0); if(fz.length) near=Math.min(...fz);}
    return {root:c.root,suf,spot:ff&&ff.spot,fr:ff&&ff.v.fr,join:k>0};}));
  CP.sel=Math.min(CP.sel,CP.bars.length-1); CP.ui.step=CP.bars[CP.sel].fr?3:1; CP.msg=''; return true;
}
function cpOpen(ctx,at){
  // the sketch pop-up: type or pick the chords, hear them loop, then open them in Drill or save them under Yours
  // ctx: 'drill' (the Over row, Edit, a bar's Edit), 'cedit' (Customize in the Exercises tab) or 'explore'; at: the bar to start on
  if(st.playing) pauseMet();
  st.pmenu=null;
  if(ctx==='song'){ // a song's chords: the part playing, saved back to the song
    const S=songProg(D.prog); if(!S||!cur.prog) return;
    const bar=cur.prog.find(p=>p.bar===(at||0))||cur.prog[0], k=songPart(D.prog)>=0?songPart(D.prog):bar.part, L=cur.prog.filter(p=>k<0||p.part===k);
    const bars=L.map(p=>({...cbFrom(p.ch.name,p.voicing?p.voicing.frets:null),join:p.from>0})), orig={};
    L.forEach(p=>{if(p.voicing&&!(p.ch.name in orig)) orig[p.ch.name]=fretText(p.voicing.frets);});
    const parts=songParts(LOG.skills[S.id]), pn=k>=0&&parts[k]?parts[k].name:'';
    CP={id:null,name:S.name,from:'pop',label:S.name,bars,sel:0,ui:{step:3,mode:'fing'},ctx,msg:'',song:{id:S.id,part:k,pn,orig},naming:false};
    const G=cpGroups(), b0=L.findIndex(p=>p===bar); CP.sel=Math.max(0,b0);
    CP.ui.step=CP.bars[CP.sel].fr?3:1; cpEl.hidden=false; hideTip(); cpRender(); return;}
  const src=ctx==='cedit'&&st.cedit?st.cedit.d.prog:ctx==='explore'?'pop':D.prog, M=src!=='mine-sketch'&&mineProg(src), SK=src==='mine-sketch'&&st.sketch;
  const from=M?M.from:SK?SK.from:src==='one'?'one':PROG_BY[src]?src:songProg(src)?src:'pop';
  const bars=SK?SK.slots.map(x=>({...x,spot:x.spot&&{...x.spot},fr:x.fr&&x.fr.slice()})):cpBarsOf((M||PROG_BY[src]||src==='one'||src===D.prog&&cur.prog)?src:'pop'), S=songProg(src);
  const label=M?M.name:SK?SK.label:src==='one'?cur.chord.name:S?S.name:progName(from);
  CP={id:M?M.id:null,name:M?M.name:S?`My ${S.name}`:`My ${src==='one'?cur.chord.name:progName(from)}`,from:from==='one'||S?'pop':from,label,bars,sel:0,ui:{step:3,mode:'fing'},ctx,msg:'',back:D.prog,naming:false};
  const G=cpGroups(); CP.sel=(G[Math.max(0,Math.min(at||0,G.length-1))]||[0])[0];
  CP.ui.step=CP.bars[CP.sel].fr?3:1;
  cpEl.hidden=false; hideTip(); cpRender();
  const n=document.getElementById('cpText'); if(n) n.focus({preventScroll:true});
}
function cpStop(){if(CP&&CP.play){clearTimeout(CP.play.timer); CP.play=null; cpEl.querySelectorAll('.cpm-bar.now').forEach(e=>e.classList.remove('now')); const b=cpEl.querySelector('[data-cp=play]'); if(b) b.textContent='▶ Play';}}
function cpPlay(){ // loop the sketch in the strum pattern at the tempo, without saving it or touching Drill
  if(CP.play){cpStop(); return;}
  if(!CP.bars.every(x=>x.fr)) return;
  ensureAC(); const G=cpGroups(), P=curPat(), step=60/saved.bpm/(P.res/4), bar=step*P.res;
  CP.play={bar:0,next:ac.currentTime+0.1,timer:0};
  const strumAt=(fr,t,up)=>{const ss=[0,1,2,3,4,5].filter(s=>fr[s]!=null); (up?ss.reverse():ss).forEach((s,j)=>toneAt(MIDI[s]+capo()+fr[s],t+j*0.012,0.2));};
  const tick=()=>{ if(!CP||!CP.play) return;
    while(CP.play.next<ac.currentTime+0.3){
      const g=G[CP.play.bar], t0=CP.play.next, bi=CP.play.bar;
      for(let k=0;k<P.res;k++){const c=P.steps[k]; if(c==='.'||stepKind(c)==='m') continue;
        const slot=CP.bars[g[Math.min(g.length-1,Math.floor(k/P.res*g.length))]], t=t0+k*step+(R.swing&&k%2?step/3:0); strumAt(slot.fr,t,!stepDown(c,k));}
      setTimeout(()=>{if(!CP||!CP.play) return; cpEl.querySelectorAll('.cpm-bar').forEach(e=>e.classList.toggle('now',+e.dataset.bar===bi));},Math.max(0,(t0-ac.currentTime)*1000));
      CP.play.next+=bar; CP.play.bar=(CP.play.bar+1)%G.length;}
    CP.play.timer=setTimeout(tick,80);};
  tick(); const b=cpEl.querySelector('[data-cp=play]'); if(b) b.textContent='■ Stop';
}
function cpTilesHTML(){
  return cpGroups().map((g,bi)=>{const on=g.includes(CP.sel), one=x=>{const ch=x.fr?cbCh(x.root,x.suf):null; return ch||{name:cpSlotName(x),roman:''};};
    const chs=g.map(i=>{const x=CP.bars[i], c=one(x); return `<button class="cpm-ch" data-cpbar="${i}" aria-pressed="${i===CP.sel}" data-tip="${esc(`<b>${esc(c.name)}</b>: pick its voicing below.`)}"><span class="nm">${esc(c.name)}<i>${esc(c.roman)}</i></span><code>${x.fr?cbFt(x.fr):'no voicing'}</code></button>`;}).join('');
    return `<div class="cpm-bar${on?' on':''}" draggable="true" data-bar="${bi}"><span class="grip" aria-hidden="true" data-tip="Drag to move this bar.">⋮⋮</span><span class="no">Bar ${bi+1}</span><div class="cpm-chs">${chs}</div>${cpGroups().length>1?`<button class="x" data-cpx="${bi}" aria-label="Remove bar ${bi+1}" data-tip="Remove bar ${bi+1}.">×</button>`:''}</div>`;}).join('')
    +`<button class="cpm-add" data-cp="add" data-tip="Add a bar at the end, a copy of the last one.">+ Bar</button>`;
}
function cpEdHTML(){
  const b=CP.bars[CP.sel], G=cpGroups(), bi=G.findIndex(g=>g.includes(CP.sel));
  return `<p class="cpm-now"><b>Bar ${bi+1} · ${esc(cpSlotName(b))}</b></p>${cbHTML(b,CP.ui,{id:'modal'})}`;
}
function cpFootHTML(){
  const ok=CP.bars.every(x=>x.fr), P=curPat();
  if(CP.song) return `<button class="btn primary play" data-cp="play"${ok?'':' disabled'} data-tip="Loop the chords at the tempo, in the strum pattern.">${CP.play?'■ Stop':'▶ Play'}</button>
    <div class="cpm-info"><span><b>${saved.bpm} bpm</b> · ${esc(R.pat==='custom'?'Your pattern':P.name)}</span><small role="status">${CP.msg||(ok?'Saves to the song':'Every chord needs a voicing first.')}</small></div><span class="sp"></span>
    <button class="btn" data-cp="close" data-tip="Close without changing the song.">Cancel</button><button class="btn primary" data-cp="use"${ok?'':' disabled'} data-tip="Save these chords and voicings to ${esc(CP.name)}.">Save to song</button>`;
  const save=CP.naming?`<label class="cpm-f cpm-name"><span class="blab">Name</span><input id="cpName" data-tip="The name it goes by in the Over row, under Yours." value="${esc(CP.name)}" autocomplete="off" spellcheck="false"></label><button class="btn primary" data-cp="use"${ok?'':' disabled'} data-tip="Save it under Yours and play it in Drill.">Save</button>`
    :`<button class="btn primary" data-cp="name"${ok?'':' disabled'} data-tip="Keep it under Yours, with a name, to use again.">${CP.id?'Save':'Save to Yours…'}</button>`;
  return `<button class="btn primary play" data-cp="play"${ok?'':' disabled'} data-tip="Loop the chords at the tempo, in the strum pattern. Nothing is saved.">${CP.play?'■ Stop':'▶ Play'}</button>
    <div class="cpm-info"><span><b>${saved.bpm} bpm</b> · ${esc(R.pat==='custom'?'Your pattern':P.name)}</span><small role="status">${CP.msg||(ok?CP.id?'Your progression':'Not saved':'Every chord needs a voicing first.')}</small></div><span class="sp"></span>
    ${CP.id?'<button class="btn" data-cp="del" data-tip="Delete this progression.">Delete</button>':''}<button class="btn" data-cp="close" data-tip="Close without keeping the sketch.">Cancel</button>${CP.ctx==='cedit'?'':`<button class="btn" data-cp="drill"${ok?'':' disabled'} data-tip="Play it in Drill with everything else you set there. It isn't saved.">Open in Drill</button>`}${save}`;
}
function cpRender(){
  if(!CP) return;
  const opts=[['',PROGS.filter(p=>p[0]!=='one').map(p=>[p[0],p[1]])],['Your progressions',mineList().map(p=>[p.id,p.name])]].filter(g=>g[1].length)
    .map(([g,L])=>{const o=L.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join(''); return g?`<optgroup label="${esc(g)}">${o}</optgroup>`:o;}).join('');
  cpEl.innerHTML=`<div class="cpm-panel" role="dialog" aria-modal="true" aria-labelledby="cpmT">
    <div class="cpm-head"><div><h2 id="cpmT">${CP.song?`Edit ${esc(CP.name)}${CP.song.pn?' · '+esc(CP.song.pn):''}`:CP.id?`Edit ${esc(CP.name)}`:'Sketch a progression'}</h2><p class="hint">In ${esc(keyName())} · ${CP.song?'saves to the song':CP.id?'your progression':`from ${esc(CP.label)}`}</p></div><button class="icon" data-cp="close" aria-label="Close" data-tip="Close without keeping the sketch.">✕</button></div>
    <div class="cpm-body">
      <div class="cpm-row"><label class="cpm-f cpm-type"><span class="blab">Chords</span><input id="cpText" value="${esc(cpText())}" autocomplete="off" spellcheck="false" data-tip="Type chord names (C Am F G) or numerals (I vi IV V). [G G7] splits a bar."></label>
        ${CP.song?'':`<label class="cpm-f"><span class="blab">Start from</span><select id="cpFrom" data-tip="<b>Start from</b>: load another progression’s chords. It replaces the bars."><option value="" selected disabled>${esc(CP.label)}</option>${opts}</select></label>`}</div>
      <p class="hint">Names or numerals. [G G7] splits a bar.</p>
      <div class="cpm-bars" id="cpTiles" role="group" aria-label="Bars">${cpTilesHTML()}</div>
      <div class="cpm-main" id="cpEd">${cpEdHTML()}</div></div>
    <div class="cpm-foot" id="cpFoot">${cpFootHTML()}</div></div>`;
}
function cpPart(){ // redraw everything but the text you're typing in
  const t=document.getElementById('cpTiles'), e=document.getElementById('cpEd'), f=document.getElementById('cpFoot'), x=document.getElementById('cpText');
  if(!t){cpRender(); return;}
  t.innerHTML=cpTilesHTML(); cbRedraw(e,()=>{e.innerHTML=cpEdHTML();}); f.innerHTML=cpFootHTML();
  if(x&&document.activeElement!==x) x.value=cpText();
}
function cpSaveSong(){ // the sketch back into the song: the part's chord text, and any voicing you changed
  const {id,part,orig}=CP.song, sk=LOG.skills[id]; if(!sk) return;
  const parts=songParts(sk).map(p=>({...p})), text=cpText();
  if(part>=0&&parts[part]) parts[part].text=text; else parts.splice(0,parts.length,{...(parts[0]||{name:'Verse'}),text});
  saveParts(id,parts);
  const vs={...(sk.voicings||{})};
  CP.bars.forEach(x=>{const n=cbName(x.root,x.suf), t=x.fr?fretText(x.fr):null; if(t&&orig[n]!==t) vs[n]=t;});
  setSong(id,{voicings:vs});
  cpStop(); cpEl.hidden=true; CP=null; refresh(); regen(); render();
}
function cpSave(){
  if(CP.song){cpSaveSong(); return;}
  const nmEl=document.getElementById('cpName'), name=((nmEl&&nmEl.value)||CP.name||'').trim()||'My progression', t=now(), id=CP.id||rid('mine-');
  LOG.progs=LOG.progs||{};
  const o=LOG.progs[id]||{id,created:t}, one=x=>({name:cbName(x.root,x.suf),frets:fretText(x.fr)});
  const bars=cpGroups().map(g=>g.length>1?{...one(CP.bars[g[0]]),segs:g.map(i=>one(CP.bars[i]))}:one(CP.bars[g[0]]));
  LOG.progs[id]={...o,id,name,key:cur.key,from:CP.from,bars,updated:t,gone:false};
  saveLog(); cpStop();
  const ctx=CP.ctx; cpEl.hidden=true; CP=null; st.sketch=null;
  if(ctx==='cedit'&&st.cedit) cchoose('prog',id); else{if(st.mode!=='drill') setMode('drill'); bchoose('prog',id);}
  render();
}
function cpToDrill(){ // play the sketch in Drill without saving it: it shows as Sketch in the Over row until you save or close it
  const G=cpGroups(), one=x=>({name:cbName(x.root,x.suf),frets:fretText(x.fr)});
  st.sketch={id:'mine-sketch',name:'Sketch (not saved)',label:CP.label,key:cur.key,from:CP.from,bars:G.map(g=>g.length>1?{...one(CP.bars[g[0]]),segs:g.map(i=>one(CP.bars[i]))}:one(CP.bars[g[0]])),
    slots:CP.bars.map(x=>({...x}))};
  cpStop(); cpEl.hidden=true; CP=null;
  if(st.mode!=='drill') setMode('drill'); bchoose('prog','mine-sketch'); render();
}
function mineDelete(id){
  // a deleted progression is marked gone (so the delete syncs); whatever used it goes back to the progression it started from
  const p=LOG.progs[id]; if(!p) return; const back=PROG_BY[p.from]?p.from:'pop';
  LOG.progs[id]={...p,gone:true,updated:now()}; saveLog(); st.cpDel=null;
  if(D.prog===id){D.prog=back; refresh(); fillSelects(); save(); regen();}
  if(st.cedit&&st.cedit.d.prog===id) cchoose('prog',back);
  render();
}
function mineEditBar(id,ctx){ // Edit and Delete beside one of your own progressions
  const p=mineProg(id); if(!p) return '';
  if(id==='mine-sketch') return `<div class="sh-edit mine-ed"><button class="chip" data-act="cpedit" data-id="${ctx}" data-tip="Change the sketch, or save it under Yours.">✎ Edit the sketch</button><span class="hint">Not saved yet.</span></div>`;
  const sure=st.cpDel===id, nm=esc(p.name);
  return `<div class="sh-edit mine-ed"><button class="chip" data-act="cpedit" data-id="${ctx}" data-tip="Change ${nm}: its name, bars, chords and where each one sits on the neck.">✎ Edit ${nm}</button><button class="chip${sure?' danger':''}" data-act="cpdel" data-id="${esc(id)}" data-tip="Delete ${nm}. ${tapWord()} twice to be sure; anything using it goes back to ${esc(progName(PROG_BY[p.from]?p.from:'pop'))}.">${sure?`${tapWord()} again to delete`:'Delete'}</button><span class="hint">${sure?`This removes ${nm} for good.`:'One of your progressions.'}</span></div>`;
}
function cpClose(){cpStop(); cpEl.hidden=true; CP=null; render();}
cpEl.addEventListener('click',e=>{
  if(!CP) return;
  if(e.target===cpEl){cpClose(); return;}
  const cbE=e.target.closest('[data-cb]');
  if(cbE){const b=CP.bars[CP.sel]; if(cbAct(cbE,b,CP.ui,{id:'modal'})){cpStop(); cpPart();} return;}
  const x=e.target.closest('[data-cpx]');
  if(x){const g=cpGroups()[+x.dataset.cpx]; cpStop(); CP.bars.splice(g[0],g.length); if(CP.bars[g[0]]) CP.bars[g[0]].join=false; CP.sel=Math.min(CP.sel,CP.bars.length-1); CP.ui.step=CP.bars[CP.sel].fr?3:1; cpPart(); return;}
  const bar=e.target.closest('[data-cpbar]');
  if(bar){CP.sel=+bar.dataset.cpbar; CP.ui.step=CP.bars[CP.sel].fr?3:1; cpPart(); const f=cpEl.querySelector(`[data-cpbar="${CP.sel}"]`); if(f) f.focus({preventScroll:true}); return;}
  const a=e.target.closest('[data-cp]'); if(!a) return;
  const k=a.dataset.cp;
  if(k==='close') cpClose();
  else if(k==='play') cpPlay();
  else if(k==='drill') cpToDrill();
  else if(k==='name'){if(CP.id){cpSave(); return;} CP.naming=true; cpPart(); const n=document.getElementById('cpName'); if(n){n.focus(); n.select();}}
  else if(k==='add'){const G=cpGroups(), g=G[G.length-1]; cpStop(); g.forEach((i,j)=>{const L=CP.bars[i]; CP.bars.push({...L,join:j>0,spot:L.spot&&{...L.spot},fr:L.fr&&L.fr.slice()});}); CP.sel=CP.bars.length-g.length; CP.ui.step=CP.bars[CP.sel].fr?3:1; cpPart();}
  else if(k==='use') cpSave();
  else if(k==='del'){
    if(!CP.msg.startsWith('Delete')){CP.msg=`Delete ${CP.name}? Click Delete again to remove it.`; cpPart(); return;}
    const id=CP.id; cpStop(); cpEl.hidden=true; CP=null; mineDelete(id);
  }
});
cpEl.addEventListener('keydown',e=>{
  if(!CP) return;
  if(e.key==='Escape'){e.stopPropagation(); cpClose(); return;}
  const t=e.target;
  if(e.key==='Enter'&&t.id==='cpName'){e.preventDefault(); cpSave(); return;}
  if((e.key==='Enter'||e.key===' ')&&t.matches&&t.matches('.cb-ring')){e.preventDefault(); t.click();}
});
cpEl.addEventListener('input',e=>{
  if(!CP) return;
  if(e.target.id==='cpName') CP.name=e.target.value;
  if(e.target.id==='cpText'){cpStop(); cpFromText(e.target.value); cpPart();}
});
cpEl.addEventListener('change',e=>{
  if(!CP) return;
  if(e.target.classList.contains('cb-rootsel')){const b=CP.bars[CP.sel]; b.root=+e.target.value; b.spot=null; b.fr=null; CP.ui.step=1; cpPart(); return;}
  if(e.target.id==='cpFrom'){cpStop(); CP.from=e.target.value; CP.label=progName(CP.from); if(!CP.id) CP.name=`My ${progName(CP.from)}`; CP.bars=cpBarsOf(CP.from); CP.sel=0; CP.ui.step=CP.bars[0].fr?3:1; cpRender();}
});
// drag a bar by its grip to move it
cpEl.addEventListener('dragstart',e=>{const b=e.target.closest&&e.target.closest('.cpm-bar'); if(!CP||!b) return; CP.drag=+b.dataset.bar; e.dataTransfer.effectAllowed='move'; try{e.dataTransfer.setData('text/plain',String(CP.drag));}catch(err){}});
cpEl.addEventListener('dragover',e=>{if(CP&&CP.drag!=null&&e.target.closest('.cpm-bar')) e.preventDefault();});
cpEl.addEventListener('drop',e=>{const b=e.target.closest('.cpm-bar'); if(!CP||CP.drag==null||!b) return; e.preventDefault();
  const G=cpGroups(), from=CP.drag, to=+b.dataset.bar; CP.drag=null; if(from===to) return; cpStop();
  const sel=CP.bars[CP.sel], order=G.map(g=>g.map(i=>CP.bars[i])), [m]=order.splice(from,1); order.splice(to,0,m);
  CP.bars=order.flat(); CP.sel=Math.max(0,CP.bars.indexOf(sel)); cpPart();});
cpEl.addEventListener('dragend',()=>{if(CP) CP.drag=null;});

// gpread: a small Guitar Pro reader for the note highway (3, 4 and 5; 6 and 7/8 through gpReadContainer below). No dependencies,
// runs in the browser or Node. Reads only what the highway needs: tracks and tunings, bars and time signatures, repeats, tempo
// changes, and each beat's notes with their techniques. GP3-5 details follow PyGuitarPro (LGPL) and TuxGuitar's readers.
(function(root){
// ---- Guitar Pro 6 (.gpx) and 7/8 (.gp): one XML score (GPIF) in two containers. A .gpx is BCFZ, Guitar Pro's own
// compression, around BCFS, a small file system of 4 KB sectors; a .gp is a zip. gpReadGpif reads the XML into the same
// song gpRead makes from a .gp5, so everything after it works unchanged. Format details follow alphaTab's readers (MPL).
function gpBcfz(u8){ // BCFZ: after "BCFZ" and the unpacked length, bit flags: 0 = up to 3 bytes as they are, 1 = copy from earlier
  const want=new DataView(u8.buffer,u8.byteOffset,u8.byteLength).getInt32(4,true);
  if(!(want>0&&want<256e6)) throw new Error('the Guitar Pro 6 file is damaged');
  const out=new Uint8Array(want), end=u8.length*8; let o=0, p=64;
  const EOF={}, bit=()=>{if(p>=end) throw EOF; const b=(u8[p>>3]>>(7-(p&7)))&1; p++; return b;};
  const bits=n=>{let v=0; for(let i=0;i<n;i++) v=(v<<1)|bit(); return v;};   // high bit first
  const rbits=n=>{let v=0; for(let i=0;i<n;i++) v|=bit()<<i; return v;};      // low bit first
  try{ while(o<want){
    if(bit()){const w=bits(4), off=rbits(w), n=Math.min(off,rbits(w)), src=o-off; if(src<0) throw new Error('the Guitar Pro 6 file is damaged'); for(let i=0;i<n&&o<want;i++) out[o++]=out[src+i];}
    else for(let n=rbits(2),i=0;i<n&&o<want;i++) out[o++]=bits(8);
  } }catch(e){ if(e!==EOF) throw e; } // Guitar Pro's own files may stop a little short of the length they give
  return out.subarray(0,o);
}
function gpBcfs(u8){ // BCFS: sector 1 on holds the file entries (type 2: a name, a size, then the numbers of its sectors)
  const d=u8.subarray(4), dv=new DataView(d.buffer,d.byteOffset,d.byteLength), SS=0x1000, files={};
  for(let off=SS;off+SS<=d.length;off+=SS){
    if(dv.getInt32(off,true)!==2) continue;
    let name=''; for(let i=0;i<127&&d[off+4+i];i++) name+=String.fromCharCode(d[off+4+i]);
    const size=dv.getInt32(off+0x8c,true), f=new Uint8Array(Math.max(0,size)); let o=0;
    for(let k=0,sec;o<size&&off+0x94+4*k+4<=d.length&&(sec=dv.getInt32(off+0x94+4*k,true))>0;k++){const part=d.subarray(sec*SS,Math.min(d.length,sec*SS+SS)), n=Math.min(part.length,size-o); f.set(part.subarray(0,n),o); o+=n;}
    files[name]=f;
  }
  return files;
}
// Raw deflate (RFC 1951), for the zip around a .gp; a small synchronous inflater, so reading a file stays one call.
function gpInflate(src,size){
  let out=new Uint8Array(size||Math.max(1024,src.length*4)), o=0, p=0, bb=0, bn=0;
  const grow=n=>{if(o+n<=out.length) return; const x=new Uint8Array(Math.max(out.length*2,o+n)); x.set(out); out=x;};
  const bits=n=>{while(bn<n){if(p>=src.length) throw new Error('the Guitar Pro file ends early, so it may be damaged'); bb|=src[p++]<<bn; bn+=8;} const v=bb&((1<<n)-1); bb>>>=n; bn-=n; return v;};
  const table=lens=>{const cnt=new Uint16Array(16), offs=new Uint16Array(16), sym=new Uint16Array(lens.length); for(const l of lens) cnt[l]++; cnt[0]=0; for(let i=1;i<16;i++) offs[i]=offs[i-1]+cnt[i-1]; lens.forEach((l,i)=>{if(l) sym[offs[l]++]=i;}); return {cnt,sym};};
  const decode=t=>{let code=0, first=0, idx=0; for(let l=1;l<16;l++){code|=bits(1); const c=t.cnt[l]; if(code-first<c) return t.sym[idx+code-first]; idx+=c; first=(first+c)<<1; code<<=1;} throw new Error('the Guitar Pro file is damaged');};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  let fixed=null, last=0;
  while(!last){
    last=bits(1); const type=bits(2);
    if(type===0){bb=0; bn=0; if(p+4>src.length) throw new Error('the Guitar Pro file is damaged'); const len=src[p]|src[p+1]<<8; p+=4; grow(len); out.set(src.subarray(p,p+len),o); o+=len; p+=len; continue;}
    let lt, dt;
    if(type===1){ if(!fixed){const l=new Array(288).fill(8,0,144).fill(9,144,256).fill(7,256,280).fill(8,280,288); fixed=[table(l),table(new Array(30).fill(5))];} [lt,dt]=fixed; }
    else if(type===2){
      const hl=bits(5)+257, hd=bits(5)+1, hc=bits(4)+4, ORD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], cl=new Array(19).fill(0);
      for(let i=0;i<hc;i++) cl[ORD[i]]=bits(3);
      const ct=table(cl), L=[];
      while(L.length<hl+hd){const s=decode(ct); if(s<16) L.push(s); else if(s===16){const r=L[L.length-1], n=3+bits(2); for(let i=0;i<n;i++) L.push(r);} else {const n=s===17?3+bits(3):11+bits(7); for(let i=0;i<n;i++) L.push(0);}}
      lt=table(L.slice(0,hl)); dt=table(L.slice(hl,hl+hd));
    } else throw new Error('the Guitar Pro file is damaged');
    for(;;){
      const s=decode(lt);
      if(s<256){grow(1); out[o++]=s; continue;}
      if(s===256) break;
      const len=LB[s-257]+bits(LE[s-257]), ds=decode(dt), dist=DB[ds]+bits(DE[ds]);
      if(dist>o) throw new Error('the Guitar Pro file is damaged');
      grow(len); for(let i=0;i<len;i++,o++) out[o]=out[o-dist];
    }
  }
  return out.subarray(0,o);
}
const gpUtf8=u8=>{ if(typeof TextDecoder!=='undefined') return new TextDecoder('utf-8').decode(u8);
  let s='', i=0; while(i<u8.length){const c=u8[i++]; s+=String.fromCodePoint(c<0x80?c:c<0xe0?(c&31)<<6|u8[i++]&63:c<0xf0?(c&15)<<12|(u8[i++]&63)<<6|u8[i++]&63:(c&7)<<18|(u8[i++]&63)<<12|(u8[i++]&63)<<6|u8[i++]&63);} return s; };
function gpUnzip(u8){ // the zip's central directory, then each entry: stored or deflated
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength), files={}; let e=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--) if(dv.getUint32(i,true)===0x06054b50){e=i;break;}
  if(e<0) throw new Error('the Guitar Pro 7 file is damaged (its zip directory is missing)');
  let p=dv.getUint32(e+16,true);
  for(let n=dv.getUint16(e+10,true),k=0;k<n&&p+46<=u8.length;k++){
    if(dv.getUint32(p,true)!==0x02014b50) break;
    const meth=dv.getUint16(p+10,true), csz=dv.getUint32(p+20,true), usz=dv.getUint32(p+24,true), nl=dv.getUint16(p+28,true), xl=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), lo=dv.getUint32(p+42,true);
    const name=gpUtf8(u8.subarray(p+46,p+46+nl)); p+=46+nl+xl+cl;
    const at=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true), raw=u8.subarray(at,at+csz);
    files[name]=()=>meth===0?raw:meth===8?gpInflate(raw,usz):(()=>{throw new Error('the Guitar Pro file uses a zip method fretmap can’t read');})();
  }
  return files;
}
// A small XML reader: elements {n, a (attributes), c (child elements), t (text)}. GPIF has no mixed content worth keeping.
function gpXml(s){
  const ent=x=>x.indexOf('&')<0?x:x.replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1)):{lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}[e.toLowerCase()]);
  const root={n:'#',a:{},c:[],t:''}, stack=[root];
  const re=/<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/([^\s>]+)\s*>|<([^\s/>!?]+)([^>]*?)(\/?)>|([^<]+)/g;
  let m;
  while((m=re.exec(s))){
    const top=stack[stack.length-1];
    if(m[1]!=null) top.t+=m[1];
    else if(m[2]){ if(stack.length>1) stack.pop(); }
    else if(m[3]){
      const el={n:m[3],a:{},c:[],t:''}; let am; const ar=/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
      while((am=ar.exec(m[4]))) el.a[am[1]]=ent(am[3]??am[4]);
      top.c.push(el); if(!m[5]) stack.push(el);
    }
    else if(m[6]) top.t+=ent(m[6]);
  }
  return root;
}
function gpReadGpif(xml,format){
  const X=gpXml(xml), G=X.c.find(e=>e.n==='GPIF');
  if(!G) throw new Error('it isn’t a Guitar Pro file (no score inside)');
  const kid=(e,n)=>e&&e.c.find(x=>x.n===n), kids=(e,n)=>e?e.c.filter(x=>x.n===n):[], txt=e=>e?e.t.trim():'';
  const at=(e,...path)=>{for(const n of path) e=kid(e,n); return e;}, T=(e,...path)=>txt(at(e,...path));
  const ids=s=>s?s.split(/\s+/).filter(Boolean).map(Number):[];
  const byId=(name,item)=>{const o={}; for(const e of kids(kid(G,name),item)) o[e.a.id]=e; return o;};
  const props=e=>{const o={}; for(const p of kids(kid(e,'Properties'),'Property')) o[p.a.name]=p; return o;};
  const on=p=>!!p&&(!!kid(p,'Enable')||/^true$/i.test(T(p,'Enable')));
  const S=kid(G,'Score'), MT=kid(G,'MasterTrack');
  const song={format,version:format==='gpx'?'Guitar Pro 6':'Guitar Pro 7',tracks:[],bars:[],tempos:[],
    title:T(S,'Title'),subtitle:T(S,'SubTitle'),artist:T(S,'Artist'),album:T(S,'Album'),words:T(S,'Words'),music:T(S,'Music'),
    copyright:T(S,'Copyright'),tab:T(S,'Tabber'),instructions:T(S,'Instructions')};
  const TR=byId('Tracks','Track'), BARS=byId('Bars','Bar'), VOI=byId('Voices','Voice'), BEATS=byId('Beats','Beat'), NOTES=byId('Notes','Note'), RHY=byId('Rhythms','Rhythm');
  const tOrder=ids(T(MT,'Tracks')); const tIds=tOrder.length?tOrder:Object.keys(TR).map(Number);
  // tracks: tuning (GPIF lists it low to high; the song keeps string 1, the highest, first), capo, drums
  const diag=[], barAt=[]; let nStaves=0; // MasterBar's Bars list one bar per staff (a Guitar Pro 7 piano has two); a track reads its first
  for(const id of tIds){
    const t=TR[id], ns=Math.max(1,kids(kid(t,'Staves'),'Staff').length); nStaves+=ns; if(!t) continue; barAt.push(nStaves-ns);
    const staff=at(t,'Staves','Staff'), P={...props(t),...props(staff)};
    const pit=ids(T(P.Tuning,'Pitches')), gm=kid(t,'GeneralMidi')||at(t,'MidiConnection');
    const perc=/drm|drum|perc/i.test((kid(t,'Instrument')||{a:{}}).a.ref||'')||/drumkit/i.test(T(t,'InstrumentSet','Type'))||(gm&&gm.a.table==='Percussion')||T(gm,'PrimaryChannel')==='9';
    const tr={name:T(t,'Name'),perc:!!perc,beats:[],tuning:perc?[]:pit.slice().reverse(),frets:24,capo:+T(P.CapoFret,'Fret')||0};
    song.tracks.push(tr);
    const names={}; for(const it of kids(at(P.DiagramCollection,'Items'),'Item')) names[it.a.id]=(it.a.name||'').trim(); diag.push(names);
  }
  // bars: time signature, repeats (count = times played, so close = count - 1), alternate endings as a mask, sections
  const MB=kids(kid(G,'MasterBars'),'MasterBar'), TPQ=960; let tick=0, prev=null;
  const k0=at(MB[0],'Key'); song.keySig=+T(k0,'AccidentalCount')||0;
  MB.forEach((mb,b)=>{
    const tm=/^(\d+)\/(\d+)$/.exec(T(mb,'Time')), rp=kid(mb,'Repeat'), sec=kid(mb,'Section');
    const h={num:tm?+tm[1]:prev?prev.num:4,den:tm?+tm[2]:prev?prev.den:4,open:!!rp&&rp.a.start==='true',close:rp&&rp.a.end==='true'?Math.max(1,(+rp.a.count||2)-1):0,alt:0,
      marker:sec?(T(sec,'Text')||T(sec,'Letter')):'',feel:{Triplet8th:8,Triplet16th:16}[T(mb,'TripletFeel')]||0};
    for(const n of ids(T(mb,'AlternateEndings'))) if(n>=1&&n<=8) h.alt|=1<<(n-1);
    h.start=tick; h.len=Math.round(h.num*TPQ*4/h.den); song.bars.push(h); prev=h; tick+=h.len;
  });
  // tempo: "bpm unit", the unit 1 = eighth, 2 = quarter, 3 = dotted quarter, 4 = half, 5 = dotted half; kept in quarters
  for(const a of kids(at(MT,'Automations'),'Automation')){
    if(T(a,'Type')!=='Tempo') continue;
    const v=T(a,'Value').split(/\s+/), bpm=+v[0]*({1:.5,2:1,3:1.5,4:2,5:3}[v[1]]||1), h=song.bars[+T(a,'Bar')||0];
    if(bpm>0&&h) song.tempos.push({t:h.start+Math.round(Math.max(0,Math.min(1,+T(a,'Position')||0))*h.len),bpm:Math.round(bpm*100)/100});
  }
  song.tempos.sort((a,b)=>a.t-b.t);
  song.tempo=song.tempos.length&&song.tempos[0].t===0?song.tempos[0].bpm:120;
  if(song.tempos.length&&song.tempos[0].t===0) song.tempos.shift(); // gpRead keeps the opening tempo in song.tempo, changes in tempos
  // the notes
  const VAL={Whole:1,Half:2,Quarter:4,Eighth:8,'16th':16,'32nd':32,'64th':64,'128th':128};
  const rhythm={}; for(const id in RHY){
    const r=RHY[id], v=VAL[T(r,'NoteValue')]||4, dots=+((kid(r,'AugmentationDot')||{a:{}}).a.count||0);
    let d=TPQ*4/v*(dots===1?1.5:dots===2?1.75:dots===3?1.875:1), tup=0;
    for(const tn of ['PrimaryTuplet','SecondaryTuplet']){const e=kid(r,tn); if(e&&+e.a.num>0&&+e.a.den>0&&+e.a.num!==+e.a.den){d=d*+e.a.den/+e.a.num; if(!tup) tup=+e.a.num;}}
    rhythm[id]={d,v,dots,tup};
  }
  const SLIDE=f=>f&2?'legato':f&1?'shift':f&4?'outDown':f&8?'outUp':f&0x10?'inBelow':f&0x20?'inAbove':null;
  const HARM={Natural:'N',Artificial:'A',Pinch:'P',Tap:'T',Semi:'S',Feedback:'A'}, LH={P:0,I:1,M:2,A:3,C:4};
  const TREM={'1/2':1,'1/4':2,'1/8':3};
  const fl=(P,n)=>+T(P[n],'Float');
  song.tracks.forEach((tr,ti)=>{
    const last={}, nStr=tr.tuning.length;
    MB.forEach((mb,b)=>{
      const h=song.bars[b], bar=BARS[ids(T(mb,'Bars'))[barAt[ti]]]; if(!bar) return;
      ids(T(bar,'Voices')).forEach((vid,voice)=>{
        const V=VOI[vid]; if(vid<0||!V) return;
        let t=h.start, grace=[];
        for(const bid of ids(T(V,'Beats'))){
          const B=BEATS[bid]; if(!B) continue;
          const R=rhythm[(kid(B,'Rhythm')||{a:{}}).a.ref]||{d:TPQ,v:4,dots:0,tup:0}, BP=props(B);
          const notes=[];
          for(const nid of ids(T(B,'Notes'))){
            const N=NOTES[nid]; if(!N) continue;
            const P=props(N), sx=T(P.String,'String'), tie=kid(N,'Tie');
            let n;
            if(tr.perc) n={s:1,f:+T(P.Midi,'Number')||0};
            else{ if(sx===''||!nStr) continue; const si=+sx; if(si<0||si>=nStr) continue; n={s:nStr-si,f:+T(P.Fret,'Fret')||0}; }
            if(tie&&tie.a.destination==='true'){n.tie=true; if(T(P.Fret,'Fret')===''&&last[n.s]!=null) n.f=last[n.s];}
            if(on(P.Muted)) n.dead=true;
            if(kid(N,'AntiAccent')) n.ghost=true;
            const ac=+T(N,'Accent')||0; if(ac&1) n.stacc=true; if(ac&4) n.accent=2; else if(ac&8) n.accent=1;
            if(on(P.PalmMuted)) n.pm=true;
            if(kid(N,'LetRing')) n.ring=true;
            if(kid(N,'Vibrato')) n.vib=true;
            if(on(P.HopoOrigin)) n.hammer=true;
            if(P.Slide){const s_=SLIDE(+T(P.Slide,'Flags')||0); if(s_) n.slide=s_;}
            if(on(P.Bended)){
              const pts=[{pos:0,val:fl(P,'BendOriginValue')/50}];
              if(P.BendMiddleValue){const mv=fl(P,'BendMiddleValue')/50; pts.push({pos:(P.BendMiddleOffset1?fl(P,'BendMiddleOffset1'):50)/100,val:mv}); if(P.BendMiddleOffset2&&fl(P,'BendMiddleOffset2')!==fl(P,'BendMiddleOffset1')) pts.push({pos:fl(P,'BendMiddleOffset2')/100,val:mv});}
              pts.push({pos:(P.BendDestinationOffset?fl(P,'BendDestinationOffset'):100)/100,val:(P.BendDestinationValue?fl(P,'BendDestinationValue'):pts[pts.length-1].val*50)/50});
              n.bend=pts.map(q=>({pos:Math.max(0,Math.min(1,q.pos||0)),val:q.val||0}));
            }
            const ht=T(P.HarmonicType,'HType'); if(ht&&ht!=='NoHarmonic') n.harm=HARM[ht]||'H';
            const lf=T(N,'LeftFingering'); if(lf in LH) n.lh=LH[lf];
            const tl=T(N,'Trill'); if(tl!=='') n.trill=+tl;
            const tm=TREM[T(B,'Tremolo')]; if(tm) n.trem=tm;
            if(!n.dead) last[n.s]=n.f;
            notes.push(n);
          }
          if(kid(B,'GraceNotes')){ grace=notes; continue; } // a grace note takes no time in the bar: it goes on the next beat's note
          const beat={bar:b,t:Math.round(t),d:Math.round(R.d),notes,voice,v:R.v};
          if(R.dots) beat.dot=R.dots; if(R.tup) beat.tup=R.tup;
          if(!notes.length) beat.rest=true;
          for(const gn of grace){const m=notes.find(n=>n.s===gn.s)||notes[0]; if(m&&!gn.dead) m.grace={f:gn.f};} grace=[];
          const ch=T(B,'Chord'); if(ch!==''&&diag[ti][ch]) beat.chordName=diag[ti][ch];
          const ft=T(B,'FreeText'); if(ft) beat.text=ft;
          const pk=T(BP.PickStroke,'Direction'); if(pk) beat.pick=/up/i.test(pk)?'up':'down';
          const br=T(BP.Brush,'Direction'); if(br) beat.stroke=/up/i.test(br)?'up':'down';
          if(on(BP.Slapped)) beat.slap=1; else if(on(BP.Popped)) beat.slap=2;
          if(on(BP.WhammyBar)) beat.whammy=true;
          tr.beats.push(beat); t+=R.d;
        }
      });
    });
    tr.beats.sort((a,b)=>a.t-b.t||a.voice-b.voice);
  });
  return song;
}
function gpReadContainer(u8){
  const head=String.fromCharCode(...u8.subarray(0,4));
  let files, fmt;
  if(head==='BCFZ'){files=gpBcfs(gpBcfz(u8)); fmt='gpx';}
  else if(head==='BCFS'){files=gpBcfs(u8); fmt='gpx';}
  else{ const z=gpUnzip(u8), k=Object.keys(z).find(n=>/(^|\/)score\.gpif$/i.test(n)); if(!k) throw new Error('it isn’t a Guitar Pro 7 or 8 file (no score inside the zip)'); files={'score.gpif':z[k]()}; fmt='gp'; }
  const x=files['score.gpif']; if(!x) throw new Error('it isn’t a Guitar Pro 6 file (no score inside)');
  return gpReadGpif(gpUtf8(x),fmt);
}
function gpRead(buf){
  const u8=buf instanceof Uint8Array?buf:new Uint8Array(buf), dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  let p=0;
  const need=n=>{if(p+n>u8.length) throw new Error('the file ends early, so it may be damaged');};
  const U8=()=>{need(1);return u8[p++];}, I8=()=>{need(1);return dv.getInt8(p++);}, BOOL=()=>U8()!==0;
  const I16=()=>{need(2);const v=dv.getInt16(p,true);p+=2;return v;}, I32=()=>{need(4);const v=dv.getInt32(p,true);p+=4;return v;};
  const SKIP=n=>{need(n);p+=n;};
  const dec=typeof TextDecoder!=='undefined'?new TextDecoder('windows-1252'):{decode:a=>String.fromCharCode(...a)}; // names are Windows text
  const STR=(len,size)=>{need(size);const s=dec.decode(u8.subarray(p,p+Math.min(len,size)));p+=size;return s;};
  const BSTR=size=>{const len=U8();return STR(len,size);};           // byte length, then a fixed-size field
  const IBSTR=()=>{const n=I32();const len=U8();return STR(len,Math.max(0,n-1));}; // int size, then byte length
  const ISTR=()=>{const n=I32();return STR(n,n);};

  const head=String.fromCharCode(...u8.subarray(0,4));
  if(head==='BCFZ'||head==='BCFS'||head==='PK\x03\x04') return gpReadContainer(u8); // Guitar Pro 6 (.gpx) or 7/8 (.gp)
  if(u8.length<31) throw new Error('it isn’t a Guitar Pro file');
  const ver=BSTR(30), m=/^(FICHIER GUITAR PRO|CLIPBOARD) [vL]?(\d)\.(\d+)/.exec(ver);
  if(!m||+m[2]<3||+m[2]>5) throw new Error('it isn’t a Guitar Pro file');
  const V=+m[2], sub=+m[3], v500=V===5&&sub===0, clip=m[1]==='CLIPBOARD';
  if(clip) throw new Error('it’s a Guitar Pro clipboard file, not a song');
  const song={format:'gp'+V,version:ver,tracks:[],bars:[],tempos:[]};

  // info
  song.title=IBSTR(); song.subtitle=IBSTR(); song.artist=IBSTR(); song.album=IBSTR(); song.words=IBSTR();
  if(V===5) song.music=IBSTR();
  song.copyright=IBSTR(); song.tab=IBSTR(); song.instructions=IBSTR();
  for(let n=I32(),i=0;i<n;i++) IBSTR();
  let triplet=false;
  if(V<5) triplet=BOOL();
  if(V>=4){ I32(); for(let i=0;i<5;i++){I32(); ISTR();} } // lyrics
  if(V===5){
    if(!v500){I32();I32();SKIP(11);} // master volume, reserved, equalizer
    SKIP(4*7+2); for(let i=0;i<10;i++) IBSTR(); // page setup
    IBSTR(); // tempo name
  }
  song.tempo=I32();
  if(V===5&&!v500) BOOL();
  if(V===5){song.keySig=I8();I32();} else {song.keySig=I32(); if(V===4) I8();} // key signature (sharps +, flats -), octave
  const chans=[]; for(let i=0;i<64;i++){chans.push({inst:I32()}); SKIP(6+2);}
  if(V===5){SKIP(19*2); I32();} // directions (coda, segno...) and master reverb
  const nBars=I32(), nTracks=I32();

  // bar headers
  let prev=null;
  for(let b=0;b<nBars;b++){
    if(V===5&&b>0) SKIP(1);
    const fl=U8(), h={num:prev?prev.num:4,den:prev?prev.den:4,open:!!(fl&4),close:0,alt:0,marker:'',feel:triplet?8:0};
    if(fl&1) h.num=I8(); if(fl&2) h.den=I8();
    if(fl&8) h.close=I8();
    if(V<5){ if(fl&0x10){const v=U8(); let ex=0; for(let i=song.bars.length-1;i>=0;i--){if(song.bars[i].open) break; ex|=song.bars[i].alt;} h.alt=((1<<v)-1)^ex;} if(fl&0x20){h.marker=IBSTR();SKIP(4);} if(fl&0x40) SKIP(2); }
    else{
      if(fl&0x20){h.marker=IBSTR();SKIP(4);} if(fl&0x40) SKIP(2); if(fl&0x10) h.alt=U8();
      if(h.close>0) h.close-=1; // GP5 stores play count + 1
      if(fl&3) SKIP(4); if(!(fl&0x10)) SKIP(1);
      h.feel=[0,8,16][U8()]||0;
    }
    song.bars.push(h); prev=h;
  }
  // GP3/4 alternative bits are a mask; keep them as given

  // tracks
  for(let t=0;t<nTracks;t++){
    if(V===5&&(t===0||v500)) SKIP(1);
    const fl=U8(), tr={name:BSTR(40).trim(),perc:!!(fl&1),beats:[]};
    const ns=I32(), tun=[]; for(let i=0;i<7;i++){const x=I32(); if(i<ns) tun.push(x);}
    tr.tuning=tun; // MIDI notes, string 1 (highest) first
    I32(); const ch=I32()-1; I32(); if(ch===9) tr.perc=true;
    tr.frets=I32(); tr.capo=I32(); SKIP(4);
    if(V===5){
      I16(); U8(); U8(); U8(); I32(); I32(); I32(); SKIP(12);
      I32();I32();I32(); if(v500){I16();SKIP(1);} else I32();
      if(!v500){SKIP(4); IBSTR(); IBSTR();}
    }
    song.tracks.push(tr);
  }
  if(V===5) SKIP(v500?2:1);

  // the notes
  const TPQ=960;
  const bend=()=>{ U8(); I32(); const pts=[]; for(let n=I32(),i=0;i<n;i++){pts.push({pos:I32()/60,val:I32()/50}); BOOL();} return pts.length?pts:null; }; // val in semitones
  let tick=0;
  const last=song.tracks.map(()=>({})); // last fret per string, for ties
  for(let b=0;b<nBars;b++){
    const h=song.bars[b]; h.start=tick; h.len=Math.round(h.num*TPQ*4/h.den);
    for(let t=0;t<nTracks;t++){
      const tr=song.tracks[t];
      for(let voice=0;voice<(V===5?2:1);voice++){
        let at=tick;
        for(let nb=I32(),k=0;k<nb;k++){
          const fl=U8(); let status=1; if(fl&0x40) status=U8();
          const dv_=I8(); let dur=TPQ*4/Math.pow(2,dv_+2); if(fl&1) dur*=1.5;
          let tup=0; if(fl&0x20){const tp=I32(), times={3:2,5:4,6:4,7:4,9:8,10:8,11:8,12:8,13:8}[tp]; if(times){dur=dur*times/tp; tup=tp;}}
          dur=Math.round(dur);
          const beat={bar:b,t:at,d:dur,notes:[],voice,v:Math.pow(2,dv_+2)}; if(fl&1) beat.dot=true; if(tup) beat.tup=tup;
          if(fl&2){ // chord diagram
            const nf=BOOL();
            if(!nf){beat.chordName=IBSTR(); if(I32()) SKIP(24);}
            else if(V===3){BOOL();SKIP(3);SKIP(20);BOOL();beat.chordName=BSTR(22);SKIP(16);SKIP(24);SKIP(4+24);SKIP(7);SKIP(1);}
            else{BOOL();SKIP(3);SKIP(3);SKIP(8);BOOL();beat.chordName=BSTR(22);SKIP(3);SKIP(4);SKIP(28);SKIP(1+15);SKIP(7);SKIP(1);SKIP(7);SKIP(1);}
          }
          if(fl&4) beat.text=IBSTR();
          let bvib=false, bharm=null;
          if(fl&8){
            if(V===3){const f1=U8(); bvib=!!(f1&3); if(f1&0x20){const s=U8(); I32(); if(s) beat.slap=s; else beat.whammy=true;} if(f1&0x40){const d=I8(),u=I8(); beat.stroke=u>0?'up':d>0?'down':null;} if(f1&4) bharm='N'; if(f1&8) bharm='A';}
            else{const f1=I8(), f2=I8(); if(f1&0x20) beat.slap=I8(); if(f2&4){bend(); beat.whammy=true;} if(f1&0x40){const d=I8(),u=I8(); beat.stroke=u>0?'up':d>0?'down':null; if(V===5&&beat.stroke) beat.stroke=beat.stroke==='up'?'down':'up';} if(f2&2) beat.pick=[null,'up','down'][I8()]||null;}
          }
          if(fl&0x10){ // mix table: tempo changes live here
            I8(); if(V===5){I32();I32();I32(); if(v500){I16();SKIP(1);} else I32(); if(v500) SKIP(1);}
            const vals=[I8(),I8(),I8(),I8(),I8(),I8()]; if(V===5) IBSTR(); const tempo=I32();
            vals.forEach(x=>{if(x>=0) I8();});
            if(tempo>=0){I8(); if(V===5&&!v500) BOOL(); song.tempos.push({t:at,bpm:tempo});}
            if(V>=4) I8(); if(V===5){I8(); if(!v500){IBSTR();IBSTR();}}
          }
          const sf=U8();
          for(let s=1;s<=tr.tuning.length;s++){
            if(!(sf&(1<<(7-s)))) continue;
            const nf=U8(), n={s,f:0};
            if(V===5&&(nf&2)) n.accent=2;
            if(nf&4) n.ghost=true; if(nf&0x40) n.accent=1;
            let type=1; if(nf&0x20) type=U8();
            if(V<5&&(nf&1)) SKIP(2);
            if(nf&0x10) I8();
            if(nf&0x20){const f=I8(); n.f=f;}
            if(type===2){n.tie=true; n.f=last[t][s]??n.f;}
            if(type===3) n.dead=true;
            if(nf&0x80){const l=I8(),r=I8(); if(l>=0) n.lh=l;}
            if(V===5&&(nf&1)) SKIP(8);
            if(V===5) U8();
            if(bvib) n.vib=true; if(bharm) n.harm=bharm;
            if(nf&8){
              if(V===3){const ef=U8(); if(ef&2) n.hammer=true; if(ef&8) n.ring=true; if(ef&1) n.bend=bend(); if(ef&0x10){n.grace={f:I8()};U8();U8();I8();} if(ef&4) n.slide='shift';}
              else{
                const e1=I8(), e2=I8();
                if(e1&2) n.hammer=true; if(e1&8) n.ring=true; if(e2&1) n.stacc=true; if(e2&2) n.pm=true; if(e2&0x40) n.vib=true;
                if(e1&1) n.bend=bend();
                if(e1&0x10){ if(V===5){n.grace={f:U8()};U8();U8();U8();U8();} else {n.grace={f:I8()};U8();U8();I8();} }
                if(e2&4){n.trem=I8();}
                if(e2&8){ if(V===5){const sl=U8(); n.slide=sl&2?'legato':sl&1?'shift':sl&4?'outDown':sl&8?'outUp':sl&0x10?'inBelow':sl&0x20?'inAbove':null;}
                          else{const sl=I8(); n.slide={1:'shift',2:'legato',3:'outDown',4:'outUp','-1':'inBelow','-2':'inAbove'}[sl]||null;} }
                if(e2&0x10){const ht=I8(); n.harm=({1:'N',2:'A',3:'T',4:'P',5:'S',15:'A',17:'A',22:'A'})[ht]||'H'; if(V===5){if(ht===2)SKIP(3); else if(ht===3)SKIP(1);}}
                if(e2&0x20){n.trill=I8(); I8();}
              }
            }
            if(!n.dead) last[t][s]=n.f;
            beat.notes.push(n);
          }
          if(V===5){const f2=I16(); if(f2&0x800) U8();}
          if(status===0) continue; // an empty beat takes no time
          if(status===2) beat.rest=true;
          tr.beats.push(beat); at+=dur;
        }
      }
      if(V===5) U8(); // line break
    }
    tick+=h.len;
  }
  song.tempos.sort((a,b)=>a.t-b.t);
  return song;
}
// Bends: GP stores 25 per quarter tone (100 = a whole step), so bend() divides by 50 to give semitones.
// A point's position runs 0..60 across the note, so pos comes out 0..1.

// The playing order with repeats and alternate endings unrolled: a list of bar indexes.
function gpOrder(song){
  const out=[], B=song.bars; let b=0, start=0, pass={}, guard=0, done=false;
  while(b<B.length&&guard++<10000){
    const h=B[b];
    if(h.open){start=b; done=false;}
    const n=(pass[start]||0)+1; // which time through this repeat
    if(h.alt&&!done&&!(h.alt&(1<<(n-1)))){b++; continue;} // an ending for another pass
    out.push(b);
    if(h.close>0){ if((pass[start]||0)<h.close){pass[start]=(pass[start]||0)+1; b=start; continue;} pass[start]=0; done=true; } // once a repeat is played out, an ending after it plays (as Guitar Pro does)
    b++;
  }
  return out;
}
root.gpRead=gpRead; root.gpOrder=gpOrder; root.gpInflate=gpInflate;
if(typeof module!=='undefined') module.exports={gpRead,gpOrder,gpInflate};
})(typeof window!=='undefined'?window:globalThis);

function gpOn(){return !!(st.gp&&st.gp.song);}
function gpView(){return gpOn()&&(st.gp.tab?(st.gp.jam?!st.ex:!!st.ex&&st.ex.ex==='tab'&&st.gp.name===tabName(st.ex.base)):!st.ex||st.ex.ex==='gploop'&&st.gp.name===st.ex.base.file)&&!st.gp.off;} // an exercise from a session takes over Drill; the file waits
function gpShow(v){if(!v){const p=document.getElementById('gparp'); if(p) p.hidden=true;} {const o=document.getElementById('gpov'); if(o) o.hidden=!v||dhOn();} const c=document.getElementById('hw'); if(!c||c.hidden===!v) return; c.hidden=!v; document.getElementById('hwh').hidden=!v; document.getElementById('gpsheet').hidden=!v; if(!v) document.getElementById('gpsheet2').hidden=true; c.closest('.neck-box').classList.toggle('gp',v); layoutNeck();}
// ---------- Guitar Pro files: a note highway ----------
// A track tuned evenly down (or up) from standard, every string by the same amount (half step down, whole step down…), is
// read as standard shapes, as tabs for those songs are written (Evan chose this, 2026-12-13): a G shape is named G, the key
// and degrees follow the shapes, and the header says how it really sounds. t.shift (semitones, -2 for a whole step down)
// keeps the real pitch for the sound, so playback still matches the recording; t.realTuning is the file's own.
function gpShapeTune(song){
  for(const t of song.tracks){ if(t.perc||!t.tuning||t.tuning.length!==6) continue;
    const d=t.tuning[0]-GP_STD[0]; if(!d||d<-6||d>5||!t.tuning.every((m,i)=>m-GP_STD[i]===d)) continue;
    t.shift=d; t.realTuning=t.tuning.slice(); t.tuning=GP_STD.slice(); }
  return song;
}
const gpShiftWords=d=>{const a=Math.abs(d), w=a===1?'a half step':a===2?'a whole step':a===3?'a step and a half':`${a} half steps`; return `${w} ${d<0?'lower':'higher'}`;};
// Drill's Play dropdown (From a file) opens a Guitar Pro file (.gp3, .gp4, .gp5, .gpx, .gp) from this computer. The browser reads it here: it is never
// uploaded; a copy stays in this browser's localStorage (its own key, never synced) until ✕ closes it. Its notes scroll along six string lanes toward a gold now
// line, above the neck, which lights what to play now and shows the next notes as dark dots. Colors are degrees in the
// focus key, which opening a file sets from the file (closing it puts your key back).
const GP_TPQ=960, GP_STD=[64,59,55,50,45,40]; // GP_STD: standard tuning, high e first, as Guitar Pro lists strings
const gpTr=()=>st.gp.acc&&st.gp.accTr?st.gp.accTr:st.gp.song.tracks[st.gp.ti]; // the simplified accompaniment, when one is picked, plays in the track's place
const gpSix=t=>!t.perc&&t.tuning.length===6;
// ---- the song's key (Evan, 2026-12-16: files often have no key signature, and an empty one was read as C major or A
// minor). Worked out from the notes and the chords; the file's signature, when it has one, is only a mild hint.
// 1. Notes: a 12-bin pitch-class count over every pitched track (drums out), each note weighted by its length, more on
//    beat 1 and on the beat, more for the lowest note of a beat and for low notes; correlated (Pearson) with the
//    Krumhansl-Kessler major and minor profiles turned to all 24 keys (Krumhansl-Schmuckler).
// 2. Chords: the chords the chord guitar plays (as the chord lane names them from the notes), counted by how many bars
//    each lasts; the share that belongs to a key is added. A key none of the chords belong to loses.
// 3. Home note (it decides between a major key and its relative minor, which share their notes): the bass of the first
//    downbeat, the last chord's root, the root of the chord held longest, and the note most returned to.
// 4. The gap between the best key and the next gives how sure: sure, fairly sure, not sure.
const KK_MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88], KK_MIN=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const KEY_MAJ_N=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'], KEY_MIN_N=['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B']; // fewest sharps or flats
const keyText=(k,m)=>`${(m?KEY_MIN_N:KEY_MAJ_N)[k]} ${m?'minor':'major'}`;
const KEY_SURE=.3, KEY_FAIR=.12, KEY_SEC_GAP=.25; // score gaps: sure, fairly sure; a section's key must beat the song's by KEY_SEC_GAP to count as a change
function keyFits(c,k,m){ // a chord belongs to a key when all its notes are in the scale; in minor the V and vii° may take the raised 7th
  const rel=c.pcs.map(p=>((p-k)%12+12)%12);
  if(rel.every(r=>(m?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).includes(r))) return true;
  const d=((c.root-k)%12+12)%12; return !!m&&(d===7||d===11)&&rel.every(r=>(d===7?[7,11,2,5]:[11,2,5,8]).includes(r)); // V or V7, vii° or vii°7 of the harmonic minor: not G+ in C minor, whose D♯ isn't the key's E♭
}
function keyPearson(x,y){ const n=x.length, mx=x.reduce((a,b)=>a+b,0)/n, my=y.reduce((a,b)=>a+b,0)/n; let s=0, sx=0, sy=0;
  for(let i=0;i<n;i++){const a=x[i]-mx, b=y[i]-my; s+=a*b; sx+=a*a; sy+=b*b;} return sx&&sy?s/Math.sqrt(sx*sy):0; }
function keyRank(D,ks=0){ // D: {notes:[{pc, w, down}], chords:[{root, pcs, minor, w (bars)}], first: pc, last: {root, minor}}
  const h=Array(12).fill(0), hd=Array(12).fill(0); for(const n of D.notes){h[n.pc]+=n.w; if(n.down) hd[n.pc]+=n.w;}
  if(!h.some(x=>x>0)) return null;
  const cw=D.chords.reduce((a,c)=>a+c.w,0), held=Array(12).fill(0); D.chords.forEach(c=>{held[c.root]+=c.w;});
  const hTop=cw?held.indexOf(Math.max(...held)):null, mh=Math.max(...h), mhd=Math.max(...hd), sig=ks?((ks*7)%12+12)%12:null;
  const rank=[];
  for(const m of [0,1]) for(let k=0;k<12;k++){
    const r=keyPearson(h,h.map((_,i)=>(m?KK_MIN:KK_MAJ)[(i-k+12)%12]));
    const cf=cw?D.chords.filter(c=>keyFits(c,k,m)).reduce((a,c)=>a+c.w,0)/cw:null;
    const L=D.last, home=.12*(D.first===k)+(L&&L.root===k?.12+(L.minor===!!m?.04:0):0)+.12*(hTop===k)+.15*(.5*h[k]/mh+.5*(mhd?hd[k]/mhd:h[k]/mh));
    const s=r+(cf==null?0:.8*cf-(cf===0?1:0))+home+(sig!=null&&(m?(sig+9)%12:sig)===k?.08:0);
    rank.push({key:k,minor:!!m,s,r,cf}); }
  rank.sort((a,b)=>b.s-a.s);
  const margin=rank[0].s-rank[1].s;
  return {key:rank[0].key,minor:rank[0].minor,margin,conf:margin>=KEY_SURE?'sure':margin>=KEY_FAIR?'fairly sure':'not sure',alts:rank.slice(1,3).map(x=>({key:x.key,minor:x.minor,gap:rank[0].s-x.s})),rank};
}
function gpKeyData(s,a=0,b=s.bars.length-1){ // the notes and chords of file bars a to b, for keyRank (pitches as they sound, capo in)
  const notes=[]; let first=null;
  for(const tr of s.tracks){ if(tr.perc) continue;
    for(const bt of tr.beats){ if(bt.rest||bt.bar<a||bt.bar>b||!bt.notes.length) continue; const h=s.bars[bt.bar]; if(!h) continue;
      const ns=bt.notes.filter(n=>!n.dead&&tr.tuning[n.s-1]!=null); if(!ns.length) continue;
      const unit=GP_TPQ*4/h.den, off=bt.t-h.start, ms=ns.map(n=>tr.tuning[n.s-1]+(tr.capo||0)+n.f), lo=Math.min(...ms), d=Math.min(4,Math.max(bt.d,GP_TPQ/8)/GP_TPQ);
      ns.forEach((n,i)=>{ const m=ms[i], on=!n.tie, down=on&&off===0; let w=d*(down?1.6:on&&off%unit===0?1.2:1); if(ns.length>1&&m===lo) w*=1.3; if(m<48) w*=1.2; notes.push({pc:m%12,w,down}); });
      if(!ns.every(n=>n.tie)&&(!first||bt.t<first.t||bt.t===first.t&&lo<first.m)) first={t:bt.t,m:lo}; }}
  const chords=[], ct=gpChordTrack(s);
  if(ct){ const tr=ct.t, by={}; tr.beats.forEach(bt=>{ if(!bt.voice&&!bt.rest&&bt.notes.length&&bt.bar>=a&&bt.bar<=b) (by[bt.bar]=by[bt.bar]||[]).push({...bt,chordName:null}); }); // named from what sounds
    for(let bi=a;bi<=b;bi++){ const h=s.bars[bi], bs=(by[bi]||[]).sort((x,y)=>x.t-y.t); if(!bs.length) continue;
      const L=gpBarChordList(tr,bs);
      L.forEach((c,i)=>{ const P=parseChord(c.name); if(!P) return; const t1=i+1<L.length?L[i+1].t:h.start+h.len;
        chords.push({root:P.root,pcs:[...new Set(P.rel.map(r=>(P.root+r)%12))],minor:P.rel.includes(3)&&!P.rel.includes(4),w:Math.max(0,t1-Math.max(c.t,h.start))/h.len}); }); }}
  const lc=chords[chords.length-1];
  return {notes,chords,first:first?first.m%12:null,last:lc?{root:lc.root,minor:lc.minor}:null};
}
function gpKeySecs(s,R){ // sections (markers, else 8-bar stretches) whose own key clearly isn't the song's: not its relative, and well ahead of it
  const B=s.bars, marked=B.some(h=>h.marker), secs=[];
  if(marked){ B.forEach((h,i)=>{ if(h.marker||!i) secs.push({name:h.marker||'Intro',a:i}); }); }
  else if(B.length>=16) for(let i=0;i<B.length;i+=8) secs.push({name:'',a:i});
  secs.forEach((x,j)=>{x.b=(j+1<secs.length?secs[j+1].a:B.length)-1;});
  const pair=(k,m)=>m?(k+3)%12:k, out=[];
  for(const x of secs){ if(x.b-x.a<1) continue; const D=gpKeyData(s,x.a,x.b); if(D.notes.length<8) continue;
    const Q=keyRank(D,0); if(!Q||pair(Q.key,Q.minor)===pair(R.key,R.minor)) continue;
    const own=Math.max(...Q.rank.filter(y=>pair(y.key,y.minor)===pair(R.key,R.minor)).map(y=>y.s));
    if(Q.rank[0].s-own<KEY_SEC_GAP) continue;
    const L=out[out.length-1];
    if(!x.name&&L&&!L.name&&L.b===x.a-1&&L.key===Q.key&&L.minor===Q.minor){L.b=x.b; continue;} // stretches in the same new key join
    out.push({name:x.name,a:x.a,b:x.b,key:Q.key,minor:Q.minor,conf:Q.conf}); }
  out.forEach(x=>{if(!x.name) x.name=`Bars ${x.a+1}–${x.b+1}`;});
  return out;
}
function gpKeyGuess(song){ // {key, minor, conf, alts, secs} worked out as above, with ks the file's signature and maj/min the key's relative pair
  const ks=Math.max(-7,Math.min(7,song.keySig||0)), R=keyRank(gpKeyData(song),ks)||{key:((ks*7)%12+12)%12,minor:false,conf:'not sure',alts:[],margin:0};
  const maj=R.minor?(R.key+3)%12:R.key;
  return {key:R.key,minor:R.minor,ks,maj,min:(maj+9)%12,conf:R.conf,margin:R.margin,alts:R.alts,secs:R.rank?gpKeySecs(song,R):[]};
}
function keySay(K,alt=true){ // "F♯ minor, fairly sure; A major also possible"
  const a=alt&&K.conf!=='sure'&&K.alts&&K.alts[0];
  return `${keyText(K.key,K.minor)}, ${K.conf}${a?`; ${keyText(a.key,a.minor)} also possible`:''}`;
}
const gpKdOf=K=>({key:K.key,minor:K.minor,conf:K.conf,alts:(K.alts||[]).slice(0,2).map(a=>[a.key,a.minor?1:0]),secs:(K.secs||[]).map(x=>[x.name,x.a,x.b,x.key,x.minor?1:0])}); // the summary a song keeps (synced)
const kdK=kd=>kd&&{key:kd.key,minor:!!kd.minor,conf:kd.conf,alts:(kd.alts||[]).map(([k,m])=>({key:k,minor:!!m})),secs:(kd.secs||[]).map(([name,a,b,k,m])=>({name,a,b,key:k,minor:!!m}))};
function gpKeyOf(g){ // the key the open song is in: the player's choice for its song when made, else what fretmap worked out
  const det=g.det||(g.det=gpKeyGuess(g.song)), sid=!g.tab&&g.fid&&gpSongOf(g.fid), sk=sid&&LOG.skills[sid], you=!!(sk&&sk.keyBy==='you');
  const key=you?sk.key??0:det.key, minor=you?!!sk.minor:det.minor, maj=minor?(key+3)%12:key;
  return {...det,key,minor,maj,min:(maj+9)%12,det,by:you?'you':null,sid:sid||null};
}
const gpSecKey=(K,bi)=>{const x=K&&(K.secs||[]).find(y=>bi>=y.a&&bi<=y.b); return x&&(x.key!==K.key||x.minor!==K.minor)?x:null;}; // the key change a file bar is in
function gpOpenFile(buf,name,acc){
  let song; const bytes=new Uint8Array(buf.slice?buf.slice(0):buf); // a copy to keep in this browser
  const fail=m=>{if(gpView()) st.gpErr=m; else st.bmsg=esc(m); render(); return false;}; // shown in the file's rows, or Drill's own
  try{song=gpShapeTune(gpRead(buf));}catch(e){return fail(`Couldn’t read ${name}: ${e.message}.`);}
  const ti=song.tracks.findIndex(gpSix);
  if(ti<0) return fail(`${name} has no 6-string guitar track to show.`);
  gpStop();
  if(st.gp&&st.gp.tab) tabPutBack();
  if(st.ex&&st.ex.ex!=='gploop') exEnd(); // a song loop waits for its file
  stopMet(); st.paused=false;
  const prev=st.gp&&!st.gp.off&&st.gp.prev||{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()}; // the key and tuning to come back to
  st.gpErr=''; st.gp={song,name,ti,prev,cur:0,playing:false,loop:null,win:0,lap:null,acc:acc||''};
  if(saved.gpSpeed==null) saved.gpSpeed=0.7;
  if(saved.fold.gpkey===undefined) saved.fold.gpkey=true; // the explainer starts folded, as the others do
  gpBuild(); gpSetTune(); gpKeepFile(bytes,name); gpSetKey(); // the file's id first: a key you set for its song wins
  if(st.mode!=='drill') setMode('drill'); else render();
  if(gpLoopS()) gpLoopOpened();
  return true;
}
function gpSetKey(){
  const g=st.gp; g.det=g.det||gpKeyGuess(g.song); const k=g.guess=gpKeyOf(g);
  if(k.sid&&!k.by){ const sk=LOG.skills[k.sid], kd=gpKdOf(k.det); // the song follows what fretmap works out, until you set its key
    if(sk.gp&&(sk.key!==k.key||!!sk.minor!==k.minor||JSON.stringify(sk.gp.kd)!==JSON.stringify(kd))) setSong(k.sid,{key:k.key,minor:k.minor,gp:{...sk.gp,kd}}); }
  if(saved.fmode==='song') saved.fmode='key';
  Object.assign(F,{key:k.key,fam:'major',mode:k.minor?5:0});
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects();
}
function gpKeyPick(v){ // the Key picker: a key you pick is kept for the song (keyBy 'you'); Detected goes back to fretmap's
  const g=st.gp, D=g.det||(g.det=gpKeyGuess(g.song)), sid=!g.tab&&g.fid&&gpSongOf(g.fid); let k, m;
  if(v==='det'){k=D.key; m=D.minor;} else {const a=v.split(':').map(Number); k=a[0]; m=!!a[1];}
  if(sid){ const sk=LOG.skills[sid]; if(v==='det'){delete sk.keyBy; setSong(sid,{key:k,minor:m,...(sk.gp?{gp:{...sk.gp,kd:gpKdOf(D)}}:{})});} else setSong(sid,{key:k,minor:m,keyBy:'you'}); }
  g.guess=gpKeyOf(g); if(!sid) Object.assign(g.guess,{key:k,minor:m,maj:m?(k+3)%12:k,min:m?k:(k+9)%12});
  Object.assign(F,{key:k,fam:'major',mode:m?5:0}); refresh(); st.visible=new Set(cur.allowed); save(); fillSelects(); render();
}
function gpClose(){
  if(st.gp&&st.gp.tab){exEnd(); render(); return;} // ✕ on a tab ends the exercise and gives the song back
  if(!st.gp) return; gpStop(); gpForget(); const p=st.gp.prev; st.gp=null; st.gpErr='';
  if(p){Object.assign(F,{key:p.key,fam:p.fam,mode:p.mode}); if(p.fmode==='song'&&focusSong()===null) saved.fmode='song'; if(tunOK(p.tune)) tuneTo(p.tune);}
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects(); regen();
}
function gpBuild(){
  st.gp.arpPop=null; {const p=document.getElementById('gparp'); if(p) p.hidden=true;} // a band's shape belongs to the bands it was drawn from
  {const g=st.gp; g.accTr=g.acc&&!g.tab?gpAccTrack(g.acc):null; if(!g.accTr) g.acc='';}
  // the playing order (repeats unrolled), each beat of the track at its place in quarter notes, and the tempo changes
  const g=st.gp, s=g.song, tr=gpTr(), order=gpOrder(s), byBar={}, srcOf=new Map();
  tr.beats.forEach(b=>{(byBar[b.bar]=byBar[b.bar]||[]).push(b);});
  g.bars=[]; g.ev=[]; g.tempos=[{q:-1e9,bpm:s.tempo}];
  let q=0;
  order.forEach((bi,u)=>{const h=s.bars[bi], len=h.len/GP_TPQ;
    g.bars.push({bi,q0:q,q1:q+len,num:h.num,den:h.den,marker:h.marker||'',pass:order.slice(0,u).filter(x=>x===bi).length+1});
    for(const b of byBar[bi]||[]) if(!b.rest&&b.notes.length) g.ev.push({q0:q+(b.t-h.start)/GP_TPQ,q1:q+(b.t-h.start+b.d)/GP_TPQ,u,notes:b.notes.map(n=>{const c={...n}; srcOf.set(c,n); return c;})}); // a copy each pass, so the links below stay in one pass
    for(const t of s.tempos) if(t.t>=h.start&&t.t<h.start+h.len) g.tempos.push({q:q+(t.t-h.start)/GP_TPQ,bpm:t.bpm});
    q+=len;});
  g.total=q; g.ev.sort((a,b)=>a.q0-b.q0); g.tempos.sort((a,b)=>a.q-b.q);
  const last={}; // each note knows the next one on its string: hammer-ons, pull-offs and slides go to it, ties continue it
  for(const e of g.ev) for(const n of e.notes){ if(last[n.s]) last[n.s].next={e,n}; last[n.s]=n; }
  g.parts=[]; g.bars.forEach((b,u)=>{ if(b.marker&&b.pass===1) g.parts.push({name:b.marker,a:u}); });
  g.parts.forEach((p,i)=>{const nx=g.parts[i+1]; p.b=(nx?nx.a:g.bars.length)-1;});
  const lens={}; g.bars.forEach(b=>{const k=Math.round((b.q1-b.q0)*1000)/1000; lens[k]=(lens[k]||0)+1;}); // zoom counts bars of the song's usual length
  g.barQ=+Object.keys(lens).sort((a,b)=>lens[b]-lens[a])[0]||4;
  g.dens=g.bars.map(()=>0); for(const e of g.ev) g.dens[e.u]+=e.notes.filter(n=>!n.tie).length;
  gpFingers(g,srcOf);
  gpChords();
  g.cur=Math.min(g.cur||0,g.total); g.win=gpWinFor(g.cur,0);
}
// ---- finger colors (Evan, 2026-12-14: a toggle that colors each note by the finger to fret it with, a legend in the song header).
// Guitar Pro files carry no fingering, so fretmap works one out. The hand sits in a position: the index finger at fret p, one finger a
// fret, so fret p is 1 (index), p+1 is 2, p+2 is 3, p+3 is 4 (pinky). A note one fret past the pinky or one below the index is a
// stretch. Through the whole track the hand takes the positions that need the fewest and shortest shifts (a shortest path over every
// beat), preferring the index on the lowest note it plays. A beat of three or more fretted notes is a chord: it takes the fingers
// Explore's chord diagrams give it (fingering(), barres included), so the two agree. Open strings take no finger; dead notes none.
// Frets count from the capo. A tied note keeps the finger it started with.
const GP_FC=['#EFE7D6','#4C9AF0','#46C277','#B585F0','#F0707E'], GP_FN=['open string','1 index','2 middle','3 ring','4 pinky'];
const gpFingOn=()=>!!saved.gpFing;
function gpFingers(g,srcOf){
  const ev=g.ev, P=Math.max(5,...ev.flatMap(e=>e.notes.map(n=>n.f||0)))+1, INF=1e9, back=[], pins=[];
  let dp=new Float64Array(P+1).fill(0); dp[0]=INF;
  for(const e of ev){
    const fr=e.notes.filter(n=>!n.tie&&!n.dead&&n.f>0);
    if(!fr.length){back.push(null); pins.push(null); continue;}
    const mn=Math.min(...fr.map(n=>n.f)), mx=Math.max(...fr.map(n=>n.f)), loc=new Float64Array(P+1).fill(INF); let pin=null;
    if(fr.length>=3){ const frets=[null,null,null,null,null,null]; // a chord: the chord diagram's fingers
      for(const n of e.notes) if(!n.dead&&!n.tie&&n.s>=1&&n.s<=6) frets[6-n.s]=n.f;
      const F=e.notes.length<=6&&fingering(frets);
      if(F&&fr.every(n=>F.fing[6-n.s]>=1)){ pin={}; for(const n of fr) pin[n.s]=F.fing[6-n.s];
        const lo=fr.find(n=>n.f===mn), p=Math.max(1,Math.min(P,mn-pin[lo.s]+1)); loc[p]=0; } }
    if(!pin) for(let p=1;p<=P;p++){ let c=(mn-p)*.03, ok=true; // one finger a fret, a stretch past either end costs more than a short shift
      for(const n of fr){const d=n.f-p; if(d>=0&&d<=3) continue; if(d===4||d===-1) c+=2; else {ok=false; break;}}
      if(ok) loc[p]=c; }
    if(!pin&&loc.every(v=>v>=INF)) loc[Math.max(1,Math.min(P,mn))]=5; // wider than a hand: index on the lowest note, the rest held as near as it goes
    const nd=new Float64Array(P+1).fill(INF), bk=new Int16Array(P+1);
    for(let q=1;q<=P;q++){ if(loc[q]>=INF) continue; let best=dp[q], bp=q;
      for(let p=1;p<=P;p++){const v=dp[p]+1+.08*Math.abs(p-q); if(v<best){best=v; bp=p;}}
      nd[q]=best+loc[q]; bk[q]=bp; }
    dp=nd; back.push(bk); pins.push(pin);
  }
  let q=1; for(let p=1;p<=P;p++) if(dp[p]<dp[q]) q=p;
  const pos=new Array(ev.length);
  for(let i=ev.length-1;i>=0;i--){pos[i]=q; if(back[i]) q=back[i][q];}
  const lastOn={}; g.fgOf=new Map();
  ev.forEach((e,i)=>{ for(const n of e.notes){
    if(n.tie&&lastOn[n.s]) n.fg=lastOn[n.s].fg;
    else n.fg=n.dead?null:!(n.f>0)?0:pins[i]?pins[i][n.s]:Math.max(1,Math.min(4,n.f-pos[i]+1));
    lastOn[n.s]=n; const o=srcOf&&srcOf.get(n); if(o){let m=g.fgOf.get(o); if(!m) g.fgOf.set(o,m={}); m[e.u]=n.fg;} } });
}
const gpFgOf=(n,u)=>{const m=st.gp.fgOf&&st.gp.fgOf.get(n); return m?m[u]:null;};
const gpFgCol=n=>n.dead||n.fg==null?'#8d877a':GP_FC[n.fg];
function gpFingLegend(){return `<span class="gpfl" role="note" aria-label="Finger colors">${[1,2,3,4,0].map(i=>`<span><i style="--c:${GP_FC[i]}"${i?'':' class="o"'}></i>${GP_FN[i]}</span>`).join('')}</span>`;}
// ---- the chord lane: the file's own chord names where it has them; otherwise each chord the chord guitar plays (the
// track with the file's chord names, else the one with the most beats of three or more strings), named from its notes
// as Explore names them and spelled in the key at the top, so the names agree with the neck. Pitches are what sounds
// (tuning and capo included), put on the neck's current strings, so any tuning names right. Two notes a 5th apart with the
// root lowest are a power chord (A5). A bar of single notes that together spell a chord is an arpeggio of it.
function gpChordFr(tr,notes){ // a beat's sounding pitches as frets on the neck's strings, same string order
  const fr=[null,null,null,null,null,null];
  for(const n of notes){ if(n.dead||n.s<1||n.s>6) continue; const i=6-n.s, m=tr.tuning[n.s-1]+tr.capo+n.f; fr[i]=((m-MIDI[i])%12+12)%12; }
  return fr;
}
function gpBarChordList(tr,bs){ // one bar's chords in order: {name, t, src: 'file' | 'notes', arp}
  const out=[], push=(name,t,src,arp,pl)=>{const L=out[out.length-1]; if(!L||L.name!==name) out.push({name,t,src,...(arp?{arp:true}:{}),pl});};
  const played=ns=>{const f=[null,null,null,null,null,null]; for(const n of ns) if(!n.dead&&n.s>=1&&n.s<=6&&f[6-n.s]==null) f[6-n.s]=n.f; return f;}; // frets as played on this track, low string first
  for(const b of bs){
    if(b.chordName){push(b.chordName,b.t,'file',false,played(b.notes)); continue;}
    const fr=gpChordFr(tr,b.notes), nm=tuChordName(fr); if(nm){push(nm,b.t,'notes',false,played(b.notes)); continue;}
    const ns=b.notes.filter(n=>!n.dead).map(n=>tr.tuning[n.s-1]+tr.capo+n.f).sort((x,y)=>x-y), pcs=[...new Set(ns.map(m=>m%12))];
    if(pcs.length===2&&pcs.includes((ns[0]+7)%12)) push(noteName(ns[0]%12)+'5',b.t,'notes',false,played(b.notes));
  }
  if(!out.length&&bs.length){ const fr=[null,null,null,null,null,null]; // an arpeggio: every note the bar holds, the first on each string
    for(const b of bs) gpChordFr(tr,b.notes).forEach((f,i)=>{if(f!=null&&fr[i]==null) fr[i]=f;});
    const nm=tuChordName(fr); if(nm) push(nm,bs[0].t,'notes',true,played(bs.flatMap(b=>b.notes))); }
  return out;
}
function gpChords(){
  const g=st.gp, s=g.song, ct=g.tab?null:gpChordTrack(s); g.chords=[]; g.chordSrc=null;
  if(g.tab){ const C=s.tabChords||[]; if(!C.length) return; // a tab names its chords itself (the tutor gives them), or has none
    g.bars.forEach(bar=>{const h=s.bars[bar.bi]; for(const c of C.filter(c=>c.bar===bar.bi)){const L=g.chords[g.chords.length-1]; if(L&&L.name===c.name) continue; g.chords.push({q:bar.q0+(c.t-h.start)/GP_TPQ,name:c.name,src:'file'});}});
    g.arps=gpArpFind(g.ev,g.chords,g.total,gpMidi); g.chordSrc={track:'the tab',ti:0,from:'tab'}; return; }
  if(!ct) return;
  const tr=ct.t, own=g.song.tracks[g.ti], by=t=>{const o={}; t.beats.forEach(b=>{ if(!b.voice&&!b.rest&&b.notes.length) (o[b.bar]=o[b.bar]||[]).push(b); }); return o;}, byBar=by(tr), byOwn=own!==tr?by(own):null;
  const files=new Set(); let fell=false;
  g.bars.forEach(bar=>{const h=s.bars[bar.bi], bs=(byBar[bar.bi]||[]).sort((a,b)=>a.t-b.t);
    let L=gpBarChordList(tr,bs), tri=ct.i;
    if(!L.length&&byOwn&&!bs.length){L=gpBarChordList(own,(byOwn[bar.bi]||[]).sort((a,b)=>a.t-b.t)); tri=g.ti; if(L.length) fell=true;} // the chord guitar is silent: the track on the highway
    if(!L.length){const P=g.chords[g.chords.length-1]; if(P&&!P.none) g.chords.push({q:bar.q0,none:true}); return;} // no chord here: the last name stops
    for(const c of L){ const L=g.chords[g.chords.length-1]; files.add(c.src);
      if(L&&L.name===c.name&&!c.arp&&!L.arp) continue; // the same chord carrying on: named once, where it starts
      g.chords.push({q:bar.q0+(c.t-h.start)/GP_TPQ,name:c.name,src:c.src,...(c.arp?{arp:true}:{}),fr:c.pl,tri}); }});
  g.arps=gpArpFind(g.ev,g.chords,g.total,gpMidi);
  g.chordSrc={track:(tr.name||`Track ${ct.i+1}`)+(fell?` (and ${own.name||'the track on the highway'} where it’s silent)`:''),ti:ct.i,from:files.has('file')&&files.has('notes')?'both':files.has('file')?'file':'notes'};
}
// ---- arpeggios: the notes of one chord played one at a time, grouped under a band in the chord's color. The rule errs on the
// side of not grouping, so a run or a melody is never boxed: at least 3 single notes in a row under one chord name, every
// one a tone of that chord, together 3 different tones of it, across at least 3 strings, with at most one half or whole
// step between neighbours (arpeggios skip, runs step). A rest, a note outside the chord, a second step, two notes at once
// or the chord changing ends it.
function gpArpFind(ev,chords,end,midiOf){ // ev: {q0, q1, notes}; chords: {q, name} or {q, none}, in order
  const out=[];
  chords.forEach((c,i)=>{ if(c.none) return; const P=parseChord(c.name); if(!P) return;
    const tones=new Set([...P.rel.map(r=>(P.root+r)%12),...(P.bass!=null?[P.bass]:[])]), q1=i+1<chords.length?chords[i+1].q:end;
    let run=[], steps=0;
    const close=()=>{ const ns=run.map(e=>e.n);
      if(run.length>=3&&new Set(ns.map(n=>n.s)).size>=3&&new Set(ns.map(n=>midiOf(n)%12)).size>=3)
        out.push({name:c.name,root:P.root,a:run[0].e.q0,b:run[run.length-1].e.q0,s0:Math.min(...ns.map(n=>n.s)),s1:Math.max(...ns.map(n=>n.s)),n:run.length,notes:ns.map(n=>({s:n.s,f:n.f}))});
      run=[]; steps=0; };
    for(const e of ev){ if(e.q0<c.q-1e-6) continue; if(e.q0>=q1-1e-6) break;
      const ns=e.notes.filter(n=>!n.tie); if(!ns.length) continue; // a tied note rings on: it neither adds nor breaks
      if(ns.length>1||ns[0].dead||!tones.has(midiOf(ns[0])%12)){close(); continue;}
      const L=run[run.length-1];
      if(L){ if(L.e.q1<e.q0-.26) close(); // a rest
        else if(Math.abs(midiOf(ns[0])-midiOf(L.n))<=2&&++steps>1){const keep=run.pop(); close(); run=[keep]; steps=1;} }
      run.push({e,n:ns[0]}); }
    close(); });
  return out;
}
// ---- a simplified accompaniment (Evan, 2026-12-13): the chords named above the highway, as a part of their own to play
// along with the recording. Roots (the bass note: the root, or the note after a slash), power chords (root and 5th, the
// octave where it fits; a chord with a ♭5 or ♯5 keeps it) or strummed chords (a full shape with the bass note lowest, every
// tone in it; a 7th, 6th or 9th chord may leave out its perfect 5th). One strike on every beat (a dotted quarter in 6/8),
// and on each chord change. The song's bars, repeats and tempo changes are the file's own, so it follows the recording.
// Frets are in the chord guitar's tuning, counted from its capo. The same chord keeps the same shape all through.
const GP_ACC=[['','As written','The track as the file writes it.'],['roots','Roots','One note a beat: each chord’s bass note (its root, or the note after the slash), on the low strings.'],['power','Power chords','Each chord’s root and 5th (and the octave where it fits), a strike a beat.'],['strum','Strummed chords','Each chord as a full shape near the last one, strummed once a beat.']];
function gpAccVoice(M,P,kind,near){ // M: the open strings, low to high, as sounding MIDI with the capo in; frets low to high (null = not played)
  const R=P.root, B=P.bass!=null?P.bass:R, tones=[...new Set([...P.rel.map(r=>(R+r)%12),B])], pcAt=(i,f)=>(M[i]+f)%12, E=()=>[null,null,null,null,null,null];
  const fz=fr=>fr.filter(f=>f!=null&&f>0), mid=fr=>{const z=fz(fr); return z.length?(Math.min(...z)+Math.max(...z))/2:0;}, span=fr=>{const z=fz(fr); return z.length?Math.max(...z)-Math.min(...z):0;};
  const far=fr=>near==null?mid(fr):Math.abs(mid(fr)-near), pow=P.rel.length===2; // a power chord strums best on three strings
  let best=null; const take=(fr,c)=>{if(!best||c<best.c) best={fr:fr.slice(),c};};
  if(kind==='roots'){ for(let i=0;i<3;i++) for(let f=0;f<=9;f++) if(pcAt(i,f)===B){const fr=E(); fr[i]=f; take(fr,far(fr)+i*.6);} return best&&best.fr; }
  if(kind==='power'){ const v=[7,6,8].find(x=>P.rel.includes(x));
    for(let i=0;i<3;i++) for(let f=0;f<=9;f++){ if(pcAt(i,f)!==R) continue; const fr=E(), m=M[i]+f; fr[i]=f;
      if(v!=null){ const f5=m+v-M[i+1]; if(f5<0||f5>NF) continue; fr[i+1]=f5; if(span(fr)>3) continue;
        const f8=m+12-M[i+2]; if(f8>=0&&f8<=NF){fr[i+2]=f8; if(span(fr)>3) fr[i+2]=null;} }
      take(fr,far(fr)+i*.6); }
    return best&&best.fr; }
  const opt5=tones.length>=4&&P.rel.includes(7), fifth=(R+7)%12, fr=E();
  for(let lo=0;lo<=9;lo++){
    const fs=[]; if(lo<=2) fs.push(0); for(let f=Math.max(1,lo);f<=lo+3;f++) fs.push(f);
    const O=M.map((_,i)=>[null,...fs.filter(f=>tones.includes(pcAt(i,f)))]);
    (function rec(i){
      if(i===6){ const idx=fr.map((f,k)=>f==null?-1:k).filter(k=>k>=0); if(idx.length<3||pcAt(idx[0],fr[idx[0]])!==B) return;
        const inner=idx[idx.length-1]-idx[0]+1-idx.length; if(inner>1||span(fr)>3) return;
        const have=new Set(idx.map(k=>pcAt(k,fr[k]))), miss=tones.filter(t=>!have.has(t)); if(miss.length&&!(opt5&&miss.length===1&&miss[0]===fifth)) return;
        const fg=cbFing(fr); if(!fg||fg.n>4) return;
        const top=Math.max(0,...fz(fr)); take(fr,(pow?Math.abs(idx.length-3)*3:-idx.length*3)+inner*4+miss.length*3+span(fr)+fg.n*.5+far(fr)+(fr.includes(0)&&top>=5?4:0)); return; }
      for(const f of O[i]){fr[i]=f; rec(i+1);} fr[i]=null; })(0);
  }
  return best&&best.fr;
}
function gpAccTrack(kind){ // the accompaniment as a track gpBuild plays and the highway draws, or null
  const g=st.gp, s=g.song, ct=gpChordTrack(s), A=GP_ACC.find(x=>x[0]===kind); if(!ct||!A||!kind) return null;
  const tr=ct.t, own=s.tracks[g.ti], M=tr.tuning.slice().reverse().map(m=>m+(tr.capo||0));
  const by=t=>{const o={}; t.beats.forEach(b=>{ if(!b.voice&&!b.rest&&b.notes.length) (o[b.bar]=o[b.bar]||[]).push(b); }); return o;}, byBar=by(tr), byOwn=own&&own!==tr&&gpSix(own)?by(own):null;
  const T={name:`Simplified: ${A[1].toLowerCase()}`,perc:false,tuning:tr.tuning.slice(),...(tr.shift?{shift:tr.shift,realTuning:tr.realTuning.slice()}:{}),capo:tr.capo||0,frets:24,beats:[],acc:kind,from:tr.name||`Track ${ct.i+1}`,fell:false,skipped:[]};
  const shape={}; let last=null, near=null;
  const voice=name=>{ if(name in shape) return shape[name]; const P=parseChord(name), fr=P&&gpAccVoice(M,P,kind,near);
    if(!fr){ if(!T.skipped.includes(name)) T.skipped.push(name); return shape[name]=null; }
    const z=fr.filter(f=>f!=null&&f>0); if(z.length) near=(Math.min(...z)+Math.max(...z))/2; return shape[name]=fr; };
  s.bars.forEach((h,bi)=>{
    const bs=(byBar[bi]||[]).sort((a,b)=>a.t-b.t); let L=gpBarChordList(tr,bs).map(c=>({name:c.name,t:c.t}));
    if(!L.length&&!bs.length&&byOwn){L=gpBarChordList(own,(byOwn[bi]||[]).sort((a,b)=>a.t-b.t)).map(c=>({name:c.name,t:c.t})); if(L.length) T.fell=true;} // the chord guitar is silent: the track you picked
    if(!L.length&&bs.length&&last) L=[{name:last,t:h.start}]; // it plays on without a new chord: the last one holds
    if(L.length&&L[0].t>h.start&&last) L.unshift({name:last,t:h.start});
    const rest=(t,d)=>{ if(d>0) T.beats.push({bar:bi,t,d,voice:0,notes:[],rest:true}); };
    if(!L.length){ last=null; rest(h.start,h.len); return; }
    const bq=Math.max(1,Math.round(gpBeatQ(h)*GP_TPQ)), hits=[];
    L.forEach((c,k)=>{ const a=c.t-h.start, b=k+1<L.length?L[k+1].t-h.start:h.len; for(let x=a;x<b-1;x=(Math.floor(x/bq+1e-9)+1)*bq) hits.push({x,name:c.name}); });
    rest(h.start,hits.length?hits[0].x:h.len);
    hits.forEach((x,k)=>{ const d=(k+1<hits.length?hits[k+1].x:h.len)-x.x, fr=voice(x.name);
      if(!fr){rest(h.start+x.x,d); return;}
      T.beats.push({bar:bi,t:h.start+x.x,d,voice:0,notes:fr.map((f,i)=>f==null?null:{s:6-i,f}).filter(Boolean)}); });
    last=L[L.length-1].name; });
  return T;
}
function gpAccHTML(){ // the Simplify row on the highway, and what the part is made of when one is on
  const g=st.gp, v=g.tab?'':g.acc||'', T=g.acc&&g.accTr, A=GP_ACC.find(x=>x[0]===v);
  if(g.tab) return '';
  const row=`<div class="gprow gpaccr"><span class="blab">Simplify</span><div class="seg gpacc" role="group" aria-label="Simplified accompaniment">${GP_ACC.map(([k,l,t])=>`<button data-act="gpacc" data-v="${k}" aria-pressed="${k===v}" data-tip="${esc(t)}">${l}</button>`).join('')}</div></div>`;
  if(!T) return row+(g.accNone?`<p class="gperr" role="alert">This file has no chords fretmap could find, so there’s nothing to simplify.</p>`:'');
  const tc=g.song.tempos&&g.song.tempos.length;
  return row+`<p class="hint gpacch">${esc(A[2])} Made from the chord names above the highway (${esc(T.from)}${T.fell?', and the track you picked where it’s silent':''}). It plays the file’s bars and repeats at the file’s tempo${tc?', tempo changes included':''}, so it lines up with the recording. Frets as written for ${esc(gpTuneName(T))}${T.capo?`, counted from capo ${T.capo}`:''}.${T.skipped.length?` Left as rests (no shape found): ${esc(T.skipped.join(', '))}.`:''}</p>`;
}
const gpBpm=q=>{const T=st.gp.tempos; let b=T[0].bpm; for(const t of T){if(t.q<=q) b=t.bpm; else break;} return b;};
const gpRate=q=>gpBpm(q)*(gpSyncOn()?1:saved.gpSpeed)/60; // quarter notes a second; playing along with a recording holds 100%
const gpMidi=n=>{const t=gpTr(); return t.tuning[n.s-1]+t.capo+n.f;};
const gpIv=n=>((gpMidi(n)-cur.key)%12+12)%12;
const gpOut=iv=>F.fam!=='chrom'&&!cur.set.has(iv);
const gpLab=()=>saved.gplab||'fret';
function gpLabel(n){const iv=gpIv(n), L=gpLab(); if(L==='fing') return n.dead?'×':n.fg==null?String(n.f):String(n.fg); return L==='fret'?String(n.f):L==='notes'?noteName(gpMidi(n)%12):lab(iv)[0];}
function gpBendTo(n){const top=Math.max(...n.bend.map(p=>p.val)), st_=Math.round(top); return {st:st_,word:st_===1?'½':st_===2?'full':st_===3?'1½':String(Math.round(top*2)/4),to:lab((gpIv(n)+st_)%12)[0]};}
function gpBarAt(q){const B=st.gp.bars; for(let u=0;u<B.length;u++) if(q<B[u].q1) return u; return B.length-1;}
function gpBeatQ(b){return b.den===8&&b.num%3===0&&b.num>3?1.5:4/b.den;} // 6/8 and 12/8 count dotted quarters
// the neck shows about 7 frets, and slides along only when the next notes leave them, as a whole-neck drill does
function gpWinFor(q,win){
  const fr=[]; for(const e of st.gp.ev){ if(e.q0>=q+2) break; if(e.q1>q) e.notes.forEach(n=>{if(!n.dead&&n.f>0) fr.push(n.f);}); }
  if(!fr.length) return win; const lo=Math.min(...fr), hi=Math.max(...fr);
  if(lo>win&&hi<=win+7&&!(win>0&&hi<=7&&lo<=3)) return win;
  let w=lo<=3&&hi<=7?0:lo-1; if(hi>w+7) w=hi-7; return Math.max(0,Math.min(NF-7,w));
}

// ---------- playback: the audio clock leads, the screen follows ----------
// a lap is a stretch of the song played from q0 at audio time t0; a loop starts a new lap each time round
function gpTimeOf0(L,q){ // the audio time a point of the song plays, within a lap
  const T=st.gp.tempos; let t=L.t0, x=L.q0;
  for(const c of T){ if(c.q<=x) continue; if(c.q>=q) break; t+=(c.q-x)/gpRate(x); x=c.q; }
  return t+(q-x)/gpRate(x);
}
function gpQAt0(L,t){ // where in the song an audio time falls, within a lap
  const T=st.gp.tempos; let tt=L.t0, x=L.q0;
  for(const c of T){ if(c.q<=x) continue; const tc=tt+(c.q-x)/gpRate(x); if(tc>t) break; tt=tc; x=c.q; }
  return x+(t-tt)*gpRate(x);
}
// ---------- playing along with a recording (Evan, 2026-12-13; mockup https://claude.ai/artifact/9PWTAfEbNKMJCZo95uWKkw) ----------
// Fretmap can't hear or control Spotify, so the player starts both. Start together counts in a bar and lands "Go" when the
// player presses play in the other app; fretmap's bar starts at Go plus the song's offset (the recording's lead-in and the
// app's delay). Tap to align: with the recording already playing, tap beat 1 of four bars in a row; the taps' average sets
// where the song is, and fretmap joins on the next bar. A nudge from a bar on (a section's start, or the bar when the song
// has no sections) moves everything after it, for drift. Offsets are milliseconds, kept per file in saved.gpSync. Speed
// is held at 100% while playing along; the file's tempo and tempo changes are the recording's.
const gpSyncOn=()=>!!(st.gp&&st.gp.sync&&!st.gp.tab);
function gpSyncData(){ const k=st.gp&&(st.gp.fid||st.gp.name)||'x'; saved.gpSync=saved.gpSync||{}; const S=saved.gpSync[k]=saved.gpSync[k]||{off:0,from:{}}; S.from=S.from||{}; return S; }
function gpNudgeAt(q){ if(!gpSyncOn()) return 0; const F=gpSyncData().from, B=st.gp.bars; let s=0; for(const u in F){ const b=B[+u]; if(b&&b.q0<=q+1e-9) s+=+F[u]||0; } return s/1000; }
const gpNudgePts=()=>{const F=gpSyncData().from, B=st.gp.bars; return Object.keys(F).map(Number).filter(u=>B[u]&&F[u]).map(u=>B[u].q0).sort((a,b)=>a-b);};
function gpTimeOf(L,q){ const t=gpTimeOf0(L,q); return gpSyncOn()?t+gpNudgeAt(q)-gpNudgeAt(L.q0):t; }
function gpQAt(L,t){ if(!gpSyncOn()) return gpQAt0(L,t);
  const base=gpNudgeAt(L.q0), pts=[L.q0,...gpNudgePts().filter(q=>q>L.q0+1e-9)]; let k=0;
  for(let i=1;i<pts.length;i++){ if(gpTimeOf0(L,pts[i])+gpNudgeAt(pts[i])-base<=t) k=i; else break; }
  const q=gpQAt0(L,t-(gpNudgeAt(pts[k])-base)); return k+1<pts.length?Math.min(q,pts[k+1]):q; } // a later nudge waits at its bar
function gpSyncStart(){ // Start together: a bar's count-in to Go, then the song from the bar at the now line
  const g=st.gp; if(!g) return; ensureAC(); gpStop(); g.taps=[];
  let u=gpBarAt(Math.max(0,Math.min(g.cur,g.total-1e-6))); const q=g.bars[u].q0, b=g.bars[u], beat=gpBeatQ(b), n=Math.round((b.q1-b.q0)/beat)||4, spb=beat/gpRate(q);
  const now=ac.currentTime, off=(gpSyncData().off||0)/1000; let go=now+0.15+n*spb; if(go+off<now+0.15) go+=now+0.15-(go+off);
  g.cur=q; g.count={t0:go,n,spb}; g.lap={t0:go+off,q0:q,sq:q}; g.next=null; g.endAt=0; g.playing=true;
  if(saved.sound) for(let k=n;k>=1;k--) click(go-k*spb,k===n?1760:1175,k===n?0.4:0.25);
  lsPbStop(); lsBegin(); g.timer=setInterval(gpSchedule,25); gpSchedule(); gpLogBegin(); cancelAnimationFrame(g.raf); g.raf=requestAnimationFrame(gpFrame); render();
}
function gpTap(){ // Tap to align: beat 1 of four bars in a row, from the bar at the now line
  const g=st.gp; if(!g) return; ensureAC(); const t=ac.currentTime;
  if(!g.taps||!g.taps.length||t-g.taps[g.taps.length-1]>6){ if(g.playing) gpStop(), g.playing=false; g.taps=[]; g.tapU=gpBarAt(Math.max(0,Math.min(g.cur,g.total-1e-6))); }
  g.taps.push(t); const B=g.bars, u0=g.tapU;
  if(g.taps.length<4||u0+4>=B.length){ if(u0+4>=B.length){g.taps=[]; st.gpErr='Tap to align needs four bars after this one: move back a bit.';} render(); return; }
  const L0={t0:0,q0:B[u0].q0}, c=g.taps.reduce((a,x,k)=>a+x-gpTimeOf(L0,B[u0+k].q0),0)/4;
  g.taps=[]; st.gpErr=''; const lap={t0:c,q0:B[u0].q0,sq:B[u0+4].q0};
  g.lap=lap; g.next=null; g.endAt=0; g.count=null; g.playing=true; g.cur=gpQAt(lap,t);
  lsPbStop(); lsBegin(); g.timer=setInterval(gpSchedule,25); gpSchedule(); gpLogBegin(); cancelAnimationFrame(g.raf); g.raf=requestAnimationFrame(gpFrame); render();
}
function gpFromBar(){ // where a nudge from here starts: the section the now line is in, or its bar when there are no sections
  const g=st.gp, B=g.bars; let u=gpBarAt(Math.max(0,Math.min(g.cur,g.total-1e-6)));
  if(B.some(b=>b.marker)){ while(u>0&&!B[u].marker) u--; } return u; }
const gpMs=v=>Math.max(-10000,Math.min(10000,Math.round(+v||0)));
function gpSyncSet(which,v){ const g=st.gp, S=gpSyncData();
  if(which==='off'){ const d=(gpMs(v)-(S.off||0))/1000; S.off=gpMs(v); if(g.playing&&g.lap){g.lap.t0+=d; if(g.next) g.next.t0+=d;} }
  else { const u=which==='from'?gpFromBar():+which; if(gpMs(v)) S.from[u]=gpMs(v); else delete S.from[u]; }
  save(); render(); }
const gpSecName=u=>{const b=st.gp.bars[u]; return b.marker?`${b.marker} (bar ${b.bi+1})`:`bar ${b.bi+1}`;};
function gpSyncHTML(){
  const g=st.gp; if(!gpSyncOn()) return ''; const S=gpSyncData(), s=g.song, cu=gpBarAt(Math.max(0,Math.min(g.cur,g.total-1e-6))), fu=gpFromBar(), T=g.taps||[];
  const tc=[...new Set((s.tempos||[]).map(t=>Math.round(t.bpm)))].filter(x=>x!==Math.round(s.tempo));
  const pm=(w,v,lab)=>`<span class="gpnud"><span class="gpnl">${lab}</span><button class="icon sm" data-act="gpnud" data-w="${w}" data-d="-10" aria-label="Earlier: ${esc(lab)}" data-tip="10 ms earlier.">−</button><input type="number" class="gpms" data-w="${w}" step="10" min="-10000" max="10000" value="${v}" aria-label="${esc(lab)}, ms" data-tip="Type the nudge in milliseconds: less than 0 plays earlier, more than 0 later."><span class="gpu">ms</span><button class="icon sm" data-act="gpnud" data-w="${w}" data-d="10" aria-label="Later: ${esc(lab)}" data-tip="10 ms later.">+</button></span>`;
  const others=Object.keys(S.from).map(Number).filter(u=>u!==fu&&g.bars[u]).sort((a,b)=>a-b);
  return `<div class="gpsync" role="group" aria-label="Play along with a recording">
    <div class="gpsync-h"><b>Play along with a recording</b><span class="hint gpsync-t">Tempo from the file: ${Math.round(s.tempo)} bpm${tc.length?`, changing to ${tc.join(', ')}`:''} · speed held at 100%</span><span class="sp"></span><button class="chip" data-act="gpsync" data-tip="Stop playing along: back to your practice speed.">✕ Back to practice speed</button></div>
    <div class="gpsync-g">
      <div class="gpcard"><span class="gpct">1 · Start together</span><div class="gprowx"><button class="btn primary" data-act="gpsyncgo" data-tip="Count in one bar; press play in Spotify on Go.">▶ Start</button><span class="hint">from ${esc(gpSecName(cu))}</span></div>
        <p class="hint">One bar counts in. Press play in Spotify on Go, when the song’s first beat should land. Move the now line to start later in the song.</p></div>
      <div class="gpcard"><span class="gpct">2 · Tap to align</span><div class="gprowx"><button class="btn" data-act="gptap" data-tip="With the recording already playing, tap beat 1 of four bars in a row. Shortcut: T.">Tap (T)</button><span class="hint">on beat 1 of ${esc(gpSecName(T.length?g.tapU:cu))}</span></div>
        <div class="gptaps" aria-label="${T.length} of 4 taps">${[0,1,2,3].map(i=>`<span class="${i<T.length?'on':''}"></span>`).join('')}<span class="hint">${T.length} of 4 taps</span></div>
        <p class="hint">Recording already playing: tap the first beat of four bars in a row. Fretmap joins on the next bar.</p></div>
      <div class="gpcard"><span class="gpct">3 · Nudge</span>${pm('off',S.off||0,'Whole song')}${pm('from',S.from[fu]||0,`From ${gpSecName(fu)} on`)}
        ${others.length?`<div class="gpnlist">${others.map(u=>`<span class="loopchip"><span>${esc(gpSecName(u))} ${S.from[u]>0?'+':''}${S.from[u]} ms</span><button data-act="gpnudx" data-u="${u}" aria-label="Clear the nudge from ${esc(gpSecName(u))}" data-tip="Clear this nudge.">✕</button></span>`).join('')}</div>`:''}
        <p class="hint">Less than 0 plays earlier, more than 0 later. The whole song’s nudge is where Start lands after Go; a nudge from a section on fixes drift from there. [ and ] nudge the whole song while it plays. Saved for this file.</p></div>
    </div></div>`;
}
// A loop can also be part of a bar (Select's Loop this, Evan 2026-12-14): g.loopQ = {a, b, of} in quarters, good only while g.loop
// is still the array it was made with. Everything else that sets the loop makes a new array, so a beat range never outlives it.
const gpLoopBeats=()=>{const g=st.gp, L=g&&g.loopQ; return !!(g&&g.loop&&L&&L.of===g.loop);};
const gpLQ=()=>{const g=st.gp; if(!g||!g.loop) return null; return gpLoopBeats()?[g.loopQ.a,g.loopQ.b]:[g.bars[g.loop[0]].q0,g.bars[g.loop[1]].q1];};
const gpEnd=()=>{const g=st.gp; return g.loop?gpLQ()[1]:g.total;};
const gpStart=()=>{const g=st.gp; return g.loop?gpLQ()[0]:0;};
function gpPlay(){
  const g=st.gp; if(!g) return; ensureAC();
  let q=g.cur; if(q>=gpEnd()-1e-6||q<gpStart()-1e-6) q=gpStart();
  q=Math.max(gpLoopBeats()?gpStart():0,g.bars[gpBarAt(q)].q0); // like Drill, play counts in and starts from the top of the bar (a beat loop: from its first beat)
  const b=g.bars[gpBarAt(q)], beat=gpBeatQ(b), n=Math.round((b.q1-b.q0)/beat)||4, spb=beat/gpRate(q), t0=ac.currentTime+0.15+n*spb;
  g.cur=q; g.count={t0,n,spb}; g.lap={t0,q0:q,sq:q}; g.next=null; g.playing=true;
  met.tlen=st.tLeft!=null?st.tLeft:(saved.timer||0); met.endAt=met.tlen?t0+met.tlen:0; met.ending=false; g.stopAt=0; st.tLeft=null; st.timeUp=0; // the timer, as Drill's: it runs from Go
  if(saved.sound) for(let k=n;k>=1;k--) click(t0-k*spb,k===n?1760:1175,k===n?0.4:0.25); // a bar's count-in, always heard
  lsPbStop(); lsBegin(); g.timer=setInterval(gpSchedule,25); gpSchedule(); gpLogBegin();
  cancelAnimationFrame(g.raf); g.raf=requestAnimationFrame(gpFrame);
  render();
}
function gpPause(){const g=st.gp; if(!g||!g.playing) return; gpLogEnd(g); lsEnd(); st.tLeft=met.endAt&&!met.ending?Math.max(0,Math.min(met.tlen,met.endAt-ac.currentTime)):met.ending?null:st.tLeft; met.tlen=0; met.endAt=0; met.ending=false; g.stopAt=0; clearInterval(g.timer); cancelAnimationFrame(g.raf); gpBackHush(); g.playing=false; g.count=null; g.next=null; render();}
function gpStop(){const g=st.gp; if(!g) return; gpLogEnd(g); lsEnd(); clearInterval(g.timer); cancelAnimationFrame(g.raf); gpBackHush(); if(g.playing){met.tlen=0; met.endAt=0; met.ending=false; st.tLeft=null;} g.stopAt=0; g.playing=false; g.count=null;}
const gpToggle=()=>st.gp.playing?gpPause():gpPlay();
// ---- the highway's practice log (Evan, 2026-12-14): each run is a practice log entry, like a Drill run: the time played (pauses
// not counted), whole passes of the loop, the speed and the bars. Playing the same loop again within GP_RESUME carries on the
// same entry. A pass counts only when the now line went from the loop's first bar to its end without a jump (g.passOk);
// a speed change keeps it. Without a loop, playing the song from the top to the end is a pass. Clean is the player's mark.
const GP_RESUME=2*60e3, GP_MIN_SECS=3, GP_RUNS=20; // a highway run of 3 s or more is logged (a short loop's run counts too, Evan 2026-12-15); a stretch keeps its last 20 runs
const gpBarNo=q=>{const g=st.gp; return g.bars[gpBarAt(Math.max(0,Math.min(q,g.total-1e-6)))].bi+1;}; // the file's bar number at a spot
const gpLoopKey=()=>{const g=st.gp; return g.loop?g.loop.join('-')+(gpLoopBeats()?'@'+gpLQ().map(q=>Math.round(q*1000)/1000).join('-'):''):'all';};
const gpAtStart=q=>Math.abs(q-gpStart())<1e-6;
const gpPct=()=>gpSyncOn()?100:Math.round(saved.gpSpeed*100);
const gpBpmNow=()=>Math.round(gpBpm(gpStart())*gpPct()/100);
const gpSlug=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'file';
function gpSkill(){ // what the log calls this: the song (or tab), the track and the bars
  const g=st.gp, B=g.bars, L=g.loop, a=L?B[L[0]].bi+1:1, b=L?B[L[1]].bi+1:(g.song.bars||[]).length||1, bars=L?`${a}-${b}`:'all';
  const where=!L?'whole song':a===b?`bar ${a}`:`bars ${a}–${b}`;
  if(g.tab){ const n=String(g.name||'').replace(/^Tab: /,'')||'tab', whole=!L||L[0]===0&&L[1]===B.length-1;
    return {id:`tab:${gpSlug(n)}:${whole?'all':bars}`,name:`Tab “${n}”${whole?'':`, ${where}`}`,a,b}; }
  const sid=g.fid&&gpSongOf(g.fid), tr=g.song.tracks[g.ti], title=sid?LOG.skills[sid].name:(g.song.title||g.name);
  return {id:`gp:${g.fid||gpSlug(g.name)}:${g.ti}:${bars}`,name:`${title}${tr&&tr.name?` (${tr.name})`:''}, ${where}`,a,b,song:sid||null};
}
function gpLogBegin(){
  const g=st.gp; if(!g||!g.playing||g.jam) return; // playing a jam's transcript isn't practice to log if(g.lg) gpLogEnd(g);
  const sk=gpSkill(), p=gpPct(), b=gpBpmNow(), q0=g.lap?g.lap.q0:Math.max(0,g.cur||0);
  g.lg={skill:sk.id,name:sk.name,bars:[sk.a,sk.b],song:sk.song,lk:gpLoopKey(),t0:now(),passes:0,pct:[p,p],bpm:[b,b],q0,from:gpBarNo(q0),laps:0,part:0,...exTag()};
  if(g.noMerge){g.lg.fresh=true; g.noMerge=false;} // after a clean stretch sped up, the next one is its own
  g.passOk=!!g.lap&&gpAtStart(g.lap.q0);
}
function gpLogPass(){ // the lap that just ended: a whole pass, unless it began part way in
  const g=st.gp; if(!g||!g.lg) return;
  const pct=g.passPct||gpPct(), bpm=g.passBpm||gpBpmNow(); g.passPct=g.passBpm=0; // the speed the pass was played at
  if(g.passOk){ g.lg.passes++; g.lg.pct[1]=pct; g.lg.bpm[1]=bpm; } else g.lg.part++; // a lap that began part way in is a partial pass
  g.lg.laps++; g.passOk=true;
  if(g.sped){ g.sped=false; const e=g.lg; e.pct[1]=pct; e.bpm[1]=bpm; g.noMerge=true; gpLogEnd(g); gpLogBegin(); render(); } // a clean stretch sped up: a new stretch at the new speed
  else renderGpPass();
}
function gpLogEnd(g){ // the run stops (pause, stop, time up, another file or tab): into the log
  const e=g&&g.lg; if(!e) return; g.lg=null;
  const t=now(), secs=Math.round((t-e.t0)/1000);
  if(g===st.gp&&!g.noMerge){e.pct[1]=gpPct(); e.bpm[1]=gpBpmNow();}
  const run=gpRunOf(g,e,t,secs);
  const prev=g.lgLast&&findEntry(g.lgLast);
  if(!e.fresh&&prev&&prev.skill===e.skill&&e.t0-(g.lgEnd||0)<=GP_RESUME){ // played again soon after: the same sitting
    prev.secs+=secs; prev.passes=(prev.passes||0)+e.passes; prev.bpm[1]=e.bpm[1]; prev.pct[1]=e.pct[1];
    if(e.graded) ['grade','clean','cleanPct'].forEach(k=>{if(e[k]!=null) prev[k]=e[k]; else delete prev[k];});
    if(e.noted){ if(e.note) prev.note=e.note; else delete prev.note; }
    prev.part=(prev.part||0)+run.part; prev.end=t; prev.runs=[...(prev.runs||[]),run].slice(-GP_RUNS); if(run.tempos) prev.tempos=gpTempoJoin(prev.tempos,run.tempos);
    const s=LOG.sessions.find(s=>s.entries.includes(prev)); if(s) s.end=Math.max(s.end,t);
    g.lgEnd=t; lg.last=prev; saveLog(); return;
  }
  if(secs<GP_MIN_SECS&&!e.passes&&!e.grade&&!e.note) return;
  if(!LOG.skills[e.skill]||LOG.skills[e.skill].name!==e.name) LOG.skills[e.skill]={kind:'gp',name:e.name,updated:t};
  const out={id:rid('e'),skill:e.skill,t:e.t0,end:t,secs,bpm:e.bpm,pct:e.pct,passes:e.passes,part:run.part,bars:e.bars,runs:[run]};
  if(run.tempos) out.tempos=run.tempos; if(e.note) out.note=e.note;
  if(e.grade) out.grade=e.grade; if(e.clean) Object.assign(out,{clean:e.clean,cleanPct:e.cleanPct});
  if(e.song) out.song=e.song; if(g.acc) out.acc=g.acc; if(e.rid) Object.assign(out,{rid:e.rid,uid:e.uid});
  const s=sessionFor(e.t0); s.entries.push(out); s.end=Math.max(s.end,t);
  g.lgLast=out.id; g.lgEnd=t; lg.last=out; saveLog(); tuLinkEntry(out);
}
function gpRunOf(g,e,t,secs){ // one run, Play to stop: its times, the bars it started and stopped at, whole and partial passes, the speed, and the file's tempo changes inside what it played
  const r={t0:e.t0,t1:t,secs,from:e.from,passes:e.passes,part:e.part,pct:[...e.pct]};
  if(g!==st.gp||!g.bars||!g.bars.length) return r;
  const q=Math.max(0,g.cur||0), lq0=g.lap?g.lap.q0:e.q0, end=gpEnd()-1e-6, moved=q>lq0+1e-3;
  if(moved&&q<end) r.part++; // stopped part way through a lap
  const stopQ=moved?Math.min(q,end):e.laps?end:q; r.to=gpBarNo(stopQ); // stopped right at a lap's start: the lap before ended at the loop's end
  const qa=e.laps?gpStart():e.q0, qb=e.laps?gpEnd():stopQ, T=g.tempos||[];
  if(T.length){ const tp=[[gpBarNo(qa),gpBpm(qa)]]; T.forEach(x=>{ if(x.q>qa+1e-6&&x.q<qb-1e-6&&x.bpm!==tp[tp.length-1][1]) tp.push([gpBarNo(x.q),x.bpm]); }); if(tp.length>1) r.tempos=tp; }
  return r;
}
const gpTempoJoin=(a,b)=>{const m=new Map(); [...(a||[]),...(b||[])].forEach(x=>m.set(x.join(':'),x)); return [...m.values()].sort((x,y)=>x[0]-y[0]||x[1]-y[1]);};
function gpRunNow(){ // the stretch on this loop: the running entry plus the one it carries on, or the last one logged on it
  const g=st.gp; if(!g) return null; const e=g.lg, prev=g.lgLast&&findEntry(g.lgLast);
  const cont=!!prev&&(e?!e.fresh&&prev.skill===e.skill&&e.t0-(g.lgEnd||0)<=GP_RESUME:prev.skill===gpSkill().id);
  if(!e&&!cont) return null;
  const secs=(cont?prev.secs:0)+(e?Math.round((now()-e.t0)/1000):0), passes=(cont?prev.passes||0:0)+(e?e.passes:0);
  return {secs,passes,grade:(e&&e.graded?e.grade:cont?prev.grade:e&&e.grade)||'',note:(e&&e.noted?e.note:cont?prev.note:e&&e.note)||'',prev:cont?prev:null,e};
}
const gpCanMark=()=>{const g=st.gp; return !!g&&!!(g.loop||gpLoopS());};
function gpGrade(v){ // how the whole stretch on this loop went (Evan picked three answers, 2026-12-14); the same answer again takes it back
  const g=st.gp, r=gpRunNow(); if(!g||!r) return;
  const pct=r.e?gpPct():(r.prev.pct||[0,gpPct()])[1], bpm=r.e?gpBpmNow():r.prev.bpm[1], s=gpLoopS(), was=r.grade, to=was===v?'':v;
  [r.e,r.prev].forEach(x=>{ if(!x) return; gradeEntry(x,to,bpm,pct); if(x===r.e) x.graded=true; });
  if(r.prev) saveLog();
  if(s&&(was==='clean')!==(to==='clean')){ // a session's song loop or tab: Clean makes the next stretch faster, up to the top speed; taking it back puts the speed back
    const on=to==='clean', cur=s.now||s.from, sp=on?(pct>=s.to?s.to:Math.min(s.to,Math.max(pct,cur)+s.step)):(g.cleanWas!=null?g.cleanWas:cur);
    if(on) g.cleanWas=cur; s.now=sp; tuLinkLoop(s,on&&pct>=s.to); if(on&&pct>=s.to){exRunMark(); saveLog();}
    const it=gpLoopItem(); if(it){it.set={...it.set,now:s.now}; touch(LOG.routines[st.ex.rid]);}
    if(Math.round(saved.gpSpeed*100)!==sp||g.pend!=null){
      if(g.playing) g.pend=on?sp/100:null; // playing: from the top of the next pass, as a new stretch
      else {saved.gpSpeed=sp/100; g.pend=null; g.noMerge=on; save();} // stopped: the next Play is a new stretch at the new speed
    }
  }
  render();
}
function gpNote(v,keep){ // the player's own words on the stretch, beside its result (Evan, 2026-12-15: the tutor reads them)
  const r=gpRunNow(); if(!r) return; v=String(v||'').slice(0,RUN_NOTE_MAX); if(keep) v=v.trim();
  [r.e,r.prev].forEach(x=>{ if(!x) return; if(v) x.note=v; else delete x.note; if(x===r.e) x.noted=true; });
  if(r.prev&&keep) saveLog();
}
function gpPassHTML(){ // the play bar's tally for this stretch, and how it went (the shared resultHTML)
  if(!gpCanMark()) return ''; const r=gpRunNow(), sp=gpLoopS()?', and the next stretch is faster':'';
  const tip={clean:`This stretch on the loop was clean: logged clean at ${gpPct()}%${sp}. Shortcut: C.`,mostly:'Nearly clean: a slip or two. Logged, no speed-up.',notyet:'Not clean yet. Logged, no speed-up.'};
  return resultHTML({grade:r?r.grade:'',passes:r?r.passes:0,secs:r?r.secs:0,sug:lsSug(r),act:'gpgrade',id:'gppass',note:r?r.note:'',nk:'gp',off:r?'':'Play the loop: its time and passes are counted for you. Then say how the stretch went.',tip:v=>tip[v]});
}
function renderGpPass(){const el=document.getElementById('gppass'); if(!el) return; const f=noteFocus(); el.outerHTML=gpPassHTML(); noteRefocus(f);}
function gpSchedule(){
  // queue the clicks and notes of the next 0.15 seconds; at the loop's end, the next lap starts at the loop's start
  const g=st.gp; if(!g||!g.playing) return;
  const until=g.stopAt?Math.min(ac.currentTime+0.15,g.stopAt-1e-3):ac.currentTime+0.15; // time's up: nothing past where it stops
  for(let guard=0;guard<4;guard++){
    const L=g.next||g.lap, end=gpEnd(), tEnd=gpTimeOf(L,end), qTo=Math.min(end,gpQAt(L,until));
    if(qTo>L.sq) gpQueue(L,L.sq,qTo), L.sq=qTo;
    if(L.sq>=end-1e-9&&tEnd<until){ if(!g.loop){ if(!g.next) g.endAt=tEnd; return; } if(g.next) return; g.next={t0:tEnd,q0:gpStart(),sq:gpStart()}; g.passPct=gpPct(); g.passBpm=gpBpmNow();
      if(g.pend!=null){saved.gpSpeed=g.pend; g.pend=null; g.sped=true; save();} continue; } // a clean stretch's speed-up starts with the next pass
    return;
  }
}
function gpQueue(L,a,b){
  const g=st.gp; if(LS.take) lsExpect(L,a,b); // a take is checked against what's queued, heard or not
  if(!saved.sound) return;
  gpBackQueue(L,a,b); // the other tracks, when Others is on
  if(D.click) for(const bar of g.bars){ if(bar.q1<=a||bar.q0>=b) continue; const bq=gpBeatQ(bar);
    for(let q=bar.q0;q<bar.q1-1e-9;q+=bq) if(q>=a-1e-9&&q<b-1e-9) click(gpTimeOf(L,q),q===bar.q0?1760:1175,q===bar.q0?0.4:0.25); }
  if(D.notes) for(const e of g.ev){ if(e.q0>=b-1e-9) break; if(e.q0<a-1e-9) continue;
    for(const n of e.notes){ if(n.tie||n.dead) continue;
      let end=e.q1, x=n; while(x.next&&x.next.n.tie&&Math.abs(x.next.e.q0-end)<1e-6){end=x.next.e.q1; x=x.next.n;} // ties ring on
      const t=gpTimeOf(L,e.q0); gpTone(n,t,Math.min(4,gpTimeOf(L,end)-t)); } }
}
// ---- the other tracks, heard and not shown (Evan, 2026-12-14): with Others on, every track but the one on the highway plays
// along through the same clock (gpTimeOf), so speed, loops, seeking, Play along's nudges and tempo changes all hold. Drums play
// on a small built-in kit (GM drum numbers); a bass gets a rounder tone. One bus per run (g.bus: volume, then a compressor so
// many tracks don't clip); pause, stop and seek fade it, so nothing rings on. saved.gpBack (on/off) and saved.gpBackVol (0-100).
const gpBackOn=()=>!!(saved.gpBack&&st.gp&&!st.gp.tab);
const gpBackVol=()=>saved.gpBackVol==null?60:saved.gpBackVol;
// Spotlight (Evan, 2026-12-14): 0 = the others as loud and bright as your track; 100 = much softer (a third) and dull (a low-pass at 700 Hz)
const gpSpot=()=>saved.gpSpot==null?35:saved.gpSpot;
const gpSpotGain=()=>gpBackVol()/100*(1-0.65*gpSpot()/100);
const gpSpotHz=()=>Math.round(18000*Math.pow(700/18000,gpSpot()/100));
function gpBackTracks(){ const g=st.gp; if(!g||g.tab) return []; return g.song.tracks.map((t,i)=>({t,i})).filter(x=>x.i!==g.ti&&x.t.beats.some(b=>!b.rest&&b.notes.length)); }
function gpBackBuild(){ // every other track's notes in playing order, in quarter notes like g.ev: {q0,q1,m (MIDI, or the drum's number),k ('d' drum, 'b' bass, 'g' other),v,pm}
  const g=st.gp, s=g.song, ev=[], used=[];
  for(const {t,i} of gpBackTracks()){
    const by={}; t.beats.forEach(b=>{ if(!b.rest&&b.notes.length) (by[b.bar]=by[b.bar]||[]).push(b); });
    const k=t.perc?'d':Math.min(...t.tuning)<36?'b':'g', last={}; let n=0;
    g.bars.forEach(B=>{ const h=s.bars[B.bi];
      for(const b of by[B.bi]||[]){ const q0=B.q0+(b.t-h.start)/GP_TPQ, q1=q0+b.d/GP_TPQ;
        for(const x of b.notes){ if(x.dead&&!t.perc) continue; const st_=x.s;
          if(x.tie&&!t.perc&&last[st_]&&Math.abs(last[st_].q1-q0)<1e-6){ last[st_].q1=q1; continue; } // a tied note rings on
          const e={q0,q1,m:(t.tuning[st_-1]||0)+(t.perc?0:(t.capo||0)+(t.shift||0))+x.f,k,v:x.ghost?0.45:x.accent?1:0.8,pm:!!x.pm};
          ev.push(e); last[st_]=e; n++; } } });
    used.push({i,name:t.name||`Track ${i+1}`,perc:!!t.perc,bass:k==='b',n}); }
  ev.sort((a,b)=>a.q0-b.q0); g.bev=ev; g.bevOf=g.bars; g.bevTi=g.ti; g.backTr=used; return ev;
}
function gpBackBus(){ const g=st.gp; if(g.bus) return g.bus;
  const v=ac.createGain(), lp=ac.createBiquadFilter(); v.gain.value=gpSpotGain(); lp.type='lowpass'; if(lp.Q) lp.Q.value=0.5; lp.frequency.value=gpSpotHz(); v.connect(lp); let out=lp;
  try{ if(ac.createDynamicsCompressor){ const c=ac.createDynamicsCompressor(); c.threshold.value=-18; c.ratio.value=4; lp.connect(c); out=c; } }catch(e){}
  out.connect(ac.destination); return g.bus={v,lp,out}; }
function gpBackHush(){ const g=st.gp, B=g&&g.bus; if(!B) return; g.bus=null;
  try{ const t=ac.currentTime; B.v.gain.cancelScheduledValues&&B.v.gain.cancelScheduledValues(t); B.v.gain.setValueAtTime(B.v.gain.value,t); B.v.gain.exponentialRampToValueAtTime(0.0001,t+0.08); setTimeout(()=>{try{B.out.disconnect(); B.v.disconnect(); B.lp.disconnect();}catch(e){}},250); }catch(e){} }
function gpBackSetVol(x){ saved.gpBackVol=Math.max(0,Math.min(100,Math.round(+x||0))); gpBackApply(); }
function gpBackApply(){ const B=st.gp&&st.gp.bus; if(!B) return; try{ const t=ac.currentTime; B.v.gain.setTargetAtTime(Math.max(0.0001,gpSpotGain()),t,0.03); B.lp.frequency.setTargetAtTime(gpSpotHz(),t,0.03); }catch(e){} }
function gpSpotSet(x){ saved.gpSpot=Math.max(0,Math.min(100,Math.round(+x||0))); gpBackApply(); }
function gpBackQueue(L,a,b){ // the other tracks' notes from a to b of this lap
  const g=st.gp; if(!gpBackOn()) return;
  if(!g.bev||g.bevOf!==g.bars||g.bevTi!==g.ti) gpBackBuild();
  const E=g.bev; let lo=0, hi=E.length; while(lo<hi){const m=(lo+hi)>>1; if(E[m].q0<a-1e-9) lo=m+1; else hi=m;}
  if(lo>=E.length||E[lo].q0>=b-1e-9) return; const bus=gpBackBus(), sc=Math.min(1,1.6/Math.sqrt(Math.max(1,g.backTr.length)));
  for(let i=lo;i<E.length&&E[i].q0<b-1e-9;i++){ const e=E[i], t=gpTimeOf(L,e.q0), d=Math.min(4,Math.max(0.05,gpTimeOf(L,e.q1)-t));
    g.backN=(g.backN||0)+1; if(e.k==='d') gpDrum(bus.v,e.m,t,e.v*sc); else gpBackTone(bus.v,e,t,d,sc); } }
function gpBackTone(out,e,t,dur,sc){ // a softer pluck than the track's own, or a round bass
  try{ const f=440*Math.pow(2,(e.m-69)/12), o=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter(), bass=e.k==='b';
    o.type=bass?'triangle':'sawtooth'; o.frequency.setValueAtTime(f,t);
    const len=e.pm?0.16:Math.max(0.12,dur+0.04), vol=(bass?0.34:0.11)*e.v*sc;
    lp.type='lowpass'; lp.frequency.setValueAtTime(bass?900:2200,t); lp.frequency.exponentialRampToValueAtTime(bass?400:800,t+Math.max(0.2,len));
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.008); g.gain.exponentialRampToValueAtTime(vol*0.5,t+Math.min(0.3,len)); g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t+len+0.05); }catch(x){} }
let gpNoise=null;
function gpDrum(out,m,t,v){ // General MIDI drums on a tiny synth kit: kick, snare, hats, toms, cymbals; anything else a short tick
  try{
    if(!gpNoise){ const n=ac.sampleRate||44100; gpNoise=ac.createBuffer(1,n,n); const d=gpNoise.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; }
    const env=(vol,len)=>{const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol*v),t+0.003); g.gain.exponentialRampToValueAtTime(0.0001,t+len); g.connect(out); return g;};
    const noise=(type,fq,vol,len)=>{const s=ac.createBufferSource(), f=ac.createBiquadFilter(); s.buffer=gpNoise; f.type=type; f.frequency.setValueAtTime(fq,t); s.connect(f); f.connect(env(vol,len)); s.start(t); s.stop(t+len+0.02);};
    const sweep=(f0,f1,vol,len)=>{const o=ac.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+len*0.8); o.connect(env(vol,len)); o.start(t); o.stop(t+len+0.02);};
    const TOM={41:80,43:95,45:110,47:130,48:150,50:175};
    if(m===35||m===36) sweep(140,45,0.9,0.28);
    else if(m===38||m===40||m===37||m===39){ noise('bandpass',m===37?3000:1800,m===37?0.25:0.55,m===37?0.05:0.16); if(m!==37&&m!==39) sweep(220,170,0.3,0.08); }
    else if(m===42||m===44) noise('highpass',7500,0.22,0.045);
    else if(m===46) noise('highpass',7000,0.22,0.28);
    else if(TOM[m]) sweep(TOM[m]*1.6,TOM[m],0.6,0.3);
    else if(m===49||m===52||m===55||m===57) noise('highpass',5000,0.28,1.2);
    else if(m===51||m===53||m===59) noise('highpass',6500,0.16,0.4);
    else noise('highpass',4000,0.15,0.06);
  }catch(x){} }
function gpBackHTML(){ // the Others row under Track: play the other tracks, how loud, and which ones
  const g=st.gp; if(g.tab) return ''; const T=gpBackTracks(); if(!T.length) return '';
  const on=!!saved.gpBack, names=T.map(({t,i})=>esc(t.name||`Track ${i+1}`)+(t.perc?' (drums, on a simple kit)':''));
  return `<div class="gprow gpbackr"><span class="blab">Others</span><button class="chip" data-act="gpback" aria-pressed="${on}" data-tip="Hear the file’s other tracks while you play this one. They aren’t shown; they follow the speed, the loop and Play along.">${on?'Playing':'Muted'}</button>${on?`<input type="range" id="gpBackVol" min="0" max="100" step="5" value="${gpBackVol()}" aria-label="Other tracks’ volume" data-tip="How loud the other tracks are: ${gpBackVol()}%.">`:''}</div>`
    +(on?`<label class="gprow gpspotr"><span class="blab">Spotlight</span><input type="range" id="gpSpot" min="0" max="100" step="5" value="${gpSpot()}" aria-label="Spotlight on your track" data-tip="Make your track stand out: to the right the others get softer and duller (${gpSpot()}%). All the way left, they sound as your track does."></label>`:'')
    +(on?`<p class="hint gpbackh">Heard, not shown: ${names.join(', ')}. Every instrument plays on fretmap’s own simple sounds, not the file’s.${D.notes?'':' Your track’s notes are off (⚙), so you hear only the others.'}</p>`:'');
}
function gpTone(n,t,dur){
  // Drill's plucked tone, bending and sliding with the note
  try{
    const f=440*Math.pow(2,(gpMidi(n)+(gpTr().shift||0)-69)/12), o=ac.createOscillator(), o2=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter(), g2=ac.createGain();
    o.type='triangle'; o2.type='sine'; g2.gain.value=0.25;
    const glide=(hz,at)=>{o.frequency.linearRampToValueAtTime(hz,at); o2.frequency.linearRampToValueAtTime(hz*2,at);};
    o.frequency.setValueAtTime(f,t); o2.frequency.setValueAtTime(f*2,t);
    if(n.bend) n.bend.forEach(p=>glide(f*Math.pow(2,p.val/12),t+p.pos*dur));
    else if(n.slide&&n.next&&(n.slide==='shift'||n.slide==='legato')){o.frequency.setValueAtTime(f,t+dur*.7); o2.frequency.setValueAtTime(f*2,t+dur*.7); glide(f*Math.pow(2,(n.next.n.f-n.f)/12),t+dur*.95);}
    const len=n.pm?0.18:Math.max(0.15,dur+0.05), vol=n.ghost?0.1:0.26;
    lp.type='lowpass'; lp.frequency.setValueAtTime(3200,t); lp.frequency.exponentialRampToValueAtTime(700,t+1);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.006); g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(ac.destination);
    o.start(t); o2.start(t); o.stop(t+len+0.1); o2.stop(t+len+0.1);
  }catch(e){}
}
function gpFrame(){
  const g=st.gp; if(!g||!g.playing) return;
  const now=ac.currentTime;
  if(g.next&&now>=g.next.t0){g.lap=g.next; g.next=null; gpLogPass();} // a lap of the loop is over
  if(g.lg&&g.lg.lk!==gpLoopKey()) {gpLogEnd(g); gpLogBegin();} // another loop: its own entry
  if(g.stopAt&&now>=g.stopAt){const len=saved.timer||1; if(g.loop) gpLogPass(); g.cur=g.loop?gpStart():Math.min(g.total,gpQAt(g.lap,g.stopAt-1e-3)); gpStop(); st.timeUp=len; render(); return;}
  if(g.endAt&&now>=g.endAt&&!g.loop){gpLogPass(); g.cur=g.total; g.endAt=0; gpStop(); render(); return;}
  g.cur=now<g.lap.t0?g.lap.q0:Math.min(gpEnd(),gpQAt(g.lap,now));
  if(met.endAt&&now>=met.endAt&&!met.ending){ // time's up: a loop finishes its pass, a song the bar it's in, as Drill finishes its run
    met.ending=true; g.stopAt=g.loop?(g.next?g.next.t0:gpTimeOf(g.lap,gpEnd())):gpTimeOf(g.lap,Math.min(gpEnd(),g.bars[gpBarAt(g.cur)].q1)); }
  if(LS.take) lsMapTick(); updTimer(); gpDraw(); g.raf=requestAnimationFrame(gpFrame);
}
function gpSeek(q){ // jump while playing or stopped
  const g=st.gp; g.cur=Math.max(0,Math.min(g.total,q)); g.win=gpWinFor(g.cur,g.win);
  if(g.playing){ gpBackHush(); if(LS.take) lsSeekCut(); g.lap={t0:ac.currentTime+0.05,q0:g.cur,sq:g.cur}; g.next=null; g.endAt=0; g.passOk=gpAtStart(g.cur); if(met.ending){met.ending=false; g.stopAt=0; met.endAt=ac.currentTime;} } // time's up already: work out where it stops again
  gpDraw();
}

// ---- Drill on the highway (Evan, 2026-12-16: any drill can be shown on the highway or the fretboard, with the same things around it).
// Drill's own line (st.seq) becomes a song shaped like a tab's (dhSong), built like a file (gpBuild) into st.dh, and drawn by the
// highway's own code with st.gp pointed at it for the draw (dhDraw). Drill's clock (met, draw) still plays it: the place comes from
// the step playing (st.dhAt), so the rows, tab loop, tempo ramp, timer, log and takes are Drill's, unchanged. Two passes are laid
// out when the next pass plays the same notes (dhSameNext), so what's coming shows past the end. Clicks and drags on the highway do
// nothing here (they'd move a file); Ctrl and the wheel zoom. Dots are degrees in the key, note names, or fingers (gpFingers: chords by their diagram).
function viewSeg(label='View'){ return seg(label,'dview',[['neck','Fretboard'],['hw','Highway']],saved.dView==='hw'?'hw':'neck'); }
function dhOn(){ return st.mode==='drill'&&!gpView()&&saved.dView==='hw'&&!picking()&&!(D.line==='prog'&&!cur.prog)&&!!st.seq&&st.seq.length>0; }
function dhSameNext(){ // does the next pass play the same notes? (passEnd makes a fresh line for these)
  if(loopOn()) return true; if(D.where==='cycle'&&cycleShapes().length>1) return false;
  if(D.pattern==='walk'&&(D.line==='scale'||D.plan==='tones')) return false;
  if(D.line==='prog'&&(D.plan==='line'&&D.over!=='restart'&&cur.prog&&cur.nbars>1||D.plan==='triads'&&D.tinv==='turn')) return false;
  return true; }
function dhNotes(n){ // the notes a step sounds, as the highway's strings count them (1 = high e)
  if(n.rest) return [];
  if(n.chord){ const c=n.n?stepKind(n.strum||'x'):'x'; if(c==='.') return [];
    const v=n.n?(n.v||(cur.prog&&cur.prog[n.ci]&&cur.prog[n.ci].voicing)):cur.voicing; if(!v) return [];
    const down=n.n?(n.down??n.k%2===0):true;
    return (down?[0,1,2,3,4,5]:[5,4,3,2]).filter(s=>v.frets[s]!=null).map(s=>c==='m'?{s:6-s,f:v.frets[s],dead:true}:{s:6-s,f:v.frets[s]}).sort((a,b)=>a.s-b.s); }
  return [{s:6-n.s,f:n.f}]; }
function dhSong(){
  const S=st.seq, T=GP_TPQ, BAR=T*4, beats=[], C=[], copies=dhSameNext()&&!loopOn()?2:1, last={};
  let t=0;
  for(let c=0;c<copies;c++) S.forEach((n,k)=>{ const d=Math.round(n.n?BAR/n.n:T/D.sub), notes=dhNotes(n);
    if(n.sl&&notes.length===1){ const p=last[notes[0].s]; if(p&&p.t===t-p.d) p.n.hammer=true; } // Drill marks the note a slur lands on; the highway marks the one it leaves
    notes.forEach(x=>{last[x.s]={n:x,t,d};});
    const name=n.ci!=null&&cur.prog&&cur.prog[n.ci]?cur.prog[n.ci].ch.name:n.chord&&!n.n&&cur.chord?cur.chord.name:null;
    if(name&&(n.head||!n.n||n.ci!==(S[k-1]||{}).ci)&&(!C.length||C[C.length-1].name!==name||C[C.length-1].t<t-BAR*4)) C.push({bar:Math.floor(t/BAR),t,name});
    beats.push({bar:Math.floor(t/BAR),t,d,voice:0,notes,...(notes.length?{}:{rest:true})}); t+=d; });
  const nb=Math.max(1,Math.ceil(t/BAR-1e-9)), bars=[]; if(t<nb*BAR) beats.push({bar:nb-1,t,d:nb*BAR-t,voice:0,notes:[],rest:true});
  for(let i=0;i<nb;i++) bars.push({num:4,den:4,start:i*BAR,len:BAR});
  return {format:'drill',title:'Drill',artist:'',tempo:saved.bpm,tempos:[],bars,tracks:[{name:'Drill',perc:false,beats,tuning:MIDI.slice().reverse(),frets:24,capo:capo()}],tabChords:C};
}
function dhGet(){
  const k=[D.sub,F.key,F.fam,F.mode,capo(),MIDI.join(),D.line,D.plan,loopOn()?st.loop.a+'-'+st.loop.b:'',dhSameNext(),cur.voicing?cur.voicing.frets.join():'',cur.prog?cur.prog.map(p=>p.voicing?p.voicing.frets.join():'-').join(';'):''].join('|');
  if(st.dh&&st.dh.seq===st.seq&&st.dh.k===k) return st.dh;
  const keep=st.gp, g={song:dhSong(),name:'Drill',ti:0,cur:0,playing:false,loop:null,win:0,lap:null,drill:true,tab:true,off:true,seq:st.seq,k};
  st.gp=g; try{ gpBuild(); }finally{ st.gp=keep; }
  if(loopOn()){ const a=lsQD(st.loop.a), n=st.seq[st.loop.b], b=lsQD(st.loop.b)+(n&&n.n?4/n.n:1/D.sub); g.loop=[0,0]; g.loopQ={a,b,of:g.loop}; }
  return st.dh=g;
}
function dhCur(){ // the place on Drill's line now, in quarters: from the step playing, moving on at the tempo until the next step
  if(LS.pb&&st.dhPbQ!=null) return st.dhPbQ;
  const A=st.dhAt; if(st.playing&&A&&ac) return Math.min(A.q1,A.q+Math.max(0,ac.currentTime-A.t)*saved.bpm/60);
  if(st.idx>=0&&st.seq[st.idx]) return lsQD(st.idx); return loopOn()?lsQD(st.loop.a):0; }
function dhDraw(){
  const g=dhGet(); if(!g) return; g.cur=dhCur(); g.win=0;
  const keep=st.gp, lab=saved.gplab; st.gp=g; saved.gplab=saved.labels==='notes'?'notes':chordPlay()&&saved.fing!==false||saved.labels==='fing'?'fing':'key';
  try{ gpHighway(); }finally{ st.gp=keep; saved.gplab=lab; }
  const wh=document.getElementById('dhWhere'); if(wh){ const u=Math.max(0,Math.floor(Math.max(0,g.cur)/4+1e-9)), nb=Math.round(st.seq.reduce((a,n)=>a+(n.n?4/n.n:1/D.sub),0)/4)||1, b=u%nb;
    const x=`Bar <b>${b+1}</b> of ${nb} · beat <b>${Math.floor(Math.max(0,g.cur)-u*4+1e-9)+1}</b>`; if(wh.innerHTML!==x) wh.innerHTML=x; }
}
function dhHwhHTML(){
  const z=gpZoom(), i=GP_ZS.indexOf(z), ref=saved.labels!=='notes'&&D.ref==='chord';
  return `<span class="gpwhere" id="dhWhere" aria-live="off"></span>${ref?`<span class="hint" data-tip="Labels: Chord counts degrees from each chord's root on the fretboard. The highway's dots count from the key's root, ${esc(keyName())}.">Degrees from ${esc(keyName())}</span>`:''}<span class="sp"></span>
    <span class="gpzoom"><span class="lab">Show</span><button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.min(4,i+1)]}" aria-label="Show more bars" data-tip="Zoom out: more bars on the highway. Shortcut: −, or Ctrl and the wheel.">−</button>
    <div class="seg" role="group" aria-label="Bars shown">${GP_ZS.map(n=>`<button data-act="gpzoom" data-z="${n}" aria-pressed="${n===z}">${n} bar${n>1?'s':''}</button>`).join('')}</div>
    <button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.max(0,i-1)]}" aria-label="Show fewer bars" data-tip="Zoom in: fewer bars, more room for each note. Shortcut: +, or Ctrl and the wheel.">+</button></span>`;
}
document.getElementById('hwh').addEventListener('click',e=>{ const b=e.target.closest('[data-act=gpzoom]'); if(b&&dhOn()&&!gpOn()) gpZoomTo(+b.dataset.z); }); // with a file open, the highway's own handler zooms
{const nb=document.querySelector('.neck-box'); ['pointerdown','pointermove','pointerup','click','wheel'].forEach(t=>nb.addEventListener(t,e=>{ // Drill's line: the file's scrub, jump and select don't apply
  if(!dhOn()||!e.target.closest||!e.target.closest('#hw,#gpsheet,#gpsheet2,#ov')) return;
  if(t==='wheel'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(e.deltaY>0?1:-1)))]); }
  e.stopPropagation(); },{capture:true,passive:false}));}
// ---- a file (or tab exercise) on the fretboard (Evan, 2026-12-16): View: Fretboard in the bar over it (saved.gView). The Drill neck
// lights the notes sounding at the now line (degree colors, Dots show's labels, finger colors when on) and fades the next beat's
// notes in; about 7 frets follow them. The strip, the bar line, the notation and tab (with a take's marks), the play bar, Listen
// and the left panel are the highway's own. Drawn only when what sounds changes (g.gvKey); clicks on the neck do nothing here.
function gvNeck(){ return st.mode==='drill'&&gpView()&&saved.gView==='neck'&&!!(st.gp&&st.gp.song); }
function gvDraw(){
  const g=st.gp; if(!g||!g.ev) return; gpSheet();
  const now=[], nx=[]; let nq=null;
  for(const e of g.ev){ if(e.q1<=g.cur-1e-9) continue; if(e.q0<=g.cur+1e-9){ now.push(...e.notes); continue; }
    if(nq==null) nq=e.q0; if(e.q0>nq+1e-9) break; nx.push(...e.notes.filter(n=>!n.tie)); }
  const FG=gpFingOn(), key=[now,nx].map(L=>L.map(n=>`${n.s}/${n.f}/${n.dead?1:0}/${n.fg}`).join(',')).join('|')+`|${gpLab()}|${FG}|${cur.key}|${g.ti}|${horiz}`;
  if(g.gvKey===key) return; g.gvKey=key;
  const fr=[...now,...nx].filter(n=>!n.dead).map(n=>n.f), fz=fr.filter(f=>f>0), lo=fz.length?Math.min(...fz):1, hi=fz.length?Math.max(...fz):1;
  const a=fr.includes(0)||lo<=3?0:Math.min(NF-7,lo-1); setZoom(a,Math.min(NF,Math.max(a+7,hi+1)));
  const at={}; nx.forEach(n=>{at[(6-n.s)+':'+n.f]={n,nx:true};}); now.forEach(n=>{at[(6-n.s)+':'+n.f]={n};});
  const one=now.filter(n=>!n.tie&&!n.dead), lit=one.length===1?6-one[0].s:-1;
  [...strsEl.children].forEach((sp,s)=>{sp.classList.toggle('play',s===lit); if(s===lit) sp.style.setProperty('--c',FG?gpFgCol(one[0]):COL[gpIv(one[0])]);});
  barreEl.style.display='none'; nextTagEl.hidden=true;
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){ const c=cells[s][f], A=at[s+':'+f]; c.classList.remove('out');
    if(!A){dot(c,null); continue;} const n=A.n, iv=gpIv(n);
    dot(c,n.dead?{t:'×',cls:'mute'+(A.nx?' faint':'')}:{t:gpLabel(n),c:FG?gpFgCol(n):COL[iv],cls:(iv===0&&!FG?'root':'')+(gpOut(iv)&&!FG?' outk':'')+(A.nx?' faint':'')}); }
}
// ---------- drawing ----------
function gpDraw(){ if(!gpOn()) return; drawBoard(); gpHighway(); gpMarkBars(); }
// zoom: the highway shows 1, 2, 4, 8 or 16 bars after the now line (saved.gpZoom)
const GP_ZS=[1,2,4,8,16], gpZoom=()=>GP_ZS.includes(saved.gpZoom)?saved.gpZoom:4;
function gpGeom(W){const g=st.gp, NOW=Math.min(220,W*.2), PX=(W-NOW)/(gpZoom()*(g.barQ||4)); return {NOW,PX,q0:g.cur-NOW/PX,q1:g.cur+(W-NOW)/PX};}
const gpHwW=()=>{const c=document.getElementById('hw'); return c&&c.getBoundingClientRect().width||900;};
function gpZoomTo(z){saved.gpZoom=z; save(); render();}
function gpHighway(){
  if(dhOn()&&!(st.gp&&st.gp.drill)) return dhDraw(); // Drill's line is on show, not the file
  if(gvNeck()&&!(st.gp&&st.gp.drill)) return gvDraw(); // the file on the fretboard
  const c=document.getElementById('hw'); if(!c||c.hidden) return;
  const r=c.getBoundingClientRect(); if(!r.width) return;
  const dpr=window.devicePixelRatio||1, W=r.width, H=r.height;
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);}
  const x=c.getContext('2d'); if(!x) return; x.setTransform(dpr,0,0,dpr,0,0);
  const g=st.gp, tr=gpTr(), S=tr.tuning.length, CL=g.chords&&g.chords.some(c=>!c.none)?22:0, top=30+CL, lh=(H-top-12)/S, y=s=>top+(s-.5)*lh, {NOW,PX}=gpGeom(W), X=q=>NOW+(q-g.cur)*PX;
  const wood=x.createLinearGradient(0,0,0,H); wood.addColorStop(0,'#3A2116'); wood.addColorStop(.22,'#4A2C1D'); wood.addColorStop(.78,'#4A2C1D'); wood.addColorStop(1,'#3A2116');
  x.fillStyle=wood; x.fillRect(0,0,W,H);
  x.fillStyle='rgba(0,0,0,.28)'; x.fillRect(0,0,NOW,H); // what has passed
  const q0=g.cur-NOW/PX-1, q1=g.cur+(W-NOW)/PX+1;
  x.textBaseline='alphabetic';
  for(const b of g.bars){ if(b.q1<q0||b.q0>q1) continue;
    const bq=gpBeatQ(b), bw=(b.q1-b.q0)*PX; if(bq*PX>14) for(let q=b.q0+bq;q<b.q1-1e-9;q+=bq){x.fillStyle='rgba(239,231,214,.10)'; x.fillRect(X(q),top-6,1,H-top);}
    const bx=X(b.q0); x.fillStyle='rgba(239,231,214,.55)'; x.fillRect(bx-1,top-10,2,H-top+4);
    x.fillStyle='#EFE7D6'; x.font='600 12px Sora,system-ui,sans-serif'; x.textAlign='left';
    const num=String(b.bi+1)+(b.pass>1&&bw>80?' (again)':''); if(bw>28||b.bi%4===0) x.fillText(num,bx+5,top-13);
    if(b.marker&&b.pass===1&&bw>60){x.fillStyle='#E9A93A'; x.font='700 13px Sora,system-ui,sans-serif'; x.fillText(b.marker,bx+14+x.measureText(num).width,top-13);}
  }
  if(CL){ // chord names where they change; a name that would run into the one before it waits for room
    x.textBaseline='alphabetic'; x.textAlign='left'; let right=-1e9;
    const k=g.chords.findIndex(c=>X(c.q)>=0), pin=k<0?g.chords[g.chords.length-1]:g.chords[k-1]; // the chord still sounding at the left edge stays named there
    g.chHits=[];
    if(pin&&!pin.none){ x.font=(pin.src==='file'?'700 ':'italic 700 ')+'14px Sora,system-ui,sans-serif'; const t=pin.name+(pin.arp?' arp.':''), w=x.measureText(t).width, nx=k<0?1e9:X(g.chords[k].q);
      if(nx>w+16){x.fillStyle='rgba(239,231,214,.6)'; x.fillText(t,5,19); right=5+w; g.chHits.push({x0:1,y0:2,x1:9+w,y1:CL+2,C:pin});} }
    for(const c of g.chords){ const cx=X(c.q); if(cx<0) continue; if(cx>W) break; if(c.none) continue;
      x.font=(c.src==='file'?'700 ':'italic 700 ')+'14px Sora,system-ui,sans-serif'; const t=c.name+(c.arp?' arp.':''), w=x.measureText(t).width;
      if(cx<right+8) continue; right=cx+w; g.chHits.push({x0:cx,y0:2,x1:cx+w+9,y1:CL+2,C:c});
      x.fillStyle='rgba(239,231,214,.35)'; x.fillRect(cx,6,1.5,CL-2);
      x.fillStyle=c.src==='file'?'#EFE7D6':'#E6DCC6'; x.fillText(t,cx+5,19); }
    x.fillStyle='rgba(0,0,0,.22)'; x.fillRect(0,CL+2,W,1); }
  if(g.loop){const [a,b]=gpLQ().map(X); x.fillStyle='rgba(0,0,0,.35)'; if(a>0) x.fillRect(0,top-8,a,H); if(b<W) x.fillRect(b,top-8,W-b,H); x.fillStyle='#E9A93A'; x.fillRect(a-2,top-8,4,H); x.fillRect(b-2,top-8,4,H);}
  if(g.sel){const a=X(g.sel.a), b=X(g.sel.b); x.fillStyle='rgba(127,184,255,.2)'; x.fillRect(a,top-8,b-a,H); x.strokeStyle='#7FB8FF'; x.lineWidth=2; x.strokeRect(a+1,top-7,b-a-2,H-top+5);} // Select's beats
  for(let s=1;s<=S;s++){const w=.6+s*.25; x.fillStyle='rgba(228,221,204,.75)'; x.fillRect(0,y(s)-w/2,W,w);}
  const RB=Math.max(3.5,Math.min(14,lh*.42,PX*.26+2)); // the note heads' radius, below
  g.arpHits=[];
  for(const A of g.arps||[]){ const a=X(A.a)-RB-7, b=X(A.b)+RB+7; if(b<0||a>W) continue; // an arpeggio: a band in its chord's root color behind its notes
    const c=COL[((A.root-cur.key)%12+12)%12], y0=y(A.s0)-RB-7, y1=y(A.s1)+RB+7; g.arpHits.push({x0:a,y0:y0-8,x1:b,y1,A});
    x.fillStyle=c+'30'; x.strokeStyle=c+'aa'; x.lineWidth=1.5; x.beginPath(); x.roundRect?x.roundRect(a,y0,b-a,y1-y0,12):x.rect(a,y0,b-a,y1-y0); x.fill(); x.stroke();
    x.font='700 12px Sora,system-ui,sans-serif'; x.textAlign='left'; x.textBaseline='alphabetic'; const t=`${A.name} arp.`, tw=x.measureText(t).width;
    if(b-a>tw+8){x.fillStyle='rgba(20,12,8,.72)'; x.fillRect(a+3,y0-8,tw+10,16); x.fillStyle=c; x.fillText(t,a+8,y0+4);} }
  x.fillStyle='#E9A93A'; x.fillRect(NOW-1.5,top-10,3,H-top+6); // now
  const R=Math.max(3.5,Math.min(14,lh*.42,PX*.26+2)), F_=`700 ${Math.round(R*.95)}px Sora,system-ui,sans-serif`, small='700 11px Sora,system-ui,sans-serif', pearl='#EFE7D6';
  const vis=g.ev.filter(e=>e.q1>=q0&&e.q0<=q1), FG=gpFingOn(); // with finger colors on, each note takes its finger's color in place of its degree's
  for(const e of vis) for(const n of e.notes){ // how long each note rings, then its technique
    const iv=gpIv(n), a=X(e.q0), b=X(e.q1)-3, yy=y(n.s), nx=n.next;
    x.fillStyle=(FG?gpFgCol(n):COL[iv])+'99'; x.beginPath(); x.roundRect?x.roundRect(n.tie?a-3:a,yy-4,Math.max(4,b-a+(n.tie?3:0)),8,4):x.rect(a,yy-4,Math.max(4,b-a),8); x.fill();
    x.strokeStyle=pearl; x.fillStyle=pearl; x.lineWidth=2; x.textAlign='center';
    if(n.vib){x.lineWidth=1.6; x.beginPath(); for(let px=a+R+4,k=0;px<b;px+=4,k++) x.lineTo(px,yy-R-1+(k%2?3:-3)); x.stroke(); x.lineWidth=2;}
    if(n.hammer&&nx){const b2=X(nx.e.q0); x.beginPath(); x.moveTo(a,yy-R-2); x.quadraticCurveTo((a+b2)/2,yy-R-16,b2,yy-R-2); x.stroke(); if(b2-a>14){x.font=small; x.fillText(nx.n.f>n.f?'h':'p',(a+b2)/2,yy-R-14);}}
    if((n.slide==='shift'||n.slide==='legato')&&nx){const b2=X(nx.e.q0), up=nx.n.f>n.f; x.lineWidth=2.5; x.beginPath(); x.moveTo(a+R,yy+(up?5:-5)); x.lineTo(b2-R,yy+(up?-5:5)); x.stroke(); x.font=small; x.fillText('sl.',(a+b2)/2,yy+R+7);}
    else if(n.slide&&n.slide!=='shift'&&n.slide!=='legato'){const out=n.slide.startsWith('out'), up=n.slide==='outUp'||n.slide==='inBelow'; x.lineWidth=2.5; x.beginPath();
      if(out){x.moveTo(a+R+2,yy); x.lineTo(a+R+22,yy+(up?-8:8));} else {x.moveTo(a-R-22,yy+(up?8:-8)); x.lineTo(a-R-2,yy);} x.stroke();}
    if(n.pm&&PX>40){x.font=small; x.fillText('PM',a,yy+R+9);}
    if(n.bend&&!n.tie){const B=gpBendTo(n); x.beginPath(); x.moveTo(a+R,yy); x.quadraticCurveTo(a+R+16,yy,a+R+18,yy-lh*.5); x.stroke();
      x.beginPath(); x.moveTo(a+R+13,yy-lh*.38); x.lineTo(a+R+18,yy-lh*.54); x.lineTo(a+R+23,yy-lh*.38); x.fill();
      if(PX>30){x.textAlign='left'; x.font=small; x.fillText(`${B.word} → ${B.to}`,a+R+26,yy-lh*.44);}}
  }
  for(const e of vis){ // heads: the fret to play, colored by its degree
    const xs=X(e.q0), ns=e.notes.filter(n=>!n.tie).sort((a,b)=>a.s-b.s), now=g.cur>=e.q0&&g.cur<e.q1;
    if(ns.length>1){x.fillStyle='rgba(239,231,214,.6)'; x.fillRect(xs-1,y(ns[0].s),2,y(ns[ns.length-1].s)-y(ns[0].s));}
    for(const n of ns){ const iv=gpIv(n), yy=y(n.s);
      x.save(); if(now){x.shadowColor=FG?gpFgCol(n):COL[iv]; x.shadowBlur=16;}
      x.beginPath(); x.arc(xs,yy,R,0,7); x.fillStyle=n.dead?'#8d877a':FG?gpFgCol(n):COL[iv]; x.fill(); x.shadowBlur=0;
      if(FG&&n.fg===0&&!n.dead){x.lineWidth=2; x.strokeStyle='#14110d'; x.beginPath(); x.arc(xs,yy,R-1.5,0,7); x.stroke();}
      if(!FG&&!n.dead&&iv===0){x.lineWidth=3; x.strokeStyle=pearl; x.stroke();}
      if(!FG&&!n.dead&&gpOut(iv)){x.setLineDash([3,2]); x.lineWidth=2; x.strokeStyle='#14110d'; x.beginPath(); x.arc(xs,yy,R-1.5,0,7); x.stroke(); x.setLineDash([]);}
      if(now){x.lineWidth=3; x.strokeStyle='#1B2620'; x.beginPath(); x.arc(xs,yy,R+3,0,7); x.stroke();}
      if(R>=9){x.fillStyle='#14110d'; x.font=F_; x.textAlign='center'; x.textBaseline='middle';
        const t=n.dead?'×':gpLabel(n); x.fillText(n.ghost&&!n.dead?`(${t})`:t,xs,yy+1); x.textBaseline='alphabetic';} x.restore(); }
  }
  for(let s=1;s<=S;s++){ // the string names, on top
    x.fillStyle='rgba(20,12,8,.75)'; x.beginPath(); x.arc(16,y(s),10,0,7); x.fill();
    x.fillStyle=pearl; x.font='700 12px Sora,system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle';
    const m=tr.tuning[s-1]; x.fillText(s===1&&m%12===4?'e':noteName(m%12),16,y(s)+1); x.textBaseline='alphabetic';}
  lsMarks(x,{vis,X,y,R,PX,W,H,q0,q1}); // a take's marks, when one is on show
  gpSheet(); // the notation and tab under it follow the same now line
}
// ---- notation and tab under the highway (Evan, 2026-12-14: in place of the neck, to see note lengths and the meter while playing)
// The bars around the now line, written out: a treble clef with the 8 under it (guitar sounds an octave below what is written),
// the key signature of the key at the top, the time signature, then staff and tab with the count under every note. Each bar gets the
// same width and every beat in it the same share, so 16ths and triplets sit where they fall in the count. Pitches are what the
// track's frets sound with its capo (the chord names above count the capo too); a track tuned evenly down is written as its
// shapes, as the chord names are (gpShapeTune), with how it really sounds over the clef. Drop and open tunings are written as
// they sound, their strings named beside the tab. The model (gpSheetModel) is worked out once a page; gpSheet draws it each frame.
const GP_VALS=[1,2,4,8,16,32,64], GP_TUPT={3:2,5:4,6:4,7:4,9:8,10:8,11:8,12:8,13:8};
function gpVal(d){ // a length in ticks as one written value {v, dot, tup}, or null
  for(const v of GP_VALS){const b=GP_TPQ*4/v; if(Math.abs(d-b)<2) return {v}; if(Math.abs(d-b*1.5)<2) return {v,dot:true}; if(Math.abs(d-b*2/3)<2) return {v,tup:3};}
  return null;
}
function gpPieces(d){ // a length no single value writes (a made-up accompaniment's), as tied pieces, longest first
  const out=[]; let r=d;
  while(r>2&&out.length<8){ let w=null;
    for(const v of GP_VALS){const b=GP_TPQ*4/v; if(b*1.5<=r+2){w={v,dot:true,d:b*1.5}; break;} if(b<=r+2){w={v,d:b}; break;}}
    if(!w) break; out.push(w); r-=w.d; }
  return out;
}
const gpBeams=v=>v>=8?Math.round(Math.log2(v/4)):0; // 8th 1, 16th 2, 32nd 3, 64th 4
function gpSig(){ // the key signature of the key at the top: accidentals per letter (C=0 … B=6), the speller, and the count (sharps +)
  const A=F.fam==='major'?cur.A7:cur.A7.includes(3)?steps7('major',5):MAJ, tl=tonicLetter(cur.key,A), sp=speller(cur.key,A,tl), acc=[0,0,0,0,0,0,0];
  A.forEach((x,i)=>{acc[(tl+i)%7]=accOf(tl+i,(cur.key+x)%12);});
  const ok=acc.every(a=>Math.abs(a)<=1)&&!(acc.some(a=>a>0)&&acc.some(a=>a<0)), n=ok?acc.reduce((a,b)=>a+b,0):0;
  return {acc:ok?acc:[0,0,0,0,0,0,0],n,sp,name:`${sp(cur.key)} ${modeName()}`};
}
function gpWritten(m,sp){ // a written MIDI pitch as {pos (staff steps, E4 = 0, the bottom line), L (letter), acc, name}
  const name=sp(((m%12)+12)%12), L=LET.indexOf(name[0]), acc=(name.match(/♯/g)||[]).length-(name.match(/♭/g)||[]).length, oct=Math.floor((m-acc)/12)-1;
  return {pos:oct*7+L-30,L,acc,name:name+oct};
}
function gpSheetItems(B,h,beats,voice){ // one voice of a bar: what is written, in order; a length no value writes becomes tied pieces
  const out=[];
  for(const b of beats.filter(b=>(b.voice||0)===voice).sort((a,c)=>a.t-c.t)){
    const rest=!!b.rest||!b.notes.length; if(voice&&!b.rest&&!b.notes.length) continue; // an empty beat of the second voice: nothing is written there
    const one=b.v?{v:b.v,dot:+b.dot||0,tup:b.tup||0,d:b.d}:(x=>x&&{...x,d:b.d})(gpVal(b.d)), ws=one?[one]:gpPieces(b.d);
    let t=b.t-h.start;
    ws.forEach((w,k)=>{ out.push({t,d:w.d,v:w.v,dot:+w.dot||0,tup:w.tup||0,rest,voice,b,first:k===0,
      notes:rest?[]:b.notes.map(n=>({n,tie:k>0||!!n.tie}))}); t+=w.d; });
  }
  return out;
}
function gpSheetModel(u0,N,S0){ // S0: a key signature and speller in place of the page's (the tutor's staff)
  const g=st.gp, tr=gpTr(), S=S0||gpSig(), out={u0,bars:[],sig:S.n,sigAcc:S.acc,keyName:S.name,shift:tr.shift||0,capo:tr.capo||0,strings:tr.tuning.length,
    tuning:tr.tuning.join()===GP_STD.join()?null:tr.tuning.map(m=>noteName(m%12))};
  if(!g.shBy||g.shBy.tr!==tr){const by={}; for(const b of tr.beats) (by[b.bar]=by[b.bar]||[]).push(b); g.shBy={tr,by};}
  for(let u=u0;u<Math.min(g.bars.length,u0+N);u++){
    const B=g.bars[u], h=g.song.bars[B.bi], beats=g.shBy.by[B.bi]||[], P=g.bars[u-1], len=h.len;
    const two=beats.some(b=>b.voice&&b.notes.length&&!b.rest), unit=Math.round(gpBeatQ(B)*GP_TPQ);
    const bar={u,bi:B.bi,q0:B.q0,len,num:h.num,den:h.den,time:u===u0||!P||P.num!==h.num||P.den!==h.den,two,voices:[],last:u===g.bars.length-1};
    const state={}; // the accidental each staff place has so far in this bar
    for(const voice of two?[0,1]:[0]){
      const items=gpSheetItems(B,h,beats,voice);
      for(const it of items){ // pitches, spelled in the key; accidentals where the bar so far (or the key signature) says otherwise
        it.heads=it.notes.map(x=>{const n=x.n, m=tr.tuning[n.s-1]+tr.capo+n.f+12, w=gpWritten(m,S.sp); return {...w,m,s:n.s,f:n.f,n,tie:x.tie,dead:!!n.dead};}).sort((a,b)=>a.pos-b.pos);
        for(const hd of it.heads){ const was=state[hd.pos]??S.acc[(hd.L%7+7)%7];
          if(hd.acc!==was&&!hd.tie) hd.show=hd.acc; state[hd.pos]=hd.acc; }
        it.va=it.heads.some(hd=>hd.pos>17); // very high notes: written an octave down under an 8va line
        it.y=it.heads.map(hd=>hd.pos-(it.va?7:0));
        it.full=it.rest&&items.length===1&&Math.abs(it.d-len)<3; // a whole bar's rest
        it.count=tuCount(it.t,GP_TPQ*4/h.den);
      }
      // tuplets: a run of tuplet beats, closed when its notes fill the time of the plain notes they stand for
      let tg=null, nt=0;
      items.forEach((it,i)=>{ if(!it.tup){tg=null; return;}
        if(!tg||tg.tup!==it.tup){tg={id:nt++,tup:it.tup,sum:0,vmax:0,a:i,b:i};}
        tg.sum+=it.d; tg.vmax=Math.max(tg.vmax,it.v); tg.b=i; it.tg=tg;
        if(tg.sum>=(GP_TUPT[tg.tup]||2)*GP_TPQ*4/tg.vmax-3) tg=null; });
      // beams: 8ths and shorter within one beat (a dotted quarter in 6/8 and 12/8), or within one tuplet; rests break them
      const groups=[]; let G=null;
      items.forEach((it,i)=>{ const can=!it.rest&&it.v>=8, key=it.tg?'T'+it.tg.id:'B'+Math.floor((it.t+3)/unit);
        if(can&&G&&G.key===key&&G.b===i-1){G.b=i;} else {G=can?{key,a:i,b:i}:null; if(G) groups.push(G);} });
      const beamed=groups.filter(gr=>gr.b>gr.a); // a lone 8th keeps its flag
      for(const gr of beamed){ const its=items.slice(gr.a,gr.b+1), va=its.some(it=>it.va); // an 8va covers the whole beamed group
        for(const it of its){ it.gr=gr; if(va&&!it.va){it.va=true; it.y=it.heads.map(hd=>hd.pos-7);} it.vaFirst=va&&it===its[0]; } }
      // stems: the second voice down, the first up; alone, away from the note furthest from the middle line
      const dirOf=its=>{const ys=its.flatMap(it=>it.y); return ys.length?(Math.max(...ys)+Math.min(...ys))/2<4:true;};
      for(const it of items) if(!it.rest) it.up=two?voice===0:it.gr?dirOf(items.slice(it.gr.a,it.gr.b+1)):dirOf([it]);
      const tups=[...new Set(items.filter(it=>it.tg).map(it=>it.tg))];
      bar.voices.push({voice,items,groups:beamed,tups});
    }
    out.bars.push(bar);
  }
  return out;
}
const gpSheetN=W=>Math.max(1,Math.min(4,Math.floor(W/480)));
function gpSheetU0(u,N){ // pages of N bars, counted from the loop's first bar when looping
  const g=st.gp, a=g.loop?g.loop[0]:0; if(u<a) return Math.floor(u/N)*N;
  return a+Math.floor((u-a)/N)*N;
}
// the glyphs, drawn in staff spaces of 10 units (y down; a clef's 0 is the top line)
const GP_GL={
  clef:'M14 33 C9 33 8 26 13 25 C20 24 22 33 16 37 C10 41 2 37 3 29 C4 21 15 16 18 8 C20 2 18 -8 15 -8 C11 -8 10 0 12 10 L16 47 C17 53 10 55 9 50',
  qrest:'M-2 -12 L3 -6.5 L-1.5 -1 L3 4.5 C-1 2.5 -4 5.5 0.5 11',
  flatB:'M-3 4 C2 1 6 -3 3 -5 C1 -6 -2 -4 -3 -2'};
let gpGlP=null;
function gpGlyph(x,k,X,Y,L,w,fill){ // stroke (or fill) a glyph path at X, Y, scaled to a staff space of L px
  if(!window.Path2D) return; gpGlP=gpGlP||{}; const p=gpGlP[k]||(gpGlP[k]=new Path2D(GP_GL[k]));
  x.save(); x.translate(X,Y); x.scale(L/10,L/10); x.lineWidth=w; x.lineCap='round'; x.lineJoin='round'; if(fill) x.fill(p); else x.stroke(p); x.restore();
}
function gpAcc(x,a,X,Y,L){ // a sharp, flat or natural centred on Y
  const s=L/10, ln=(x0,y0,x1,y1,w)=>{x.lineWidth=w*s; x.beginPath(); x.moveTo(X+x0*s,Y+y0*s); x.lineTo(X+x1*s,Y+y1*s); x.stroke();};
  x.lineCap='butt';
  if(a>0){ for(let k=0;k<a;k++){const o=k*7; ln(-2.2+o,-10,-2.2+o,8.5,1.1); ln(2.2+o,-8.5,2.2+o,10,1.1); ln(-4.5+o,-2.5,4.5+o,-5.5,2.6); ln(-4.5+o,5.5,4.5+o,2.5,2.6);} }
  else if(a<0){ for(let k=0;k<-a;k++){const o=k*6; ln(-3+o,-13,-3+o,4,1.2); x.save(); x.translate(o*s,0); gpGlyph(x,'flatB',X,Y,L,1.8); x.restore();} }
  else { ln(-2.6,-10,-2.6,5.5,1.1); ln(2.6,-5.5,2.6,10,1.1); ln(-2.6,-1.5,2.6,-3.5,2.4); ln(-2.6,4,2.6,2,2.4); }
}
function gpRest(x,v,X,Y,L){ // a rest of value v centred on the middle of where it sits (Y)
  const s=L/10;
  if(v<=1){x.fillRect(X-.6*L,Y-L,1.2*L,.5*L); return;} // whole: hangs from the line above
  if(v===2){x.fillRect(X-.6*L,Y-.5*L,1.2*L,.5*L); return;} // half: sits on the line
  if(v===4){gpGlyph(x,'qrest',X,Y,L,2.4); return;}
  const n=gpBeams(v); x.lineWidth=1.6*s; x.lineCap='round';
  const top=Y-.5*L-(n-1)*.4*L;
  for(let k=0;k<n;k++){ const sy=top+k*.8*L, sx=X+.4*L-k*.16*L; x.beginPath(); x.arc(sx-.65*L,sy+.1*L,.24*L,0,7); x.fill();
    x.beginPath(); x.moveTo(sx-.75*L,sy+.25*L); x.quadraticCurveTo(sx-.2*L,sy+.45*L,sx,sy); x.stroke(); }
  x.beginPath(); x.moveTo(X+.4*L,top); x.lineTo(X+.4*L-(n*.16+.35)*L,top+(n*.8+.9)*L); x.stroke();
}
function gpSheetLay(M,W,L){ // where everything goes on a page W px wide
  const TL=1.5*L, yS=26+5.5*L, y=p=>yS+(8-p)*L/2, tabTop=yS+4*L+5.5*L, tabY=s=>tabTop+(s-1)*TL, tabBot=tabY(M.strings), cy=tabBot+2*L;
  const hx=.8*L+3.2*L+Math.abs(M.sig)*1.05*L+.6*L+2.4*L, bw=(W-hx-.8*L)/Math.max(1,M.bars.length);
  const bars=M.bars.map((b,k)=>{const x0=hx+k*bw, pad=1.8*L+(b.time&&k>0?3.4*L:0); return {...b,x0,x1:x0+bw,pad,iw:bw-pad-1.1*L};});
  const xt=(b,t)=>b.x0+b.pad+t/b.len*b.iw;
  const xq=q=>{const b=bars.find(b=>q<b.q0+b.len/GP_TPQ-1e-9)||bars[bars.length-1]; return b?xt(b,Math.max(0,Math.min(b.len,(q-b.q0)*GP_TPQ))):0;};
  return {L,TL,yS,y,tabTop,tabY,tabBot,cy,H:cy+1.2*L,hx,bars,xt,xq,q0:bars.length?bars[0].q0:0,q1:bars.length?bars[bars.length-1].q0+bars[bars.length-1].len/GP_TPQ:0};
}
function gpSheetGet(W,u,slot){ // a page of the notation (the one around the now line unless u is given), worked out again only when it changes
  const g=st.gp, N=gpSheetN(W), u0=u??gpSheetU0(gpBarAt(Math.max(0,g.cur)),N), tr=gpTr(), k=slot||'sheet';
  const key=[u0,N,g.ti,g.acc||'',cur.key,F.fam,F.mode,tr.capo,tr.tuning.join(),tr.beats.length,g.loop?g.loop[0]:''].join('|');
  if(!g[k]||g[k].key!==key) g[k]={key,M:gpSheetModel(u0,N)};
  return g[k].M;
}
function gpSheetNext(u0,N){ // the incoming line under the one being played (Evan, 2026-12-14): the next bars; when looping, the loop's start
  // once the line being played reaches the loop's end; none past the song's end or when it would repeat the line above
  const g=st.gp; let u=u0+N;
  if(g.loop&&u0<=g.loop[1]&&u-1>=g.loop[1]) u=g.loop[0];
  return u>=g.bars.length||u===u0?null:u;
}
function gpSheet(){
  const c=document.getElementById('gpsheet'), c2=document.getElementById('gpsheet2'); if(!c||c.hidden||!gpOn()) return;
  const r=c.getBoundingClientRect(); if(!r.width) return;
  const g=st.gp, W=r.width, M=gpSheetGet(W), Y=gpSheetDraw(c,g,M,W,r.height); if(Y) g.sheet.Y=Y; c._Y=Y; c._arp=g.shArpHits; c._ch=g.shChHits;
  if(!c2) return;
  // a second line, the incoming bars, when the desktop layout has room for it under the first: the play bar sits at the foot of
  // the window, so the room is what's left between the notation and it (with the line already there counted back in)
  const pb=document.getElementById('pbar'), on=!c2.hidden, H=r.height+4, room=wide&&!land&&pb?pb.getBoundingClientRect().top-(on?c2.getBoundingClientRect().bottom:r.bottom)-16+(on?H:0):-1;
  const u2=room>=H?gpSheetNext(M.bars.length?M.bars[0].u:0,gpSheetN(W)):null;
  if(u2==null){ if(on) c2.hidden=true; return; }
  if(!on) c2.hidden=false;
  const M2=gpSheetGet(W,u2,'sheet2'), Y2=gpSheetDraw(c2,g,M2,W,c2.getBoundingClientRect().height||null); if(Y2) g.sheet2.Y=Y2; c2._Y=Y2; c2._arp=g.shArpHits; c2._ch=g.shChHits; g.shArpHits=c._arp; g.shChHits=c._ch;
}
function gpSheetDraw(c,g,M,W,h0){ // a page of notation and tab on canvas c, W px wide; its height follows. → the layout (null with no canvas)
  const L=W<640?7:9, Y=gpSheetLay(M,W,L), H=Math.ceil(Y.H);
  if(h0==null||Math.abs(h0-H)>1) c.style.height=H+'px';
  const dpr=window.devicePixelRatio||1;
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);}
  const x=c.getContext&&c.getContext('2d'); if(!x) return null; x.setTransform(dpr,0,0,dpr,0,0);
  const ink='#EFE7D6', dim='rgba(239,231,214,.55)', font=(w,px,it)=>`${it?'italic ':''}${w} ${px}px Sora,system-ui,sans-serif`, {y,yS,tabY,tabTop,tabBot,cy}=Y;
  const wood=x.createLinearGradient(0,0,0,H); wood.addColorStop(0,'#3A2116'); wood.addColorStop(.5,'#45291B'); wood.addColorStop(1,'#3A2116');
  x.fillStyle=wood; x.fillRect(0,0,W,H);
  const nowQ=g.cur, rx=.6*L, ry=.43*L, head=(X,Yh,open,dead,col)=>{ // a note head
    if(dead){x.strokeStyle=col; x.lineWidth=1.6; x.beginPath(); x.moveTo(X-rx*.8,Yh-ry); x.lineTo(X+rx*.8,Yh+ry); x.moveTo(X-rx*.8,Yh+ry); x.lineTo(X+rx*.8,Yh-ry); x.stroke(); return;}
    x.save(); x.translate(X,Yh); x.rotate(-.35); x.beginPath(); x.ellipse(0,0,rx,ry,0,0,7);
    if(open){x.strokeStyle=col; x.lineWidth=1.7; x.stroke();} else {x.fillStyle=col; x.fill();} x.restore(); };
  // the loop's bars: the rest of the page fades
  if(g.loop&&gpLoopBeats()){ const [qa,qb]=gpLQ(); x.fillStyle='rgba(0,0,0,.3)';
    if(qb<=Y.q0+1e-9||qa>=Y.q1-1e-9) x.fillRect(0,0,W,H);
    else{ if(qa>Y.q0+1e-9) x.fillRect(0,0,gpSheetEdge(Y,qa),H); if(qb<Y.q1-1e-9){const e=gpSheetEdge(Y,qb,true); x.fillRect(e,0,W-e,H);} } }
  else if(g.loop){ const A=Y.bars.find(B=>B.u===g.loop[0]), Z=Y.bars.find(B=>B.u===g.loop[1]); x.fillStyle='rgba(0,0,0,.3)';
    if(A&&A!==Y.bars[0]) x.fillRect(0,0,A.x0,H); if(Z) x.fillRect(Z.x1,0,W-Z.x1,H);
    if(!A&&!Z&&(Y.bars[0].u>g.loop[1]||Y.bars[Y.bars.length-1].u<g.loop[0])) x.fillRect(0,0,W,H); }
  // arpeggio bands, behind the notes, in their chord root's color
  g.shArpHits=[]; g.shChHits=[];
  for(const A of g.arps||[]){ if(A.b<Y.q0||A.a>=Y.q1) continue;
    const col=COL[((A.root-cur.key)%12+12)%12], a=Math.max(Y.hx,Y.xq(Math.max(A.a,Y.q0))-1.1*L), b=Math.min(W-2,Y.xq(Math.min(A.b,Y.q1-1e-6))+1.1*L), y0=yS-2.2*L, y1=tabBot+.8*L;
    x.fillStyle=col+'26'; x.strokeStyle=col+'99'; x.lineWidth=1.5; x.beginPath(); x.roundRect?x.roundRect(a,y0,b-a,y1-y0,10):x.rect(a,y0,b-a,y1-y0); x.fill(); x.stroke();
    x.font=font(700,11); x.textAlign='left'; x.textBaseline='alphabetic'; const t=`${A.name} arp.`, tw=x.measureText(t).width;
    if(b-a>tw+6){x.fillStyle='rgba(20,12,8,.75)'; x.fillRect(a+3,y0-7,tw+8,14); x.fillStyle=col; x.fillText(t,a+7,y0+4); g.shArpHits.push({x0:a,y0:y0-9,x1:a+tw+14,y1:y0+9,A});} }
  // staff and tab lines, the system's start, bar lines
  x.fillStyle='rgba(228,221,204,.8)';
  for(let p=0;p<=8;p+=2) x.fillRect(4,y(p)-.5,W-4-(.8*L),1);
  for(let s=1;s<=M.strings;s++) x.fillRect(4,tabY(s)-.5,W-4-(.8*L),1);
  x.fillRect(4,y(8),1.5,tabBot-y(8));
  for(const B of Y.bars){ for(const xb of [B.x1]){ x.fillRect(xb-.75,y(8),1.5,4*L); x.fillRect(xb-.75,tabTop,1.5,tabBot-tabTop); }
    if(B.last){x.fillRect(B.x1-4,y(8),3.5,4*L); x.fillRect(B.x1-4,tabTop,3.5,tabBot-tabTop); x.fillRect(B.x1-8,y(8),1.2,4*L); x.fillRect(B.x1-8,tabTop,1.2,tabBot-tabTop);} }
  // clef, key signature, time signature
  x.strokeStyle=ink; x.fillStyle=ink; gpGlyph(x,'clef',.9*L,y(8),L,2.3);
  x.beginPath(); x.arc(.9*L+1.05*L,y(8)+4.9*L,.26*L,0,7); x.fill();
  x.font=font(700,Math.round(L*1.05)); x.textAlign='center'; x.textBaseline='middle'; x.fillText('8',.9*L+1.45*L,y(8)+6.1*L);
  {const SH=[8,5,9,6,3,7,4], FL=[4,7,3,6,2,5,1]; for(let k=0;k<Math.abs(M.sig);k++) gpAcc(x,M.sig>0?1:-1,.8*L+3.4*L+k*1.05*L,y(M.sig>0?SH[k]:FL[k]),L);}
  const timeAt=(X,b)=>{x.fillStyle=ink; x.font=font(800,Math.round(L*2.25)); x.textAlign='center'; x.textBaseline='middle'; x.fillText(String(b.num),X,y(6)+1); x.fillText(String(b.den),X,y(2)+1);};
  if(Y.bars[0]&&!M.noTime0) timeAt(Y.hx-1.6*L,Y.bars[0]);
  Y.bars.forEach((B,k)=>{ if(k>0&&B.time) timeAt(B.x0+1.5*L,B); });
  x.font=font(700,Math.round(L*1.2)); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=ink;
  if(M.tuning) M.tuning.forEach((n,i)=>x.fillText(n,1.8*L,tabY(i+1)));
  else ['T','A','B'].forEach((t,i)=>x.fillText(t,1.8*L,(tabTop+tabBot)/2+(i-1)*1.35*L));
  {const t=[M.capo?`Capo ${M.capo}`:'',M.shift?`Sounds ${gpShiftWord(M.shift)}`:''].filter(Boolean).join(' · ');
    if(t){x.font=font(600,11); x.textAlign='left'; x.textBaseline='alphabetic'; x.fillStyle=dim; x.fillText(t,6,yS-3.9*L);} }
  // chord names where they change, the one still sounding at the page's start in brackets
  if(g.chords&&g.chords.some(c=>!c.none)){ x.textBaseline='alphabetic'; x.textAlign='left'; let right=-1e9;
    const pin=[...g.chords].reverse().find(c=>c.q<Y.q0-1e-9);
    const named=g.chords.filter(c=>c.q>=Y.q0-1e-9&&c.q<Y.q1-1e-9);
    if(pin&&!pin.none&&!(named[0]&&Math.abs(named[0].q-Y.q0)<1e-6)){x.font=font(700,13,true); x.fillStyle=dim; const t=`(${pin.name})`; x.fillText(t,Y.hx+2,16); right=Y.hx+2+x.measureText(t).width; g.shChHits.push({x0:Y.hx,y0:2,x1:right+4,y1:22,C:pin});}
    for(const ch of named){ if(ch.none) continue; const cx=Y.xq(ch.q)-.5*L; x.font=font(700,14,ch.src!=='file'); const t=ch.name+(ch.arp?' arp.':''), w=x.measureText(t).width;
      if(cx<right+8) continue; right=cx+w; x.fillStyle=ink; x.fillText(t,cx,16); g.shChHits.push({x0:cx-3,y0:2,x1:cx+w+4,y1:22,C:ch}); } }
  // the notes
  const ties=[]; let lastOn={}; // the last head on each string, voice by voice, for ties
  const FG=gpFingOn(), FGc=(n,u)=>{const f=gpFgOf(n,u); return f==null?ink:GP_FC[f];}; // finger colors: the tab's frets and the note now take their finger's color
  const isNow=(B,it)=>{const q=B.q0+it.t/GP_TPQ; return nowQ>=q-1e-9&&nowQ<q+it.d/GP_TPQ-1e-9;};
  for(const B of Y.bars){
    x.font=font(600,Math.round(L*1.05)); x.textAlign='left'; x.textBaseline='alphabetic'; x.fillStyle=dim; x.fillText(String(B.bi+1),B.x0+3,y(8)-.7*L);
    for(const V of B.voices){
      const its=V.items, rb=B.two?(V.voice?2:6):4, X=it=>Y.xt(B,it.t);
      // where each stem ends: beamed groups share a sloped line, every stem at least its length
      const minLen=it=>2.6*L+Math.max(0,gpBeams(it.v)-1)*.75*L, top=it=>y(Math.max(...it.y)), bot=it=>y(Math.min(...it.y)), sx=it=>X(it)+(it.up?1:-1)*rx*.93;
      const natEnd=it=>{let e=it.up?top(it)-3.5*L:bot(it)+3.5*L; if(it.up) e=Math.min(e,y(4)+.01); else e=Math.max(e,y(4)-.01); if(!it.gr&&gpBeams(it.v)>2) e+=(it.up?-1:1)*(gpBeams(it.v)-2)*.8*L; return e;};
      for(const gr of V.groups){ const a=its[gr.a], b=its[gr.b], up=a.up, xa=sx(a), xb=sx(b);
        let ya=natEnd(a), yb=natEnd(b); const span=Math.max(1,xb-xa), sl=Math.max(-L/span,Math.min(L/span,(yb-ya)/span));
        let d=0; for(let i=gr.a;i<=gr.b;i++){const it=its[i], yl=ya+sl*(sx(it)-xa); d=up?Math.max(d,yl-(top(it)-minLen(it))):Math.min(d,yl-(bot(it)+minLen(it)));}
        gr.ya=ya-d; gr.sl=sl; gr.xa=xa; }
      for(const it of its){
        const Xi=X(it), now=isNow(B,it);
        if(it.rest){ x.fillStyle=it.b.voice?dim:ink; x.strokeStyle=x.fillStyle;
          if(it.full){gpRest(x,1,(B.x0+B.pad+B.x0+B.pad+B.iw)/2,y(rb+2)+L,L); continue;}
          gpRest(x,it.v,Xi,y(rb),L); for(let k=0;k<it.dot;k++){x.beginPath(); x.arc(Xi+(1.2+.55*k)*L,y(rb+1),.2*L,0,7); x.fill();} continue; }
        const up=it.up, ys=it.y.map(y), sX=sx(it);
        // heads, with a 2nd apart put on the other side of the stem
        let prev=null; const shift=it.heads.map(()=>0), order=up?it.y.map((_,i)=>i):it.y.map((_,i)=>it.y.length-1-i);
        for(const i of order){ if(prev!=null&&Math.abs(it.y[i]-it.y[prev])===1&&!shift[prev]) shift[i]=up?2*rx*.93:-2*rx*.93; prev=i; }
        // ledger lines
        x.fillStyle=ink; const lo=Math.min(...it.y), hi=Math.max(...it.y), lx=Xi-1.6*rx+Math.min(0,...shift), lw=Xi+1.6*rx+Math.max(0,...shift)-lx;
        for(let p=-2;p>=lo;p-=2) x.fillRect(lx,y(p)-.6,lw,1.2); for(let p=10;p<=hi;p+=2) x.fillRect(lx,y(p)-.6,lw,1.2);
        // accidentals, in columns to the left
        const cols=[]; it.heads.map((hd,i)=>({hd,i})).filter(o=>o.hd.show!=null).sort((a,b)=>it.y[b.i]-it.y[a.i]).forEach(o=>{
          let k=0; while(cols[k]!=null&&Math.abs(cols[k]-it.y[o.i])<6) k++; cols[k]=it.y[o.i];
          x.strokeStyle=x.fillStyle=ink; gpAcc(x,o.hd.show,Xi-rx-.9*L-(shift.some(v=>v<0)?2*rx:0)-k*1.1*L,ys[o.i],L); });
        it.heads.forEach((hd,i)=>{ const col=now&&!hd.dead?(FG?FGc(hd.n,B.u):COL[gpIv(hd.n)]):it.b.voice?'#D9CDB6':ink, hx=Xi+shift[i];
          head(hx,ys[i],it.v<=2,hd.dead,col);
          for(let k=0;k<it.dot;k++){x.fillStyle=ink; x.beginPath(); x.arc(Xi+Math.max(0,...shift)+rx+(.6+.55*k)*L,y(it.y[i]%2===0?it.y[i]+(up||!B.two?1:-1):it.y[i]),.2*L,0,7); x.fill();}
          if(hd.tie){const p=lastOn[V.voice+':'+hd.s]; ties.push({x0:p!=null?p:Y.bars[0].x0+.4*L,x1:hx,y:ys[i],up});}
          lastOn[V.voice+':'+hd.s]=hx; });
        // the stem, its flags
        if(it.v>=2){ const end=it.gr?it.gr.ya+it.gr.sl*(sX-it.gr.xa):natEnd(it); x.fillStyle=ink;
          const from=up?Math.max(...ys):Math.min(...ys); x.fillRect(sX-.65,Math.min(from,end),1.3,Math.abs(end-from));
          if(!it.gr&&gpBeams(it.v)){ x.strokeStyle=ink; x.lineWidth=1.6; for(let k=0;k<gpBeams(it.v);k++){ const s=up?1:-1, y0=end+s*k*.8*L;
            x.beginPath(); x.moveTo(sX,y0); x.bezierCurveTo(sX+.1*L,y0+s*.9*L,sX+1.05*L,y0+s*1.1*L,sX+.8*L,y0+s*2.3*L); x.stroke(); } } }
        if(it.va&&it.first&&(!it.gr||it.vaFirst)){x.font=font(700,11,true); x.fillStyle=dim; x.textAlign='center'; x.textBaseline='alphabetic'; x.fillText('8va',Xi,yS-3*L);}
      }
      // beams
      for(const gr of V.groups){ if(gr.a===gr.b) continue; const up=its[gr.a].up, bt=.5*L, yAt=xx=>gr.ya+gr.sl*(xx-gr.xa);
        const bar_=(xa,xb,k)=>{const o=(up?1:-1)*k*.8*L, y0=yAt(xa)+o, y1=yAt(xb)+o; x.beginPath(); x.moveTo(xa-.65,y0-(up?0:bt)); x.lineTo(xb+.65,y1-(up?0:bt)); x.lineTo(xb+.65,y1+(up?bt:0)); x.lineTo(xa-.65,y0+(up?bt:0)); x.closePath(); x.fill();};
        x.fillStyle=ink; const nb=i=>gpBeams(its[i].v), mx=Math.max(...its.slice(gr.a,gr.b+1).map(it=>gpBeams(it.v)));
        bar_(sx(its[gr.a]),sx(its[gr.b]),0);
        for(let k=1;k<mx;k++){ let i=gr.a; while(i<=gr.b){ if(nb(i)<=k){i++; continue;} let j=i; while(j+1<=gr.b&&nb(j+1)>k) j++;
          if(j>i) bar_(sx(its[i]),sx(its[j]),k); else {const L2=.95*L, left=i===gr.b||(i>gr.a&&its[i-1].dot); bar_(left?sx(its[i])-L2:sx(its[i]),left?sx(its[i]):sx(its[i])+L2,k);} i=j+1; } } }
      // tuplet numbers: on the beam when one beam holds the tuplet, else over a bracket
      for(const T of V.tups){ const a=its[T.a], b=its[T.b]; if(!a||!b) continue; const one=a.gr&&a.gr===b.gr&&a.gr.a===T.a&&a.gr.b===T.b, xm=(X(a)+X(b))/2;
        x.font=font(700,Math.round(L*1.15),true); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=ink;
        if(one){const up=a.up, yb=a.gr.ya+a.gr.sl*(xm+(up?rx:-rx)-a.gr.xa); x.fillText(String(T.tup),xm+(up?rx:-rx),yb+(up?-1:1)*1.1*L+(up?0:.5*L));}
        else {const yy=Math.min(y(10),...its.slice(T.a,T.b+1).filter(i=>!i.rest).map(i=>y(Math.max(...i.y))-(i.up?4.2*L:1.4*L))); x.fillRect(X(a)-rx,yy,1,.6*L); x.fillRect(X(b)+rx,yy,1,.6*L); x.fillRect(X(a)-rx,yy,xm-X(a)+rx-.8*L,1); x.fillRect(xm+.8*L,yy,X(b)+rx-xm-.8*L,1); x.fillText(String(T.tup),xm,yy);} }
    }
  }
  // ties: opposite the stems
  x.strokeStyle=ink; x.lineWidth=1.4;
  for(const T of ties){ const s=T.up?1:-1, y0=T.y+s*.75*L; x.beginPath(); x.moveTo(T.x0+.6*L,y0); x.quadraticCurveTo((T.x0+T.x1)/2,y0+s*.9*L,T.x1-.6*L,y0); x.stroke(); }
  // the tab: frets where each note is played, with how it's played
  const prevTab={};
  for(const B of Y.bars) for(const V of B.voices) for(const it of V.items){ if(it.rest) continue; const Xi=Y.xt(B,it.t), now=isNow(B,it);
    for(const hd of it.heads){ const n=hd.n, ty=tabY(n.s); let t=hd.dead?'x':String(n.f);
      if(hd.tie) t=`(${t})`; else if(n.ghost) t=`(${t})`; else if(n.harm) t=`<${t}>`;
      if(!it.first&&hd.tie){prevTab[n.s]={x:Xi,n}; continue;} // a piece of a longer note: nothing new to fret
      x.font=font(700,Math.round(L*1.3)); x.textAlign='center'; x.textBaseline='middle'; const w=x.measureText(t).width+4;
      if(now&&!hd.dead&&!hd.tie){x.fillStyle=FG?FGc(n,B.u):COL[gpIv(n)]; x.beginPath(); x.roundRect?x.roundRect(Xi-w/2-1,ty-.75*L,w+2,1.5*L,.7*L):x.rect(Xi-w/2-1,ty-.75*L,w+2,1.5*L); x.fill(); x.fillStyle='#14110d';}
      else {x.fillStyle='#41261A'; x.fillRect(Xi-w/2,ty-.65*L,w,1.3*L); x.fillStyle=hd.tie?dim:FG&&!hd.dead&&gpFgOf(n,B.u)>0?FGc(n,B.u):ink;}
      x.fillText(t,Xi,ty+.5); if(LS.R) lsTabMark(x,B.q0+it.t/GP_TPQ,n,Xi,ty,L);
      const P=prevTab[n.s]; x.strokeStyle=ink; x.fillStyle=ink; x.lineWidth=1.3;
      if(P&&P.n.hammer&&!hd.tie&&Xi>P.x){x.beginPath(); x.moveTo(P.x+.3*L,ty-.9*L); x.quadraticCurveTo((P.x+Xi)/2,ty-2*L,Xi-.3*L,ty-.9*L); x.stroke(); x.font=font(700,10); x.textBaseline='alphabetic'; x.fillText(n.f>P.n.f?'h':'p',(P.x+Xi)/2,ty-1.75*L);}
      if(P&&(P.n.slide==='shift'||P.n.slide==='legato')&&!hd.tie&&Xi>P.x){const up=n.f>P.n.f; x.beginPath(); x.moveTo(P.x+.9*L,ty+(up?.4:-.4)*L); x.lineTo(Xi-.9*L,ty+(up?-.4:.4)*L); x.stroke();}
      if(n.bend&&!hd.tie){const B2=gpBendTo(n); x.beginPath(); x.moveTo(Xi+.7*L,ty); x.quadraticCurveTo(Xi+1.4*L,ty,Xi+1.4*L,ty-1.3*L); x.stroke(); x.font=font(700,10); x.textAlign='left'; x.textBaseline='alphabetic'; x.fillText(B2.word,Xi+1.6*L,ty-1.1*L);}
      if(n.vib&&!hd.tie){x.font=font(700,12); x.textAlign='left'; x.textBaseline='middle'; x.fillText('~',Xi+.8*L,ty-.9*L);}
      prevTab[n.s]={x:Xi,n}; }
    if(it.first&&it.heads.some(hd=>hd.n.pm)){x.font=font(700,10); x.textAlign='center'; x.textBaseline='alphabetic'; x.fillStyle=dim; x.fillText('P.M.',Xi,tabTop-.7*L);} }
  // the count under every note: the beat's number on it, then e & a or trip let
  for(const B of Y.bars){ const seen=new Set();
    for(const V of B.voices) for(const it of V.items){ if(seen.has(it.t)||(V.voice&&it.rest)) continue; seen.add(it.t);
      const c_=it.count, m=/^(\d+)(?: (e|&|a|trip|let))?$/.exec(c_), held=!it.rest&&it.heads.every(h=>h.tie);
      if(!m) continue; const on=!m[2], t=on?m[1]:m[2], Xi=Y.xt(B,it.t);
      x.font=font(on?800:600,Math.round(L*1.25)); x.textAlign='center'; x.textBaseline='alphabetic';
      x.fillStyle=isNow(B,it)?'#E9A93A':it.rest||held?'rgba(239,231,214,.4)':on?ink:'rgba(239,231,214,.75)';
      x.fillText(it.rest||held?`(${t})`:t,Xi,cy); } }
  // the loop's edges in gold, the now line in white
  if(g.loop&&gpLoopBeats()){ const [qa,qb]=gpLQ(); x.fillStyle='#E9A93A';
    if(qa>=Y.q0-1e-9&&qa<Y.q1-1e-9) x.fillRect(gpSheetEdge(Y,qa)-1.5,yS-2.6*L,3,cy-yS+2.8*L); if(qb>Y.q0+1e-9&&qb<=Y.q1+1e-9) x.fillRect(gpSheetEdge(Y,qb,true)-1.5,yS-2.6*L,3,cy-yS+2.8*L); }
  else if(g.loop){ x.fillStyle='#E9A93A'; for(const B of Y.bars){ if(B.u===g.loop[0]) x.fillRect(B.x0+.6*L-1.5,yS-2.6*L,3,cy-yS+2.8*L); if(B.u===g.loop[1]) x.fillRect(B.x1-1.5,yS-2.6*L,3,cy-yS+2.8*L);} }
  if(g.sel&&g.sel.b>Y.q0+1e-9&&g.sel.a<Y.q1-1e-9&&Y.bars.length){ // Select's beats
    const a=g.sel.a>Y.q0+1e-9?gpSheetEdge(Y,g.sel.a):Y.bars[0].x0, b=g.sel.b<Y.q1-1e-9?gpSheetEdge(Y,g.sel.b,true):Y.bars[Y.bars.length-1].x1;
    x.fillStyle='rgba(127,184,255,.16)'; x.fillRect(a,yS-2.6*L,b-a,cy-yS+3.2*L); x.strokeStyle='#7FB8FF'; x.lineWidth=2; x.strokeRect(a,yS-2.6*L,b-a,cy-yS+3.2*L); }
  if(nowQ>=Y.q0-1e-9&&nowQ<Y.q1){ const nx=Y.xq(nowQ); x.fillStyle='rgba(255,255,255,.85)'; x.fillRect(nx-1,yS-2.6*L,2,cy-yS+3*L);
    x.beginPath(); x.moveTo(nx-5,yS-3.3*L); x.lineTo(nx+5,yS-3.3*L); x.lineTo(nx,yS-2.6*L); x.closePath(); x.fill(); }
  return Y;
}
function gpSheetEdge(Y,q,end){ // x of a place on a line of the notation: its bar line at a bar's edge, else just before that beat's notes
  const e=1e-6;
  for(const B of Y.bars){ const b1=B.q0+B.len/GP_TPQ;
    if(!end&&Math.abs(q-B.q0)<e) return B.x0+.6*Y.L; if(end&&Math.abs(q-b1)<e) return B.x1;
    if(q>B.q0+e&&q<b1-e) return Y.xt(B,(q-B.q0)*GP_TPQ)-.9*Y.L; }
  return q<=Y.q0?Y.hx:Y.bars.length?Y.bars[Y.bars.length-1].x1:0;
}
function gpSheetQx(clientX,c){ // the place in the song under x on a line of the notation (not snapped to a note)
  const g=st.gp, Y=c&&(c._Y||c.id==='gpsheet'&&g&&g.sheet&&g.sheet.Y); if(!Y||!Y.bars.length) return null;
  const X=clientX-c.getBoundingClientRect().left, B=Y.bars.find(b=>X<b.x1)||Y.bars[Y.bars.length-1];
  return B.q0+Math.max(0,Math.min(B.len-1,(X-B.x0-B.pad)/B.iw*B.len))/GP_TPQ;
}
function gpSheetQAt(clientX,c){ // the beat nearest a click on a line of the notation, as a place in the song
  c=c||document.getElementById('gpsheet'); const g=st.gp, Y=c&&(c._Y||c.id==='gpsheet'&&g&&g.sheet&&g.sheet.Y); if(!c||!Y) return null;
  const X=clientX-c.getBoundingClientRect().left, B=Y.bars.find(b=>X<b.x1)||Y.bars[Y.bars.length-1]; if(!B) return null;
  let best=B.q0, bd=1e9; for(const V of B.voices) for(const it of V.items){const d=Math.abs(Y.xt(B,it.t)-X); if(d<bd){bd=d; best=B.q0+it.t/GP_TPQ;}}
  return best;
}
// ---- an arpeggio band's shape (Evan, 2026-12-14: click a band to get a chord diagram for the arpeggio). The band's own notes,
// frets as played on the open track (counted from its capo; a tuned-down track's shapes, as everywhere), in the upright chord
// diagram: fingers on the dots, each note's degree in the band's chord under its string, the fret number when off the nut.
// A second note on one string is a dot of its own.
function gpArpShape(A){
  const tr=gpTr(), P=parseChord(A.name), fr=[null,null,null,null,null,null], more=[];
  for(const n of A.notes||[]){ const i=6-n.s; if(i<0||i>5) continue; if(fr[i]==null) fr[i]=n.f; else if(fr[i]!==n.f&&!more.some(m=>m.i===i&&m.f===n.f)) more.push({i,f:n.f}); }
  const deg=(s,f)=>{const iv=((tr.tuning[s-1]+tr.capo+f-P.root)%12+12)%12; return chordIv(P,iv)[0];};
  const degs=fr.map((f,i)=>f==null?'×':[f,...more.filter(m=>m.i===i).map(m=>m.f)].map(x=>deg(6-i,x)).join('/'));
  return {fr,more,degs,tr};
}
// ---- a chord name's shape (Evan, 2026-12-14: hover a chord name to see its chord diagram). The chord as it's played at that spot
// in the file: the frets of the beat the name was read from, on the track it came from (the chord guitar, or the highway's
// track where that is silent; a tab's names use the tab's notes there). Degrees under the strings, in the named chord.
function gpChordShape(C){
  const g=st.gp, tr=C.tri!=null&&!g.tab?g.song.tracks[C.tri]:gpTr(), P=parseChord(C.name); let fr=C.fr&&C.fr.slice();
  if(!fr||fr.every(f=>f==null)){ fr=[null,null,null,null,null,null]; const i=g.chords.indexOf(C), q1=i>=0&&i+1<g.chords.length?g.chords[i+1].q:g.total; // no beat of its own: the notes under the name
    for(const e of g.ev||[]){ if(e.q0<C.q-1e-6) continue; if(e.q0>=q1-1e-6) break; for(const n of e.notes) if(!n.dead&&n.s>=1&&n.s<=6&&fr[6-n.s]==null) fr[6-n.s]=n.f; } }
  const pc=(i,f)=>(tr.tuning[5-i]+tr.capo+f)%12;
  const degs=fr.map((f,i)=>f==null?'×':P?chordIv(P,((pc(i,f)-P.root)%12+12)%12)[0]:noteName(pc(i,f)));
  return {fr,degs,tr,n:fr.filter(f=>f!=null).length};
}
const gpArpHit=(H,x,y)=>(H||[]).find(h=>x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1)||null;
function gpArpOpen(A,el,h,hover){ const nb=el.closest('.neck-box'), R=nb.getBoundingClientRect(), r=el.getBoundingClientRect();
  st.gp.arpPop={A:h.C?null:A,C:h.C||null,hover:!!hover,x:r.left-R.left+(h.x0+h.x1)/2,y:r.top-R.top+h.y1+6}; gpArpShow(); }
function gpChordHover(el,H,e){ // over a chord name: its diagram; off it, a diagram the hover opened closes
  const g=st.gp, r=el.getBoundingClientRect(), h=gpArpHit(H,e.clientX-r.left,e.clientY-r.top), o=g.arpPop;
  if(h){ if(!o||o.C!==h.C) gpArpOpen(null,el,h,true); return true; }
  if(o&&o.hover) gpArpClose(); return false;
}
function gpArpClose(){ if(st.gp) st.gp.arpPop=null; gpArpShow(); }
function gpArpShow(){
  const el=document.getElementById('gparp'), g=st.gp, o=g&&g.arpPop; if(!el) return;
  if(!o||st.mode!=='drill'||!gpView()){el.hidden=true; el.innerHTML=''; return;}
  if(o.C){ const C=o.C, k=gpChordShape(C), tn=gpTuneName(k.tr), bar=g.bars[gpBarAt(C.q)].bi+1, nm=C.name+(C.arp?' (arpeggiated)':''),
      from=C.tri!=null&&!g.tab&&C.tri!==g.ti?` on ${esc(k.tr.name||'the chord guitar')}`:'';
    el.innerHTML=`<div class="gparph"><b>${esc(nm)}</b><span class="hint">bar ${bar}</span><button class="iconbtn" data-act="gparpx" aria-label="Close" data-tip="Close the diagram (Esc)">✕</button></div>${k.n?uprightSVG(k.fr,k.degs):''}<p class="hint">${k.n?`As it’s played here${from}${tn!=='standard'?` (${esc(tn)})`:''}${k.tr.capo?`, counted from the capo at fret ${k.tr.capo}`:''}${k.n<3?`: only ${k.n} note${k.n===1?'':'s'}`:''}. Dots: fingers · under each string: its note’s degree in ${esc(C.name)}.`:'No notes are played under this name to draw.'}</p>`;
    el.hidden=false; const W=el.parentElement.getBoundingClientRect().width, w=el.offsetWidth||236;
    el.style.left=Math.max(4,Math.min(W-w-4,o.x-w/2))+'px'; el.style.top=Math.max(4,o.y)+'px'; return; }
  const A=o.A, k=gpArpShape(A), b1=g.bars[gpBarAt(A.a)].bi+1, b2=g.bars[gpBarAt(A.b)].bi+1, tn=gpTuneName(k.tr);
  el.innerHTML=`<div class="gparph"><b>${esc(A.name)} arpeggio</b><span class="hint">bar ${b1}${b2!==b1?`–${b2}`:''}</span><button class="iconbtn" data-act="gparpx" aria-label="Close" data-tip="Close the diagram (Esc)">✕</button></div>${uprightSVG(k.fr,k.degs,{more:k.more})}<p class="hint">The band’s ${A.n} notes as you fret them${tn!=='standard'?` (${esc(tn)})`:''}${k.tr.capo?`, counted from the capo at fret ${k.tr.capo}`:''}. Dots: fingers · under each string: its note’s degree in ${esc(A.name)}${k.more.length?' · a dot with no number is a second note on that string':''}.</p>`;
  el.hidden=false; const W=el.parentElement.getBoundingClientRect().width, w=el.offsetWidth||236;
  el.style.left=Math.max(4,Math.min(W-w-4,o.x-w/2))+'px'; el.style.top=Math.max(4,o.y)+'px';
}
const gpShiftWord=k=>`${k===-1||k===1?'a half step':k===-2||k===2?'a whole step':Math.abs(k)+' half steps'} ${k<0?'lower':'higher'}`;
function gpSheetText(){ // what the notation shows, for the tutor
  const g=st.gp, c=document.getElementById('gpsheet'), M=gpSheetGet(c&&c.getBoundingClientRect().width||gpHwW()); if(!M||!M.bars.length) return null;
  const a=M.bars[0], b=M.bars[M.bars.length-1], sg=M.sig?`${Math.abs(M.sig)} ${M.sig>0?'sharp':'flat'}${Math.abs(M.sig)>1?'s':''}`:'no sharps or flats';
  const meters=[...new Set(M.bars.map(B=>`${B.num}/${B.den}`))].join(', ');
  const c2=document.getElementById('gpsheet2'), M2=c2&&!c2.hidden&&g.sheet2&&g.sheet2.M, n2=M2&&M2.bars.length?` (and under it the incoming line, bars ${M2.bars[0].bi+1}${M2.bars.length>1?'–'+(M2.bars[M2.bars.length-1].bi+1):''})`:'';
  return `bars ${a.bi+1}${b!==a?'–'+(b.bi+1):''}${n2} written out under the highway as standard notation (treble clef, an octave above how it sounds) with tab below and the count under each note; key signature ${sg} (${M.keyName}), time ${meters}${M.shift?`; written as the shapes, which sound ${gpShiftWord(M.shift)}`:''}${M.capo?`; capo ${M.capo}, written as it sounds`:''}`;
}
const gpPartAt=u=>st.gp.parts.find(p=>u>=p.a&&u<=p.b)||null;
const gpBeatOf=b=>Math.min(Math.round((b.q1-b.q0)/gpBeatQ(b)),Math.floor((Math.max(0,st.gp.cur)-b.q0)/gpBeatQ(b)+1e-6)+1);
function gpMarkBars(){
  const g=st.gp; if(!g||dhOn()) return; const u=gpBarAt(Math.max(0,g.cur)), b=g.bars[u];
  const wh=document.getElementById('gpWhere'); if(wh){const P=gpPartAt(u);
    wh.innerHTML=`Bar <b>${b.bi+1}</b>${b.pass>1?' again':''} of ${g.song.bars.length} · beat <b>${gpBeatOf(b)}</b>${P?`<span class="sec">${esc(P.name)}</span>`:''}${(x=>x?`<span class="sec kc">Key change: ${keyText(x.key,x.minor)}</span>`:'')(!g.tab&&gpSecKey(g.guess,b.bi))}`;}
  const pc=document.getElementById('pcount');
  if(pc){ const C=g.playing&&g.count&&ac&&ac.currentTime<g.count.t0?g.count:null;
    if(C){const k=Math.min(C.n,Math.max(1,C.n-Math.ceil((C.t0-ac.currentTime)/C.spb)+1)); pc.innerHTML=`Count-in <b class="on">${k}</b>`;} else if(pc.textContent) pc.innerHTML=''; }
  const bv=document.getElementById('bpmVal'); if(bv) bv.textContent=Math.round(gpBpm(Math.max(0,g.cur))*(gpSyncOn()?1:saved.gpSpeed));
  const tm=document.querySelector('#gppass .rtime'); if(tm&&g.lg){const x=minSec((gpRunNow()||{secs:0}).secs); if(tm.textContent!==x) tm.textContent=x;}
  gpOv();
}
// the whole song in one strip: sections from the file's markers, how many notes each bar has, the loop in gold,
// a white frame around what the highway shows, and the gold now line
const GP_SC=['#5B8FD0','#E0677A','#8CC56F','#B07CC6','#F08F5E','#3FA7B8','#E9A93A','#98BDF2'];
let gpOvHits=[];
function gpOv(){
  const c=document.getElementById('ov'); if(!c||!gpOn()||c.closest('[hidden]')) return;
  const r=c.getBoundingClientRect(); if(!r.width) return;
  const dpr=window.devicePixelRatio||1, W=r.width, H=r.height;
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);}
  const x=c.getContext('2d'); if(!x) return; x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H);
  const g=st.gp, T=g.total||1, X=q=>q/T*W, sh=20, gy=26, gh=H-gy-4, ink=getComputedStyle(c).color, names=[...new Set(g.parts.map(p=>p.name))], col=n=>GP_SC[names.indexOf(n)%GP_SC.length];
  gpOvHits=[];
  g.parts.forEach((p,i)=>{const x0=X(g.bars[p.a].q0), x1=X(g.bars[p.b].q1), C=col(p.name);
    x.fillStyle=C+'33'; x.fillRect(x0+1,0,Math.max(1,x1-x0-2),sh); x.fillStyle=C; x.fillRect(x0+1,sh-3,Math.max(1,x1-x0-2),3);
    x.fillStyle=ink; x.font='600 12px Sora,system-ui,sans-serif'; x.textAlign='left'; x.textBaseline='alphabetic';
    if(x1-x0>40){x.save(); x.beginPath(); x.rect(x0,0,x1-x0-4,sh); x.clip(); x.fillText(p.name,x0+6,14); x.restore();}
    gpOvHits.push({x0,x1,i});});
  const dmax=Math.max(1,...g.dens);
  g.bars.forEach((b,i)=>{const h=gh*g.dens[i]/dmax, P=gpPartAt(i), x0=X(b.q0), x1=X(b.q1); x.fillStyle=(P?col(P.name):'#8d877a')+'aa'; x.fillRect(x0+.5,gy+gh-h,Math.max(1,x1-x0-1),h);});
  if(g.loop){const [a,b]=gpLQ().map(X); x.fillStyle='rgba(233,169,58,.22)'; x.fillRect(a,0,b-a,H); x.fillStyle='#E9A93A'; x.fillRect(a-1.5,0,3,H); x.fillRect(b-1.5,0,3,H);
    [a,b].forEach(q=>{x.beginPath(); x.moveTo(q-6,H); x.lineTo(q+6,H); x.lineTo(q,H-9); x.fill();});}
  if(g.sel){const a=X(g.sel.a); x.fillStyle='rgba(127,184,255,.45)'; x.fillRect(a,0,Math.max(3,X(g.sel.b)-a),H);}
  const v=gpGeom(gpHwW()), v0=X(Math.max(0,v.q0)), v1=X(Math.min(T,v.q1));
  x.lineWidth=2.5; x.strokeStyle=ink; x.strokeRect(v0,gy-3,Math.max(4,v1-v0),gh+6); x.lineWidth=1.5; x.strokeStyle='#fff'; x.strokeRect(v0+1.5,gy-1.5,Math.max(1,v1-v0-3),gh+3);
  x.fillStyle='#E9A93A'; x.fillRect(X(Math.max(0,g.cur))-1.5,0,3,H);
}
function gpLoopPart(i){const P=st.gp.parts[i]; if(!P) return; st.gp.loop=[P.a,P.b]; gpSeek(gpStart()); render();}
function gpHeadHTML(){ // the top bar while the highway shows: the song, the key that colors it, and what the dots say
  const g=st.gp, s=g.song, K=g.guess, KD=K.det||K, MAJ_N=KEY_MAJ_N, MIN_N=KEY_MIN_N;
  const plain=F.fam==='major'&&(F.mode===0||F.mode===5), here=plain?`${F.key}:${F.mode===5?1:0}`:'cur', detV=`${KD.key}:${KD.minor?1:0}`, sel=plain&&K.by!=='you'&&here===detV?'det':here;
  const opt=(k,m)=>{const v=`${k}:${m}`, nm=v===here?`${keyName()} ${m?'minor':'major'}`:keyText(k,m); return `<option value="${v}"${v===sel?' selected':''}>${nm}</option>`;};
  const alts=(KD.alts||[]).map(a=>[a.key,a.minor?1:0]), first=[[KD.key,KD.minor?1:0],...alts];
  const opts=(plain?'':`<option value="cur" selected>${esc(keyName()+' '+modeName())}</option>`)+`<option value="det"${sel==='det'?' selected':''}>${keyText(KD.key,KD.minor)} (detected)</option>`
    +first.map(([k,m])=>opt(k,m)).join('')+[0,1].flatMap(m=>[...Array(12).keys()].filter(k=>!first.some(x=>x[0]===k&&x[1]===m)).map(k=>opt(k,m))).join('');
  const kh=K.by==='you'?`Your choice · detected ${keyText(KD.key,KD.minor)}`:`${KD.conf[0].toUpperCase()+KD.conf.slice(1)}${KD.conf!=='sure'&&alts.length?` · ${keyText(...alts[0])} also possible`:''}`;
  const kc=(KD.secs||[]).filter(x=>x.key!==K.key||x.minor!==K.minor).map(x=>`${x.name}: ${keyText(x.key,x.minor)}`);
  const ktip=`The key the colors are degrees in. Fretmap works it out from the notes and chords (${esc(keySay(KD))})${KD.ks?'':', since the file has no key signature'}; pick another if that’s wrong, and the song keeps your choice. The one marked (detected) puts back fretmap’s.${kc.length?` Key changes: ${esc(kc.join('; '))}.`:''}`;
  return `<span class="gpsong" title="${esc(s.title||g.name)}">${esc(s.title||g.name)}${s.artist?` <small>· ${esc(s.artist)}</small>`:''}</span><span class="sp"></span>
    <label class="gpk2"><span class="lab">Key </span><select class="bsel" id="gpKey" aria-label="Key" data-tip="${ktip}">${opts}</select></label>${kh||kc.length?`<span class="gpkd" id="gpKd" data-tip="${ktip}">${esc([kh,kc.length?`Key change${kc.length>1?'s':''}: ${kc.join('; ')}`:''].filter(Boolean).join(' · '))}</span>`:''}
    <label class="gpk2"><span class="lab">Tuning </span><select class="bsel" id="gpTune" aria-label="Tuning" data-tip="The tuning the neck is drawn in. Fretmap takes it from the file’s track; change it to your guitar’s if that’s different (the file’s frets stay as written).">${gpTuneOpts()}</select></label>
    ${gpTr().shift?`<span class="gpsound" data-tip="${esc(`The file is tuned ${tunLabel(gpTr().realTuning.slice().reverse())}. Fretmap names its chords, key and degrees by the shapes you fret, as a tab would; tune your guitar to match the recording.`)}">Tuned ${esc(tunLabel(gpTr().realTuning.slice().reverse()))} · sounds in ${esc(`${(F.mode===5?MIN_N:MAJ_N)[((F.key+gpTr().shift)%12+12)%12]} ${F.mode===5?'minor':'major'}`)}</span>`:''}
    ${seg('Dots show','gplab',[['key','Degrees'],['notes','Notes'],['fret','Frets']],gpLab())}
    ${seg('Finger colors','gpfing',[['0','Off'],['1','On']],gpFingOn()?'1':'0')}${gpFingOn()?gpFingLegend():''}`;
}
function gpHwhHTML(){
  const z=gpZoom(), i=GP_ZS.indexOf(z);
  return `<span class="gpwhere" id="gpWhere" aria-live="off"></span>${gvNeck()?'':gpSelHTML()}<span class="sp"></span>${seg('View','gpview',[['neck','Fretboard'],['hw','Highway']],gvNeck()?'neck':'hw')}
    <span class="gpzoom"><span class="lab">Show</span><button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.min(4,i+1)]}" aria-label="Show more bars" data-tip="Zoom out: more bars on the highway. Shortcut: −, or Ctrl and the wheel.">−</button>
    <div class="seg" role="group" aria-label="Bars shown">${GP_ZS.map(n=>`<button data-act="gpzoom" data-z="${n}" aria-pressed="${n===z}">${n} bar${n>1?'s':''}</button>`).join('')}</div>
    <button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.max(0,i-1)]}" aria-label="Show fewer bars" data-tip="Zoom in: fewer bars, more room for each note. Shortcut: +, or Ctrl and the wheel.">+</button></span>`;
}
function gpHead(){
  const on=st.mode==='drill'&&gpView(), el=document.getElementById('gphead'), goal=document.getElementById('goal'), hh=document.getElementById('hwh');
  goal.classList.toggle('gpg',on); el.hidden=!on;
  if(!on){if(el.innerHTML) el.innerHTML=''; if(hh&&dhOn()) hh.innerHTML=dhHwhHTML(); return;}
  el.innerHTML=gpHeadHTML(); if(hh) hh.innerHTML=gpHwhHTML();
  ['hw','gpsheet','gpsheet2'].forEach(id=>{const c=document.getElementById(id); if(c) c.classList.toggle('sel',!!st.gpSelOn);});
}

// ---------- the builder rows and the panel ----------
function gpTuneName(t){ // "standard", "drop D (D A D G B E)", "DADGAD (D A D G A D)", "custom (…)"
  if(t.shift&&t.realTuning) return `standard shapes, tuned ${tunLabel(t.realTuning.slice().reverse())}: it sounds ${gpShiftWords(t.shift)} than the shapes`;
  if(t.tuning.length!==6) return t.tuning.map(m=>NOTES[m%12]).reverse().join(' ');
  return tunLabel(t.tuning.slice().reverse());
}
function gpTuneOpts(){const fileT=gpSix(gpTr())?gpTr().tuning.slice().reverse():null, tf=tunFind(MIDI);
  return TUNINGS.map(t=>`<option value="${t[0]}"${tf===t?' selected':''}>${t[1]}${fileT&&tunSame(fileT,t[2])?' (from the file)':''}</option>`).join('')
    +(tf?'':`<option value="custom" selected>Custom: ${esc(tunNotes())}${fileT&&tunSame(fileT,MIDI)?' (from the file)':''}</option>`)
    +(fileT&&!tunFind(fileT)&&!tunSame(fileT,MIDI)?`<option value="file">Custom: ${esc(tunNotes(fileT))} (from the file)</option>`:'');}
function gpSetTune(){ // the neck takes the open track's tuning, as the key comes from the file; closing the file puts yours back
  const tr=gpTr(); if(!tr||!gpSix(tr)) return false;
  const m=tr.tuning.slice().reverse(); if(tunSame(m,MIDI)) return false;
  tuneTo(m); st.gp.tuned=tunLabel(); return true;
}
function gpBuilderHTML(){
  const g=st.gp, s=g.song, tr=gpTr(), K=g.guess, sig=K.ks===0?'no sharps or flats':`${Math.abs(K.ks)} ${K.ks>0?'sharp':'flat'}${Math.abs(K.ks)>1?'s':''}`;
  const tracks=s.tracks.map((t,i)=>`<option value="${i}"${i===g.ti?' selected':''}${gpSix(t)?'':' disabled'}>${esc(t.name||'Track '+(i+1))}${t.perc?' (drums, not shown)':gpSix(t)?'':` (${t.tuning.length} strings, not shown)`}</option>`).join('');
  const kn=`${keyName(cur.key)} ${F.mode===5&&F.fam==='major'?'minor':F.mode===0&&F.fam==='major'?'major':modeName()}`;
  const KD=K.det||K, kc=(KD.secs||[]).filter(x=>x.key!==K.key||x.minor!==K.minor), same=K.key===F.key&&F.fam==='major'&&F.mode===(K.minor?5:0);
  const keyNote=(same?(K.by==='you'?`Key: <b>${esc(kn)}</b>, the key you set for this song; fretmap worked out ${esc(keySay(KD))}. Pick the key marked (detected) at the top to go back to it.`
      :`Key: worked out from the notes and chords, ${esc(keySay(KD))}: the notes each count for how long they ring (more on the beat and in the bass), the chords for the bars they last, and the home note from the first bass note, the last chord, the chord held longest and the note most returned to. The file’s key signature has ${sig}${K.ks?', taken as a hint only':', which says nothing about the key'}. The colors are degrees in <b>${esc(kn)}</b>; change it at the top if that’s wrong.`)
    :`The colors are degrees in <b>${esc(kn)}</b>, the key at the top.`)
    +(kc.length?` Key change${kc.length>1?'s':''}: ${kc.map(x=>`${esc(x.name)} (bars ${x.a+1}–${x.b+1}) is in ${keyText(x.key,x.minor)}`).join('; ')}; the colors stay in the song’s key there.`:'');
  const about=fold('gpkey','About this file',`<p class="gpmeta">${s.format.toUpperCase()} · ${s.bars.length} bars${g.bars.length!==s.bars.length?` (${g.bars.length} with repeats)`:''} · ${s.tempo} bpm${s.tempos.length?', with tempo changes':''} · tuning ${esc(gpTuneName(tr))}${tr.capo?` · capo ${tr.capo}`:''}</p>
    <p class="hint gplocal">Read in this browser from your computer and never uploaded. This browser keeps it for next time, until you close it with ✕.</p>
    <p class="hint">${keyNote}</p>${g.chordSrc?`<p class="hint">Chord names above the highway: ${g.chordSrc.from==='tab'?'the ones the tab gives, over the notes they sound under':g.chordSrc.from==='file'?`the file’s own, on ${esc(g.chordSrc.track)}`:`${g.chordSrc.from==='both'?'the file’s own where it has them (upright); the rest (<i>slanted</i>) are':'<i>slanted</i> because they are'} worked out from the notes ${esc(g.chordSrc.track)} plays, named as Explore names them in the key at the top. Two notes a 5th apart are a power chord (A5); a bar of single notes that spell a chord is marked arp.`}</p>`:''}${g.chordSrc?`<p class="hint">A band behind notes marks an arpeggio of the chord named above: at least 3 single notes in a row under that chord, all tones of it and 3 different ones, across at least 3 strings, with at most one half or whole step between neighbours. A rest, a note outside the chord, a second step or the chord changing ends it, so runs and melodies aren’t grouped. Click a band (or its name over the notation) to see its shape as a chord diagram. Point at a chord name (tap on a phone) to see that chord as it’s played there.</p>`:''}<div class="nkey">
    ${gpFingOn()?gpKeyRow(`<span class="dot" style="--c:${GP_FC[1]}">1</span>`,'Finger colors on: each note takes the color of the finger to fret it with (legend at the top). Files carry no fingering, so fretmap works it out: one finger a fret from the index, as few shifts as it can, chords as their chord diagram. Open strings are pearl.'):''}
    ${gpKeyRow(`<span class="dot root" style="--c:${COL[0]}">${gpLab()==='fret'?'5':gpLab()==='notes'?esc(keyName()):'R'}</span>`,'The note to play, colored by its degree. The root is gold with a pearl ring. What the dots say follows Dots show at the top.')}
    ${gpKeyRow(`<span class="dot outk" style="--c:${COL[F.mode===5?11:10]}">${IV[F.mode===5?11:10][0]}</span>`,'A dashed edge: a note from outside the key.')}
    ${gpKeyRow('<span class="gpk">━━</span>','The bar behind a note: how long it rings. The gold line is now.')}
    ${gpKeyRow('<span class="gpk">h p</span>','A hammer-on or pull-off to the next note on that string. sl.: a slide to it.')}
    ${gpKeyRow('<span class="gpk">↗ full → R</span>','A bend: how far, and the degree it reaches.')}
    ${gpKeyRow('<span class="gpk">∿ PM</span>','Vibrato; PM, a palm mute; ( ) a ghost note; × a dead note.')}
    ${gpKeyRow('<b>1 e &amp; a</b>','Under the highway, the bars around now as notation with tab, each beat the same width and the count under every note. Guitar is written an octave above how it sounds (the small 8 under the clef). The page turns as you play; click a note to jump there.')}</div>`);
  const play=rowsHTML({V:liveV(),live:true,act:'bchip',fold:true,rows:[bRows(liveV(),true).find(r=>r.k==='plan')]});
  return `${play}<div class="gprow"><span class="blab">File</span><b class="gpname" title="${esc(g.name)}">${esc(g.name)}</b><span class="gpfile"><button class="chip" data-act="gpopen" data-tip="Open another Guitar Pro file (.gp3, .gp4, .gp5, .gpx or .gp) from this computer.">Open…</button><button class="icon sm" data-act="gpclose" aria-label="Close the file" data-tip="Close the file and go back to Drill’s own rows. Your key comes back.">✕</button></span></div>
    <label class="gprow"><span class="blab">Track</span><select class="bsel gpsel" id="gpTrack" aria-label="Track" data-tip="The part to play. Drums and tracks without 6 strings aren’t shown.">${tracks}</select></label>
    ${gpBackHTML()}${gpAccHTML()}${gpSyncHTML()}${lsPanelHTML()}${about}${st.gpErr?`<p class="gperr" role="alert">${esc(st.gpErr)}</p>`:''}`;
}
const gpKeyRow=(d,t)=>`<div class="nk"><span class="nk-d">${d}</span><span>${t}</span></div>`;
function gpPanelHTML(){
  const g=st.gp, spd=Math.round(saved.gpSpeed*100), P=g.loop&&g.parts.find(p=>p.a===g.loop[0]&&p.b===g.loop[1]);
  const chip=g.loop?`<span class="loopchip" id="gpLoopChip"><span>Looping ${gpLoopBeats()?esc(gpSelText({a:g.loopQ.a,b:g.loopQ.b})):`${P?esc(P.name)+', ':''}bars ${g.bars[g.loop[0]].bi+1}–${g.bars[g.loop[1]].bi+1}`}</span><button data-act="gpwhole" aria-label="Stop looping: play the whole song" data-tip="Stop looping: play the whole song.">✕</button></span>`:'';
  return `<div class="pbar gp${wide?' pin':''}" id="pbar">
      <button class="icon" data-act="gpslow" aria-label="Slower" data-tip="Slower: 5% less of the file’s tempo.">−</button>
      <span class="bpm gpspd"><span id="bpmVal">${Math.round(gpBpm(Math.max(0,g.cur))*(gpSyncOn()?1:saved.gpSpeed))}</span><small>bpm, ${gpSyncOn()?100:spd}%</small></span>
      <button class="icon" data-act="gpfast" aria-label="Faster" data-tip="Faster: 5% more of the file’s tempo.">+</button>
      <button class="btn primary play" data-act="play">${g.playing?'❚❚ Pause':'▶ Play'}</button>
      ${!g.playing&&g.cur>gpStart()+1e-6?'<button class="icon" data-act="gprestart" aria-label="Restart from the top" data-tip="Back to the start (of the loop, if there is one).">⏮</button>':''}
      ${timerHTML()}${gpPassHTML()}${lsBarHTML()}${g.tab?'':`<button class="chip" data-act="gpsync" aria-pressed="${gpSyncOn()}" data-tip="Play along with the song on Spotify or another player: start together, tap to align, nudge. Holds 100% speed.">Play along</button>`}<span class="pcount" id="pcount"></span>${chip}${wide?'<span class="sp"></span><span class="gpkeys">Space plays · ← → move a bar · + − zoom</span>':''}
      <button class="icon gear" data-act="sheet" aria-label="Drill settings" aria-haspopup="dialog" data-tip="The click and the notes you hear.">⚙</button></div>
    ${setsHTML()}`;
}
function gpSwap(on){ // Play swaps between the highway and Drill's own setup; the file stays open
  const g=st.gp; if(!g||!g.off===on) return;
  if(on){stopMet(); st.paused=false; g.off=false; g.prev={key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode}; gpSetKey(); render(); return;}
  gpStop(); g.off=true; const p=g.prev;
  if(p){Object.assign(F,{key:p.key,fam:p.fam,mode:p.mode}); if(p.fmode==='song'&&focusSong()===null) saved.fmode='song';}
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects();
}
document.addEventListener('input',e=>{ if(!gpOn()) return; if(e.target.id==='gpBackVol') gpBackSetVol(e.target.value); if(e.target.id==='gpSpot') gpSpotSet(e.target.value); }); // the other tracks' volume moves as you drag
function gpPickFile(){const i=document.getElementById('gpFile'); if(i){i.value=''; i.click();}}
document.getElementById('gpFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0]; if(!f) return;
  const rd=new FileReader(); rd.onload=()=>{const buf=rd.result.slice(0); if(gpOpenFile(rd.result,f.name)) gpImport([{name:f.name,buf}]).then(gpFilesLoad);}; rd.onerror=()=>{if(gpView()) st.gpErr=`Couldn’t read ${f.name}.`; else st.bmsg=esc(`Couldn’t read ${f.name}.`); render();}; rd.readAsArrayBuffer(f);});
document.addEventListener('change',e=>{
  if(!gpOn()) return;
  if(e.target.classList.contains('gpms')){gpSyncSet(e.target.dataset.w,e.target.value); return;}
  if(e.target.id==='gpBackVol'){gpBackSetVol(e.target.value); save(); render(); return;}
  if(e.target.id==='gpSpot'){gpSpotSet(e.target.value); save(); render(); return;}
  if(e.target.id==='gpTrack'){st.gp.ti=+e.target.value; gpStop(); gpBuild(); if(gpSetTune()) fillSelects(); render();} // the key stays: it's the song's
  if(e.target.id==='gpTune'){const v=e.target.value, t=TUNINGS.find(x=>x[0]===v), m=t?t[2]:v==='file'?gpTr().tuning.slice().reverse():null; if(m&&tuneTo(m)){fillSelects(); render();}}
  if(e.target.id==='gpKey'&&e.target.value!=='cur') gpKeyPick(e.target.value);
});
function gpAct(act,b){
  if(act.startsWith('gpjm')) return jmAct(act,b);
  if(act.startsWith('gpls')) return lsAct(act,b);
  const g=st.gp;
  switch(act){
    case 'gpview': saved.gView=b.dataset.v==='neck'?'neck':''; if(saved.gView) st.gpSelOn=false; save(); render(); return true;
    case 'gpopen': if(gpOn()&&st.gp.off) gpSwap(true); else gpPickFile(); return true;
    case 'gpadd': st.gpInto=null; {const i=document.getElementById('gpFiles'); i.value=''; i.multiple=true; i.click();} return true;
    case 'gprepl': st.gpInto=b.dataset.id; {const i=document.getElementById('gpFiles'); i.value=''; i.multiple=false; i.click();} return true;
    case 'gpfiles': st.songPane=st.songPane==='files'?null:'files'; st.gpClearAsk=false; gpFilesLoad(); render(); return true;
    case 'gpimpx': st.songPane=null; render(); return true;
    case 'gpshow': st.song=b.dataset.id; st.songPane=null; st.newSong=false; if(st.gpNew) st.gpNew.delete(st.song); render(); return true;
    case 'gpplay': gpOpenSong(b.dataset.id); return true;
    case 'gpimpnew':{const r=st.imp&&st.imp.res[+b.dataset.i], buf=r&&st.imp.bufs[r.file]; if(!buf) return true;
      gpImport([{name:r.file,buf}],null,{asNew:true}).then(([x])=>{st.imp.res[+b.dataset.i]=x; if(x.status==='added') (st.gpNew=st.gpNew||new Set()).add(x.song); gpFilesLoad(); render();}); return true;}
    case 'gpfdel':{const id=b.dataset.id; gpDbDel(id).catch(()=>{}).then(gpFilesLoad); return true;}
    case 'gpfclear': if(!st.gpClearAsk){st.gpClearAsk=true; render(); return true;} st.gpClearAsk=false; gpDbClear().catch(()=>{}).then(gpFilesLoad); return true;
    case 'gpfkeep': st.gpClearAsk=false; render(); return true;
    case 'gpclose': gpClose(); return true;
    case 'gpacc':{ const was=g.playing; gpStop(); g.acc=b.dataset.v||''; if(g.acc) saved.gpAcc=g.acc; gpBuild(); g.accNone=!!b.dataset.v&&!g.acc; if(gpSetTune()) fillSelects(); save(); if(was) gpPlay(); else render(); return true;}
    case 'gpback': saved.gpBack=!saved.gpBack; if(!saved.gpBack) gpBackHush(); save(); render(); return true;
    case 'gpplayacc': gpOpenSong(b.dataset.id,saved.gpAcc||'strum'); return true;
    case 'gplab': saved.gplab=b.dataset.v; save(); render(); return true;
    case 'gpfing': saved.gpFing=b.dataset.v==='1'; save(); render(); return true;
    case 'gpslow': case 'gpfast': if(gpSyncOn()) return true; g.pend=null; saved.gpSpeed=Math.max(0.3,Math.min(1.5,Math.round((saved.gpSpeed+(act==='gpfast'?.05:-.05))*100)/100)); save();
      if(g.playing){const q=g.cur; g.lap={t0:ac.currentTime+0.05,q0:q,sq:q}; g.next=null; g.endAt=0; if(met.ending){met.ending=false; g.stopAt=0; met.endAt=ac.currentTime;}} render(); return true;
    case 'gprestart': gpSeek(gpStart()); render(); return true;
    case 'gpwhole': g.loop=null; render(); return true;
    case 'gpsync': gpStop(); g.sync=!gpSyncOn(); g.taps=[]; g.count=null; st.gpErr=''; render(); return true;
    case 'gpsyncgo': gpSyncStart(); return true;
    case 'gptap': gpTap(); return true;
    case 'gpgrade': gpGrade(b.dataset.v); return true;
    case 'gpnud':{ const w=b.dataset.w, S=gpSyncData(), v=w==='off'?S.off||0:S.from[gpFromBar()]||0; gpSyncSet(w,v+(+b.dataset.d)); return true;}
    case 'gpnudx': gpSyncSet(b.dataset.u,0); return true;
    case 'gpzoom': gpZoomTo(+b.dataset.z); return true;
    case 'gpselon': st.gpSelOn=!st.gpSelOn; render(); return true;
    case 'gpselloop': gpSelLoop(); return true;
    case 'gpselask': gpSelAsk(); return true;
    case 'gpselx': g.sel=null; render(); return true;
  }
  return false;
}
// the highway: drag to scrub, the wheel scrolls, Ctrl and the wheel zoom
let gpDrag=null;
['gphead','hwh'].forEach(id=>document.getElementById(id).addEventListener('click',e=>{const b=e.target.closest('[data-act]'); if(b&&gpOn()&&b.dataset.act.startsWith('gp')) gpAct(b.dataset.act,b);}));
document.addEventListener('pointerdown',e=>{
  if(!gpOn()) return;
  if(e.target.id==='hw'&&!st.gp.playing&&!st.gpSelOn){gpDrag={x:e.clientX,q:st.gp.cur,scrub:true}; try{e.target.setPointerCapture(e.pointerId);}catch(_){}}
});
document.addEventListener('pointermove',e=>{
  if(!gpDrag||!gpOn()) return;
  if(gpDrag.scrub){st.gp.cur=Math.max(0,Math.min(st.gp.total,gpDrag.q-(e.clientX-gpDrag.x)/gpGeom(gpHwW()).PX)); gpDraw();}
});
document.addEventListener('pointerup',e=>{
  if(!gpDrag||!gpOn()){gpDrag=null; return;}
  gpDrag=null; render();
});
document.getElementById('hw').addEventListener('wheel',e=>{
  if(!gpOn()||st.mode!=='drill') return; e.preventDefault();
  if(e.ctrlKey||e.metaKey){const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(e.deltaY>0?1:-1)))]); return;}
  gpSeek(st.gp.cur+(e.deltaY+e.deltaX)/100*gpZoom()*st.gp.barQ/8); clearTimeout(gpWheelT); gpWheelT=setTimeout(render,150);
},{passive:false});
let gpWheelT=0;
// the whole-song strip: click jumps to a bar, the white frame drags to scrub, a drag across bars loops them, a section's name loops it
{const ov=document.getElementById('ov'); let m=null;
  const qOf=e=>{const r=ov.getBoundingClientRect(); return Math.max(0,Math.min(st.gp.total-1e-6,(e.clientX-r.left)/(r.width||1)*st.gp.total));};
  ov.addEventListener('pointerdown',e=>{ if(!gpOn()) return; const r=ov.getBoundingClientRect(), y=e.clientY-r.top, q=qOf(e), v=gpGeom(gpHwW());
    try{ov.setPointerCapture(e.pointerId);}catch(_){}
    if(y<22){const h=gpOvHits.find(h=>e.clientX-r.left>=h.x0&&e.clientX-r.left<h.x1); if(h){gpLoopPart(h.i); m=null; return;}}
    m=q>=v.q0&&q<=v.q1?{k:'frame',off:q-st.gp.cur}:{k:'loop',a:gpBarAt(q),moved:false};});
  ov.addEventListener('pointermove',e=>{ if(!m||!gpOn()) return; const q=qOf(e);
    if(m.k==='frame'){gpSeek(q-m.off); return;}
    const u=gpBarAt(q); if(u!==m.a) m.moved=true; if(m.moved){st.gp.loop=[Math.min(m.a,u),Math.max(m.a,u)]; gpOv(); gpHighway();}});
  const up=()=>{ if(!m||!gpOn()){m=null; return;} const d=m; m=null; if(d.k==='loop') gpSeek(d.moved?gpStart():st.gp.bars[d.a].q0); render(); };
  ov.addEventListener('pointerup',up); ov.addEventListener('pointercancel',up);}
// keys on the highway: ← → move a bar, + − zoom (Space plays, as in Drill). Before Drill's own ← → (positions), which don't apply here
function gpBarStep(d){const g=st.gp, u=gpBarAt(Math.max(0,g.cur)), b=g.bars[u]; const t=d>0?Math.min(g.bars.length-1,u+1):Math.max(0,g.cur-b.q0>.3?u:u-1); gpSeek(g.bars[t].q0); render();}
document.addEventListener('keydown',e=>{
  if(!gpOn()||st.mode!=='drill'||!gpView()||typingIn(e.target)||e.metaKey||e.ctrlKey||e.altKey||cpOpen_()||!document.getElementById('gloss').hidden) return;
  const k=e.key;
  if(gpSyncOn()&&(k==='t'||k==='T'||k==='['||k===']')){ e.preventDefault(); e.stopImmediatePropagation(); if(k==='t'||k==='T') gpTap(); else gpSyncSet('off',(gpSyncData().off||0)+(k===']'?10:-10)); return; }
  if((k==='c'||k==='C')&&gpCanMark()){ e.preventDefault(); e.stopImmediatePropagation(); gpGrade('clean'); return; }
  if(k!=='ArrowRight'&&k!=='ArrowLeft'&&k!=='+'&&k!=='='&&k!=='-') return;
  e.preventDefault(); e.stopImmediatePropagation();
  if(k==='ArrowRight'||k==='ArrowLeft') gpBarStep(k==='ArrowRight'?1:-1);
  else {const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(k==='-'?1:-1)))]);}
},true);
if(window.ResizeObserver) new ResizeObserver(()=>{ if(gpOn()&&st.mode==='drill'){gpHighway(); gpOv();} }).observe(document.getElementById('hw'));
['gpsheet','gpsheet2'].forEach(id=>document.getElementById(id).addEventListener('click',e=>{ if(!gpOn()||st.mode!=='drill'||st.gpSelOn) return;
  const c=e.currentTarget, r=c.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top, h=gpArpHit(c._ch,x,y)||gpArpHit(c._arp||(id==='gpsheet'?st.gp.shArpHits:null),x,y); if(h){gpArpOpen(h.A,c,h); return;}
  const q=gpSheetQAt(e.clientX,c); if(q!=null){gpSeek(q); render();} }));
['gpsheet','gpsheet2'].forEach(id=>{const c=document.getElementById(id); // hover a chord name over the notation: its diagram
  c.addEventListener('pointermove',e=>{ if(!gpOn()||e.buttons||e.pointerType==='touch') return; c.style.cursor=gpChordHover(c,c._ch,e)||gpArpHit(c._arp,e.clientX-c.getBoundingClientRect().left,e.clientY-c.getBoundingClientRect().top)?'pointer':''; });
  c.addEventListener('pointerleave',()=>{ const o=st.gp&&st.gp.arpPop; if(o&&o.hover) gpArpClose(); });});
// a click (not a drag) on a band on the highway opens its shape
{const hw=document.getElementById('hw'); let down=null;
  hw.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  hw.addEventListener('click',e=>{ if(!gpOn()||st.mode!=='drill'||st.gpSelOn||down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>4) return;
    const r=hw.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top, h=gpArpHit(st.gp.chHits,x,y)||gpArpHit(st.gp.arpHits,x,y); if(h) gpArpOpen(h.A,hw,h); });
  hw.addEventListener('pointermove',e=>{ if(!gpOn()||e.buttons||e.pointerType==='touch') return; const r=hw.getBoundingClientRect(); hw.style.cursor=gpChordHover(hw,st.gp.chHits,e)||gpArpHit(st.gp.arpHits,e.clientX-r.left,e.clientY-r.top)?'pointer':''; });
  hw.addEventListener('pointerleave',()=>{ const o=st.gp&&st.gp.arpPop; if(o&&o.hover) gpArpClose(); });}
document.getElementById('gparp').addEventListener('click',e=>{ if(e.target.closest('[data-act=gparpx]')) gpArpClose(); });
// ---- Select (Evan, 2026-12-14: click and drag on the highway to isolate smaller loops, and to show the tutor which part to talk
// about). The Select switch over the highway (st.gpSelOn, this visit only): while on, a drag across the highway or either line of
// the notation picks whole beats (gpBeatQ: quarters, dotted quarters in 6/8), drawn blue there and on the strip, kept in
// st.gp.sel {a, b} in quarters. A click picks one beat. Its chip: Loop this (whole bars = a bar loop; else a beat range, g.loopQ)
// and Ask the tutor (st.tu.sel: a Selection pill whose context has exactly those beats' notes and the chords over them). Off, a drag
// scrubs and a click jumps or opens a shape, as before; the selection stays until ✕.
function gpCell(q){ // the beat a place falls in: [start, end] in quarters
  const g=st.gp; q=Math.max(0,Math.min(g.total-1e-6,q)); const B=g.bars[gpBarAt(q)], bq=gpBeatQ(B), s=B.q0+Math.floor((q-B.q0)/bq+1e-9)*bq;
  return [s,Math.min(B.q1,s+bq)];
}
function gpBeatAt(q,end){ // {u, bi, beat, edge}: the bar and beat a place starts (or, with end, the last beat before it ends)
  const g=st.gp, p=end?q-1e-6:q, u=gpBarAt(Math.max(0,p)), B=g.bars[u];
  return {u,bi:B.bi+1,beat:Math.floor((p-B.q0)/gpBeatQ(B)+1e-9)+1,edge:Math.abs(q-(end?B.q1:B.q0))<1e-6};
}
function gpSelText(S){ // "bar 5", "bars 5–8", "bar 5, beats 2–3", "bar 5 beat 3 to bar 6 beat 2"
  const a=gpBeatAt(S.a), b=gpBeatAt(S.b,true);
  if(a.edge&&b.edge) return a.u===b.u?`bar ${a.bi}`:`bars ${a.bi}–${b.bi}`;
  if(a.u===b.u) return a.beat===b.beat?`bar ${a.bi}, beat ${a.beat}`:`bar ${a.bi}, beats ${a.beat}–${b.beat}`;
  return `bar ${a.bi} beat ${a.beat} to bar ${b.bi} beat ${b.beat}`;
}
function gpSelHTML(){
  const g=st.gp, on=!!st.gpSelOn, S=g&&g.sel;
  return `<span class="gpsel"><span class="seg" role="group" aria-label="Select"><button data-act="gpselon" aria-pressed="${on}" data-tip="Select: drag across the highway or the notation to pick beats, then loop them or ask the tutor about them. Off: a drag scrubs and a click jumps.">Select</button></span>${S?`<span class="selchip" id="gpSelChip"><span>${esc(gpSelText(S))}</span><button data-act="gpselloop" data-tip="Loop these beats: Play repeats just them.">Loop this</button><button data-act="gpselask" data-tip="Open the tutor with these beats as context: their notes, tab and chords.">Ask the tutor</button><button class="x" data-act="gpselx" aria-label="Clear the selection" data-tip="Clear the selection.">✕</button></span>`:on?'<span class="hint">Drag across the beats you want</span>':''}</span>`;
}
let gpSelD=null; // the drag that's selecting: its first beat
function gpSelFrom(q){ const c=gpCell(q); gpSelD={a:c[0],b:c[1]}; st.gp.sel={a:c[0],b:c[1]}; gpHighway(); gpOv(); }
function gpSelTo(q){ if(!gpSelD||!gpOn()) return; const c=gpCell(q), S={a:Math.min(gpSelD.a,c[0]),b:Math.max(gpSelD.b,c[1])}, o=st.gp.sel;
  if(o&&o.a===S.a&&o.b===S.b) return; st.gp.sel=S; gpHighway(); gpOv(); }
function gpSelEnd(){ if(!gpSelD) return; gpSelD=null; render(); }
function gpSelLoop(){ // whole bars loop as bars; part of a bar as a beat range
  const g=st.gp, S=g.sel; if(!S) return; const a=gpBarAt(S.a), b=gpBarAt(S.b-1e-6), L=[a,b];
  g.loop=L; g.loopQ=Math.abs(S.a-g.bars[a].q0)<1e-6&&Math.abs(S.b-g.bars[b].q1)<1e-6?null:{a:S.a,b:S.b,of:L};
  gpSeek(gpStart()); render();
}
function gpSelAsk(){ // the selection goes to the tutor as a pill (a new one replaces it); the tutor opens with the box ready
  const g=st.gp, S=g.sel; if(!S) return;
  st.tu.sel={name:g.name,ti:g.ti,a:S.a,b:S.b,label:gpSelText(S)};
  if(st.tu.off) [...st.tu.off].forEach(k=>{if(k.startsWith('sel:')) st.tu.off.delete(k);});
  tuShow(true); tuRender(); setTimeout(()=>{const i=document.getElementById('tuIn'); if(i) i.focus();},0);
}
['hw','gpsheet','gpsheet2'].forEach(id=>{ const c=document.getElementById(id);
  const qOf=e=>{ if(id!=='hw') return gpSheetQx(e.clientX,c); const r=c.getBoundingClientRect(), v=gpGeom(r.width||gpHwW()); return st.gp.cur+(e.clientX-r.left-v.NOW)/v.PX; };
  c.addEventListener('pointerdown',e=>{ if(!gpOn()||!st.gpSelOn||st.mode!=='drill'||e.button>0) return; const q=qOf(e); if(q==null) return;
    e.preventDefault(); e.stopPropagation(); try{c.setPointerCapture(e.pointerId);}catch(_){} gpSelD=null; gpSelFrom(q); gpSelD.el=c; });
  c.addEventListener('pointermove',e=>{ if(!gpSelD||gpSelD.el!==c) return; const q=qOf(e); if(q!=null) gpSelTo(q); });
  c.addEventListener('pointerup',()=>{ if(gpSelD&&gpSelD.el===c) gpSelEnd(); });
  c.addEventListener('pointercancel',()=>{ if(gpSelD&&gpSelD.el===c) gpSelEnd(); });
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.gp&&st.gp.arpPop){gpArpClose();} });

// The open file stays in this browser between visits (Evan, 2026-12-13): its bytes and where you were, under their own
// keys, never synced or exported. Last change wins; ✕ (gpClose) forgets it.
const GP_FILE_KEY='fret-gp-file-v1', GP_PLACE_KEY='fret-gp-place-v1';
function gpKeepFile(bytes,name){ // the open file goes to this browser's file store; the place notes which file it is
  const id=gpHash(bytes); if(st.gp) st.gp.fid=id; gpKept=null; gpKeepPlace();
  gpDbGet(id).then(r=>r||gpDbPut({id,name,size:bytes.length,added:now(),bytes:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)})).catch(()=>{}); // no store: it stays open for this visit only
}
let gpKept=null;
function gpKeepPlace(){
  const g=st.gp; if(!g) return;
  if(!g.fid) return;
  const v=JSON.stringify({fid:g.fid,name:g.name,ti:g.ti,acc:g.acc||'',loop:g.loop,lq:gpLoopBeats()?gpLQ():null,cur:Math.round(g.cur*1000)/1000,off:!!g.off,prev:g.prev||null});
  if(v===gpKept) return; gpKept=v;
  try{localStorage.setItem(GP_PLACE_KEY,v);}catch(e){}
}
function gpForget(){ // ✕: forget the place; the file goes too unless a song keeps it
  const id=st.gp&&st.gp.fid; gpKept=null; try{localStorage.removeItem(GP_FILE_KEY); localStorage.removeItem(GP_PLACE_KEY);}catch(e){}
  if(id&&!gpSongOf(id)) gpDbDel(id).catch(()=>{});
}
async function gpRestore(){
  let pl={}; try{pl=JSON.parse(localStorage.getItem(GP_PLACE_KEY)||'{}')||{};}catch(e){}
  try{ // a file kept by the first version, in localStorage: move it to the file store
    const f=JSON.parse(localStorage.getItem(GP_FILE_KEY)||'null');
    if(f&&f.data){const bin=atob(f.data), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
      const id=gpHash(u); await gpDbPut({id,name:f.name||'Guitar Pro file',size:u.length,added:now(),bytes:u.buffer}); pl.fid=id; pl.name=f.name;
      localStorage.removeItem(GP_FILE_KEY); localStorage.setItem(GP_PLACE_KEY,JSON.stringify(pl));}
  }catch(e){}
  if(!pl.fid||st.gp) return false;
  let rec, song; try{rec=await gpDbGet(pl.fid); if(!rec) throw 0; song=gpShapeTune(gpRead(rec.bytes));}catch(e){try{localStorage.removeItem(GP_PLACE_KEY);}catch(_){} return false;}
  if(st.gp) return false; // a file was opened meanwhile
  const six=song.tracks.map((t,i)=>gpSix(t)?i:-1).filter(i=>i>=0); if(!six.length) return false;
  const ti=six.includes(pl.ti)?pl.ti:six[0];
  st.gp={song,name:pl.name||rec.name||'Guitar Pro file',fid:pl.fid,ti,prev:pl.prev||{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode},cur:0,playing:false,loop:null,win:0,lap:null,off:!!pl.off,acc:GP_ACC.some(x=>x[0]===pl.acc)?pl.acc:''};
  if(saved.gpSpeed==null) saved.gpSpeed=0.7;
  gpBuild(); st.gp.det=gpKeyGuess(song); st.gp.guess=gpKeyOf(st.gp); // the key at the top was saved with the rest of the page
  const g=st.gp;
  if(Array.isArray(pl.loop)&&pl.loop.length===2&&pl.loop[0]>=0&&pl.loop[1]<g.bars.length&&pl.loop[0]<=pl.loop[1]){ g.loop=pl.loop;
    const q=pl.lq; if(Array.isArray(q)&&q[0]>=g.bars[g.loop[0]].q0-1e-6&&q[1]<=g.bars[g.loop[1]].q1+1e-6&&q[0]<q[1]) g.loopQ={a:q[0],b:q[1],of:g.loop}; }
  if(typeof pl.cur==='number'&&pl.cur>=0&&pl.cur<g.total) g.cur=pl.cur;
  g.win=gpWinFor(g.cur,0);
  gpKept=null; return true;
}
addEventListener('pagehide',()=>{if(st.gp) gpKeepPlace();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&st.gp) gpKeepPlace();});


// ---------- listening to your takes (Evan approved the plan https://claude.ai/artifact/LZBijT7QRk1m1JfP4guZDB, 2026-12-14) ----------
// With Record takes on, every Play on the highway records the guitar from the input and channel picked in Listen. The take is
// kept in this browser only (IndexedDB fretmap-takes) as Opus, encoded by the browser's own AudioEncoder in an Ogg file of our
// own making. While it records, Spotify's Basic Pitch (Apache-2.0, 0.9 MB) runs in a worker on 2-second windows; when you stop,
// its onsets are matched to the notes the highway queued (gpQueue → lsExpect, on the audio clock), and each note gets a mark:
// on time, early, late, missed, a wrong note, or not sure. Bars get Clean / Mostly / Not yet by the plan's rules and the stretch
// a suggestion (a dashed outline on the play bar's result button; the player still presses it). Audio never leaves the machine.
// The model and TensorFlow.js come from jsDelivr, pinned, checked by SHA-256 and kept in Cache Storage, only once Record takes
// is turned on. The answers to the plan's questions used here (Evan answered only the input one) are the plan's recommendations:
// model from the CDN, the suggestion only as an outline, Opus (no MP3 export yet), Record takes stays on once turned on,
// 1 GB of takes, take results kept in this browser and out of the practice log and Gist. Each is one constant or setting below.
// ---- the model's files: pinned versions, checked against these hashes (the npm packages' own bytes, which jsDelivr serves)
const LS_CDN='https://cdn.jsdelivr.net/npm/', LS_CACHE='fretmap-listen-v1';
const LS_FILES={
  core:['@tensorflow/tfjs-core@4.22.0/dist/tf-core.min.js','0924438788ff7da57b14d0f7c45a05d81611a5a4b52653da6d065e86d348757c'],
  conv:['@tensorflow/tfjs-converter@4.22.0/dist/tf-converter.min.js','0cf35a2982b637997e8cae097c991c0123b7d5393b3d45730aa732b907c6cd1b'],
  wasm:['@tensorflow/tfjs-backend-wasm@4.22.0/dist/tf-backend-wasm.min.js','691bbec0ef8b5a7f17f212e9c5d85832030f90d030b46e99acb4dea1fb16f009'],
  simd:['@tensorflow/tfjs-backend-wasm@4.22.0/dist/tfjs-backend-wasm-simd.wasm','77ebb28a6d34f371dbbf2086b7f2de8994acd8ea5a3cf1fa24d2c26c840cac7b'],
  plain:['@tensorflow/tfjs-backend-wasm@4.22.0/dist/tfjs-backend-wasm.wasm','70a5d516060464e5269f01c74bac1772d6b8ab6cb612acf16b5cdaf61f78d892'],
  mj:['@spotify/basic-pitch@1.0.1/model/model.json','1ed1aaee3409ec1dc098c8b01f430c0911f6fe9412e7af8086750f9e8f302f68'],
  mw:['@spotify/basic-pitch@1.0.1/model/group1-shard1of1.bin','b142a95737a52e1e412d5f92e73d8bb80dfe8d04941acc0702f11f4524fb377c']};
const LS_CAP_MB=1024, LS_KEEP=20; // takes: at most this much in all, and the newest 20 of each loop (starred ones are always kept)
// Matching rules (the plan's first draft): on time within 35 ms; early or late up to 120 ms; a chord's notes may spread 80 ms
const LS_OK=35, LS_WIN=120, LS_STRUM=80, LS_ON=0.3, LS_WRONG=0.5, LS_XTRA=0.5; // ms; onset strengths 0-1
// what the model reports where the input is this far under the take's playing level is hiss, not playing (dB)
const LS_GATE=30;
// Basic Pitch's onset peaks sit about 5 ms before the real attack on plucked test notes (tests/listen-model.js measures it); put back
const LS_BP_OFF=-5;
// No latency for this input (never checked; callers pass null): the take's own steady offset, found the way Check latency finds it: for each
// written note, the strongest onset of its pitch within -60..400 ms of it; the busiest 10 ms bin (±20 ms); the median near it.
// Needs at least 6 such notes and a third of the take's. Without it an unchecked input marks most notes late, or misses them.
function lsLatGuess(meta){
  const by={}; (meta.cand||[]).forEach(c=>{ if(!c[3]&&c[2]>=LS_ON*100) (by[c[0]]=by[c[0]]||[]).push(c); });
  const d=[], hist=new Map(); let n=0;
  (meta.exp||[]).forEach(x=>{ if(x[7]&7) return; n++; let top=null; for(const c of by[x[4]]||[]){ const v=c[1]-LS_BP_OFF-x[0]; if(v>=-60&&v<=400&&(!top||c[2]>top[0])) top=[c[2],v]; }
    if(top){ d.push(top[1]); const b=Math.round(top[1]/10); hist.set(b,(hist.get(b)||0)+1); } });
  let best=null, bc=0; hist.forEach((_,b)=>{ let c=0; for(let k=b-2;k<=b+2;k++) c+=hist.get(k)||0; if(c>bc){bc=c; best=b;} });
  if(best==null) return null; const near=d.filter(v=>Math.abs(v-best*10)<=40).sort((a,b)=>a-b);
  if(near.length<6||near.length<n/3) return null;
  return Math.max(0,Math.min(400,Math.round(near[Math.floor(near.length/2)])));
}
const LS={rec:null, take:null, w:null, wState:'', wPct:0, wErr:'', view:null, pass:0, pb:null, metas:[], byE:new Map(), used:0, lvl:[0,0], cal:null, devs:null, inErr:''};
// ---- Basic Pitch on a stream (shared with the worker and the tests through toString, so they run the same code)
function lsResampler(from,to){ // windowed sinc, a stream in, a stream out
  const r=from/to, cut=Math.min(1,to/from)*0.94, Z=12; let buf=new Float32Array(0), base=0, pos=0;
  return {push(x,last){ if(from===to) return Float32Array.from(x);
    const nb=new Float32Array(buf.length+x.length); nb.set(buf); nb.set(x,buf.length); buf=nb;
    const end=base+buf.length-(last?0:Z+1), out=[];
    while(pos<end){ const c=Math.floor(pos), fr=pos-c; let s=0, ws=0;
      for(let k=-Z;k<=Z;k++){ const i=c+k-base; if(i<0||i>=buf.length) continue; const d=k-fr, xx=d*cut, w=(xx===0?1:Math.sin(Math.PI*xx)/(Math.PI*xx))*(0.5+0.5*Math.cos(Math.PI*d/(Z+1))); s+=buf[i]*w; ws+=w; }
      out.push(ws?s/ws:0); pos+=r; }
    const drop=Math.floor(pos)-Z-1-base; if(drop>0){buf=buf.slice(drop); base+=drop;}
    return Float32Array.from(out); }};
}
function lsAnalyzer(tf,model){ // 22,050 Hz in; Basic Pitch's onset peaks and note starts out, as candidates [midi, ms, strength 0-100, kind 0 onset | 1 start, input level dB]
  // Windows as basic-pitch frames them: 43,844 samples every 36,164, the first after 3,840 samples of silence; each keeps its frames
  // 15 to 156. Their times are worked out per window (142 frames of 256 samples is a little more than the hop, so a running count drifts).
  const SR=22050, AN=43844, OVL=7680, HOP=AN-OVL, NP=88;
  let buf=new Float32Array(OVL/2), n=0, wi=0, pO=null, pO2=null, pT=0, pT2=0, pL=-120, pF=new Float32Array(NP); const cand=[], msA=[], lvs=[];
  // notes with lengths (Jam, 2026-12-16): Basic Pitch's own note tracking as the frames come. A note starts at an onset peak of 0.5+,
  // lasts while its frame stays 0.3+ (11 quiet frames allowed), and needs 8 frames (93 ms). [midi, start ms, length ms, loudness 0-100]
  const NT=[], nAct=new Array(NP).fill(null), FMS=256/SR*1000;
  const nFin=(p,s)=>{ const d=s.last-s.t0+FMS; if(s.n&&d>=8*FMS-0.5) NT.push([p+21,Math.round(s.t0),Math.round(d),Math.round(s.sum/s.n*100)]); nAct[p]=null; };
  function nStep(a,b,c,fb,t){ for(let p=0;p<NP;p++){ let s=nAct[p]; const pk=b[p]>=0.5&&b[p]>=a[p]&&b[p]>c[p];
    if(pk&&(!s||t-s.t0>=3*FMS)){ if(s) nFin(p,s); s=nAct[p]={t0:t,last:t,sum:0,n:0,low:0}; }
    if(s){ if(fb[p]>=0.3){s.sum+=fb[p]; s.n++; s.last=t; s.low=0;} else if(++s.low>11) nFin(p,s); } } }
  let busy=Promise.resolve();
  function rows(O,F,t0,L){ // peak picking across window edges: an onset is a local peak at least 0.2 high; a start is a frame rising through 0.3.
    // L: each frame's input level in dB, so the matcher can drop what the model "hears" in hiss (it is level-blind: quiet noise reads as notes)
    for(let r=0;r<142;r++){ const o=O.subarray(r*NP,r*NP+NP), f=F.subarray(r*NP,r*NP+NP), t=t0+r*256/SR*1000, lv=Math.max(L[r],L[r+1]||-120,L[r+2]||-120,L[r+3]||-120);
      lvs.push(L[r]);
      if(pO&&pO2) for(let p=0;p<NP;p++){ const a=pO2[p], b=pO[p], c=o[p]; if(b>=0.2&&b>=a&&b>c){ const den=a-2*b+c, d=den?0.5*(a-c)/den:0; cand.push([p+21,Math.round(pT+d*(d<0?pT-pT2:t-pT)),Math.round(b*100),0,pL]); } }
      for(let p=0;p<NP;p++) if(f[p]>=0.3&&pF[p]<0.3) cand.push([p+21,Math.round(t),Math.round(f[p]*100),1,lv]);
      if(pO&&pO2) nStep(pO2,pO,o,pF,pT);
      pO2=pO; pT2=pT; pO=o.slice(); pT=t; pF=f.slice(); pL=lv; }
  }
  async function win(seg,i){ const t=Date.now(), inp=tf.tensor(seg,[1,AN,1]); const [F,O]=model.execute(inp,['Identity_1','Identity_2']);
    const fa=await F.data(), oa=await O.data(); tf.dispose([inp,F,O]);
    const L=new Float32Array(146); for(let r=0;r<146;r++){ let e=0; const a=(15+r)*256; for(let k=a;k<a+256&&k<AN;k++) e+=seg[k]*seg[k]; L[r]=Math.round(10*Math.log10(e/256+1e-12)); }
    rows(oa.subarray(15*NP,157*NP),fa.subarray(15*NP,157*NP),i*HOP/SR*1000,L); msA.push(Date.now()-t); }
  function take(final){ // every full window that's there; at the end, the rest padded with silence
    while(buf.length>=AN||final&&buf.length>OVL/2){ let seg=buf.slice(0,AN); if(seg.length<AN){const z=new Float32Array(AN); z.set(seg); seg=z;}
      const i=wi++; busy=busy.then(()=>win(seg,i)); buf=buf.length>HOP?buf.slice(HOP):new Float32Array(0); }
    return busy; }
  return {push(x){ const nb=new Float32Array(buf.length+x.length); nb.set(buf); nb.set(x,buf.length); buf=nb; n+=x.length; return take(false); },
    async end(){ await take(true); const T=n/SR*1000, sl=lvs.slice(0,Math.ceil(T/1000*SR/256)).sort((a,b)=>a-b), lvl=sl.length?sl[Math.floor(sl.length*0.95)]:-120; // the playing level: loud frames, not the peak
      nAct.forEach((s,p)=>{if(s) nFin(p,s);}); const notes=NT.filter(x=>x[1]<=T+30).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
      return {cand:cand.filter(c=>c[1]<=T+30).sort((a,b)=>a[1]-b[1]||a[0]-b[0]),notes,lvl,secs:n/SR,ms:msA.length?Math.round(msA.reduce((a,b)=>a+b,0)/msA.length):0}; }};
}
function lsWorkerMain(self){ // the analysis worker: TensorFlow.js from the files the page fetched and checked, then one analyser per take
  let tf=null, model=null; const J={}; const q=[]; let busy=false;
  const post=m=>self.postMessage(m);
  self.onmessage=e=>{q.push(e.data); if(!busy) run();};
  async function run(){ busy=true; while(q.length){ const m=q.shift(); try{ await handle(m); }catch(err){ post({cmd:'err',id:m.id,msg:String(err&&err.message||err)}); } } busy=false; }
  async function handle(m){
    if(m.cmd==='init'){ const url=(b,t)=>URL.createObjectURL(new Blob([b],{type:t}));
      self.importScripts(url(m.f.core,'text/javascript'),url(m.f.conv,'text/javascript'),url(m.f.wasm,'text/javascript')); tf=self.tf;
      const s=url(m.f.simd,'application/wasm'), p=url(m.f.plain,'application/wasm');
      tf.wasm.setWasmPaths({'tfjs-backend-wasm.wasm':p,'tfjs-backend-wasm-simd.wasm':s,'tfjs-backend-wasm-threaded-simd.wasm':s});
      await tf.setBackend('wasm'); await tf.ready();
      const mj=JSON.parse(new TextDecoder().decode(m.f.mj));
      model=await tf.loadGraphModel(tf.io.fromMemory({modelTopology:mj.modelTopology,weightSpecs:mj.weightsManifest[0].weights,weightData:m.f.mw}));
      post({cmd:'ready',backend:tf.getBackend()}); return; }
    if(m.cmd==='start'){ J[m.id]={rs:lsResampler(m.rate,22050),an:lsAnalyzer(tf,model)}; return; }
    const j=J[m.id]; if(!j) return;
    if(m.cmd==='push'){ await j.an.push(j.rs.push(m.pcm,false)); post({cmd:'prog',id:m.id}); return; }
    if(m.cmd==='end'){ await j.an.push(j.rs.push(new Float32Array(0),true)); const r=await j.an.end(); delete J[m.id]; post({cmd:'done',id:m.id,...r}); return; }
    if(m.cmd==='drop'){ delete J[m.id]; }
  }
}
// ---- fetching the model's files once: Cache Storage, checked by SHA-256 before use
async function lsHex(buf){ const h=await crypto.subtle.digest('SHA-256',buf); return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join(''); }
async function lsFetch(k,onBytes){
  const [path,sha]=LS_FILES[k], url=LS_CDN+path; let cache=null; try{cache=await caches.open(LS_CACHE);}catch(e){}
  let res=cache&&await cache.match(url), buf=res&&await res.arrayBuffer();
  if(buf&&await lsHex(buf)===sha){onBytes(buf.byteLength,true); return buf;}
  res=await fetch(url,{mode:'cors',cache:'no-cache'}); if(!res.ok) throw new Error(`couldn’t fetch ${path.split('/').pop()} (${res.status})`);
  buf=await res.arrayBuffer(); if(await lsHex(buf)!==sha) throw new Error(`${path.split('/').pop()} isn’t the file fretmap expects, so it wasn’t used`);
  if(cache) try{await cache.put(url,new Response(buf.slice(0)));}catch(e){}
  onBytes(buf.byteLength,false); return buf;
}
function lsWorker(){ // the worker, started once: resolves when the model is ready
  if(LS.wP) return LS.wP;
  LS.wState='loading'; LS.wPct=0; LS.wErr=''; lsShow();
  LS.wP=(async()=>{
    const f={}, keys=Object.keys(LS_FILES); let got=0;
    for(const k of keys){ f[k]=await lsFetch(k,()=>{got++; LS.wPct=Math.round(100*got/keys.length); lsShow();}); }
    const src=[lsResampler,lsAnalyzer,lsWorkerMain].map(String).join('\n')+'\nlsWorkerMain(self);';
    const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    await new Promise((res,rej)=>{ w.onmessage=e=>{ const m=e.data; if(m.cmd==='ready'){LS.backend=m.backend; res();} else if(m.cmd==='err') rej(new Error(m.msg)); }; w.onerror=e=>rej(new Error(e.message||'the note reader didn’t start'));
      w.postMessage({cmd:'init',f},Object.values(f)); });
    w.onmessage=e=>lsFromWorker(e.data); LS.w=w; LS.wState='ready'; lsShow(); return w;
  })().catch(e=>{LS.wState='error'; LS.wErr=e.message||String(e); LS.wP=null; lsShow(); throw e;});
  return LS.wP;
}
function lsFromWorker(m){
  const T=LS.jobs&&LS.jobs[m.id]; if(!T) return;
  if(m.cmd==='prog'){T.done++; if(LS.take&&LS.take.id===m.id) return; lsShow(); return;}
  if(m.cmd==='err'){T.reject(new Error(m.msg)); delete LS.jobs[m.id]; return;}
  if(m.cmd==='done'){T.resolve(m); delete LS.jobs[m.id];}
}
// ---- the input: one device, one channel, all of the browser's voice processing off (it would damage the guitar and merge the channels)
const LS_WORKLET=`class FretmapTap extends AudioWorkletProcessor{
  constructor(){super(); this.on=false; this.ch=0; this.b=new Float32Array(2048); this.n=0; this.f0=0; this.pk=[0,0]; this.k=0; this.w=new Float32Array(16);
    this.port.onmessage=e=>{ const d=e.data; if('ch' in d) this.ch=d.ch; if('on' in d){ if(!d.on&&this.n) this.flush(); this.on=d.on; } }; }
  flush(){ this.port.postMessage({f0:this.f0,pcm:this.b.slice(0,this.n)}); this.n=0; }
  process(inputs){ const I=inputs[0]; if(!I||!I.length) return true; const L=I[0], R=I[1]||I[0], N=L.length;
    let w=0; for(let i=0;i<N;i++){ const a=Math.abs(L[i]), b=Math.abs(R[i]); if(a>this.pk[0]) this.pk[0]=a; if(b>this.pk[1]) this.pk[1]=b; const c=this.ch===0?a:this.ch===1?b:Math.abs(L[i]+R[i])*.5; if(c>w) w=c; } this.w[this.k]=w;
    if(this.on){ if(!this.n) this.f0=currentFrame; for(let i=0;i<N;i++) this.b[this.n++]=this.ch===0?L[i]:this.ch===1?R[i]:(L[i]+R[i])*.5; if(this.n>this.b.length-N) this.flush(); }
    if(++this.k>=16){ this.port.postMessage({lvl:this.pk,wv:this.w.slice()}); this.pk=[0,0]; this.k=0; }
    return true; } }
registerProcessor('fretmap-tap',FretmapTap);`;
const LS_CHS=[['L','Left'],['R','Right'],['B','Both, mixed']];
const lsCh=()=>{ if(lsMono()) return 'L'; const v=saved.lsChs&&saved.lsChs[lsInKey()]||saved.lsCh; return LS_CHS.some(c=>c[0]===v)?v:'L'; }; // remembered per input (Settings › Audio input)
const lsCan=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.AudioWorkletNode);
const lsInKey=()=>(saved.lsIn&&(saved.lsIn.label||saved.lsIn.id))||'default';
// input gain per input (saved.lsGain, dB 0 to LS_GMAX), a GainNode between the input and the tap; changes apply live
const LS_GMAX=40;
const lsGainOf=k=>{ const v=+(saved.lsGain&&saved.lsGain[k]); return isFinite(v)?Math.max(0,Math.min(LS_GMAX,Math.round(v))):0; };
const lsGain=()=>lsGainOf(lsInKey()), lsGainLin=()=>Math.pow(10,lsGain()/20);
const lsGainText=()=>`${lsGain()?'+':''}${lsGain()} dB`;
function lsGainApply(){ const r=LS.rec; if(!r||!r.gain) return; const g=r.gain.gain, v=lsGainLin();
  try{ if(g.cancelScheduledValues) g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(v,ac.currentTime,0.015); }catch(e){ g.value=v; } }
function lsGainSet(db,live){ // live: while the slider moves (no redraw, no save)
  db=Math.max(0,Math.min(LS_GMAX,Math.round(+db||0))); saved.lsGain=saved.lsGain||{}; const k=lsInKey();
  if(db) saved.lsGain[k]=db; else delete saved.lsGain[k];
  lsGainApply(); if(typeof setGainSync==='function') setGainSync(); if(live) return; save(); lsShow(); }
const lsGainNow=()=>{ const r=LS.rec; const v=r&&r.gain&&+r.gain.gain.value; return v>0?v:lsGainLin(); }; // the gain the signal has now (a ramp in between)
async function lsAddWorklet(){ // a blob: URL fails where the page has no origin (opened as a file), so fall back to a data: URL
  try{ await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([LS_WORKLET],{type:'text/javascript'}))); }
  catch(e){ await ac.audioWorklet.addModule('data:text/javascript;charset=utf-8,'+encodeURIComponent(LS_WORKLET)); } }
async function lsDevices(){ try{ LS.devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'); }catch(e){ LS.devs=[]; } return LS.devs; }
async function lsOpen(){ // open the input (asks for the microphone the first time); kept open while Record takes is on
  if(LS.rec) return LS.rec; if(LS.opening) return LS.opening;
  LS.opening=(async()=>{ ensureAC(); const want=saved.lsIn||{};
    if(want.label&&!want.id) await lsDevices();
    let id=want.id; if(LS.devs&&want.label){const d=LS.devs.find(d=>d.deviceId===want.id)||LS.devs.find(d=>d.label===want.label); if(d) id=d.deviceId;}
    const cons=x=>({audio:{...(x?{deviceId:{exact:x}}:{}),channelCount:{ideal:2},echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    let stream; try{ stream=await navigator.mediaDevices.getUserMedia(cons(id)); }catch(e){ if(!id||e.name==='NotAllowedError') throw e; stream=await navigator.mediaDevices.getUserMedia(cons(null)); LS.inErr=`${want.label||'The input you picked'} wasn’t found, so the default input is used.`; }
    await lsDevices(); const tr=stream.getAudioTracks()[0], s=tr&&tr.getSettings?tr.getSettings():{}, dev=LS.devs.find(d=>d.deviceId===s.deviceId);
    if(dev&&(!saved.lsIn||saved.lsIn.id!==dev.deviceId)){saved.lsIn={id:dev.deviceId,label:dev.label}; save();}
    lsShow(); // the names are listed now the browser may use the input
    try{ if(!LS.wl){ await lsAddWorklet(); LS.wl=true; } }catch(e){ stream.getTracks().forEach(t=>t.stop()); throw e; }
    const src=ac.createMediaStreamSource(stream), node=new AudioWorkletNode(ac,'fretmap-tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:2,channelCountMode:'explicit',channelInterpretation:'discrete'});
    const gain=ac.createGain(); try{ gain.channelCountMode='max'; gain.channelInterpretation='discrete'; }catch(e){} gain.gain.value=lsGainLin(); // Input gain (Settings › Audio input): the meters, takes and note reader all hear it
    const mute=ac.createGain(); mute.gain.value=0; src.connect(gain); gain.connect(node); node.connect(mute); mute.connect(ac.destination); // pulled by the graph, never heard
    node.port.onmessage=e=>lsTap(e.data); node.port.postMessage({ch:['L','R','B'].indexOf(lsCh())});
    LS.rec={stream,src,gain,node,mute,chs:s.channelCount||tr&&tr.getSettings&&tr.getSettings().channelCount||null,label:dev?dev.label:(tr&&tr.label)||'Default input'};
    tr.addEventListener('ended',()=>{LS.rec=null; LS.inErr='The input went away (unplugged?).'; lsShow();});
    LS_CHN()[lsInKey()]=LS.rec.chs||2; save(); node.port.postMessage({ch:['L','R','B'].indexOf(lsCh())}); // a mono input reads its one channel
    LS.inErr=LS.inErr||''; lsShow(); return LS.rec; })();
  try{ return await LS.opening; }catch(e){ LS.inErr=e.name==='NotAllowedError'?'The browser wasn’t allowed to use the input. Allow the microphone for this page (the icon in the address bar), then turn Record takes on again.':`Couldn’t open the input: ${e.message||e.name}.`; lsShow(); throw e; }
  finally{ LS.opening=null; }
}
function lsClose(){ const r=LS.rec; if(!r) return; try{r.src.disconnect(); if(r.gain) r.gain.disconnect(); r.node.disconnect(); r.mute.disconnect(); r.stream.getTracks().forEach(t=>t.stop());}catch(e){} LS.rec=null; }
function lsTap(d){ // a block from the input: the level, or recorded samples with the audio-clock frame of the first one
  if(d.lvl){ LS.lvl=d.lvl; lsMeter(); if(st.setOn) setMonTap(d); return; }
  if(LS.cal&&LS.cal.on) LS.cal.blocks.push(d);
  const T=LS.take; if(!T||!d.pcm) return;
  if(T.f0==null){ T.f0=d.f0; T.rate=ac.sampleRate; T.t0=d.f0/ac.sampleRate; }
  T.n+=d.pcm.length; T.peak=Math.max(T.peak,...d.pcm.slice(0,2048).map(Math.abs)); if(T.enc) T.enc.push(d.pcm);
  if(T.anOn){ if(LS.w&&T.started) LS.w.postMessage({cmd:'push',id:T.id,pcm:d.pcm},[d.pcm.buffer]); else T.pend.push(d.pcm); }
}
// ---- the stored file: Opus packets from the browser's AudioEncoder in an Ogg stream (RFC 7845), or a WAV where there's no AudioEncoder
function lsCrc(){ if(lsCrc.t) return lsCrc.t; const t=new Uint32Array(256); for(let i=0;i<256;i++){let r=i<<24; for(let k=0;k<8;k++) r=r&0x80000000?(r<<1)^0x04C11DB7:r<<1; t[i]=r>>>0;} return lsCrc.t=t; }
function lsOgg(packets,preSkip,inRate){ // packets: [{data:Uint8Array, n: samples at 48 kHz}] → Uint8Array
  const serial=(Math.random()*0xffffffff)>>>0, pages=[], T=lsCrc(); let seq=0;
  const page=(segs,granule,flags)=>{ const lac=[]; segs.forEach(s=>{let n=s.length; while(n>=255){lac.push(255); n-=255;} lac.push(n);});
    const len=segs.reduce((a,s)=>a+s.length,0), p=new Uint8Array(27+lac.length+len), v=new DataView(p.buffer);
    p.set([79,103,103,83],0); p[5]=flags; v.setUint32(6,granule%4294967296,true); v.setUint32(10,Math.floor(granule/4294967296),true); v.setUint32(14,serial,true); v.setUint32(18,seq++,true);
    p[26]=lac.length; p.set(lac,27); let o=27+lac.length; segs.forEach(s=>{p.set(s,o); o+=s.length;});
    let c=0; for(let i=0;i<p.length;i++) c=((c<<8)^T[((c>>>24)^p[i])&255])>>>0; v.setUint32(22,c,true); pages.push(p); };
  const head=new Uint8Array(19), hv=new DataView(head.buffer); head.set([79,112,117,115,72,101,97,100]); head[8]=1; head[9]=1; hv.setUint16(10,preSkip,true); hv.setUint32(12,inRate,true);
  const ven=Uint8Array.from('fretmap',c=>c.charCodeAt(0)), tags=new Uint8Array(8+4+ven.length+4), tv=new DataView(tags.buffer); tags.set([79,112,117,115,84,97,103,115]); tv.setUint32(8,ven.length,true); tags.set(ven,12); tv.setUint32(12+ven.length,0,true);
  page([head],0,2); page([tags],0,0);
  let gran=preSkip, segs=[], nl=0;
  packets.forEach((pk,i)=>{ const need=Math.floor(pk.data.length/255)+1; if(nl+need>255||segs.length>=50){page(segs,gran,0); segs=[]; nl=0;}
    segs.push(pk.data); nl+=need; gran+=pk.n; if(i===packets.length-1) page(segs,gran,4); });
  if(!packets.length) page([],preSkip,4);
  const out=new Uint8Array(pages.reduce((a,p)=>a+p.length,0)); let o=0; pages.forEach(p=>{out.set(p,o); o+=p.length;}); return out;
}
function lsWav(chunks,rate){ const n=chunks.reduce((a,c)=>a+c.length,0), b=new ArrayBuffer(44+n*2), v=new DataView(b), w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF'); v.setUint32(4,36+n*2,true); w(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,rate,true); v.setUint32(28,rate*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,'data'); v.setUint32(40,n*2,true);
  let o=44; chunks.forEach(c=>{for(let i=0;i<c.length;i++,o+=2) v.setInt16(o,Math.max(-1,Math.min(1,c[i]))*32767,true);}); return new Uint8Array(b); }
async function lsEncoder(rate){ // push the take's samples as they come; end() → {bytes, mime}
  const cfg={codec:'opus',sampleRate:48000,numberOfChannels:1,bitrate:48000,bitrateMode:'variable'};
  let ok=false; try{ ok=!!window.AudioEncoder&&(await AudioEncoder.isConfigSupported(cfg)).supported; }catch(e){}
  const wav=()=>{ const chunks=[]; return {push:x=>chunks.push(x.slice()),end:async()=>({bytes:lsWav(chunks,rate),mime:'audio/wav'})}; };
  if(!ok) return wav(); try{
  const pk=[], rs=lsResampler(rate,48000); let pre=312, ts=0, err=null;
  const enc=new AudioEncoder({output:(c,meta)=>{ const d=new Uint8Array(c.byteLength); c.copyTo(d); pk.push({data:d,n:Math.round((c.duration||20000)*48/1000)});
      const desc=meta&&meta.decoderConfig&&meta.decoderConfig.description; if(desc){const b=new Uint8Array(desc.buffer||desc); if(b.length>=12&&b[0]===79) pre=b[10]|b[11]<<8;} },error:e=>{err=e;}});
  enc.configure(cfg);
  const feed=x=>{ if(!x.length||err) return; const a=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:x.length,numberOfChannels:1,timestamp:Math.round(ts*1e6/48000),data:x}); ts+=x.length; enc.encode(a); a.close(); };
  return {push:x=>feed(rs.push(x,false)), end:async()=>{ feed(rs.push(new Float32Array(0),true)); await enc.flush(); enc.close(); if(err) throw err;
    let tot=pk.reduce((a,p)=>a+p.n,0); if(tot>ts&&pk.length) pk[pk.length-1].n-=Math.min(pk[pk.length-1].n,tot-ts); // the last packet's padding isn't played
    return {bytes:lsOgg(pk,pre,rate),mime:'audio/ogg; codecs=opus'}; }};
  }catch(e){ return wav(); }
}
// ---- the takes' store (IndexedDB fretmap-takes: meta = what a take is and what was heard; audio = its bytes)
function lsDb(stores,mode,f){ return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('this browser can’t store takes'));
  const o=indexedDB.open('fretmap-takes',1); o.onupgradeneeded=()=>{const d=o.result; if(!d.objectStoreNames.contains('meta')) d.createObjectStore('meta',{keyPath:'id'}); if(!d.objectStoreNames.contains('audio')) d.createObjectStore('audio',{keyPath:'id'});};
  o.onerror=()=>rej(o.error); o.onsuccess=()=>{ const d=o.result, tx=d.transaction(stores,mode); let out; Promise.resolve(f(tx,v=>{out=v;})).catch(rej); tx.oncomplete=()=>{d.close(); res(out);}; tx.onerror=()=>{d.close(); rej(tx.error);}; }; }); }
const lsReq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});
async function lsLoad(){ // every take's record (no audio): the lists, the history's ▶ and the space used
  try{ LS.metas=await lsDb(['meta'],'readonly',async(tx,set)=>set(await lsReq(tx.objectStore('meta').getAll())))||[]; }catch(e){ LS.metas=[]; }
  if(LS.view){ const v=LS.metas.find(x=>x.id===LS.view.id); LS.view=v||null; if(!v) LS.R=null; }
  LS.byE=new Map(); LS.metas.forEach(m=>{(m.eids||[]).forEach(id=>LS.byE.set(id,m.id));}); LS.used=LS.metas.reduce((a,m)=>a+(m.size||0),0); return LS.metas; }
async function lsPut(meta,bytes){ await lsDb(['meta','audio'],'readwrite',tx=>{ tx.objectStore('meta').put(meta); if(bytes) tx.objectStore('audio').put({id:meta.id,bytes}); }); }
async function lsAudio(id){ const r=await lsDb(['audio'],'readonly',async(tx,set)=>set(await lsReq(tx.objectStore('audio').get(id)))); return r&&r.bytes; }
async function lsDel(ids){ await lsDb(['meta','audio'],'readwrite',tx=>ids.forEach(id=>{tx.objectStore('meta').delete(id); tx.objectStore('audio').delete(id);})); }
async function lsTidy(){ // the newest LS_KEEP of each loop, starred ones always; then oldest unstarred first until under the cap
  await lsLoad(); const gone=[], by={};
  LS.metas.slice().sort((a,b)=>b.at-a.at).forEach(m=>{ const k=m.skill; by[k]=(by[k]||0)+(m.star?0:1); if(!m.star&&by[k]>LS_KEEP) gone.push(m.id); });
  let used=LS.metas.filter(m=>!gone.includes(m.id)).reduce((a,m)=>a+(m.size||0),0); const cap=(saved.lsCap||LS_CAP_MB)*1048576;
  for(const m of LS.metas.slice().sort((a,b)=>a.at-b.at)){ if(used<=cap) break; if(m.star||gone.includes(m.id)) continue; gone.push(m.id); used-=m.size||0; }
  if(gone.length){ await lsDel(gone); await lsLoad(); } return gone; }
// ---- recording a take: from Play to pause or stop on the highway
function lsNewTake(g){ // what a take keeps while it records
  return {id:rid('k'),g,at:now(),n:0,peak:0,f0:null,t0:null,exp:[],laps:[],map:[],pend:[],cut:null,enc:null,anOn:true,started:false,lap:null,pass:0,u0:null,
    fid:g.fid||null,file:g.name,ti:g.ti,track:(gpTr()||{}).name||'',acc:g.acc||'',tab:!!g.tab,skill:gpSkill().id,lk:gpLoopKey(),loop:g.loop?g.loop.slice():null,lq:gpLoopBeats()?{a:g.loopQ.a,b:g.loopQ.b}:null,bars:gpSkill().a?[gpSkill().a,gpSkill().b]:null,pct:gpPct(),bpm:gpBpmNow(),lat:lsLat(),inp:lsInKey()};
}
function lsBegin(){
  const g=st.gp; if(!saved.lsRec||!g||g.jam||LS.take) return; lsBeginT(lsNewTake(g));
}
function lsBeginT(T0){ // the highway's take or Drill's
  if(!lsCan()){ LS.inErr='This browser can’t record from an input.'; return; }
  const T=LS.take=T0;
  lsView(null); lsPbStop();
  lsOpen().then(async r=>{ if(LS.take!==T) return; T.enc=await lsEncoder(ac.sampleRate); r.node.port.postMessage({ch:['L','R','B'].indexOf(lsCh()),on:true}); lsShow(); }).catch(()=>{ if(LS.take===T){LS.take=null; lsShow();} });
  lsWorker().then(w=>{ if(!T.anOn||T.dead) return; LS.jobs=LS.jobs||{}; T.job=new Promise((res,rej)=>{LS.jobs[T.id]={resolve:res,reject:rej,done:0};});
    w.postMessage({cmd:'start',id:T.id,rate:T.rate||ac.sampleRate}); T.started=true; T.pend.forEach(p=>w.postMessage({cmd:'push',id:T.id,pcm:p},[p.buffer])); T.pend=[]; }).catch(()=>{T.anOn=false; T.pend=[];});
  lsShow();
}
// ---- Drill's takes (Evan, 2026-12-16: the drills that aren't tabs get takes too). Drill's own clock: each note as schedule()
// queues it; q = quarters from the line's start, u = its bar, p = the pass (a new line or a fresh pass adds one), k = the step.
// Strings are kept as the highway counts them (1 = high e), so the matcher, the marks and the tutor read Drill's takes the same way.
function lsDrillOn(){return st.mode==='drill'&&!gpView();}
function lsDrillTake(){try{ return LS.take&&LS.take.src==='drill'?LS.take:null; }catch(e){ return null; }} // safe before LS exists
function lsNewTakeD(){ const sk=skillNow();
  return {id:rid('k'),g:null,src:'drill',at:now(),n:0,peak:0,f0:null,t0:null,exp:[],laps:[],map:[],pend:[],cut:null,enc:null,anOn:true,started:false,lap:null,pass:1,u0:null,
    fid:null,file:sk.name,ti:0,track:'',acc:'',tab:false,skill:sk.id,lk:'drill:'+sk.id+(loopOn()?`:${st.loop.a}-${st.loop.b}`:''),loop:null,lq:null,bars:null,pct:100,bpm:saved.bpm,lat:lsLat(),inp:lsInKey(),eidsD:[]};
}
function lsBeginD(){ if(!saved.lsRec||LS.take||!lsDrillOn()) return; lsBeginT(lsNewTakeD()); }
function lsEndD(){ if(lsDrillTake()) lsEnd(); }
function lsQD(k){ const n=st.seq[k]; if(!n) return 0; return n.n?((n.bar||0)-((st.seq[0]&&st.seq[0].bar)||0))*4+n.k*4/n.n:k/D.sub; } // where step k sits, in quarters from the line's start
function lsExpD(t,k){ const T=lsDrillTake(); if(!T) return; const n=st.seq[k]; if(!n) return;
  const q=lsQD(k), u=Math.floor(q/4+1e-9); T.map.push([Math.round(t*1000),Math.round(q*1e4)/1e4,T.pass]); if(n.rest) return;
  const d=Math.round((n.n?60/saved.bpm*4/n.n:60/saved.bpm/D.sub)*1000);
  const push=(s,f,ch,fl)=>T.exp.push({t:t*1000,q,s:6-s,f,m:MIDI[s]+capo()+f,ch,d,fl,bt:0,p:T.pass,u,k});
  if(n.chord){ // a strum: the strings it sounds (an upstroke only reaches the top four, as Drill plays it); a chuck is muted, so not checked
    const c=n.n?stepKind(n.strum||'x'):'x'; if(c==='.') return;
    const v=n.n?(n.v||(cur.prog&&cur.prog[n.ci]&&cur.prog[n.ci].voicing)):cur.voicing; if(!v) return;
    const down=n.n?(n.down??n.k%2===0):true, ss=(down?[0,1,2,3,4,5]:[5,4,3,2]).filter(s=>v.frets[s]!==null&&v.frets[s]!==undefined);
    ss.forEach(s=>push(s,v.frets[s],ss.length,c==='m'?1:0)); return; }
  push(n.s,n.f,1,n.sl?4:0);
}
function lsTabMarksD(){ // a take's marks on Drill's tab: a ring in the result's color around each fret of the pass shown (dashed: missed)
  const el=document.getElementById('tab'); if(!el) return;
  el.querySelectorAll('b.lsk').forEach(b=>{b.className=b.className.replace(/\s*\blsk\b.*$/,'');});
  const m=LS.view; if(!m||m.src!=='drill'||!lsHere()||!LS.R) return; const R=LS.R;
  R.exp.forEach(e=>{ if(e.p!==LS.pass) return; const M=R.mk[e.i]; if(!M||M.k==='none'||M.k==='unsure') return; const k=m.exp[e.i][11]; if(k==null) return;
    const n=st.seq[k], col=el.querySelector(`.tcol[data-j="${k}"]`); if(!n||!col) return; const s=6-e.s;
    if(!n.chord&&(n.s!==s||n.f!==e.f)) return; // the line changed since this take: no mark
    const ln=col.querySelectorAll('.ln')[5-s], B=ln&&ln.querySelector('b'); if(B) B.className=(B.className?B.className+' ':'')+'lsk '+M.k; });
}
function lsSugD(){ const m=LS.view; if(!m||!m.sum||m.src!=='drill'||!lsHere()||!lg.last) return ''; return (m.eids||[]).includes(lg.last.id)?m.sum.sug:''; }
function lsExpect(L,a,b){ // the notes gpQueue is about to play, with their audio times: what the take is checked against
  const T=LS.take, g=st.gp; if(!T||g!==T.g) return;
  if(L!==T.lap){ T.lap=L; T.pass++; T.laps.push([Math.round((L.t0)*1000),L.q0]); }
  const leg=lsLegato(g), sh=(gpTr()||{}).shift||0;
  for(const e of g.ev){ if(e.q0>=b-1e-9) break; if(e.q0<a-1e-9) continue;
    const ns=e.notes.filter(n=>!n.tie), t=gpTimeOf(L,e.q0); if(!ns.length) continue;
    let end=e.q1; const dur=Math.round((gpTimeOf(L,end)-t)*1000);
    ns.forEach(n=>T.exp.push({t:t*1000,q:e.q0,s:n.s,f:n.f,m:gpMidi(n)+sh,ch:ns.filter(x=>!x.dead).length,d:dur,
      fl:(n.dead?1:0)|(n.ghost?2:0)|(leg.has(n)?4:0)|(n.bend?8:0),bt:n.bend?Math.round(Math.max(...n.bend.map(p=>p.val))):0,p:T.pass,u:gpBarAt(e.q0)})); }
}
function lsLegato(g){ // notes that aren't picked: the targets of hammer-ons, pull-offs and slides
  if(g.lsLeg&&g.lsLeg.ev===g.ev) return g.lsLeg.set; const set=new Set();
  for(const e of g.ev) for(const n of e.notes) if(n.next&&(n.hammer||n.slide==='legato')) set.add(n.next.n);
  g.lsLeg={ev:g.ev,set}; return set; }
function lsMapTick(){ const T=LS.take, g=st.gp; if(!T||g!==T.g||!g.lap||ac.currentTime<g.lap.t0) return; const t=Math.round(ac.currentTime*1000);
  const last=T.map[T.map.length-1]; if(!last||t-last[0]>=80) T.map.push([t,Math.round(g.cur*1e4)/1e4,T.pass]); }
function lsSeekCut(){ const T=LS.take; if(!T) return; const t=ac.currentTime*1000; T.exp=T.exp.filter(x=>x.t<t); T.lap=null; } // a jump: what was queued past now won't play
function lsMeta(T){ // a finished take's record: times in ms from its first sample; exp = [ms, q, string, fret, midi, notes in the chord, length ms, flags, bend, pass, bar]
  const rel=ms=>Math.round(ms-T.t0*1000);
  return {id:T.id,at:T.at,fid:T.fid,file:T.file,ti:T.ti,track:T.track,acc:T.acc,tab:T.tab,skill:T.skill,lk:T.lk,loop:T.loop,lq:T.lq,bars:T.bars,pct:T.pct,bpm:T.bpm,lat:T.lat,inp:T.inp,secs:Math.round(T.secs*10)/10,
    eids:T.eidsD?T.eidsD.slice():T.eid?[T.eid]:[],star:false,...(T.src?{src:T.src}:{}),...(T.src==='jam'?{tune:T.tune,capo:T.capo,hint:T.hint}:{}),peak:Math.round(T.peak*100)/100,
    exp:T.exp.map(x=>{const r=[rel(x.t),Math.round(x.q*1e4)/1e4,x.s,x.f,x.m,x.ch,x.d,x.fl,x.bt,x.p,x.u]; if(x.k!=null) r.push(x.k); return r;}).filter(x=>x[0]>=0&&x[0]<=T.secs*1000+50),
    map:T.map.map(([t,q,p])=>[rel(t),q,p]).filter(x=>x[0]>=0)};
}
async function lsEnd(who){
  const T=LS.take; if(!T) return; if(T.src==='jam'&&who!=='jam') return; // a jam ends only with its own Stop, not when the highway stops
  LS.take=null;
  if(LS.rec) LS.rec.node.port.postMessage({on:false});
  const g=T.g; T.eid=g&&g.lgEnd>=T.at?g.lgLast:null; // the log entry this run went into (none when it was too short to log)
  T.secs=T.f0==null?0:T.n/T.rate;
  await new Promise(r=>setTimeout(r,60)); // the worklet's last block
  if(T.anOn&&!T.started&&LS.wP){ try{ await LS.wP; await new Promise(r=>setTimeout(r,0)); }catch(e){} } // the note reader was still loading: check this take once it's there
  if(T.f0==null||T.secs<1){ T.dead=true; if(T.started) LS.w.postMessage({cmd:'drop',id:T.id}); lsShow(); return; } // nothing (or under a second) came in
  T.state='saving'; LS.busy=T; lsShow();
  const meta=lsMeta(T);
  let bytes=null; try{ const r=T.enc?await T.enc.end():null; if(r){bytes=r.bytes; meta.mime=r.mime; meta.size=bytes.length;} }catch(e){ meta.encErr=String(e.message||e); }
  try{ if(T.started){ LS.w.postMessage({cmd:'end',id:T.id}); const r=await T.job; meta.cand=r.cand; meta.lvl=r.lvl; if(r.notes) meta.notes=r.notes; meta.an={ms:r.ms,backend:LS.backend}; }
    else meta.an={none:LS.wState==='error'?LS.wErr:'the note reader wasn’t ready'}; }catch(e){ meta.an={none:String(e.message||e)}; }
  if(meta.cand&&T.src!=='jam') meta.sum=lsSum(lsMatch(meta,meta.lat||null)); // a jam has nothing to match against
  try{ await lsPut(meta,bytes); await lsTidy(); }catch(e){ LS.inErr=`The take couldn’t be kept: ${e.message||e}`; }
  LS.busy=null; if(T.src==='jam'){ jmDone(meta); return; }
  if(T.src==='drill'?lsDrillOn()&&meta.skill===skillNow().id:gpOn()&&st.gp===g) lsView(meta.id,true); else lsShow();
}
// ---- matching what was heard to what the highway played (pure: the take's record in, a mark for every note out)
function lsMatch(meta,lat){
  const guess=lat==null?lsLatGuess(meta):null; if(guess!=null) lat=guess; // lat null = the input has none: the take's own offset
  const exp=meta.exp.map((x,i)=>({i,t:x[0],q:x[1],s:x[2],f:x[3],m:x[4],ch:x[5],d:x[6],fl:x[7],bt:x[8],p:x[9],u:x[10]})), off=(lat||0)+LS_BP_OFF;
  const gate=meta.lvl==null?-1e9:meta.lvl-LS_GATE, C=(meta.cand||[]).filter(c=>c[4]==null||c[4]>=gate).map((c,j)=>({j,m:c[0],t:c[1]-off,s:c[2]/100,k:c[3],used:false}));
  const secs=(meta.secs||0)*1000;
  const mk=exp.map(x=>({k:x.t<0||x.t>secs-30?'none':null,dt:0}));
  const chordOf={}; exp.forEach(x=>{ if(x.ch>1&&!(x.fl&1)){ const key=x.p+':'+x.q; (chordOf[key]=chordOf[key]||[]).push(x); } });
  const byM={}; C.forEach(c=>{ if(c.s>=LS_ON||c.k) (byM[c.m]=byM[c.m]||[]).push(c); }); // weak onsets (under LS_ON) are leakage from neighbours, not notes
  const pitchesOf=x=>x.bt?[x.m,x.m+x.bt]:[x.m]; // a bend counts if the struck or the bent-to pitch is heard
  const groups={}; exp.forEach(x=>{ if(mk[x.i].k||x.fl&1) return; pitchesOf(x).forEach((m,a)=>{ if(a&&byM[m]==null) return; (groups[m]=groups[m]||[]).push(x); }); });
  for(const m in groups){ // one-to-one in time order, per pitch: a small dynamic program, so no heard note counts twice
    const E=groups[m].sort((a,b)=>a.t-b.t), H=(byM[m]||[]).filter(c=>!c.used).sort((a,b)=>a.t-b.t); if(!H.length) continue;
    const win=E.map((x,i)=>{ const pv=i?x.t-E[i-1].t:1e9, nx=i<E.length-1?E[i+1].t-x.t:1e9, ch=x.ch>1;
      return [-Math.min(LS_WIN,pv/2-1),Math.min(LS_WIN+(ch?LS_STRUM:0),nx/2-1)]; });
    const memo=new Map(), MISS=1000, f=(i,j)=>{ if(i>=E.length) return [0]; const key=i*100003+j; if(memo.has(key)) return memo.get(key);
      while(j<H.length&&H[j].t-E[i].t<win[i][0]) j++;
      let best=[MISS+f(i+1,j)[0],'m'];
      for(let jj=j;jj<H.length&&H[jj].t-E[i].t<=win[i][1];jj++){ const c=H[jj]; if(c.used) continue; const cost=Math.abs(c.t-E[i].t)+(c.k?25:0)+(1-c.s)*10+f(i+1,jj+1)[0]; if(cost<best[0]) best=[cost,'h',jj]; }
      memo.set(key,best); return best; };
    let i=0, j=0; while(i<E.length){ const r=f(i,j); while(j<H.length&&H[j].t-E[i].t<win[i][0]) j++;
      if(r[1]==='h'){ const c=H[r[2]]; const x=E[i]; if(!mk[x.i].k||Math.abs(c.t-x.t)<Math.abs(mk[x.i].dt)){ if(mk[x.i].c) mk[x.i].c.used=false; mk[x.i]={k:'hit',dt:c.t-x.t,c}; c.used=true; } j=r[2]+1; }
      i++; }
  }
  for(const key in chordOf){ // a chord lands at its first note; the strum's spread isn't early or late
    const xs=chordOf[key], hit=xs.filter(x=>mk[x.i].k==='hit'); if(!hit.length) continue;
    const dt=Math.min(...hit.map(x=>mk[x.i].dt)); hit.forEach(x=>{mk[x.i].dt0=mk[x.i].dt; mk[x.i].dt=dt;});
    xs.forEach(x=>{ if(mk[x.i].k) return; const pc=x.m%12; if(xs.some(y=>y!==x&&y.m%12===pc&&mk[y.i].k==='hit')) mk[x.i]={k:'unsure',why:'the same note an octave away sounds in the chord'}; });
  }
  exp.forEach(x=>{ const M=mk[x.i]; if(M.k) return;
    if(x.fl&1){mk[x.i]={k:'unsure',why:'a dead note has no pitch'}; return;}
    const near=[x.m-1,x.m+1].flatMap(m=>byM[m]||[]).filter(c=>!c.used&&!c.k&&c.s>=LS_WRONG&&c.t-x.t>=-LS_WIN&&c.t-x.t<=LS_WIN), solo=x.ch<=1;
    const own=(byM[x.m]||[]).some(c=>Math.abs(c.t-x.t)<=LS_WIN); // a neighbour heard alongside the right note is the right note's slip, not a wrong one
    if(near.length&&!own&&solo){ const c=near.sort((a,b)=>Math.abs(a.t-x.t)-Math.abs(b.t-x.t))[0]; c.used=true; mk[x.i]={k:'wrong',dt:c.t-x.t,heard:c.m}; return; }
    if(x.fl&6) {mk[x.i]={k:'unsure',why:x.fl&2?'a ghost note is quiet':'a hammer-on, pull-off or slide isn’t picked'}; return;}
    mk[x.i]={k:'miss'}; });
  const raw=meta.cand||[]; exp.forEach(x=>{ const M=mk[x.i]; if(M.k!=='miss') return; // why: heard too far off in time, an octave off, too weakly, under the hiss gate, or not at all
    const near=(m,a,b,w)=>C.some(c=>!c.used&&c.m===m&&c.t-x.t>=a&&c.t-x.t<=b&&(w?c.s<LS_ON&&!c.k:c.s>=LS_ON||c.k));
    M.why=near(x.m,-400,400)?'off':near(x.m+12,-LS_WIN,LS_WIN)||near(x.m-12,-LS_WIN,LS_WIN)?'oct':near(x.m,-LS_WIN,LS_WIN,1)?'weak':raw.some(c=>c[0]===x.m&&Math.abs(c[1]-off-x.t)<=LS_WIN)?'quiet':'none'; });
  exp.forEach(x=>{ const M=mk[x.i]; if(M.k==='hit') M.k=Math.abs(M.dt)<=LS_OK?'ok':M.dt<0?'early':'late'; });
  // extra notes: strong onsets nothing explains (not an overtone, a neighbour or a re-strike of a note that's ringing)
  const ring=exp.filter(x=>!(x.fl&1)), X=[];
  C.forEach(c=>{ if(c.used||c.k||c.s<LS_XTRA) return; if(c.t<0||c.t>secs) return;
    if(c.m<28||c.m>92) return; // past a guitar's range: an artefact
    const why=ring.some(x=>c.t>=x.t-LS_WIN&&c.t<=x.t+Math.max(x.d,2000)&&[0,12,19,24,28,31,36,-12,1,-1,2,-2,x.bt].includes(c.m-x.m)); if(!why) X.push({t:c.t,m:c.m,s:c.s}); }); // a string rings on past its written length
  const HARM=[12,19,24,28,31,36], src=exp.filter(x=>mk[x.i].k==='wrong').map(x=>({t:x.t+mk[x.i].dt,m:mk[x.i].heard})), keep=[]; // an extra or wrong note's own overtones aren't more extras
  X.sort((a,b)=>a.m-b.m).forEach(c=>{ if(![...src,...keep].some(y=>Math.abs(y.t-c.t)<60&&HARM.includes(c.m-y.m))) keep.push(c); }); X.length=0; X.push(...keep.sort((a,b)=>a.t-b.t));
  // bars: by the plan's rules, each pass of each bar
  const bars={}; exp.forEach(x=>{ const M=mk[x.i]; if(M.k==='none') return; const key=x.p+':'+x.u, B=bars[key]=bars[key]||{p:x.p,u:x.u,n:0,ok:0,miss:0,wrong:0,unsure:0,off:[]};
    if(M.k==='unsure'){B.unsure++; return;} B.n++; if(M.k==='miss') B.miss++; else if(M.k==='wrong') B.wrong++; else {B.ok++; B.off.push(Math.abs(M.dt));} });
  Object.values(bars).forEach(B=>{ if(!B.n){B.grade=''; return;} const bad=B.miss+B.wrong, over=x=>B.off.filter(d=>d>x).length;
    B.grade=!bad&&over(LS_OK)<=1&&!over(50)?'clean':bad<=1&&!over(60)?'mostly':'notyet'; });
  return {mk,exp,X,bars,guess,lat:lat||0};
}
function lsSum(R,pass){ // counts for the whole take, or one pass of it
  const xs=R.exp.filter(x=>pass==null||x.p===pass), c={total:0,heard:0,ok:0,early:0,late:0,miss:0,wrong:0,unsure:0,none:0,extra:0};
  xs.forEach(x=>{ const k=R.mk[x.i].k; c[k==='none'?'none':k]++; if(k!=='none'&&k!=='unsure') c.total++; if(['ok','early','late'].includes(k)) c.heard++; });
  c.extra=R.X.filter(x=>pass==null||lsPassAt(R,x.t)===pass).length;
  const B=Object.values(R.bars).filter(b=>b.grade&&(pass==null||b.p===pass)), nb=B.filter(b=>b.grade==='notyet').length;
  c.bars=B.length; c.sug=!B.length?'':B.every(b=>b.grade==='clean')?'clean':nb>B.length/4?'notyet':'mostly';
  c.passes=Math.max(0,...R.exp.map(x=>x.p));
  c.why={}; xs.forEach(x=>{ const M=R.mk[x.i]; if(M.k==='miss'&&M.why) c.why[M.why]=(c.why[M.why]||0)+1; }); if(R.guess!=null) c.guess=R.guess; return c; }
function lsPassAt(R,t){ let p=1; for(const x of R.exp){ if(x.t>t) break; p=x.p; } return p; }
const lsSumText=c=>!c?'':!c.total?'No notes to check in this take.':`Heard ${c.heard} of ${c.total}${c.early?` · ${c.early} early`:''}${c.late?` · ${c.late} late`:''}${c.miss?` · ${c.miss} missed${lsWhyText(c)}`:''}${c.wrong?` · ${c.wrong} wrong`:''}${c.guess!=null?` · latency ${c.guess} ms, guessed from this take`:''}`;
const LS_WHY=[['off','heard over '+LS_WIN+' ms off'],['oct','heard an octave off'],['weak','heard faintly'],['quiet','lost in the hiss'],['none','not heard']];
const lsWhyText=c=>{ const w=c&&c.why||{}, ps=LS_WHY.filter(([k])=>w[k]).map(([k,t])=>`${w[k]} ${t}`); return ps.length?` (${ps.join(', ')})`:''; };
// ---- timing: how early or late the heard notes landed against the click, latency already taken off (ms, + = late). A chord counts once, at its first string.
function lsTiming(R){
  const seen=new Set(), N=[];
  R.exp.forEach(x=>{ const M=R.mk[x.i]; if(!['ok','early','late'].includes(M.k)) return; const key=x.ch>1?x.p+':'+x.q:'n'+x.i; if(seen.has(key)) return; seen.add(key);
    N.push({t:x.t,q:x.q,p:x.p,u:x.u,dt:M.dt,ch:x.ch>1}); });
  if(!N.length) return null; N.sort((a,b)=>a.t-b.t);
  const sum=a=>{ const n=a.length, m=a.reduce((s,v)=>s+v,0)/n, sd=Math.sqrt(a.reduce((s,v)=>s+(v-m)*(v-m),0)/n), ab=a.map(Math.abs).sort((x,y)=>x-y);
    return {n,mean:Math.round(m),sd:Math.round(sd),med:Math.round(ab[(n-1)>>1]),early:a.filter(v=>v<-LS_OK).length,late:a.filter(v=>v>LS_OK).length}; };
  const by=f=>{ const o=new Map(); N.forEach(z=>{ const k=f(z); if(!o.has(k)) o.set(k,[]); o.get(k).push(z); }); return [...o].map(([k,zs])=>({k,zs,...sum(zs.map(z=>z.dt))})).sort((a,b)=>a.k-b.k); };
  const all=sum(N.map(z=>z.dt)), span=N[N.length-1].t-N[0].t;
  let drift=null; if(N.length>=8&&span>=8000){ const n=N.length, mt=N.reduce((s,z)=>s+z.t,0)/n, md=N.reduce((s,z)=>s+z.dt,0)/n;
    let sxy=0, sxx=0; N.forEach(z=>{ sxy+=(z.t-mt)*(z.dt-md); sxx+=(z.t-mt)*(z.t-mt); });
    const k=Math.max(3,Math.floor(n/3)), m=a=>Math.round(a.reduce((s,z)=>s+z.dt,0)/a.length);
    drift={first:m(N.slice(0,k)),last:m(N.slice(-k)),perMin:Math.round(sxy/sxx*60000),secs:Math.round(span/1000)}; }
  const worst=N.filter(z=>Math.abs(z.dt)>LS_OK).sort((a,b)=>Math.abs(b.dt)-Math.abs(a.dt)).slice(0,6);
  return {...all,N,passes:by(z=>z.p),bars:by(z=>z.u),drift,worst};
}
// ---- the latency check: 16 clicks at 80 bpm, a muted strum on each; the median gap is what the input and output add
const lsLat=()=>lsLatOf(lsInKey()); // measured, or set by hand in Settings
function lsOnsets(pcm,rate){ // attacks in a recording, in seconds: the high-passed level jumping well above what was there just before
  const hop=Math.round(rate*0.002), n=Math.floor(pcm.length/hop), E=new Float32Array(n); let prev=0;
  for(let k=0;k<n;k++){ let s=0; for(let i=k*hop;i<(k+1)*hop;i++){ const d=pcm[i]-prev; prev=pcm[i]; s+=d*d; } E[k]=Math.sqrt(s/hop); }
  const sorted=Float32Array.from(E).sort(), floor=sorted[Math.floor(n*0.3)]||0, peak=sorted[n-1]||0, th=Math.max(floor*6,peak*0.12,1e-4), out=[];
  let last=-1e9; for(let k=8;k<n;k++){ if(E[k]<th) continue; let bg=0; for(let i=k-8;i<k-2;i++) bg=Math.max(bg,E[i]); if(E[k]<bg*3||k-last<40) continue;
    let s0=k*hop; const thr=th*0.5; for(let i=Math.max(1,(k-2)*hop);i<(k+1)*hop;i++){ if(Math.abs(pcm[i]-pcm[i-1])>=thr){s0=i; break;} } out.push(s0/rate); last=k; }
  return out; }
async function lsLatCheck(){
  if(LS.cal&&LS.cal.on) return; let r; try{ r=await lsOpen(); }catch(e){ return; }
  const bpm=80, spb=60/bpm, n=16, t0=ac.currentTime+0.4, clicks=[];
  for(let k=0;k<n+4;k++){ const t=t0+k*spb; click(t,k%4?1175:1760,k<4?0.25:0.4); if(k>=4) clicks.push(t); } // a bar to count in, then 16 to strum on
  LS.cal={on:true,blocks:[],clicks,end:t0+(n+4)*spb+0.4,res:null}; r.node.port.postMessage({ch:['L','R','B'].indexOf(lsCh()),on:true}); lsShow();
  const tick=()=>{ if(!LS.cal||!LS.cal.on) return; if(ac.currentTime<LS.cal.end){ LS.cal.left=Math.max(0,Math.ceil(n-(ac.currentTime-clicks[0])/spb)); lsShow(); setTimeout(tick,250); return; }
    if(!LS.take) r.node.port.postMessage({on:false}); setTimeout(()=>{ LS.cal.on=false; LS.cal.res=lsLatFrom(LS.cal.blocks,LS.cal.clicks,ac.sampleRate);
      if(LS.cal.res.ok){ saved.lsLat=saved.lsLat||{}; saved.lsLat[lsInKey()]={ms:LS.cal.res.ms,sd:LS.cal.res.sd,n:LS.cal.res.n,offs:LS.cal.res.offs,at:now(),outL:Math.round((ac.outputLatency||0)*1000),baseL:Math.round((ac.baseLatency||0)*1000)}; save(); }
      LS.cal.blocks=[]; if(LS.cal.res.ok) lsRemarkSoon(lsInKey()); lsShow(); },80); };
  tick();
}
function lsLatFrom(blocks,clicks,rate){ // the recorded blocks and the clicks' audio times → {ok, ms, sd, n}
  if(!blocks.length) return {ok:false,why:'Nothing came in from the input.'};
  const f0=blocks[0].f0, len=blocks[blocks.length-1].f0+blocks[blocks.length-1].pcm.length-f0, pcm=new Float32Array(len);
  blocks.forEach(b=>pcm.set(b.pcm,b.f0-f0)); const on=lsOnsets(pcm,rate).map(s=>s+f0/rate);
  const offs=clicks.map(c=>{ let best=null; on.forEach(t=>{ const d=t-c; if(d>-0.1&&d<0.35&&(best==null||Math.abs(d)<Math.abs(best))) best=d; }); return best; }).filter(d=>d!=null).map(d=>d*1000);
  if(offs.length<8) return {ok:false,n:offs.length,why:`Heard ${offs.length} of 16 strums. Check the input and channel (the level should move when you strum), then try again.`};
  const med=a=>{const s=a.slice().sort((x,y)=>x-y), m=s.length>>1; return s.length%2?s[m]:(s[m-1]+s[m])/2;};
  let m=med(offs); const keep=offs.filter(d=>Math.abs(d-m)<=60); m=med(keep); const sd=Math.round(1.4826*med(keep.map(d=>Math.abs(d-m))));
  return {ok:true,ms:Math.round(m),sd,n:keep.length,offs:keep.map(Math.round)};
}
// ---- reviewing a take: marks on the highway and the tab, a result per bar, play it back against the highway
async function lsView(id,fresh){ // id null hides the marks
  if(!id){ LS.view=null; LS.R=null; lsShow(); return; }
  const m=LS.metas.find(x=>x.id===id)||(await lsLoad()).find(x=>x.id===id); if(!m){LS.view=null; lsShow(); return;}
  LS.view=m; LS.R=m.cand&&m.src!=='jam'?lsMatch(m,m.lat||lsLat()||null):null; if(LS.R) m.sum=lsSum(LS.R); // a take recorded before the latency was checked uses today's LS.pass=LS.R?Math.max(1,...m.exp.map(x=>x[9])):0;
  if(LS.R&&fresh){ const full=lsFullPass(m); if(full) LS.pass=full; } // the last whole pass
  lsShow(); if(gpOn()) gpDraw(); if(lsDrillOn()) lsTabMarksD(); if(dhOn()) dhDraw();
}
function lsFullPass(m){ const ps=[...new Set(m.exp.map(x=>x[9]))]; return ps.length>1?ps[ps.length-2]:ps[0]||1; }
const lsHere=()=>{ const m=LS.view, g=st.gp; if(m&&m.src==='drill') return lsDrillOn()&&m.skill===skillNow().id; if(m&&m.src==='jam') return !!(g&&g.jam===m.id); return !!(m&&g&&g.song&&(m.fid?m.fid===g.fid:m.tab&&g.tab&&m.file===g.name)&&m.ti===g.ti&&(m.acc||'')===(g.acc||'')); };
const LS_COL={ok:'#2F9E6B',early:'#4C8FD6',late:'#E07B39',miss:'#D1495B',wrong:'#D1495B',extra:'#9aa0a0'};
function lsMarks(x,o){ // on the highway: a ring in the result's color around each note of the pass shown; a missed note's ring is dashed
  if(!lsHere()||!LS.R) return; const R=LS.R, P=LS.pass, g=st.gp;
  const at=new Map(); R.exp.forEach(e=>{ if(e.p===P) at.set(Math.round(e.q*1000)+':'+e.s,e); });
  x.save(); x.textAlign='center'; x.textBaseline='alphabetic';
  for(const e of o.vis) for(const n of e.notes){ if(n.tie) continue; const E=at.get(Math.round(e.q0*1000)+':'+n.s); if(!E) continue; const M=R.mk[E.i]; if(!M||M.k==='none'||M.k==='unsure') continue;
    const cx=o.X(e.q0), yy=o.y(n.s), r=o.R+4, col=LS_COL[M.k]; x.lineWidth=3; x.strokeStyle=col;
    if(M.k==='miss'||M.k==='wrong') x.setLineDash([4,3]); x.beginPath(); x.arc(cx,yy,r,0,7); x.stroke(); x.setLineDash([]);
    if(M.k==='early'||M.k==='late'){ const px=Math.max(-o.R*2.5,Math.min(o.R*2.5,M.dt/1000*gpRate(e.q0)*o.PX)); x.beginPath(); x.moveTo(cx,yy+r); x.lineTo(cx+px,yy+r); x.stroke();
      if(o.PX>40){x.fillStyle=col; x.font='700 10.5px Sora,system-ui,sans-serif'; x.fillText((M.dt>0?'+':'')+Math.round(M.dt),cx,yy-r-3);} }
    if(M.k==='wrong'&&o.PX>40){x.fillStyle=col; x.font='700 10.5px Sora,system-ui,sans-serif'; x.fillText(`heard ${noteName(M.heard%12)}`,cx,yy-r-3);} }
  const qAt=t=>lsQAt(LS.view,t);
  for(const X of R.X){ if(lsPassAt(R,X.t)!==P) continue; const q=qAt(X.t); if(q==null||q<o.q0||q>o.q1) continue; // extra notes: a faint dot on the string nearest one that can play it
    const tr=gpTr(), S=tr.tuning.length; let s=1, bf=99; for(let k=1;k<=S;k++){ const f=X.m-(tr.tuning[k-1]+tr.capo+(tr.shift||0)); if(f>=0&&f<=22&&f<bf){bf=f; s=k;} }
    x.globalAlpha=.75; x.fillStyle=LS_COL.extra; x.beginPath(); x.arc(o.X(q),o.y(s),Math.max(3,o.R*.55),0,7); x.fill(); x.globalAlpha=1; }
  for(const k in R.bars){ const B=R.bars[k]; if(B.p!==P||!B.grade) continue; const b=g.bars[B.u]; if(!b) continue; const bx=o.X(b.q0); if(bx>o.W||o.X(b.q1)<0) continue; // each bar's result, at its foot
    const t=B.grade==='clean'?'Clean':B.grade==='mostly'?'Mostly':'Not yet', col=B.grade==='clean'?LS_COL.ok:B.grade==='mostly'?'#E9A93A':LS_COL.miss;
    x.font='700 11px Sora,system-ui,sans-serif'; x.textAlign='left'; const w=x.measureText(t).width; x.fillStyle='rgba(20,12,8,.78)'; x.fillRect(bx+4,o.H-17,w+10,15); x.fillStyle=col; x.fillText(t,bx+9,o.H-6); }
  x.restore();
}
function lsTabMark(x,q,n,Xi,ty,L){ // in the tab under the highway: the same colors, around the fret number
  if(!lsHere()||!LS.R) return; const R=LS.R; if(!LS.tabAt||LS.tabAt.R!==R||LS.tabAt.p!==LS.pass){ const m=new Map(); R.exp.forEach(e=>{ if(e.p===LS.pass) m.set(Math.round(e.q*1000)+':'+e.s,e); }); LS.tabAt={R,p:LS.pass,m}; }
  const E=LS.tabAt.m.get(Math.round(q*1000)+':'+n.s); if(!E) return; const M=R.mk[E.i]; if(!M||M.k==='none'||M.k==='unsure') return;
  x.save(); x.strokeStyle=LS_COL[M.k]; x.lineWidth=2; if(M.k==='miss'||M.k==='wrong') x.setLineDash([3,2]); x.beginPath(); x.arc(Xi,ty,L*1.05,0,7); x.stroke(); x.restore();
}
function lsQAt(m,t){ const M=m.map; if(!M||!M.length) return null; let lo=0, hi=M.length-1; if(t<=M[0][0]) return M[0][1];
  while(hi-lo>1){ const mid=(lo+hi)>>1; if(M[mid][0]<=t) lo=mid; else hi=mid; } const a=M[lo], b=M[hi];
  if(b[1]<a[1]||b[2]!==a[2]||t>=b[0]) return t>=b[0]?b[1]:a[1]; return a[1]+(b[1]-a[1])*(t-a[0])/Math.max(1,b[0]-a[0]); }
async function lsSaveTake(id){ // one JSON file: the take's record (notes expected, what was heard) and its audio, base64
  const m=LS.metas.find(x=>x.id===id); if(!m) return; let b=null; try{ b=await lsAudio(id); }catch(e){}
  let s=''; if(b) for(let i=0;i<b.length;i+=0x8000) s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));
  const blob=new Blob([JSON.stringify({fretmapTake:1,meta:m,mime:m.mime||null,audio:b?btoa(s):null})],{type:'application/json'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=`fretmap-take-${new Date(m.at).toISOString().slice(0,16).replace(/[:T]/g,'-')}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }
async function lsPlayTake(id){ // the take, with the highway following it; You ◐ File fades in the track's notes as fretmap plays them
  if(LS.pb){ const same=LS.pb.id===id; lsPbStop(); if(same) return; }
  const m=LS.metas.find(x=>x.id===id); if(!m) return; ensureAC(); if(st.gp&&st.gp.playing) gpPause(); if(st.playing) pauseMet();
  let buf=LS.dec&&LS.dec.id===id?LS.dec.buf:null;
  if(!buf){ try{ const bytes=await lsAudio(id); buf=await ac.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)); LS.dec={id,buf}; }catch(e){ LS.inErr='This take couldn’t be played back.'; lsShow(); return; } }
  if(LS.view!==m) await lsView(id);
  const mix=lsMix(), you=ac.createGain(), file=ac.createGain(); you.gain.value=Math.min(1,(100-mix)/50); file.gain.value=Math.min(1,mix/50); you.connect(ac.destination); file.connect(ac.destination);
  const src=ac.createBufferSource(); src.buffer=buf; src.connect(you); const t0=ac.currentTime+0.12; src.start(t0);
  LS.pb={id,src,you,file,t0,dur:buf.duration,qi:0,timer:setInterval(lsPbQueue,40)}; src.onended=()=>{ if(LS.pb&&LS.pb.src===src) lsPbStop(); };
  lsPbQueue(); lsPbFrame(); lsShow();
}
function lsPbQueue(){ const P=LS.pb, m=P&&LS.metas.find(x=>x.id===P.id); if(!m) return; const until=(ac.currentTime-P.t0+0.2)*1000;
  while(P.qi<m.exp.length&&m.exp[P.qi][0]<=until){ const e=m.exp[P.qi++]; if(e[7]&1) continue; const t=P.t0+e[0]/1000; if(t<ac.currentTime) continue; lsPluck(e[4],t,Math.min(3,e[6]/1000),P.file); } }
function lsPluck(midi,t,dur,dest){ try{ const f=440*Math.pow(2,(midi-69)/12), o=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter(); o.type='triangle'; o.frequency.setValueAtTime(f,t);
  lp.type='lowpass'; lp.frequency.setValueAtTime(3000,t); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.25,t+0.006); g.gain.exponentialRampToValueAtTime(0.0001,t+Math.max(0.15,dur));
  o.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o.stop(t+Math.max(0.15,dur)+0.05); }catch(e){} }
function lsPbFrame(){ const P=LS.pb; if(!P) return; const m=LS.view, g=st.gp; const t=(ac.currentTime-P.t0)*1000;
  if(m&&g&&m.src!=='drill'&&lsHere()){ const q=lsQAt(m,t); if(q!=null){ g.cur=Math.max(0,Math.min(g.total,q)); g.win=gpWinFor(g.cur,g.win); } const R=LS.R; if(R){ const p=lsPassAt(R,t); if(p!==LS.pass){LS.pass=p; lsShowBar();} } gpDraw(); }
  else if(m&&m.src==='drill'&&lsHere()&&LS.R){ const p=lsPassAt(LS.R,t); if(p!==LS.pass){LS.pass=p; lsShowBar();} if(dhOn()){ st.dhPbQ=lsQAt(m,t); dhDraw(); } }
  const el=document.getElementById('lsPbT'); if(el) el.textContent=minSec(Math.max(0,t/1000));
  P.raf=requestAnimationFrame(lsPbFrame); }
function lsPbStop(){ const P=LS.pb; if(!P) return; LS.pb=null; st.dhPbQ=null; clearInterval(P.timer); cancelAnimationFrame(P.raf); try{P.src.onended=null; P.src.stop();}catch(e){} try{P.you.disconnect(); P.file.disconnect();}catch(e){} lsShow(); }
const lsMix=()=>saved.lsMix==null?25:+saved.lsMix;
function lsMixSet(v){ saved.lsMix=+v; const P=LS.pb; if(P){P.you.gain.value=Math.min(1,(100-v)/50); P.file.gain.value=Math.min(1,v/50);} }
// ---- what you see: the Listen fold in the highway's left panel, the take's line in the play bar, the suggestion
function lsStatus(){ // the note reader's state, in words
  if(LS.wState==='ready') return `Ready${LS.backend?` (${LS.backend==='wasm'?'WebAssembly':LS.backend})`:''}. Runs in this browser.`;
  if(LS.wState==='loading') return `Getting the note reader: ${LS.wPct}% of about 2.4 MB, once.`;
  if(LS.wState==='error') return `The note reader didn’t load: ${LS.wErr}. Takes are still recorded; they’ll be checked when it loads.`;
  return 'Basic Pitch (2.4 MB with what runs it) loads the first time you record, then works offline.'; }
function lsTakesHere(){ if(lsDrillOn()){ const k=skillNow().id; return LS.metas.filter(m=>m.src==='drill'&&m.skill===k).sort((a,b)=>a.at-b.at); } const g=st.gp; if(!g) return []; const k=gpSkill().id; return LS.metas.filter(m=>m.skill===k).sort((a,b)=>a.at-b.at); }
function lsPanelHTML(){
  const g=st.gp, DR=lsDrillOn(); if(!g&&!DR) return ''; const on=!!saved.lsRec, can=lsCan();
  if(on&&can&&!LS.rec&&!LS.tried){ LS.tried=true; setTimeout(()=>{ lsOpen().catch(()=>{}); lsWorker().catch(()=>{}); },0); } // Record takes was left on: the input (for the level) and the note reader, once a visit
  const devs=LS.devs||[], L=saved.lsLat&&saved.lsLat[lsInKey()], cal=LS.cal;
  const pick=saved.lsIn||{}, opts=devs.length?devs.map((d,i)=>`<option value="${esc(d.deviceId)}"${d.deviceId===pick.id||!pick.id&&d.deviceId==='default'?' selected':''}>${esc(d.label||`Input ${i+1}`)}</option>`).join(''):`<option value="">${esc(pick.label||'Default input')}</option>`;
  const lvl=LS.lvl||[0,0], bar=(i,lab)=>`<span class="lsm${['L','R','B'].indexOf(lsCh())===i||lsCh()==='B'?' on':''}"><small>${lab}</small><i id="lsLv${i}" style="--v:${lsLvV(lvl[i]).toFixed(3)}"></i></span>`;
  const latT=cal&&cal.on?`Strum (muted) on each click: ${cal.left==null?16:cal.left} to go.`:cal&&cal.res&&!cal.res.ok?cal.res.why:L?`${L.ms} ms, steady to ±${L.sd} ms · checked ${new Date(L.at).toDateString()===new Date().toDateString()?'today':new Date(L.at).toLocaleDateString()}`:'Not checked yet: marks need it.';
  const takes=lsTakesHere(), shown=takes.slice(-6).reverse(), mb=x=>x>=1048576?`${(x/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(x/1024))} KB`;
  const row=m=>{ const i=takes.indexOf(m)+1, s=m.sum, sug=s&&s.sug, pl=LS.pb&&LS.pb.id===m.id, del=LS.del===m.id;
    return `<div class="lstake${LS.view===m?' on':''}"><button class="icon sm" data-act="gplsplay" data-id="${m.id}" aria-label="${pl?'Stop':'Play'} take ${i}" data-tip="${pl?'Stop playing this take.':'Play this take back, with the highway following it.'}">${pl?'❚❚':'▶'}</button>
      <button class="lstx" data-act="gplsview" data-id="${m.id}" data-tip="${LS.view===m?'Hide this take’s marks.':'Show this take’s marks on the highway and the tab.'}"><b>Take ${i} · ${m.src==='drill'?m.bpm+' bpm':m.pct+'%'} · ${minSec(m.secs)}</b><small>${m.cand?esc(lsSumText(s)):m.an&&m.an.none?`Not checked: ${esc(m.an.none)}`:'Not checked'}</small></button>
      ${sug?`<span class="lspill ${sug}">${RESULTS.find(r=>r[0]===sug)[1]}</span>`:''}
      <button class="icon sm${m.star?' star':''}" data-act="gplsstar" data-id="${m.id}" aria-pressed="${!!m.star}" aria-label="Keep take ${i}" data-tip="${m.star?'Kept: never cleared to make room. Click to unstar.':'Keep this take: starred takes are never cleared to make room.'}">${m.star?'★':'☆'}</button>
      <button class="${del?'btn danger sm':'icon sm'}" data-act="gplsdel" data-id="${m.id}" aria-label="Delete take ${i}" data-tip="${del?'Delete this take for good.':'Delete this take. Click again to confirm.'}">${del?'Delete':'✕'}</button></div>`; };
  const where=DR?(loopOn()?'this loop of the drill':'this drill'):g.loop?`bars ${g.bars[g.loop[0]].bi+1}–${g.bars[g.loop[1]].bi+1}`:'the whole song';
  const body=(!can?`<p class="hint">This browser can’t record from an input. Chrome or Edge can.</p>`:`
    <div class="gprow"><span class="blab">Record takes</span><button class="chip" data-act="gplsrec" aria-pressed="${on}" data-tip="${on?'Recording each Play: click to stop recording takes.':DR?'Record your guitar every time you press Play here, then check each take against the notes Drill plays. Audio stays in this browser.':'Record your guitar every time you press Play here, then check each take against the file. Audio stays in this browser.'}">${on?'On':'Off'}</button>${LS.take?'<span class="lsrec"><i></i>Recording</span>':''}</div>
    ${on?`<div class="gprow lsline"><span class="blab">Input</span><span class="sval">${esc((LS.rec&&LS.rec.label)||(saved.lsIn&&saved.lsIn.label)||'Default')} · ${esc(lsChText())} · ${lsGainText()} · ${lsLat()} ms</span><button class="chip" data-act="gplsset" data-tip="The input, its channel, input gain, the signal monitor and latency are in Settings › Audio input.">Settings ›</button></div>
    <div class="gprow lslv"><span class="blab">Level</span>${lsMono()?bar(0,'M'):bar(0,'L')+bar(1,'R')}</div>
    ${LS.inErr?`<p class="gperr" role="alert">${esc(LS.inErr)}</p>`:''}
    ${saved.lsLat&&saved.lsLat[lsInKey()]?'':'<p class="hint">Latency isn’t checked for this input yet: each take guesses it from your playing until you check it (Settings ›).</p>'}`:''}`)+`
    ${takes.length?`<p class="st-lab">Takes of ${esc(where)}</p>${shown.map(row).join('')}${takes.length>6?`<p class="hint">And ${takes.length-6} older.</p>`:''}`:on?`<p class="hint">Press Play: each run is recorded and checked when you stop.</p>`:''}
    ${LS.metas.length?`<p class="hint">${mb(LS.used)} of takes in this browser. The newest ${LS_KEEP} of each loop and starred ones are kept, up to ${(saved.lsCap||LS_CAP_MB)/1024} GB. Audio never leaves this computer.</p>`:''}`;
  return `<div id="lspanel">${fold('listen','Listen',body)}</div>`;
}
function lsBarHTML(){ // in the play bar: recording, checking, or the take on show with its counts, pass and playback
  const g=st.gp, DR=lsDrillOn(); if(!g&&!DR) return '';
  if(LS.take&&(DR?LS.take.src==='drill':LS.take.g===g)) return `<span class="lsbar" id="lsbar"><span class="lsrec"><i></i>Recording take</span></span>`;
  if(LS.busy) return `<span class="lsbar" id="lsbar"><span class="hint">Checking the take…</span></span>`;
  const m=LS.view; if(!m||!lsHere()) return '<span id="lsbar"></span>'; if(m.src==='jam') return jmBarHTML(m);
  const takes=lsTakesHere(), i=takes.indexOf(m)+1, R=LS.R, ps=R?Math.max(...m.exp.map(x=>x[9]),1):0, c=R&&lsSum(R,LS.pass), pl=LS.pb&&LS.pb.id===m.id;
  return `<span class="lsbar" id="lsbar"><button class="chip" data-act="gplsplay" data-id="${m.id}" data-tip="${pl?'Stop playing the take.':'Play the take back with the highway following it. You ◐ File mixes in the track’s notes.'}">${pl?'❚❚ Stop take':'▶ Play take'}</button>${pl?'<span class="rtime" id="lsPbT">0:00</span>':''}
    <label class="lsmix"><small>You</small><input type="range" id="gpLsMix" min="0" max="100" step="5" value="${lsMix()}" aria-label="You or the file" data-tip="Fade between your take (left) and the track’s notes as fretmap plays them (right): ${lsMix()}% file."><small>File</small></label>
    <span class="lshd" data-tip="${m.lvl!=null?`The note reader heard this take at ${m.lvl} dB (loud parts), peak ${m.peak}.`:'Take on show.'}"><b>Take ${i||''}</b>${ps>1?` <button class="icon sm" data-act="gplspass" data-v="-1" aria-label="Pass before" data-tip="Show the marks of the pass before."${LS.pass<=1?' disabled':''}>‹</button><span>pass ${LS.pass} of ${ps}</span><button class="icon sm" data-act="gplspass" data-v="1" aria-label="Pass after" data-tip="Show the marks of the next pass."${LS.pass>=ps?' disabled':''}>›</button>`:''}
    · ${R?esc(lsSumText(c))+(c.extra?` · ${c.extra} extra`:''):esc(m.an&&m.an.none?`not checked: ${m.an.none}`:'not checked')}</span>
    <button class="icon sm" data-act="gplssave" data-id="${m.id}" aria-label="Save take for checking" data-tip="Download this take (audio and what the note reader heard) as one file, to check the note reader with.">⤓</button>
    <button class="icon sm" data-act="gplsview" data-id="" aria-label="Hide the marks" data-tip="Hide the take’s marks.">✕</button></span>`;
}
function lsSug(r){ // the result fretmap would give the stretch, when the take on show is this stretch's
  const m=LS.view; if(!m||!m.sum||!lsHere()||!r) return ''; const ids=[r.prev&&r.prev.id,r.e&&r.e.id].filter(Boolean);
  return (m.eids||[]).some(id=>ids.includes(id))||!m.eids.length&&m.skill===gpSkill().id?m.sum.sug:''; }
function lsShow(){ // redraw just the Listen parts (and Settings › Audio input)
  jmBtn();
  if(st.setOn&&setSec()==='audio'){ setInRefresh(); setLatSync(); if(document.getElementById('setMon')&&!!document.querySelector('#setMon .slive.on')!==!!LS.rec) setMonRefresh(); }
  if(!(gpOn()&&gpView())&&!lsDrillOn()) return; const p=document.getElementById('lspanel'); if(p) p.outerHTML=lsPanelHTML(); lsShowBar(); }
function lsShowBar(){ const b=document.getElementById('lsbar'); if(b) b.outerHTML=lsBarHTML(); renderGpPass(); if(lsDrillOn()){ const r=document.getElementById('runres'); if(r){const f=noteFocus(); r.outerHTML=cleanChip(); noteRefocus(f);} lsTabMarksD(); } }
const lsLvV=pk=>Math.max(0,Math.min(1,(20*Math.log10((pk||0)+1e-9)+54)/54)); // the level meter: −54 dB to 0 dB (the red end is the last 5 dB before clipping)
function lsMeter(){ for(let i=0;i<2;i++){ const el=document.getElementById('lsLv'+i); if(el) el.style.setProperty('--v',lsLvV(LS.lvl[i]).toFixed(3)); } }
async function lsRecSet(on){
  saved.lsRec=on; save();
  if(on){ try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){} LS.inErr=''; lsShow(); try{ await lsOpen(); }catch(e){} lsWorker().catch(()=>{}); }
  else { lsClose(); }
  lsShow();
}
function lsAct(act,b){
  const id=b.dataset.id;
  switch(act){
    case 'gplsrec': lsRecSet(!saved.lsRec); return true;
    case 'gplsset': setOpen('audio'); return true;
    case 'gplsview': lsView(id&&(!LS.view||LS.view.id!==id)?id:null,true); return true;
    case 'gplsplay': lsPlayTake(id); return true;
    case 'gplssave': lsSaveTake(id); return true;
    case 'gplspass': { const ps=LS.R?Math.max(...LS.view.exp.map(x=>x[9])):1; LS.pass=Math.max(1,Math.min(ps,LS.pass+(+b.dataset.v))); lsShowBar(); gpDraw(); if(dhOn()) dhDraw(); return true; }
    case 'gplsstar': { const m=LS.metas.find(x=>x.id===id); if(m){m.star=!m.star; lsPut(m).then(lsShow);} return true; }
    case 'gplsdel': if(LS.del!==id){LS.del=id; lsShow(); return true;} LS.del=null; if(LS.view&&LS.view.id===id) lsView(null); if(LS.pb&&LS.pb.id===id) lsPbStop(); lsDel([id]).then(lsLoad).then(()=>{lsShow(); if(st.mode==='practice') render();}); return true;
    case 'gplsopen': lsOpenTake(id); return true;
  }
  return false;
}
async function lsOpenTake(id){ // ▶ beside a run in the history: its file on the highway, its loop, its marks, playing
  const m=LS.metas.find(x=>x.id===id); if(!m) return;
  if(m.src==='drill'){ if(st.mode!=='drill') setMode('drill'); lsPlayTake(id); return; } // a Drill run: its audio, with its marks when Drill has that setup
  if(!(gpOn()&&st.gp.fid===m.fid)){ const sid=m.fid&&gpSongOf(m.fid); if(!sid||!await gpOpenSong(sid)) return; }
  if(st.mode!=='drill') setMode('drill');
  const g=st.gp; if(g.ti!==m.ti){ g.ti=m.ti; gpStop(); gpBuild(); }
  if(m.loop&&g.bars[m.loop[1]]){ g.loop=m.loop.slice(); if(m.lq) g.loopQ={a:m.lq.a,b:m.lq.b,of:g.loop}; gpSeek(gpStart()); }
  render(); await lsView(id,true); lsPlayTake(id);
}
document.addEventListener('change',e=>{
  if(e.target.id==='gpLsIn'){ const d=(LS.devs||[]).find(d=>d.deviceId===e.target.value); saved.lsIn={id:e.target.value,label:d?d.label:''}; save(); lsClose(); LS.inErr=''; if(saved.lsRec) lsOpen().catch(()=>{}); lsShow(); }
  if(e.target.id==='gpLsCh'){ saved.lsCh=e.target.value; save(); if(LS.rec) LS.rec.node.port.postMessage({ch:['L','R','B'].indexOf(lsCh())}); lsShow(); }
  if(e.target.id==='gpLsMix'){ lsMixSet(e.target.value); save(); lsShowBar(); }
});
document.addEventListener('input',e=>{ if(e.target.id==='gpLsMix') lsMixSet(e.target.value); });
lsLoad().then(()=>{ if(LS.metas.length) render(); });

// ---------- Jam (Evan, 2026-12-16): free play with no file and no click, recorded with Jam at the top, read into notes, a grid,
// a key, chords and frets, shown on the highway as a tab-like song (st.gp.tab and st.gp.jam = the take's id), sent to the tutor
// only with Send to tutor, kept as a tab exercise. Plan: https://claude.ai/artifact/DL1y8eVkub94pg8eW6PwFu. Coupling: lsAnalyzer's
// notes (r.notes → meta.notes), lsEnd (src 'jam' → jmDone; ends only with lsEnd('jam')), lsMeta, lsView, lsHere, lsBarHTML, lsShow,
// gpView, the builder (jmBuilderHTML), gpLogBegin, lsBegin, gpAct (gpjm*), tuContext/tuPills/tuCtxSend (jam), take_info.
// The pure part (jmClean … jmTempo) was tested on Evan's five test takes (tests/jam.js keeps the numbers).
const JM_AMP=50, JM_DBL=40, JM_LOW=40, JM_TOG=40;
function jmClean(N){ // the reader's notes, cleaned (2026-12-16 test takes: about half of the raw notes were octave-up doubles and ringing strings,
  // always quieter than what was picked): a note an octave, a 12th or two octaves over a louder one that starts within 40 ms goes, then
  // anything under half loudness, and anything under low E (mains hum reads as a low A♯)
  const n=(N||[]).map(([m,t,d,a])=>({m,t,d,a}));
  return n.filter(x=>x.m>=JM_LOW&&x.a>=JM_AMP&&!n.some(y=>y!==x&&[12,19,24].includes(x.m-y.m)&&Math.abs(x.t-y.t)<JM_DBL&&y.a>x.a)).sort((a,b)=>a.t-b.t||a.m-b.m);
}
function jmEvents(n){ // notes struck together (starts within 40 ms) as one event: {t, ms (pitches, low first), d, a}
  const ev=[]; for(const x of n){ const l=ev[ev.length-1]; if(l&&x.t-l.t<JM_TOG){ if(!l.ms.includes(x.m)) l.ms.push(x.m); l.d=Math.max(l.d,x.d); l.a=Math.max(l.a,x.a); } else ev.push({t:x.t,ms:[x.m],d:x.d,a:x.a}); }
  ev.forEach(e=>e.ms.sort((a,b)=>a-b)); return ev;
}
function jmFit(ms,h,tune){ // the cheapest way to play pitches ms with the first finger at fret h: one note a string, frets h-1..h+4, open strings
  // cheap low on the neck. [{s (1 = high e), f}] and its cost, or null
  let best=null; const per=ms.map(m=>tune.map((o,i)=>({s:6-i,f:m-o})).filter(c=>c.f>=0&&c.f<=22));
  (function rec(i,used,acc,cost){ if(best&&cost>=best.cost) return; if(i===per.length){best={a:acc.slice(),cost}; return;}
    for(const c of per[i]){ if(used&1<<c.s) continue; let k; if(c.f===0) k=h<=4?0:h<=5?0.2:1.5; else if(c.f>=h&&c.f<=h+3) k=0; else if(c.f===h+4||c.f===h-1) k=1; else continue;
      acc.push(c); rec(i+1,used|1<<c.s,acc,cost+k); acc.pop(); } })(0,0,[],0);
  return best;
}
function jmFrets(ev,tune,hint){ // string and fret for every event: the hand moves as little as it can (Viterbi over the first finger's fret).
  // hint {lo, hi}: the position picked in the focus bar, a small pull towards it. Sets e.fr and e.h; a bend that lands on its note is read as that note.
  let prev=null;
  for(const e of ev){ let S=[]; for(let h=1;h<=17;h++){ const f=jmFit(e.ms,h,tune); if(f) S.push({h,f,c:f.cost+(hint&&(h<hint.lo-1||h>hint.hi)?0.6:0)}); }
    if(!S.length){ const ms=e.ms.slice(0,1); for(let h=1;h<=17;h++){ const f=jmFit(ms,h,tune); if(f) S.push({h,f,c:f.cost+3}); } }
    if(!S.length) S=[{h:null,f:{a:[],cost:9},c:9}];
    for(const x of S){ if(!prev){x.tot=x.c+x.h*0.05; x.bp=null; continue;} let b=1e9, bp=null;
      for(const p of prev){ const mv=p.h==null||x.h==null||p.h===x.h?0:1.5+Math.abs(p.h-x.h)*0.3, t=p.tot+mv+x.c; if(t<b){b=t; bp=p;} } x.tot=b; x.bp=bp; }
    e.S=S; prev=S; }
  if(!prev) return ev; let c=prev.reduce((a,b)=>a.tot<b.tot?a:b);
  for(let i=ev.length-1;i>=0;i--){ ev[i].fr=c.f.a.slice().sort((a,b)=>b.s-a.s); ev[i].h=c.h; c=c.bp; delete ev[i].S; }
  return ev;
}
function jmGridAt(A,u){ // how well attacks A ({t, w}) sit on a grid of unit u ms, at its best phase: closeness 10% of the unit wide
  let best=null; const sg=0.1*u; for(let ph=0;ph<u;ph+=4){ let s=0; for(const e of A){ const d=((e.t-ph)%u+u)%u, x=Math.min(d,u-d); s+=e.w*Math.exp(-(x*x)/(2*sg*sg)); } if(!best||s>best.s) best={u,ph,s}; }
  return best;
}
function jmLsq(T,u,ph){ // least squares t = a + k·b over each onset's grid step k; the deviations in ms
  const K=T.map(t=>Math.round((t-ph)/u)), n=T.length, mk=K.reduce((a,b)=>a+b,0)/n, mt=T.reduce((a,b)=>a+b,0)/n; let sxy=0, sxx=0;
  K.forEach((k,i)=>{sxy+=(k-mk)*(T[i]-mt); sxx+=(k-mk)**2;}); const b=sxx?sxy/sxx:u, a=mt-b*mk; return {u:b,a,K,dev:T.map((t,i)=>t-(a+b*K[i]))};
}
function jmAttacks(ev){ // what the hand struck: events within 70 ms are one strum, weighted by how many notes sounded (up to 4)
  const A=[]; for(const e of ev){ const l=A[A.length-1]; if(l&&e.t-l.t<70){ l.n+=e.ms.length; continue; } A.push({t:e.t,n:e.ms.length}); }
  A.forEach(a=>a.w=Math.min(a.n,4)); return A;
}
function jmTempo(ev){ // the take's own grid, with no click to go by (Evan's jams are unaccompanied): the grid unit the attacks fit best,
  // read as 8ths (16ths if that would be over 200 bpm, quarters under 50), or as a shuffle's triplets (swung 8ths, beat = 3 units). Tested on Evan's five takes (2026-12-16): 79, 103.6, 103, 79 bpm.
  // {u: ms a unit, unit, a: ms of the grid's first step, bpm, sd, max, drift (bpm, second half minus first), swing (0.5 straight), K}; null under 8 attacks
  const A=jmAttacks(ev), T=A.map(a=>a.t); if(T.length<8) return null;
  let g=null; for(let u=110;u<=1000;u+=2){ const x=jmGridAt(A,u); if(!g||x.s>g.s) g=x; }
  let L=jmLsq(T,g.u,g.ph); L=jmLsq(T,L.u,((L.a%L.u)+L.u)%L.u);
  const u=L.u;
  // a shuffle: the best grid is then the triplet, with the middle one of each three nearly empty (the long-short of swung 8ths)
  const cnt=[0,1,2].map(r=>L.K.filter(k=>((k%3)+3)%3===r).length), rot=cnt.indexOf(Math.max(...cnt)), c3=[0,1,2].map(i=>cnt[(rot+i)%3]);
  const shuf=T.length>=16&&c3[2]>=0.2*T.length&&c3[1]<=0.35*c3[2]&&3*u>=300&&3*u<=1200;
  const b8=30000/u, per=shuf?2:b8>200?4:b8<50?1:2, unit=shuf?'swung 8ths':per===4?'16ths':per===1?'quarters':'8ths', beat=shuf?3*u:u*per, bpm=60000/beat;
  const dev=L.dev, sd=Math.sqrt(dev.reduce((a,v)=>a+v*v,0)/dev.length), half=Math.floor(T.length/2);
  const rate=(a,b)=>b-a<6?null:jmLsq(T.slice(a,b),u,L.a).u, u1=rate(0,half), u2=rate(half,T.length);
  let sw=null; if(per===2){ const B=beat, o=L.a+(shuf?rot*u:0), fr=T.map(t=>((((t-o)%B)+B)%B)/B).filter(f=>f>0.3&&f<0.8).sort((a,b)=>a-b); if(fr.length>=6) sw=fr[fr.length>>1]; }
  return {u,unit,per,shuf,rot,beat,a:L.a,bpm:Math.round(bpm*10)/10,sd:Math.round(sd),max:Math.round(Math.max(...dev.map(Math.abs))),K:L.K,T,dev,
    drift:u1&&u2?Math.round((60000/(u2*beat/u)-60000/(u1*beat/u))*10)/10:null,swing:sw==null?null:Math.round(sw*100)/100};
}
// ---- reading a jam: a grid, a key, chords, phrases; the transcript as a song the highway plays
const JM_STD=[3840,2880,1920,1440,960,720,480,360,240,180,120], JM_TOK={3840:'1',2880:'2.',1920:'2',1440:'4.',960:'4',720:'8.',480:'8',360:'16.',240:'16',180:'32.',120:'32'};
const JM_SCALES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],mixo:[0,2,4,5,7,9,10]};
function jmChordName(ms,sp){ // pitches struck together (low first) → a chord name, the way Explore names them (lowest note the root when it can be), or null
  const pcs=[...new Set(ms.map(m=>m%12))], bass=ms[0]%12; if(pcs.length<2) return null; let best=null;
  for(const r of pcs){ const rel=pcs.map(p=>(p-r+12)%12).sort((a,b)=>a-b), j=rel.join();
    CB_NAMING.forEach(([suf,iv],i)=>{ const no5=iv.includes(7)&&iv.length>3&&!rel.includes(7)&&rel.concat(7).sort((a,b)=>a-b).join()===iv.join();
      if(j!==iv.join()&&!no5) return; const sc=(no5?1:0)+(r!==bass?2:0)+i*0.01; if(!best||sc<best.sc) best={sc,root:r,suf}; }); }
  return best&&{root:best.root,suf:best.suf,name:sp(best.root)+best.suf+(best.root!==bass&&best.suf!=='5'?'/'+sp(bass):'')};
}
function jmSplit(pos,len){ // a length in ticks from pos (ticks into a 4/4 bar) as written values: halves and wholes on their beats, nothing across a beat off it
  const out=[]; while(len>=120){ let v=JM_STD.find(x=>x<=len&&(x>=1920?pos%1920===0&&(x<3840||pos===0):x>=960?pos%960===0:x<=960-pos%960));
    if(!v) v=120; out.push(v); pos+=v; len-=v; }
  return out;
}
const jmCount=(i,per)=>{ const n=2*per, b=Math.floor(i/n)+1, r=i%n, f=r/n; return `${b}${f===0?'':f===.25?'e':f===.5?'&':f===.75?'a':`+${r}/${n}`}`; };
const jmOct=m=>Math.floor(m/12)-1, jmOrd=n=>{const v=n%100; return n+(['th','st','nd','rd'][(v-20)%10]||['th','st','nd','rd'][v]||'th');};
function jmHint(){ try{ if(!(F.pos>=0)) return null; const p=(cur.pos||[]).find(p=>p.lo===F.pos); return p?{lo:p.lo,hi:p.hi}:{lo:F.pos,hi:F.pos+4}; }catch(e){ return null; } }
function jmAnalyse(meta){ // what fretmap keeps of a jam (meta.jn): the grid, the events on it with their frets, the key, chords per bar, phrases, and the summary
  const capo=meta.capo||0, tune=(meta.tune||MIDI).map(m=>m+capo), ev=jmEvents(jmClean(meta.notes||[]));
  if(ev.length<4) return {err:'fretmap heard fewer than 4 notes. Check the input and its level in Settings › Audio input, then try again.'};
  jmFrets(ev,tune,meta.hint||null);
  const tp=jmTempo(ev)||{u:375,unit:'8ths',per:2,a:ev[0].t,bpm:80,beat:750,sd:null,max:null,drift:null,swing:null,none:true};
  // the grid in steps of a 16th (8ths: 2 steps a unit; 16ths: 32nds; quarters: 8ths). A shuffle is written as straight 8ths, as swing
  // is: the first of each three triplets on the beat, the last on the "&" (the middle one, rare, on the "e")
  const per=tp.per, beatMs=tp.beat, sub=beatMs/(2*per), BAR=8*per, E=[];
  const stepOf=t=>{ if(!tp.shuf) return Math.round((t-tp.a)/sub); const k=Math.round((t-tp.a)/tp.u)-tp.rot, b=Math.floor(k/3), r=((k%3)+3)%3; return b*4+r; };
  const j00=stepOf(ev[0].t), j0=tp.shuf?Math.floor(j00/4)*4:j00; // a shuffle keeps its beats where they are; otherwise the first note is beat 1
  for(const e of ev){ let j=stepOf(e.t)-j0; const l=E[E.length-1]; const fr=(e.fr||[]).map(x=>[x.s,x.f]);
    if(l&&j<=l.j){ if(e.t-l.t<70){ fr.forEach(x=>{ if(!l.fr.some(y=>y[0]===x[0])) l.fr.push(x); }); l.d=Math.max(l.d,e.d); continue; } j=l.j+1; }
    E.push({j,t:Math.round(e.t),d:Math.round(e.d),a:e.a,fr,h:e.h}); }
  E.forEach((e,i)=>{ const nx=E[i+1]; e.len=Math.max(1,Math.min(nx?nx.j-e.j:1e9,Math.round(e.d/sub))); e.fr.sort((a,b)=>b[0]-a[0]); });
  const o0=tp.shuf?tp.a+(tp.rot+3*j0/4)*tp.u:tp.a+j0*sub, last=E[E.length-1], nb=Math.max(1,Math.ceil((last.j+last.len)/BAR)), midi=x=>tune[6-x[0]]+x[1];
  // the key: the notes by how long they ring (more on the beat), the chords per bar; then a blues or Mixolydian check, which a
  // major/minor ranking can't see (the E blues test take ranked as E major: its bent G reads as G♯)
  const sp0=spellIn(0,JM_SCALES.major), bars=[];
  for(let b=0;b<nb;b++){ const C={}; E.filter(e=>Math.floor(e.j/BAR)===b).forEach(e=>{ const ms=e.fr.map(midi).sort((x,y)=>x-y); if(ms.length<2) return; const c=jmChordName(ms,sp0); if(c&&(new Set(ms.map(m=>m%12)).size>=3||c.suf==='5')){ const k=c.root+'|'+c.suf; (C[k]=C[k]||{c,n:0}).n++; } });
    const top=Object.values(C).sort((x,y)=>y.n-x.n)[0]; bars.push(top?{root:top.c.root,suf:top.c.suf,ms:top.c,n:top.n}:null); }
  const W=Array(12).fill(0), D={notes:[],chords:[],first:midi(E[0].fr[E[0].fr.length-1]||[6,0])%12,last:null};
  E.forEach(e=>e.fr.forEach(x=>{ const w=Math.min(e.d,2000)/1000+0.05, pc=midi(x)%12; W[pc]+=w; D.notes.push({pc,w,down:e.j%(2*per)===0}); }));
  bars.forEach(c=>{ if(c){ const iv=(CB_NAMING.find(t=>t[0]===c.suf)||['',[0,7]])[1]; D.chords.push({root:c.root,pcs:iv.map(i=>(i+c.root)%12),minor:/^m(?!aj)/.test(c.suf),w:1}); D.last={root:c.root,minor:/^m(?!aj)/.test(c.suf)}; } });
  let K=null; try{ K=keyRank(D); }catch(e){ K=null; }
  const tot=W.reduce((a,b)=>a+b,0)||1; let root=K?K.key:W.indexOf(Math.max(...W)), minor=K?!!K.minor:false;
  const s=i=>W[(root+i)%12]/tot; let kind=minor?'minor':'major';
  if(!minor&&s(10)>=0.04&&s(10)>2*s(11)) kind=s(3)>=0.03||s(6)>=0.03?'blues':'mixo';
  if(minor&&s(4)>=0.06&&s(10)>=0.04){ kind=s(4)>s(3)?'mixo':'blues'; } // a dominant sound with both 3rds: still the blues
  const A=kind==='minor'?JM_SCALES.minor:kind==='major'?JM_SCALES.major:JM_SCALES.mixo, sp=spellIn(root,A), rn=sp(root);
  const kname=kind==='blues'?`${rn} blues`:kind==='mixo'?`${rn} Mixolydian`:keyText(root,minor);
  const deg=[...Array(12).keys()].map(i=>({i,v:s(i)})).filter(x=>x.v>=0.01).sort((a,b)=>b.v-a.v);
  const share=S=>Math.round(S.reduce((a,i)=>a+s(i),0)*100);
  const sh={scale:share(A),minPent:share([0,3,5,7,10]),majPent:share([0,2,4,7,9]),blues:share([0,3,5,6,7,10])};
  const bend=(kind==='blues'||kind==='mixo')&&s(4)>=0.02&&(s(3)>=0.01||kind==='blues')?`${sp(root+4)} may be a bent ${sp(root+3)}: a quick bend reads as the note it reaches`:'';
  const chords=bars.map(c=>c?sp(c.root)+c.suf:null);
  // phrases: a gap of two beats or 0.7 s between notes starts a new one
  const gap=Math.max(2*beatMs,700), ph=[]; E.forEach((e,i)=>{ if(!i||e.t-(E[i-1].t)>=gap) ph.push({i,j:e.j,n:0}); ph[ph.length-1].n++; });
  const onOne=ph.filter(p=>p.j%BAR===0).length, starts=ph.map(p=>jmCount(p.j%BAR,per));
  const pos={}; E.forEach(e=>{ const open=e.fr.some(x=>x[1]===0), k=e.h==null?'?':open&&e.h<=3?'open':String(e.h); pos[k]=(pos[k]||0)+1; });
  const posL=Object.entries(pos).filter(([k])=>k!=='?').sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>`${k==='open'?'open position':`${jmOrd(+k)} position`} ${Math.round(n/E.length*100)}%`);
  const all=E.flatMap(e=>e.fr.map(midi)), lo=Math.min(...all), hi=Math.max(...all), nm=m=>sp(m%12)+jmOct(m);
  const onB=E.filter(e=>e.j%(2*per)===0).length, off8=E.filter(e=>e.j%(2*per)===per).length, fast=E.filter((e,i)=>i&&e.t-E[i-1].t<sub*1.2).length;
  const secs=meta.secs||0, sw=tp.swing;
  const sum=[
    `${minSec(secs)} of playing, ${E.length} notes or chords, ${nb} bar${nb>1?'s':''} of 4/4 as fretmap counts it.`,
    tp.none?'Too few notes to find a beat: shown at 80 bpm.':`Tempo about ${Math.round(tp.bpm)} bpm, from your playing (${tp.unit} fit best). Timing against that grid: spread ${tp.sd} ms, furthest ${tp.max} ms${tp.drift!=null&&Math.abs(tp.drift)>=2?`; it ${tp.drift>0?'sped up':'slowed down'} by about ${Math.abs(tp.drift)} bpm from the first half to the second`:''}.`,
    tp.shuf?`A shuffle: swung 8ths, long-short about ${Math.round((sw||0.67)*100)}:${100-Math.round((sw||0.67)*100)} (written as straight 8ths).`:per===2&&sw!=null?(sw>=0.56?`Swung 8ths: long-short about ${Math.round(sw*100)}:${100-Math.round(sw*100)}.`:`Straight 8ths (off-beats at ${Math.round(sw*100)}% of the beat).`):'',
    `Key: ${kname}${K?`, ${K.conf}`:''}. Notes by degree: ${deg.slice(0,7).map(x=>`${IV[x.i][0]} ${sp(root+x.i)} ${Math.round(x.v*100)}%`).join(', ')}.`,
    `In ${rn} minor pentatonic: ${sh.minPent}%; major pentatonic: ${sh.majPent}%; blues scale: ${sh.blues}%${kind==='blues'?'':`; ${kname}: ${sh.scale}%`}.`,
    bend?`${bend[0].toUpperCase()+bend.slice(1)}.`:'',
    chords.some(Boolean)?`Chords fretmap heard (bar: chord): ${chords.map((c,i)=>c&&`${i+1} ${c}`).filter(Boolean).join(', ')}; the other bars are single notes.`:'No chords: single notes throughout.',
    `${ph.length} phrase${ph.length>1?'s':''}; ${ph.length?Math.round(onOne/ph.length*100):0}% start on beat 1. Starts: ${starts.slice(0,12).join(', ')}${starts.length>12?'…':''}.`,
    `Rhythm: ${Math.round(onB/E.length*100)}% of notes on the beat, ${Math.round(off8/E.length*100)}% on the “&”, the rest in between; ${fast} quick pairs (hammer-ons, pull-offs or fast picking).`,
    `Range ${nm(lo)} to ${nm(hi)}. Hands: ${posL.join(', ')||'unclear'}.`].filter(Boolean);
  return {v:1,bpm:Math.round(tp.bpm*10)/10,unit:tp.unit,per,shuf:!!tp.shuf,o0:Math.round(o0),sub:Math.round(sub*100)/100,sd:tp.sd,max:tp.max,drift:tp.drift,swing:sw,none:!!tp.none,
    key:{root,minor,kind,name:kname,mode:kind==='minor'?5:kind==='mixo'||kind==='blues'?4:0,conf:K?K.conf:'unsure'},bend,share:sh,chords,phrases:ph.length,
    ev:E.map(e=>[e.j,e.len,e.t,e.d,e.a,e.fr]),bars:nb,sum,
    map:[[0,0,1],[Math.round(o0),0,1],[Math.round(o0+nb*BAR*sub),nb*4,1]]};
}
function jmSong(m){ // the jam as a song the highway plays: 4/4 bars on its own grid, notes held to the next note (or as long as they rang)
  const J=m.jn, per=J.per, BAR=8*per, TPS=960/(2*per), beats=[], capo=m.capo||0;
  for(let b=0;b<J.bars;b++){ let c=0; const put=(s0,s1,fr)=>{ let first=true, pos=s0*TPS; for(const d of jmSplit(s0*TPS,(s1-s0)*TPS)){
        beats.push({bar:b,t:b*3840+pos,d,voice:0,notes:fr?fr.map(([s,f])=>({s,f,...(first?{}:{tie:true})})):[],...(fr?{}:{rest:true})}); pos+=d; first=false; } };
    for(const [j,len,,,,fr] of J.ev.filter(x=>Math.floor(x[0]/BAR)===b)){ const s0=j-b*BAR, s1=Math.min(BAR,s0+len); if(s0>c) put(c,s0,null); put(s0,s1,fr); c=s1; }
    if(c<BAR) put(c,BAR,null); }
  const sp=spellIn(J.key.root,J.key.kind==='minor'?JM_SCALES.minor:J.key.kind==='major'?JM_SCALES.major:JM_SCALES.mixo);
  return {format:'tab',title:m.file,artist:'',tempo:Math.max(30,Math.min(260,Math.round(J.bpm))),tempos:[],bars:[...Array(J.bars).keys()].map(b=>({num:4,den:4,start:b*3840,len:3840})),
    tracks:[{name:'Jam',perc:false,beats,tuning:(m.tune||MIDI).slice().reverse(),frets:24,capo}],
    tabChords:J.chords.map((c,b)=>c&&{bar:b,t:b*3840,name:c}).filter(Boolean)};
}
// ---- recording one: Jam at the top starts it, Stop ends it (Evan, 2026-12-16: starts on Record, not always armed)
var JM={pop:false,err:'',tick:null,t0:0,del:null,kept:null};
const jmTake=()=>{ try{ return LS.take&&LS.take.src==='jam'?LS.take:null; }catch(e){ return null; } };
const jmBusy=()=>{ try{ return !!(LS.busy&&LS.busy.src==='jam'); }catch(e){ return false; } };
const jmList=()=>LS.metas.filter(m=>m.src==='jam').sort((a,b)=>b.at-a.at);
function jmStart(){
  JM.err=''; if(!lsCan()){ JM.err='This browser can’t record from an input. Chrome or Edge can.'; jmShow(); return; }
  ensureAC(); if(st.gp&&st.gp.playing) gpPause(); if(st.playing) pauseMet(); lsPbStop(); if(LS.take) lsEnd();
  const id=rid('k');
  lsBeginT({id,g:null,src:'jam',at:now(),n:0,peak:0,f0:null,t0:null,exp:[],laps:[],map:[],pend:[],cut:null,enc:null,anOn:true,started:false,lap:null,pass:1,u0:null,
    fid:null,file:'Jam',ti:0,track:'',acc:'',tab:true,skill:'jam:'+id,lk:'jam',loop:null,lq:null,bars:null,pct:100,bpm:0,lat:lsLat(),inp:lsInKey(),tune:MIDI.slice(),capo:capo(),hint:jmHint()});
  JM.t0=Date.now(); clearInterval(JM.tick); JM.tick=setInterval(jmBtn,500); JM.pop=false; jmShow();
}
function jmStop(){ clearInterval(JM.tick); JM.tick=null; if(jmTake()) lsEnd('jam'); jmShow(); }
async function jmDone(meta){ // lsEnd hands a finished jam here: read it, keep what was read, show it
  try{ meta.jn=jmAnalyse(meta); }catch(e){ meta.jn={err:`fretmap couldn’t read this jam: ${e.message||e}`}; }
  if(!meta.notes&&meta.an&&meta.an.none) meta.jn={err:`The note reader didn’t run: ${meta.an.none}`};
  if(!meta.jn.err) meta.file=`Jam ${new Date(meta.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`;
  try{ await lsPut(meta,null); await lsLoad(); }catch(e){}
  if(!saved.lsRec) lsClose(); // the input was opened for the jam only
  if(meta.jn.err){ JM.err=meta.jn.err; JM.pop=true; jmShow(); return; }
  jmOpen(meta.id);
}
function jmOpen(id){ // the jam on the highway, like a tab: the song file that was open waits and comes back on ✕
  const m=LS.metas.find(x=>x.id===id); if(!m||!m.jn||m.jn.err) return false;
  if(st.ex) exEnd();
  const song=jmSong(m), keep=st.gp&&!st.gp.tab?st.gp:st.gp&&st.gp.keep||null;
  gpStop(); stopMet(); st.paused=false;
  const prev=st.gp&&!st.gp.tab?{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()}:st.gp&&st.gp.prev||{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()};
  st.gpErr=''; st.gp={song,name:m.file,ti:0,prev,cur:0,playing:false,loop:null,win:0,lap:null,tab:true,jam:id,keep};
  if(saved.gpSpeed==null) saved.gpSpeed=1;
  gpBuild(); st.gp.det=gpKeyGuess(song); st.gp.guess=gpKeyOf(st.gp); gpSetTune();
  const K=m.jn.key; Object.assign(F,{key:K.root,fam:'major',mode:K.mode}); refresh(); st.visible=new Set(cur.allowed); fillSelects();
  JM.pop=false; JM.kept=null; JM.del=null; if(st.mode!=='drill') setMode('drill'); save(); render(); jmShow(); lsView(id); return true;
}
const jmOn=()=>!!(st.gp&&st.gp.jam);
const jmMeta=()=>jmOn()&&LS.metas.find(x=>x.id===st.gp.jam)||null;
function jmRange(){ // the bars Keep takes: the loop if there is one, else the first 8 (at most 16)
  const g=st.gp, n=g.song.bars.length; if(g.loop){ const a=g.bars[g.loop[0]].bi+1, b=g.bars[g.loop[1]].bi+1; return [a,Math.min(b,a+15)]; } return [1,Math.min(n,8)]; }
function jmKeep(){ // bars of the transcript as a tab exercise in a new session, checked as any tab is
  const m=jmMeta(); if(!m) return; const song=jmSong(m), [a,b]=jmRange(), tr=song.tracks[0], bars=[];
  for(let i=a-1;i<b;i++) bars.push(tr.beats.filter(x=>x.bar===i).map(x=>`${JM_TOK[x.d]}:${x.rest?'r':x.notes.map(n=>`${n.s}/${n.f}${n.tie?'=':''}`).join('+')}`).join(' '));
  const ch=m.jn.chords.slice(a-1,b), tab={name:`${m.file}, bars ${a}–${b}`.slice(0,60),tempo:song.tempo,time:'4/4',bars,...(ch.some(Boolean)?{chords:ch.map(c=>c||'')}:{}),tuning:(m.tune||MIDI).slice(),capo:m.capo||0};
  const P=tabParse(tab); if(P.errs.length){ JM.kept={err:`These bars don’t make a tab fretmap can play: ${P.errs[0]}`}; render(); return; }
  const r=exNewRoutine(tab.name,[{uid:rid('i')+0,ex:'tab',set:{key:F.key,fam:F.fam,mode:F.mode,tab,from:60,to:100,step:5,now:60},tip:{kind:'',why:'Kept from a jam: fretmap’s transcription of what you played, frets guessed.',focus:'',moveOn:''}}]);
  r.from='jam'; saveLog(); JM.kept={rid:r.id,name:r.name}; render();
}
function jmSend(){ // the jam goes to the tutor as a pill; only the ones sent with this button (Evan, 2026-12-16)
  const m=jmMeta(); if(!m) return; st.tu.jam={id:m.id,label:m.file};
  if(st.tu.off) [...st.tu.off].forEach(k=>{if(k.startsWith('jam:')) st.tu.off.delete(k);});
  tuShow(true); tuRender(); setTimeout(()=>{const i=document.getElementById('tuIn'); if(i) i.focus();},0);
}
function jmCtx(){ // in the tutor's context while a jam is sent: its summary; the notes come from take_info
  const J=st.tu&&st.tu.jam, m=J&&LS.metas.find(x=>x.id===J.id); if(!m||!m.jn||m.jn.err) return null;
  return {id:m.id,label:m.file,about:'A jam the player recorded in fretmap on their own (no click, no backing) and chose to send. fretmap transcribed it from the audio: the tempo grid, bars, key, chords and frets are its guesses, and a quick bend reads as the note it reaches. No audio is sent.',
    summary:m.jn.sum,bars:m.jn.bars,tempo:`${m.jn.bpm} bpm`,key:m.jn.key.name,howToGetNotes:'Call take_info with from_bar and to_bar (up to 16 bars a call) for the notes of bars.'};
}
function jmTakeInfo(x){ // the take_info tool: bars of the jam that was sent, note by note
  const J=st.tu&&st.tu.jam, m=J&&LS.metas.find(y=>y.id===J.id); if(!m||!m.jn||m.jn.err) return {error:'No jam was sent. The player sends one with Send to tutor after recording it.'};
  const N=m.jn.bars, a=Math.max(1,+x.from_bar||1), b=Math.min(N,+x.to_bar||a); if(a>N) return {error:`The jam has ${N} bars.`}; if(b<a) return {error:'to_bar comes before from_bar.'};
  if(b-a>15) return {error:'At most 16 bars a call.'};
  const J2=m.jn, per=J2.per, BAR=8*per, tune=(m.tune||MIDI).map(v=>v+(m.capo||0)), sp=spellIn(J2.key.root,J2.key.kind==='minor'?JM_SCALES.minor:J2.key.kind==='major'?JM_SCALES.major:JM_SCALES.mixo);
  const len=n=>{ const q=n/(2*per); return q>=4?'whole':q>=3?'dotted half':q>=2?'half':q>=1.5?'dotted quarter':q>=1?'quarter':q>=.75?'dotted 8th':q>=.5?'8th':q>=.25?'16th':'32nd'; };
  const bars={}; for(let i=a;i<=b;i++){ const E=J2.ev.filter(e=>Math.floor(e[0]/BAR)===i-1);
    bars[`bar ${i}${J2.chords[i-1]?` (${J2.chords[i-1]})`:''}`]=E.length?E.map(([j,l,t,,,fr])=>`${jmCount(j%BAR,per)} = ${fr.map(([s,f])=>`${sp((tune[6-s]+f)%12)}${jmOct(tune[6-s]+f)} {${s},${f}}`).join(' + ')}, ${len(l)} (at ${minSec(t/1000)})`).join('; '):'rest'; }
  return {jam:m.file,bars,noteFormat:'count in the bar (fretmap’s grid) = note {string,fret} (string 1 the highest; + joins notes struck together), how long it’s written, and when in the recording.'};
}
// ---- what you see: Jam at the top, its pop-up (Record, earlier jams), the jam's rows beside the highway
function jmBtn(){ if(!JM) return;
  const b=document.getElementById('jamBtn'); if(!b) return; const T=jmTake(), busy=jmBusy();
  b.classList.toggle('rec',!!T); b.setAttribute('aria-pressed',!!T||JM.pop);
  b.innerHTML=T?`<i></i>${minSec((Date.now()-JM.t0)/1000)} Stop`:busy?'Reading…':'<i></i>Jam';
  b.dataset.tip=T?'Stop recording: fretmap reads the jam and shows it on the highway.':'<b>Jam</b>: record yourself playing anything, at any tempo, with no click. fretmap works out the beat, key, chords and frets and shows it as notation and tab. Audio stays in this browser.';
  if(JM.pop){ const p=document.getElementById('jamPop'); if(p&&!p.contains(document.activeElement)) p.innerHTML=jmPopHTML(); }
}
function jmPopHTML(){
  const T=jmTake(), busy=jmBusy(), L=jmList().slice(0,8), lab=(LS.rec&&LS.rec.label)||(saved.lsIn&&saved.lsIn.label)||'Default input';
  return `<p class="st-lab">Jam</p>
    ${T?`<p class="jmrec"><span class="lsrec"><i></i>Recording ${minSec((Date.now()-JM.t0)/1000)}</span><button class="btn primary" data-jm="stop">■ Stop</button></p>`:busy?'<p class="hint">Reading what you played…</p>'
      :`<p><button class="btn primary" data-jm="rec">● Record</button></p><p class="hint">Play anything, at any tempo, with no click. Stop when you’re done: fretmap works out the beat, key, chords and frets and shows them on the highway. Audio stays in this browser.</p>`}
    <p class="hint lsline"><span>Input: ${esc(lab)} · ${esc(lsChText())}</span><button class="chip sm" data-jm="set">Settings ›</button></p>
    ${JM.err?`<p class="gperr" role="alert">${esc(JM.err)}</p>`:''}
    ${L.length?`<p class="st-lab">Earlier jams</p>${L.map(m=>`<button class="jmrow" data-jm="open" data-id="${m.id}"${m.jn&&!m.jn.err?'':' disabled'}><b>${esc(m.file)}</b><small>${minSec(m.secs||0)}${m.jn&&!m.jn.err?` · ${esc(m.jn.key.name)} · ${Math.round(m.jn.bpm)} bpm`:' · not read'}</small></button>`).join('')}`:''}`;
}
function jmShow(){ jmBtn(); const p=document.getElementById('jamPop'), b=document.getElementById('jamBtn'); if(!p) return;
  p.hidden=!JM.pop; if(!JM.pop) return; p.innerHTML=jmPopHTML();
  if(b){ const r=b.getBoundingClientRect(); p.style.top=Math.round(r.bottom+6)+'px'; p.style.left=Math.max(8,Math.round(Math.min(r.left,innerWidth-p.offsetWidth-8)))+'px'; } }
function jmBuilderHTML(){
  const m=jmMeta(); if(!m) return ''; const J=m.jn, [a,b]=jmRange(), K=JM.kept, del=JM.del===m.id;
  const how=`<p class="hint">Basic Pitch reads the notes in this browser. fretmap drops octave echoes and ringing strings, finds the grid that fits your attacks best, counts the first note as beat 1 of bar 1, and puts each note on the nearest ${J.per===2?'16th':J.per===1?'8th':'32nd'}. Frets are a guess: the hand moves as little as it can, near the position at the top when you recorded. The key is ranked from the notes and chords, then checked for a blues or Mixolydian sound. A quick bend reads as the note it reaches. Play ▶ Take to hear yourself with the highway following; ▶ Play plays fretmap’s transcription.</p>`;
  return `<div class="gprow"><span class="blab">Jam</span><b class="gpname" title="${esc(m.file)}">${esc(m.file)}</b><span class="gpfile"><button class="icon sm" data-act="gpjmclose" aria-label="Close the jam" data-tip="Close the jam and go back to what was open before.">✕</button></span></div>
    <div class="jmsum">${J.sum.map(x=>`<p>${esc(x)}</p>`).join('')}</div>
    <div class="gprow jmacts"><button class="chip" data-act="gpjmsend" data-tip="Open the tutor with this jam’s summary attached. It can ask fretmap for the notes of any bars. No audio is sent.">Send to tutor</button>
      <button class="chip" data-act="gpjmkeep" data-tip="Save bars ${a}–${b} as a tab exercise in a new session (Exercises tab). Loop other bars on the highway first to keep those.">Keep bars ${a}–${b} as a tab exercise</button>
      <button class="${del?'btn danger sm':'chip'}" data-act="gpjmdel" data-tip="${del?'Delete this jam and its audio for good.':'Delete this jam. Click again to confirm.'}">${del?'Delete for good':'Delete'}</button></div>
    ${K?K.err?`<p class="gperr" role="alert">${esc(K.err)}</p>`:`<p class="hint lsline"><span>Kept as “${esc(K.name)}” in Exercises.</span><button class="chip sm" data-act="gpjmgo" data-tip="Practice it now on the highway, from 60% of the jam’s tempo.">Practice it</button></p>`:''}
    ${fold('jamhow','How fretmap read this',how+'<p class="hint">All of this is fretmap’s guess from the audio.</p>')}${st.gpErr?`<p class="gperr" role="alert">${esc(st.gpErr)}</p>`:''}`;
}
function jmBarHTML(m){ const pl=LS.pb&&LS.pb.id===m.id; // in the play bar while a jam is open: your recording, with the highway following it
  return `<span class="lsbar" id="lsbar"><button class="chip" data-act="gplsplay" data-id="${m.id}" data-tip="${pl?'Stop playing your recording.':'Play your recording, with the highway following it.'}">${pl?'❚❚ Stop take':'▶ Take'}</button>${pl?'<span class="rtime" id="lsPbT">0:00</span>':''}</span>`; }
function jmAct(act,b){
  if(act==='gpjmclose'){ exEnd(); render(); return true; }
  if(act==='gpjmsend'){ jmSend(); return true; }
  if(act==='gpjmkeep'){ jmKeep(); return true; }
  if(act==='gpjmgo'){ const r=JM.kept&&LOG.routines[JM.kept.rid]; if(r){ exGo(r,0); render(); } return true; }
  if(act==='gpjmdel'){ const m=jmMeta(); if(!m) return true; if(JM.del!==m.id){JM.del=m.id; render(); return true;}
    JM.del=null; if(LS.pb&&LS.pb.id===m.id) lsPbStop(); lsView(null); exEnd(); lsDel([m.id]).then(lsLoad).then(()=>{render(); jmShow();}); render(); return true; }
  return false;
}
document.getElementById('jamBtn').addEventListener('click',()=>{ if(jmTake()) jmStop(); else { JM.pop=!JM.pop; JM.err=''; jmShow(); } });
document.getElementById('jamPop').addEventListener('click',e=>{ const b=e.target.closest('[data-jm]'); if(!b) return; const v=b.dataset.jm;
  if(v==='rec') jmStart(); else if(v==='stop') jmStop(); else if(v==='set'){ JM.pop=false; jmShow(); setOpen('audio'); } else if(v==='open') jmOpen(b.dataset.id); });
document.addEventListener('pointerdown',e=>{ if(!JM.pop||e.target.closest('#jamPop,#jamBtn')) return; JM.pop=false; jmShow(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&JM.pop){ JM.pop=false; jmShow(); } });
jmBtn();

// ---------- Guitar Pro files as songs (Evan, 2026-12-13) ----------
// The files are kept in this browser only: IndexedDB 'fretmap-gp', store 'files' ({id, name, size, added, bytes}), never in the
// practice log, Gist sync, a backup or the repo. A song made from a file keeps a small summary in sk.gp (which file, its tuning,
// tracks, sections and where its chords came from), which does sync; the bytes stay here.
function gpDb(mode,f){return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('this browser can’t store files'));
  const q=indexedDB.open('fretmap-gp',1); q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'id'}); q.onerror=()=>rej(q.error);
  q.onsuccess=()=>{const db=q.result, tx=db.transaction('files',mode); let r; try{r=f(tx.objectStore('files'));}catch(e){db.close(); return rej(e);}
    tx.oncomplete=()=>{db.close(); res(r&&typeof r==='object'&&'readyState' in r?r.result:r);}; tx.onerror=tx.onabort=()=>{db.close(); rej(tx.error||new Error('the file store failed'));};};});}
const gpDbPut=rec=>gpDb('readwrite',o=>o.put(rec)), gpDbGet=id=>gpDb('readonly',o=>o.get(id)), gpDbDel=id=>gpDb('readwrite',o=>o.delete(id)), gpDbClear=()=>gpDb('readwrite',o=>o.clear());
function gpDbList(){ // each stored file's name, size and date, without its bytes
  return gpDb('readonly',o=>{const out=[]; o.openCursor().onsuccess=e=>{const c=e.target.result; if(!c) return; const {id,name,size,added}=c.value; out.push({id,name,size,added}); c.continue();}; return out;});}
function gpHash(u){ // the same bytes give the same id, so a file is stored and added once
  let a=0x811c9dc5, b=0x2545f491; for(let i=0;i<u.length;i++){a=Math.imul(a^u[i],16777619); b=Math.imul(b^u[i],0x5bd1e995); b^=b>>>15;}
  return 'gp'+(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')+u.length.toString(36);}
const gpSongOf=fid=>{const e=Object.entries(LOG.skills).find(([,sk])=>sk.kind==='song'&&!sk.gone&&sk.gp&&sk.gp.id===fid); return e?e[0]:null;};
function gpInKey(K,fn){ // name chords as the song's key spells them (B♭ in F, A♯ in B), whatever the focus key is
  const keep={key:cur.key,A7:cur.A7,oname:cur.oname}; cur.key=K.key; cur.A7=K.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]; cur.oname=null;
  try{return fn();}finally{Object.assign(cur,keep);}}
function gpChordTrack(s){ // the guitar that plays the chords: the file's own chord names first, then the most beats of three or more strings
  const sc=t=>t.beats.filter(b=>b.chordName).length*100+t.beats.filter(b=>!b.rest&&new Set(b.notes.filter(n=>!n.dead).map(n=>n.s)).size>=3).length;
  return s.tracks.map((t,i)=>({t,i})).filter(x=>gpSix(x.t)).sort((a,b)=>sc(b.t)-sc(a.t))[0]||null;}
function gpBarText(tr,h,bi){ // one bar as the Songs tab writes it: A, or [A . . E] when the chord changes on a beat
  const bs=tr.beats.filter(b=>b.bar===bi), L=tuBarChordList(tr,bs,h);
  if(!L.length) for(const b of bs.filter(b=>!b.voice&&!b.rest).sort((x,y)=>x.t-y.t)){ // a power chord: a root and its 5th, the lowest note the root
    const ns=b.notes.filter(n=>!n.dead).map(n=>tr.tuning[n.s-1]+n.f).sort((x,y)=>x-y), pcs=[...new Set(ns.map(m=>m%12))];
    if(pcs.length===2&&(pcs[1]-pcs[0]+12)%12===7){const nm=cbSp(ns[0]%12)+'5'; if(!L.length||L[L.length-1].name!==nm) L.push({name:nm,t:b.t});}}
  if(!L.length) return null;
  const n=Math.max(1,h.num), unit=GP_TPQ*4/h.den, slot=Array(n).fill('.');
  L.forEach(c=>{slot[Math.min(n-1,Math.max(0,Math.round((c.t-h.start)/unit)))]=c.name;}); if(slot[0]==='.') slot[0]=L[0].name;
  const names=slot.filter(x=>x!=='.'); return new Set(names).size<2?names[0]:'['+slot.join(' ')+']';}
function gpSqueeze(B){ // runs of the same bars become (A, E) x4
  const out=[]; let i=0;
  while(i<B.length){ let best=null;
    for(let L=1;L<=8&&i+2*L<=B.length;L++){ const u=B.slice(i,i+L).join(); let n=1; while(n<16&&i+(n+1)*L<=B.length&&B.slice(i+n*L,i+(n+1)*L).join()===u) n++; if(n>1&&(!best||n*L>best.n*best.L)) best={L,n}; }
    if(best){out.push(`(${B.slice(i,i+best.L).join(', ')}) x${best.n}`); i+=best.L*best.n;} else out.push(B[i++]); }
  return out.join(', ');}
function gpSongParts(s,tr){ // a part for each section in playing order (a marker starts one), its chords a bar each
  const order=gpOrder(s), marked=s.bars.some(h=>h.marker), parts=[]; let p=null;
  order.forEach(bi=>{const h=s.bars[bi]; if(!p||h.marker){ const name=h.marker||(marked?'Intro':'Song'); if(p&&p.name===name) {} else {p={name,bars:[]}; parts.push(p);} } p.bars.push(gpBarText(tr,h,bi));});
  let last=null; const out=[];
  for(const q of parts){ const B=q.bars.map(x=>x||last); const first=B.find(Boolean); for(let i=0;i<B.length&&!B[i];i++) B[i]=first; // a bar with no chord holds the one before
    if(B.length) last=B[B.length-1]||last;
    for(let k=0;k<B.length;k+=64) out.push({name:(k?`${q.name} (${k/64+1})`:q.name).slice(0,40),text:B.slice(k,k+64).every(Boolean)?gpSqueeze(B.slice(k,k+64)):''}); }
  return out;}
function gpSongInfo(s){ // everything fretmap can read from a file for its Songs tab entry, worked out in code
  const ct=gpChordTrack(s); if(!ct) throw new Error('it has no 6-string guitar track');
  const K=gpKeyGuess(s), tr=ct.t, parts=gpInKey(K,()=>gpSongParts(s,tr)), any=parts.some(p=>p.text);
  const meters=[]; s.bars.forEach((h,i)=>{const m=`${h.num}/${h.den}`; if(!i||m!==meters[meters.length-1]) meters.push(m);});
  return {name:(s.title||'').trim(),artist:(s.artist||'').trim(),album:(s.album||'').trim(),key:K.key,minor:!!K.minor,tempo:s.tempo,
    tempos:[...new Set((s.tempos||[]).map(t=>t.bpm).filter(x=>x>0))],capo:tr.capo||0,tuning:gpTuneName(tr),meters:[...new Set(meters)],bars:s.bars.length,
    tracks:s.tracks.map(t=>[t.name,gpSix(t)?1:0]),chordTrack:ct.i,sections:s.bars.map((h,i)=>h.marker?[h.marker,i+1]:null).filter(Boolean),
    parts,chordsFrom:any?(tr.beats.some(b=>b.chordName)?'file':'notes'):'none',kd:gpKdOf(K)};}
function gpNameFromFile(I,file){ // a file with no title or artist inside it: read them from a name like "Artist - Title.gp4" (or Artist_-_Title)
  const base=file.replace(/\.gp\w*$/i,'').replace(/_+/g,' ').replace(/\s+/g,' ').trim(), m=base.split(/\s+[-–—]\s+/);
  I.named=[];
  if(m.length!==2||!m[0]||!m[1]) return I;
  const same=(a,b)=>a.toLowerCase().replace(/[^a-z0-9]+/g,'')===b.toLowerCase().replace(/[^a-z0-9]+/g,'');
  if(!I.name){I.name=m[1]; I.named.push('title'); if(!I.artist){I.artist=m[0]; I.named.push('artist');}}
  else if(!I.artist){const k=same(m[1],I.name)?0:same(m[0],I.name)?1:-1; if(k>=0){I.artist=m[k]; I.named.push('artist');}}
  return I;
}
async function gpImport(files,onEach,opt={}){ // files: [{name, buf}]; one result each, and one file failing never stops the rest
  // opt.asNew: add it as its own song even when one has its title; opt.into: the song this file is for (replace or add its file)
  const out=[];
  for(const f of files){ const r={file:f.name}; out.push(r);
    try{
      if(!/\.(gp[345]|gpx|gp)$/i.test(f.name)) throw new Error('it isn’t a Guitar Pro file (.gp3, .gp4, .gp5, .gpx or .gp)');
      const u=new Uint8Array(f.buf), id=gpHash(u), had=gpSongOf(id);
      if(had&&!(opt.into&&had===opt.into)){r.status='dup'; r.song=had; r.msg=`already in your songs as ${LOG.skills[had].name}`; continue;}
      let song; try{song=gpShapeTune(gpRead(u.buffer.slice(u.byteOffset,u.byteOffset+u.length)));}catch(e){throw new Error(e.message);}
      const I=gpNameFromFile(gpSongInfo(song),f.name); let name=(I.name||f.name.replace(/\.gp\d$/i,'').replace(/[_]+/g,' ')).trim().slice(0,80);
      const slugOf=n=>'song:'+(n+' '+I.artist).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      let sid=opt.into||slugOf(name), o=LOG.skills[sid];
      if(!opt.into&&o&&!o.gone&&o.gp){
        if(!opt.asNew){r.status='clash'; r.song=sid; r.msg=`${o.name} already has a different file (${o.gp.file})`; continue;}
        for(let k=2;;k++){const n2=`${name} (${k})`; if(!(LOG.skills[slugOf(n2)]&&!LOG.skills[slugOf(n2)].gone)){name=n2; sid=slugOf(n2); o=LOG.skills[sid]; break;}}
      }
      await gpDbPut({id,name:f.name,size:u.length,added:now(),bytes:u.buffer.slice(u.byteOffset,u.byteOffset+u.length)});
      const gp={id,file:f.name,size:u.length,tuning:I.tuning,album:I.album||undefined,meters:I.meters,tempos:I.tempos,bars:I.bars,tracks:I.tracks,chordTrack:I.chordTrack,sections:I.sections,chordsFrom:I.chordsFrom,kd:I.kd};
      if(o&&!o.gone){ // a song already here: link the file, and fill only what's empty
        const old=o.gp&&o.gp.id, typed=!!(o.chords&&o.chords.length);
        if(!typed&&I.parts.some(p=>p.text)) saveParts(sid,I.parts);
        setSong(sid,{gp,...(o.artist?{}:{artist:I.artist}),...(o.tempo?{}:{tempo:I.tempo}),...(o.capo?{}:{capo:Math.min(9,I.capo)}),...(o.keyBy==='you'?{}:typed?(o.key!==I.key||!!o.minor!==I.minor?{keyBy:'you'}:{}):{key:I.key,minor:I.minor})}); // a typed song's key is yours
        if(old&&old!==id&&!gpSongOf(old)) await gpDbDel(old).catch(()=>{}); // the file it replaced, unless another song keeps it
        r.status='linked'; r.msg=opt.into?'its file is now this one':`linked to your song ${o.name}`;
      }else{
        const nid=addSong(name,I.artist,'',I.key,I.minor?1:0,'pop','',{}); if(!nid) throw new Error('it has no title');
        if(I.parts.some(p=>p.text)) saveParts(nid,I.parts);
        setSong(nid,{gp,key:I.key,minor:I.minor,tempo:I.tempo||undefined,capo:Math.min(9,I.capo)}); sid=nid;
        r.status='added';
      }
      r.song=sid; r.info=I; if(I.named.length) r.note=`${I.named.join(' and ')} from the file name`;
    }catch(e){r.status='fail'; r.msg=`couldn’t read it: ${String(e&&e.message||e).replace(/\.$/,'')}`;}
    finally{ if(onEach) onEach(r,out.length,files.length); }
  }
  gpFilesLoad(); return out;}
function gpFilesLoad(){ // the files kept in this browser, for the list and the Files view
  if(st.gpFiles===undefined) st.gpFiles=null;
  return gpDbList().catch(()=>[]).then(l=>{st.gpFiles=l.sort((a,b)=>(b.added||0)-(a.added||0)); if(st.mode==='songs') render();});}
const gpBuf=f=>f.arrayBuffer?f.arrayBuffer():new Promise((ok,no)=>{const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>no(r.error); r.readAsArrayBuffer(f);}); // a picked or dropped file's bytes
const gpMB=n=>n<1024*1024?`${Math.max(1,Math.round(n/1024))} KB`:`${(n/1048576).toFixed(1)} MB`;
async function gpRunImport(list,into){ // files picked or dropped on the Songs tab
  const fs=[...list]; if(!fs.length) return;
  if(into){ const f=fs[0], buf=await gpBuf(f).catch(()=>new ArrayBuffer(0)); const [r]=await gpImport([{name:f.name,buf}],null,{into});
    st.songPane=null; st.song=into; if(r.status==='fail'||r.status==='dup') st.bmsg=esc(`${f.name}: ${r.msg}.`); await gpFilesLoad(); render(); return; }
  st.imp={total:fs.length,res:[],bufs:{},names:fs.map(f=>f.name)}; st.songPane='imp'; st.newSong=false; st.gpNew=st.gpNew||new Set();
  if(st.mode!=='songs') setMode('songs'); else render();
  const items=[]; for(const f of fs){ let buf; try{buf=await gpBuf(f);}catch(e){buf=new ArrayBuffer(0);} items.push({name:f.name,buf}); st.imp.bufs[f.name]=buf; }
  await gpImport(items,r=>{st.imp.res.push(r); if(r.status==='added') st.gpNew.add(r.song); if(st.mode==='songs'&&st.songPane==='imp') render();});
  await gpFilesLoad(); render();}
function gpImpHTML(){
  const I=st.imp, n=I.res.length, c=k=>I.res.filter(r=>r.status===k).length;
  const sum=[[c('added'),'added'],[c('linked'),'linked'],[c('dup'),'already here'],[c('clash'),'need a choice'],[c('fail'),'couldn’t be read']].filter(x=>x[0]).map(x=>x.join(' ')).join(', ');
  const det=r=>{const X=r.info; if(!X) return ''; const sk=LOG.skills[r.song]||{};
    const ch=X.chordsFrom==='file'?'the file’s own chord names':X.chordsFrom==='notes'?`chords from the ${(X.tracks[X.chordTrack]||['guitar'])[0]||'guitar'} track`:'no chords found: practice it with Play along';
    return [songKey(sk),X.tempo?`${X.tempo} bpm`:'',X.tuning!=='standard'?X.tuning:'',X.capo?`capo ${X.capo}`:'',`${X.parts.length} part${X.parts.length===1?'':'s'}`,ch].filter(Boolean).join(' · ');};
  const ic={added:'✓',linked:'✓',dup:'!',clash:'!',fail:'✕'};
  const rows=I.res.map((r,i)=>{const sk=r.song&&LOG.skills[r.song], nm=sk?esc(sk.name):'';
    const t=r.status==='added'?`Added · ${nm}${sk&&sk.artist?' — '+esc(sk.artist):''}`:r.status==='linked'?`Linked · ${esc(r.msg)}`:r.status==='dup'?`Already in your songs as ${nm}`:r.status==='clash'?esc(r.msg[0].toUpperCase()+r.msg.slice(1)):`Couldn’t read it: ${esc(r.msg.replace(/^couldn’t read it: /,''))}`;
    const small=esc(r.file)+(r.status==='added'||r.status==='linked'?' · '+esc(det(r))+(r.note?' · '+esc(r.note):''):'');
    const acts=r.status==='added'||r.status==='linked'||r.status==='dup'?`<button class="chip" data-act="gpshow" data-id="${esc(r.song)}">${r.status==='dup'?'Show song':'Open'}</button>`:r.status==='clash'?`<button class="chip" data-act="gpimpnew" data-i="${i}">Add as its own song</button><button class="chip" data-act="gpshow" data-id="${esc(r.song)}">Show song</button>`:'';
    return `<div class="gp-r ${r.status}"><span class="ic">${ic[r.status]}</span><span><b>${t}</b><small>${small}</small></span><span class="acts">${acts}</span></div>`;}).join('')
    +I.names.slice(n).map((f,k)=>`<div class="gp-r"><span class="ic">…</span><span><b>${k?'Waiting':'Reading…'}</b><small>${esc(f)}</small></span><span></span></div>`).join('');
  return `<section class="sbox gp-imp"><div class="sb-top"><b>Adding ${I.total} Guitar Pro file${I.total>1?'s':''}</b><button class="chip" data-act="gpimpx" aria-label="Close">✕</button></div>
    <p class="hint">Each file becomes a song, filled in from the file. Nothing is uploaded: the files are kept in this browser.</p>
    <div class="gp-prog"><i style="width:${Math.round(n/I.total*100)}%"></i></div><p class="hint">${n<I.total?`${n} of ${I.total}`:'Done'}${sum?' · '+sum:''}</p>
    <div>${rows}</div>${gpStoreLine()}</section>`;}
function gpStoreLine(){const L=st.gpFiles||[]; return L.length?`<div class="row"><small class="hint">Files kept in this browser: ${L.length} · ${gpMB(L.reduce((a,f)=>a+(f.size||0),0))}</small><button class="chip" data-act="gpfiles">Manage files</button></div>`:'';}
function gpFilesHTML(){
  const L=st.gpFiles||[], tot=gpMB(L.reduce((a,f)=>a+(f.size||0),0));
  const rows=L.map(f=>{const sid=gpSongOf(f.id), sk=sid&&LOG.skills[sid]; return `<tr><td>${esc(f.name)}</td><td>${sk?`<button class="sl-b" data-act="gpshow" data-id="${esc(sid)}">${esc(sk.name)}</button>`:'<span class="hint">no song</span>'}</td><td class="n">${gpMB(f.size||0)}</td><td><button class="chip" data-act="gpfdel" data-id="${esc(f.id)}">Remove</button></td></tr>`;}).join('');
  return `<section class="sbox"><div class="sb-top"><b>Guitar Pro files kept in this browser</b><button class="chip" data-act="gpimpx" aria-label="Close">✕</button></div>
    <p class="hint">${L.length} file${L.length===1?'':'s'} · ${tot}. They stay on this computer, in this browser’s storage for fretmap: never uploaded, synced to your gist or put in a backup. Clearing this site’s data in the browser removes them too.</p>
    ${L.length?`<table class="gp-ft"><thead><tr><th>File</th><th>Song</th><th class="n">Size</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <div class="row">${st.gpClearAsk?`<b>Remove all ${L.length} files?</b> <button class="btn" data-act="gpfclear">Remove all</button><button class="btn" data-act="gpfkeep">Keep them</button>`:'<button class="btn" data-act="gpfclear">Remove all files</button>'}<small class="hint">Songs keep their chords and parts; only Play along needs the file.</small></div>`:'<p class="hint">No files yet.</p>'}</section>`;}
document.getElementById('gpFiles').addEventListener('change',e=>{const into=st.gpInto; st.gpInto=null; gpRunImport(e.target.files||[],into);});
document.addEventListener('dragover',e=>{ if(st.mode!=='songs'||!e.dataTransfer||![...(e.dataTransfer.types||[])].includes('Files')) return; e.preventDefault();
  if(!st.gpDrop){st.gpDrop=true; const el=document.querySelector('.songs'); if(el) el.classList.add('drop-on');} });
document.addEventListener('dragleave',e=>{ if(e.relatedTarget||!st.gpDrop) return; st.gpDrop=false; const el=document.querySelector('.songs'); if(el) el.classList.remove('drop-on'); });
document.addEventListener('drop',e=>{ if(st.mode!=='songs'||!e.dataTransfer||!e.dataTransfer.files||!e.dataTransfer.files.length) return; e.preventDefault(); st.gpDrop=false; gpRunImport(e.dataTransfer.files); });
// ---- Drill this part, on the song's Guitar Pro file
// A song made from a file has a part per section, in playing order (gpSongParts). gpPartBars gives each of those parts its
// bars in the same playing order (unrolled bars u, as the highway counts them). A song's part k is the file's part k when the
// song still has the file's parts by name; otherwise the nth part of the same name in the file, if there is one. No match:
// Drill plays the part's typed chords instead.
function gpPartBars(s){
  const order=gpOrder(s), marked=s.bars.some(h=>h.marker), parts=[]; let p=null;
  order.forEach((bi,u)=>{const h=s.bars[bi]; if(!p||h.marker){ const name=h.marker||(marked?'Intro':'Song'); if(!(p&&p.name===name)){p={name,us:[]}; parts.push(p);} } p.us.push(u);});
  const out=[]; for(const q of parts) for(let k=0;k<q.us.length;k+=64) out.push({name:(k?`${q.name} (${k/64+1})`:q.name).slice(0,40),a:q.us[k],b:q.us[Math.min(k+64,q.us.length)-1]});
  return out;}
function songPartFile(id){const sk=LOG.skills[id]; return !!(sk&&sk.gp&&(st.gpFiles||[]).some(f=>f.id===sk.gp.id));}
function songPartBars(sk,k,s){ // the file's bars for the song's part k: {name,a,b} in playing order, or null if no part matches
  const sp=songParts(sk), P=sp[k]; if(!P) return null;
  const F=gpPartBars(s);
  if(sp.length===F.length&&sp.every((x,j)=>x.name===F[j].name)) return F[k];
  const nth=sp.slice(0,k).filter(x=>x.name===P.name).length, hit=F.filter(x=>x.name===P.name)[nth];
  return hit||null;}
async function gpOpenSongPart(id,k){
  const sk=LOG.skills[id]; let R=null;
  try{const rec=await gpDbGet(sk.gp.id); R=rec&&songPartBars(sk,k,gpShapeTune(gpRead(rec.bytes)));}catch(e){}
  if(!R){ applySetup(songSetup(sk,id)); // no file, or its sections don't line up with this part: the part's chords
    st.bmsg=esc(`${sk.gp.file} has no section that matches ${songParts(sk)[k].name}, so Drill plays the part’s chords.`); render(); return false;}
  if(!await gpOpenSong(id)) return false;
  st.gp.loop=[R.a,R.b]; gpSeek(gpStart()); render(); return true;}
async function gpOpenSong(id,acc){ // a song's file, on Drill's highway
  const sk=LOG.skills[id]; if(!sk||!sk.gp) return false;
  let rec=null; try{rec=await gpDbGet(sk.gp.id);}catch(e){}
  if(!rec){st.bmsg=esc(`${sk.gp.file} isn’t in this browser. Add it again from the Songs tab.`); render(); return false;}
  return gpOpenFile(rec.bytes,rec.name,acc);}
gpRestore().then(ok=>{if(ok) render();}); // after the file store's functions are defined

// ---------- the tutor: Claude, with your own API key, suggests practice sessions made of fretmap's exercises ----------
// Off until you paste a key (Evan, 2026-12-13). The browser calls api.anthropic.com itself; the key stays in this
// browser's localStorage under its own name and is never synced, exported or written to the repo. What it sends: the
// bars you're looping on one track (or 8 bars around where you are), the other guitar track's chord shapes, the key and
// positions at the top, Drill's setup, the exercise list and how many of each exercise's chips are clean. A proposal is
