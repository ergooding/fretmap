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
