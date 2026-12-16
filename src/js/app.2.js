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
