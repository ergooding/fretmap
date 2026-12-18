// ---------- the builder rows and the panel ----------
function gpTuneName(t){ // "standard", "drop D (D A D G B E)", "DADGAD (D A D G A D)", "custom (…)"
  if(t.shift&&t.realTuning) return `standard shapes, tuned ${tunLabel(t.realTuning.slice().reverse())}: it sounds ${gpShiftWords(t.shift)} than the shapes`;
  if(t.tuning.length!==6) return t.tuning.map(m=>NOTES[m%12]).reverse().join(' ');
  return tunLabel(t.tuning.slice().reverse());
}
function gpTuneOpts(){const fileT=gpSix(gpTr())?gpTr().tuning.slice().reverse():null, tf=tunFind(MIDI);
  return TUNINGS.map(t=>`<option value="${t[0]}"${tf===t?' selected':''}>${t[1]}${fileT&&tunSame(fileT,t[2])?' (from the file)':''}</option>`).join('')
    +(tf?'':`<option value="custom" selected>Custom: ${esc(tunNotes())}${fileT&&tunSame(fileT,MIDI)?' (from the file)':''}</option>`)
    +(fileT&&!tunFind(fileT)&&!tunSame(fileT,MIDI)?`<option value="file">Custom: ${esc(tunNotes(fileT))} (from the file)</option>`:'');}
function gpSetTune(){ // the neck takes the open track's tuning, as the key comes from the file; closing the file puts yours back
  const tr=gpTr(); if(!tr||!gpSix(tr)) return false;
  const m=tr.tuning.slice().reverse(); if(tunSame(m,MIDI)) return false;
  tuneTo(m); st.gp.tuned=tunLabel(); return true;
}
function gpBuilderHTML(){
  const g=st.gp, s=g.song, tr=gpTr(), K=g.guess, sig=K.ks===0?'no sharps or flats':`${Math.abs(K.ks)} ${K.ks>0?'sharp':'flat'}${Math.abs(K.ks)>1?'s':''}`;
  const tracks=s.tracks.map((t,i)=>`<option value="${i}"${i===g.ti?' selected':''}${gpSix(t)?'':' disabled'}>${esc(t.name||'Track '+(i+1))}${t.perc?' (drums, not shown)':gpSix(t)?'':` (${t.tuning.length} strings, not shown)`}</option>`).join('');
  const kn=`${keyName(cur.key)} ${F.mode===5&&F.fam==='major'?'minor':F.mode===0&&F.fam==='major'?'major':modeName()}`;
  const KD=K.det||K, kc=(KD.secs||[]).filter(x=>x.key!==K.key||x.minor!==K.minor), same=K.key===F.key&&F.fam==='major'&&F.mode===(K.minor?5:0);
  const keyNote=(same?(K.by==='you'?`Key: <b>${esc(kn)}</b>, the key you set for this song; fretmap worked out ${esc(keySay(KD))}. Pick the key marked (detected) at the top to go back to it.`
      :`Key: worked out from the notes and chords, ${esc(keySay(KD))}: the notes each count for how long they ring (more on the beat and in the bass), the chords for the bars they last, and the home note from the first bass note, the last chord, the chord held longest and the note most returned to. The file’s key signature has ${sig}${K.ks?', taken as a hint only':', which says nothing about the key'}. The colors are degrees in <b>${esc(kn)}</b>; change it at the top if that’s wrong.`)
    :`The colors are degrees in <b>${esc(kn)}</b>, the key at the top.`)
    +(kc.length?` Key change${kc.length>1?'s':''}: ${kc.map(x=>`${esc(x.name)} (bars ${x.a+1}–${x.b+1}) is in ${keyText(x.key,x.minor)}`).join('; ')}; the colors stay in the song’s key there.`:'');
  const about=fold('gpkey','About this file',`<p class="gpmeta">${s.format.toUpperCase()} · ${s.bars.length} bars${g.bars.length!==s.bars.length?` (${g.bars.length} with repeats)`:''} · ${s.tempo} bpm${s.tempos.length?', with tempo changes':''} · tuning ${esc(gpTuneName(tr))}${tr.capo?` · capo ${tr.capo}`:''}</p>
    <p class="hint gplocal">Read in this browser from your computer and never uploaded. This browser keeps it for next time, until you close it with ✕.</p>
    <p class="hint">${keyNote}</p>${g.chordSrc?`<p class="hint">Chord names above the highway: ${g.chordSrc.from==='tab'?'the ones the tab gives, over the notes they sound under':g.chordSrc.from==='file'?`the file’s own, on ${esc(g.chordSrc.track)}`:`${g.chordSrc.from==='both'?'the file’s own where it has them (upright); the rest (<i>slanted</i>) are':'<i>slanted</i> because they are'} worked out from the notes ${esc(g.chordSrc.track)} plays, named as Explore names them in the key at the top. Two notes a 5th apart are a power chord (A5); a bar of single notes that spell a chord is marked arp.`}</p>`:''}${g.chordSrc?`<p class="hint">A band behind notes marks an arpeggio of the chord named above: at least 3 single notes in a row under that chord, all tones of it and 3 different ones, across at least 3 strings, with at most one half or whole step between neighbours. A rest, a note outside the chord, a second step or the chord changing ends it, so runs and melodies aren’t grouped. Click a band (or its name over the notation) to see its shape as a chord diagram. Point at a chord name (tap on a phone) to see that chord as it’s played there.</p>`:''}${g.lyrics?`<p class="hint">Lyrics under the notation: the file’s own, from ${esc(g.lyrics.track)}; the word sung now is gold.</p>`:''}<div class="nkey">
    ${gpFingOn()?gpKeyRow(`<span class="dot" style="--c:${GP_FC[1]}">1</span>`,'Finger colors on: each note takes the color of the finger to fret it with (legend at the top). Files carry no fingering, so fretmap works it out: one finger a fret from the index, as few shifts as it can, chords as their chord diagram. Open strings are pearl.'):''}
    ${gpKeyRow(`<span class="dot root" style="--c:${COL[0]}">${gpLab()==='fret'?'5':gpLab()==='notes'?esc(keyName()):'R'}</span>`,'The note to play, colored by its degree. The root is gold with a pearl ring. What the dots say follows Dots show at the top.')}
    ${gpKeyRow(`<span class="dot outk" style="--c:${COL[F.mode===5?11:10]}">${IV[F.mode===5?11:10][0]}</span>`,'A dashed edge: a note from outside the key.')}
    ${gpKeyRow('<span class="gpk">━━</span>','The bar behind a note: how long it rings. The gold line is now.')}
    ${gpKeyRow('<span class="gpk">h p</span>','A hammer-on or pull-off to the next note on that string. sl.: a slide to it.')}
    ${gpKeyRow('<span class="gpk">↗ full → R</span>','A bend: how far, and the degree it reaches.')}
    ${gpKeyRow('<span class="gpk">∿ PM</span>','Vibrato; PM, a palm mute; ( ) a ghost note; × a dead note.')}
    ${gpKeyRow('<b>1 e &amp; a</b>','Under the highway, the bars around now as notation with tab, each beat the same width and the count under every note. Guitar is written an octave above how it sounds (the small 8 under the clef). The page turns as you play; click a note to jump there.')}</div>`);
  const play=rowsHTML({V:liveV(),live:true,act:'bchip',fold:true,rows:[bRows(liveV(),true).find(r=>r.k==='plan')]});
  return `${play}<div class="gprow"><span class="blab">File</span><b class="gpname" title="${esc(g.name)}">${esc(g.name)}</b><span class="gpfile"><button class="chip" data-act="gpopen" data-tip="Open another Guitar Pro file (.gp3, .gp4, .gp5, .gpx or .gp) from this computer.">Open…</button><button class="icon sm" data-act="gpclose" aria-label="Close the file" data-tip="Close the file and go back to Drill’s own rows. Your key comes back.">✕</button></span></div>
    <label class="gprow"><span class="blab">Track</span><select class="bsel gpsel" id="gpTrack" aria-label="Track" data-tip="The part to play. Drums and tracks without 6 strings aren’t shown.">${tracks}</select></label>
    ${gpBackHTML()}${gpAccHTML()}${gpSyncHTML()}${lsPanelHTML()}${about}${tuGripsHTML()}${st.gpErr?`<p class="gperr" role="alert">${esc(st.gpErr)}</p>`:''}`;
}
const gpKeyRow=(d,t)=>`<div class="nk"><span class="nk-d">${d}</span><span>${t}</span></div>`;
function gpPanelHTML(){
  const g=st.gp, spd=Math.round(saved.gpSpeed*100), P=g.loop&&g.parts.find(p=>p.a===g.loop[0]&&p.b===g.loop[1]);
  const chip=g.loop?`<span class="loopchip" id="gpLoopChip"><span>Looping ${gpLoopBeats()?esc(gpSelText({a:g.loopQ.a,b:g.loopQ.b})):`${P?esc(P.name)+', ':''}bars ${g.bars[g.loop[0]].bi+1}–${g.bars[g.loop[1]].bi+1}`}</span><button data-act="gpwhole" aria-label="Stop looping: play the whole song" data-tip="Stop looping: play the whole song.">✕</button></span>`:'';
  return `<div class="pbar gp${wide?' pin':''}" id="pbar">
      <button class="icon" data-act="gpslow" aria-label="Slower" data-tip="Slower: 5% less of the file’s tempo.">−</button>
      <span class="bpm gpspd"><span id="bpmVal">${Math.round(gpBpm(Math.max(0,g.cur))*(gpSyncOn()?1:saved.gpSpeed))}</span><small>bpm, ${gpSyncOn()?100:spd}%</small></span>
      <button class="icon" data-act="gpfast" aria-label="Faster" data-tip="Faster: 5% more of the file’s tempo.">+</button>
      <button class="btn primary play" data-act="play">${g.playing?'❚❚ Pause':'▶ Play'}</button>
      ${!g.playing&&g.cur>gpStart()+1e-6?'<button class="icon" data-act="gprestart" aria-label="Restart from the top" data-tip="Back to the start (of the loop, if there is one).">⏮</button>':''}
      ${timerHTML()}${gpPassHTML()}${lsBarHTML()}${g.tab?'':`<button class="chip" data-act="gpsync" aria-pressed="${gpSyncOn()}" data-tip="Play along with the song on Spotify or another player: start together, tap to align, nudge. Holds 100% speed.">Play along</button>`}<span class="pcount" id="pcount"></span>${chip}${wide?'<span class="sp"></span><span class="gpkeys">Space plays · ← → move a bar · + − zoom</span>':''}
      <button class="icon gear" data-act="sheet" aria-label="Drill settings" aria-haspopup="dialog" data-tip="The click and the notes you hear.">⚙</button></div>
    ${setsHTML()}`;
}
function gpSwap(on){ // Play swaps between the highway and Drill's own setup; the file stays open
  const g=st.gp; if(!g||!g.off===on) return;
  if(on){stopMet(); st.paused=false; g.off=false; g.prev={key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode}; gpSetKey(); render(); return;}
  gpStop(); g.off=true; const p=g.prev;
  if(p){Object.assign(F,{key:p.key,fam:p.fam,mode:p.mode}); if(p.fmode==='song'&&focusSong()===null) saved.fmode='song';}
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects();
}
document.addEventListener('input',e=>{ if(!gpOn()) return; if(e.target.id==='gpBackVol') gpBackSetVol(e.target.value); if(e.target.id==='gpSpot') gpSpotSet(e.target.value); }); // the other tracks' volume moves as you drag
function gpPickFile(){const i=document.getElementById('gpFile'); if(i){i.value=''; i.click();}}
document.getElementById('gpFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0]; if(!f) return;
  const rd=new FileReader(); rd.onload=()=>{const buf=rd.result.slice(0); if(gpOpenFile(rd.result,f.name)) gpImport([{name:f.name,buf}]).then(gpFilesLoad);}; rd.onerror=()=>{if(gpView()) st.gpErr=`Couldn’t read ${f.name}.`; else st.bmsg=esc(`Couldn’t read ${f.name}.`); render();}; rd.readAsArrayBuffer(f);});
document.addEventListener('change',e=>{
  if(!gpOn()) return;
  if(e.target.classList.contains('gpms')){gpSyncSet(e.target.dataset.w,e.target.value); return;}
  if(e.target.id==='gpBackVol'){gpBackSetVol(e.target.value); save(); render(); return;}
  if(e.target.id==='gpSpot'){gpSpotSet(e.target.value); save(); render(); return;}
  if(e.target.id==='gpTrack'){st.gp.ti=+e.target.value; gpStop(); gpBuild(); if(gpSetTune()) fillSelects(); render();} // the key stays: it's the song's
  if(e.target.id==='gpTune'){const v=e.target.value, t=TUNINGS.find(x=>x[0]===v), m=t?t[2]:v==='file'?gpTr().tuning.slice().reverse():null; if(m&&tuneTo(m)){fillSelects(); render();}}
  if(e.target.id==='gpKey'&&e.target.value!=='cur') gpKeyPick(e.target.value);
});
function gpAct(act,b){
  if(act.startsWith('gpjm')) return jmAct(act,b);
  if(act.startsWith('gpls')) return lsAct(act,b);
  const g=st.gp;
  switch(act){
    case 'gpview': saved.gView=b.dataset.v==='neck'?'neck':''; if(saved.gView) st.gpSelOn=false; save(); render(); return true;
    case 'gpopen': if(gpOn()&&st.gp.off) gpSwap(true); else gpPickFile(); return true;
    case 'gpadd': st.gpInto=null; {const i=document.getElementById('gpFiles'); i.value=''; i.multiple=true; i.click();} return true;
    case 'gprepl': st.gpInto=b.dataset.id; {const i=document.getElementById('gpFiles'); i.value=''; i.multiple=false; i.click();} return true;
    case 'gpfiles': st.songPane=st.songPane==='files'?null:'files'; st.gpClearAsk=false; gpFilesLoad(); render(); return true;
    case 'gpimpx': st.songPane=null; render(); return true;
    case 'gpshow': st.song=b.dataset.id; st.songPane=null; st.newSong=false; if(st.gpNew) st.gpNew.delete(st.song); render(); return true;
    case 'gpplay': gpOpenSong(b.dataset.id); return true;
    case 'gpimpnew':{const r=st.imp&&st.imp.res[+b.dataset.i], buf=r&&st.imp.bufs[r.file]; if(!buf) return true;
      gpImport([{name:r.file,buf}],null,{asNew:true}).then(([x])=>{st.imp.res[+b.dataset.i]=x; if(x.status==='added') (st.gpNew=st.gpNew||new Set()).add(x.song); gpFilesLoad(); render();}); return true;}
    case 'gpfdel':{const id=b.dataset.id; gpDbDel(id).catch(()=>{}).then(gpFilesLoad); return true;}
    case 'gpfclear': if(!st.gpClearAsk){st.gpClearAsk=true; render(); return true;} st.gpClearAsk=false; gpDbClear().catch(()=>{}).then(gpFilesLoad); return true;
    case 'gpfkeep': st.gpClearAsk=false; render(); return true;
    case 'gpclose': gpClose(); return true;
    case 'gpacc':{ const was=g.playing; gpStop(); g.acc=b.dataset.v||''; if(g.acc) saved.gpAcc=g.acc; gpBuild(); g.accNone=!!b.dataset.v&&!g.acc; if(gpSetTune()) fillSelects(); save(); if(was) gpPlay(); else render(); return true;}
    case 'gpback': saved.gpBack=!saved.gpBack; if(!saved.gpBack) gpBackHush(); save(); render(); return true;
    case 'gpplayacc': gpOpenSong(b.dataset.id,saved.gpAcc||'strum'); return true;
    case 'gplab': saved.gplab=b.dataset.v; save(); render(); return true;
    case 'gpfing': saved.gpFing=b.dataset.v==='1'; save(); render(); return true;
    case 'gpsheetlook': saved.gpSheet=b.dataset.v; save(); render(); return true;
    case 'gpslow': case 'gpfast': if(gpSyncOn()) return true; g.pend=null; saved.gpSpeed=Math.max(0.3,Math.min(1.5,Math.round((saved.gpSpeed+(act==='gpfast'?.05:-.05))*100)/100)); save();
      if(g.playing){const q=g.cur; g.lap={t0:ac.currentTime+0.05,q0:q,sq:q}; g.next=null; g.endAt=0; if(met.ending){met.ending=false; g.stopAt=0; met.endAt=ac.currentTime;}} render(); return true;
    case 'gprestart': gpSeek(gpStart()); render(); return true;
    case 'gpwhole': g.loop=null; render(); return true;
    case 'gpsync': gpStop(); g.sync=!gpSyncOn(); g.taps=[]; g.count=null; st.gpErr=''; render(); return true;
    case 'gpsyncgo': gpSyncStart(); return true;
    case 'gptap': gpTap(); return true;
    case 'gpgrade': gpGrade(b.dataset.v); return true;
    case 'gpnud':{ const w=b.dataset.w, S=gpSyncData(), v=w==='off'?S.off||0:S.from[gpFromBar()]||0; gpSyncSet(w,v+(+b.dataset.d)); return true;}
    case 'gpnudx': gpSyncSet(b.dataset.u,0); return true;
    case 'gpzoom': gpZoomTo(+b.dataset.z); return true;
    case 'gpselon': st.gpSelOn=!st.gpSelOn; render(); return true;
    case 'gpselloop': gpSelLoop(); return true;
    case 'gpselask': gpSelAsk(); return true;
    case 'gpselx': g.sel=null; render(); return true;
  }
  return false;
}
// the highway: drag to scrub, the wheel scrolls, Ctrl and the wheel zoom
let gpDrag=null;
['gphead','hwh'].forEach(id=>document.getElementById(id).addEventListener('click',e=>{const b=e.target.closest('[data-act]'); if(b&&gpOn()&&b.dataset.act.startsWith('gp')) gpAct(b.dataset.act,b);}));
document.addEventListener('pointerdown',e=>{
  if(!gpOn()) return;
  if(e.target.id==='hw'&&!st.gp.playing&&!st.gpSelOn){gpDrag={x:e.clientX,q:st.gp.cur,scrub:true}; try{e.target.setPointerCapture(e.pointerId);}catch(_){}}
});
document.addEventListener('pointermove',e=>{
  if(!gpDrag||!gpOn()) return;
  if(gpDrag.scrub){st.gp.cur=Math.max(0,Math.min(st.gp.total,gpDrag.q-(e.clientX-gpDrag.x)/gpGeom(gpHwW()).PX)); gpDraw();}
});
document.addEventListener('pointerup',e=>{
  if(!gpDrag||!gpOn()){gpDrag=null; return;}
  gpDrag=null; render();
});
document.getElementById('hw').addEventListener('wheel',e=>{
  if(!gpOn()||st.mode!=='drill') return; e.preventDefault();
  if(e.ctrlKey||e.metaKey){const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(e.deltaY>0?1:-1)))]); return;}
  gpSeek(st.gp.cur+(e.deltaY+e.deltaX)/100*gpZoom()*st.gp.barQ/8); clearTimeout(gpWheelT); gpWheelT=setTimeout(render,150);
},{passive:false});
let gpWheelT=0;
// the whole-song strip: click jumps to a bar, the white frame drags to scrub, a drag across bars loops them, a section's name loops it
{const ov=document.getElementById('ov'); let m=null;
  const qOf=e=>{const r=ov.getBoundingClientRect(); return Math.max(0,Math.min(st.gp.total-1e-6,(e.clientX-r.left)/(r.width||1)*st.gp.total));};
  ov.addEventListener('pointerdown',e=>{ if(!gpOn()) return; const r=ov.getBoundingClientRect(), y=e.clientY-r.top, q=qOf(e), v=gpGeom(gpHwW());
    try{ov.setPointerCapture(e.pointerId);}catch(_){}
    if(y<22){const h=gpOvHits.find(h=>e.clientX-r.left>=h.x0&&e.clientX-r.left<h.x1); if(h){gpLoopPart(h.i); m=null; return;}}
    m=q>=v.q0&&q<=v.q1?{k:'frame',off:q-st.gp.cur}:{k:'loop',a:gpBarAt(q),moved:false};});
  ov.addEventListener('pointermove',e=>{ if(!m||!gpOn()) return; const q=qOf(e);
    if(m.k==='frame'){gpSeek(q-m.off); return;}
    const u=gpBarAt(q); if(u!==m.a) m.moved=true; if(m.moved){st.gp.loop=[Math.min(m.a,u),Math.max(m.a,u)]; gpOv(); gpHighway();}});
  const up=()=>{ if(!m||!gpOn()){m=null; return;} const d=m; m=null; if(d.k==='loop') gpSeek(d.moved?gpStart():st.gp.bars[d.a].q0); render(); };
  ov.addEventListener('pointerup',up); ov.addEventListener('pointercancel',up);}
// keys on the highway: ← → move a bar, + − zoom (Space plays, as in Drill). Before Drill's own ← → (positions), which don't apply here
function gpBarStep(d){const g=st.gp, u=gpBarAt(Math.max(0,g.cur)), b=g.bars[u]; const t=d>0?Math.min(g.bars.length-1,u+1):Math.max(0,g.cur-b.q0>.3?u:u-1); gpSeek(g.bars[t].q0); render();}
document.addEventListener('keydown',e=>{
  if(!gpOn()||st.mode!=='drill'||!gpView()||typingIn(e.target)||e.metaKey||e.ctrlKey||e.altKey||cpOpen_()||!document.getElementById('gloss').hidden) return;
  const k=e.key;
  if(gpSyncOn()&&(k==='t'||k==='T'||k==='['||k===']')){ e.preventDefault(); e.stopImmediatePropagation(); if(k==='t'||k==='T') gpTap(); else gpSyncSet('off',(gpSyncData().off||0)+(k===']'?10:-10)); return; }
  if((k==='c'||k==='C')&&gpCanMark()){ e.preventDefault(); e.stopImmediatePropagation(); gpGrade('clean'); return; }
  if(k!=='ArrowRight'&&k!=='ArrowLeft'&&k!=='+'&&k!=='='&&k!=='-') return;
  e.preventDefault(); e.stopImmediatePropagation();
  if(k==='ArrowRight'||k==='ArrowLeft') gpBarStep(k==='ArrowRight'?1:-1);
  else {const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(k==='-'?1:-1)))]);}
},true);
if(window.ResizeObserver) new ResizeObserver(()=>{ if(gpOn()&&st.mode==='drill'){gpHighway(); gpOv();} }).observe(document.getElementById('hw'));
['gpsheet','gpsheet2'].forEach(id=>document.getElementById(id).addEventListener('click',e=>{ if(!gpOn()||st.mode!=='drill'||st.gpSelOn) return;
  const c=e.currentTarget, r=c.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top, h=gpArpHit(c._ch,x,y)||gpArpHit(c._arp||(id==='gpsheet'?st.gp.shArpHits:null),x,y); if(h){gpArpOpen(h.A,c,h); return;}
  const q=gpSheetQAt(e.clientX,c); if(q!=null){gpSeek(q); render();} }));
['gpsheet','gpsheet2'].forEach(id=>{const c=document.getElementById(id); // hover a chord name over the notation: its diagram
  c.addEventListener('pointermove',e=>{ if(!gpOn()||e.buttons||e.pointerType==='touch') return; c.style.cursor=gpChordHover(c,c._ch,e)||gpArpHit(c._arp,e.clientX-c.getBoundingClientRect().left,e.clientY-c.getBoundingClientRect().top)?'pointer':''; });
  c.addEventListener('pointerleave',()=>{ const o=st.gp&&st.gp.arpPop; if(o&&o.hover) gpArpClose(); });});
// a click (not a drag) on a band on the highway opens its shape
{const hw=document.getElementById('hw'); let down=null;
  hw.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  hw.addEventListener('click',e=>{ if(!gpOn()||st.mode!=='drill'||st.gpSelOn||down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>4) return;
    const r=hw.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top, h=gpArpHit(st.gp.chHits,x,y)||gpArpHit(st.gp.arpHits,x,y); if(h) gpArpOpen(h.A,hw,h); });
  hw.addEventListener('pointermove',e=>{ if(!gpOn()||e.buttons||e.pointerType==='touch') return; const r=hw.getBoundingClientRect(); hw.style.cursor=gpChordHover(hw,st.gp.chHits,e)||gpArpHit(st.gp.arpHits,e.clientX-r.left,e.clientY-r.top)?'pointer':''; });
  hw.addEventListener('pointerleave',()=>{ const o=st.gp&&st.gp.arpPop; if(o&&o.hover) gpArpClose(); });}
document.getElementById('gparp').addEventListener('click',e=>{ if(e.target.closest('[data-act=gparpx]')) gpArpClose(); });
