// ---- search by meaning (Evan chose an in-browser model, 2026-12-13): off until turned on in the tutor's settings. Then
// transformers.js (jsDelivr) and a small sentence model (Hugging Face, about 23 MB) are fetched once, cached by the browser,
// and run here; nothing the player writes leaves the browser for this. Each exchange's text becomes a vector kept in
// IndexedDB 'fretmap-tutor-vec' (local only, like the history). Tests set window.__fretEmbed in place of the model.
const TU_VLIB='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2', TU_VMODEL='Xenova/all-MiniLM-L6-v2', TU_VMIN=0.3;
const tuV={ext:null,loading:null,pct:0,err:'',vec:new Map(),busy:false};
function tuVDb(mode,f){return idbDo('fretmap-tutor-vec','v','id',mode,f);}
async function tuVLoadVecs(){ try{ const all=await tuVDb('readonly',s=>s.getAll()); (all||[]).forEach(o=>{if(o&&o.m===TU_VMODEL&&!tuV.vec.has(o.id)) tuV.vec.set(o.id,o.v);}); }catch(e){} }
const tuVShow=()=>{ if(st.tu.view==='set'||st.setOn&&setSec()==='tutor') tuRender(); };
// The model runs in a worker (Evan, 2026-12-17: loading books mustn't block the main thread; loading the model and indexing a book
// stalled the page for seconds). The worker starts from a same-origin blob that imports transformers.js, like pdf.js's (it works on
// file:// too); where a worker can't start, the model runs here as before.
// Where a worker comes from (Evan opens fretmap as file:///…/index.html): there Chrome refuses a worker made from a blob: URL
// (blob:null, "Refused to cross-origin redirects of the top-level worker script") and the reader hung at "0 of ? pages", so a page
// opened as a file starts its workers from data: URLs. Elsewhere a blob keeps the page's origin, so the browser caches the model.
const tuWorkerURL=code=>location.protocol==='file:'?'data:text/javascript,'+encodeURIComponent(code):URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
const TU_VWORKER=`import * as T from "${TU_VLIB}"; let pipe=null; try{ await caches.keys(); }catch(e){ T.env.useBrowserCache=false; } // a data: worker has no cache of its own
self.onmessage=async e=>{ const {id,texts}=e.data;
  try{ if(!pipe) pipe=await T.pipeline('feature-extraction','${TU_VMODEL}',{dtype:'q8',progress_callback:p=>{ if(p.status==='progress'&&p.total) self.postMessage({progress:[p.file,p.loaded,p.total]}); }});
    if(!texts) return self.postMessage({id,ok:true});
    const t=await pipe(texts,{pooling:'mean',normalize:true}), n=t.dims[1], d=t.data, out=texts.map((_,i)=>new Float32Array(d.slice(i*n,(i+1)*n)));
    self.postMessage({id,v:out},out.map(x=>x.buffer)); }catch(err){ self.postMessage({id,err:String(err&&err.message||err)}); } };`;
async function tuVEmbedFn(){ // texts → unit vectors (Float32Arrays)
  if(typeof window.__fretEmbed==='function') return window.__fretEmbed;
  if(tuV.ext) return tuV.ext;
  if(!tuV.loading) tuV.loading=(async()=>{ const files={}, prog=(f,l,t)=>{ files[f]=[l,t];
      const v=Object.values(files), pct=Math.round(100*v.reduce((n,x)=>n+x[0],0)/v.reduce((n,x)=>n+x[1],0)); if(pct!==tuV.pct){tuV.pct=pct; tuVShow();} };
    try{ const w=new Worker(tuWorkerURL(TU_VWORKER),{type:'module'}), wait=new Map(); let n=0;
      const fail=e=>{ wait.forEach(r=>r.no(new Error(e&&e.message||'the model’s worker stopped'))); wait.clear(); };
      w.onmessage=e=>{ const o=e.data; if(o.progress) return prog(...o.progress); const r=wait.get(o.id); if(!r) return; wait.delete(o.id); o.err?r.no(new Error(o.err)):r.ok(o.v||true); };
      w.onerror=e=>{ e.preventDefault&&e.preventDefault(); fail(e); };
      const ask=texts=>new Promise((ok,no)=>{ const id=++n; wait.set(id,{ok,no}); w.postMessage({id,texts}); });
      await ask(null); tuV.ext=ask; tuV.worker=w; return ask; }
    catch(e){ if(tuV.worker){ try{tuV.worker.terminate();}catch(_){} tuV.worker=null; } } // no worker here: the model runs on this page
    const T=await import(TU_VLIB);
    const pipe=await T.pipeline('feature-extraction',TU_VMODEL,{dtype:'q8',progress_callback:p=>{ if(p.status==='progress'&&p.total) prog(p.file,p.loaded,p.total); }});
    tuV.ext=async texts=>(await pipe(texts,{pooling:'mean',normalize:true})).tolist().map(v=>Float32Array.from(v)); return tuV.ext; })();
  tuVShow(); try{ return await tuV.loading; }catch(e){ tuV.loading=null; throw e; }
}
async function tuVBackfill(){ // every exchange without a vector gets one, a few at a time
  if(!saved.tuVec||tuV.busy) return; tuV.busy=true;
  try{ const f=await tuVEmbedFn(); tuV.err='';
    for(let guard=0;guard<200&&saved.tuVec;guard++){ const todo=tuHist().filter(h=>h.k==='said'&&!tuV.vec.has(h.id)).slice(0,16); if(!todo.length) break;
      const vs=await f(todo.map(tuDocText)), rows=todo.map((h,i)=>({id:h.id,m:TU_VMODEL,v:Float32Array.from(vs[i]||[])})).filter(r=>r.v.length);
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
