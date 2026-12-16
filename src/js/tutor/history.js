// ---- the tutor's history: what the player said, what was proposed and how far they got. Local only: its own
// localStorage key (never in the practice log, so never in Gist sync or a backup), and, when the player picks one, a JSON
// file on this computer that the browser keeps writing (File System Access; its handle is kept in IndexedDB)
const TU_HKEY='fret-tutor-history-v1', TU_HMAX=1500;
let TUH=(()=>{try{const o=JSON.parse(localStorage.getItem(TU_HKEY)||'null'); if(o&&Array.isArray(o.items)) return o;}catch(e){} return {v:1,items:[]};})(); TUH.links=TUH.links||{};
function tuHist(){return TUH.items.slice().sort((a,b)=>a.t0-b.t0);}
function tuHSave(){TUH.items=tuHist().slice(-TU_HMAX); try{localStorage.setItem(TU_HKEY,JSON.stringify(TUH));}catch(e){} tuFileSoon();}
function tuHAdd(h){const t=now(); TUH.items.push({...h,t0:t,t}); tuHSave();}
function tuHSet(id,patch){const h=TUH.items.find(x=>x.id===id); if(h){Object.assign(h,patch,{t:now()}); tuHSave();}}
function tuHMerge(o){ if(!o||!Array.isArray(o.items)) return; for(const x of o.items){ if(!x||!x.id) continue; const i=TUH.items.findIndex(y=>y.id===x.id);
  if(i<0) TUH.items.push(x); else if((x.t||0)>(TUH.items[i].t||0)) TUH.items[i]=x; }
  if(o.links) TUH.links={...o.links,...(TUH.links||{})}; }
const tuF={h:null,ok:false,err:'',t:0}, tuFCan=()=>typeof window.showSaveFilePicker==='function';
function tuIdb(mode,f){return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('no IndexedDB')); const q=indexedDB.open('fretmap-files',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('h'); q.onerror=()=>rej(q.error);
  q.onsuccess=()=>{const tx=q.result.transaction('h',mode), r=f(tx.objectStore('h')); tx.oncomplete=()=>res(r&&r.result); tx.onerror=()=>rej(tx.error);};});}
async function tuFileRead(){const f=await tuF.h.getFile(), t=await f.text(); if(t.trim()) tuHMerge(JSON.parse(t));}
async function tuFileWrite(){ if(!tuF.h||!tuF.ok) return; const w=await tuF.h.createWritable(); await w.write(JSON.stringify(TUH,null,1)); await w.close(); }
function tuFileSoon(){ if(!tuF.h||!tuF.ok) return; clearTimeout(tuF.t); tuF.t=setTimeout(()=>tuFileWrite().then(()=>{tuF.err='';},e=>{tuF.err=`Couldn’t write ${tuF.h.name}: ${e.message}`; tuRender();}),300); }
async function tuFileUse(h){ tuF.h=h; tuF.ok=true; tuF.err=''; try{await tuFileRead();}catch(e){} tuHSave(); try{await tuIdb('readwrite',s=>s.put(h,'tuhist'));}catch(e){} tuRender(); }
async function tuFilePick(){ try{const h=await window.showSaveFilePicker({suggestedName:'fretmap-tutor-history.json',types:[{description:'JSON',accept:{'application/json':['.json']}}]}); await tuFileUse(h);}
  catch(e){ if(e&&e.name!=='AbortError'){tuF.err=`Couldn’t use that file: ${e.message}`; tuRender();} } }
async function tuFileAsk(){ // after a reload the browser asks again before writing; a click in the tutor is the gesture it needs
  if(!tuF.h||tuF.ok||!tuF.h.requestPermission) return; try{ if(await tuF.h.requestPermission({mode:'readwrite'})==='granted') await tuFileUse(tuF.h);}catch(e){} }
async function tuFileLoad(){ try{const h=await tuIdb('readonly',s=>s.get('tuhist')); if(!h) return; tuF.h=h;
  if(h.queryPermission&&await h.queryPermission({mode:'readwrite'})==='granted') await tuFileUse(h); else tuRender();}catch(e){} }
function tuFileStop(){ tuF.h=null; tuF.ok=false; tuF.err=''; tuIdb('readwrite',s=>s.delete('tuhist')).catch(()=>{}); }
function tuHItem(it){const E=exOf(it.ex)||{name:it.ex};
  return it.ex==='gploop'?`Song loop, bars ${it.a}–${it.b}, ${it.from}% to ${it.to}%`:it.ex==='tab'?`Tab “${it.title}”, ${(it.bars||[]).length} bars at ${it.tempo} bpm, ${it.from}% to ${it.to}%`:`${E.name}${[it.tech,it.pattern,it.prog,it.plan].filter(Boolean).map(x=>', '+x).join('')}${it.goal?`, goal ${it.goal} bpm`:''}`;}
function tuHLine(h){
  const d=dayText(h.t0);
  if(h.k==='said') return `${d}, the player said: “${String(h.x).slice(0,240)}”${h.note?` (your note: ${h.note})`:''}`;
  if(h.k==='res') return `${d}, ${h.songName} ${h.what}: reached ${h.pct}% of ${h.to}%`;
  let s=`${d}, you proposed “${h.name}” (${(h.items||[]).join('; ')}): ${h.out}`;
  const r=h.rid&&LOG.routines[h.rid];
  if(r&&!r.gone){const run=runOf(r); s+='. Since then: '+r.items.filter(it=>exOf(it.ex)).map(it=>{const E=exOf(it.ex), set=fillSet(it.ex,it.set), p=stepProgress(E,set);
    return `${itemLabel(r,it)} ${E.loop?p.text:`goal ${set.goal}${pct(E)||' bpm'}, ${p.text}`}${(run.done||[]).includes(it.uid)?', played this time through':''}`;}).join('; ');}
  else if(h.rid) s+='. The player has deleted that session since.';
  return s;
}
