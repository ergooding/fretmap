// ---- the takes' store (IndexedDB fretmap-takes: meta = what a take is and what was heard; audio = its bytes)
function lsDb(stores,mode,f){ return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('this browser can’t store takes'));
  const o=indexedDB.open('fretmap-takes',1); o.onupgradeneeded=()=>{const d=o.result; if(!d.objectStoreNames.contains('meta')) d.createObjectStore('meta',{keyPath:'id'}); if(!d.objectStoreNames.contains('audio')) d.createObjectStore('audio',{keyPath:'id'});};
  o.onerror=()=>rej(o.error); o.onsuccess=()=>{ const d=o.result, tx=d.transaction(stores,mode); let out; Promise.resolve(f(tx,v=>{out=v;})).catch(rej); tx.oncomplete=()=>{d.close(); res(out);}; tx.onerror=()=>{d.close(); rej(tx.error);}; }; }); }
const lsReq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});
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
