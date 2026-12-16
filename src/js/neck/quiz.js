// ---------- quiz ----------
function pickIv(){
  const a=cur.allowed, w=a.map(i=>saved.weights[i]), tot=w.reduce((x,y)=>x+y,0);
  let r=Math.random()*tot;
  for(let i=0;i<a.length;i++){r-=w[i]; if(r<=0) return a[i];}
  return a[a.length-1];
}
function newQuestion(){
  clearTimeout(st.timer);
  const key=F.key>=0?F.key:rnd(12); cur.lastKey=key;
  // only ask what How to find it teaches: an R and a ? (or a right answer) one of its listed shapes connects, inside the position
  let iv, roots, targets, pairs=[];
  for(let tries=0;tries<12&&!pairs.length;tries++){
    iv=pickIv(); const want=(key+iv)%12; roots=[]; targets=[];
    for(let s=0;s<6;s++)for(let f=cur.lo;f<=cur.hi;f++){
      if(pc(s,f)===key) roots.push({s,f});
      if(pc(s,f)===want) targets.push({s,f});
    }
    roots.forEach(r=>targets.forEach(t=>{if(shapeFits(iv,r,t)) pairs.push([r,t]);}));
  }
  let root, cand;
  if(pairs.length){const [r]=pairs[rnd(pairs.length)]; root=r; cand=st.mode==='name'?pairs.filter(([x])=>x===r).map(([,t])=>t):targets;}
  else{ // nothing in the position fits a listed shape: the nearest note, as before
    root=roots[rnd(roots.length)]; cand=targets;
    if(st.mode==='name'){const near=targets.filter(c=>Math.abs(c.s-root.s)<=3&&Math.abs(c.f-root.f)<=4); if(near.length) cand=near;}
  }
  st.q={key,root,iv,target:cand[rnd(cand.length)],answered:false,picked:null};
  render();
  if(st.mode==='name'){const q=st.q; setTimeout(()=>{if(st.q===q){play(q.root);play(q.target,.5);}},60);} else play(root);
}
function record(ok){
  const iv=st.q.iv;
  logAnswer(iv,ok);
  saved.total++;
  if(ok){saved.hits++;saved.streak++;saved.best=Math.max(saved.best,saved.streak);saved.weights[iv]=Math.max(1,saved.weights[iv]-0.5);}
  else{saved.streak=0;saved.weights[iv]=Math.min(5,saved.weights[iv]+1);}
  save();
  if(ok) st.timer=setTimeout(newQuestion,1100);
}

