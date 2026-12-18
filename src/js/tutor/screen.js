// ---- what's on the player's screen now: read when a message is sent, from the state fretmap draws from (the neck's dots
// from the drawn neck itself), so the tutor never has to guess. Sent with every message, after the cached prefix.
const TU_TABS={explore:'Explore',name:'Quiz: Name it',find:'Quiz: Find it',drill:'Drill',practice:'Exercises',songs:'Songs'}, TU_SMAX=3600;
const tuPlain=h=>{const e=document.createElement('div'); e.innerHTML=String(h||''); return e.textContent.replace(/\s+/g,' ').trim();};
const tuSeen=e=>!!e&&!e.closest('[hidden]');
function tuLabels(){
  if(st.mode==='drill'&&gpView()) return {key:'Key degrees',notes:'Notes',fret:'Fret numbers'}[gpLab()];
  if(st.mode==='drill') return chordPlay()&&saved.fing!==false?'Fingers':saved.labels==='notes'?'Notes':D.ref==='chord'?'Chord degrees':'Key degrees';
  if(exSong()) return saved.exlab==='notes'?'Notes':saved.exlab==='key'?'Key degrees':'Chord degrees';
  return saved.labels==='notes'?'Notes':'Degrees';
}
function tuNeck(lean){ // the frets in view and every dot drawn on them, string 1 (high e) first, as "fret:label (what it looks like)"
  if(st.mode==='practice'||st.mode==='songs'||st.mode==='drill'&&gpView()||!tuSeen(neck)) return null; // a song's notation stands in for the neck
  let [a,b]=zoom; const w=neck.parentElement;
  if(horiz&&w&&w.scrollWidth>w.clientWidth+1){const R=w.getBoundingClientRect(), v=[]; for(let f=a;f<=b;f++){const r=cells[0][f].getBoundingClientRect(); if(r.right>R.left+4&&r.left<R.right-4) v.push(f);} if(v.length){a=v[0]; b=v[v.length-1];}}
  const o={frets:`${a}–${b}`,labels:tuLabels()}, dots={}; let n=0, left=0;
  for(let s=5;s>=0;s--){const L=[];
    for(let f=a;f<=b;f++){const c=cells[s][f], e=c.firstElementChild; if(!e) continue; const k=e.classList, x=[];
      if(k.contains('root')) x.push('root'); if(k.contains('now')) x.push('play now'); if(k.contains('nextup')||k.contains('nextv')) x.push('next');
      if(k.contains('pass')) x.push('passing'); if(k.contains('home')) x.push('start and end'); if(k.contains('outk')) x.push('outside the key'); if(k.contains('mute')) x.push('muted');
      const faint=['under','faint','fadeprev','ghost'].some(z=>k.contains(z))||c.classList.contains('out'); if(faint) x.push('faded');
      if(lean&&faint){left++; continue;}
      L.push(`${f}:${e.textContent}${x.length?` (${x.join(', ')})`:''}`); n++;}
    if(L.length) dots[`string ${6-s}`]=L.join(' ');}
  o.dots=n?dots:'none'; if(left) o.fadedDotsLeftOut=left;
  const lit=[...strsEl.children].findIndex(e=>e.classList.contains('play')); if(lit>=0) o.stringLit=`string ${6-lit}`;
  if(barreEl.style.display!=='none') o.barre='drawn';
  const cap=document.getElementById('neckCap'); if(tuSeen(cap)&&cap.textContent) o.caption=cap.textContent;
  return o;
}
function tuScreen(lean){
  const safe=f=>{try{return f();}catch(e){return `(fretmap couldn't read this: ${e.message})`;}}, o={tab:TU_TABS[st.mode]||st.mode};
  o.top=st.mode==='songs'?'hidden on Songs':st.mode==='drill'&&gpView()?`the song on the highway: ${st.gp.song.title||st.gp.name} · key ${keyName()} ${modeName()} · dots show ${{key:'degrees',notes:'notes',fret:'frets'}[gpLab()]} (no scale or position here)`
    :`${keyName()} ${modeName()} · ${F.pos<0?'Whole neck':posLabel(cur.pos.find(p=>p.lo===F.pos)||{lo:F.pos,hi:F.pos+4,label:'Frets'})}`;
  o.tuning=tunLabel();
  if(st.mode==='drill'&&gpView()) o.highway=safe(()=>{
    const g=st.gp, tr=gpTr(), u=gpBarAt(Math.max(0,g.cur)), B=g.bars[u], v=gpGeom(gpHwW()), P=gpPartAt(u), LP=g.loop&&g.parts.find(p=>p.a===g.loop[0]&&p.b===g.loop[1]);
    const vis=g.bars.filter(b=>b.q1>v.q0+1e-6&&b.q0<v.q1-1e-6).map(b=>b.bi+1);
    return {file:g.name,track:tr.name||`Track ${g.ti+1}`,state:g.playing?'playing':'stopped',at:`bar ${B.bi+1}${B.pass>1?' (played again)':''} of ${g.song.bars.length}, beat ${gpBeatOf(B)}${P?`, in ${P.name}`:''}`,
      zoom:`${gpZoom()} bar${gpZoom()>1?'s':''} ahead of the now line`,
      ...(g.chords&&g.chords.some(c=>!c.none)?{chordsAboveHighway:g.chords.filter(c=>!c.none&&c.q>=v.q0-1e-6&&c.q<v.q1).map(c=>`${c.name}${c.arp?' (arpeggio)':''} at bar ${g.bars[gpBarAt(c.q)].bi+1}`).join(', ')||'none in view',
        ...(g.arps&&g.arps.length?{arpeggiosInView:g.arps.filter(A=>A.b>=v.q0-1e-6&&A.a<v.q1).map(A=>`${A.name}, bar ${g.bars[gpBarAt(A.a)].bi+1}${gpBarAt(A.b)!==gpBarAt(A.a)?`–${g.bars[gpBarAt(A.b)].bi+1}`:''} (${A.n} notes, banded)`).join('; ')||'none in view'}:{}),
        chordNamesFrom:g.chordSrc.from==='tab'?'the tab\'s own chord_names':g.chordSrc.from==='file'?`the file, on ${g.chordSrc.track}`:g.chordSrc.from==='both'?`the file where it has them, else worked out from ${g.chordSrc.track}'s notes`:`worked out from ${g.chordSrc.track}'s notes`}:{}),barsOnHighway:vis.length?`${Math.min(...vis)}–${Math.max(...vis)}`:'',
      ...(gpFingOn()?{fingerColors:'on: each dot is colored by the finger fretmap works out for it (one finger a fret, the index at the lowest fret of the hand, fewest shifts; chords as their chord diagram), not by degree. '+GP_FN.map((t,i)=>`${t} ${['pearl','blue','green','purple','coral'][i]}`).join(', ')+(()=>{const ns=g.ev.filter(e=>g.cur>=e.q0&&g.cur<e.q1).flatMap(e=>e.notes.filter(n=>!n.tie&&!n.dead)); return ns.length?`. At the now line: ${ns.map(n=>`string ${n.s} fret ${n.f}: ${n.fg?'finger '+GP_FN[n.fg]:'open'}`).join('; ')}`:'';})()}:{}),
      loop:g.loop?gpLoopBeats()?`${gpSelText({a:g.loopQ.a,b:g.loopQ.b})} (part of a bar: it starts and ends on those beats)`:`${LP?LP.name+', ':''}bars ${g.bars[g.loop[0]].bi+1} to ${g.bars[g.loop[1]].bi+1}`:'whole song',
      ...(st.gpSelOn||g.sel?{select:`${st.gpSelOn?'Select is on (a drag on the highway or notation picks beats)':'Select is off'}${g.sel?`; selected: ${gpSelText(g.sel)}`:''}`}:{}),
      ...(()=>{const t=safe(()=>gpSheetText()); return t?{notation:t}:{};})(),timer:timerText()||(saved.timer?`${timeLabel(saved.timer)}, starts at Play`:'none'),speed:gpSyncOn()?`100% of ${g.song.tempo} bpm, playing along with a recording (start together, tap to align, nudges)`:`${Math.round(saved.gpSpeed*100)}% of ${g.song.tempo} bpm`,...(st.gpErr?{error:st.gpErr}:{})};});
  else if(st.mode==='drill') o.drill=safe(()=>{
    const d={state:st.playing?(st.count?`count-in, ${st.count}`:'playing'):st.paused?'paused':'stopped',tempo:`${saved.bpm} bpm`};
    if((st.playing||st.paused)&&st.idx>=0&&st.seq[st.idx]) d.at=lpWhere(st.idx);
    if(loopOn()) d.tabLoop=`${lpWhere(st.loop.a)} to ${lpWhere(st.loop.b)}`;
    const pc=document.getElementById('pcount'); if(tuSeen(pc)&&pc.textContent.trim()) d.countShows=pc.textContent.replace(/\s+/g,' ').trim();
    if(st.picking) d.picking='the player is choosing where the index finger sits';
    else d.rows=tuPlain(buildText(captureBuild()));
    if(D.line==='prog'&&cur.prog){const P=cur.prog, cut=P.length>24;
      d.chordTiles=P.slice(0,24).map(p=>`${p.ch.name}${p.voicing?` (${fretText(p.voicing.frets)})`:''}`).join(' | ')+(cut?` | … ${P.length-24} more`:'');
      d.chordNow=`tile ${cur.pci+1}: ${cur.prog[cur.pci].ch.name}${cur.voicing?` (${fretText(cur.voicing.frets)})`:''}, bar ${cur.prog[cur.pci].bar+1} of ${cur.nbars}`;}
    return d;});
  if(st.ex) o.exercise=safe(()=>{const E=exOf(st.ex.ex), r=st.ex.rid&&LOG.routines[st.ex.rid], x={name:E?E.name:st.ex.ex};
    if(st.ex.goal) x.goal=`${st.ex.goal} bpm`;
    if(r){const i=r.items.findIndex(it=>it.uid===st.ex.uid), run=runOf(r); x.session=r.name; x.item=`${i+1} of ${r.items.length}: ${itemLabel(r,r.items[i])}`;
      const dn=r.items.filter(it=>(run.done||[]).includes(it.uid)).map(it=>itemLabel(r,it)); if(dn.length) x.playedThisTime=dn.join(', ');}
    if(st.edit) x.customizeOpen=true; return x;});
  if(st.mode==='explore') o.explore=safe(()=>{const E=exSong(); if(E) return {song:E.sk.name,chord:E.sel||'none picked'};
    const x={}, p=lkSel(), X=lkShown(); if(p!==null) x.clickedNote=noteName(p); if(X) x.chordOnNeck=`${X.ch.name} (${fretText(X.v.frets)})`;
    if(fcOn()){const C=fcNow(); x.changeTheChord=`${C.ch?C.ch.name:'not a chord'} (${fretText(C.fr)})`;} return Object.keys(x).length?x:'nothing clicked';});
  if((st.mode==='name'||st.mode==='find')&&st.q) o.quiz=safe(()=>{const q=st.q, right=st.mode==='name'?q.picked===q.iv:q.picked&&ivOf(q.picked,q.key)===q.iv;
    return {asks:st.mode==='name'?'which degree the ? dot is':`find the ${lab(q.iv)[1]}`,answered:q.answered?(right?'right':'wrong'):'not yet'};});
  const nk=safe(()=>tuNeck(lean)); if(nk) o.neck=nk;
  const T=st.tu, t={open:!tuEl.hidden};
  if(T.quiz&&T.quiz.state==='open') t.questionOnScreen={question:T.quiz.question,answerBy:T.quiz.format==='choice'?'a button per choice':T.quiz.format==='type'?'typing it':'a click on the fretboard'};
  if(T.prop) t.proposalOnScreen={name:T.prop.P.name,items:T.prop.items.map(it=>`${(exOf(it.ex)||{name:it.ex}).name}: ${tuChips(it).join(', ')}`),editing:!!T.edit};
  const ai=[...T.msgs].reverse().find(m=>m.who==='ai'); if(ai){const sh=ai.t.split('\n').map(l=>/^\s*shape:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>m[1]).filter(x=>!tuShape(x).errs); if(sh.length) t.diagramsInYourLastReply=sh;
    const lk=ai.t.split('\n').map(l=>/^\s*view:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>tuPg(m[1])).filter(k=>!k.errs).map(k=>k.label); if(lk.length) t.linksInYourLastReply=lk;}
  if(T.back) t.linkOpened=`the player opened your link${T.pgNow?` “${T.pgNow}”`:''}; the page shows it (they may have changed things since), and “Back to where you were” is offered`;
  o.tutor=t;
  const al=[...document.querySelectorAll('[role=alert]')].filter(tuSeen).map(e=>e.textContent.replace(/\s+/g,' ').trim().slice(0,200)).filter(Boolean).slice(0,5); if(al.length) o.notices=al;
  return o;
}
function tuScreenText(){ // the block sent with a message: the screen, capped, and what changed since the last one sent
  let o=tuScreen(false), j=JSON.stringify(o);
  if(j.length>TU_SMAX){o=tuScreen(true); j=JSON.stringify(o);}
  if(j.length>TU_SMAX&&o.neck){o.neck={frets:o.neck.frets,labels:o.neck.labels,dots:'too many to list'}; j=JSON.stringify(o);}
  const flat=(x,p='',m={})=>{if(x&&typeof x==='object'&&!Array.isArray(x)){for(const k in x) flat(x[k],p?`${p}.${k}`:k,m);} else m[p]=JSON.stringify(x); return m;};
  const now=flat(o), was=st.tu.scrWas; let ch='';
  if(was){const ks=[...new Set([...Object.keys(was),...Object.keys(now)])].filter(k=>was[k]!==now[k]), nd=ks.filter(k=>/^neck\.dots/.test(k)), rest=ks.filter(k=>!/^neck\.dots/.test(k));
    const top=k=>k.split('.')[0], has=(m,t)=>Object.keys(m).some(k=>top(k)===t), whole=new Set(rest.map(top).filter(t=>!has(was,t)||!has(now,t)));
    const L=[...[...whole].map(t=>`${t}: ${has(now,t)?'now shown':'no longer shown'}`),...rest.filter(k=>!whole.has(top(k))).slice(0,10).map(k=>`${k}: ${was[k]==null?'(new)':was[k].slice(0,60)} → ${now[k]==null?'(gone)':now[k].slice(0,60)}`)]; if(nd.length) L.push('the dots on the neck');
    ch=`\nChanged since your last message: ${L.length?L.join('; '):'nothing'}.`;}
  const tm=new Date(), hh=x=>String(x).padStart(2,'0');
  return {text:`fretmap screen at ${hh(tm.getHours())}:${hh(tm.getMinutes())}:${hh(tm.getSeconds())} (what the player's screen shows right now, read from fretmap itself):\n${j}${ch}`,flat:now};
}
function tuContext(){ // the song's facts come from the song file, even while a tab plays on the highway (the screen shows the tab)
  const g0=st.gp, sel=tuSelCtx(); if(g0&&g0.tab) st.gp=g0.keep||null; let c; try{c=tuContext0();}finally{st.gp=g0;}
  if(sel) c.selection=sel; const jm=jmCtx(); if(jm) c.jam=jm; return c;
}
const tuFx=n=>[n.hammer&&'slur to next',n.bend&&`bend +${Math.max(...n.bend.map(x=>x.val))} semitones`,n.slide&&'slide',n.vib&&'vibrato',n.pm&&'palm mute',n.tie&&'tied',n.dead&&'dead',n.ghost&&'ghost'].filter(Boolean);
function tuSelCtx(){ // the beats picked with Select and sent with Ask the tutor: every note in them with its count, and the chords over them
  const T=st.tu&&st.tu.sel, g=st.gp; if(!T||!gpOn()||g.off||g.name!==T.name) return null;
  const tr=g.ti===T.ti?gpTr():g.song.tracks[T.ti]; if(!tr) return null;
  const ua=gpBarAt(T.a), ub=gpBarAt(T.b-1e-6), notes={}, at=q=>{const B=g.bars[gpBarAt(q)], h=g.song.bars[B.bi]; return `bar ${B.bi+1}, ${tuCount((q-B.q0)*GP_TPQ,GP_TPQ*4/h.den)}`;};
  for(let u=ua;u<=ub;u++){ const B=g.bars[u], h=g.song.bars[B.bi], qa=Math.max(T.a,B.q0), qb=Math.min(T.b,B.q1), ta=h.start+(qa-B.q0)*GP_TPQ, tb=h.start+(qb-B.q0)*GP_TPQ;
    const whole=Math.abs(qa-B.q0)<1e-6&&Math.abs(qb-B.q1)<1e-6, beats=tr.beats.filter(b=>b.bar===B.bi&&b.t>=ta-1e-6&&b.t<tb-1e-6);
    notes[`bar ${B.bi+1}${B.pass>1?` (played again, time ${B.pass})`:''}${whole?'':`, ${gpSelText({a:qa,b:qb}).replace(/^bars? \d+(–\d+)?, /,'')}`}`]=tuBarGrid(beats,h,tuFx,whole?null:[ta,tb]); }
  const ch=(g.chords||[]).filter(c=>!c.none), start=ch.filter(c=>c.q<=T.a+1e-6).pop(), inside=ch.filter(c=>c.q>T.a+1e-6&&c.q<T.b-1e-6);
  const chords=[start&&`${start.name}${start.arp?' (arpeggiated)':''} sounding as it starts`,...inside.map(c=>`${c.name}${c.arp?' (arpeggiated)':''} from ${at(c.q)}`)].filter(Boolean);
  return {where:T.label,file:g.name,track:tr.name||`Track ${T.ti+1}`,
    about:'The player picked exactly these beats on the highway (Select, then Ask the tutor) to ask about them. When they say "this", "these notes" or "here", they mean this. Answer about these beats.',
    noteFormat:'Per bar: the time signature, then each note and rest as "count = what, written length" (counts inside the bar, worked out by fretmap); {string,fret} with string 1 the highest; + joins notes struck together.',
    notes,chordsOverIt:chords.join(', ')||'no chord named here'};
}
function tuContext0(){
  const c={focus:{key:keyName(),scale:modeName(),tuning:`${tunLabel()}: every {string,fret}, fret set and Shape in this context, on the screen and in your tools is as played in this tuning${tunKind()==='other'?'; CAGED shapes don\'t apply in it, so positions are five-fret windows named by their frets':tunKind()==='drop'?'; the positions are the CAGED shapes on the top five strings, the lowest string tuned a whole step down':''}`,positions:positions(cur.key).map(p=>({pos:p.lo,name:posLabel(p)})),
    positionAtTop:F.pos<0?'Whole neck':posLabel(cur.pos.find(p=>p.lo===F.pos)||{lo:F.pos,hi:F.pos+4,label:'Frets'})}};
  if(gpOn()&&!st.gp.off){
    const g=st.gp, tr=gpTr(), all=saved.tuScope==='track';
    let us; if(all) us=g.bars.map((b,u)=>u); else if(g.loop) us=g.bars.map((b,u)=>u).filter(u=>u>=g.loop[0]&&u<=g.loop[1]);
    else {const u0=gpBarAt(Math.max(0,g.cur)); us=g.bars.map((b,u)=>u).filter(u=>u>=u0&&u<u0+8);}
    const bis=[...new Set(us.map(u=>g.bars[u].bi))].sort((a,b)=>a-b);
    const fx=n=>[n.hammer&&'slur to next',n.bend&&`bend +${Math.max(...n.bend.map(x=>x.val))} semitones`,n.slide&&'slide',n.vib&&'vibrato',n.pm&&'palm mute',n.tie&&'tied',n.dead&&'dead',n.ghost&&'ghost'].filter(Boolean);
    const bars={}, chords={}, cg=gpChordTrack(g.song), other=cg&&cg.i!==g.ti?cg.t:null; // the chord guitar, as the chord lane picks it
    for(const bi of bis){
      bars[`bar ${bi+1}`]=tuBarGrid(tr.beats.filter(b=>b.bar===bi),g.song.bars[bi],fx);
      if(other){const c=tuBarChords(other,other.beats.filter(b=>b.bar===bi),g.song.bars[bi]); if(c) chords[`bar ${bi+1}`]=c;}
    }
    c.song={file:g.name,title:g.song.title||'',artist:g.song.artist||'',track:tr.name||`Track ${g.ti+1}`,...tuSongFacts(g,tr),bars:bis.length?`${bis[0]+1}–${bis[bis.length-1]+1}`:'',barsInFile:g.song.bars.length,
      looping:!!g.loop,yourSpeed:`${Math.round(saved.gpSpeed*100)}%`,
      noteFormat:'Each bar: its time signature, then every note and rest in order as "count = what, written length", separated by |. The count is worked out by fretmap: "2 &" is the and of 2, "3 e" and "3 a" the 16ths, "1 trip" and "1 let" the triplet 8ths after 1. {string,fret}: string 1 = the highest string; effects after it; + joins notes struck together. Use these counts as given; do not add up lengths yourself.',notes:bars};
    const ct=other||tr, plan=tuChordPlan(ct,bis,g.song.bars,tr), feel=tuFeel(ct,bis,g.song.bars)||(ct!==tr?tuFeel(tr,bis,g.song.bars):null);
    if(plan) c.song.chordsToLearn={from:ct.name||'the chord track',about:'Worked out by fretmap from these bars. ×n = that many times in a row. Hardest changes first, by how many fingers move and how far the hand shifts.',...plan,...(feel?{rhythm:feel}:{})};
    { const pre=`gp:${g.fid||gpSlug(g.name)}:${g.ti}:`, mine=tuEntries().filter(e=>e.skill.startsWith(pre)).slice(-5).reverse();
      if(mine.length) c.song.yourRecentResults={about:'The last results logged on this track, newest first (any bars), from the practice log, in the player\'s local time. Each id is one entry; the same id is the same result.',results:mine.map(e=>`${e.id}: ${tuEntryText(e)}`)}; }
    if(g.lyrics){ const ly={}; for(const bi of bis){const w=gpLyrBar(g.song,bi); if(w) ly[`bar ${bi+1}`]=w;}
      if(Object.keys(ly).length) c.song.lyrics={about:`The words sung in these bars, from the file (on ${g.lyrics.track}), bar by bar as written; " / " separates a second lyrics line (a later verse, sung when the bars repeat). Only these bars' words are here.`,...ly}; }
    if(other) c.song[`chordsOn_${other.name||'the other track'}`]={about:'Named by fretmap from the notes that sound (the chord written in the file when it has one); frets string 6 to string 1 as played on that track; a change inside a bar has its count.',...chords};
  }
  // what this conversation already holds (the player's messages) stays out, so the context changes only when practice does
  const H=tuHist().filter(h=>h.t0<st.tu.t0||h.k==='prop').slice(-12); if(H.length) c.history=H.map(tuHLine);
  const NH=tuNotesHere(); if(NH) c.notesAboutWhatIsOpen=NH;
  const LB=tuLibCtx(); if(LB) c.library=LB;
  c.progress=[...EXS.filter(E=>['box','tech','tones','prog'].includes(E.id)).map(E=>{const p=exProgress(E,fillSet(E.id)); return `${E.name}: ${p.n} of ${p.m} clean`;})];
  return c;
}

