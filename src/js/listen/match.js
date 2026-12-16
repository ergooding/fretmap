// ---- matching what was heard to what the highway played (pure: the take's record in, a mark for every note out)
function lsMatch(meta,lat){
  const guess=lat==null?lsLatGuess(meta):null; if(guess!=null) lat=guess; // lat null = the input has none: the take's own offset
  const exp=meta.exp.map((x,i)=>({i,t:x[0],q:x[1],s:x[2],f:x[3],m:x[4],ch:x[5],d:x[6],fl:x[7],bt:x[8],p:x[9],u:x[10]})), off=(lat||0)+LS_BP_OFF;
  const gate=meta.lvl==null?-1e9:meta.lvl-LS_GATE, C=(meta.cand||[]).filter(c=>c[4]==null||c[4]>=gate).map((c,j)=>({j,m:c[0],t:c[1]-off,s:c[2]/100,k:c[3],used:false}));
  const secs=(meta.secs||0)*1000;
  const mk=exp.map(x=>({k:x.t<0||x.t>secs-30?'none':null,dt:0}));
  const chordOf={}; exp.forEach(x=>{ if(x.ch>1&&!(x.fl&1)){ const key=x.p+':'+x.q; (chordOf[key]=chordOf[key]||[]).push(x); } });
  const byM={}; C.forEach(c=>{ if(c.s>=LS_ON||c.k) (byM[c.m]=byM[c.m]||[]).push(c); }); // weak onsets (under LS_ON) are leakage from neighbours, not notes
  const pitchesOf=x=>x.bt?[x.m,x.m+x.bt]:[x.m]; // a bend counts if the struck or the bent-to pitch is heard
  const groups={}; exp.forEach(x=>{ if(mk[x.i].k||x.fl&1) return; pitchesOf(x).forEach((m,a)=>{ if(a&&byM[m]==null) return; (groups[m]=groups[m]||[]).push(x); }); });
  for(const m in groups){ // one-to-one in time order, per pitch: a small dynamic program, so no heard note counts twice
    const E=groups[m].sort((a,b)=>a.t-b.t), H=(byM[m]||[]).filter(c=>!c.used).sort((a,b)=>a.t-b.t); if(!H.length) continue;
    const win=E.map((x,i)=>{ const pv=i?x.t-E[i-1].t:1e9, nx=i<E.length-1?E[i+1].t-x.t:1e9, ch=x.ch>1;
      return [-Math.min(LS_WIN,pv/2-1),Math.min(LS_WIN+(ch?LS_STRUM:0),nx/2-1)]; });
    const memo=new Map(), MISS=1000, f=(i,j)=>{ if(i>=E.length) return [0]; const key=i*100003+j; if(memo.has(key)) return memo.get(key);
      while(j<H.length&&H[j].t-E[i].t<win[i][0]) j++;
      let best=[MISS+f(i+1,j)[0],'m'];
      for(let jj=j;jj<H.length&&H[jj].t-E[i].t<=win[i][1];jj++){ const c=H[jj]; if(c.used) continue; const cost=Math.abs(c.t-E[i].t)+(c.k?25:0)+(1-c.s)*10+f(i+1,jj+1)[0]; if(cost<best[0]) best=[cost,'h',jj]; }
      memo.set(key,best); return best; };
    let i=0, j=0; while(i<E.length){ const r=f(i,j); while(j<H.length&&H[j].t-E[i].t<win[i][0]) j++;
      if(r[1]==='h'){ const c=H[r[2]]; const x=E[i]; if(!mk[x.i].k||Math.abs(c.t-x.t)<Math.abs(mk[x.i].dt)){ if(mk[x.i].c) mk[x.i].c.used=false; mk[x.i]={k:'hit',dt:c.t-x.t,c}; c.used=true; } j=r[2]+1; }
      i++; }
  }
  for(const key in chordOf){ // a chord lands at its first note; the strum's spread isn't early or late
    const xs=chordOf[key], hit=xs.filter(x=>mk[x.i].k==='hit'); if(!hit.length) continue;
    const dt=Math.min(...hit.map(x=>mk[x.i].dt)); hit.forEach(x=>{mk[x.i].dt0=mk[x.i].dt; mk[x.i].dt=dt;});
    xs.forEach(x=>{ if(mk[x.i].k) return; const pc=x.m%12; if(xs.some(y=>y!==x&&y.m%12===pc&&mk[y.i].k==='hit')) mk[x.i]={k:'unsure',why:'the same note an octave away sounds in the chord'}; });
  }
  exp.forEach(x=>{ const M=mk[x.i]; if(M.k) return;
    if(x.fl&1){mk[x.i]={k:'unsure',why:'a dead note has no pitch'}; return;}
    const near=[x.m-1,x.m+1].flatMap(m=>byM[m]||[]).filter(c=>!c.used&&!c.k&&c.s>=LS_WRONG&&c.t-x.t>=-LS_WIN&&c.t-x.t<=LS_WIN), solo=x.ch<=1;
    const own=(byM[x.m]||[]).some(c=>Math.abs(c.t-x.t)<=LS_WIN); // a neighbour heard alongside the right note is the right note's slip, not a wrong one
    if(near.length&&!own&&solo){ const c=near.sort((a,b)=>Math.abs(a.t-x.t)-Math.abs(b.t-x.t))[0]; c.used=true; mk[x.i]={k:'wrong',dt:c.t-x.t,heard:c.m}; return; }
    if(x.fl&6) {mk[x.i]={k:'unsure',why:x.fl&2?'a ghost note is quiet':'a hammer-on, pull-off or slide isn’t picked'}; return;}
    mk[x.i]={k:'miss'}; });
  const raw=meta.cand||[]; exp.forEach(x=>{ const M=mk[x.i]; if(M.k!=='miss') return; // why: heard too far off in time, an octave off, too weakly, under the hiss gate, or not at all
    const near=(m,a,b,w)=>C.some(c=>!c.used&&c.m===m&&c.t-x.t>=a&&c.t-x.t<=b&&(w?c.s<LS_ON&&!c.k:c.s>=LS_ON||c.k));
    M.why=near(x.m,-400,400)?'off':near(x.m+12,-LS_WIN,LS_WIN)||near(x.m-12,-LS_WIN,LS_WIN)?'oct':near(x.m,-LS_WIN,LS_WIN,1)?'weak':raw.some(c=>c[0]===x.m&&Math.abs(c[1]-off-x.t)<=LS_WIN)?'quiet':'none'; });
  exp.forEach(x=>{ const M=mk[x.i]; if(M.k==='hit') M.k=Math.abs(M.dt)<=LS_OK?'ok':M.dt<0?'early':'late'; });
  // extra notes: strong onsets nothing explains (not an overtone, a neighbour or a re-strike of a note that's ringing)
  const ring=exp.filter(x=>!(x.fl&1)), X=[];
  C.forEach(c=>{ if(c.used||c.k||c.s<LS_XTRA) return; if(c.t<0||c.t>secs) return;
    if(c.m<28||c.m>92) return; // past a guitar's range: an artefact
    const why=ring.some(x=>c.t>=x.t-LS_WIN&&c.t<=x.t+Math.max(x.d,2000)&&[0,12,19,24,28,31,36,-12,1,-1,2,-2,x.bt].includes(c.m-x.m)); if(!why) X.push({t:c.t,m:c.m,s:c.s}); }); // a string rings on past its written length
  const HARM=[12,19,24,28,31,36], src=exp.filter(x=>mk[x.i].k==='wrong').map(x=>({t:x.t+mk[x.i].dt,m:mk[x.i].heard})), keep=[]; // an extra or wrong note's own overtones aren't more extras
  X.sort((a,b)=>a.m-b.m).forEach(c=>{ if(![...src,...keep].some(y=>Math.abs(y.t-c.t)<60&&HARM.includes(c.m-y.m))) keep.push(c); }); X.length=0; X.push(...keep.sort((a,b)=>a.t-b.t));
  // bars: by the plan's rules, each pass of each bar
  const bars={}; exp.forEach(x=>{ const M=mk[x.i]; if(M.k==='none') return; const key=x.p+':'+x.u, B=bars[key]=bars[key]||{p:x.p,u:x.u,n:0,ok:0,miss:0,wrong:0,unsure:0,off:[]};
    if(M.k==='unsure'){B.unsure++; return;} B.n++; if(M.k==='miss') B.miss++; else if(M.k==='wrong') B.wrong++; else {B.ok++; B.off.push(Math.abs(M.dt));} });
  Object.values(bars).forEach(B=>{ if(!B.n){B.grade=''; return;} const bad=B.miss+B.wrong, over=x=>B.off.filter(d=>d>x).length;
    B.grade=!bad&&over(LS_OK)<=1&&!over(50)?'clean':bad<=1&&!over(60)?'mostly':'notyet'; });
  return {mk,exp,X,bars,guess,lat:lat||0};
}
function lsSum(R,pass){ // counts for the whole take, or one pass of it
  const xs=R.exp.filter(x=>pass==null||x.p===pass), c={total:0,heard:0,ok:0,early:0,late:0,miss:0,wrong:0,unsure:0,none:0,extra:0};
  xs.forEach(x=>{ const k=R.mk[x.i].k; c[k==='none'?'none':k]++; if(k!=='none'&&k!=='unsure') c.total++; if(['ok','early','late'].includes(k)) c.heard++; });
  c.extra=R.X.filter(x=>pass==null||lsPassAt(R,x.t)===pass).length;
  const B=Object.values(R.bars).filter(b=>b.grade&&(pass==null||b.p===pass)), nb=B.filter(b=>b.grade==='notyet').length;
  c.bars=B.length; c.sug=!B.length?'':B.every(b=>b.grade==='clean')?'clean':nb>B.length/4?'notyet':'mostly';
  c.passes=Math.max(0,...R.exp.map(x=>x.p));
  c.why={}; xs.forEach(x=>{ const M=R.mk[x.i]; if(M.k==='miss'&&M.why) c.why[M.why]=(c.why[M.why]||0)+1; }); if(R.guess!=null) c.guess=R.guess; return c; }
function lsPassAt(R,t){ let p=1; for(const x of R.exp){ if(x.t>t) break; p=x.p; } return p; }
const lsSumText=c=>!c?'':!c.total?'No notes to check in this take.':`Heard ${c.heard} of ${c.total}${c.early?` · ${c.early} early`:''}${c.late?` · ${c.late} late`:''}${c.miss?` · ${c.miss} missed${lsWhyText(c)}`:''}${c.wrong?` · ${c.wrong} wrong`:''}${c.guess!=null?` · latency ${c.guess} ms, guessed from this take`:''}`;
const LS_WHY=[['off','heard over '+LS_WIN+' ms off'],['oct','heard an octave off'],['weak','heard faintly'],['quiet','lost in the hiss'],['none','not heard']];
const lsWhyText=c=>{ const w=c&&c.why||{}, ps=LS_WHY.filter(([k])=>w[k]).map(([k,t])=>`${w[k]} ${t}`); return ps.length?` (${ps.join(', ')})`:''; };
