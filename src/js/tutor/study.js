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
    (all||[]).forEach(r=>{ try{ const s=r.id===TU_SN_GT.id?TU_SN_GT:tuSNParse(r.file); s.added=r.added; if(!tuSN.src.some(x=>x.id===s.id)) tuSN.src.push(s);
      if(r.vec&&r.vec.m===TU_VMODEL&&r.vec.v&&(!r.vec.h||r.vec.h===tuSNHashOf(s))) tuSNLines(s).forEach((x,i)=>{ if(r.vec.v[i]) tuSN.vec.set(x.k,r.vec.v[i]); }); }catch(e){} });
    tuSNSort(); }catch(e){} })();
  return tuSN.loaded;
}
async function tuSNAdd(o,file){ // one parsed file in: replaces a source with the same id
  const s=tuSNParse(o); if(s.id===TU_SN_GT.id) throw new Error(`the source id ${s.id} is fretmap’s built-in GT-1000 reference`); s.added=Date.now(); await tuSNLoad();
  tuSN.src=tuSN.src.filter(x=>x.id!==s.id); [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(s.id+'/')) tuSN.vec.delete(k); });
  tuSN.src.push(s); tuSNSort();
  try{ await tuSNDb('readwrite',st0=>st0.put({id:s.id,file:o,added:s.added,name:file||''})); }catch(e){ tuSN.err='This browser wouldn’t keep the notes; they’re here until the page closes.'; }
  setTimeout(tuSNEmbed,0); return s;
}
async function tuSNRemove(id){ await tuSNLoad(); if(id===TU_SN_GT.id) return; const gone=(tuSN.src.find(x=>x.id===id)||{}).pdf||[]; tuSN.src=tuSN.src.filter(x=>x.id!==id); [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(id+'/')) tuSN.vec.delete(k); });
  try{ await tuSNDb('readwrite',s=>s.delete(id)); }catch(e){}
  for(const d of gone) if(!tuSN.src.some(x=>(x.pdf||[]).some(e=>tuPdfKey(e.file)===tuPdfKey(d.file)))) await tuPdfRemove(d.file); }
function tuSNPick(){ // Add notes files…: one or more JSON files from this computer
  const inp=document.createElement('input'); inp.type='file'; inp.multiple=true; inp.accept='.json,application/json';
  inp.onchange=async()=>{ const done=[], bad=[];
    for(const f of inp.files){ try{ const s=await tuSNAdd(JSON.parse(await f.text()),f.name); done.push(s.title); }catch(e){ bad.push(`${f.name}: ${e.message}`); } }
    tuSN.msg=[done.length?`Added ${done.join(', ')}.`:'',bad.length?`Not added: ${bad.join('; ')}.`:''].filter(Boolean).join(' '); tuVShow(); };
  inp.click();
}
async function tuSNEmbed(){ // with search by meaning on, every line without a vector gets one, a file at a time
  if(!saved.tuVec||tuSN.busy) return; tuSN.busy=true; await tuSNLoad();
  try{ for(const s of tuSN.src.slice()){ const L=tuSNLines(s); if(!saved.tuVec) break; if(L.every(x=>tuSN.vec.has(x.k))) continue;
      const f=await tuVEmbedFn(); tuSN.err='';
      for(let i=0;i<L.length&&saved.tuVec;i+=16){ const part=L.slice(i,i+16).filter(x=>!tuSN.vec.has(x.k)); if(!part.length) continue;
        const vs=await f(part.map(x=>tuSNVecText(x.t,x.l))); part.forEach((x,j)=>{ if(vs[j]) tuSN.vec.set(x.k,Array.from(vs[j])); }); tuVShow(); }
      if(L.every(x=>tuSN.vec.has(x.k))) try{ const r=await tuSNDb('readonly',st0=>st0.get(s.id));
        const r1=r||(s.builtin?{id:s.id}:null); if(r1){ r1.vec={m:TU_VMODEL,h:tuSNHashOf(s),v:L.map(x=>tuSN.vec.get(x.k))}; await tuSNDb('readwrite',st0=>st0.put(r1)); } }catch(e){} }
  }catch(e){ tuSN.err=`Couldn’t load the model: ${e.message||e}. Study notes still match words.`; }
  tuSN.busy=false; tuVShow();
}
async function tuSNVecClear(){ tuSN.vec.clear(); try{ const all=await tuSNDb('readonly',s=>s.getAll()); if(all&&all.length) await tuSNDb('readwrite',s=>{all.forEach(r=>{delete r.vec; s.put(r);});}); }catch(e){} }
async function tuStudy(x){ // study_notes: the list of sources, one source's topics, one whole topic, or the lines that match a search
  x=x||{}; await tuSNLoad();
  const list=()=>tuSN.src.map(s=>({source:s.id,title:s.title,author:s.author||undefined,kind:s.kind,topics:s.topics.length,pdf:tuPdfState(s)}));
  const SRC='Notes fretmap keeps for the player, written in their own words from the books and courses they study (not the books themselves): build on how their sources teach it and cite source and page or lesson; don\'t quote them as the author\'s words. Where a note\'s theory disagrees with check_theory, fretmap\'s check wins. (Source gt1000 is different: fretmap\'s built-in reference condensed from Boss\'s GT-1000 manuals.)';
  const mine=tuSN.src.filter(s=>!s.builtin), none='The player hasn\'t added study notes from their books (Settings › Tutor › Study notes); only fretmap\'s built-in GT-1000 reference is here. Answer from general knowledge and don\'t claim it comes from their books.';
  const byId=id=>tuSN.src.find(s=>s.id===String(id||'').toLowerCase());
  if(x.page!=null&&String(x.page).trim()) return tuStudyPage(x,byId(x.source));
  if(x.topic){ const id=String(x.topic).toLowerCase(), hit=tuSN.src.flatMap(s=>s.topics.map(t=>({s,t}))).find(o=>o.t.id===id);
    if(!hit) return {error:`No study-notes topic ${String(x.topic).slice(0,80)}.`,sources:list()};
    return {source:hit.s.id,book:hit.s.title,author:hit.s.author||undefined,topic:hit.t.id,title:hit.t.title,about:hit.s.builtin?hit.s.about:SRC,text:hit.t.lines.join('\n')}; }
  const only=x.source?byId(x.source):null; if(x.source&&!only) return {error:`No study notes called ${String(x.source).slice(0,80)}.`,sources:list()};
  const words=[...new Set(String(x.search||'').toLowerCase().match(/[a-z0-9#♭♯]+/g)||[])].filter(w=>w.length>1&&!TU_STOP.has(w));
  if(only&&!words.length) return {source:only.id,title:only.title,author:only.author||undefined,kind:only.kind,about:only.about||undefined,pdf:tuPdfState(only),topics:only.topics.map(t=>({topic:t.id,title:t.title,lines:t.lines.length}))};
  if(!words.length) return {sources:list(),about:'Search with words or a question, give a source for its topics, or a topic for all of it.',note:mine.length?undefined:none};
  let qv=null; if(saved.tuVec&&tuSN.vec.size){ try{ const f=await tuVEmbedFn(); qv=(await f([String(x.search)]))[0]||null; }catch(e){} }
  const toks=s=>new Set(s.toLowerCase().match(/[a-z0-9#♭♯]+/g)||[]);
  const has=(T,w)=>T.has(w)||(w.length>3&&[...T].some(k=>k.startsWith(w)||(k.length>3&&w.startsWith(k))));
  const hits=[]; (only?[only]:tuSN.src).forEach(s=>s.topics.forEach(t=>{ const head=toks(t.title+' '+t.tags);
    t.lines.forEach((l,i)=>{ const T=toks(l), n=words.filter(w=>has(T,w)).length, hn=words.filter(w=>has(head,w)).length, v=qv&&tuSN.vec.get(`${t.id}#${i}`);
      const cos=v?v.reduce((a,b,j)=>a+b*qv[j],0):0, sem=cos>=TU_VMIN?cos:0; if(!n&&!sem) return; // words: matched share of the query, a little for the topic's title and tags
      hits.push({s,t,i,l,sc:(n+hn*0.25)/words.length+sem*1.5}); }); }));
  if(!hits.length) return {found:0,sources:list(),note:mine.length?`Nothing in the study notes matches "${String(x.search).slice(0,80)}". Say it isn't in their notes rather than guess, or look at a source's topics.`:none};
  hits.sort((a,b)=>b.sc-a.sc); const top=hits.slice(0,12), ids=[...new Set(top.map(h=>h.t.id))];
  return {found:hits.length,about:SRC,by:qv?'words and meaning':'words',lines:top.map(h=>`[${h.t.id}] (${h.s.title}) ${h.l}`),
    note:mine.length?undefined:none,more:hits.length>top.length?`${hits.length-top.length} more lines match; ask for a whole topic (${ids.slice(0,6).join(', ')}) for all of it.`:undefined};
}
// ---- the books themselves: a source's PDFs (source.pdf: {file, offset} or a list of {doc, title, file, offset}; offset = the PDF's page
// number minus the printed one). The player adds the files under Study notes; fretmap keeps a copy in IndexedDB 'fretmap-tutor-pdfs'
// (this browser only, never synced, backed up or committed), and study_notes {source, doc, page} opens printed pages with pdf.js
// (jsDelivr, fetched once): the page's text, or a picture of it when it has no text (a scan) or the tutor asks for one (notation, tab
// and diagrams don't survive as text). Pictures go back to Claude as image blocks in the tool result (dev-log.js).
const TU_PDFLIB='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/', TU_PDF_MAXP=3, TU_PDF_TXT=6000, TU_PDF_PX=1568;
const tuPdf={have:new Map(),docs:new Map(),lib:null,loaded:null};
function tuPdfDb(mode,f){return idbDo('fretmap-tutor-pdfs','p','key',mode,f);}
const tuPdfKey=n=>String(n||'').trim().replace(/^.*[\\/]/,'').toLowerCase();
async function tuPdfLoad(){ if(tuPdf.loaded) return tuPdf.loaded;
  tuPdf.loaded=(async()=>{ try{ const all=await tuPdfDb('readonly',s=>s.getAll()); (all||[]).forEach(r=>tuPdf.have.set(r.key,{file:r.file,size:r.size})); }catch(e){} })();
  return tuPdf.loaded; }
const tuPdfState=s=>(s.pdf||[]).length?(s.pdf).map(d=>({doc:d.doc||undefined,title:d.title||undefined,file:d.file,added:tuPdf.have.has(tuPdfKey(d.file))})):undefined;
async function tuPdfAdd(f){ // one PDF in, if some source's notes name it
  await tuSNLoad(); await tuPdfLoad(); const key=tuPdfKey(f.name);
  const who=tuSN.src.filter(s=>(s.pdf||[]).some(d=>tuPdfKey(d.file)===key)); if(!who.length) throw new Error('no notes name this file');
  await tuPdfDb('readwrite',s=>s.put({key,file:f.name,size:f.size,added:Date.now(),blob:f})); tuPdf.have.set(key,{file:f.name,size:f.size}); tuPdf.docs.delete(key); return who; }
async function tuPdfRemove(file){ const key=tuPdfKey(file); tuPdf.have.delete(key); tuPdf.docs.delete(key); try{ await tuPdfDb('readwrite',s=>s.delete(key)); }catch(e){} }
function tuPdfPick(){ // Add PDFs…: the books' (or manuals') PDFs the notes name
  const inp=document.createElement('input'); inp.type='file'; inp.multiple=true; inp.accept='.pdf,application/pdf';
  inp.onchange=async()=>{ const done=[], bad=[];
    for(const f of inp.files){ try{ const w=await tuPdfAdd(f); done.push(`${f.name} (${w.map(s=>s.title).join(', ')})`); }catch(e){ bad.push(`${f.name}: ${e.message||'this browser wouldn’t keep it'}`); } }
    const want=tuSN.src.flatMap(s=>(s.pdf||[]).map(d=>d.file)).filter(n=>!tuPdf.have.has(tuPdfKey(n)));
    tuSN.msg=[done.length?`Added ${done.join('; ')}.`:'',bad.length?`Not added: ${bad.join('; ')}.`:'',bad.length&&want.length?`The notes name: ${want.join(', ')}.`:''].filter(Boolean).join(' '); tuVShow(); };
  inp.click(); }
async function tuPdfOpen(key){ // a PDF in this browser → {pages, text(n), image(n)}
  if(tuPdf.docs.has(key)) return tuPdf.docs.get(key);
  const p=(async()=>{ const r=await tuPdfDb('readonly',s=>s.get(key)); if(!r||!r.blob) throw new Error('the PDF isn’t in this browser');
    if(typeof window.__fretPdf==='function') return window.__fretPdf(r.blob); // tests
    if(!tuPdf.lib){ const L=await import(TU_PDFLIB+'pdf.min.mjs'); // the worker is cross-origin, so it starts from a same-origin blob that imports it
      L.GlobalWorkerOptions.workerPort=new Worker(URL.createObjectURL(new Blob([`import "${TU_PDFLIB}pdf.worker.min.mjs";`],{type:'text/javascript'})),{type:'module'}); tuPdf.lib=L; }
    const doc=await tuPdf.lib.getDocument({data:new Uint8Array(await r.blob.arrayBuffer())}).promise;
    return {pages:doc.numPages,
      text:async n=>{ const c=await (await doc.getPage(n)).getTextContent(); return c.items.map(it=>(it.str||'')+(it.hasEOL?'\n':' ')).join('').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim(); },
      image:async n=>{ const pg=await doc.getPage(n), v0=pg.getViewport({scale:1}), vp=pg.getViewport({scale:Math.min(3,TU_PDF_PX/Math.max(v0.width,v0.height))});
        const cv=document.createElement('canvas'); cv.width=Math.round(vp.width); cv.height=Math.round(vp.height); const ctx=cv.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height);
        await pg.render({canvas:cv,canvasContext:ctx,viewport:vp}).promise; return cv.toDataURL('image/jpeg',0.8).split(',')[1]; }}; })();
  tuPdf.docs.set(key,p); p.catch(()=>tuPdf.docs.delete(key)); return p; }
async function tuStudyPage(x,s){ // study_notes {source, doc, page[, as]}: printed pages of the player's own copy
  if(!s) return {error:x.source?`No study notes called ${String(x.source).slice(0,80)}.`:'Give the source whose page to open.',sources:tuSN.src.map(o=>o.id)};
  const D=s.pdf||[]; if(!D.length) return {error:`The notes for ${s.title} don't name a PDF, so there's no page to open. Work from the notes.`};
  const d=x.doc?D.find(o=>[o.doc,o.title,o.file].some(v=>v&&v.toLowerCase()===String(x.doc).toLowerCase())):D.length===1?D[0]:null;
  if(!d) return {error:`${s.title} has ${D.length} PDFs; say which with doc.`,docs:D.map(o=>({doc:o.doc,title:o.title||undefined}))};
  const m=/^\s*(\d{1,4})\s*(?:[-–]\s*(\d{1,4}))?\s*$/.exec(String(x.page)); if(!m) return {error:'page is a printed page number, or a range like 48-49.'};
  const a=+m[1], b=m[2]?+m[2]:a; if(b<a||b-a+1>TU_PDF_MAXP) return {error:`At most ${TU_PDF_MAXP} pages at a time, first to last.`};
  await tuPdfLoad(); const key=tuPdfKey(d.file);
  if(!tuPdf.have.has(key)) return {source:s.id,doc:d.doc||undefined,file:d.file,opened:false,note:`The player hasn't added ${d.file} (Settings › Tutor › Study notes › Add PDFs…), so fretmap can't open the page. Work from the notes, and you may mention they can add it.`};
  let P; try{ P=await tuPdfOpen(key); }catch(e){ return {error:`fretmap couldn't open ${d.file}: ${e.message||e}`}; }
  const pages=[], images=[];
  for(let n=a;n<=b;n++){ const pi=n+d.offset; if(pi<1||pi>P.pages){ pages.push({page:n,error:`not in the PDF (it has ${P.pages} pages)`}); continue; }
    const t=await P.text(pi), pic=x.as==='image'||t.replace(/\s/g,'').length<80, o={page:n,pdf_page:pi};
    if(t.replace(/\s/g,'').length>=80) o.text=t.slice(0,TU_PDF_TXT)+(t.length>TU_PDF_TXT?' …':'');
    if(pic){ try{ images.push({page:n,data:await P.image(pi)}); o.image=`attached after this as a picture (${images.length})`; }catch(e){ o.image_error=String(e.message||e); } }
    pages.push(o); }
  return {source:s.id,book:s.title,doc:d.title||d.doc||undefined,file:d.file,pages,
    about:'Pages of the player\'s own copy, opened for them. Use them to check details or to show an exercise exactly; explain in your own words with the page, and quote no more than a short phrase. Text from a PDF loses notation, tab and diagrams: ask again with as "image" to see them.',
    _images:images.length?images:undefined}; }
function tuSNHTML(){ // Settings › Tutor › Study notes
  const S=tuSN.src.filter(s=>!s.builtin), L=S.reduce((n,s)=>n+tuSNLines(s).length,0), m=S.reduce((n,s)=>n+tuSNLines(s).filter(x=>tuSN.vec.has(x.k)).length,0);
  if(!tuSN.loaded) tuSNLoad().then(()=>{ if(tuSN.src.length>1) tuVShow(); }); if(!tuPdf.loaded) tuPdfLoad().then(()=>{ if(tuPdf.have.size) tuVShow(); });
  const pdfs=s=>{ const D=s.pdf||[]; if(!D.length) return ''; const got=D.filter(d=>tuPdf.have.has(tuPdfKey(d.file)));
    return `<br><span class="hint">PDF${D.length>1?'s':''}: ${D.map(d=>`${esc(d.doc||d.file)} ${tuPdf.have.has(tuPdfKey(d.file))?'✓':'not added'}`).join(', ')}</span>${got.length?` <button class="btn sm" data-tu="snpdfrm" data-s="${esc(s.id)}" data-tip="Remove ${got.length>1?'these PDFs':'this PDF'} from this browser. Your file${got.length>1?'s stay':' stays'} where ${got.length>1?'they are':'it is'}.">Remove PDF${got.length>1?'s':''}</button>`:''}`; };
  const rows=S.map((s,i)=>`<li><b>${esc(s.title)}</b>${s.author?` · ${esc(s.author)}`:''} <span class="hint">· ${s.topics.length} topics, ${tuSNLines(s).length} lines</span> <button class="btn sm" data-tu="snrm" data-s="${esc(s.id)}" data-tip="Remove these notes from this browser. Your file stays where it is.">Remove</button>${pdfs(s)}</li>`).join('')
    +`<li><b>${esc(TU_SN_GT.title)}</b> <span class="hint">· always here</span>${pdfs(TU_SN_GT)}</li>`;
  const vec=!S.length?'':saved.tuVec?` ${m} of ${L} lines can be found by meaning${tuSN.busy?' (indexing…)':''}.`:' Turn on Search by meaning below to also find them by meaning.';
  const body=`<p class="hint">Notes from the books and courses you study, one JSON file each, in fretmap’s notes format. The tutor looks them up when a question touches them, and before it suggests exercises or how to practice. Add the PDFs the notes name and it can open a page of your own copy when the notes aren’t enough. Notes and PDFs are kept only in this browser, never in Gist sync, a backup or the repo.${vec}</p>
    ${S.length?`<ul class="tu-hist">${rows}</ul>`:''}${tuSN.msg?`<p class="hint" role="status">${esc(tuSN.msg)}</p>`:''}${tuSN.err?`<p class="tu-err" role="alert">${esc(tuSN.err)}</p>`:''}
    <div class="tu-acts"><button class="btn" data-tu="snadd" data-tip="Pick one or more notes files (.json) on this computer. A file with the same source id replaces the old one.">Add notes files…</button>
      <button class="btn" data-tu="snpdf" data-tip="Pick the PDFs your notes name (the GT-1000 manuals too). fretmap keeps a copy in this browser, so the tutor can open a page when it needs to.">Add PDFs…</button></div>`;
  return fold('tusn',`Study notes <span class="hint">· ${S.length?`${S.length} source${S.length===1?'':'s'}`:'none'}</span>`,body);
}
