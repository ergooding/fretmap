// ---- Drill on the highway (Evan, 2026-12-16: any drill can be shown on the highway or the fretboard, with the same things around it).
// Drill's own line (st.seq) becomes a song shaped like a tab's (dhSong), built like a file (gpBuild) into st.dh, and drawn by the
// highway's own code with st.gp pointed at it for the draw (dhDraw). Drill's clock (met, draw) still plays it: the place comes from
// the step playing (st.dhAt), so the rows, tab loop, tempo ramp, timer, log and takes are Drill's, unchanged. Two passes are laid
// out when the next pass plays the same notes (dhSameNext), so what's coming shows past the end. Clicks and drags on the highway do
// nothing here (they'd move a file); Ctrl and the wheel zoom. Dots are degrees in the key, note names, or fingers (gpFingers: chords by their diagram).
function viewSeg(label='View'){ return seg(label,'dview',[['neck','Fretboard'],['hw','Highway']],saved.dView==='hw'?'hw':'neck'); }
function dhOn(){ return st.mode==='drill'&&!gpView()&&saved.dView==='hw'&&!picking()&&!(D.line==='prog'&&!cur.prog)&&!!st.seq&&st.seq.length>0; }
function dhSameNext(){ // does the next pass play the same notes? (passEnd makes a fresh line for these)
  if(loopOn()) return true; if(D.where==='cycle'&&cycleShapes().length>1) return false;
  if(D.pattern==='walk'&&(D.line==='scale'||D.plan==='tones')) return false;
  if(D.line==='prog'&&(D.plan==='line'&&D.over!=='restart'&&cur.prog&&cur.nbars>1||D.plan==='triads'&&D.tinv==='turn')) return false;
  return true; }
function dhNotes(n){ // the notes a step sounds, as the highway's strings count them (1 = high e)
  if(n.rest) return [];
  if(n.chord){ const c=n.n?stepKind(n.strum||'x'):'x'; if(c==='.') return [];
    const v=n.n?(n.v||(cur.prog&&cur.prog[n.ci]&&cur.prog[n.ci].voicing)):cur.voicing; if(!v) return [];
    const down=n.n?(n.down??n.k%2===0):true;
    return (down?[0,1,2,3,4,5]:[5,4,3,2]).filter(s=>v.frets[s]!=null).map(s=>c==='m'?{s:6-s,f:v.frets[s],dead:true}:{s:6-s,f:v.frets[s]}).sort((a,b)=>a.s-b.s); }
  return [{s:6-n.s,f:n.f}]; }
function dhSong(){
  const S=st.seq, T=GP_TPQ, BAR=T*4, beats=[], C=[], copies=dhSameNext()&&!loopOn()?2:1, last={};
  let t=0;
  for(let c=0;c<copies;c++) S.forEach((n,k)=>{ const d=Math.round(n.n?BAR/n.n:T/D.sub), notes=dhNotes(n);
    if(n.sl&&notes.length===1){ const p=last[notes[0].s]; if(p&&p.t===t-p.d) p.n.hammer=true; } // Drill marks the note a slur lands on; the highway marks the one it leaves
    notes.forEach(x=>{last[x.s]={n:x,t,d};});
    const name=n.ci!=null&&cur.prog&&cur.prog[n.ci]?cur.prog[n.ci].ch.name:n.chord&&!n.n&&cur.chord?cur.chord.name:null;
    if(name&&(n.head||!n.n||n.ci!==(S[k-1]||{}).ci)&&(!C.length||C[C.length-1].name!==name||C[C.length-1].t<t-BAR*4)) C.push({bar:Math.floor(t/BAR),t,name});
    beats.push({bar:Math.floor(t/BAR),t,d,voice:0,notes,...(notes.length?{}:{rest:true})}); t+=d; });
  const nb=Math.max(1,Math.ceil(t/BAR-1e-9)), bars=[]; if(t<nb*BAR) beats.push({bar:nb-1,t,d:nb*BAR-t,voice:0,notes:[],rest:true});
  for(let i=0;i<nb;i++) bars.push({num:4,den:4,start:i*BAR,len:BAR});
  return {format:'drill',title:'Drill',artist:'',tempo:saved.bpm,tempos:[],bars,tracks:[{name:'Drill',perc:false,beats,tuning:MIDI.slice().reverse(),frets:24,capo:capo()}],tabChords:C};
}
function dhGet(){
  const k=[D.sub,F.key,F.fam,F.mode,capo(),MIDI.join(),D.line,D.plan,loopOn()?st.loop.a+'-'+st.loop.b:'',dhSameNext(),cur.voicing?cur.voicing.frets.join():'',cur.prog?cur.prog.map(p=>p.voicing?p.voicing.frets.join():'-').join(';'):''].join('|');
  if(st.dh&&st.dh.seq===st.seq&&st.dh.k===k) return st.dh;
  const keep=st.gp, g={song:dhSong(),name:'Drill',ti:0,cur:0,playing:false,loop:null,win:0,lap:null,drill:true,tab:true,off:true,seq:st.seq,k};
  st.gp=g; try{ gpBuild(); }finally{ st.gp=keep; }
  if(loopOn()){ const a=lsQD(st.loop.a), n=st.seq[st.loop.b], b=lsQD(st.loop.b)+(n&&n.n?4/n.n:1/D.sub); g.loop=[0,0]; g.loopQ={a,b,of:g.loop}; }
  return st.dh=g;
}
function dhCur(){ // the place on Drill's line now, in quarters: from the step playing, moving on at the tempo until the next step
  if(LS.pb&&st.dhPbQ!=null) return st.dhPbQ;
  const A=st.dhAt; if(st.playing&&A&&ac) return Math.min(A.q1,A.q+Math.max(0,ac.currentTime-A.t)*saved.bpm/60);
  if(st.idx>=0&&st.seq[st.idx]) return lsQD(st.idx); return loopOn()?lsQD(st.loop.a):0; }
function dhDraw(){
  const g=dhGet(); if(!g) return; g.cur=dhCur(); g.win=0;
  const keep=st.gp, lab=saved.gplab; st.gp=g; saved.gplab=saved.labels==='notes'?'notes':chordPlay()&&saved.fing!==false||saved.labels==='fing'?'fing':'key';
  try{ gpHighway(); }finally{ st.gp=keep; saved.gplab=lab; }
  const wh=document.getElementById('dhWhere'); if(wh){ const u=Math.max(0,Math.floor(Math.max(0,g.cur)/4+1e-9)), nb=Math.round(st.seq.reduce((a,n)=>a+(n.n?4/n.n:1/D.sub),0)/4)||1, b=u%nb;
    const x=`Bar <b>${b+1}</b> of ${nb} · beat <b>${Math.floor(Math.max(0,g.cur)-u*4+1e-9)+1}</b>`; if(wh.innerHTML!==x) wh.innerHTML=x; }
}
function dhHwhHTML(){
  const z=gpZoom(), i=GP_ZS.indexOf(z), ref=saved.labels!=='notes'&&D.ref==='chord';
  return `<span class="gpwhere" id="dhWhere" aria-live="off"></span>${ref?`<span class="hint" data-tip="Labels: Chord counts degrees from each chord's root on the fretboard. The highway's dots count from the key's root, ${esc(keyName())}.">Degrees from ${esc(keyName())}</span>`:''}<span class="sp"></span>
    <span class="gpzoom"><span class="lab">Show</span><button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.min(4,i+1)]}" aria-label="Show more bars" data-tip="Zoom out: more bars on the highway. Shortcut: −, or Ctrl and the wheel.">−</button>
    <div class="seg" role="group" aria-label="Bars shown">${GP_ZS.map(n=>`<button data-act="gpzoom" data-z="${n}" aria-pressed="${n===z}">${n} bar${n>1?'s':''}</button>`).join('')}</div>
    <button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.max(0,i-1)]}" aria-label="Show fewer bars" data-tip="Zoom in: fewer bars, more room for each note. Shortcut: +, or Ctrl and the wheel.">+</button></span>`;
}
document.getElementById('hwh').addEventListener('click',e=>{ const b=e.target.closest('[data-act=gpzoom]'); if(b&&dhOn()&&!gpOn()) gpZoomTo(+b.dataset.z); }); // with a file open, the highway's own handler zooms
{const nb=document.querySelector('.neck-box'); ['pointerdown','pointermove','pointerup','click','wheel'].forEach(t=>nb.addEventListener(t,e=>{ // Drill's line: the file's scrub, jump and select don't apply
  if(!dhOn()||!e.target.closest||!e.target.closest('#hw,#gpsheet,#gpsheet2,#ov')) return;
  if(t==='wheel'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(e.deltaY>0?1:-1)))]); }
  e.stopPropagation(); },{capture:true,passive:false}));}
