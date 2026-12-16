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
