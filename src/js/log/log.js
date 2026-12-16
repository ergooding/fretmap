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
