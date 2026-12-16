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
