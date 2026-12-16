const gpBackVol=()=>saved.gpBackVol==null?60:saved.gpBackVol;
// Spotlight (Evan, 2026-12-14): 0 = the others as loud and bright as your track; 100 = much softer (a third) and dull (a low-pass at 700 Hz)
const gpSpot=()=>saved.gpSpot==null?35:saved.gpSpot;
const gpSpotGain=()=>gpBackVol()/100*(1-0.65*gpSpot()/100);
const gpSpotHz=()=>Math.round(18000*Math.pow(700/18000,gpSpot()/100));
function gpBackTracks(){ const g=st.gp; if(!g||g.tab) return []; return g.song.tracks.map((t,i)=>({t,i})).filter(x=>x.i!==g.ti&&x.t.beats.some(b=>!b.rest&&b.notes.length)); }
function gpBackBuild(){ // every other track's notes in playing order, in quarter notes like g.ev: {q0,q1,m (MIDI, or the drum's number),k ('d' drum, 'b' bass, 'g' other),v,pm}
  const g=st.gp, s=g.song, ev=[], used=[];
  for(const {t,i} of gpBackTracks()){
    const by={}; t.beats.forEach(b=>{ if(!b.rest&&b.notes.length) (by[b.bar]=by[b.bar]||[]).push(b); });
    const k=t.perc?'d':Math.min(...t.tuning)<36?'b':'g', last={}; let n=0;
    g.bars.forEach(B=>{ const h=s.bars[B.bi];
      for(const b of by[B.bi]||[]){ const q0=B.q0+(b.t-h.start)/GP_TPQ, q1=q0+b.d/GP_TPQ;
        for(const x of b.notes){ if(x.dead&&!t.perc) continue; const st_=x.s;
          if(x.tie&&!t.perc&&last[st_]&&Math.abs(last[st_].q1-q0)<1e-6){ last[st_].q1=q1; continue; } // a tied note rings on
          const e={q0,q1,m:(t.tuning[st_-1]||0)+(t.perc?0:(t.capo||0)+(t.shift||0))+x.f,k,v:x.ghost?0.45:x.accent?1:0.8,pm:!!x.pm};
          ev.push(e); last[st_]=e; n++; } } });
    used.push({i,name:t.name||`Track ${i+1}`,perc:!!t.perc,bass:k==='b',n}); }
  ev.sort((a,b)=>a.q0-b.q0); g.bev=ev; g.bevOf=g.bars; g.bevTi=g.ti; g.backTr=used; return ev;
}
function gpBackBus(){ const g=st.gp; if(g.bus) return g.bus;
  const v=ac.createGain(), lp=ac.createBiquadFilter(); v.gain.value=gpSpotGain(); lp.type='lowpass'; if(lp.Q) lp.Q.value=0.5; lp.frequency.value=gpSpotHz(); v.connect(lp); let out=lp;
  try{ if(ac.createDynamicsCompressor){ const c=ac.createDynamicsCompressor(); c.threshold.value=-18; c.ratio.value=4; lp.connect(c); out=c; } }catch(e){}
  out.connect(ac.destination); return g.bus={v,lp,out}; }
function gpBackHush(){ const g=st.gp, B=g&&g.bus; if(!B) return; g.bus=null;
  try{ const t=ac.currentTime; B.v.gain.cancelScheduledValues&&B.v.gain.cancelScheduledValues(t); B.v.gain.setValueAtTime(B.v.gain.value,t); B.v.gain.exponentialRampToValueAtTime(0.0001,t+0.08); setTimeout(()=>{try{B.out.disconnect(); B.v.disconnect(); B.lp.disconnect();}catch(e){}},250); }catch(e){} }
function gpBackSetVol(x){ saved.gpBackVol=Math.max(0,Math.min(100,Math.round(+x||0))); gpBackApply(); }
function gpBackApply(){ const B=st.gp&&st.gp.bus; if(!B) return; try{ const t=ac.currentTime; B.v.gain.setTargetAtTime(Math.max(0.0001,gpSpotGain()),t,0.03); B.lp.frequency.setTargetAtTime(gpSpotHz(),t,0.03); }catch(e){} }
function gpSpotSet(x){ saved.gpSpot=Math.max(0,Math.min(100,Math.round(+x||0))); gpBackApply(); }
function gpBackQueue(L,a,b){ // the other tracks' notes from a to b of this lap
  const g=st.gp; if(!gpBackOn()) return;
  if(!g.bev||g.bevOf!==g.bars||g.bevTi!==g.ti) gpBackBuild();
  const E=g.bev; let lo=0, hi=E.length; while(lo<hi){const m=(lo+hi)>>1; if(E[m].q0<a-1e-9) lo=m+1; else hi=m;}
  if(lo>=E.length||E[lo].q0>=b-1e-9) return; const bus=gpBackBus(), sc=Math.min(1,1.6/Math.sqrt(Math.max(1,g.backTr.length)));
  for(let i=lo;i<E.length&&E[i].q0<b-1e-9;i++){ const e=E[i], t=gpTimeOf(L,e.q0), d=Math.min(4,Math.max(0.05,gpTimeOf(L,e.q1)-t));
    g.backN=(g.backN||0)+1; if(e.k==='d') gpDrum(bus.v,e.m,t,e.v*sc); else gpBackTone(bus.v,e,t,d,sc); } }
function gpBackTone(out,e,t,dur,sc){ // a softer pluck than the track's own, or a round bass
  try{ const f=440*Math.pow(2,(e.m-69)/12), o=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter(), bass=e.k==='b';
    o.type=bass?'triangle':'sawtooth'; o.frequency.setValueAtTime(f,t);
    const len=e.pm?0.16:Math.max(0.12,dur+0.04), vol=(bass?0.34:0.11)*e.v*sc;
    lp.type='lowpass'; lp.frequency.setValueAtTime(bass?900:2200,t); lp.frequency.exponentialRampToValueAtTime(bass?400:800,t+Math.max(0.2,len));
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.008); g.gain.exponentialRampToValueAtTime(vol*0.5,t+Math.min(0.3,len)); g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t+len+0.05); }catch(x){} }
let gpNoise=null;
function gpDrum(out,m,t,v){ // General MIDI drums on a tiny synth kit: kick, snare, hats, toms, cymbals; anything else a short tick
  try{
    if(!gpNoise){ const n=ac.sampleRate||44100; gpNoise=ac.createBuffer(1,n,n); const d=gpNoise.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; }
    const env=(vol,len)=>{const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol*v),t+0.003); g.gain.exponentialRampToValueAtTime(0.0001,t+len); g.connect(out); return g;};
    const noise=(type,fq,vol,len)=>{const s=ac.createBufferSource(), f=ac.createBiquadFilter(); s.buffer=gpNoise; f.type=type; f.frequency.setValueAtTime(fq,t); s.connect(f); f.connect(env(vol,len)); s.start(t); s.stop(t+len+0.02);};
    const sweep=(f0,f1,vol,len)=>{const o=ac.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+len*0.8); o.connect(env(vol,len)); o.start(t); o.stop(t+len+0.02);};
    const TOM={41:80,43:95,45:110,47:130,48:150,50:175};
    if(m===35||m===36) sweep(140,45,0.9,0.28);
    else if(m===38||m===40||m===37||m===39){ noise('bandpass',m===37?3000:1800,m===37?0.25:0.55,m===37?0.05:0.16); if(m!==37&&m!==39) sweep(220,170,0.3,0.08); }
    else if(m===42||m===44) noise('highpass',7500,0.22,0.045);
    else if(m===46) noise('highpass',7000,0.22,0.28);
    else if(TOM[m]) sweep(TOM[m]*1.6,TOM[m],0.6,0.3);
    else if(m===49||m===52||m===55||m===57) noise('highpass',5000,0.28,1.2);
    else if(m===51||m===53||m===59) noise('highpass',6500,0.16,0.4);
    else noise('highpass',4000,0.15,0.06);
  }catch(x){} }
function gpBackHTML(){ // the Others row under Track: play the other tracks, how loud, and which ones
  const g=st.gp; if(g.tab) return ''; const T=gpBackTracks(); if(!T.length) return '';
  const on=!!saved.gpBack, names=T.map(({t,i})=>esc(t.name||`Track ${i+1}`)+(t.perc?' (drums, on a simple kit)':''));
  return `<div class="gprow gpbackr"><span class="blab">Others</span><button class="chip" data-act="gpback" aria-pressed="${on}" data-tip="Hear the file’s other tracks while you play this one. They aren’t shown; they follow the speed, the loop and Play along.">${on?'Playing':'Muted'}</button>${on?`<input type="range" id="gpBackVol" min="0" max="100" step="5" value="${gpBackVol()}" aria-label="Other tracks’ volume" data-tip="How loud the other tracks are: ${gpBackVol()}%.">`:''}</div>`
    +(on?`<label class="gprow gpspotr"><span class="blab">Spotlight</span><input type="range" id="gpSpot" min="0" max="100" step="5" value="${gpSpot()}" aria-label="Spotlight on your track" data-tip="Make your track stand out: to the right the others get softer and duller (${gpSpot()}%). All the way left, they sound as your track does."></label>`:'')
    +(on?`<p class="hint gpbackh">Heard, not shown: ${names.join(', ')}. Every instrument plays on fretmap’s own simple sounds, not the file’s.${D.notes?'':' Your track’s notes are off (⚙), so you hear only the others.'}</p>`:'');
}
function gpTone(n,t,dur){
  // Drill's plucked tone, bending and sliding with the note
  try{
    const f=440*Math.pow(2,(gpMidi(n)+(gpTr().shift||0)-69)/12), o=ac.createOscillator(), o2=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter(), g2=ac.createGain();
    o.type='triangle'; o2.type='sine'; g2.gain.value=0.25;
    const glide=(hz,at)=>{o.frequency.linearRampToValueAtTime(hz,at); o2.frequency.linearRampToValueAtTime(hz*2,at);};
    o.frequency.setValueAtTime(f,t); o2.frequency.setValueAtTime(f*2,t);
    if(n.bend) n.bend.forEach(p=>glide(f*Math.pow(2,p.val/12),t+p.pos*dur));
    else if(n.slide&&n.next&&(n.slide==='shift'||n.slide==='legato')){o.frequency.setValueAtTime(f,t+dur*.7); o2.frequency.setValueAtTime(f*2,t+dur*.7); glide(f*Math.pow(2,(n.next.n.f-n.f)/12),t+dur*.95);}
    const len=n.pm?0.18:Math.max(0.15,dur+0.05), vol=n.ghost?0.1:0.26;
    lp.type='lowpass'; lp.frequency.setValueAtTime(3200,t); lp.frequency.exponentialRampToValueAtTime(700,t+1);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.006); g.gain.exponentialRampToValueAtTime(0.0001,t+len);
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(ac.destination);
    o.start(t); o2.start(t); o.stop(t+len+0.1); o2.stop(t+len+0.1);
  }catch(e){}
}
function gpFrame(){
  const g=st.gp; if(!g||!g.playing) return;
  const now=ac.currentTime;
  if(g.next&&now>=g.next.t0){g.lap=g.next; g.next=null; gpLogPass();} // a lap of the loop is over
  if(g.lg&&g.lg.lk!==gpLoopKey()) {gpLogEnd(g); gpLogBegin();} // another loop: its own entry
  if(g.stopAt&&now>=g.stopAt){const len=saved.timer||1; if(g.loop) gpLogPass(); g.cur=g.loop?gpStart():Math.min(g.total,gpQAt(g.lap,g.stopAt-1e-3)); gpStop(); st.timeUp=len; render(); return;}
  if(g.endAt&&now>=g.endAt&&!g.loop){gpLogPass(); g.cur=g.total; g.endAt=0; gpStop(); render(); return;}
  g.cur=now<g.lap.t0?g.lap.q0:Math.min(gpEnd(),gpQAt(g.lap,now));
  if(met.endAt&&now>=met.endAt&&!met.ending){ // time's up: a loop finishes its pass, a song the bar it's in, as Drill finishes its run
    met.ending=true; g.stopAt=g.loop?(g.next?g.next.t0:gpTimeOf(g.lap,gpEnd())):gpTimeOf(g.lap,Math.min(gpEnd(),g.bars[gpBarAt(g.cur)].q1)); }
  if(LS.take) lsMapTick(); updTimer(); gpDraw(); g.raf=requestAnimationFrame(gpFrame);
}
function gpSeek(q){ // jump while playing or stopped
  const g=st.gp; g.cur=Math.max(0,Math.min(g.total,q)); g.win=gpWinFor(g.cur,g.win);
  if(g.playing){ gpBackHush(); if(LS.take) lsSeekCut(); g.lap={t0:ac.currentTime+0.05,q0:g.cur,sq:g.cur}; g.next=null; g.endAt=0; g.passOk=gpAtStart(g.cur); if(met.ending){met.ending=false; g.stopAt=0; met.endAt=ac.currentTime;} } // time's up already: work out where it stops again
  gpDraw();
}

// ---- Drill on the highway (Evan, 2026-12-16: any drill can be shown on the highway or the fretboard, with the same things around it).
// Drill's own line (st.seq) becomes a song shaped like a tab's (dhSong), built like a file (gpBuild) into st.dh, and drawn by the
// highway's own code with st.gp pointed at it for the draw (dhDraw). Drill's clock (met, draw) still plays it: the place comes from
// the step playing (st.dhAt), so the rows, tab loop, tempo ramp, timer, log and takes are Drill's, unchanged. Two passes are laid
// out when the next pass plays the same notes (dhSameNext), so what's coming shows past the end. Clicks and drags on the highway do
