// ---------- Jam (Evan, 2026-12-16): free play with no file and no click, recorded with Jam at the top, read into notes, a grid,
// a key, chords and frets, shown on the highway as a tab-like song (st.gp.tab and st.gp.jam = the take's id), sent to the tutor
// only with Send to tutor, kept as a tab exercise. Plan: https://claude.ai/artifact/DL1y8eVkub94pg8eW6PwFu. Coupling: lsAnalyzer's
// notes (r.notes → meta.notes), lsEnd (src 'jam' → jmDone; ends only with lsEnd('jam')), lsMeta, lsView, lsHere, lsBarHTML, lsShow,
// gpView, the builder (jmBuilderHTML), gpLogBegin, lsBegin, gpAct (gpjm*), tuContext/tuPills/tuCtxSend (jam), take_info.
// The pure part (jmClean … jmTempo) was tested on Evan's five test takes (tests/jam.js keeps the numbers).
const JM_AMP=50, JM_DBL=40, JM_LOW=40, JM_TOG=40;
function jmClean(N){ // the reader's notes, cleaned (2026-12-16 test takes: about half of the raw notes were octave-up doubles and ringing strings,
  // always quieter than what was picked): a note an octave, a 12th or two octaves over a louder one that starts within 40 ms goes, then
  // anything under half loudness, and anything under low E (mains hum reads as a low A♯)
  const n=(N||[]).map(([m,t,d,a])=>({m,t,d,a}));
  return n.filter(x=>x.m>=JM_LOW&&x.a>=JM_AMP&&!n.some(y=>y!==x&&[12,19,24].includes(x.m-y.m)&&Math.abs(x.t-y.t)<JM_DBL&&y.a>x.a)).sort((a,b)=>a.t-b.t||a.m-b.m);
}
function jmEvents(n){ // notes struck together (starts within 40 ms) as one event: {t, ms (pitches, low first), d, a}
  const ev=[]; for(const x of n){ const l=ev[ev.length-1]; if(l&&x.t-l.t<JM_TOG){ if(!l.ms.includes(x.m)) l.ms.push(x.m); l.d=Math.max(l.d,x.d); l.a=Math.max(l.a,x.a); } else ev.push({t:x.t,ms:[x.m],d:x.d,a:x.a}); }
  ev.forEach(e=>e.ms.sort((a,b)=>a-b)); return ev;
}
function jmFit(ms,h,tune){ // the cheapest way to play pitches ms with the first finger at fret h: one note a string, frets h-1..h+4, open strings
  // cheap low on the neck. [{s (1 = high e), f}] and its cost, or null
  let best=null; const per=ms.map(m=>tune.map((o,i)=>({s:6-i,f:m-o})).filter(c=>c.f>=0&&c.f<=22));
  (function rec(i,used,acc,cost){ if(best&&cost>=best.cost) return; if(i===per.length){best={a:acc.slice(),cost}; return;}
    for(const c of per[i]){ if(used&1<<c.s) continue; let k; if(c.f===0) k=h<=4?0:h<=5?0.2:1.5; else if(c.f>=h&&c.f<=h+3) k=0; else if(c.f===h+4||c.f===h-1) k=1; else continue;
      acc.push(c); rec(i+1,used|1<<c.s,acc,cost+k); acc.pop(); } })(0,0,[],0);
  return best;
}
function jmFrets(ev,tune,hint){ // string and fret for every event: the hand moves as little as it can (Viterbi over the first finger's fret).
  // hint {lo, hi}: the position picked in the focus bar, a small pull towards it. Sets e.fr and e.h; a bend that lands on its note is read as that note.
  let prev=null;
  for(const e of ev){ let S=[]; for(let h=1;h<=17;h++){ const f=jmFit(e.ms,h,tune); if(f) S.push({h,f,c:f.cost+(hint&&(h<hint.lo-1||h>hint.hi)?0.6:0)}); }
    if(!S.length){ const ms=e.ms.slice(0,1); for(let h=1;h<=17;h++){ const f=jmFit(ms,h,tune); if(f) S.push({h,f,c:f.cost+3}); } }
    if(!S.length) S=[{h:null,f:{a:[],cost:9},c:9}];
    for(const x of S){ if(!prev){x.tot=x.c+x.h*0.05; x.bp=null; continue;} let b=1e9, bp=null;
      for(const p of prev){ const mv=p.h==null||x.h==null||p.h===x.h?0:1.5+Math.abs(p.h-x.h)*0.3, t=p.tot+mv+x.c; if(t<b){b=t; bp=p;} } x.tot=b; x.bp=bp; }
    e.S=S; prev=S; }
  if(!prev) return ev; let c=prev.reduce((a,b)=>a.tot<b.tot?a:b);
  for(let i=ev.length-1;i>=0;i--){ ev[i].fr=c.f.a.slice().sort((a,b)=>b.s-a.s); ev[i].h=c.h; c=c.bp; delete ev[i].S; }
  return ev;
}
function jmGridAt(A,u){ // how well attacks A ({t, w}) sit on a grid of unit u ms, at its best phase: closeness 10% of the unit wide
  let best=null; const sg=0.1*u; for(let ph=0;ph<u;ph+=4){ let s=0; for(const e of A){ const d=((e.t-ph)%u+u)%u, x=Math.min(d,u-d); s+=e.w*Math.exp(-(x*x)/(2*sg*sg)); } if(!best||s>best.s) best={u,ph,s}; }
  return best;
}
function jmLsq(T,u,ph){ // least squares t = a + k·b over each onset's grid step k; the deviations in ms
  const K=T.map(t=>Math.round((t-ph)/u)), n=T.length, mk=K.reduce((a,b)=>a+b,0)/n, mt=T.reduce((a,b)=>a+b,0)/n; let sxy=0, sxx=0;
  K.forEach((k,i)=>{sxy+=(k-mk)*(T[i]-mt); sxx+=(k-mk)**2;}); const b=sxx?sxy/sxx:u, a=mt-b*mk; return {u:b,a,K,dev:T.map((t,i)=>t-(a+b*K[i]))};
}
function jmAttacks(ev){ // what the hand struck: events within 70 ms are one strum, weighted by how many notes sounded (up to 4)
  const A=[]; for(const e of ev){ const l=A[A.length-1]; if(l&&e.t-l.t<70){ l.n+=e.ms.length; continue; } A.push({t:e.t,n:e.ms.length}); }
  A.forEach(a=>a.w=Math.min(a.n,4)); return A;
}
function jmTempo(ev){ // the take's own grid, with no click to go by (Evan's jams are unaccompanied): the grid unit the attacks fit best,
  // read as 8ths (16ths if that would be over 200 bpm, quarters under 50), or as a shuffle's triplets (swung 8ths, beat = 3 units). Tested on Evan's five takes (2026-12-16): 79, 103.6, 103, 79 bpm.
  // {u: ms a unit, unit, a: ms of the grid's first step, bpm, sd, max, drift (bpm, second half minus first), swing (0.5 straight), K}; null under 8 attacks
  const A=jmAttacks(ev), T=A.map(a=>a.t); if(T.length<8) return null;
  let g=null; for(let u=110;u<=1000;u+=2){ const x=jmGridAt(A,u); if(!g||x.s>g.s) g=x; }
  let L=jmLsq(T,g.u,g.ph); L=jmLsq(T,L.u,((L.a%L.u)+L.u)%L.u);
  const u=L.u;
  // a shuffle: the best grid is then the triplet, with the middle one of each three nearly empty (the long-short of swung 8ths)
  const cnt=[0,1,2].map(r=>L.K.filter(k=>((k%3)+3)%3===r).length), rot=cnt.indexOf(Math.max(...cnt)), c3=[0,1,2].map(i=>cnt[(rot+i)%3]);
  const shuf=T.length>=16&&c3[2]>=0.2*T.length&&c3[1]<=0.35*c3[2]&&3*u>=300&&3*u<=1200;
  const b8=30000/u, per=shuf?2:b8>200?4:b8<50?1:2, unit=shuf?'swung 8ths':per===4?'16ths':per===1?'quarters':'8ths', beat=shuf?3*u:u*per, bpm=60000/beat;
  const dev=L.dev, sd=Math.sqrt(dev.reduce((a,v)=>a+v*v,0)/dev.length), half=Math.floor(T.length/2);
  const rate=(a,b)=>b-a<6?null:jmLsq(T.slice(a,b),u,L.a).u, u1=rate(0,half), u2=rate(half,T.length);
  let sw=null; if(per===2){ const B=beat, o=L.a+(shuf?rot*u:0), fr=T.map(t=>((((t-o)%B)+B)%B)/B).filter(f=>f>0.3&&f<0.8).sort((a,b)=>a-b); if(fr.length>=6) sw=fr[fr.length>>1]; }
  return {u,unit,per,shuf,rot,beat,a:L.a,bpm:Math.round(bpm*10)/10,sd:Math.round(sd),max:Math.round(Math.max(...dev.map(Math.abs))),K:L.K,T,dev,
    drift:u1&&u2?Math.round((60000/(u2*beat/u)-60000/(u1*beat/u))*10)/10:null,swing:sw==null?null:Math.round(sw*100)/100};
}
