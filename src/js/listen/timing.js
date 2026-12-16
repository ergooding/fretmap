  if(!N.length) return null; N.sort((a,b)=>a.t-b.t);
  const sum=a=>{ const n=a.length, m=a.reduce((s,v)=>s+v,0)/n, sd=Math.sqrt(a.reduce((s,v)=>s+(v-m)*(v-m),0)/n), ab=a.map(Math.abs).sort((x,y)=>x-y);
    return {n,mean:Math.round(m),sd:Math.round(sd),med:Math.round(ab[(n-1)>>1]),early:a.filter(v=>v<-LS_OK).length,late:a.filter(v=>v>LS_OK).length}; };
  const by=f=>{ const o=new Map(); N.forEach(z=>{ const k=f(z); if(!o.has(k)) o.set(k,[]); o.get(k).push(z); }); return [...o].map(([k,zs])=>({k,zs,...sum(zs.map(z=>z.dt))})).sort((a,b)=>a.k-b.k); };
  const all=sum(N.map(z=>z.dt)), span=N[N.length-1].t-N[0].t;
  let drift=null; if(N.length>=8&&span>=8000){ const n=N.length, mt=N.reduce((s,z)=>s+z.t,0)/n, md=N.reduce((s,z)=>s+z.dt,0)/n;
    let sxy=0, sxx=0; N.forEach(z=>{ sxy+=(z.t-mt)*(z.dt-md); sxx+=(z.t-mt)*(z.t-mt); });
    const k=Math.max(3,Math.floor(n/3)), m=a=>Math.round(a.reduce((s,z)=>s+z.dt,0)/a.length);
    drift={first:m(N.slice(0,k)),last:m(N.slice(-k)),perMin:Math.round(sxy/sxx*60000),secs:Math.round(span/1000)}; }
  const worst=N.filter(z=>Math.abs(z.dt)>LS_OK).sort((a,b)=>Math.abs(b.dt)-Math.abs(a.dt)).slice(0,6);
  return {...all,N,passes:by(z=>z.p),bars:by(z=>z.u),drift,worst};
}
// ---- the latency check: 16 clicks at 80 bpm, a muted strum on each; the median gap is what the input and output add
const lsLat=()=>lsLatOf(lsInKey()); // measured, or set by hand in Settings
function lsOnsets(pcm,rate){ // attacks in a recording, in seconds: the high-passed level jumping well above what was there just before
  const hop=Math.round(rate*0.002), n=Math.floor(pcm.length/hop), E=new Float32Array(n); let prev=0;
  for(let k=0;k<n;k++){ let s=0; for(let i=k*hop;i<(k+1)*hop;i++){ const d=pcm[i]-prev; prev=pcm[i]; s+=d*d; } E[k]=Math.sqrt(s/hop); }
