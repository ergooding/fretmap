// ---- Display
function setDisplayHTML(){
  return `<div class="scard">
    ${setRow('Layout',setSeg('layout',[['auto','Automatic','From the window’s shape.'],['wide','Desktop'],['compact','Phone']],saved.layout,'Layout'),setTag('Also the top bar’s layout button'))}
    ${setRow('Highway dots show',setSeg('gplab',[['key','Degrees'],['notes','Notes'],['fret','Frets']],gpLab(),'Highway dots show'),setTag('Also in the song header'))}
    ${setRow('Finger colors',setSw('gpfing',gpFingOn(),'Finger colors'),setTag('Also in the song header'))}
    ${setRow('Notation and tab',setSeg('gpsheetlook',[['paper','Paper','Black on white, like a printed tab.'],['dark','Dark','Light ink on the dark wood.']],saved.gpSheet==='dark'?'dark':'paper','Notation and tab'),setTag('Also in the song header'))}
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
    case 'stosec': st.stoSec=b.checked; return;
    case 'stoback': stoSave(); return;
    case 'storest': if(!st.stoAsk){ st.stoAsk=true; setRender(); return; } st.stoAsk=false; setEl.querySelector('#stoFile').click(); setRender(); return;
    case 'gpfiles': setClose(true); setMode('songs'); st.newSong=false; st.songPane='files'; gpFilesLoad(); render(); return;
    case 'layout': saved.layout=v; save(); applyLayout(); render(); return;
    case 'gplab': saved.gplab=v; save(); render(); return;
    case 'gpfing': saved.gpFing=!gpFingOn(); save(); render(); return;
    case 'gpsheetlook': saved.gpSheet=v; save(); render(); return;
  }
});
setEl.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='stoFile'){ const f=t.files&&t.files[0]; t.value=''; if(f) stoLoad(f); return; }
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

