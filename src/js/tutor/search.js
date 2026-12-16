// ---- search by meaning (Evan chose an in-browser model, 2026-12-13): off until turned on in the tutor's settings. Then
// transformers.js (jsDelivr) and a small sentence model (Hugging Face, about 23 MB) are fetched once, cached by the browser,
// and run here; nothing the player writes leaves the browser for this. Each exchange's text becomes a vector kept in
// IndexedDB 'fretmap-tutor-vec' (local only, like the history). Tests set window.__fretEmbed in place of the model.
const TU_VLIB='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2', TU_VMODEL='Xenova/all-MiniLM-L6-v2', TU_VMIN=0.3;
const tuV={ext:null,loading:null,pct:0,err:'',vec:new Map(),busy:false};
function tuVDb(mode,f){return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('no IndexedDB')); const q=indexedDB.open('fretmap-tutor-vec',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('v',{keyPath:'id'}); q.onerror=()=>rej(q.error);
  q.onsuccess=()=>{const tx=q.result.transaction('v',mode), r=f(tx.objectStore('v')); tx.oncomplete=()=>res(r&&r.result); tx.onerror=()=>rej(tx.error);};});}
async function tuVLoadVecs(){ try{ const all=await tuVDb('readonly',s=>s.getAll()); (all||[]).forEach(o=>{if(o&&o.m===TU_VMODEL&&!tuV.vec.has(o.id)) tuV.vec.set(o.id,o.v);}); }catch(e){} }
const tuVShow=()=>{ if(st.tu.view==='set'||st.setOn&&setSec()==='tutor') tuRender(); };
async function tuVEmbedFn(){ // texts → unit vectors
  if(typeof window.__fretEmbed==='function') return window.__fretEmbed;
  if(tuV.ext) return tuV.ext;
  if(!tuV.loading) tuV.loading=(async()=>{ const T=await import(TU_VLIB), files={};
    const pipe=await T.pipeline('feature-extraction',TU_VMODEL,{dtype:'q8',progress_callback:p=>{ if(p.status!=='progress'||!p.total) return; files[p.file]=[p.loaded,p.total];
      const v=Object.values(files), pct=Math.round(100*v.reduce((n,x)=>n+x[0],0)/v.reduce((n,x)=>n+x[1],0)); if(pct!==tuV.pct){tuV.pct=pct; tuVShow();} }});
    tuV.ext=async texts=>(await pipe(texts,{pooling:'mean',normalize:true})).tolist(); return tuV.ext; })();
  tuVShow(); try{ return await tuV.loading; }catch(e){ tuV.loading=null; throw e; }
}
async function tuVBackfill(){ // every exchange without a vector gets one, a few at a time
  if(!saved.tuVec||tuV.busy) return; tuV.busy=true;
  try{ const f=await tuVEmbedFn(); tuV.err='';
    for(let guard=0;guard<200&&saved.tuVec;guard++){ const todo=tuHist().filter(h=>h.k==='said'&&!tuV.vec.has(h.id)).slice(0,16); if(!todo.length) break;
      const vs=await f(todo.map(tuDocText)), rows=todo.map((h,i)=>({id:h.id,m:TU_VMODEL,v:Array.from(vs[i]||[])})).filter(r=>r.v.length);
      if(!rows.length) break; rows.forEach(r=>tuV.vec.set(r.id,r.v)); try{await tuVDb('readwrite',s=>{rows.forEach(r=>s.put(r));});}catch(e){} }
  }catch(e){ tuV.err=`Couldn’t load the model: ${e.message||e}. Recall still matches words.`; }
  tuV.busy=false; tuVShow();
}
function tuEmbedSoon(hid){ if(!saved.tuVec) return; tuV.vec.delete(hid); setTimeout(tuVBackfill,0); } // after the reply: its answer and Note go in too
function tuVClear(){ tuV.vec.clear(); tuVDb('readwrite',s=>s.clear()).catch(()=>{}); }
async function tuRecallRun(x){ // the recall tool: words, plus meaning when it's on and the model is ready
  let qv=null; if(saved.tuVec&&x&&x.query&&tuV.vec.size){ try{ const f=await tuVEmbedFn(); qv=(await f([String(x.query)]))[0]||null; }catch(e){} }
  return tuRecall(x,qv);
}
function tuVecHTML(){
  const S=tuHist().filter(h=>h.k==='said'), m=S.filter(h=>tuV.vec.has(h.id)).length, ready=tuV.ext||typeof window.__fretEmbed==='function';
  const body=saved.tuVec?`<p class="hint">On. ${ready?`The model runs in this browser. ${m} of ${S.length} conversation messages can be found by meaning.`:tuV.loading?`Downloading the model… ${tuV.pct}%`:'The model loads the next time the tutor needs it.'}</p>${tuV.err?`<p class="tu-err" role="alert">${esc(tuV.err)}</p>`:''}<div class="tu-acts"><button class="btn" data-tu="voff" data-tip="Go back to matching words only. The vectors kept in this browser are deleted; your history stays.">Turn off</button></div>`
    :`<p class="hint">The tutor’s recall finds earlier conversations by matching words. To also find them by meaning (“my barre chord buzzes” finds “F sounds muted”), fretmap downloads a small language model once (about 23 MB, from Hugging Face) and runs it in this browser. What you write isn’t sent anywhere for this.</p><div class="tu-acts"><button class="btn" data-tu="von" data-tip="Download the model once, then search past conversations by meaning as well as words.">Turn on</button></div>`;
  return fold('tuvec','Search by meaning <span class="hint">· '+(saved.tuVec?'on':'off')+'</span>',body);
}
