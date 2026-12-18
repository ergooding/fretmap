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
  const m=/^([A-Ga-g])(##|♯♯|bb|♭♭|[#♯b♭]?)([^/]*)(?:\/([A-Ga-g])(##|♯♯|bb|♭♭|[#♯b♭]?))?$/.exec(String(t).trim().replace(/6\/9(?=\/|$)/,'69')); if(!m) return null; // a double sharp or flat too (F♯♯° in G♯ harmonic minor); D6/9 is the 69 chord as Explore writes it, not D6 over a 9
  const suf=m[3].replace(/b(?=5)/,'♭').replace(/#(?=5)/,'♯'), rel=CHORD_SUF[suf]; if(!rel) return null;
  const note=(l,a)=>(LETTER[l.toUpperCase()]+(/[#♯]/.test(a)?a.length:/[b♭]/.test(a)?-a.length:0)+24)%12, acc=a=>a?(/[#♯]/.test(a)?'♯':'♭').repeat(a.length):'';
  const root=note(m[1],m[2]), name=m[1].toUpperCase()+acc(m[2])+(suf==='69'&&/6\/9/.test(t)?'6/9':suf);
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
