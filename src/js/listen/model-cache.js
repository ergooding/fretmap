// ---- fetching the model's files once: Cache Storage, checked by SHA-256 before use
async function lsHex(buf){ const h=await crypto.subtle.digest('SHA-256',buf); return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join(''); }
async function lsFetch(k,onBytes){
  const [path,sha]=LS_FILES[k], url=LS_CDN+path; let cache=null; try{cache=await caches.open(LS_CACHE);}catch(e){}
  let res=cache&&await cache.match(url), buf=res&&await res.arrayBuffer();
  if(buf&&await lsHex(buf)===sha){onBytes(buf.byteLength,true); return buf;}
  res=await fetch(url,{mode:'cors',cache:'no-cache'}); if(!res.ok) throw new Error(`couldn’t fetch ${path.split('/').pop()} (${res.status})`);
  buf=await res.arrayBuffer(); if(await lsHex(buf)!==sha) throw new Error(`${path.split('/').pop()} isn’t the file fretmap expects, so it wasn’t used`);
  if(cache) try{await cache.put(url,new Response(buf.slice(0)));}catch(e){}
  onBytes(buf.byteLength,false); return buf;
}
function lsWorker(){ // the worker, started once: resolves when the model is ready
  if(LS.wP) return LS.wP;
  LS.wState='loading'; LS.wPct=0; LS.wErr=''; lsShow();
  LS.wP=(async()=>{
    const f={}, keys=Object.keys(LS_FILES); let got=0;
    for(const k of keys){ f[k]=await lsFetch(k,()=>{got++; LS.wPct=Math.round(100*got/keys.length); lsShow();}); }
    const src=[lsResampler,lsAnalyzer,lsWorkerMain].map(String).join('\n')+'\nlsWorkerMain(self);';
    const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    await new Promise((res,rej)=>{ w.onmessage=e=>{ const m=e.data; if(m.cmd==='ready'){LS.backend=m.backend; res();} else if(m.cmd==='err') rej(new Error(m.msg)); }; w.onerror=e=>rej(new Error(e.message||'the note reader didn’t start'));
      w.postMessage({cmd:'init',f},Object.values(f)); });
    w.onmessage=e=>lsFromWorker(e.data); LS.w=w; LS.wState='ready'; lsShow(); return w;
  })().catch(e=>{LS.wState='error'; LS.wErr=e.message||String(e); LS.wP=null; lsShow(); throw e;});
  return LS.wP;
}
function lsFromWorker(m){
  const T=LS.jobs&&LS.jobs[m.id]; if(!T) return;
  if(m.cmd==='prog'){T.done++; if(LS.take&&LS.take.id===m.id) return; lsShow(); return;}
  if(m.cmd==='err'){T.reject(new Error(m.msg)); delete LS.jobs[m.id]; return;}
  if(m.cmd==='done'){T.resolve(m); delete LS.jobs[m.id];}
}
