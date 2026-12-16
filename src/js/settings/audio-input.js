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
