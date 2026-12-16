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
const TAB_EX={id:'tab',name:'Tab',grp:'',unit:'tabs',rows:[],def:{from:60,to:100,step:5},loop:true,tab:true};
const TAB_LENS={1:3840,2:1920,4:960,8:480,16:240,32:120};
function tabBeat(tok){ // one beat's text: {d, notes, rest} or {err}
  const m=/^(\d+)(\.?)(t?):(.+)$/.exec(tok); if(!m||!TAB_LENS[m[1]]) return {err:`"${tok}" isn't <length>:<notes>, with a length of 1, 2, 4, 8, 16 or 32 (then . or t).`};
  let d=TAB_LENS[m[1]]; if(m[2]) d*=1.5; if(m[3]) d=d*2/3; d=Math.round(d);
  if(m[4]==='r') return {d,notes:[],rest:true};
  const notes=[], seen=new Set();
  for(const p of m[4].split('+')){ const n=/^([1-6])\/(\d{1,2}|x)((?:h|s|~|pm|=|b(?:\d+(?:\.\d+)?|\.\d+))*)$/.exec(p);
    if(!n) return {err:`"${p}" in "${tok}" isn't string/fret (string 1 to 6, fret 0 to 24 or x), with h, s, b1, ~, pm or = after it.`};
    const s=+n[1]; if(seen.has(s)) return {err:`"${tok}" has two notes on string ${s}.`}; seen.add(s);
    const x={s,f:n[2]==='x'?0:+n[2]}; if(n[2]==='x') x.dead=true; if(x.f>24) return {err:`"${p}": fret ${x.f} is past the 24th.`};
    const fx=n[3]; if(/h/.test(fx)) x.hammer=true; if(/s/.test(fx)) x.slide='legato'; if(/~/.test(fx)) x.vib=true; if(/pm/.test(fx)) x.pm=true; if(/=/.test(fx)) x.tie=true;
    const b=/b(\d*\.?\d+)/.exec(fx); if(b){const v=+b[1]; if(!(v>=0.5&&v<=3)) return {err:`"${p}": a bend is 0.5 to 3 semitones.`}; x.bend=[{pos:0,val:0},{pos:.5,val:v},{pos:1,val:v}];}
    notes.push(x); }
  return {d,notes};
}
function tabParse(T){ // a tab checked in code: {bars:[{num,den,len,beats:[{t,d,notes,rest}]}], errs}
  const errs=[], bars=[];
  if(!T||typeof T!=='object') return {bars,errs:['No tab.']};
  const tm=/^(\d{1,2})\/(2|4|8|16)$/.exec(String(T.time||'4/4')); if(!tm||+tm[1]<1||+tm[1]>12) errs.push(`time "${T.time}" isn't a time signature like 4/4, 3/4 or 6/8.`);
  const B=Array.isArray(T.bars)?T.bars:[]; if(B.length<1||B.length>16) errs.push('A tab has 1 to 16 bars.');
  if(!(Number.isInteger(T.tempo)&&T.tempo>=30&&T.tempo<=260)) errs.push('tempo must be the tab\'s full speed in bpm, 30 to 260.');
  B.forEach((txt,i)=>{ let s=String(txt||'').trim(), num=tm?+tm[1]:4, den=tm?+tm[2]:4; const ts=/^(\d{1,2})\/(2|4|8|16)\s*\|?\s*/.exec(s); if(ts){num=+ts[1]; den=+ts[2]; s=s.slice(ts[0].length);}
    const len=Math.round(num*3840/den), beats=[]; let t=0;
    for(const tok of s.split(/\s+/).filter(Boolean)){ const b=tabBeat(tok); if(b.err){errs.push(`Bar ${i+1}: ${b.err}`); return;} beats.push({...b,t}); t+=b.d; }
    if(!beats.length){errs.push(`Bar ${i+1} is empty: give at least one beat (4:r for a rest).`); return;}
    if(Math.abs(t-len)>2){const q=x=>`${+(x/960).toFixed(2)} beat${x===960?'':'s'}`; errs.push(`Bar ${i+1} adds up to ${q(t)} in quarter notes, but ${num}/${den} needs ${q(len)}.`); return;}
    for(const b of beats){ const fr=b.notes.filter(n=>!n.dead&&n.f>0).map(n=>n.f); if(fr.length>1&&Math.max(...fr)-Math.min(...fr)>5){errs.push(`Bar ${i+1}: the notes struck together at ${tabWhere(b.t,num,den)} span ${Math.max(...fr)-Math.min(...fr)} frets, too wide to hold.`); return;} }
    bars.push({num,den,len,beats}); });
  // chord names over the bars: per bar "Am" or "Am F@3" (from beat 3), each a name fretmap reads
  if(T.chords!=null){ if(!Array.isArray(T.chords)||T.chords.length>B.length) errs.push('chord_names gives one string per bar, for at most as many bars as the tab has.');
    else T.chords.forEach((txt,i)=>{ const bar=bars[i]; for(const tok of String(txt||'').trim().split(/\s+/).filter(Boolean)){ const m=/^(.+?)(?:@(\d+(?:\.5)?))?$/.exec(tok);
      if(!parseChord(m[1])){errs.push(`chord_names bar ${i+1}: fretmap can't read the chord name "${m[1]}".`); continue;}
      if(m[2]&&bar&&!(+m[2]>=1&&+m[2]<bar.num+1)) errs.push(`chord_names bar ${i+1}: "${tok}" starts on beat ${m[2]}, but the bar has ${bar.num}.`); } }); }
  // a hammer-on, pull-off or slide needs a next note on its string
  bars.forEach((bar,i)=>bar.beats.forEach((b,k)=>b.notes.forEach(n=>{ if(!n.hammer&&!n.slide) return;
    const nx=[...bar.beats.slice(k+1),...((bars[i+1]||{beats:[]}).beats)].find(x=>x.notes.some(y=>y.s===n.s));
    if(!nx) errs.push(`Bar ${i+1}: string ${n.s} fret ${n.f} has ${n.hammer?'h':'s'}, but no next note on string ${n.s} to go to.`); })));
  return {bars,errs};
}
function tabChordList(T,P){ // [{bar, t (ticks into the tab), name}] from a checked tab's chord_names
  const out=[]; let t0=0; if(!Array.isArray(T.chords)) return out;
  P.bars.forEach((bar,i)=>{ const per=bar.den===8&&bar.num%3===0?1440:3840/bar.den;
    for(const tok of String(T.chords[i]||'').trim().split(/\s+/).filter(Boolean)){const m=/^(.+?)(?:@(\d+(?:\.5)?))?$/.exec(tok), c=parseChord(m[1]); if(c) out.push({bar:i,t:t0+Math.round(((m[2]?+m[2]:1)-1)*per),name:c.name});}
    t0+=bar.len; });
  return out;
}
const tabWhere=(t,num,den)=>{const per=3840/den, k=Math.floor(t/per), r=t-k*per; return `beat ${k+1}${r?` + ${+(r/per).toFixed(2)}`:''}`;};
function tabSong(T){ // a checked tab as a song the highway plays, like a Guitar Pro file's
  const P=tabParse(T), tune=(Array.isArray(T.tuning)&&tunOK(T.tuning)?T.tuning:MIDI).slice();
  const song={format:'tab',title:String(T.name||'Tab'),artist:'',tempo:T.tempo,tempos:[],bars:[],tracks:[{name:'Tab',perc:false,beats:[],tuning:tune.slice().reverse(),frets:24,capo:+T.capo||0}]};
  let tick=0; P.bars.forEach((b,i)=>{ song.bars.push({num:b.num,den:b.den,start:tick,len:b.len});
    for(const x of b.beats) song.tracks[0].beats.push({bar:i,t:tick+x.t,d:x.d,voice:0,notes:x.notes.map(n=>({...n})),...(x.rest?{rest:true}:{})});
    tick+=b.len; });
  song.tabChords=tabChordList(T,P);
  return song;
}
function tabAscii(T){ // the tab as text, high e on top, for the card and the builder
  const P=tabParse(T); if(!P.bars.length) return '';
  const tune=(Array.isArray(T.tuning)&&tunOK(T.tuning)?T.tuning:MIDI), nm=i=>NOTES[tune[i]%12], w=Math.max(...[0,1,2,3,4,5].map(i=>nm(i).length)), L=[5,4,3,2,1,0].map((i,j)=>(j===0?nm(i).toLowerCase():nm(i)).padEnd(w+1));
  const rows=[0,1,2,3,4,5].map(()=>'|'), C=tabChordList(T,P), at=[]; let t0=0; // at: [column, name] for the chord names over the bars
  for(const bar of P.bars){ for(const b of bar.beats){ for(const c of C.filter(c=>c.t>=t0+b.t&&c.t<t0+b.t+b.d&&!c.done)){c.done=1; at.push([rows[0].length,c.name]);}
      const cell=s=>{const n=b.notes.find(x=>x.s===s); if(!n) return ''; return (n.dead?'x':n.tie?`(${n.f})`:String(n.f))+(n.hammer?'h':'')+(n.slide?'/':'')+(n.bend?`b${n.bend[1].val}`:'')+(n.vib?'~':'');};
      const cs=[1,2,3,4,5,6].map(cell), w=Math.max(1,...cs.map(c=>c.length))+Math.max(1,Math.round(b.d/240));
      cs.forEach((c,j)=>{rows[j]+=(c||'').padEnd(w,'-');}); }
    rows.forEach((r,j)=>{rows[j]+='|';}); t0+=bar.len; }
  let top=''; for(const [col,name] of at) top=(top.length&&top.length>=col?top+' ':top.padEnd(col))+name;
  return (top?`${''.padEnd(L[0].length)}${top}\n`:'')+rows.map((r,j)=>`${L[j]}${r}`).join('\n');
}
const tabName=s=>`Tab: ${s.tab&&s.tab.name||'untitled'}`;
function tabOpen(s){ // the tab on the highway; a song file that was open waits and comes back after
  const T=s.tab, P=tabParse(T); if(P.errs.length){st.gpErr=`This tab doesn’t check out: ${P.errs[0]}`; return false;}
  const song=tabSong(T), keep=st.gp&&!st.gp.tab?st.gp:st.gp&&st.gp.keep||null;
  gpStop(); stopMet(); st.paused=false;
  const prev=st.gp&&!st.gp.tab?{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()}:st.gp&&st.gp.prev||{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()};
  st.gpErr=''; st.gp={song,name:tabName(s),ti:0,prev,cur:0,playing:false,loop:null,win:0,lap:null,tab:true,keep};
  if(saved.gpSpeed==null) saved.gpSpeed=0.7;
  gpBuild(); st.gp.det=gpKeyGuess(song); st.gp.guess=gpKeyOf(st.gp); gpSetTune();
  if(s.key!=null&&s.fam&&FAMS[s.fam]&&FAMS[s.fam].modes[+s.mode]){Object.assign(F,{key:+s.key,fam:s.fam,mode:+s.mode}); refresh(); st.visible=new Set(cur.allowed); fillSelects();}
  save(); return true;
}
function tabPutBack(){ // leaving a tab: the key and tuning from before, and the song file if one was open
  const g=st.gp; if(!g||!g.tab) return; gpStop(); const p=g.prev, k=g.keep; st.gp=k||null; st.gpErr='';
  if(p){Object.assign(F,{key:p.key,fam:p.fam,mode:p.mode}); if(tunOK(p.tune)) tuneTo(p.tune);}
  if(k){gpBuild(); gpSetTune();}
  refresh(); st.visible=new Set(cur.allowed); fillSelects(); save();
}
function tabBuilderHTML(){
  const g=st.gp, s=gpLoopS(), T=s&&s.tab; if(!T) return '';
  return `<div class="gprow"><span class="blab">Tab</span><b class="gpname">${esc(T.name||'Tab')}</b><span class="hint">${T.bars.length} bar${T.bars.length>1?'s':''} of ${esc(T.time||'4/4')} · ${T.tempo} bpm at 100% · ${esc(gpTuneName(gpTr()))}</span></div>
    ${fold('tabtxt','The tab',`<pre class="tu-tab">${esc(tabAscii(T))}</pre>`)}${st.gpErr?`<p class="gperr" role="alert">${esc(st.gpErr)}</p>`:''}`;
}
tuFileLoad(); tuLogLoad(); if(saved.tuVec) tuVLoadVecs().then(()=>setTimeout(tuVBackfill,3000)); // the model comes from the browser's cache after the first time
if(saved.fold.tulog===undefined) saved.fold.tulog=true;
// the column's width: drag its left edge (or arrow keys on it); double-click puts it back
const tuWMax=()=>Math.max(320,Math.min(760,innerWidth-520));
function tuWidth(w){ if(w==null) delete saved.tuW; else saved.tuW=Math.round(Math.max(320,Math.min(tuWMax(),w)));
  if(saved.tuW) document.documentElement.style.setProperty('--tuw',saved.tuW+'px'); else document.documentElement.style.removeProperty('--tuw'); }
tuWidth(saved.tuW);
tuEl.addEventListener('pointerdown',e=>{ const g=e.target.closest('.tu-grip'); if(!g) return; e.preventDefault();
  const x0=e.clientX, w0=tuEl.getBoundingClientRect().width; document.documentElement.classList.add('tu-drag');
  const mv=ev=>tuWidth(w0+(x0-ev.clientX)), up=()=>{document.removeEventListener('pointermove',mv); document.removeEventListener('pointerup',up); document.documentElement.classList.remove('tu-drag'); save();};
  document.addEventListener('pointermove',mv); document.addEventListener('pointerup',up); });
tuEl.addEventListener('dblclick',e=>{ if(e.target.closest('.tu-grip')){tuWidth(null); save();} });
tuEl.addEventListener('keydown',e=>{ if(!e.target.closest('.tu-grip')||!/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault();
  tuWidth(tuEl.getBoundingClientRect().width+(e.key==='ArrowLeft'?24:-24)); save(); });
if(saved.tutor){tuEl.hidden=false; document.documentElement.classList.add('tu-on'); document.getElementById('tutorBtn').setAttribute('aria-pressed','true'); tuRender();}

// ---------- the Settings page
// Evan, 2026-12-14 (mockup https://claude.ai/artifact/1KTEJzwTboCk2YzToowm9L): one page for the setup you do once. The top bar's ⚙
// (#setBtn) opens it in place of the tab (class m-set on .app); the links on its left show one section at a time, in place
// (saved.setSec), never scrolling. Back, Esc or a tab button closes it. Things you touch while playing stay where they are and
// show here too ("Also …" tags); what moved here left a one-line pointer behind (Listen's input line, Exercises' sync line, the
// tutor's ⚙). Settings text is generic: it must not assume anyone's rig (Evan).
const setEl=document.getElementById('setpage'), setBtn=document.getElementById('setBtn');
const SET_SECS=[['audio','Audio input','Input, channel, monitor, latency'],['sound','Sound and backing','Click, notes, other tracks'],
  ['tutor','Tutor','Key, model, memory, log'],['data','Sync and storage','Gist, backup, files, takes'],['display','Display','Layout, dots, finger colors']];
const setSec=()=>SET_SECS.some(s=>s[0]===saved.setSec)?saved.setSec:'audio';
const MODE_NAME={explore:'Explore',name:'Quiz',find:'Quiz',drill:'Drill',practice:'Exercises',songs:'Songs'};
function setOpen(sec){
  if(sec) {saved.setSec=sec; save();}
  stopMet(); if(st.gp&&st.gp.playing) gpPause(); st.sheet=false;
  st.setOn=true; render(); const a=setEl.querySelector('.setnav a[aria-current="page"]'); if(a) a.focus({preventScroll:true});
}
function setClose(quiet){
  if(!st.setOn) return; st.setOn=false; setMonDone();
  if(!quiet){ render(); setBtn.focus({preventScroll:true}); }
}
function setShow(){ // from render(): the page, or the tab (runs from the first render, so it finds its elements itself)
  const setEl=document.getElementById('setpage'), setBtn=document.getElementById('setBtn');
  appEl.classList.toggle('m-set',!!st.setOn); setEl.hidden=!st.setOn; setBtn.setAttribute('aria-pressed',!!st.setOn);
  if(!st.setOn){ if(setEl.innerHTML) setEl.innerHTML=''; return; }
  document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed','false')); // no tab is on while Settings shows
  const a=document.activeElement; if(a&&setEl.contains(a)&&setTyping(a)) return; // don't redraw under someone typing
  setRender();
}
function setTyping(t){ return !!t&&(t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.tagName==='INPUT'&&!/^(range|button|checkbox|radio)$/i.test(t.type)); }
const setTag=t=>`<span class="settag">${t}</span>`;
const setRow=(lab,ctl,extra='')=>`<div class="srow"><span class="slab">${lab}</span><div class="sctl">${ctl}</div>${extra}</div>`;
const setSw=(sa,on,lab,v)=>`<button class="sw" data-sa="${sa}"${v?` data-v="${v}"`:''} aria-pressed="${!!on}" aria-label="${lab}" data-tip="${on?'On':'Off'}: click to turn ${on?'off':'on'}."></button>`;
const setSeg=(sa,list,v,lab)=>`<div class="seg" role="group" aria-label="${lab}">${list.map(([k,l,t])=>`<button data-sa="${sa}" data-v="${k}" aria-pressed="${k===v}"${t?` data-tip="${esc(t)}"`:''}>${l}</button>`).join('')}</div>`;
function setRender(){
  const sec=setSec();
  const nav=`<nav class="setnav" aria-label="Settings sections"><button class="btn setback" data-sa="close" data-tip="Close Settings and go back to ${MODE_NAME[st.mode]||'the tab'}. Esc does the same.">← Back to ${MODE_NAME[st.mode]||'the tab'}</button>
    ${SET_SECS.map(([k,n,d])=>`<a href="#" data-sa="sec" data-v="${k}"${k===sec?' aria-current="page"':''}><b>${n}</b><small>${d}</small></a>`).join('')}</nav>`;
  const body={audio:setAudioHTML,sound:setSoundHTML,tutor:setTutorHTML,data:setDataHTML,display:setDisplayHTML}[sec]();
  const S=SET_SECS.find(s=>s[0]===sec);
  setEl.innerHTML=`${nav}<div class="setmain" role="region" aria-label="${S[1]}"><h2>${S[1]}</h2>${body}</div>`;
  if(sec==='audio'){ setLatSync(); setMonInit(); }
}
// ---- Audio input: the device and channel, the monitor, latency
function LS_CHN(){ return saved.lsChN||(saved.lsChN={}); } // channels each input reported when it was last opened, by input
function lsMono(){ return LS.rec?LS.rec.chs===1:LS_CHN()[lsInKey()]===1; }
const lsChText=()=>lsMono()?'mono':{L:'left',R:'right',B:'both channels'}[lsCh()];
function setAudioHTML(){
  if(!lsCan()) return `<div class="scard"><p class="hint">This browser can’t use an audio input. Chrome or Edge can.</p></div>`;
  return `<div class="sgrid"><div class="scard" id="setInCard">${setInHTML()}</div><div class="smon" id="setMon">${setMonHTML()}</div></div>
    <div class="scard" id="setLatCard"><h3>Latency compensation</h3>
      <div class="slat"><span class="sbig" id="setLatV"></span><span class="hint" id="setLatSrc"></span></div>
      <input type="range" id="setLatR" min="0" max="250" step="1" aria-label="Latency compensation, ms" data-tip="Drag to set the latency by hand.">
      <div class="sctl"><input type="number" id="setLatN" min="0" max="250" step="1" aria-label="Latency compensation in ms" data-tip="Type the latency in milliseconds."><span class="hint">ms</span>
        <span id="setLatBtns"></span></div>
      <div class="sdots" id="setLatDots" aria-hidden="true"></div>
      <p class="hint" id="setLatProg"></p></div>`;
}
function setInHTML(){
  const devs=LS.devs||[], pick=saved.lsIn||{}, named=devs.some(d=>d.label);
  const cur=LS.rec&&devs.find(d=>d.label===LS.rec.label);
  const sel=d=>cur?d===cur:(d.deviceId===pick.id||!pick.id&&d.deviceId==='default'||pick.label&&d.label===pick.label);
  const opts=devs.length?devs.map((d,i)=>`<option value="${esc(d.deviceId)}"${sel(d)?' selected':''}>${esc(d.label||(d.deviceId==='default'||!d.deviceId?'Default':`Input ${i+1}`))}</option>`).join(''):`<option value="">${esc(pick.label||'Default')}</option>`;
  const ch=lsCh(), lv=LS.lvl||[0,0], mini=i=>`<span class="chmini"><i id="setChLv${i}" style="--v:${lsLvV(lv[i]).toFixed(3)}"></i></span>`;
  return `<h3>Input</h3>
    ${setRow('Device',`<select id="setIn" aria-label="Input device" data-tip="Every audio input this computer reports.">${opts}</select><button class="icon sm" data-sa="devs" aria-label="Look for inputs again" data-tip="Look for inputs again, after plugging one in.">↻</button>`)}
    ${named||!devs.length?'':setRow('',`<span class="hint">Names show once the browser may use an input.</span><button class="chip" data-sa="mon" data-tip="Ask the browser for the input, to list its name and show its signal.">Allow</button>`)}
    ${setRow('Channel',lsMono()?'<span class="sval">Mono</span>':`<div class="seg" role="group" aria-label="Channel" data-tip="Pick the side whose meter moves when you play.">${[['L','Left',0],['R','Right',1],['B','Both']].map(([k,l,i])=>`<button data-sa="ch" data-v="${k}" aria-pressed="${k===ch}" data-tip="${k==='B'?'Both channels, mixed.':`The ${l.toLowerCase()} channel.`}">${l}${i!=null?mini(i):''}</button>`).join('')}</div>`)}
    ${setRow('Input gain',`<input type="range" id="setGainR" min="0" max="${LS_GMAX}" step="1" value="${lsGain()}" aria-label="Input gain in dB" data-tip="Boosts a quiet input inside fretmap, for this input: the meters, recorded takes and the note reader all get it. Aim for loud notes peaking around −12 dB."><input type="number" id="setGainN" min="0" max="${LS_GMAX}" step="1" value="${lsGain()}" aria-label="Input gain in dB" data-tip="Type the gain in dB, 0 to ${LS_GMAX}."><span class="hint">dB</span><button class="chip" data-sa="gauto"${LS.rec?'':' disabled'} data-tip="${LS.rec?'Play your loudest for a few seconds, then click: sets the gain so the loudest peak of the last 4 seconds lands near −12 dB.':'Start the signal monitor first, then play and click.'}">Auto</button><button class="sgw" id="setGainW" data-sa="gainw" hidden data-tip="Click to clear."></button>`)}
    ${setRow('Record takes',setSw('rec',saved.lsRec,'Record takes'),setTag('Also on the highway’s Listen'))}
    ${setRow('Note reader',`<span class="sval">${esc(lsStatus())}</span>`)}
    ${LS.inErr?`<p class="gperr" role="alert">${esc(LS.inErr)}</p>`:''}`;
}
function setMonHTML(){
  const on=!!LS.rec, mono=lsMono(), ch=lsCh();
  const m=(i,lab)=>`<div class="smeter${!mono&&(ch==='B'||'LR'[i]===ch)?' pick':''}"><span class="sch">${lab}</span><div class="strack"><i class="szone"></i><i class="sfill" id="smF${i}"></i><i class="spk" id="smP${i}"></i></div><span class="sdb" id="smD${i}">−∞ dB</span><button class="sclip${SM.clip[i]?' hit':''}" data-sa="clip" data-v="${i}" id="smC${i}" aria-label="Clip light: click to clear" data-tip="Lights when the signal reaches the top, and stays lit until you click it.">CLIP</button></div>`;
  return `<div class="smtop"><b>Signal monitor</b><span class="slive${on?' on':''}"><i></i>${on?'Listening, not recording':'Off'}</span><span class="sp"></span>
      ${on?(saved.lsRec?'<span class="hint">On while Record takes is on</span>':'<button class="chip" data-sa="moff" data-tip="Close the input.">Stop</button>'):'<button class="chip" data-sa="mon" data-tip="Listen to the input without recording.">Start</button>'}</div>
    ${mono?m(0,'M'):m(0,'L')+m(1,'R')}
    <div class="smeter sscale" aria-hidden="true"><span></span><div>${[-54,-42,-30,-18,-12,-6,0].map(d=>`<span style="left:${((d+54)/54*100).toFixed(1)}%">${d}</span>`).join('')}</div><span class="sdb">peak</span><span></span></div>
    <canvas id="smWave" aria-label="The last 4 seconds of the channel you picked"></canvas>
    <div class="smcap"><span>4 s ago</span><span>${mono?'Mono':{L:'Left',R:'Right',B:'Both, mixed'}[ch]}</span><span>now</span></div>
    <p class="smstat" id="smStat">${on?'':'Start the monitor to see the input.'}</p>`;
}
// the monitor's state: peaks held 1.5 s, clip lights latched, and 4 s of the picked channel's peaks (one a 128-sample block)
// rbuf: the same peaks before Input gain (for Auto); gT/rT: when the picked channel last clipped after gain / already before it; note: a short message by the gain
const SM={n:1500,buf:null,rbuf:null,head:0,pk:[0,0],pkT:[0,0],clip:[false,false],raf:0,last:[0,0],mine:false,gT:0,rT:0,note:null};
const smIx=()=>lsMono()?[0]:lsCh()==='B'?[0,1]:[lsCh()==='R'?1:0]; // the meters of the channel(s) fretmap uses
function setMonInit(){ if(!SM.buf){ SM.buf=new Float32Array(SM.n); SM.rbuf=new Float32Array(SM.n); }
  if(lsCan()&&!LS.rec&&!LS.opening&&(saved.lsRec||SM.mine)){ setMonStart(); return; }
  if(lsCan()&&!LS.rec&&!LS.devs) lsDevices().then(()=>{ if(st.setOn&&setSec()==='audio') setInRefresh(); });
  setMonLoop(); }
async function setMonStart(){ SM.mine=!saved.lsRec; LS.inErr='';
  try{ await lsOpen(); }catch(e){ LS.inErr=e&&e.name==='NotAllowedError'?'The browser wasn’t allowed to use the input. Allow it in the address bar, then Start again.':`The input couldn’t be opened: ${e&&e.message||e}`; SM.mine=false; }
  if(LS.rec) LS_CHN()[lsInKey()]=LS.rec.chs||2, save();
  if(LS.rec&&lsMono()) LS.rec.node.port.postMessage({ch:0});
  if(st.setOn&&setSec()==='audio'){ setInRefresh(); setMonRefresh(); } }
function setMonDone(){ cancelAnimationFrame(SM.raf); SM.raf=0; if(SM.mine&&!saved.lsRec&&!LS.take&&!(LS.cal&&LS.cal.on)) lsClose(); SM.mine=false; }
function setInRefresh(){ const c=document.getElementById('setInCard'); if(!c) return;
  const a=document.activeElement; if(a&&(a.id==='setGainR'||a.id==='setGainN')&&c.contains(a)){ setGainSync(); return; } // don't cut a drag or a typed number short
  const sel=document.getElementById('setIn');
  if(sel&&document.activeElement===sel){ // the box has focus: swap in the new list, keep the card
    const t=document.createElement('div'); t.innerHTML=setInHTML(); const n=t.querySelector('#setIn');
    if(n&&n.innerHTML!==sel.innerHTML){ const v=sel.value; sel.innerHTML=n.innerHTML; if([...sel.options].some(o=>o.value===v)) sel.value=v; } return; }
  c.innerHTML=setInHTML(); }
function setMonRefresh(){ const c=document.getElementById('setMon'); if(c){ c.innerHTML=setMonHTML(); setMonLoop(); } }
function setMonTap(d){ // from lsTap: a level message, with the picked channel's block peaks
  const t=performance.now()/1000, g=lsGainNow(); // the levels come after Input gain; divided by it, they are the input as it arrives
  for(let i=0;i<2;i++){ const v=d.lvl[i]||0; SM.last[i]=v; if(v>=SM.pk[i]||t-SM.pkT[i]>1.5){SM.pk[i]=v; SM.pkT[i]=t;} if(v>=0.999) SM.clip[i]=true; }
  for(const i of smIx()){ const v=d.lvl[i]||0; if(v/g>=0.99) SM.rT=t; else if(v>=0.99) SM.gT=t; }
  if(d.wv&&SM.buf) for(const v of d.wv){ SM.head=(SM.head+1)%SM.n; SM.buf[SM.head]=v; if(SM.rbuf) SM.rbuf[SM.head]=v/g; }
}
function setGainSync(){ // the slider and number follow the gain of the input in use
  const g=lsGain(); for(const id of ['setGainR','setGainN']){ const e=document.getElementById(id); if(e&&document.activeElement!==e) e.value=g; } }
function setGainAuto(){ // the loudest peak of the last 4 s, before gain, brought to about −12 dB
  if(!LS.rec||!SM.rbuf) return; let p=0; for(const v of SM.rbuf) if(v>p) p=v;
  if(p<0.001){ SM.note={t:performance.now()/1000,x:'Nothing heard in the last 4 seconds: play, then click Auto.'}; return; }
  lsGainSet(Math.round(-12-20*Math.log10(p))); SM.note={t:performance.now()/1000,x:`Set to ${lsGainText()}.`}; }
function setGainWarn(){ // beside Input gain: clipping in the last 2 s (before fretmap first), else a short note
  const e=document.getElementById('setGainW'); if(!e) return; const t=performance.now()/1000;
  const x=t-SM.rT<2&&SM.rT?'Input is clipping before fretmap, lower the gain on your interface':t-SM.gT<2&&SM.gT?'Clipping, lower the gain':SM.note&&t-SM.note.t<3?SM.note.x:'';
  e.hidden=!x; if(e.textContent!==x) e.textContent=x; e.classList.toggle('bad',!!x&&!(SM.note&&x===SM.note.x)); }
const smDb=v=>v>1e-6?20*Math.log10(v):-Infinity;
function setMonLoop(){ cancelAnimationFrame(SM.raf); SM.raf=requestAnimationFrame(setMonFrame); }
function setMonFrame(){
  SM.raf=0; if(!st.setOn||setSec()!=='audio') return;
  const on=!!LS.rec, mono=lsMono();
  for(let i=0;i<2;i++){ const f=document.getElementById('smF'+i); if(!f) continue;
    const lv=on?SM.last[i]:0, pk=on?SM.pk[i]:0, d=smDb(pk);
    f.style.setProperty('--v',(lsLvV(lv)*100).toFixed(1)+'%'); document.getElementById('smP'+i).style.left=`calc(${(lsLvV(pk)*100).toFixed(1)}% - 1px)`;
    document.getElementById('smD'+i).textContent=isFinite(d)?`${d.toFixed(1)} dB`:'−∞ dB';
    document.getElementById('smC'+i).classList.toggle('hit',SM.clip[i]); }
  for(let i=0;i<2;i++){ const e=document.getElementById('setChLv'+i); if(e) e.style.setProperty('--v',(on?lsLvV(SM.last[i]):0).toFixed(3)); }
  const cv=document.getElementById('smWave');
  if(cv&&cv.getContext&&cv.clientWidth){ const dpr=window.devicePixelRatio||1, W=Math.round(cv.clientWidth*dpr), H=Math.round(cv.clientHeight*dpr);
    if(cv.width!==W||cv.height!==H){cv.width=W; cv.height=H;}
    const x=cv.getContext('2d'); if(x){ x.clearRect(0,0,W,H); const mid=H/2;
      x.strokeStyle='rgba(236,228,211,.14)'; x.lineWidth=1; for(const db of [-6,-18]){ const a=Math.pow(10,db/20)*mid; [mid-a,mid+a].forEach(y=>{x.beginPath(); x.moveTo(0,y); x.lineTo(W,y); x.stroke();}); }
      if(on&&SM.buf){ const per=SM.n/W; for(let px=0;px<W;px++){ let v=0; const a=Math.floor(px*per), b=Math.max(a+1,Math.floor((px+1)*per)); for(let k=a;k<b;k++){ const s=SM.buf[(SM.head+1+k)%SM.n]; if(s>v) v=s; }
        if(v<1e-4) continue; const h=Math.max(1,Math.min(1,v)*mid); x.fillStyle=v>=0.999?'#D1495B':v>=0.5?'#E9A93A':'#2F9E6B'; x.fillRect(px,mid-h,1,h*2); } } } }
  const s=document.getElementById('smStat');
  setGainWarn();
  if(s&&on){ const ix=smIx(), pk=Math.max(...ix.map(i=>SM.pk[i])), d=smDb(pk), clip=ix.some(i=>SM.clip[i]);
    s.className='smstat'+(clip?' bad':d>-6?' warn':'');
    s.textContent=clip?(SM.rT&&SM.rT>=SM.gT?'Clipping before fretmap: turn the gain down on the interface until the clip light stays dark.':'Clipping: lower Input gain until the clip light stays dark.'):d<-40?'Very quiet: play, and check the channel, or raise Input gain.':d>-6?'Hot: loud notes may clip.':'Good level.'; }
  SM.raf=requestAnimationFrame(setMonFrame);
}
// latency: per input, measured by Check latency (ms, sd, at, offs) or set by hand (set); lsLat() reads it
function lsLatOf(k){ const L=saved.lsLat&&saved.lsLat[k]; return L?(L.set!=null?L.set:L.ms||0):0; }
function setLatSync(){
  const L=saved.lsLat&&saved.lsLat[lsInKey()], v=lsLat(), cal=LS.cal;
  const V=document.getElementById('setLatV'); if(!V) return;
  V.innerHTML=`${v}<small> ms</small>`;
  document.getElementById('setLatSrc').textContent=!L?'Not checked yet':L.set!=null?(L.ms!=null?`Set by hand · measured ${L.ms} ms`:'Set by hand'):`Measured ${new Date(L.at).toDateString()===new Date().toDateString()?'today':new Date(L.at).toLocaleDateString()}${L.sd!=null?`, ±${L.sd} ms`:''}`;
  const R=document.getElementById('setLatR'), N=document.getElementById('setLatN');
  if(document.activeElement!==R) R.value=v; if(document.activeElement!==N) N.value=v;
  const busy=cal&&cal.on;
  document.getElementById('setLatBtns').innerHTML=`<button class="btn primary" data-sa="lat" data-tip="One bar counts in, then strum muted strings on each of 16 clicks. Fretmap measures how late they come in."${busy?' disabled':''}>${L&&L.ms!=null?'Check again':'Check latency'}</button>${L&&L.set!=null&&L.ms!=null?`<button class="btn" data-sa="latm" data-tip="Go back to the measured ${L.ms} ms.">Use measured</button>`:''}`;
  const offs=cal&&cal.res&&cal.res.offs||L&&L.set==null&&L.offs||null, dots=document.getElementById('setLatDots');
  dots.innerHTML=busy?Array.from({length:16},(_,i)=>`<span class="${i<16-Math.min(16,cal.left==null?16:cal.left)?'got':''}"></span>`).join(''):offs?offs.map(o=>`<span class="got" style="height:${Math.max(4,Math.min(44,4+o*0.8)).toFixed(0)}px" title="${Math.round(o)} ms"></span>`).join(''):'';
  document.getElementById('setLatProg').textContent=busy?(cal.left==null||cal.left>16?'Counting in…':`Strum muted strings on each click: ${cal.left} to go.`):cal&&cal.res&&!cal.res.ok?cal.res.why:'Taken off each note fretmap hears when it marks a take. The click and playback don’t change.';
}
function lsLatSet(v){ // by hand, for the input in use; older takes on it are marked again
  const k=lsInKey(); v=Math.max(0,Math.min(250,Math.round(+v||0)));
  saved.lsLat=saved.lsLat||{}; const L=saved.lsLat[k]=saved.lsLat[k]||{};
  if(L.ms!=null&&v===L.ms) delete L.set; else L.set=v; if(L.at==null) L.at=now();
  save(); setLatSync(); lsRemarkSoon(k);
}
let lsRemarkT=0;
function lsRemarkSoon(k){ clearTimeout(lsRemarkT); lsRemarkT=setTimeout(()=>lsRemark(k),500); }
async function lsRemark(k){ // the takes recorded on input k, marked again with its latency now
  const cur=lsInKey(), lat=lsLatOf(k), mine=LS.metas.filter(m=>(m.inp||cur)===k&&m.cand);
  for(const m of mine){ if(m.lat===lat) continue; m.lat=lat; m.sum=lsSum(lsMatch(m,lat)); try{ await lsPut(m,null); }catch(e){} }
  if(LS.view&&mine.includes(LS.view)) await lsView(LS.view.id); else lsShow();
}
function lsInPick(id){ // a device picked here or in Listen: remembered by id and label; its channel comes back with it
  const d=(LS.devs||[]).find(d=>d.deviceId===id); saved.lsIn={id,label:d?d.label:''}; save();
  const was=!!LS.rec; lsClose(); LS.inErr='';
  if(was||saved.lsRec) lsOpen().then(()=>{ if(LS.rec){ LS_CHN()[lsInKey()]=LS.rec.chs||2; save(); if(lsMono()) LS.rec.node.port.postMessage({ch:0}); } if(st.setOn) setRender(); lsShow(); }).catch(()=>{ if(st.setOn) setRender(); });
  if(st.setOn) setRender(); lsShow();
}
function lsChSet(v){ saved.lsChs=saved.lsChs||{}; saved.lsChs[lsInKey()]=v; saved.lsCh=v; save(); if(LS.rec) LS.rec.node.port.postMessage({ch:['L','R','B'].indexOf(lsCh())}); }
// ---- Sound and backing
function setSoundHTML(){
  const nud=Object.entries(saved.gpSync||{}).filter(([,S])=>S&&((+S.off||0)||Object.values(S.from||{}).some(v=>+v)));
  const nm=k=>{const sid=gpSongOf(k), sk=sid&&LOG.skills[sid]; return sk?sk.name:k;};
  const ms=v=>`${v>0?'+':''}${v} ms`;
  return `<div class="scard">
    ${setRow('Sound',setSw('sound',saved.sound,'Sound'),setTag('Also the speaker in the top bar'))}
    ${setRow('Click',setSw('dtog',D.click,'Click','click'),setTag('Also in Drill ⚙'))}
    ${setRow('Play the notes',setSw('dtog',D.notes,'Play the notes','notes'),setTag('Also in Drill ⚙'))}
    ${setRow('Others',`${setSw('back',saved.gpBack,'Others: the file’s other tracks')}<input type="range" id="setBackVol" min="0" max="100" step="5" value="${gpBackVol()}" aria-label="Others’ volume" data-tip="How loud the file’s other tracks are.">`,setTag('Also on the highway'))}
    ${setRow('Spotlight',`<input type="range" id="setSpot" min="0" max="100" step="5" value="${gpSpot()}" aria-label="Spotlight on your track" data-tip="To the right, the other tracks get softer and duller.">`,setTag('Also on the highway'))}
    ${setRow('Play along nudges',nud.length?`<ul class="slist">${nud.map(([k,S])=>{const n=Object.values(S.from||{}).filter(v=>+v).length; return `<li><b>${esc(nm(k))}</b><span class="hint">${[S.off?`whole song ${ms(S.off)}`:'',n?`${n} section nudge${n>1?'s':''}`:''].filter(Boolean).join(' · ')}</span><button class="btn sm" data-sa="nudx" data-v="${esc(k)}" data-tip="Clear this file’s nudges.">Clear</button></li>`;}).join('')}</ul>`:'<span class="hint">None. Set them in Play along on the highway.</span>')}
    <p class="hint">Drill ⚙ keeps the rest: notes per beat, strumming each bar, start and end on, while playing, tempo ramp.</p></div>`;
}
// ---- Tutor: the tutor's own settings form, handled by its own click handler (tuClick)
function setTutorHTML(){ return `<div class="scard stutor">${tuSetHTML()}</div>`; }
// ---- Sync and storage
function setDataHTML(){
  if(st.gpFiles===undefined) gpFilesLoad().then(()=>{ if(st.setOn&&setSec()==='data') setRender(); });
  const F=st.gpFiles||[], mb=x=>x>=1048576?`${(x/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(x/1024))} KB`, cap=(saved.lsCap||LS_CAP_MB)*1048576;
  return `<div class="scard"><h3>Gist sync and backup</h3>${syncHTML()}</div>
    <div class="scard"><h3>Kept in this browser</h3>
      ${setRow('Guitar Pro files',`<span class="sval">${st.gpFiles?F.length?`${F.length} file${F.length===1?'':'s'}, ${mb(F.reduce((a,f)=>a+(f.size||0),0))}`:'None':'…'}</span><button class="btn sm" data-sa="gpfiles" data-tip="Open the stored files on the Songs tab.">Manage in Songs</button>`)}
      ${setRow('Takes',`<span class="sbar"><i style="width:${Math.min(100,LS.used/cap*100).toFixed(1)}%"></i></span><span class="sval">${LS.used?mb(LS.used):'None'} of ${(cap/1073741824).toFixed(cap%1073741824?1:0)} GB</span>`)}
      <p class="hint">Takes, Guitar Pro files and the tutor’s key, history and log stay in this browser: never in Gist sync or a backup.</p></div>`;
}
// ---- Display
function setDisplayHTML(){
  return `<div class="scard">
    ${setRow('Layout',setSeg('layout',[['auto','Automatic','From the window’s shape.'],['wide','Desktop'],['compact','Phone']],saved.layout,'Layout'),setTag('Also the top bar’s layout button'))}
    ${setRow('Highway dots show',setSeg('gplab',[['key','Degrees'],['notes','Notes'],['fret','Frets']],gpLab(),'Highway dots show'),setTag('Also in the song header'))}
    ${setRow('Finger colors',setSw('gpfing',gpFingOn(),'Finger colors'),setTag('Also in the song header'))}
    <p class="hint">Key, tuning and position stay in the focus bar; zoom, speed and Select stay on the highway.</p></div>`;
}
setEl.addEventListener('click',e=>{
  const b=e.target.closest('[data-sa]'); if(!b) return; const a=b.dataset.sa, v=b.dataset.v;
  switch(a){
    case 'close': setClose(); return;
    case 'sec': e.preventDefault(); if(v!==setSec()){ setMonDone(); saved.setSec=v; save(); setRender(); } { const n=setEl.querySelector(`.setnav [data-v="${v}"]`); if(n) n.focus({preventScroll:true}); } return;
    case 'devs': lsDevices().then(setInRefresh); return;
    case 'mon': setMonStart(); return;
    case 'moff': SM.mine=true; setMonDone(); setInRefresh(); setMonRefresh(); return;
    case 'ch': lsChSet(v); setInRefresh(); setMonRefresh(); lsShow(); return;
    case 'rec': lsRecSet(!saved.lsRec).then(()=>{ if(st.setOn) setRender(); }); return;
    case 'clip': SM.clip[+v]=false; b.classList.remove('hit'); return;
    case 'gauto': setGainAuto(); setGainWarn(); return;
    case 'gainw': SM.gT=SM.rT=0; SM.note=null; setGainWarn(); return;
    case 'lat': lsLatCheck(); return;
    case 'latm': { const L=saved.lsLat[lsInKey()]; delete L.set; save(); setLatSync(); lsRemarkSoon(lsInKey()); return; }
    case 'sound': saved.sound=!saved.sound; save(); renderStats(); if(saved.sound) tone(57); setRender(); return;
    case 'dtog': D[v]=!D[v]; save(); render(); return;
    case 'back': saved.gpBack=!saved.gpBack; if(!saved.gpBack&&gpOn()) gpBackHush(); save(); render(); return;
    case 'nudx': if(saved.gpSync) delete saved.gpSync[v]; save(); render(); return;
    case 'gpfiles': setClose(true); setMode('songs'); st.newSong=false; st.songPane='files'; gpFilesLoad(); render(); return;
    case 'layout': saved.layout=v; save(); applyLayout(); render(); return;
    case 'gplab': saved.gplab=v; save(); render(); return;
    case 'gpfing': saved.gpFing=!gpFingOn(); save(); render(); return;
  }
});
setEl.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='setIn'){ lsInPick(t.value); return; }
  if(t.id==='setLatN'||t.id==='setLatR'){ lsLatSet(t.value); return; }
  if(t.id==='setGainR'||t.id==='setGainN'){ lsGainSet(t.value); t.value=lsGain(); return; }
  if(t.id==='setBackVol'){ saved.gpBackVol=+t.value; if(gpOn()) gpBackApply(); save(); return; }
  if(t.id==='setSpot'){ saved.gpSpot=+t.value; if(gpOn()) gpBackApply(); save(); return; }
});
setEl.addEventListener('focusin',e=>{ if(e.target.id==='setIn'&&lsCan()) lsDevices().then(setInRefresh); }); // read the inputs again each time the list is opened
setEl.addEventListener('input',e=>{ const t=e.target;
  if(t.id==='setLatR'){ document.getElementById('setLatN').value=t.value; document.getElementById('setLatV').innerHTML=`${t.value}<small> ms</small>`; }
  if(t.id==='setLatN'&&t.value!==''){ const r=document.getElementById('setLatR'); r.value=t.value; }
  if(t.id==='setGainR'||t.id==='setGainN'&&t.value!==''){ const o=document.getElementById(t.id==='setGainR'?'setGainN':'setGainR'); if(o) o.value=t.value; lsGainSet(t.value,true); } }); // the gain moves as you drag
setBtn.innerHTML=ICONS.gear;
setBtn.addEventListener('click',()=>st.setOn?setClose():setOpen());
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.setOn&&document.getElementById('gloss').hidden&&!setTyping(e.target)){ e.preventDefault(); setClose(); } });
try{ navigator.permissions.query({name:'microphone'}).then(p=>{ p.onchange=()=>lsDevices().then(()=>{ if(st.setOn&&setSec()==='audio') setInRefresh(); }); }).catch(()=>{}); }catch(e){} // allowed or blocked: list the inputs again
if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange',()=>{ lsDevices().then(()=>{ if(st.setOn&&setSec()==='audio') setInRefresh(); }); });

window.__fretDebug={gvNeck,gvDraw,dhOn,dhGet,dhSong,dhDraw,dhCur,dhSameNext,lsQD,lsNewTakeD,lsExpD,lsTabMarksD,lsSugD,lsDrillOn,stepKind,setOpen,setClose,setRender,lsLatSet,lsLatOf,lsGainSet,lsGainOf,lsGain,lsGainNow,lsOpen,lsClose,setGainAuto,setGainWarn,lsRemark,lsChSet,lsInPick,lsMono,setMonTap,SM,LS,lsMatch,lsSum,lsSumText,lsLatGuess,lsSaveTake,lsTiming,tuTiming,lsOgg,lsCrc,lsOnsets,lsLatFrom,lsResampler,lsAnalyzer,lsMeta,lsNewTake,lsPut,lsLoad,lsDel,lsTidy,lsView,lsExpect,lsBarHTML,lsPanelHTML,lsSug,lsQAt,lsPassAt,lsWorkerMain,LS_FILES,LS_BP_OFF,gpMidi,gpKeepPlace,gpSelFrom,gpSelTo,gpSelEnd,gpSelLoop,gpSelAsk,gpSelText,gpCell,gpLQ,gpStart,gpEnd,tuSelCtx,gpSpotGain,gpSpotHz,gpBackBuild,gpBackHTML,gpBackQueue,gpBackTracks,gpChordShape,gpChordHover,gpSheetNext,tuStaff,tuStaffHTML,tuStaffSig,tuCtxSend,tuPg,tuPgGo,tuPgBack,tuParas,keyName,modeName,gpArpShape,gpArpOpen,gpArpShow,gpArpClose,tabOpen,tabPutBack,gpSheetModel,gpSheetText,gpSheetU0,gpSheetN,gpVal,gpPieces,gpSig,gpWritten,gpSheetQAt,gpSheetLay,gpSyncStart,gpTap,gpSyncSet,gpSyncData,gpQAt,gpTimeOf,gpNudgeAt,gpShapeTune,gpAccTrack,gpAccVoice,GP_ACC,parseChord,fcNow,fcFr,strumArrows,triadList,triadPick,triadShape,triName,cbVoicings,cbSpots,cbFing,cbNameIt,cbFrom,cbMove,cbSuf,cbHTML,mineBars,mineProg,mineList,cpOpen,get CP(){return CP},cbXShown,setLoop,loopOn,lkFingList,stdOpen,lkChords,lkPairs,lkSel,lkWin,shapeFits,ivShapeList,fingering,fingerMoves,tipFor,skillNow,capo,saveParts,exSong,autoVoicing,chordIn,voicingChoices,parseChord,TIP_SEL,st,get LOG(){return LOG},lg,sync,schedule,mergeLogs,syncNow,bestOf,addSong,importLog,EXS,EX_BY,exStart,exGo,routines,openRoutine,chipDone,exProgress,stepProgress,gradeEntry,gradeOf,fillSet,editStart,ceditStart,runOf,setupSkill,stepState,followKey,parseChords,TOKEN_KEY,LOG_KEY,get cur(){return cur},F,D,R,saved,met,genSeq,boxNotes,refresh,RPAT,curPat,counting,PROGS,PROG_BY,PROG_FIX,progLabel,setProgChord,pschedule,setWhere,setPlan,passEnd,cycleShapes,techMarks,regen};
Object.assign(window.__fretDebug,{gpRead,gpOrder,gpInflate,gpOpenFile,gpLabel,gpIv,gpBendTo,gpKeyGuess,keyRank,keyFits,gpKeyData,gpKeySecs,gpSecKey,keySay,keyText,gpKeyOf,gpSchedule,gpPlay,gpPause,gpClose,gpSeek,gpBarAt,gpFrame,gpHighway,gpRestore,gpSwap,gpForget,GP_FILE_KEY,GP_PLACE_KEY,gpDbPut,gpDbGet,gpDbDel,gpDbList,gpDbClear,gpHash,gpSongInfo,gpSongParts,gpPartBars,songPartBars,gpOpenSongPart,gpImport,gpOpenSong,gpSongOf,gpRunImport,gpFilesLoad,songRows,gpLab,gpNameFromFile,gpChords,gpBarChordList,gpArpFind,gpLoopPart,gpGeom,gpZoom,gpZoomTo,gpBarStep,gpOv,gpFingers,gpFingOn,GP_FC}); Object.defineProperty(window.__fretDebug,'gp',{get(){return st.gp}});
Object.assign(window.__fretDebug,{positions,boxShape,MIDI,OPEN,tunKind,tunLabel,setTuning,tuneTo,TUNINGS,tuStdFr,gpTuneName,tuMidi,gpSetTune,tuChordName,tuContext,tuScreen,render});
Object.assign(window.__fretDebug,{jmClean,jmEvents,jmFrets,jmTempo,jmAnalyse,jmSong,jmDone,jmOpen,jmKeep,jmSend,jmCtx,jmTakeInfo,jmStart,jmStop,jmShow,jmPopHTML,jmBuilderHTML,jmView:()=>JM,tabParse,tuRunTool,gpView,LOGv:()=>LOG,lsEnd});
Object.assign(window.__fretDebug,{tuTempo,tuTempoNow,tuTempoUndo,tuRunTool,TU_TOOLS_MORE,tuSystem,tuTheory,tuTheoryOf,tuJustAsking,tuClaims,tuKind,tuGuideErrs,tuV,tuRecallRun,tuVBackfill,tuAbout,tuRecall,tuPractice,tuLinkEntry,tuNotesHere,tuHReply,tuMem:()=>TUH,tuLog,tuLogMem,TU_LKEY,tuChordErr,tuChordNames,tuShape,tuFilePick,tuHist,tuChordName,tuBarChords,tuSongFacts,TU_EXAMPLES,tuBarGrid,tuCount,tuSend,tuCheck,tuItems,tuBarSpan,tuCtxDiff,tuContext,tuScreen,tuScreenText,tuDraftOps,tuSongInfo,tuOptions,tuStrumText,tuSetOf,tuAccept,tuShow,tuSystem,tuRender,TU_TOOL,TU_KEY,gpGrade,gpRunNow,gpLogEnd,gpNote,runNote,tuEntryText,findEntry,gpLoopApply,exStart}); Object.defineProperty(window.__fretDebug,'tu',{get(){return st.tu}}); Object.defineProperty(window.__fretDebug,'tuF',{get(){return tuF}}); Object.defineProperty(window.__fretDebug,'tuL',{get(){return tuL}});
fillSelects();
render();
setTimeout(syncNow,300); // does nothing without a token
})();
