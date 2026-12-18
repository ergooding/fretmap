// ---- a quick check: the tutor asks one question with its answer stated, fretmap grades it (Evan, 2026-12-18: the tutor asked
// him a question to see if he understood, he didn't, and the challenge helped; "formalize that ... a quiz tool that takes an
// explicit answer"). The tutor gives the question, the accepted answers, the reason and, for notes, chords and intervals, what
// the answer is worked out from (check), so fretmap confirms the answer is right before showing it and grades the player's
// answer itself, never the model. The card sits in the tutor's column: buttons for choices, a box for a typed answer, or a
// click on the fretboard; "Show me" reveals the answer. The result goes back to the tutor and into its local history.
const TU_QZ_TYPES=['note','chord','interval','number','count','text','place'];
const TU_QZ_TOOL={name:'quiz',description:'Ask the player one short question to check they understood what you just explained, with the right answer stated, so fretmap (not you) grades it. fretmap shows it as a card in your column: choices as buttons, a box for a typed answer, or a click on the fretboard, and always a "Show me" button that reveals the answer and your explanation (counted as a miss, without blame: the player can look anything up, so the question is for learning). You get the result as the tool result when they answer (their answer, right or not, the answer), or that they wrote something else instead. For a note, chord or interval answer give check: what the answer is worked out from, so fretmap confirms it before showing the question (a question whose answer disagrees with fretmap is sent back). Call it in a response of its own, at most once per message from the player.',
  input_schema:{type:'object',properties:{
    question:{type:'string',description:'One short question. Write a spot on the neck as {string,fret}; fretmap shows it as "string 5, fret 3" without its note name, so it doesn\'t give the answer away.'},
    format:{type:'string',enum:['choice','type','neck'],description:'choice: the player picks one of choices. type: the player types the answer. neck: the player clicks the fretboard (Drill, Explore or Quiz must show it).'},
    answer_type:{type:'string',enum:TU_QZ_TYPES,description:'How an answer is compared. note: a note name (A♯, Bb, F#); chord: a chord name (Am7, C/G, "A minor"); interval: an interval or degree (minor 3rd, m3, ♭3, 7, 9, "3 semitones"); number; count: a count like "1 e & a"; text: words, compared without case or punctuation. With format neck: note (any spot sounding that note is right) or place (only the cells given).'},
    choices:{type:'array',items:TU_STR,description:'format choice: 2 to 6 options, each different.'},
    answers:{type:'array',items:TU_STR,description:'Every accepted answer, as the player could put it (with format choice, exactly as written in choices). Not needed for answer_type place.'},
    cells:{type:'array',items:TU_NOTE,description:'answer_type place: the right spots as [string, fret].'},
    spelling:{type:'string',enum:['exact','pitch'],description:'For note and chord answers: exact (default) means the letter matters, as in a key, a scale or a chord (the 3rd of D is F♯, not G♭: G♭ is marked "right pitch, spelled F♯ here" and counts as a miss); pitch means any name of the same sound counts (naming a fret: A♯ or B♭).'},
    check:{type:'object',description:'What a note, chord or interval answer is worked out from; fretmap works it out and refuses the question if your answers don\'t match. One of: note_at [string, fret] (the note at that spot); root and interval (the note that interval above root, spelled from root\'s letter, like {"root":"D","interval":"major 3rd"}); from and to as note names (the interval from one to the other by letter, like {"from":"G","to":"F♯"} for a degree in G) or as [string, fret] (the distance in semitones); frets (a chord\'s six frets, string 6 to string 1, like x32010) or notes (a chord\'s notes, root first). claims (as check_theory) may be added for anything else the question rests on.',
      properties:{note_at:TU_NOTE,root:TU_STR,interval:TU_STR,from:{},to:{},frets:TU_STR,notes:{type:'array',items:TU_STR},claims:TU_TOOL.input_schema.properties.claims}},
    explanation:{type:'string',description:'One to three sentences shown after they answer, right or not: why the answer is what it is, built on what you explained.'},
    topic:{type:'string',description:'A few words naming the idea, the same words each time you come back to it, like "degrees of the major scale" or "Box Elder: why D works".'},
    bars:{type:'string',description:'The song bars it is about, if any, like "9–12".'}},
    required:['question','format','answer_type','explanation','topic']}};

// ---- reading answers: notes, intervals, chords, numbers, counts, words
function tuQzNote(t){ // "A#", "B♭", "bb", "B flat", "F double sharp" → {L (letter 0-6), pc, name}
  const s=String(t||'').trim().replace(/\s*(double[ -]?sharp)$/i,'##').replace(/\s*(double[ -]?flat)$/i,'bb').replace(/\s*sharp$/i,'#').replace(/\s*flat$/i,'b').replace(/\s+/g,'');
  const m=/^([A-Ga-g])(##|bb|♯♯|♭♭|x|#|b|♯|♭)?$/.exec(s); if(!m) return null;
  const a=m[2]||'', acc=/^(##|♯♯|x)$/.test(a)?2:/^(bb|♭♭)$/.test(a)?-2:/[#♯]/.test(a)?1:/[b♭]/.test(a)?-1:0, L=LET.indexOf(m[1].toUpperCase()), pc=(LETPC[L]+acc+12)%12;
  return {L,pc,name:nm(L,pc)};
}
const TU_QZ_NUMW={unison:1,prime:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,octave:8,ninth:9,tenth:10,eleventh:11,twelfth:12,thirteenth:13};
const tuQzPerfect=n=>[1,4,5].includes((n-1)%7+1);
const tuQzMajSemis=n=>MAJ[(n-1)%7]+12*Math.floor((n-1)/7);
function tuQzIv(t){ // "minor 3rd", "m3", "M3", "♭3", "b3", "#4", "7", "tritone", "3 semitones" → {num, semis} (num null when only the distance is given)
  let s=String(t||'').trim().replace(/♭/g,'b').replace(/♯/g,'#').replace(/^(a|an|the)\s+/i,'').replace(/\s+interval$/i,'').replace(/\s+/g,' ');
  let m;
  if((m=/^(\d{1,2})\s*(semitones?|half[ -]?steps?|frets?)$/i.exec(s))) return {num:null,semis:+m[1]};
  if(/^(tritone|tt)$/i.test(s)) return {num:null,semis:6};
  if(/^(octave|8ve|p8)$/i.test(s)) return {num:8,semis:12};
  if(/^(unison|root|r|p1|1)$/i.test(s)) return {num:1,semis:0};
  if((m=/^(bb|b|##|#)?(\d{1,2})$/.exec(s))){ const n=+m[2]; if(n<1||n>15) return null; const a=m[1]||'', acc=a==='bb'?-2:a==='b'?-1:a==='##'?2:a==='#'?1:0; return {num:n,semis:tuQzMajSemis(n)+acc}; } // a degree symbol: as the major scale has it, then raised or lowered
  let q=null, n=null;
  if((m=/^(M|maj|m|min|P|perf|A|aug|\+|d|dim|°)\.?\s*(\d{1,2})(st|nd|rd|th)?$/.exec(s))){ q=m[1]; n=+m[2]; }
  else if((m=/^(major|minor|perfect|augmented|diminished|maj|min|aug|dim)\.?\s+(\d{1,2}(?:st|nd|rd|th)?|[a-z]+)$/i.exec(s))){ q=m[1].toLowerCase(); const w=m[2].toLowerCase(); n=TU_QZ_NUMW[w]||parseInt(w,10); }
  if(!n||n<1||n>15) return null;
  const Q={M:'major',maj:'major',major:'major',m:'minor',min:'minor',minor:'minor',P:'perfect',perf:'perfect',perfect:'perfect',A:'aug',aug:'aug',augmented:'aug','+':'aug',d:'dim',dim:'dim',diminished:'dim','°':'dim'}[q];
  if(!Q) return null; const base=tuQzMajSemis(n), P=tuQzPerfect(n);
  if(P&&(Q==='major'||Q==='minor')||!P&&Q==='perfect') return null; // a "major 5th" or a "perfect 3rd" isn't an interval
  return {num:n,semis:base+(Q==='aug'?1:Q==='dim'?(P?-1:-2):Q==='minor'?-1:0)};
}
function tuQzIvName(v){ // {num, semis} → "minor 3rd"
  if(v.num==null) return `${v.semis} semitone${v.semis===1?'':'s'}`; const n=v.num, d=v.semis-tuQzMajSemis(n), P=tuQzPerfect(n);
  const q=P?{'-2':'doubly diminished','-1':'diminished',0:'perfect',1:'augmented'}[d]:{'-2':'diminished','-1':'minor',0:'major',1:'augmented'}[d];
  const ord=n===1?'unison':n===8?'octave':n+(n===2?'nd':n===3?'rd':'th'); return n===1&&!d?'unison':n===8&&!d?'octave':`${q||'altered'} ${ord}`; }
function tuQzChord(t){ // a chord name, also in words ("A minor", "C major 7", "D dominant 7") → parseChord's {root, rel, name, bass}, and its letter
  let s=String(t||'').trim().replace(/\s+chord$/i,'');
  s=s.replace(/^([A-Ga-g])\s*(sharp|flat)\b/i,(m,l,a)=>l+(/sharp/i.test(a)?'#':'b'))
    .replace(/\s*(major\s*7(th)?|maj\s*7(th)?)$/i,'maj7').replace(/\s*(minor\s*7(th)?|min\s*7(th)?)$/i,'m7').replace(/\s*dominant\s*7(th)?$/i,'7')
    .replace(/\s*(minor|min)$/i,'m').replace(/\s*(major|maj)$/i,'').replace(/\s*diminished$/i,'dim').replace(/\s*augmented$/i,'aug').replace(/\s+/g,'');
  const c=parseChord(s); if(!c) return null;
  return {...c,L:LET.indexOf(c.name[0]),set:[...new Set(c.rel.map(r=>(c.root+r)%12))].sort((a,b)=>a-b).join()};
}
const TU_QZ_WORDN={zero:0,none:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
function tuQzNum(t){ const s=String(t||'').trim().toLowerCase(); if(s in TU_QZ_WORDN) return TU_QZ_WORDN[s]; const m=/^-?\d+(\.\d+)?$/.exec(s.replace(/,/g,'')); return m?+m[0]:null; }
const tuQzCount=t=>String(t||'').toLowerCase().replace(/\band\b/g,'&').replace(/\+/g,'&').replace(/\btrip(let)?\b/g,'trip').replace(/[,.;|\-]/g,' ').replace(/\s*&\s*/g,' & ').trim().split(/\s+/).filter(Boolean).join(' ');
const tuQzWords=t=>String(t||'').toLowerCase().replace(/♭/g,'b').replace(/♯/g,'#').replace(/[^a-z0-9#&/ ]+/g,' ').replace(/\b(the|a|an)\b/g,' ').replace(/\s+/g,' ').trim();

// does an answer match the expected one? {right, close} (close: same pitch or distance under another name, said to the player)
function tuQzSame(type,want,got,spell){
  if(type==='note'){ const a=tuQzNote(want), b=tuQzNote(got); if(!a||!b) return {right:false}; if(a.pc!==b.pc) return {right:false};
    if(spell==='pitch'||a.L===b.L) return {right:true}; return {right:false,close:`Right pitch, but here it’s spelled ${a.name}, not ${b.name}.`}; }
  if(type==='interval'){ const a=tuQzIv(want), b=tuQzIv(got); if(!a||!b) return {right:false};
    if(a.num==null||b.num==null) return a.semis%12===b.semis%12?{right:true,...(a.num!=null?{close:`That’s the distance; its name here is ${tuQzIvName(a)}.`}:{})}:{right:false};
    if((a.num-1)%7===(b.num-1)%7&&a.semis%12===b.semis%12) return {right:true};
    if(a.semis%12===b.semis%12) return {right:false,close:`Same distance, but by its letters it’s a ${tuQzIvName(a)}, not a ${tuQzIvName(b)}.`};
    return {right:false}; }
  if(type==='chord'){ const a=tuQzChord(want), b=tuQzChord(got); if(!a||!b) return {right:false};
    if(a.root!==b.root||a.set!==b.set||(a.bass??a.root)!==(b.bass??b.root)) return {right:false};
    if(spell==='pitch'||a.L===b.L) return {right:true}; return {right:false,close:`Right notes, but here it’s spelled ${a.name}, not ${b.name}.`}; }
  if(type==='number'){ const a=tuQzNum(want), b=tuQzNum(got); return {right:a!=null&&a===b}; }
  if(type==='count') return {right:!!tuQzCount(want)&&tuQzCount(want)===tuQzCount(got)};
  return {right:!!tuQzWords(want)&&tuQzWords(want)===tuQzWords(got)};
}
const tuQzSpot=n=>`string ${n[0]}, fret ${n[1]}`;
const tuQzQText=t=>esc(String(t||'')).replace(/\{\s*(\d)\s*,\s*(\d{1,2})\s*\}/g,(m,s,f)=>tuNoteOk([+s,+f])?`<b>${tuQzSpot([+s,+f])}</b>`:m).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>'); // never the note's name: that's often the answer

// what fretmap works out from check: {type, want (a name fretmap spells), pc, say} or {err}
function tuQzDerive(x){
  const c=x.check||{}, t=x.answer_type;
  if(c.note_at){ if(!tuNoteOk(c.note_at)) return {err:'check.note_at must be [string, fret].'}; const p=tuMidi(c.note_at[0],c.note_at[1])%12;
    return {type:'note',pc:p,spell:'pitch',want:noteName(p),say:`${tuQzSpot(c.note_at)} is ${noteName(p)}`}; }
  if(c.root!=null&&c.interval!=null){ const r=tuQzNote(c.root), v=tuQzIv(c.interval); if(!r) return {err:`check.root "${c.root}" isn't a note name.`}; if(!v||v.num==null) return {err:`check.interval "${c.interval}" isn't an interval name like "major 3rd" or "♭7".`};
    const p=(r.pc+v.semis)%12, L=(r.L+v.num-1)%7, n=nm(L,p); if(Math.abs(accOf(L,p))>2) return {err:`a ${tuQzIvName(v)} above ${r.name} can't be spelled.`};
    return {type:'note',pc:p,want:n,say:`a ${tuQzIvName(v)} above ${r.name} is ${n}`}; }
  if(c.from!=null&&c.to!=null){
    if(tuNoteOk(c.from)&&tuNoteOk(c.to)){ const d=Math.abs(tuMidi(c.to[0],c.to[1])-tuMidi(c.from[0],c.from[1])); return {type:'interval',iv:{num:null,semis:d},want:`${d} semitones`,say:`${tuQzSpot(c.from)} to ${tuQzSpot(c.to)} is ${d} semitone${d===1?'':'s'}`}; }
    const a=tuQzNote(c.from), b=tuQzNote(c.to); if(!a||!b) return {err:'check.from and check.to must both be note names, or both [string, fret].'};
    const iv={num:(b.L-a.L+7)%7+1,semis:(b.pc-a.pc+12)%12}; if(iv.num===1&&iv.semis>6) iv.semis-=12; // C to C♭ is a diminished unison, not a 7th
    const nmv=tuQzIvName(iv); if(/altered/.test(nmv)) return {err:`${a.name} to ${b.name} isn't an interval fretmap can name.`};
    return {type:'interval',iv,want:nmv,say:`${a.name} up to ${b.name} is a ${nmv}`}; }
  if(c.frets!=null){ const fr=parseFrets(String(c.frets)); if(!fr) return {err:`check.frets "${c.frets}" isn't six frets like x32010.`}; return {type:'chord',frets:String(c.frets),say:`the frets ${c.frets}`}; }
  if(Array.isArray(c.notes)&&c.notes.length){ const N=c.notes.map(tuQzNote); if(N.some(n=>!n)) return {err:'check.notes must be note names, root first.'};
    return {type:'chord',notes:N,say:`the notes ${N.map(n=>n.name).join(' ')}`}; }
  return t==='note'||t==='chord'||t==='interval'?{err:`answer_type ${t} needs check (note_at, root with interval, from with to, frets or notes) so fretmap can confirm the answer.`}:{};
}
// does an answer agree with what check works out? '' or why not
function tuQzFits(x,D,a){
  if(!D||!D.type) return '';
  const t=x.answer_type==='place'?'note':x.answer_type, sp=D.spell||x.spelling||'exact';
  if(D.type!==t) return `check works out ${D.type==='note'?'a note':D.type==='chord'?'a chord':'an interval'}, but answer_type is ${x.answer_type}.`;
  if(t==='note'){ const n=tuQzNote(a); if(!n) return `"${a}" isn't a note name.`; if(n.pc!==D.pc) return `"${a}" is wrong: ${D.say}.`;
    if(sp==='exact'&&D.want&&tuQzNote(D.want).L!==n.L) return `"${a}" is the right pitch spelled the wrong way: ${D.say}.`; return ''; }
  if(t==='interval'){ const v=tuQzIv(a); if(!v) return `"${a}" isn't an interval name.`; const s=tuQzSame('interval',D.want,a); if(s.right&&s.close&&D.iv.num!=null) return `"${a}" gives only the distance: name it (${D.want}).`; return s.right?'':`"${a}" is wrong: ${D.say}.`; }
  if(t==='chord'){ const k=tuQzChord(a); if(!k) return `"${a}" isn't a chord name fretmap reads.`;
    if(D.frets){ const e=tuChordErr(k.name,D.frets), fx=e&&tuChordErr.slashFix(k.name,D.frets); if(fx) return `"${a}": the lowest note of ${D.frets} isn't its root, so it's ${fx}.`; if(e) return `"${a}": ${e}`; return ''; }
    const set=[...new Set(D.notes.map(n=>n.pc))].sort((p,q)=>p-q).join(), root=D.notes[0];
    if(k.root!==root.pc||k.set!==set||k.bass!=null&&k.bass!==root.pc) return `"${a}" doesn't spell ${D.say} with ${root.name} as its root.`;
    if(sp==='exact'&&k.L!==root.L) return `"${a}" names the right notes from the wrong letter: the root is ${root.name}.`; return ''; }
  return '';
}
// the question as the tutor sent it, checked: {Q, errs}
function tuQzMake(x){
  x=x&&typeof x==='object'?x:{}; const errs=[], str=v=>typeof v==='string'&&v.trim();
  if(!str(x.question)) errs.push('question is missing.'); if(!str(x.explanation)) errs.push('explanation is missing: say why the answer is what it is.'); if(!str(x.topic)) errs.push('topic is missing.');
  if(!['choice','type','neck'].includes(x.format)) errs.push('format must be choice, type or neck.');
  if(!TU_QZ_TYPES.includes(x.answer_type)) errs.push(`answer_type must be one of ${TU_QZ_TYPES.join(', ')}.`);
  if(x.format==='neck'&&!['note','place'].includes(x.answer_type)) errs.push('format neck takes answer_type note or place.');
  if(x.answer_type==='place'&&x.format!=='neck') errs.push('answer_type place is for format neck.');
  if(x.spelling!=null&&!['exact','pitch'].includes(x.spelling)) errs.push('spelling must be exact or pitch.');
  const ans=(Array.isArray(x.answers)?x.answers:[]).filter(str).map(a=>a.trim()), ch=(Array.isArray(x.choices)?x.choices:[]).filter(str).map(c=>c.trim());
  if(x.answer_type==='place'){ const C=Array.isArray(x.cells)?x.cells:[]; if(!C.length||!C.every(tuNoteOk)) errs.push('answer_type place needs cells: the right spots as [string, fret].'); }
  else if(!ans.length) errs.push('answers is missing: give every accepted answer.');
  if(x.format==='choice'){ if(ch.length<2||ch.length>6) errs.push('format choice needs 2 to 6 choices.'); if(new Set(ch.map(c=>c.toLowerCase())).size!==ch.length) errs.push('choices must all be different.');
    const out=ans.filter(a=>!ch.includes(a)); if(out.length) errs.push(`answers must be written exactly as in choices: ${out.map(a=>`"${a}"`).join(', ')} isn't one.`); }
  if(errs.length) return {errs};
  const D=tuQzDerive(x); if(D.err) return {errs:[D.err]};
  if(x.answer_type==='place'){ if(D.type&&D.type!=='note') errs.push('for answer_type place, check must work out a note.');
    else if(D.type) x.cells.forEach(n=>{ if(tuMidi(n[0],n[1])%12!==D.pc) errs.push(`${tuQzSpot(n)} isn't ${D.want}: ${D.say}.`); }); }
  else ans.forEach(a=>{ const e=tuQzFits(x,D,a); if(e) errs.push(e); });
  if(x.format==='choice'&&D.type&&!errs.length) ch.filter(c=>!ans.includes(c)).forEach(c=>{ if(!tuQzFits(x,D,c)) errs.push(`choice "${c}" is right too (${D.say}): add it to answers or replace it.`); });
  if(x.check&&x.check.claims){ const ce=[], ck=[]; tuClaims(x.check.claims,ce,ck,positions(cur.key)); errs.push(...ce); }
  if(x.answer_type!=='place'&&!['note','chord','interval'].includes(x.answer_type)&&x.format!=='choice'&&ans.some(a=>!tuQzSame(x.answer_type,a,a).right)) errs.push(`fretmap can't read "${ans.find(a=>!tuQzSame(x.answer_type,a,a).right)}" as a ${x.answer_type}.`);
  if(errs.length) return {errs};
  const Q={question:x.question.trim().slice(0,400),format:x.format,type:x.answer_type,choices:ch,answers:ans,cells:x.answer_type==='place'?x.cells:null,spell:D.spell||x.spelling||'exact',
    why:x.explanation.trim().slice(0,600),topic:x.topic.trim().slice(0,80),bars:str(x.bars)?x.bars.trim().slice(0,20):'',checked:D.say||''};
  return {Q,errs:[]};
}
// grade what the player gave: a choice's text, typed text, a neck cell {s,f} (s from 0 = lowest string), or null for Show me
function tuQzGrade(Q,given){
  if(given==null) return {shown:true,right:false,said:''};
  if(Q.format==='neck'){ const n=[6-given.s,given.f], p=pc(given.s,given.f), said=`${tuQzSpot(n)} (${noteName(p)})`;
    if(Q.type==='place') return {right:Q.cells.some(c=>c[0]===n[0]&&c[1]===n[1]),said};
    const w=tuQzNote(Q.answers[0]); return {right:!!w&&w.pc===p,said:w&&w.pc===p?`${tuQzSpot(n)} (${w.name})`:said}; }
  const said=String(given).trim().slice(0,80); if(!said) return null;
  if(Q.format==='choice') return {right:Q.answers.includes(said),said};
  let close=''; for(const a of Q.answers){ const s=tuQzSame(Q.type,a,said,Q.spell); if(s.right) return {right:true,said,...(s.close?{close:s.close}:{})}; if(s.close) close=s.close; }
  return {right:false,said,...(close?{close}:{})};
}
const tuQzAnswerText=Q=>Q.type==='place'?Q.cells.map(tuQzSpot).join(' or '):Q.format==='neck'?`any ${Q.answers[0]} on the neck`:Q.answers.join(' or ');
const tuQzOpen=()=>{const q=st.tu.quiz; return q&&q.state==='open'?q:null;};

// the tutor's quiz call, from tuCall: {show} or {retry: error text} or {refuse: error text}
function tuQzCall(tool,tries){
  const T=st.tu;
  if(T.quizTurn===T.turn){ const why='Not shown: one question at a time, at most one per message from the player, and none straight after an answer: follow up in words now, and ask again later if it still helps.'; return tries<1?{retry:why}:{refuse:why}; }
  const k=tuQzMake(tool.input);
  if(k.errs.length) return tries<1?{retry:'fretmap checked the question and found:\n'+k.errs.join('\n')+'\nFix these and call quiz again, or answer without a question.'}:{refuse:'fretmap couldn’t show that question; it failed these checks: '+k.errs.join(' ')};
  const Q=k.Q, m={who:'quiz',id:tool.id,...Q,state:'open',about:tuAbout()};
  T.quiz=m; T.quizTurn=T.turn; T.pending={id:tool.id,out:'The player hasn’t answered the question yet.'};
  tuHAdd({id:'q'+tool.id,k:'quiz',c:T.cid,q:Q.question.slice(0,240),topic:Q.topic,bars:Q.bars,about:m.about,ans:tuQzAnswerText(Q),out:'not answered'});
  return {show:m};
}
// the player answered (or pressed Show me): grade, show, remember, and tell the tutor so it can follow up
function tuQzAnswer(given){
  const T=st.tu, q=tuQzOpen(); if(!q||T.busy) return;
  const g=tuQzGrade(q,given); if(!g) return;
  q.state='done'; q.res=g; q.draft='';
  const out=g.shown?'shown':g.right?'right':'missed';
  tuHSet('q'+q.id,{out,a:g.said});
  tuLog({kind:'player',action:g.shown?'asked to see the quiz answer':'answered the quiz',quiz:q.id,topic:q.topic,right:g.right,said:g.said});
  T.pending={id:q.id,out:JSON.stringify({question:q.question,topic:q.topic,...(g.shown?{playerAsked:'Show me (no answer given)'}:{playerAnswered:g.said}),right:g.right,
    answer:tuQzAnswerText(q),...(g.close?{note:g.close}:{}),seen:'fretmap showed them whether they were right, the answer and your explanation.'})};
  T.quiz=null; T.typing=true;
  tuSend(g.shown?'(From fretmap, not the player.) The player pressed Show me on your question; the tool result has it.':'(From fretmap, not the player.) The player answered your question; the tool result has fretmap’s grading.',{quiz:true});
}
// a click on the fretboard while a neck question is open answers it
function tuQzNeck(p){ const q=tuQzOpen(); if(!q||q.format!=='neck'||st.tu.busy||tuEl.hidden) return false; play(p); tuQzAnswer(p); return true; }
// the player wrote something else instead: the question is set aside
function tuQzSkip(){ const T=st.tu, q=tuQzOpen(); if(!q) return; q.state='skipped'; T.quiz=null; tuHSet('q'+q.id,{out:'not answered'}); tuLog({kind:'player',action:'wrote instead of answering the quiz',quiz:q.id});
  if(T.pending&&T.pending.id===q.id) T.pending.out='The player didn’t answer the question; they wrote the message below instead.'; }
function tuQzHTML(m){
  const head=`<div class="tu-ph"><b>Quick check</b><small>${esc(m.topic)}</small></div><p class="tu-qq">${tuQzQText(m.question)}</p>`;
  if(m.state==='open'){
    const show=`<button class="btn" data-tu="qzshow" data-tip="See the answer and why. Looking things up is part of learning.">Show me</button>`;
    let body;
    if(m.format==='choice') body=`<div class="tu-qch">${m.choices.map((c,i)=>`<button class="btn" data-tu="qz" data-i="${i}">${esc(c)}</button>`).join('')}</div><div class="tu-acts">${show}</div>`;
    else if(m.format==='type') body=`<div class="tu-qin"><input id="tuQzIn" type="text" autocomplete="off" aria-label="Your answer" placeholder="${m.type==='note'?'A note, like B♭ or F#':m.type==='chord'?'A chord, like Am7':m.type==='interval'?'Like minor 3rd, m3 or ♭3':m.type==='count'?'Like 1 e & a':m.type==='number'?'A number':'Your answer'}" value="${esc(m.draft||'')}"><button class="btn primary" data-tu="qzgo">Check</button></div><div class="tu-acts">${show}</div>`;
    else body=`<p class="hint">Click your answer on the fretboard${['drill','explore','name','find'].includes(st.mode)&&!gvNeck()?'':' (open Drill, Explore or Quiz to see it)'}.</p><div class="tu-acts">${show}</div>`;
    return `<div class="tu-prop tu-quiz">${head}${body}</div>`; }
  if(m.state==='skipped') return `<div class="tu-prop tu-quiz done">${head}<p class="hint">Not answered.</p></div>`;
  const r=m.res||{}, verdict=r.shown?`<p class="tu-qv"><b>Answer:</b> ${esc(tuQzAnswerText(m))}</p>`
    :r.right?`<p class="tu-qv ok">✓ Right: ${esc(r.said)}</p>`:`<p class="tu-qv no">Not quite: you said ${esc(r.said)}. The answer is ${esc(tuQzAnswerText(m))}.</p>`;
  return `<div class="tu-prop tu-quiz done">${head}${verdict}${r.close?`<p class="hint">${esc(r.close)}</p>`:''}<p class="tu-qwhy">${tuInl(m.why)}</p></div>`;
}
// practice_history what "quizzes": your questions by topic, misses first, so missed ideas get revisited
function tuQzHistory(about){
  const H=tuHist().filter(h=>h.k==='quiz'&&(!about||`${h.topic} ${h.q}`.toLowerCase().includes(String(about).toLowerCase())));
  if(!H.length) return {quizzes:'No questions asked yet.'};
  const by={}; H.forEach(h=>{ const o=by[h.topic]||(by[h.topic]={topic:h.topic,asked:0,right:0,missed:0,last:'',lastT:0,lastMiss:0}); o.asked++; if(h.out==='right') o.right++; if(h.out==='missed'||h.out==='shown'){o.missed++; o.lastMiss=h.t0;} o.last=h.out; o.lastT=h.t0; });
  const rows=Object.values(by).sort((a,b)=>(b.last!=='right')-(a.last!=='right')||b.missed-a.missed||b.lastT-a.lastT).slice(0,15)
    .map(o=>({topic:o.topic,asked:o.asked,right:o.right,missedOrShown:o.missed,last:`${o.last==='right'?'right':o.last==='not answered'?'not answered':'missed'} on ${dayText(o.lastT)}`}));
  return {byTopic:rows,recent:H.slice(-10).reverse().map(tuHLine)};
}
