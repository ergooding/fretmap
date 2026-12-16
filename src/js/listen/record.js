// ---- recording a take: from Play to pause or stop on the highway
function lsNewTake(g){ // what a take keeps while it records
  return {id:rid('k'),g,at:now(),n:0,peak:0,f0:null,t0:null,exp:[],laps:[],map:[],pend:[],cut:null,enc:null,anOn:true,started:false,lap:null,pass:0,u0:null,
    fid:g.fid||null,file:g.name,ti:g.ti,track:(gpTr()||{}).name||'',acc:g.acc||'',tab:!!g.tab,skill:gpSkill().id,lk:gpLoopKey(),loop:g.loop?g.loop.slice():null,lq:gpLoopBeats()?{a:g.loopQ.a,b:g.loopQ.b}:null,bars:gpSkill().a?[gpSkill().a,gpSkill().b]:null,pct:gpPct(),bpm:gpBpmNow(),lat:lsLat(),inp:lsInKey()};
}
function lsBegin(){
  const g=st.gp; if(!saved.lsRec||!g||g.jam||LS.take) return; lsBeginT(lsNewTake(g));
}
function lsBeginT(T0){ // the highway's take or Drill's
  if(!lsCan()){ LS.inErr='This browser can’t record from an input.'; return; }
  const T=LS.take=T0;
  lsView(null); lsPbStop();
  lsOpen().then(async r=>{ if(LS.take!==T) return; T.enc=await lsEncoder(ac.sampleRate); r.node.port.postMessage({ch:['L','R','B'].indexOf(lsCh()),on:true}); lsShow(); }).catch(()=>{ if(LS.take===T){LS.take=null; lsShow();} });
  lsWorker().then(w=>{ if(!T.anOn||T.dead) return; LS.jobs=LS.jobs||{}; T.job=new Promise((res,rej)=>{LS.jobs[T.id]={resolve:res,reject:rej,done:0};});
    w.postMessage({cmd:'start',id:T.id,rate:T.rate||ac.sampleRate}); T.started=true; T.pend.forEach(p=>w.postMessage({cmd:'push',id:T.id,pcm:p},[p.buffer])); T.pend=[]; }).catch(()=>{T.anOn=false; T.pend=[];});
  lsShow();
}
