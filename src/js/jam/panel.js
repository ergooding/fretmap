  b.dataset.tip=T?'Stop recording: fretmap reads the jam and shows it on the highway.':'<b>Jam</b>: record yourself playing anything, at any tempo, with no click. fretmap works out the beat, key, chords and frets and shows it as notation and tab. Audio stays in this browser.';
  if(JM.pop){ const p=document.getElementById('jamPop'); if(p&&!p.contains(document.activeElement)) p.innerHTML=jmPopHTML(); }
}
function jmPopHTML(){
  const T=jmTake(), busy=jmBusy(), L=jmList().slice(0,8), lab=(LS.rec&&LS.rec.label)||(saved.lsIn&&saved.lsIn.label)||'Default input';
  return `<p class="st-lab">Jam</p>
    ${T?`<p class="jmrec"><span class="lsrec"><i></i>Recording ${minSec((Date.now()-JM.t0)/1000)}</span><button class="btn primary" data-jm="stop">■ Stop</button></p>`:busy?'<p class="hint">Reading what you played…</p>'
      :`<p><button class="btn primary" data-jm="rec">● Record</button></p><p class="hint">Play anything, at any tempo, with no click. Stop when you’re done: fretmap works out the beat, key, chords and frets and shows them on the highway. Audio stays in this browser.</p>`}
    <p class="hint lsline"><span>Input: ${esc(lab)} · ${esc(lsChText())}</span><button class="chip sm" data-jm="set">Settings ›</button></p>
    ${JM.err?`<p class="gperr" role="alert">${esc(JM.err)}</p>`:''}
    ${L.length?`<p class="st-lab">Earlier jams</p>${L.map(m=>`<button class="jmrow" data-jm="open" data-id="${m.id}"${m.jn&&!m.jn.err?'':' disabled'}><b>${esc(m.file)}</b><small>${minSec(m.secs||0)}${m.jn&&!m.jn.err?` · ${esc(m.jn.key.name)} · ${Math.round(m.jn.bpm)} bpm`:' · not read'}</small></button>`).join('')}`:''}`;
}
function jmShow(){ jmBtn(); const p=document.getElementById('jamPop'), b=document.getElementById('jamBtn'); if(!p) return;
  p.hidden=!JM.pop; if(!JM.pop) return; p.innerHTML=jmPopHTML();
  if(b){ const r=b.getBoundingClientRect(); p.style.top=Math.round(r.bottom+6)+'px'; p.style.left=Math.max(8,Math.round(Math.min(r.left,innerWidth-p.offsetWidth-8)))+'px'; } }
function jmBuilderHTML(){
  const m=jmMeta(); if(!m) return ''; const J=m.jn, [a,b]=jmRange(), K=JM.kept, del=JM.del===m.id;
  const how=`<p class="hint">Basic Pitch reads the notes in this browser. fretmap drops octave echoes and ringing strings, finds the grid that fits your attacks best, counts the first note as beat 1 of bar 1, and puts each note on the nearest ${J.per===2?'16th':J.per===1?'8th':'32nd'}. Frets are a guess: the hand moves as little as it can, near the position at the top when you recorded. The key is ranked from the notes and chords, then checked for a blues or Mixolydian sound. A quick bend reads as the note it reaches. Play ▶ Take to hear yourself with the highway following; ▶ Play plays fretmap’s transcription.</p>`;
  return `<div class="gprow"><span class="blab">Jam</span><b class="gpname" title="${esc(m.file)}">${esc(m.file)}</b><span class="gpfile"><button class="icon sm" data-act="gpjmclose" aria-label="Close the jam" data-tip="Close the jam and go back to what was open before.">✕</button></span></div>
    <div class="jmsum">${J.sum.map(x=>`<p>${esc(x)}</p>`).join('')}</div>
    <div class="gprow jmacts"><button class="chip" data-act="gpjmsend" data-tip="Open the tutor with this jam’s summary attached. It can ask fretmap for the notes of any bars. No audio is sent.">Send to tutor</button>
      <button class="chip" data-act="gpjmkeep" data-tip="Save bars ${a}–${b} as a tab exercise in a new session (Exercises tab). Loop other bars on the highway first to keep those.">Keep bars ${a}–${b} as a tab exercise</button>
      <button class="${del?'btn danger sm':'chip'}" data-act="gpjmdel" data-tip="${del?'Delete this jam and its audio for good.':'Delete this jam. Click again to confirm.'}">${del?'Delete for good':'Delete'}</button></div>
    ${K?K.err?`<p class="gperr" role="alert">${esc(K.err)}</p>`:`<p class="hint lsline"><span>Kept as “${esc(K.name)}” in Exercises.</span><button class="chip sm" data-act="gpjmgo" data-tip="Practice it now on the highway, from 60% of the jam’s tempo.">Practice it</button></p>`:''}
    ${fold('jamhow','How fretmap read this',how+'<p class="hint">All of this is fretmap’s guess from the audio.</p>')}${st.gpErr?`<p class="gperr" role="alert">${esc(st.gpErr)}</p>`:''}`;
}
function jmBarHTML(m){ const pl=LS.pb&&LS.pb.id===m.id; // in the play bar while a jam is open: your recording, with the highway following it
  return `<span class="lsbar" id="lsbar"><button class="chip" data-act="gplsplay" data-id="${m.id}" data-tip="${pl?'Stop playing your recording.':'Play your recording, with the highway following it.'}">${pl?'❚❚ Stop take':'▶ Take'}</button>${pl?'<span class="rtime" id="lsPbT">0:00</span>':''}</span>`; }
function jmAct(act,b){
  if(act==='gpjmclose'){ exEnd(); render(); return true; }
  if(act==='gpjmsend'){ jmSend(); return true; }
  if(act==='gpjmkeep'){ jmKeep(); return true; }
  if(act==='gpjmgo'){ const r=JM.kept&&LOG.routines[JM.kept.rid]; if(r){ exGo(r,0); render(); } return true; }
  if(act==='gpjmdel'){ const m=jmMeta(); if(!m) return true; if(JM.del!==m.id){JM.del=m.id; render(); return true;}
    JM.del=null; if(LS.pb&&LS.pb.id===m.id) lsPbStop(); lsView(null); exEnd(); lsDel([m.id]).then(lsLoad).then(()=>{render(); jmShow();}); render(); return true; }
  return false;
}
document.getElementById('jamBtn').addEventListener('click',()=>{ if(jmTake()) jmStop(); else { JM.pop=!JM.pop; JM.err=''; jmShow(); } });
document.getElementById('jamPop').addEventListener('click',e=>{ const b=e.target.closest('[data-jm]'); if(!b) return; const v=b.dataset.jm;
  if(v==='rec') jmStart(); else if(v==='stop') jmStop(); else if(v==='set'){ JM.pop=false; jmShow(); setOpen('audio'); } else if(v==='open') jmOpen(b.dataset.id); });
document.addEventListener('pointerdown',e=>{ if(!JM.pop||e.target.closest('#jamPop,#jamBtn')) return; JM.pop=false; jmShow(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&JM.pop){ JM.pop=false; jmShow(); } });
jmBtn();

// ---------- Guitar Pro files as songs (Evan, 2026-12-13) ----------
// The files are kept in this browser only: IndexedDB 'fretmap-gp', store 'files' ({id, name, size, added, bytes}), never in the
// practice log, Gist sync, a backup or the repo. A song made from a file keeps a small summary in sk.gp (which file, its tuning,
// tracks, sections and where its chords came from), which does sync; the bytes stay here.
function gpDb(mode,f){return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('this browser can’t store files'));
