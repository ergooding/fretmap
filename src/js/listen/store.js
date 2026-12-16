async function lsLoad(){ // every take's record (no audio): the lists, the history's ▶ and the space used
  try{ LS.metas=await lsDb(['meta'],'readonly',async(tx,set)=>set(await lsReq(tx.objectStore('meta').getAll())))||[]; }catch(e){ LS.metas=[]; }
  if(LS.view){ const v=LS.metas.find(x=>x.id===LS.view.id); LS.view=v||null; if(!v) LS.R=null; }
  LS.byE=new Map(); LS.metas.forEach(m=>{(m.eids||[]).forEach(id=>LS.byE.set(id,m.id));}); LS.used=LS.metas.reduce((a,m)=>a+(m.size||0),0); return LS.metas; }
async function lsPut(meta,bytes){ await lsDb(['meta','audio'],'readwrite',tx=>{ tx.objectStore('meta').put(meta); if(bytes) tx.objectStore('audio').put({id:meta.id,bytes}); }); }
async function lsAudio(id){ const r=await lsDb(['audio'],'readonly',async(tx,set)=>set(await lsReq(tx.objectStore('audio').get(id)))); return r&&r.bytes; }
async function lsDel(ids){ await lsDb(['meta','audio'],'readwrite',tx=>ids.forEach(id=>{tx.objectStore('meta').delete(id); tx.objectStore('audio').delete(id);})); }
async function lsTidy(){ // the newest LS_KEEP of each loop, starred ones always; then oldest unstarred first until under the cap
  await lsLoad(); const gone=[], by={};
  LS.metas.slice().sort((a,b)=>b.at-a.at).forEach(m=>{ const k=m.skill; by[k]=(by[k]||0)+(m.star?0:1); if(!m.star&&by[k]>LS_KEEP) gone.push(m.id); });
  let used=LS.metas.filter(m=>!gone.includes(m.id)).reduce((a,m)=>a+(m.size||0),0); const cap=(saved.lsCap||LS_CAP_MB)*1048576;
  for(const m of LS.metas.slice().sort((a,b)=>a.at-b.at)){ if(used<=cap) break; if(m.star||gone.includes(m.id)) continue; gone.push(m.id); used-=m.size||0; }
  if(gone.length){ await lsDel(gone); await lsLoad(); } return gone; }
// ---- recording a take: from Play to pause or stop on the highway
function lsNewTake(g){ // what a take keeps while it records
  return {id:rid('k'),g,at:now(),n:0,peak:0,f0:null,t0:null,exp:[],laps:[],map:[],pend:[],cut:null,enc:null,anOn:true,started:false,lap:null,pass:0,u0:null,
    fid:g.fid||null,file:g.name,ti:g.ti,track:(gpTr()||{}).name||'',acc:g.acc||'',tab:!!g.tab,skill:gpSkill().id,lk:gpLoopKey(),loop:g.loop?g.loop.slice():null,lq:gpLoopBeats()?{a:g.loopQ.a,b:g.loopQ.b}:null,bars:gpSkill().a?[gpSkill().a,gpSkill().b]:null,pct:gpPct(),bpm:gpBpmNow(),lat:lsLat(),inp:lsInKey()};
}
