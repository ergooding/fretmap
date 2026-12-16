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

