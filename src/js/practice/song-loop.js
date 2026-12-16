function gpLoopApply(){ // the file is open: its track, the bars, the speed
  const s=gpLoopS(); if(!s||!gpLoopReady(s)) {render(); return;}
  const g=st.gp; if(g.off) gpSwap(true);
  if(s.tab){g.loop=[0,g.bars.length-1]; saved.gpSpeed=(s.now||s.from)/100; save(); gpSeek(gpStart()); if(st.mode!=='drill') setMode('drill'); else render(); return;}
  let ti=g.song.tracks.findIndex((t,i)=>gpSix(t)&&s.track&&t.name===s.track); if(ti<0) ti=g.song.tracks[s.ti]&&gpSix(g.song.tracks[s.ti])?s.ti:g.ti;
  if(ti!==g.ti){g.ti=ti; gpStop(); gpBuild(); if(gpSetTune()) fillSelects();}
  const ia=g.bars.findIndex(b=>b.bi===s.a-1), ib=g.bars.findIndex((b,u)=>u>=ia&&b.bi===s.b-1);
  if(ia>=0&&ib>=0) g.loop=[ia,ib];
  saved.gpSpeed=(s.now||s.from)/100; save(); gpSeek(gpStart());
  if(st.mode!=='drill') setMode('drill'); else render();
}
function gpLoopItem(){const r=st.ex&&st.ex.rid&&LOG.routines[st.ex.rid]; return r&&r.items.find(x=>x.uid===st.ex.uid);}
function gpLoopHeadHTML(){
  const s=gpLoopS(); if(!s) return ''; const g=st.gp, at=Math.round(saved.gpSpeed*100), done=(s.now||s.from)>=s.to&&at>=s.to, nx=g&&g.pend!=null?Math.round(g.pend*100):null;
  return `<div class="gploop"><div class="exh-top"><span class="lab">Exercise</span></div>
    <div class="exh-title"><b>${s.tab?esc(tabName(s)):'Song loop'}</b><small>${s.tab?`${s.tab.bars.length} bar${s.tab.bars.length>1?'s':''}`:`bars ${s.a}–${s.b}`} · ${s.from}% → ${s.to}%</small></div>
    ${exTipHTML()}<p class="hint">${done?`✓ You’ve played it clean at ${s.to}%. Mark more clean stretches to keep it there.`:`Play ${s.tab?'the tab':`bars ${s.a}–${s.b}`} at ${at}%${s.tab?` (${Math.round(s.tab.tempo*at/100)} bpm)`:''}. When a stretch of it is clean, press <b>✓ Clean</b> in the play bar (or C): the next stretch is ${s.step}% faster, up to ${s.to}%.`}${nx!=null&&nx!==at?` <b>From the next pass: ${nx}%.</b>`:''}</p></div>`;
}
function gpLoopNeedHTML(){
  if(gpLoopS().tab) return `<div class="exh-top"><span class="lab">Exercise</span></div><div class="exh-title"><b>${esc(tabName(gpLoopS()))}</b></div>${st.gpErr?`<p class="gperr" role="alert">${esc(st.gpErr)}</p>`:''}`;
  const s=gpLoopS(), open=gpOn()&&st.gp.name===s.file;
  return `<div class="exh-top"><span class="lab">Exercise</span></div><div class="exh-title"><b>Song loop</b><small>bars ${s.a}–${s.b}</small></div>
    <p class="hint">${open?`${esc(s.file)} is set aside.`:`This plays bars ${s.a}–${s.b} of <b>${esc(s.file)}</b>${s.track?` (${esc(s.track)})`:''}, which isn’t open in this browser.${gpOn()?` ${esc(st.gp.name)} is open now; opening the other one replaces it.`:''}`}</p>
    <button class="btn primary" data-tu="${open?'gpback':'gpopen'}" data-tip="${open?'Back to the file on the highway, on these bars.':`Pick ${esc(s.file)} on this computer. It’s read here and never uploaded.`}">${open?'Back to the file':`Open ${esc(s.file)}…`}</button>
    ${st.gpErr?`<p class="gperr" role="alert">${esc(st.gpErr)}</p>`:''}`;
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#exhead [data-tu]'); if(!b) return;
  const a=b.dataset.tu; if(a==='gpopen') gpPickFile(); else if(a==='gpback') gpLoopApply();});
function gpLoopOpened(){ // after a file is picked during a song loop
  const s=gpLoopS(); if(!s) return; if(st.gp.name!==s.file) st.gpErr=`That’s ${st.gp.name}. This step plays ${s.file}.`; else {st.gpErr=''; gpLoopApply();}
  render();
}
// ---------- a tab exercise: a short tab of its own (the tutor writes these), played on the note highway, faster after each clean stretch ----------
// A tab is {name, tempo, time:'4/4', tuning:[MIDI low E..high e], capo, bars:['8:6/0 8:6/3 4:5/2h …', …]}. A beat is <length>:<notes>:
// length 1 2 4 8 16 32, then . (dotted) or t (triplet); notes are r (a rest) or string/fret joined by +, string 1 the high e;
// after a fret: h (hammer-on or pull-off to the next note on that string), s (slide to it), b1 or b.5 (bend, semitones),
// ~ (vibrato), pm (palm mute), = (tied from the note before); x for a fret is a dead note.
