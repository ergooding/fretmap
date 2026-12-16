// ---- the latency check: 16 clicks at 80 bpm, a muted strum on each; the median gap is what the input and output add
const lsLat=()=>lsLatOf(lsInKey()); // measured, or set by hand in Settings
function lsOnsets(pcm,rate){ // attacks in a recording, in seconds: the high-passed level jumping well above what was there just before
  const hop=Math.round(rate*0.002), n=Math.floor(pcm.length/hop), E=new Float32Array(n); let prev=0;
  for(let k=0;k<n;k++){ let s=0; for(let i=k*hop;i<(k+1)*hop;i++){ const d=pcm[i]-prev; prev=pcm[i]; s+=d*d; } E[k]=Math.sqrt(s/hop); }
  const sorted=Float32Array.from(E).sort(), floor=sorted[Math.floor(n*0.3)]||0, peak=sorted[n-1]||0, th=Math.max(floor*6,peak*0.12,1e-4), out=[];
  let last=-1e9; for(let k=8;k<n;k++){ if(E[k]<th) continue; let bg=0; for(let i=k-8;i<k-2;i++) bg=Math.max(bg,E[i]); if(E[k]<bg*3||k-last<40) continue;
    let s0=k*hop; const thr=th*0.5; for(let i=Math.max(1,(k-2)*hop);i<(k+1)*hop;i++){ if(Math.abs(pcm[i]-pcm[i-1])>=thr){s0=i; break;} } out.push(s0/rate); last=k; }
  return out; }
async function lsLatCheck(){
  if(LS.cal&&LS.cal.on) return; let r; try{ r=await lsOpen(); }catch(e){ return; }
  const bpm=80, spb=60/bpm, n=16, t0=ac.currentTime+0.4, clicks=[];
  for(let k=0;k<n+4;k++){ const t=t0+k*spb; click(t,k%4?1175:1760,k<4?0.25:0.4); if(k>=4) clicks.push(t); } // a bar to count in, then 16 to strum on
  LS.cal={on:true,blocks:[],clicks,end:t0+(n+4)*spb+0.4,res:null}; r.node.port.postMessage({ch:['L','R','B'].indexOf(lsCh()),on:true}); lsShow();
  const tick=()=>{ if(!LS.cal||!LS.cal.on) return; if(ac.currentTime<LS.cal.end){ LS.cal.left=Math.max(0,Math.ceil(n-(ac.currentTime-clicks[0])/spb)); lsShow(); setTimeout(tick,250); return; }
    if(!LS.take) r.node.port.postMessage({on:false}); setTimeout(()=>{ LS.cal.on=false; LS.cal.res=lsLatFrom(LS.cal.blocks,LS.cal.clicks,ac.sampleRate);
      if(LS.cal.res.ok){ saved.lsLat=saved.lsLat||{}; saved.lsLat[lsInKey()]={ms:LS.cal.res.ms,sd:LS.cal.res.sd,n:LS.cal.res.n,offs:LS.cal.res.offs,at:now(),outL:Math.round((ac.outputLatency||0)*1000),baseL:Math.round((ac.baseLatency||0)*1000)}; save(); }
      LS.cal.blocks=[]; if(LS.cal.res.ok) lsRemarkSoon(lsInKey()); lsShow(); },80); };
  tick();
}
function lsLatFrom(blocks,clicks,rate){ // the recorded blocks and the clicks' audio times → {ok, ms, sd, n}
  if(!blocks.length) return {ok:false,why:'Nothing came in from the input.'};
  const f0=blocks[0].f0, len=blocks[blocks.length-1].f0+blocks[blocks.length-1].pcm.length-f0, pcm=new Float32Array(len);
  blocks.forEach(b=>pcm.set(b.pcm,b.f0-f0)); const on=lsOnsets(pcm,rate).map(s=>s+f0/rate);
  const offs=clicks.map(c=>{ let best=null; on.forEach(t=>{ const d=t-c; if(d>-0.1&&d<0.35&&(best==null||Math.abs(d)<Math.abs(best))) best=d; }); return best; }).filter(d=>d!=null).map(d=>d*1000);
  if(offs.length<8) return {ok:false,n:offs.length,why:`Heard ${offs.length} of 16 strums. Check the input and channel (the level should move when you strum), then try again.`};
  const med=a=>{const s=a.slice().sort((x,y)=>x-y), m=s.length>>1; return s.length%2?s[m]:(s[m-1]+s[m])/2;};
  let m=med(offs); const keep=offs.filter(d=>Math.abs(d-m)<=60); m=med(keep); const sd=Math.round(1.4826*med(keep.map(d=>Math.abs(d-m))));
  return {ok:true,ms:Math.round(m),sd,n:keep.length,offs:keep.map(Math.round)};
}
