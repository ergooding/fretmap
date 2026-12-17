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
  return {id,title:String(s.title).slice(0,200),author:String(s.author||'').slice(0,200),kind:String(s.kind||'book').slice(0,40),about:String(s.about||'').slice(0,1500),topics};
}
const tuSNLines=s=>s.topics.flatMap(t=>t.lines.map((l,i)=>({k:`${t.id}#${i}`,t,l})));
const tuSNVecText=(t,l)=>`${t.title}: ${l}`;
async function tuSNLoad(){ // the notes kept in this browser, and their vectors for the recall model
  if(tuSN.loaded) return tuSN.loaded;
  tuSN.loaded=(async()=>{ try{ const all=await tuSNDb('readonly',s=>s.getAll());
    (all||[]).forEach(r=>{ try{ const s=tuSNParse(r.file); s.added=r.added; if(!tuSN.src.some(x=>x.id===s.id)) tuSN.src.push(s);
      if(r.vec&&r.vec.m===TU_VMODEL&&r.vec.v) tuSNLines(s).forEach((x,i)=>{ if(r.vec.v[i]) tuSN.vec.set(x.k,r.vec.v[i]); }); }catch(e){} });
    tuSN.src.sort((a,b)=>a.title.localeCompare(b.title)); }catch(e){} })();
  return tuSN.loaded;
}
async function tuSNAdd(o,file){ // one parsed file in: replaces a source with the same id
  const s=tuSNParse(o); s.added=Date.now(); await tuSNLoad();
  tuSN.src=tuSN.src.filter(x=>x.id!==s.id); [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(s.id+'/')) tuSN.vec.delete(k); });
  tuSN.src.push(s); tuSN.src.sort((a,b)=>a.title.localeCompare(b.title));
  try{ await tuSNDb('readwrite',st0=>st0.put({id:s.id,file:o,added:s.added,name:file||''})); }catch(e){ tuSN.err='This browser wouldn’t keep the notes; they’re here until the page closes.'; }
  setTimeout(tuSNEmbed,0); return s;
}
async function tuSNRemove(id){ await tuSNLoad(); tuSN.src=tuSN.src.filter(x=>x.id!==id); [...tuSN.vec.keys()].forEach(k=>{ if(k.startsWith(id+'/')) tuSN.vec.delete(k); });
  try{ await tuSNDb('readwrite',s=>s.delete(id)); }catch(e){} }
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
        if(r){ r.vec={m:TU_VMODEL,v:L.map(x=>tuSN.vec.get(x.k))}; await tuSNDb('readwrite',st0=>st0.put(r)); } }catch(e){} }
  }catch(e){ tuSN.err=`Couldn’t load the model: ${e.message||e}. Study notes still match words.`; }
  tuSN.busy=false; tuVShow();
}
async function tuSNVecClear(){ tuSN.vec.clear(); try{ const all=await tuSNDb('readonly',s=>s.getAll()); if(all&&all.length) await tuSNDb('readwrite',s=>{all.forEach(r=>{delete r.vec; s.put(r);});}); }catch(e){} }
async function tuStudy(x){ // study_notes: the list of sources, one source's topics, one whole topic, or the lines that match a search
  x=x||{}; await tuSNLoad();
  const list=()=>tuSN.src.map(s=>({source:s.id,title:s.title,author:s.author||undefined,kind:s.kind,topics:s.topics.length}));
  const SRC='Notes fretmap keeps for the player, written in their own words from the books and courses they study (not the books themselves): build on how their sources teach it and cite source and page or lesson; don\'t quote them as the author\'s words. Where a note\'s theory disagrees with check_theory, fretmap\'s check wins.';
  if(!tuSN.src.length) return {sources:[],note:'The player hasn\'t added any study notes (Settings › Tutor › Study notes). Answer from general knowledge and don\'t claim it comes from their books.'};
  const byId=id=>tuSN.src.find(s=>s.id===String(id||'').toLowerCase());
  if(x.topic){ const id=String(x.topic).toLowerCase(), hit=tuSN.src.flatMap(s=>s.topics.map(t=>({s,t}))).find(o=>o.t.id===id);
    if(!hit) return {error:`No study-notes topic ${String(x.topic).slice(0,80)}.`,sources:list()};
    return {source:hit.s.id,book:hit.s.title,author:hit.s.author||undefined,topic:hit.t.id,title:hit.t.title,about:SRC,text:hit.t.lines.join('\n')}; }
  const only=x.source?byId(x.source):null; if(x.source&&!only) return {error:`No study notes called ${String(x.source).slice(0,80)}.`,sources:list()};
  const words=[...new Set(String(x.search||'').toLowerCase().match(/[a-z0-9#♭♯]+/g)||[])].filter(w=>w.length>1&&!TU_STOP.has(w));
  if(only&&!words.length) return {source:only.id,title:only.title,author:only.author||undefined,kind:only.kind,about:only.about||undefined,topics:only.topics.map(t=>({topic:t.id,title:t.title,lines:t.lines.length}))};
  if(!words.length) return {sources:list(),about:'Search with words or a question, give a source for its topics, or a topic for all of it.'};
  let qv=null; if(saved.tuVec&&tuSN.vec.size){ try{ const f=await tuVEmbedFn(); qv=(await f([String(x.search)]))[0]||null; }catch(e){} }
  const toks=s=>new Set(s.toLowerCase().match(/[a-z0-9#♭♯]+/g)||[]);
  const has=(T,w)=>T.has(w)||(w.length>3&&[...T].some(k=>k.startsWith(w)||(k.length>3&&w.startsWith(k))));
  const hits=[]; (only?[only]:tuSN.src).forEach(s=>s.topics.forEach(t=>{ const head=toks(t.title+' '+t.tags);
    t.lines.forEach((l,i)=>{ const T=toks(l), n=words.filter(w=>has(T,w)).length, hn=words.filter(w=>has(head,w)).length, v=qv&&tuSN.vec.get(`${t.id}#${i}`);
      const cos=v?v.reduce((a,b,j)=>a+b*qv[j],0):0, sem=cos>=TU_VMIN?cos:0; if(!n&&!sem) return; // words: matched share of the query, a little for the topic's title and tags
      hits.push({s,t,i,l,sc:(n+hn*0.25)/words.length+sem*1.5}); }); }));
  if(!hits.length) return {found:0,sources:list(),note:`Nothing in the study notes matches "${String(x.search).slice(0,80)}". Say it isn't in their notes rather than guess, or look at a source's topics.`};
  hits.sort((a,b)=>b.sc-a.sc); const top=hits.slice(0,12), ids=[...new Set(top.map(h=>h.t.id))];
  return {found:hits.length,about:SRC,by:qv?'words and meaning':'words',lines:top.map(h=>`[${h.t.id}] (${h.s.title}) ${h.l}`),
    more:hits.length>top.length?`${hits.length-top.length} more lines match; ask for a whole topic (${ids.slice(0,6).join(', ')}) for all of it.`:undefined};
}
function tuSNHTML(){ // Settings › Tutor › Study notes
  const S=tuSN.src, L=S.reduce((n,s)=>n+tuSNLines(s).length,0), m=S.reduce((n,s)=>n+tuSNLines(s).filter(x=>tuSN.vec.has(x.k)).length,0);
  if(!tuSN.loaded) tuSNLoad().then(()=>{ if(tuSN.src.length) tuVShow(); });
  const rows=S.map((s,i)=>`<li><b>${esc(s.title)}</b>${s.author?` · ${esc(s.author)}`:''} <span class="hint">· ${s.topics.length} topics, ${tuSNLines(s).length} lines</span> <button class="btn sm" data-tu="snrm" data-i="${i}" data-tip="Remove these notes from this browser. Your file stays where it is.">Remove</button></li>`).join('');
  const vec=!S.length?'':saved.tuVec?` ${m} of ${L} lines can be found by meaning${tuSN.busy?' (indexing…)':''}.`:' Turn on Search by meaning below to also find them by meaning.';
  const body=`<p class="hint">Notes from the books and courses you study, one JSON file each, in fretmap’s notes format. The tutor looks them up when a question touches them. They’re kept only in this browser, never in Gist sync, a backup or the repo.${vec}</p>
    ${S.length?`<ul class="tu-hist">${rows}</ul>`:''}${tuSN.msg?`<p class="hint" role="status">${esc(tuSN.msg)}</p>`:''}${tuSN.err?`<p class="tu-err" role="alert">${esc(tuSN.err)}</p>`:''}
    <div class="tu-acts"><button class="btn" data-tu="snadd" data-tip="Pick one or more notes files (.json) on this computer. A file with the same source id replaces the old one.">Add notes files…</button></div>`;
  return fold('tusn',`Study notes <span class="hint">· ${S.length?`${S.length} source${S.length===1?'':'s'}`:'none'}</span>`,body);
}
