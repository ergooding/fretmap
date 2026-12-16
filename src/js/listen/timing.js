// ---- timing: how early or late the heard notes landed against the click, latency already taken off (ms, + = late). A chord counts once, at its first string.
function lsTiming(R){
  const seen=new Set(), N=[];
  R.exp.forEach(x=>{ const M=R.mk[x.i]; if(!['ok','early','late'].includes(M.k)) return; const key=x.ch>1?x.p+':'+x.q:'n'+x.i; if(seen.has(key)) return; seen.add(key);
    N.push({t:x.t,q:x.q,p:x.p,u:x.u,dt:M.dt,ch:x.ch>1}); });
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
