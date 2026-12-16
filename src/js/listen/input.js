  process(inputs){ const I=inputs[0]; if(!I||!I.length) return true; const L=I[0], R=I[1]||I[0], N=L.length;
    let w=0; for(let i=0;i<N;i++){ const a=Math.abs(L[i]), b=Math.abs(R[i]); if(a>this.pk[0]) this.pk[0]=a; if(b>this.pk[1]) this.pk[1]=b; const c=this.ch===0?a:this.ch===1?b:Math.abs(L[i]+R[i])*.5; if(c>w) w=c; } this.w[this.k]=w;
    if(this.on){ if(!this.n) this.f0=currentFrame; for(let i=0;i<N;i++) this.b[this.n++]=this.ch===0?L[i]:this.ch===1?R[i]:(L[i]+R[i])*.5; if(this.n>this.b.length-N) this.flush(); }
    if(++this.k>=16){ this.port.postMessage({lvl:this.pk,wv:this.w.slice()}); this.pk=[0,0]; this.k=0; }
    return true; } }
registerProcessor('fretmap-tap',FretmapTap);`;
const LS_CHS=[['L','Left'],['R','Right'],['B','Both, mixed']];
const lsCh=()=>{ if(lsMono()) return 'L'; const v=saved.lsChs&&saved.lsChs[lsInKey()]||saved.lsCh; return LS_CHS.some(c=>c[0]===v)?v:'L'; }; // remembered per input (Settings › Audio input)
const lsCan=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.AudioWorkletNode);
const lsInKey=()=>(saved.lsIn&&(saved.lsIn.label||saved.lsIn.id))||'default';
// input gain per input (saved.lsGain, dB 0 to LS_GMAX), a GainNode between the input and the tap; changes apply live
const LS_GMAX=40;
const lsGainOf=k=>{ const v=+(saved.lsGain&&saved.lsGain[k]); return isFinite(v)?Math.max(0,Math.min(LS_GMAX,Math.round(v))):0; };
const lsGain=()=>lsGainOf(lsInKey()), lsGainLin=()=>Math.pow(10,lsGain()/20);
const lsGainText=()=>`${lsGain()?'+':''}${lsGain()} dB`;
function lsGainApply(){ const r=LS.rec; if(!r||!r.gain) return; const g=r.gain.gain, v=lsGainLin();
  try{ if(g.cancelScheduledValues) g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(v,ac.currentTime,0.015); }catch(e){ g.value=v; } }
function lsGainSet(db,live){ // live: while the slider moves (no redraw, no save)
  db=Math.max(0,Math.min(LS_GMAX,Math.round(+db||0))); saved.lsGain=saved.lsGain||{}; const k=lsInKey();
  if(db) saved.lsGain[k]=db; else delete saved.lsGain[k];
  lsGainApply(); if(typeof setGainSync==='function') setGainSync(); if(live) return; save(); lsShow(); }
const lsGainNow=()=>{ const r=LS.rec; const v=r&&r.gain&&+r.gain.gain.value; return v>0?v:lsGainLin(); }; // the gain the signal has now (a ramp in between)
async function lsAddWorklet(){ // a blob: URL fails where the page has no origin (opened as a file), so fall back to a data: URL
  try{ await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([LS_WORKLET],{type:'text/javascript'}))); }
  catch(e){ await ac.audioWorklet.addModule('data:text/javascript;charset=utf-8,'+encodeURIComponent(LS_WORKLET)); } }
async function lsDevices(){ try{ LS.devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'); }catch(e){ LS.devs=[]; } return LS.devs; }
async function lsOpen(){ // open the input (asks for the microphone the first time); kept open while Record takes is on
  if(LS.rec) return LS.rec; if(LS.opening) return LS.opening;
  LS.opening=(async()=>{ ensureAC(); const want=saved.lsIn||{};
    if(want.label&&!want.id) await lsDevices();
    let id=want.id; if(LS.devs&&want.label){const d=LS.devs.find(d=>d.deviceId===want.id)||LS.devs.find(d=>d.label===want.label); if(d) id=d.deviceId;}
    const cons=x=>({audio:{...(x?{deviceId:{exact:x}}:{}),channelCount:{ideal:2},echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    let stream; try{ stream=await navigator.mediaDevices.getUserMedia(cons(id)); }catch(e){ if(!id||e.name==='NotAllowedError') throw e; stream=await navigator.mediaDevices.getUserMedia(cons(null)); LS.inErr=`${want.label||'The input you picked'} wasn’t found, so the default input is used.`; }
    await lsDevices(); const tr=stream.getAudioTracks()[0], s=tr&&tr.getSettings?tr.getSettings():{}, dev=LS.devs.find(d=>d.deviceId===s.deviceId);
    if(dev&&(!saved.lsIn||saved.lsIn.id!==dev.deviceId)){saved.lsIn={id:dev.deviceId,label:dev.label}; save();}
    lsShow(); // the names are listed now the browser may use the input
    try{ if(!LS.wl){ await lsAddWorklet(); LS.wl=true; } }catch(e){ stream.getTracks().forEach(t=>t.stop()); throw e; }
    const src=ac.createMediaStreamSource(stream), node=new AudioWorkletNode(ac,'fretmap-tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:2,channelCountMode:'explicit',channelInterpretation:'discrete'});
    const gain=ac.createGain(); try{ gain.channelCountMode='max'; gain.channelInterpretation='discrete'; }catch(e){} gain.gain.value=lsGainLin(); // Input gain (Settings › Audio input): the meters, takes and note reader all hear it
    const mute=ac.createGain(); mute.gain.value=0; src.connect(gain); gain.connect(node); node.connect(mute); mute.connect(ac.destination); // pulled by the graph, never heard
    node.port.onmessage=e=>lsTap(e.data); node.port.postMessage({ch:['L','R','B'].indexOf(lsCh())});
    LS.rec={stream,src,gain,node,mute,chs:s.channelCount||tr&&tr.getSettings&&tr.getSettings().channelCount||null,label:dev?dev.label:(tr&&tr.label)||'Default input'};
    tr.addEventListener('ended',()=>{LS.rec=null; LS.inErr='The input went away (unplugged?).'; lsShow();});
    LS_CHN()[lsInKey()]=LS.rec.chs||2; save(); node.port.postMessage({ch:['L','R','B'].indexOf(lsCh())}); // a mono input reads its one channel
    LS.inErr=LS.inErr||''; lsShow(); return LS.rec; })();
  try{ return await LS.opening; }catch(e){ LS.inErr=e.name==='NotAllowedError'?'The browser wasn’t allowed to use the input. Allow the microphone for this page (the icon in the address bar), then turn Record takes on again.':`Couldn’t open the input: ${e.message||e.name}.`; lsShow(); throw e; }
  finally{ LS.opening=null; }
}
function lsClose(){ const r=LS.rec; if(!r) return; try{r.src.disconnect(); if(r.gain) r.gain.disconnect(); r.node.disconnect(); r.mute.disconnect(); r.stream.getTracks().forEach(t=>t.stop());}catch(e){} LS.rec=null; }
function lsTap(d){ // a block from the input: the level, or recorded samples with the audio-clock frame of the first one
  if(d.lvl){ LS.lvl=d.lvl; lsMeter(); if(st.setOn) setMonTap(d); return; }
  if(LS.cal&&LS.cal.on) LS.cal.blocks.push(d);
  const T=LS.take; if(!T||!d.pcm) return;
  if(T.f0==null){ T.f0=d.f0; T.rate=ac.sampleRate; T.t0=d.f0/ac.sampleRate; }
  T.n+=d.pcm.length; T.peak=Math.max(T.peak,...d.pcm.slice(0,2048).map(Math.abs)); if(T.enc) T.enc.push(d.pcm);
  if(T.anOn){ if(LS.w&&T.started) LS.w.postMessage({cmd:'push',id:T.id,pcm:d.pcm},[d.pcm.buffer]); else T.pend.push(d.pcm); }
}
// ---- the stored file: Opus packets from the browser's AudioEncoder in an Ogg stream (RFC 7845), or a WAV where there's no AudioEncoder
function lsCrc(){ if(lsCrc.t) return lsCrc.t; const t=new Uint32Array(256); for(let i=0;i<256;i++){let r=i<<24; for(let k=0;k<8;k++) r=r&0x80000000?(r<<1)^0x04C11DB7:r<<1; t[i]=r>>>0;} return lsCrc.t=t; }
function lsOgg(packets,preSkip,inRate){ // packets: [{data:Uint8Array, n: samples at 48 kHz}] → Uint8Array
  const serial=(Math.random()*0xffffffff)>>>0, pages=[], T=lsCrc(); let seq=0;
  const page=(segs,granule,flags)=>{ const lac=[]; segs.forEach(s=>{let n=s.length; while(n>=255){lac.push(255); n-=255;} lac.push(n);});
