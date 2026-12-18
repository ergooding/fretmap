// ---- study notes (Evan, 2026-12-17: the tutor should draw on the guitar books and courses he studies). The notes are his own
// files, never in the repo (the books are copyrighted and the repo is public): JSON files of short, topic-organized notes in
// fretmap's own words, one per book or course ({format:'fretmap-notes-1', source:{id,title,author,kind,about}, topics:[{id,title,
// tags,lines}]}), added in Settings › Tutor › Study notes and kept in IndexedDB 'fretmap-tutor-notes' (local only, like the history;
// never synced or backed up). The tool study_notes reads them on demand, so the cached prompt only gains the tool and one line.
// Its search matches words and, when search by meaning is on, meaning too (the recall model; each line's vector is kept with
// its file).
const TU_SN_FMT='fretmap-notes-1', TU_SN_MAXL=3000, TU_SN_LLEN=1500;
const tuSN={src:[],vec:new Map(),loaded:null,busy:false,err:'',msg:''};
function tuSNDb(mode,f){return idbDo('fretmap-tutor-notes','n','id',mode,f);}
function tuSNParse(o){ // a notes file → a clean source, or throws what's wrong with it
  if(!o||typeof o!=='object') throw new Error('it isn’t a JSON object');
  if(o.format!==TU_SN_FMT) throw new Error(`its format isn’t "${TU_SN_FMT}"`);
  const s=o.source||{}, id=String(s.id||'').trim().toLowerCase();
  if(!/^[a-z0-9][a-z0-9-]{0,60}$/.test(id)) throw new Error('source.id must be letters, digits and dashes');
  if(!s.title) throw new Error('source.title is missing');
  if(!Array.isArray(o.topics)||!o.topics.length) throw new Error('it has no topics');
  const seen=new Set(); let n=0;
  const topics=o.topics.map((t,i)=>{ let tid=String(t&&t.id||'').trim().toLowerCase(); if(!tid) throw new Error(`topic ${i+1} has no id`);
    if(!tid.startsWith(id+'/')) tid=id+'/'+tid; if(seen.has(tid)) throw new Error(`topic ${tid} appears twice`); seen.add(tid);
    const lines=(Array.isArray(t.lines)?t.lines:[]).map(l=>String(l).trim().slice(0,TU_SN_LLEN)).filter(Boolean); if(!lines.length) throw new Error(`topic ${tid} has no lines`);
    n+=lines.length; return {id:tid,title:String(t.title||tid).slice(0,200),tags:String(t.tags||'').slice(0,400),lines}; });
  if(n>TU_SN_MAXL) throw new Error(`it has ${n} lines; at most ${TU_SN_MAXL}`);
  const pdf=(s.pdf==null?[]:Array.isArray(s.pdf)?s.pdf:[s.pdf]).slice(0,12).map((d,i)=>{ const file=String(d&&d.file||'').trim().replace(/^.*[\\/]/,'');
    if(!/\.pdf$/i.test(file)) throw new Error(`source.pdf ${i+1} needs a file name ending in .pdf`);
    const off=d.offset==null?0:d.offset; if(!Number.isInteger(off)||Math.abs(off)>500) throw new Error(`source.pdf ${file}: offset must be a whole number (PDF page minus printed page)`);
    return {doc:String(d.doc||'').slice(0,20),title:String(d.title||'').slice(0,120),file,offset:off}; });
  return {id,title:String(s.title).slice(0,200),author:String(s.author||'').slice(0,200),kind:String(s.kind||'book').slice(0,40),about:String(s.about||'').slice(0,1500),topics,pdf};
}
// The Boss GT-1000 reference (gear.js, in the repo: condensed from Boss's free manuals) is a built-in source too, so it's found by
// meaning and its manuals' pages open the same way; gear_info still reads it directly.
const TU_SN_GT={id:'gt1000',title:'Boss GT-1000 manuals (built into fretmap)',author:'Boss, condensed by fretmap',kind:'manual',builtin:true,
  about:'fretmap\'s condensed reference from Boss\'s GT-1000 manuals; OM = Owner\'s Manual, PG = Parameter Guide. The signal-chain topic is general practice, not from the manuals.',
  topics:TU_GEAR.map(t=>({id:'gt1000/'+t.id,title:t.title,tags:t.tags,lines:t.lines})),
  pdf:[{doc:'OM',title:'Owner\'s Manual',file:'GT-1000_eng08_W.pdf',offset:0},{doc:'PG',title:'Parameter Guide',file:'GT-1000_parameter_eng13_W.pdf',offset:0},
    {doc:'SL',title:'Sound List',file:'GT-1000_sound_eng05_W.pdf',offset:0},{doc:'BTS',title:'BOSS TONE STUDIO guide',file:'BTS_GT-1000_eng05_W.pdf',offset:0},
    {doc:'MIDI',title:'MIDI Implementation',file:'GT-1000_GT-1000CORE_MIDI_Imple_eng13_W.pdf',offset:0}]};
tuSN.src.push(TU_SN_GT);
const tuSNLines=s=>s.topics.flatMap(t=>t.lines.map((l,i)=>({k:`${t.id}#${i}`,t,l})));
const tuSNVecText=(t,l)=>`${t.title}: ${l}`;
const tuSNHashOf=s=>tuHash(tuSNLines(s).map(x=>tuSNVecText(x.t,x.l)).join('\n')); // the vectors kept belong to exactly these lines
const tuSNSort=()=>tuSN.src.sort((a,b)=>(a.builtin?1:0)-(b.builtin?1:0)||a.title.localeCompare(b.title));
async function tuSNLoad(){ // the notes kept in this browser, and their vectors for the recall model
  if(tuSN.loaded) return tuSN.loaded;
  tuSN.loaded=(async()=>{ try{ const all=await tuSNDb('readonly',s=>s.getAll());
    (all||[]).forEach(r=>{ try{ const s=r.id===TU_SN_GT.id?TU_SN_GT:tuSNParse(r.file); s.added=r.added; if(r.name) s.file=r.name; if(!tuSN.src.some(x=>x.id===s.id)) tuSN.src.push(s);
      if(r.vec&&r.vec.m===TU_VMODEL&&r.vec.v&&(!r.vec.h||r.vec.h===tuSNHashOf(s))) tuSNLines(s).forEach((x,i)=>{ if(r.vec.v[i]) tuSN.vec.set(x.k,r.vec.v[i]); }); }catch(e){} });
    tuSNSort(); }catch(e){} })();
  return tuSN.loaded;
}
async function tuSNAdd(o,file){ // one parsed file in: replaces a source with the same id
  const s=tuSNParse(o); if(file) s.file=file; if(s.id===TU_SN_GT.id) throw new Error(`the source id ${s.id} is fretmap’s built-in GT-1000 reference`); s.added=Date.now(); await tuSNLoad();
  tuSN.src=tuSN.src.filter(x=>x.id!==s.id); [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(s.id+'/')) tuSN.vec.delete(k); });
  tuSN.src.push(s); tuSNSort();
  try{ await tuSNDb('readwrite',st0=>st0.put({id:s.id,file:o,added:s.added,name:file||''})); }catch(e){ tuSN.err='This browser wouldn’t keep the notes; they’re here until the page closes.'; }
  setTimeout(tuSNEmbed,0); return s;
}
async function tuSNRemove(id){ await tuSNLoad(); if(id===TU_SN_GT.id) return; tuSN.src=tuSN.src.filter(x=>x.id!==id); [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(id+'/')) tuSN.vec.delete(k); });
  try{ await tuSNDb('readwrite',s=>s.delete(id)); }catch(e){}
} // its PDFs stay, as books of their own
function tuSNPick(){ // Add notes files…: one or more JSON files from this computer
  const inp=document.createElement('input'); inp.type='file'; inp.multiple=true; inp.accept='.json,application/json';
  inp.onchange=async()=>{ const done=[], bad=[];
    for(const f of inp.files){ try{ const s=await tuSNAdd(JSON.parse(await f.text()),f.name); done.push(s.title); }catch(e){ bad.push(`${f.name}: ${e.message}`); } }
    tuSN.msg=[done.length?`Added ${done.join(', ')}.`:'',bad.length?`Not added: ${bad.join('; ')}.`:''].filter(Boolean).join(' '); tuVShow(); };
  inp.click();
}
const tuSoon=(p,s,why)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(why)),s*1000))]); // a reader that never answers is an error, not "0 of ?" forever
const tuYield=()=>new Promise(r=>setTimeout(r,0)); // let the page (and the metronome) have the thread between slices of library work
async function tuSNEmbed(){ // with search by meaning on, every notes line and every PDF passage without a vector gets one, a source at a time
  if(!saved.tuVec||tuSN.busy) return; tuSN.busy=true; await tuSNLoad(); await tuPdfLoad();
  const run=async(L,text)=>{ const f=await tuVEmbedFn(); tuSN.err='';
    for(let i=0;i<L.length&&saved.tuVec;i+=16){ const part=L.slice(i,i+16).filter(x=>!tuSN.vec.has(x.k)); if(!part.length) continue;
      const vs=await f(part.map(text)); part.forEach((x,j)=>{ if(vs[j]) tuSN.vec.set(x.k,Float32Array.from(vs[j])); }); tuVShow(); await tuYield(); } };
  try{ for(const s of tuSN.src.slice()){ const L=tuSNLines(s); if(!saved.tuVec) break; if(L.every(x=>tuSN.vec.has(x.k))) continue;
      await run(L,x=>tuSNVecText(x.t,x.l));
      if(L.every(x=>tuSN.vec.has(x.k))) try{ const r=await tuSNDb('readonly',st0=>st0.get(s.id));
        const r1=r||(s.builtin?{id:s.id}:null); if(r1){ r1.vec={m:TU_VMODEL,h:tuSNHashOf(s),v:L.map(x=>tuSN.vec.get(x.k))}; await tuSNDb('readwrite',st0=>st0.put(r1)); } }catch(e){} }
    for(const [key,P] of [...tuPdf.have]){ if(!saved.tuVec) break; const L=tuPdfChunks(key); if(!L.length||L.every(x=>tuSN.vec.has(x.k))) continue;
      await run(L,x=>`${P.title}, page ${x.pi}: ${x.text}`);
      if(L.every(x=>tuSN.vec.has(x.k))) await tuPdfPut(key,r=>{ r.vec={m:TU_VMODEL,h:tuHash(L.map(x=>x.text).join('\n')),v:L.map(x=>tuSN.vec.get(x.k))}; }); }
  }catch(e){ tuSN.err=`Couldn’t load the model: ${e.message||e}. The library still matches words.`; }
  tuSN.busy=false; tuVShow();
}
async function tuSNVecClear(){ tuSN.vec.clear();
  try{ const all=await tuSNDb('readonly',s=>s.getAll()); if(all&&all.length) await tuSNDb('readwrite',s=>{all.forEach(r=>{delete r.vec; s.put(r);});}); }catch(e){}
  for(const key of [...tuPdf.have.keys()]) await tuPdfPut(key,r=>{ delete r.vec; }); }

// ---- the books themselves (Evan, 2026-12-17: "accessible to the tutor at all times regardless of any notes ... as reference
// material"). Any PDF the player adds under Study notes is kept in IndexedDB 'fretmap-tutor-pdfs' (this browser only, never synced,
// backed up or committed) and read once into page texts: pdf.js (jsDelivr) for its text, Tesseract OCR (jsDelivr) for pages that are
// pictures (scanned books). The texts, cut into passages, are searched by words and, with search by meaning on, by meaning, next to
// the notes. A PDF that notes name (source.pdf: {file, offset} or a list of {doc, title, file, offset}; offset = PDF page minus
// printed page) belongs to that source, the GT-1000 manuals to the built-in gt1000; any other is a source of its own (pdf-…, its
// pages the PDF's own numbers). study_notes {source, doc, page, as} opens pages: the text, or a picture (JPEG) for scans or when as is
// "image" (notation, tab and diagrams don't survive as text), sent back as image blocks in the tool_result (dev-log.js).
const TU_PDFLIB='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/', TU_OCRLIB='https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.esm.min.js';
const TU_PDF_MAXP=3, TU_PDF_TXT=6000, TU_PDF_PX=1568, TU_PDF_CH=700;
const tuPdf={have:new Map(),docs:new Map(),lib:null,ocr:null,loaded:null,queue:[],busy:false};
function tuPdfDb(mode,f){return idbDo('fretmap-tutor-pdfs','p','key',mode,f);}
const tuPdfKey=n=>String(n||'').trim().replace(/^.*[\\/]/,'').toLowerCase();
const tuPdfTitle=n=>String(n).replace(/^.*[\\/]/,'').replace(/\.pdf$/i,'').replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();
async function tuPdfPut(key,f){ try{ const r=await tuPdfDb('readonly',s=>s.get(key)); if(!r) return; f(r); await tuPdfDb('readwrite',s=>s.put(r)); }catch(e){} }
async function tuPdfLoad(){ if(tuPdf.loaded) return tuPdf.loaded;
  tuPdf.loaded=(async()=>{ try{ const keys=await tuPdfDb('readonly',s=>s.getAllKeys()); // one book at a time, the page getting the thread between
    for(const k of keys||[]){ await tuYield(); const r=await tuPdfDb('readonly',s=>s.get(k)); if(!r) continue; const P={file:r.file,size:r.size,title:r.title||tuPdfTitle(r.file),pages:r.pages||null,ocr:r.ocr||0,state:'',chunks:null}; tuPdf.have.set(r.key,P);
      const L=tuPdfChunks(r.key); if(r.vec&&r.vec.m===TU_VMODEL&&r.vec.v&&r.vec.h===tuHash(L.map(x=>x.text).join('\n'))) L.forEach((x,i)=>{ if(r.vec.v[i]) tuSN.vec.set(x.k,r.vec.v[i]); });
      if(!P.pages||P.pages.some(t=>t==null)) tuPdfQueue(r.key); } }catch(e){} })();
  return tuPdf.loaded; }
function tuPdfChunks(key){ // a PDF's text as passages of about 700 characters, each with its PDF page
  const P=tuPdf.have.get(key); if(!P||!P.pages) return []; if(P.chunks) return P.chunks;
  const out=[]; P.pages.forEach((t,i)=>{ if(!t) return; let j=0, cur='';
    const push=c=>{ c=c.trim(); if(c.replace(/\s/g,'').length>=20) out.push({k:`pdf:${key}#${i+1}.${j++}`,key,pi:i+1,text:c}); };
    for(const w of t.split(/\s+/)){ cur+=(cur?' ':'')+w; if(cur.length>=TU_PDF_CH){ push(cur); cur=''; } } push(cur); });
  if(!P.pages.some(t=>t==null)) P.chunks=out; return out; }
function tuLib(){ // every source the tutor can read: notes (the built-in GT-1000 one too) and PDFs no notes name
  const named=new Set(tuSN.src.flatMap(s=>(s.pdf||[]).map(d=>tuPdfKey(d.file))));
  const loose=[...tuPdf.have].filter(([k])=>!named.has(k)).map(([k,P])=>({id:'pdf-'+k.replace(/\.pdf$/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50),
    title:P.title,author:'',kind:'pdf',pdfOnly:true,topics:[],pdf:[{doc:'',title:'',file:P.file,offset:0}]}));
  return [...tuSN.src.filter(s=>!s.builtin),...loose,...tuSN.src.filter(s=>s.builtin)]; }
const tuPdfInfo=d=>{ const P=tuPdf.have.get(tuPdfKey(d.file)); if(!P) return {doc:d.doc||undefined,file:d.file,added:false};
  const done=P.pages&&P.pages.filter(t=>t!=null).length;
  return {doc:d.doc||undefined,title:d.title||undefined,file:d.file,added:true,pages:P.pages?P.pages.length:undefined,
    searchable:P.pages&&done===P.pages.length?true:P.err&&!tuPdf.queue.includes(tuPdfKey(d.file))?`not readable: ${P.err}${done?` (${done} pages read, those are searchable)`:''}`:P.state||(tuPdf.queue.includes(tuPdfKey(d.file))&&!P.pages?'waiting to be read':`reading, ${done||0} of ${P.pages?P.pages.length:'?'} pages`)}; };
const tuPdfState=s=>(s.pdf||[]).length?s.pdf.map(tuPdfInfo):undefined;
async function tuPdfAdd(f){ // one PDF in: kept, then read into page texts in the background
  await tuSNLoad(); await tuPdfLoad(); const key=tuPdfKey(f.name); if(!/\.pdf$/.test(key)) throw new Error('it isn’t a .pdf');
  await tuPdfDb('readwrite',s=>s.put({key,file:f.name,size:f.size,added:Date.now(),title:tuPdfTitle(f.name),blob:f}));
  tuPdf.have.set(key,{file:f.name,size:f.size,title:tuPdfTitle(f.name),pages:null,ocr:0,state:'waiting to be read',chunks:null}); tuPdf.docs.delete(key);
  [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(`pdf:${key}#`)) tuSN.vec.delete(k); }); tuPdfQueue(key);
  return tuSN.src.filter(s=>(s.pdf||[]).some(d=>tuPdfKey(d.file)===key)); }
async function tuPdfRemove(file){ const key=tuPdfKey(file); tuPdf.have.delete(key); tuPdf.docs.delete(key); tuPdf.queue=tuPdf.queue.filter(k=>k!==key);
  [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(`pdf:${key}#`)) tuSN.vec.delete(k); }); try{ await tuPdfDb('readwrite',s=>s.delete(key)); }catch(e){} }
function tuPdfPick(){ // Add PDFs…: books, courses or manuals; the ones notes name join those notes
  const inp=document.createElement('input'); inp.type='file'; inp.multiple=true; inp.accept='.pdf,application/pdf';
  inp.onchange=async()=>{ const done=[], bad=[];
    for(const f of inp.files){ try{ const w=await tuPdfAdd(f); done.push(w.length?`${f.name} (with ${w.map(s=>s.title).join(', ')})`:f.name); }catch(e){ bad.push(`${f.name}: ${e.message||'this browser wouldn’t keep it'}`); } }
    tuSN.msg=[done.length?`Added ${done.join('; ')}. fretmap reads them now; scanned pages take a while.`:'',bad.length?`Not added: ${bad.join('; ')}.`:''].filter(Boolean).join(' '); tuVShow(); };
  inp.click(); }
async function tuPdfOpen(key){ // a PDF in this browser → {pages, text(n), image(n)}
  if(tuPdf.docs.has(key)) return tuPdf.docs.get(key);
  const p=(async()=>{ const r=await tuPdfDb('readonly',s=>s.get(key)); if(!r||!r.blob) throw new Error('the PDF isn’t in this browser');
    if(typeof window.__fretPdf==='function') return window.__fretPdf(r.blob); // tests
    if(!tuPdf.lib){ const L=await import(TU_PDFLIB+'pdf.min.mjs'); // the worker is cross-origin, so it starts from a same-origin blob that imports it
      L.GlobalWorkerOptions.workerPort=new Worker(tuWorkerURL(`import "${TU_PDFLIB}pdf.worker.min.mjs";`),{type:'module'}); tuPdf.lib=L; }
    const doc=await tuSoon(tuPdf.lib.getDocument({data:new Uint8Array(await r.blob.arrayBuffer())}).promise,120,'the PDF reader didn’t start (no answer in 2 minutes)');
    return {pages:doc.numPages,
      text:async n=>{ const c=await (await doc.getPage(n)).getTextContent(); return c.items.map(it=>(it.str||'')+(it.hasEOL?'\n':' ')).join('').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim(); },
      image:async n=>{ const pg=await doc.getPage(n), v0=pg.getViewport({scale:1}), vp=pg.getViewport({scale:Math.min(3,TU_PDF_PX/Math.max(v0.width,v0.height))});
        const cv=document.createElement('canvas'); cv.width=Math.round(vp.width); cv.height=Math.round(vp.height); const ctx=cv.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height);
        await pg.render({canvas:cv,canvasContext:ctx,viewport:vp}).promise; // the JPEG is made off the thread (toBlob), not by toDataURL
        const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.8)); cv.width=cv.height=0; return await new Promise((ok,no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]); fr.onerror=()=>no(fr.error); fr.readAsDataURL(b); }); }}; })();
  tuPdf.docs.set(key,p); p.catch(()=>tuPdf.docs.delete(key)); return p; }
async function tuOcr(jpeg){ // a page picture → its words (Tesseract, English), one worker kept while PDFs are being read
  if(typeof window.__fretOcr==='function') return window.__fretOcr(jpeg); // tests
  if(!tuPdf.ocr){ const T=await import(TU_OCRLIB), m=T.createWorker?T:T.default; // as a file, its worker starts from a data: URL (tuWorkerURL)
    tuPdf.ocr=await tuSoon(m.createWorker('eng',1,location.protocol==='file:'?{workerBlobURL:false,workerPath:tuWorkerURL(`importScripts("${TU_OCRLIB.replace(/tesseract\.esm\.min\.js$/,'worker.min.js')}")`)}:{}),120,'text recognition didn’t start (no answer in 2 minutes)'); }
  const r=await tuPdf.ocr.recognize('data:image/jpeg;base64,'+jpeg,{},{blocks:true,text:true}), B=r&&r.data&&r.data.blocks;
  return B?B.flatMap(b=>(b.paragraphs||[]).flatMap(p=>(p.lines||[]).map(l=>({text:l.text,conf:l.confidence})))):String(r&&r.data&&r.data.text||''); }
const tuOcrClean=o=>(Array.isArray(o)?o:String(o).split('\n').map(text=>({text,conf:100}))).map(l=>({t:String(l.text||'').trim(),c:l.conf}))
  .filter(l=>l.c>=60&&l.t.length>3&&(l.t.match(/[A-Za-z]/g)||[]).length/l.t.length>0.6).map(l=>l.t).join('\n'); // tab and notation come out as noise: keep lines that are mostly letters
function tuPdfQueue(key){ if(!tuPdf.queue.includes(key)) tuPdf.queue.push(key); setTimeout(tuPdfWork,0); }
async function tuPdfWork(){ // read the waiting PDFs one at a time, saving every few pages so a closed tab picks up where it stopped
  if(tuPdf.busy) return; tuPdf.busy=true;
  tuPdf.ocrBad='';
  try{ while(tuPdf.queue.length){ const key=tuPdf.queue[0], P=tuPdf.have.get(key); if(!P){ tuPdf.queue.shift(); continue; }
      try{ P.err=''; P.state='opening'; tuVShow(); const D=await tuPdfOpen(key); if(!P.pages||P.pages.length!==D.pages) P.pages=Array(D.pages).fill(null);
        for(let n=1;n<=D.pages;n++){ if(!tuPdf.have.has(key)) break; if(P.pages[n-1]!=null) continue;
          let t=await D.text(n); if(t.replace(/\s/g,'').length<80){ P.state=`reading scanned page ${n} of ${D.pages}`; tuVShow();
            if(tuPdf.ocrBad){ P.err=tuPdf.ocrBad; t=null; } // text recognition failed once: the rest wait for the next try, not 2 minutes each
            else try{ t=tuOcrClean(await tuOcr(await D.image(n))); P.ocr++; }catch(e){ P.err=tuPdf.ocrBad=`Couldn’t read the scanned pages: ${e.message||e}`; t=null; } }
          else P.state=`reading page ${n} of ${D.pages}`;
          P.pages[n-1]=t; if(n%10===0||n===D.pages){ const pg=P.pages.slice(), oc=P.ocr; await tuPdfPut(key,r=>{ r.pages=pg; r.ocr=oc; }); tuVShow(); } }
        P.state=''; P.chunks=null; if(P.pages.some(t=>t==null)){ const pg=P.pages.slice(); await tuPdfPut(key,r=>{ r.pages=pg; }); } }catch(e){ P.state=''; P.err=`Couldn’t read it: ${e.message||e}`; }
      tuPdf.queue.shift(); }
  }finally{ tuPdf.busy=false; if(tuPdf.ocr){ try{ await tuPdf.ocr.terminate(); }catch(e){} tuPdf.ocr=null; } }
  tuVShow(); if(saved.tuVec) setTimeout(tuSNEmbed,0); }
function tuLibCtx(){ // the library in the context: what the tutor can look up, so it knows to (titles only, so it changes only when the library does)
  const L=tuLib(), none=L.every(s=>s.builtin)&&!tuPdf.have.size;
  return {...(none?{empty:'No books of the player\'s are in this browser yet. To add them: Settings › Tutor › Books and study notes › Add a folder… (every PDF in it and its subfolders, checked again each time fretmap starts) or Add PDFs….'}:{}),
    ...(tuLS.ask?{waiting:'The browser wants the player\'s OK to look in their library folders for new books: the Check folders button in the tutor. The books listed here are in either way.'}:{}),
    ...(tuLS.state?{reading:tuLS.state}:{}),
    about:'The player\'s reference library: their books, courses and manuals, which study_notes searches and reads. Consult it as reference before setting exercises or advising how to practice, and for theory, technique and gear details; cite source and page.',
    sources:L.map(s=>{ const D=(s.pdf||[]).map(tuPdfInfo).filter(d=>d.added), np=D.reduce((n,d)=>n+(d.pages||0),0);
      return `${s.id}: ${s.title}${s.topics.length?`, notes (${s.topics.length} topics)`:''}${D.length?`, ${D.length>1?`${D.length} PDFs`:'PDF'}${np?` (${np} pages)`:''}${D.some(d=>d.searchable!==true)?', still being read: search covers what\'s read so far':''}`:''}`; })}; }
// ---- the library folders (Evan, 2026-12-17: the books and manuals there at all times, not picked by hand each time; point fretmap at a
// folder and every PDF in it, subfolders too, is taken in). Two ways in, both checked at every start and when fretmap comes back into view:
// folders picked in Settings (Add a folder…: File System Access, handles kept in IndexedDB 'fretmap-files' under 'libdirs'; works on
// file:// too, which is how Evan opens fretmap), and, when fretmap runs from serve.js, the folders library.json names (/library/).
// New or changed PDFs and notes files are copied in, ones gone from a folder that was read are dropped. What came from where, with each
// file's size and time, is kept under TU_LIBSYNC (local only). Copies stay in this browser, so a folder the browser wants a new OK for
// (a click: the tutor shows the button) keeps its books; only new files wait.
const TU_LIBSYNC='fretmap-library-sync', tuLS={on:false,folders:0,files:0,state:'',err:'',dirs:[],ask:false,t:0};
const tuDirCan=()=>typeof window.showDirectoryPicker==='function';
let tuLibD=null;
async function tuLibDirs(){ if(tuLibD) return tuLibD; try{ tuLibD=(await tuIdb('readonly',s=>s.get('libdirs')))||[]; }catch(e){ tuLibD=[]; } return tuLibD; }
async function tuLibDirsPut(D){ tuLibD=D; try{ await tuIdb('readwrite',s=>s.put(D,'libdirs')); }catch(e){} }
async function tuLibScan(h){ // a picked folder's PDFs and notes files, 4 levels down
  const out=[], walk=async(d,depth)=>{ for await(const e of d.values()){
    if(e.kind==='directory'){ if(depth<4&&!e.name.startsWith('.')) await walk(e,depth+1); continue; }
    const ext=(e.name.match(/\.[^.]+$/)||[''])[0].toLowerCase(); if(ext!=='.pdf'&&ext!=='.json') continue;
    let f; try{ f=await e.getFile(); }catch(_){ continue; }
    if(ext==='.pdf'){ out.push({name:e.name,size:f.size,mtime:f.lastModified,kind:'pdf',get:async()=>f}); continue; }
    if(f.size>4e6) continue; let o; try{ o=JSON.parse(await f.text()); }catch(_){ continue; }
    if(o&&o.format==='fretmap-notes-1') out.push({name:e.name,size:f.size,mtime:f.lastModified,kind:'notes',get:async()=>o}); } };
  await walk(h,0); return out; }
// serve.js answers library/ only on this computer; anywhere else (GitHub Pages, a file:// copy) fretmap asks no address for it
const tuServed=()=>typeof window.__fretServed==='boolean'?window.__fretServed:/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); // __fretServed: tests
async function tuLibSync(gesture){ // gesture: a click, so the browser may ask for its OK to read the folders again
  if(tuLS.busy) return; tuLS.busy=true; tuLS.t=Date.now();
  try{ const all=[], read=new Set(); tuLS.err='';
    if(tuServed()) try{ const r=await fetch('library/',{cache:'no-store'}); const L=r.ok?await r.json():null;
      if(L&&Array.isArray(L.files)){ tuLS.folders=L.folders||0; read.add('serve');
        L.files.forEach(f=>all.push({...f,from:'serve',get:async()=>{ const r=await fetch('library/file/'+encodeURIComponent(f.name),{cache:'no-store'}); if(!r.ok) throw new Error(`HTTP ${r.status}`);
          return f.kind==='pdf'?new File([await r.blob()],f.name,{type:'application/pdf'}):r.json(); }})); } }catch(e){} // not from serve.js (file://, GitHub Pages)
    const D=await tuLibDirs(); tuLS.dirs=D.map(h=>h.name); tuLS.ask=false;
    for(const h of D){ let ok='granted';
      try{ if(h.queryPermission) ok=await h.queryPermission({mode:'read'}); if(ok!=='granted'&&gesture&&h.requestPermission) ok=await h.requestPermission({mode:'read'}); }catch(e){ ok='denied'; }
      if(ok!=='granted'){ tuLS.ask=true; continue; }
      try{ (await tuLibScan(h)).forEach(f=>all.push({...f,from:'dir:'+h.name})); read.add('dir:'+h.name); }catch(e){ tuLS.err=`Couldn’t read the folder ${h.name}: ${e.message||e}`; } }
    tuLS.on=read.size>0||D.length>0; if(!read.size) return;
    const seen=new Map(); all.forEach(f=>{ if(!seen.has(f.name)) seen.set(f.name,f); }); const L=[...seen.values()]; tuLS.files=L.length;
    await tuSNLoad(); await tuPdfLoad(); if(L.length&&navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); // ask the browser not to clear them under storage pressure
    let meta={}; try{ meta=JSON.parse(localStorage.getItem(TU_LIBSYNC)||'{}')||{}; }catch(e){}
    const keep=()=>{ try{ localStorage.setItem(TU_LIBSYNC,JSON.stringify(meta)); }catch(e){} };
    for(const f of L.sort((a,b)=>(a.kind==='notes'?0:1)-(b.kind==='notes'?0:1))){ const m=meta[f.name]; // notes first, so their PDFs join them
      const there=f.kind==='pdf'?tuPdf.have.has(tuPdfKey(f.name)):tuSN.src.some(s=>s.file===f.name);
      if(m&&m.size===f.size&&m.mtime===f.mtime&&there){ if(m.from!==f.from){ m.from=f.from; keep(); } continue; }
      tuLS.state=`copying ${f.name}`; tuVShow();
      try{ const x=await f.get(); if(f.kind==='pdf') await tuPdfAdd(x); else await tuSNAdd(x,f.name);
        meta[f.name]={size:f.size,mtime:f.mtime,kind:f.kind,from:f.from}; keep(); }catch(e){ tuLS.err=`Couldn’t copy ${f.name}: ${e.message||e}`; } }
    for(const [n,m] of Object.entries(meta)) if(read.has(m.from||'serve')&&!seen.has(n)) await tuLibDrop(meta,n); // gone from a folder that was read
    keep();
  }finally{ tuLS.busy=false; tuLS.state=''; tuVShow(); } }
async function tuLibDrop(meta,n){ const m=meta[n]; if(m.kind==='pdf') await tuPdfRemove(n); else { const s=tuSN.src.find(x=>x.file===n&&!x.builtin); if(s) await tuSNRemove(s.id); } delete meta[n]; }
async function tuLibDirAdd(){ // Add a folder…
  if(!tuDirCan()){ tuSN.msg='This browser can’t open a folder (Chrome and Edge can). Add PDFs… picks files instead.'; tuVShow(); return; }
  let h; try{ h=await window.showDirectoryPicker({id:'fretmap-library',mode:'read'}); }catch(e){ return; } // cancelled
  const D=[...await tuLibDirs()];
  for(const x of D) if(x.isSameEntry&&await x.isSameEntry(h).catch(()=>false)){ tuSN.msg=`${h.name} is already one of your library folders.`; return tuLibSync(true); }
  D.push(h); await tuLibDirsPut(D);
  tuSN.msg=`Added the folder ${h.name}. fretmap copies in every PDF and notes file in it, subfolders too, and looks for new ones each time it starts.`; await tuLibSync(true); }
async function tuLibDirRemove(name){ // the folder's books leave with it; the files stay where they are
  const D=(await tuLibDirs()).filter(h=>h.name!==name); await tuLibDirsPut(D);
  let meta={}; try{ meta=JSON.parse(localStorage.getItem(TU_LIBSYNC)||'{}')||{}; }catch(e){}
  for(const [n,m] of Object.entries(meta)) if(m.from==='dir:'+name) await tuLibDrop(meta,n);
  try{ localStorage.setItem(TU_LIBSYNC,JSON.stringify(meta)); }catch(e){} tuLS.dirs=D.map(h=>h.name); if(!D.length) tuLS.ask=false; tuSN.msg=`Stopped using the folder ${name}.`; tuVShow(); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-tu=snpdfagain]'); if(!b) return; // Read again (Settings › Tutor)
  const P=tuPdf.have.get(b.dataset.k); if(P){ P.err=''; tuPdf.docs.delete(b.dataset.k); tuPdfQueue(b.dataset.k); tuVShow(); } });
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&tuLS.on&&Date.now()-tuLS.t>3e5) tuLibSync(); }); // back after a while: new books?
async function tuStudy(x){ // study_notes: the library, one source, one notes topic, passages that match a search, or pages of a PDF
  x=x||{}; await tuSNLoad(); await tuPdfLoad(); const LIB=tuLib();
  const list=()=>LIB.map(s=>({source:s.id,title:s.title,author:s.author||undefined,kind:s.kind,topics:s.topics.length||undefined,pdf:tuPdfState(s)}));
  const SRC='From the player\'s library. Lines tagged with a topic are notes fretmap keeps, in its own words, from their books and courses (not the books themselves); lines tagged with a page are passages of the book itself (OCR for scanned pages, so check odd words against the page). Build on how their sources teach it and cite source and page; explain in your own words and quote no more than a short phrase. Where theory disagrees with check_theory, fretmap\'s check wins. Source gt1000 is fretmap\'s built-in reference condensed from Boss\'s GT-1000 manuals.';
  const mine=LIB.filter(s=>!s.builtin), none='The player hasn\'t added books or notes (Settings › Tutor › Study notes); only fretmap\'s built-in GT-1000 reference is here. Answer from general knowledge and don\'t claim it comes from their books.';
  const byId=id=>LIB.find(s=>s.id===String(id||'').toLowerCase());
  if(x.page!=null&&String(x.page).trim()) return tuStudyPage(x,byId(x.source),LIB);
  if(x.topic){ const id=String(x.topic).toLowerCase(), hit=LIB.flatMap(s=>s.topics.map(t=>({s,t}))).find(o=>o.t.id===id);
    if(!hit) return {error:`No study-notes topic ${String(x.topic).slice(0,80)}.`,sources:list()};
    return {source:hit.s.id,book:hit.s.title,author:hit.s.author||undefined,topic:hit.t.id,title:hit.t.title,about:hit.s.builtin?hit.s.about:SRC,text:hit.t.lines.join('\n')}; }
  const only=x.source?byId(x.source):null; if(x.source&&!only) return {error:`No source called ${String(x.source).slice(0,80)}.`,sources:list()};
  const words=[...new Set(String(x.search||'').toLowerCase().match(/[a-z0-9#♭♯]+/g)||[])].filter(w=>w.length>1&&!TU_STOP.has(w));
  if(only&&!words.length) return {source:only.id,title:only.title,author:only.author||undefined,kind:only.kind,about:only.about||undefined,pdf:tuPdfState(only),
    topics:only.topics.length?only.topics.map(t=>({topic:t.id,title:t.title,lines:t.lines.length})):undefined,
    note:only.pdfOnly?'A book with no notes: search it (source and search) or open pages (source and page, the PDF\'s own page numbers).':undefined};
  if(!words.length) return {sources:list(),about:'Search with words or a question, give a source for its topics, a topic for all of it, or a source and page to read the book.',note:mine.length?undefined:none};
  let qv=null; if(saved.tuVec&&tuSN.vec.size){ try{ const f=await tuVEmbedFn(); qv=(await f([String(x.search)]))[0]||null; }catch(e){} }
  // words: each query word weighs by how rare it is here (idf), counts a little more when it comes again (up to 3 times), and words
  // next to each other as in the query add a phrase bonus; notes lines also get a little for their topic's title and tags
  const tokA=t=>t.toLowerCase().match(/[a-z0-9#♭♯]+/g)||[], same=(k,w)=>k===w||(w.length>3&&(k.startsWith(w)||(k.length>3&&w.startsWith(k))));
  const cosOf=k=>{ const v=qv&&tuSN.vec.get(k); const c=v?v.reduce((a,b,j)=>a+b*qv[j],0):0; return c>=TU_VMIN?c:0; };
  const C=[]; (only?[only]:LIB).forEach(s=>{
    s.topics.forEach(t=>{ const head=tokA(t.title+' '+t.tags); t.lines.forEach((l,i)=>C.push({s,tag:t.id,l,k:`${t.id}#${i}`,tok:tokA(l),head})); });
    (s.pdf||[]).forEach(d=>tuPdfChunks(tuPdfKey(d.file)).forEach(c=>{ c.tok=c.tok||tokA(c.text); C.push({s,tag:`${s.id}${d.doc?' '+d.doc:''} p.${c.pi-d.offset}`,l:c.text,k:c.k,tok:c.tok,head:null,pdf:true}); })); });
  const df=words.map(w=>C.filter(c=>c.tok.some(k=>same(k,w))).length), idf=df.map(n=>Math.log(1+(C.length+1)/(n+0.5))), iw=idf.reduce((a,b)=>a+b,0)||1;
  const hits=[]; C.forEach(c=>{ let sc=0, n=0;
    words.forEach((w,j)=>{ const tf=c.tok.filter(k=>same(k,w)).length; if(tf){ n++; sc+=idf[j]*(c.pdf?Math.min(1,0.7+0.15*(tf-1)):1); } });
    let ph=0; for(let j=0;j+1<words.length;j++) if(c.tok.some((k,q)=>same(k,words[j])&&q+1<c.tok.length&&same(c.tok[q+1],words[j+1]))) ph++;
    const hn=c.head?words.filter(w=>c.head.some(k=>same(k,w))).length:0, sem=cosOf(c.k); if(!n&&!sem) return;
    hits.push({tag:c.tag,s:c.s,l:c.l,sc:(sc/iw+(words.length>1?0.4*ph/(words.length-1):0)+hn*0.25/words.length+sem*1.5)*(c.s.builtin?0.9:1)*(c.pdf&&c.tok.filter(k=>/^\d+$/.test(k)).length>c.tok.length*0.2?0.7:1)}); }); // the player's own sources first on a tie; contents and index pages (mostly numbers) below the pages they point to
  if(!hits.length) return {found:0,sources:list(),note:mine.length?`Nothing in the library matches "${String(x.search).slice(0,80)}". Say it isn't in their sources rather than guess, or look at a source's topics or pages.`:none};
  hits.sort((a,b)=>b.sc-a.sc); const top=hits.slice(0,12), ids=[...new Set(top.filter(h=>!/ p\.\d/.test(h.tag)).map(h=>h.tag))];
  return {found:hits.length,about:SRC,by:qv?'words and meaning':'words',lines:top.map(h=>`[${h.tag}] (${h.s.title}) ${h.l}`),
    note:mine.length?undefined:none,more:hits.length>top.length?`${hits.length-top.length} more match${ids.length?`; ask for a whole topic (${ids.slice(0,6).join(', ')})`:''}, or open a page.`:undefined};
}
async function tuStudyPage(x,s,LIB){ // study_notes {source, doc, page[, as]}: pages of the player's own copy
  if(!s) return {error:x.source?`No source called ${String(x.source).slice(0,80)}.`:'Give the source whose page to open.',sources:LIB.map(o=>o.id)};
  const D=s.pdf||[]; if(!D.length) return {error:`No PDF is named for ${s.title}, so there's no page to open. Work from the notes.`};
  const d=x.doc?D.find(o=>[o.doc,o.title,o.file].some(v=>v&&v.toLowerCase()===String(x.doc).toLowerCase())):D.length===1?D[0]:null;
  if(!d) return {error:`${s.title} has ${D.length} PDFs; say which with doc.`,docs:D.map(o=>({doc:o.doc,title:o.title||undefined}))};
  const m=/^\s*(\d{1,4})\s*(?:[-–]\s*(\d{1,4}))?\s*$/.exec(String(x.page)); if(!m) return {error:'page is a page number, or a range like 48-49.'};
  const a=+m[1], b=m[2]?+m[2]:a; if(b<a||b-a+1>TU_PDF_MAXP) return {error:`At most ${TU_PDF_MAXP} pages at a time, first to last.`};
  const key=tuPdfKey(d.file), P=tuPdf.have.get(key);
  if(!P) return {source:s.id,doc:d.doc||undefined,file:d.file,opened:false,note:`The player hasn't added ${d.file} (Settings › Tutor › Study notes › Add PDFs…), so fretmap can't open the page. Work from the notes, and you may mention they can add it.`};
  let O; try{ O=await tuPdfOpen(key); }catch(e){ return {error:`fretmap couldn't open ${d.file}: ${e.message||e}`}; }
  const pages=[], images=[];
  for(let n=a;n<=b;n++){ const pi=n+d.offset; if(pi<1||pi>O.pages){ pages.push({page:n,error:`not in the PDF (it has ${O.pages} pages${d.offset?`; printed page = PDF page ${d.offset>0?'−':'+'} ${Math.abs(d.offset)}`:''})`}); continue; }
    const t=await O.text(pi), scan=t.replace(/\s/g,'').length<80, o={page:n,pdf_page:pi};
    if(!scan) o.text=t.slice(0,TU_PDF_TXT)+(t.length>TU_PDF_TXT?' …':'');
    if(scan||x.as==='image'){ try{ images.push({page:n,data:await O.image(pi)}); o.image=`attached after this as a picture (${images.length})`; }catch(e){ o.image_error=String(e.message||e); } }
    pages.push(o); }
  return {source:s.id,book:s.title,doc:d.title||d.doc||undefined,file:d.file,pages,
    about:'Pages of the player\'s own copy, opened for them. Use them to check details or to show an exercise exactly; explain in your own words with the page, and quote no more than a short phrase. Text from a PDF loses notation, tab and diagrams: ask again with as "image" to see them.',
    _images:images.length?images:undefined}; }
function tuSNHTML(){ // Settings › Tutor › Study notes
  if(!tuSN.loaded) tuSNLoad().then(()=>{ if(tuSN.src.length>1) tuVShow(); }); if(!tuPdf.loaded) tuPdfLoad().then(()=>{ if(tuPdf.have.size) tuVShow(); });
  const LIB=tuLib(), S=LIB.filter(s=>!s.builtin), K=LIB.flatMap(s=>[...tuSNLines(s).map(x=>x.k),...(s.pdf||[]).flatMap(d=>tuPdfChunks(tuPdfKey(d.file)).map(c=>c.k))]), m=K.filter(k=>tuSN.vec.has(k)).length;
  const pdfs=s=>{ const D=s.pdf||[]; if(!D.length) return ''; const got=D.filter(d=>tuPdf.have.has(tuPdfKey(d.file)));
    const one=d=>{ const P=tuPdf.have.get(tuPdfKey(d.file)); if(!P) return `${esc(d.doc||d.file)} not added`;
      return `${esc(d.doc||(s.pdfOnly?'':d.file))}${d.doc||!s.pdfOnly?' ':''}${P.state?esc(P.state):P.err?`<b>${esc(P.err)}</b> <button class="btn sm" data-tu="snpdfagain" data-k="${esc(tuPdfKey(d.file))}" data-tip="Try reading it again now.">Read again</button>`:P.pages&&P.pages.some(t=>t==null)?`${P.pages.filter(t=>t!=null).length} of ${P.pages.length} pages read`:P.pages?`✓ ${P.pages.length} pages${P.ocr?`, ${P.ocr} scanned`:''}`:'waiting to be read'}`; };
    return `<br><span class="hint">${s.pdfOnly?'':`PDF${D.length>1?'s':''}: `}${D.map(one).join(', ')}</span>${got.length?` <button class="btn sm" data-tu="snpdfrm" data-s="${esc(s.id)}" data-tip="Remove ${got.length>1?'these PDFs':'this PDF'} from this browser. Your file${got.length>1?'s stay':' stays'} where ${got.length>1?'they are':'it is'}.">Remove PDF${got.length>1?'s':''}</button>`:''}`; };
  const rows=S.map(s=>`<li><b>${esc(s.title)}</b>${s.author?` · ${esc(s.author)}`:''} <span class="hint">· ${s.pdfOnly?'book, no notes':`${s.topics.length} topics, ${tuSNLines(s).length} lines`}</span>${s.pdfOnly?'':` <button class="btn sm" data-tu="snrm" data-s="${esc(s.id)}" data-tip="Remove these notes from this browser. Your file stays where it is.">Remove</button>`}${pdfs(s)}</li>`).join('')
    +`<li><b>${esc(TU_SN_GT.title)}</b> <span class="hint">· always here</span>${pdfs(TU_SN_GT)}</li>`;
  const vec=saved.tuVec?` ${m} of ${K.length} notes lines and book passages can be found by meaning${tuSN.busy?' (indexing…)':''}.`:' Turn on Search by meaning below to also find them by meaning.';
  const body=`<p class="hint">Your reference library: the books, courses and manuals you study. Add their PDFs and the tutor can search and read them whenever it needs to, and it consults them before it suggests exercises or how to practice. Notes files (fretmap’s notes format) are an optional quick index on top. Everything here stays only in this browser, never in Gist sync, a backup or the repo.${vec}</p>
    <p class="hint">${tuLS.dirs.length||tuLS.folders?`Library folders, checked each time fretmap starts: ${[...tuLS.dirs.map(esc),...(tuLS.folders?[`${tuLS.folders} from library.json`]:[])].join(', ')}${tuLS.files?` (${tuLS.files} file${tuLS.files===1?'':'s'})`:''}${tuLS.state?` · ${esc(tuLS.state)}…`:''}.`:'Add a folder and every PDF and notes file in it, subfolders too, comes in now and each time fretmap starts.'}</p>
    ${tuLS.ask?`<div class="tu-acts"><button class="btn primary" data-tu="libask" data-tip="The browser wants your OK again to look in your library folders for new books. The books already here stay either way.">Check library folders for new books</button></div>`:''}${tuLS.err?`<p class="tu-err" role="alert">${esc(tuLS.err)}</p>`:''}
    <ul class="tu-lib">${rows}</ul>${tuSN.msg?`<p class="hint" role="status">${esc(tuSN.msg)}</p>`:''}${tuSN.err?`<p class="tu-err" role="alert">${esc(tuSN.err)}</p>`:''}
    <div class="tu-acts"><button class="btn" data-tu="libdir" data-tip="Pick a folder of books, courses or manuals (C:\\Users\\…\\Documents\\guitar, say). fretmap copies in every PDF and notes file in it and its subfolders, and looks for new ones each time it starts.">Add a folder…</button>${tuLS.dirs.map(n=>`<button class="btn sm" data-tu="libdirrm" data-s="${esc(n)}" data-tip="Stop using this folder: its books leave fretmap. The files stay where they are.">Stop using ${esc(n)}</button>`).join('')}
      <button class="btn" data-tu="snpdf" data-tip="Pick book, course or manual PDFs on this computer (the GT-1000 manuals too). fretmap keeps a copy in this browser and reads it once, scanned pages too, so the tutor can search and open it.">Add PDFs…</button>
      <button class="btn" data-tu="snadd" data-tip="Pick one or more notes files (.json) on this computer. A file with the same source id replaces the old one.">Add notes files…</button></div>`;
  return fold('tusn',`Books and study notes <span class="hint">· ${S.length?`${S.length} source${S.length===1?'':'s'}`:'none added'}</span>`,body);
}
