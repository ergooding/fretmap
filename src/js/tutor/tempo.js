// ---- the tempo (Evan, 2026-12-16: the tutor must be able to change the active tempo on a drill or tab). set_tempo changes
// what Play plays now: Drill's bpm and ramp (saved.bpm, D.ramp), or the open file's or tab's speed (saved.gpSpeed) as the
// play bar's − and + do. The column shows the change with Undo (st.tu.tempo) for as long as the same thing is open.
function tuTempoNow(){ // what Play plays now, and its tempo
  if(gpView()){ const g=st.gp; return {k:'gp',file:g.name,tab:!!g.tab,base:gpBpm(Math.max(0,g.cur||gpStart())),speed:saved.gpSpeed,pct:gpPct(),sync:gpSyncOn()}; }
  return {k:'drill',bpm:saved.bpm,ramp:D.ramp||0};
}
function tuTempoText(n){ return n.k==='gp'?`${n.pct}% of ${n.base} bpm (${Math.round(n.base*n.pct/100)} bpm)`:`${n.bpm} bpm${n.ramp?`, +${n.ramp} bpm a pass`:''}`; }
function tuTempoPut(v){ // v: tuTempoNow()'s shape
  if(v.k==='gp'){ const g=st.gp; if(!g) return; g.pend=null; saved.gpSpeed=v.speed; save();
    if(g.playing){const q=g.cur; g.lap={t0:ac.currentTime+0.05,q0:q,sq:q}; g.next=null; g.endAt=0; if(met.ending){met.ending=false; g.stopAt=0; met.endAt=ac.currentTime;}} // as the play bar's − and +
    render(); return; }
  saved.bpm=v.bpm; D.ramp=v.ramp; save();
  if(st.playing){const el=document.getElementById('bpmVal'); if(el) el.textContent=saved.bpm;} else render(); // playing: the next beat is at the new tempo, as with − and +
}
const tuTempoLive=()=>{const t=st.tu.tempo; if(!t) return false; const n=tuTempoNow(); return n.k===t.was.k&&(n.k!=='gp'||n.file===t.was.file);};
function tuTempo(x){
  const n=tuTempoNow(), has=k=>x[k]!=null&&x[k]!=='', nothing=' Nothing changed.';
  if(!has('bpm')&&!has('percent')&&!has('ramp')) return {error:'Give bpm, percent or ramp.'+nothing};
  if(has('bpm')&&has('percent')) return {error:'Give bpm or percent, not both.'+nothing};
  for(const k of ['bpm','percent','ramp']) if(has(k)&&!Number.isInteger(+x[k])) return {error:`${k} must be a whole number.`+nothing};
  let to;
  if(n.k==='gp'){
    const what=n.tab?'the tab':'the Guitar Pro file';
    if(n.sync) return {error:`The player is playing along with a recording, so ${what} plays at the recording's speed (100%).`+nothing};
    if(has('ramp')) return {error:`ramp is Drill's (bpm added after each pass). ${what[0].toUpperCase()+what.slice(1)} on the highway steps up with Clean in a session's song loop instead.`+nothing};
    const pct=has('percent')?+x.percent:Math.round(100*(+x.bpm)/n.base);
    if(!(pct>=30&&pct<=150)) return {error:`${what[0].toUpperCase()+what.slice(1)} plays at 30% to 150% of its tempo (${n.base} bpm at this bar, so ${Math.ceil(n.base*.3)} to ${Math.floor(n.base*1.5)} bpm); ${has('bpm')?`${x.bpm} bpm would be ${pct}%`:`${pct}% is outside that`}.`+nothing};
    to={...n,speed:pct/100,pct};
  } else {
    if(has('percent')) return {error:'percent is for a Guitar Pro file or tab on the highway, and none is open; Drill\'s tempo is in bpm.'+nothing};
    if(has('bpm')&&!(+x.bpm>=30&&+x.bpm<=260)) return {error:`Drill's tempo goes from 30 to 260 bpm; ${x.bpm} is outside it.`+nothing};
    if(has('ramp')&&!RAMPS.some(r=>r[0]===+x.ramp)) return {error:`ramp is one of ${RAMPS.map(r=>r[0]).join(', ')} (bpm added after each pass).`+nothing};
    to={...n,bpm:has('bpm')?+x.bpm:n.bpm,ramp:has('ramp')?+x.ramp:n.ramp};
  }
  const from=tuTempoText(n), now=tuTempoText(to), why=String(x.why||'').trim().slice(0,120), where=n.k==='gp'?(n.tab?'the tab':n.file):'Drill';
  const s=gpLoopS(), sess=n.k==='gp'&&s?`The session's ${s.tab?'tab':'song loop'} goes from ${s.from}% to ${s.to}%, ${s.step}% faster after each Clean stretch from the speed played.`:n.k==='drill'&&st.ex&&st.ex.goal?`This session step's goal is ${st.ex.goal} bpm.`:'';
  if(from===now) return {done:false,now,where,note:'Already at that tempo; nothing changed.'};
  tuTempoPut(to); const T=st.tu; T.tempo={was:{...n},say:`${where}: ${from} → ${now}`};
  T.msgs.push({who:'note',t:`The tutor changed the tempo of ${where}: ${from} → ${now}${why?` (${why})`:''}. Undo is below.`});
  tuLog({kind:'tempo',where,from,to:now,why});
  return {done:true,where,was:from,now,playing:n.k==='gp'?!!(st.gp&&st.gp.playing):!!st.playing,...(sess?{session:sess}:{}),note:'The player sees the change in your column with an Undo button, and on the play bar.'};
}
function tuTempoUndo(){
  const T=st.tu, t=T.tempo; if(!t) return; const live=tuTempoLive(); T.tempo=null; if(!live) return; // something else is open now
  const now=tuTempoText(tuTempoNow()); tuTempoPut(t.was); const back=tuTempoText(tuTempoNow());
  T.msgs.push({who:'note',t:`Tempo put back: ${back}.`}); tuLog({kind:'player',action:'undid the tempo change',from:now,to:back});
}
function tuRunTool(b){
  if(b.name==='set_tempo'){ try{return tuTempo(b.input||{});}catch(e){return {error:`fretmap failed running set_tempo: ${e.message}`};} } // the open tab's own speed, so before the song file is swapped in
  if(b.name==='edit_session'){ try{return tuSessEdit(b.input||{});}catch(e){return {error:`fretmap failed running edit_session: ${e.message}`};} } // the open exercise as it is, tab included
  const g0=st.gp; if(g0&&g0.tab) st.gp=g0.keep||null; // the song's facts come from the song file, even while a tab is on the highway
  try{ const x=b.input||{};
    if(b.name==='song_info') return tuSongInfo(x);
    if(b.name==='exercise_options') return tuOptions(x.ex);
    if(b.name==='edit_draft') return tuDraftOps(x.ops);
    if(b.name==='take_info') return jmTakeInfo(x);
    if(b.name==='practice_history') return tuPractice(x);
    if(b.name==='recall') return tuRecallRun(x);
    if(b.name==='gear_info') return tuGear(x);
    if(b.name==='study_notes') return tuStudy(x);
    if(b.name==='check_theory'){ const errs=[], checks=[]; tuClaims(x.claims,errs,checks,positions(cur.key)); return {holds:checks.map(c=>String(c).replace(/<[^>]+>/g,'')),wrong:errs,...(!(x.claims||[]).length?{error:'Give at least one claim.'}:{})}; }
    return {error:`fretmap has no tool ${b.name}.`};
  }catch(e){return {error:`fretmap failed running ${b.name}: ${e.message}`};}
  finally{st.gp=g0;}
}

