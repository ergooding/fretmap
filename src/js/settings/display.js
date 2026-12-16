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
