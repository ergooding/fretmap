// ---- reviewing a take: marks on the highway and the tab, a result per bar, play it back against the highway
async function lsView(id,fresh){ // id null hides the marks
  if(!id){ LS.view=null; LS.R=null; lsShow(); return; }
  const m=LS.metas.find(x=>x.id===id)||(await lsLoad()).find(x=>x.id===id); if(!m){LS.view=null; lsShow(); return;}
  LS.view=m; LS.R=m.cand&&m.src!=='jam'?lsMatch(m,m.lat||lsLat()||null):null; if(LS.R) m.sum=lsSum(LS.R); // a take recorded before the latency was checked uses today's LS.pass=LS.R?Math.max(1,...m.exp.map(x=>x[9])):0;
  if(LS.R&&fresh){ const full=lsFullPass(m); if(full) LS.pass=full; } // the last whole pass
  lsShow(); if(gpOn()) gpDraw(); if(lsDrillOn()) lsTabMarksD(); if(dhOn()) dhDraw();
}
function lsFullPass(m){ const ps=[...new Set(m.exp.map(x=>x[9]))]; return ps.length>1?ps[ps.length-2]:ps[0]||1; }
const lsHere=()=>{ const m=LS.view, g=st.gp; if(m&&m.src==='drill') return lsDrillOn()&&m.skill===skillNow().id; if(m&&m.src==='jam') return !!(g&&g.jam===m.id); return !!(m&&g&&g.song&&(m.fid?m.fid===g.fid:m.tab&&g.tab&&m.file===g.name)&&m.ti===g.ti&&(m.acc||'')===(g.acc||'')); };
const LS_COL={ok:'#2F9E6B',early:'#4C8FD6',late:'#E07B39',miss:'#D1495B',wrong:'#D1495B',extra:'#9aa0a0'};
function lsMarks(x,o){ // on the highway: a ring in the result's color around each note of the pass shown; a missed note's ring is dashed
  if(!lsHere()||!LS.R) return; const R=LS.R, P=LS.pass, g=st.gp;
  const at=new Map(); R.exp.forEach(e=>{ if(e.p===P) at.set(Math.round(e.q*1000)+':'+e.s,e); });
  x.save(); x.textAlign='center'; x.textBaseline='alphabetic';
  for(const e of o.vis) for(const n of e.notes){ if(n.tie) continue; const E=at.get(Math.round(e.q0*1000)+':'+n.s); if(!E) continue; const M=R.mk[E.i]; if(!M||M.k==='none'||M.k==='unsure') continue;
    const cx=o.X(e.q0), yy=o.y(n.s), r=o.R+4, col=LS_COL[M.k]; x.lineWidth=3; x.strokeStyle=col;
    if(M.k==='miss'||M.k==='wrong') x.setLineDash([4,3]); x.beginPath(); x.arc(cx,yy,r,0,7); x.stroke(); x.setLineDash([]);
    if(M.k==='early'||M.k==='late'){ const px=Math.max(-o.R*2.5,Math.min(o.R*2.5,M.dt/1000*gpRate(e.q0)*o.PX)); x.beginPath(); x.moveTo(cx,yy+r); x.lineTo(cx+px,yy+r); x.stroke();
      if(o.PX>40){x.fillStyle=col; x.font='700 10.5px Sora,system-ui,sans-serif'; x.fillText((M.dt>0?'+':'')+Math.round(M.dt),cx,yy-r-3);} }
    if(M.k==='wrong'&&o.PX>40){x.fillStyle=col; x.font='700 10.5px Sora,system-ui,sans-serif'; x.fillText(`heard ${noteName(M.heard%12)}`,cx,yy-r-3);} }
  const qAt=t=>lsQAt(LS.view,t);
  for(const X of R.X){ if(lsPassAt(R,X.t)!==P) continue; const q=qAt(X.t); if(q==null||q<o.q0||q>o.q1) continue; // extra notes: a faint dot on the string nearest one that can play it
    const tr=gpTr(), S=tr.tuning.length; let s=1, bf=99; for(let k=1;k<=S;k++){ const f=X.m-(tr.tuning[k-1]+tr.capo+(tr.shift||0)); if(f>=0&&f<=22&&f<bf){bf=f; s=k;} }
    x.globalAlpha=.75; x.fillStyle=LS_COL.extra; x.beginPath(); x.arc(o.X(q),o.y(s),Math.max(3,o.R*.55),0,7); x.fill(); x.globalAlpha=1; }
  for(const k in R.bars){ const B=R.bars[k]; if(B.p!==P||!B.grade) continue; const b=g.bars[B.u]; if(!b) continue; const bx=o.X(b.q0); if(bx>o.W||o.X(b.q1)<0) continue; // each bar's result, at its foot
    const t=B.grade==='clean'?'Clean':B.grade==='mostly'?'Mostly':'Not yet', col=B.grade==='clean'?LS_COL.ok:B.grade==='mostly'?'#E9A93A':LS_COL.miss;
    x.font='700 11px Sora,system-ui,sans-serif'; x.textAlign='left'; const w=x.measureText(t).width; x.fillStyle='rgba(20,12,8,.78)'; x.fillRect(bx+4,o.H-17,w+10,15); x.fillStyle=col; x.fillText(t,bx+9,o.H-6); }
  x.restore();
}
function lsTabMark(x,q,n,Xi,ty,L){ // in the tab under the highway: the same colors, around the fret number
  if(!lsHere()||!LS.R) return; const R=LS.R; if(!LS.tabAt||LS.tabAt.R!==R||LS.tabAt.p!==LS.pass){ const m=new Map(); R.exp.forEach(e=>{ if(e.p===LS.pass) m.set(Math.round(e.q*1000)+':'+e.s,e); }); LS.tabAt={R,p:LS.pass,m}; }
  const E=LS.tabAt.m.get(Math.round(q*1000)+':'+n.s); if(!E) return; const M=R.mk[E.i]; if(!M||M.k==='none'||M.k==='unsure') return;
  x.save(); x.strokeStyle=LS_COL[M.k]; x.lineWidth=2; if(M.k==='miss'||M.k==='wrong') x.setLineDash([3,2]); x.beginPath(); x.arc(Xi,ty,L*1.05,0,7); x.stroke(); x.restore();
}
function lsQAt(m,t){ const M=m.map; if(!M||!M.length) return null; let lo=0, hi=M.length-1; if(t<=M[0][0]) return M[0][1];
  while(hi-lo>1){ const mid=(lo+hi)>>1; if(M[mid][0]<=t) lo=mid; else hi=mid; } const a=M[lo], b=M[hi];
  if(b[1]<a[1]||b[2]!==a[2]||t>=b[0]) return t>=b[0]?b[1]:a[1]; return a[1]+(b[1]-a[1])*(t-a[0])/Math.max(1,b[0]-a[0]); }
async function lsSaveTake(id){ // one JSON file: the take's record (notes expected, what was heard) and its audio, base64
  const m=LS.metas.find(x=>x.id===id); if(!m) return; let b=null; try{ b=await lsAudio(id); }catch(e){}
  let s=''; if(b) for(let i=0;i<b.length;i+=0x8000) s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));
  const blob=new Blob([JSON.stringify({fretmapTake:1,meta:m,mime:m.mime||null,audio:b?btoa(s):null})],{type:'application/json'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=`fretmap-take-${new Date(m.at).toISOString().slice(0,16).replace(/[:T]/g,'-')}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }
async function lsPlayTake(id){ // the take, with the highway following it; You ◐ File fades in the track's notes as fretmap plays them
  if(LS.pb){ const same=LS.pb.id===id; lsPbStop(); if(same) return; }
  const m=LS.metas.find(x=>x.id===id); if(!m) return; ensureAC(); if(st.gp&&st.gp.playing) gpPause(); if(st.playing) pauseMet();
  let buf=LS.dec&&LS.dec.id===id?LS.dec.buf:null;
  if(!buf){ try{ const bytes=await lsAudio(id); buf=await ac.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)); LS.dec={id,buf}; }catch(e){ LS.inErr='This take couldn’t be played back.'; lsShow(); return; } }
  if(LS.view!==m) await lsView(id);
  const mix=lsMix(), you=ac.createGain(), file=ac.createGain(); you.gain.value=Math.min(1,(100-mix)/50); file.gain.value=Math.min(1,mix/50); you.connect(ac.destination); file.connect(ac.destination);
  const src=ac.createBufferSource(); src.buffer=buf; src.connect(you); const t0=ac.currentTime+0.12; src.start(t0);
  LS.pb={id,src,you,file,t0,dur:buf.duration,qi:0,timer:setInterval(lsPbQueue,40)}; src.onended=()=>{ if(LS.pb&&LS.pb.src===src) lsPbStop(); };
  lsPbQueue(); lsPbFrame(); lsShow();
}
function lsPbQueue(){ const P=LS.pb, m=P&&LS.metas.find(x=>x.id===P.id); if(!m) return; const until=(ac.currentTime-P.t0+0.2)*1000;
  while(P.qi<m.exp.length&&m.exp[P.qi][0]<=until){ const e=m.exp[P.qi++]; if(e[7]&1) continue; const t=P.t0+e[0]/1000; if(t<ac.currentTime) continue; lsPluck(e[4],t,Math.min(3,e[6]/1000),P.file); } }
function lsPluck(midi,t,dur,dest){ try{ const f=440*Math.pow(2,(midi-69)/12), o=ac.createOscillator(), g=ac.createGain(), lp=ac.createBiquadFilter(); o.type='triangle'; o.frequency.setValueAtTime(f,t);
  lp.type='lowpass'; lp.frequency.setValueAtTime(3000,t); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.25,t+0.006); g.gain.exponentialRampToValueAtTime(0.0001,t+Math.max(0.15,dur));
  o.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o.stop(t+Math.max(0.15,dur)+0.05); }catch(e){} }
function lsPbFrame(){ const P=LS.pb; if(!P) return; const m=LS.view, g=st.gp; const t=(ac.currentTime-P.t0)*1000;
  if(m&&g&&m.src!=='drill'&&lsHere()){ const q=lsQAt(m,t); if(q!=null){ g.cur=Math.max(0,Math.min(g.total,q)); g.win=gpWinFor(g.cur,g.win); } const R=LS.R; if(R){ const p=lsPassAt(R,t); if(p!==LS.pass){LS.pass=p; lsShowBar();} } gpDraw(); }
  else if(m&&m.src==='drill'&&lsHere()&&LS.R){ const p=lsPassAt(LS.R,t); if(p!==LS.pass){LS.pass=p; lsShowBar();} if(dhOn()){ st.dhPbQ=lsQAt(m,t); dhDraw(); } }
  const el=document.getElementById('lsPbT'); if(el) el.textContent=minSec(Math.max(0,t/1000));
  P.raf=requestAnimationFrame(lsPbFrame); }
function lsPbStop(){ const P=LS.pb; if(!P) return; LS.pb=null; st.dhPbQ=null; clearInterval(P.timer); cancelAnimationFrame(P.raf); try{P.src.onended=null; P.src.stop();}catch(e){} try{P.you.disconnect(); P.file.disconnect();}catch(e){} lsShow(); }
const lsMix=()=>saved.lsMix==null?25:+saved.lsMix;
function lsMixSet(v){ saved.lsMix=+v; const P=LS.pb; if(P){P.you.gain.value=Math.min(1,(100-v)/50); P.file.gain.value=Math.min(1,v/50);} }
