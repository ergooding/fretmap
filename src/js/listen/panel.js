  return 'Basic Pitch (2.4 MB with what runs it) loads the first time you record, then works offline.'; }
function lsTakesHere(){ if(lsDrillOn()){ const k=skillNow().id; return LS.metas.filter(m=>m.src==='drill'&&m.skill===k).sort((a,b)=>a.at-b.at); } const g=st.gp; if(!g) return []; const k=gpSkill().id; return LS.metas.filter(m=>m.skill===k).sort((a,b)=>a.at-b.at); }
function lsPanelHTML(){
  const g=st.gp, DR=lsDrillOn(); if(!g&&!DR) return ''; const on=!!saved.lsRec, can=lsCan();
  if(on&&can&&!LS.rec&&!LS.tried){ LS.tried=true; setTimeout(()=>{ lsOpen().catch(()=>{}); lsWorker().catch(()=>{}); },0); } // Record takes was left on: the input (for the level) and the note reader, once a visit
  const devs=LS.devs||[], L=saved.lsLat&&saved.lsLat[lsInKey()], cal=LS.cal;
  const pick=saved.lsIn||{}, opts=devs.length?devs.map((d,i)=>`<option value="${esc(d.deviceId)}"${d.deviceId===pick.id||!pick.id&&d.deviceId==='default'?' selected':''}>${esc(d.label||`Input ${i+1}`)}</option>`).join(''):`<option value="">${esc(pick.label||'Default input')}</option>`;
  const lvl=LS.lvl||[0,0], bar=(i,lab)=>`<span class="lsm${['L','R','B'].indexOf(lsCh())===i||lsCh()==='B'?' on':''}"><small>${lab}</small><i id="lsLv${i}" style="--v:${lsLvV(lvl[i]).toFixed(3)}"></i></span>`;
  const latT=cal&&cal.on?`Strum (muted) on each click: ${cal.left==null?16:cal.left} to go.`:cal&&cal.res&&!cal.res.ok?cal.res.why:L?`${L.ms} ms, steady to ±${L.sd} ms · checked ${new Date(L.at).toDateString()===new Date().toDateString()?'today':new Date(L.at).toLocaleDateString()}`:'Not checked yet: marks need it.';
  const takes=lsTakesHere(), shown=takes.slice(-6).reverse(), mb=x=>x>=1048576?`${(x/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(x/1024))} KB`;
  const row=m=>{ const i=takes.indexOf(m)+1, s=m.sum, sug=s&&s.sug, pl=LS.pb&&LS.pb.id===m.id, del=LS.del===m.id;
    return `<div class="lstake${LS.view===m?' on':''}"><button class="icon sm" data-act="gplsplay" data-id="${m.id}" aria-label="${pl?'Stop':'Play'} take ${i}" data-tip="${pl?'Stop playing this take.':'Play this take back, with the highway following it.'}">${pl?'❚❚':'▶'}</button>
      <button class="lstx" data-act="gplsview" data-id="${m.id}" data-tip="${LS.view===m?'Hide this take’s marks.':'Show this take’s marks on the highway and the tab.'}"><b>Take ${i} · ${m.src==='drill'?m.bpm+' bpm':m.pct+'%'} · ${minSec(m.secs)}</b><small>${m.cand?esc(lsSumText(s)):m.an&&m.an.none?`Not checked: ${esc(m.an.none)}`:'Not checked'}</small></button>
      ${sug?`<span class="lspill ${sug}">${RESULTS.find(r=>r[0]===sug)[1]}</span>`:''}
      <button class="icon sm${m.star?' star':''}" data-act="gplsstar" data-id="${m.id}" aria-pressed="${!!m.star}" aria-label="Keep take ${i}" data-tip="${m.star?'Kept: never cleared to make room. Click to unstar.':'Keep this take: starred takes are never cleared to make room.'}">${m.star?'★':'☆'}</button>
      <button class="${del?'btn danger sm':'icon sm'}" data-act="gplsdel" data-id="${m.id}" aria-label="Delete take ${i}" data-tip="${del?'Delete this take for good.':'Delete this take. Click again to confirm.'}">${del?'Delete':'✕'}</button></div>`; };
  const where=DR?(loopOn()?'this loop of the drill':'this drill'):g.loop?`bars ${g.bars[g.loop[0]].bi+1}–${g.bars[g.loop[1]].bi+1}`:'the whole song';
  const body=(!can?`<p class="hint">This browser can’t record from an input. Chrome or Edge can.</p>`:`
    <div class="gprow"><span class="blab">Record takes</span><button class="chip" data-act="gplsrec" aria-pressed="${on}" data-tip="${on?'Recording each Play: click to stop recording takes.':DR?'Record your guitar every time you press Play here, then check each take against the notes Drill plays. Audio stays in this browser.':'Record your guitar every time you press Play here, then check each take against the file. Audio stays in this browser.'}">${on?'On':'Off'}</button>${LS.take?'<span class="lsrec"><i></i>Recording</span>':''}</div>
    ${on?`<div class="gprow lsline"><span class="blab">Input</span><span class="sval">${esc((LS.rec&&LS.rec.label)||(saved.lsIn&&saved.lsIn.label)||'Default')} · ${esc(lsChText())} · ${lsGainText()} · ${lsLat()} ms</span><button class="chip" data-act="gplsset" data-tip="The input, its channel, input gain, the signal monitor and latency are in Settings › Audio input.">Settings ›</button></div>
    <div class="gprow lslv"><span class="blab">Level</span>${lsMono()?bar(0,'M'):bar(0,'L')+bar(1,'R')}</div>
    ${LS.inErr?`<p class="gperr" role="alert">${esc(LS.inErr)}</p>`:''}
    ${saved.lsLat&&saved.lsLat[lsInKey()]?'':'<p class="hint">Latency isn’t checked for this input yet: each take guesses it from your playing until you check it (Settings ›).</p>'}`:''}`)+`
    ${takes.length?`<p class="st-lab">Takes of ${esc(where)}</p>${shown.map(row).join('')}${takes.length>6?`<p class="hint">And ${takes.length-6} older.</p>`:''}`:on?`<p class="hint">Press Play: each run is recorded and checked when you stop.</p>`:''}
    ${LS.metas.length?`<p class="hint">${mb(LS.used)} of takes in this browser. The newest ${LS_KEEP} of each loop and starred ones are kept, up to ${(saved.lsCap||LS_CAP_MB)/1024} GB. Audio never leaves this computer.</p>`:''}`;
  return `<div id="lspanel">${fold('listen','Listen',body)}</div>`;
}
function lsBarHTML(){ // in the play bar: recording, checking, or the take on show with its counts, pass and playback
  const g=st.gp, DR=lsDrillOn(); if(!g&&!DR) return '';
  if(LS.take&&(DR?LS.take.src==='drill':LS.take.g===g)) return `<span class="lsbar" id="lsbar"><span class="lsrec"><i></i>Recording take</span></span>`;
  if(LS.busy) return `<span class="lsbar" id="lsbar"><span class="hint">Checking the take…</span></span>`;
  const m=LS.view; if(!m||!lsHere()) return '<span id="lsbar"></span>'; if(m.src==='jam') return jmBarHTML(m);
  const takes=lsTakesHere(), i=takes.indexOf(m)+1, R=LS.R, ps=R?Math.max(...m.exp.map(x=>x[9]),1):0, c=R&&lsSum(R,LS.pass), pl=LS.pb&&LS.pb.id===m.id;
  return `<span class="lsbar" id="lsbar"><button class="chip" data-act="gplsplay" data-id="${m.id}" data-tip="${pl?'Stop playing the take.':'Play the take back with the highway following it. You ◐ File mixes in the track’s notes.'}">${pl?'❚❚ Stop take':'▶ Play take'}</button>${pl?'<span class="rtime" id="lsPbT">0:00</span>':''}
    <label class="lsmix"><small>You</small><input type="range" id="gpLsMix" min="0" max="100" step="5" value="${lsMix()}" aria-label="You or the file" data-tip="Fade between your take (left) and the track’s notes as fretmap plays them (right): ${lsMix()}% file."><small>File</small></label>
    <span class="lshd" data-tip="${m.lvl!=null?`The note reader heard this take at ${m.lvl} dB (loud parts), peak ${m.peak}.`:'Take on show.'}"><b>Take ${i||''}</b>${ps>1?` <button class="icon sm" data-act="gplspass" data-v="-1" aria-label="Pass before" data-tip="Show the marks of the pass before."${LS.pass<=1?' disabled':''}>‹</button><span>pass ${LS.pass} of ${ps}</span><button class="icon sm" data-act="gplspass" data-v="1" aria-label="Pass after" data-tip="Show the marks of the next pass."${LS.pass>=ps?' disabled':''}>›</button>`:''}
    · ${R?esc(lsSumText(c))+(c.extra?` · ${c.extra} extra`:''):esc(m.an&&m.an.none?`not checked: ${m.an.none}`:'not checked')}</span>
    <button class="icon sm" data-act="gplssave" data-id="${m.id}" aria-label="Save take for checking" data-tip="Download this take (audio and what the note reader heard) as one file, to check the note reader with.">⤓</button>
    <button class="icon sm" data-act="gplsview" data-id="" aria-label="Hide the marks" data-tip="Hide the take’s marks.">✕</button></span>`;
}
function lsSug(r){ // the result fretmap would give the stretch, when the take on show is this stretch's
  const m=LS.view; if(!m||!m.sum||!lsHere()||!r) return ''; const ids=[r.prev&&r.prev.id,r.e&&r.e.id].filter(Boolean);
  return (m.eids||[]).some(id=>ids.includes(id))||!m.eids.length&&m.skill===gpSkill().id?m.sum.sug:''; }
function lsShow(){ // redraw just the Listen parts (and Settings › Audio input)
  jmBtn();
  if(st.setOn&&setSec()==='audio'){ setInRefresh(); setLatSync(); if(document.getElementById('setMon')&&!!document.querySelector('#setMon .slive.on')!==!!LS.rec) setMonRefresh(); }
  if(!(gpOn()&&gpView())&&!lsDrillOn()) return; const p=document.getElementById('lspanel'); if(p) p.outerHTML=lsPanelHTML(); lsShowBar(); }
function lsShowBar(){ const b=document.getElementById('lsbar'); if(b) b.outerHTML=lsBarHTML(); renderGpPass(); if(lsDrillOn()){ const r=document.getElementById('runres'); if(r){const f=noteFocus(); r.outerHTML=cleanChip(); noteRefocus(f);} lsTabMarksD(); } }
const lsLvV=pk=>Math.max(0,Math.min(1,(20*Math.log10((pk||0)+1e-9)+54)/54)); // the level meter: −54 dB to 0 dB (the red end is the last 5 dB before clipping)
function lsMeter(){ for(let i=0;i<2;i++){ const el=document.getElementById('lsLv'+i); if(el) el.style.setProperty('--v',lsLvV(LS.lvl[i]).toFixed(3)); } }
async function lsRecSet(on){
  saved.lsRec=on; save();
  if(on){ try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){} LS.inErr=''; lsShow(); try{ await lsOpen(); }catch(e){} lsWorker().catch(()=>{}); }
  else { lsClose(); }
  lsShow();
}
function lsAct(act,b){
  const id=b.dataset.id;
  switch(act){
    case 'gplsrec': lsRecSet(!saved.lsRec); return true;
    case 'gplsset': setOpen('audio'); return true;
    case 'gplsview': lsView(id&&(!LS.view||LS.view.id!==id)?id:null,true); return true;
    case 'gplsplay': lsPlayTake(id); return true;
    case 'gplssave': lsSaveTake(id); return true;
    case 'gplspass': { const ps=LS.R?Math.max(...LS.view.exp.map(x=>x[9])):1; LS.pass=Math.max(1,Math.min(ps,LS.pass+(+b.dataset.v))); lsShowBar(); gpDraw(); if(dhOn()) dhDraw(); return true; }
    case 'gplsstar': { const m=LS.metas.find(x=>x.id===id); if(m){m.star=!m.star; lsPut(m).then(lsShow);} return true; }
    case 'gplsdel': if(LS.del!==id){LS.del=id; lsShow(); return true;} LS.del=null; if(LS.view&&LS.view.id===id) lsView(null); if(LS.pb&&LS.pb.id===id) lsPbStop(); lsDel([id]).then(lsLoad).then(()=>{lsShow(); if(st.mode==='practice') render();}); return true;
    case 'gplsopen': lsOpenTake(id); return true;
  }
  return false;
}
async function lsOpenTake(id){ // ▶ beside a run in the history: its file on the highway, its loop, its marks, playing
  const m=LS.metas.find(x=>x.id===id); if(!m) return;
  if(m.src==='drill'){ if(st.mode!=='drill') setMode('drill'); lsPlayTake(id); return; } // a Drill run: its audio, with its marks when Drill has that setup
  if(!(gpOn()&&st.gp.fid===m.fid)){ const sid=m.fid&&gpSongOf(m.fid); if(!sid||!await gpOpenSong(sid)) return; }
  if(st.mode!=='drill') setMode('drill');
  const g=st.gp; if(g.ti!==m.ti){ g.ti=m.ti; gpStop(); gpBuild(); }
  if(m.loop&&g.bars[m.loop[1]]){ g.loop=m.loop.slice(); if(m.lq) g.loopQ={a:m.lq.a,b:m.lq.b,of:g.loop}; gpSeek(gpStart()); }
  render(); await lsView(id,true); lsPlayTake(id);
}
document.addEventListener('change',e=>{
  if(e.target.id==='gpLsIn'){ const d=(LS.devs||[]).find(d=>d.deviceId===e.target.value); saved.lsIn={id:e.target.value,label:d?d.label:''}; save(); lsClose(); LS.inErr=''; if(saved.lsRec) lsOpen().catch(()=>{}); lsShow(); }
  if(e.target.id==='gpLsCh'){ saved.lsCh=e.target.value; save(); if(LS.rec) LS.rec.node.port.postMessage({ch:['L','R','B'].indexOf(lsCh())}); lsShow(); }
  if(e.target.id==='gpLsMix'){ lsMixSet(e.target.value); save(); lsShowBar(); }
});
document.addEventListener('input',e=>{ if(e.target.id==='gpLsMix') lsMixSet(e.target.value); });
lsLoad().then(()=>{ if(LS.metas.length) render(); });

// ---------- Jam (Evan, 2026-12-16): free play with no file and no click, recorded with Jam at the top, read into notes, a grid,
// a key, chords and frets, shown on the highway as a tab-like song (st.gp.tab and st.gp.jam = the take's id), sent to the tutor
// only with Send to tutor, kept as a tab exercise. Plan: https://claude.ai/artifact/DL1y8eVkub94pg8eW6PwFu. Coupling: lsAnalyzer's
// notes (r.notes → meta.notes), lsEnd (src 'jam' → jmDone; ends only with lsEnd('jam')), lsMeta, lsView, lsHere, lsBarHTML, lsShow,
// gpView, the builder (jmBuilderHTML), gpLogBegin, lsBegin, gpAct (gpjm*), tuContext/tuPills/tuCtxSend (jam), take_info.
