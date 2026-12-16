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
// ---- Drill's takes (Evan, 2026-12-16: the drills that aren't tabs get takes too). Drill's own clock: each note as schedule()
// queues it; q = quarters from the line's start, u = its bar, p = the pass (a new line or a fresh pass adds one), k = the step.
// Strings are kept as the highway counts them (1 = high e), so the matcher, the marks and the tutor read Drill's takes the same way.
function lsDrillOn(){return st.mode==='drill'&&!gpView();}
function lsDrillTake(){try{ return LS.take&&LS.take.src==='drill'?LS.take:null; }catch(e){ return null; }} // safe before LS exists
