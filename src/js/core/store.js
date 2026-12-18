// ---------- the store on this computer ----------
// Evan, 2026-12-17 (plan https://claude.ai/artifact/PvLpc6fUegEAp31xFcRiGc): fretmap held so much from visit to visit that he wanted it
// kept on his computer, not per browser address. When the page comes from serve.js (http://localhost or 127.0.0.1) and its /api
// answers, the data folder (serve.js: Documents/fretmap-data) is the store of record and the browser a cache:
// - localStorage (every key starting "fret"): read from the folder before anything else runs (one synchronous request, so the
//   page starts with the folder's settings, log and tutor memory), then each write goes to the folder too.
// - IndexedDB (STO_DBS: Guitar Pro files, takes, study notes, books' texts, vectors): each put, delete and clear goes to the folder;
//   a little after start the two are compared: records only here go up, records only there come down (then one reload).
// A write the folder didn't get (serve.js stopped) is remembered in STO_DIRTY and sent at the next start, so it wins.
// Anywhere else (GitHub Pages, a file:// page, no serve.js) nothing here runs and the browser keeps everything, as before.
// Back up everything / Restore (Settings › Sync and storage) carry all of it in one file between addresses, with or without the store.
const STO_DBS={'fretmap-gp':{files:'id'},'fretmap-takes':{meta:'id',audio:'id'},'fretmap-tutor-notes':{n:'id'},'fretmap-tutor-pdfs':{p:'key'},'fretmap-tutor-vec':{v:'id'}};
const STO_SECRET=['fret-claude-key','fret-gist-token'], STO_DIRTY='_fretmap-dirty', STO_BACKUP='fretmap-backup-1';
const sto={on:false,dir:'',mute:0,seq:{},t:{},q:Promise.resolve(),err:'',got:0};
const stoKey=k=>typeof k==='string'&&/^fret/.test(k);
function stoDirty(){ try{ const o=JSON.parse(localStorage.getItem(STO_DIRTY)||'{}'); return {ls:o.ls||{},idb:o.idb||{}}; }catch(e){ return {ls:{},idb:{}}; } }
function stoMark(kind,id,op){ const d=stoDirty(); if(op) d[kind][id]=op; else delete d[kind][id]; try{ localStorage.setItem(STO_DIRTY,JSON.stringify(d)); }catch(e){} }
function stoQ(f){ const p=sto.q.then(f).catch(e=>{ sto.err=e.message; }); sto.q=p; return p; } // the folder's writes, one at a time, in order
async function stoReq(method,url,body){
  const r=await fetch(url,{method,body,headers:body instanceof Uint8Array?{'Content-Type':'application/octet-stream'}:undefined});
  if(!r.ok) throw new Error(`the data folder refused ${method} (${r.status})`); return r;
}
// ---- localStorage
function stoBoot(){
  const W=window;
  if(W.__fretStoreOff||location.protocol!=='http:'||!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  if(/jsdom/i.test(navigator.userAgent)&&!W.__fretStoreTest) return; // a test page never touches a real data folder
  let r; try{ const x=new XMLHttpRequest(); x.open('GET','/api/kv',false); x.send(); if(x.status!==200) return; r=JSON.parse(x.responseText); }catch(e){ return; }
  if(!r||r.app!=='fretmap'||!r.kv) return;
  sto.on=true; sto.dir=r.dir||'';
  const d=stoDirty();
  for(const [k,v] of Object.entries(r.kv)) if(stoKey(k)&&!d.ls[k]) try{ localStorage.setItem(k,v); }catch(e){}
  const mine=[]; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(stoKey(k)) mine.push(k); }
  mine.forEach(k=>{ if(d.ls[k]||!(k in r.kv)) stoLsPush(k); }); // written while the folder was away, or from before it
  Object.keys(d.ls).forEach(k=>{ if(localStorage.getItem(k)===null) stoLsPush(k); });
  stoPatch(); addEventListener('pagehide',stoFlush);
  setTimeout(()=>stoSync(),1200);
}
function stoLsPush(k){ const v=localStorage.getItem(k); sto.seq[k]=(sto.seq[k]||0)+1; stoMark('ls',k,v===null?'del':'put');
  clearTimeout(sto.t[k]); sto.t[k]=setTimeout(()=>stoLsSend(k),400); }
function stoLsSend(k){ delete sto.t[k]; const n=sto.seq[k], v=localStorage.getItem(k);
  return stoQ(async()=>{ await stoReq(v===null?'DELETE':'PUT','/api/kv/'+encodeURIComponent(k),v===null?undefined:v); if(sto.seq[k]===n) stoMark('ls',k,null); }); }
function stoFlush(){ Object.keys(sto.t).forEach(k=>{ clearTimeout(sto.t[k]); stoLsSend(k); }); } // leaving: send what's waiting (what doesn't make it is sent next time)
async function stoIdle(){ stoFlush(); let q; do{ q=sto.q; await q; }while(q!==sto.q); }
// ---- IndexedDB
function stoPatch(){
  const S=Storage.prototype, set=S.setItem, rem=S.removeItem;
  S.setItem=function(k,v){ set.call(this,k,v); if(this===localStorage&&stoKey(k)) stoLsPush(k); };
  S.removeItem=function(k){ rem.call(this,k); if(this===localStorage&&stoKey(k)) stoLsPush(k); };
  if(!window.IDBObjectStore) return;
  const O=IDBObjectStore.prototype, put=O.put, add=O.add, del=O.delete, clr=O.clear;
  O.put=function(v,k){ const r=put.apply(this,arguments); stoHook(this,r,'put',v,k); return r; };
  O.add=function(v,k){ const r=add.apply(this,arguments); stoHook(this,r,'put',v,k); return r; };
  O.delete=function(k){ const r=del.apply(this,arguments); stoHook(this,r,'del',undefined,k); return r; };
  O.clear=function(){ const r=clr.apply(this,arguments); stoHook(this,r,'clear'); return r; };
}
const stoPath=(v,kp)=>String(kp).split('.').reduce((o,p)=>o==null?o:o[p],v);
function stoHook(os,req,op,v,k){
  if(sto.mute) return; let db; try{ db=os.transaction.db.name; }catch(e){ return; } const s=os.name; if(!STO_DBS[db]) return;
  if(op==='clear'){ req.addEventListener('success',()=>stoQ(()=>stoReq('DELETE',`/api/idb/${db}/${s}`))); return; }
  const key=op==='del'?k:os.keyPath?stoPath(v,os.keyPath):k; if(key==null||typeof key==='object'&&!Array.isArray(key)&&!(key instanceof Date)) return;
  const kj=JSON.stringify(key), id=`${db}|${s}|${kj}`, n=sto.seq[id]=(sto.seq[id]||0)+1;
  const val=op==='put'?(window.structuredClone?structuredClone(v):v):null; stoMark('idb',id,op);
  req.addEventListener('success',()=>stoQ(async()=>{
    const url=`/api/idb/${db}/${s}/${encodeURIComponent(kj)}`;
    if(op==='put') await stoReq('PUT',url,await stoPack(val)); else await stoReq('DELETE',url);
    if(sto.seq[id]===n) stoMark('idb',id,null); }));
}
function stoOpen(db){ return new Promise((res,rej)=>{ const q=indexedDB.open(db);
  q.onupgradeneeded=()=>{ const d=q.result; for(const [s,kp] of Object.entries(STO_DBS[db])) if(!d.objectStoreNames.contains(s)) d.createObjectStore(s,{keyPath:kp}); };
  q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error); }); }
function stoTx(db,s,mode,f){ return stoOpen(db).then(d=>new Promise((res,rej)=>{ if(!d.objectStoreNames.contains(s)){ d.close(); return res(undefined); }
  const tx=d.transaction(s,mode); let r; try{ r=f(tx.objectStore(s)); }catch(e){ d.close(); return rej(e); }
  tx.oncomplete=()=>{ d.close(); res(r&&typeof r==='object'&&'readyState' in r?r.result:r); }; tx.onerror=tx.onabort=()=>{ d.close(); rej(tx.error); }; })); }
async function stoSync(){ // compare each store with the folder's copy; what only one side has goes to the other
  let got=0;
  for(const [db,stores] of Object.entries(STO_DBS)) for(const s of Object.keys(stores)){
    let list; try{ list=await (await stoReq('GET',`/api/idb/${db}/${s}`)).json(); }catch(e){ sto.err=e.message; continue; }
    const keys=await stoTx(db,s,'readonly',o=>o.getAllKeys()).catch(()=>[])||[], dirty=stoDirty().idb;
    const here=new Set(keys.map(k=>JSON.stringify(k))), there=new Set(list.map(x=>x.k));
    for(const k of keys){ const kj=JSON.stringify(k), id=`${db}|${s}|${kj}`; if(there.has(kj)&&dirty[id]!=='put') continue;
      const v=await stoTx(db,s,'readonly',o=>o.get(k)); if(v===undefined) continue;
      await stoQ(async()=>{ await stoReq('PUT',`/api/idb/${db}/${s}/${encodeURIComponent(kj)}`,await stoPack(v)); stoMark('idb',id,null); }); }
    for(const x of list){ if(here.has(x.k)) continue; const id=`${db}|${s}|${x.k}`;
      if(dirty[id]==='del'){ await stoQ(async()=>{ await stoReq('DELETE',`/api/idb/${db}/${s}/${encodeURIComponent(x.k)}`); stoMark('idb',id,null); }); continue; }
      try{ const v=stoUnpack(await (await stoReq('GET',`/api/idb/${db}/${s}/${encodeURIComponent(x.k)}`)).arrayBuffer()).v;
        await stoTx(db,s,'readwrite',o=>{ sto.mute++; try{ o.put(v); }finally{ sto.mute--; } }); got++; }catch(e){ sto.err=e.message; } }
  }
  await stoIdle(); sto.got=got;
  // records came down from the folder (a new browser, or after a restore elsewhere): start again so every part reads them
  if(got&&!sessionStorage.getItem('_fretmap-reloaded')){ sessionStorage.setItem('_fretmap-reloaded','1'); (window.__fretStoreReload||(()=>location.reload()))(); }
  else if(!got) sessionStorage.removeItem('_fretmap-reloaded');
  return got;
}
// ---- one record as bytes: "FMR1", the header's length, the header (JSON), then the binary parts it points to
const stoTag=v=>Object.prototype.toString.call(v).slice(8,-1);
async function stoEnc(v,bins){
  if(v===undefined) return {$fm:'u'}; if(v===null||typeof v==='boolean'||typeof v==='string') return v;
  if(typeof v==='number') return Number.isFinite(v)?v:{$fm:'num',v:String(v)};
  if(typeof v==='bigint') return {$fm:'big',v:String(v)};
  const t=stoTag(v);
  if(t==='ArrayBuffer'){ bins.push(new Uint8Array(v)); return {$fm:'ab',i:bins.length-1}; }
  if(ArrayBuffer.isView(v)){ bins.push(new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice()); return {$fm:'ta',c:t,i:bins.length-1}; }
  if(t==='Blob'||t==='File'){ const b=v.arrayBuffer?await v.arrayBuffer():await new Response(v).arrayBuffer(); bins.push(new Uint8Array(b)); return {$fm:'blob',type:v.type,name:t==='File'?v.name:undefined,i:bins.length-1}; }
  if(t==='Date') return {$fm:'date',v:v.getTime()};
  if(t==='Map'){ const a=[]; for(const [k,x] of v) a.push([await stoEnc(k,bins),await stoEnc(x,bins)]); return {$fm:'map',v:a}; }
  if(t==='Set'){ const a=[]; for(const x of v) a.push(await stoEnc(x,bins)); return {$fm:'set',v:a}; }
  if(Array.isArray(v)){ const a=[]; for(const x of v) a.push(await stoEnc(x,bins)); return a; }
  const o={}; for(const k of Object.keys(v)){ if(v[k]!==undefined) o[k]=await stoEnc(v[k],bins); } return o;
}
function stoDec(j,bins){
  if(j===null||typeof j!=='object') return j;
  if(Array.isArray(j)) return j.map(x=>stoDec(x,bins));
  if(typeof j.$fm==='string') switch(j.$fm){
    case 'u': return undefined; case 'num': return Number(j.v); case 'big': return BigInt(j.v);
    case 'ab': return bins[j.i];
    case 'ta': return j.c==='DataView'?new DataView(bins[j.i]):new window[j.c](bins[j.i]);
    case 'blob': return j.name!==undefined&&window.File?new File([bins[j.i]],j.name,{type:j.type}):new Blob([bins[j.i]],{type:j.type});
    case 'date': return new Date(j.v);
    case 'map': return new Map(j.v.map(([k,x])=>[stoDec(k,bins),stoDec(x,bins)]));
    case 'set': return new Set(j.v.map(x=>stoDec(x,bins)));
  }
  const o={}; for(const k of Object.keys(j)) o[k]=stoDec(j[k],bins); return o;
}
function stoParts(head,bins){ const h=new TextEncoder().encode(JSON.stringify({...head,b:bins.map(b=>b.byteLength)})), pre=new Uint8Array(8);
  pre.set([70,77,82,49]); new DataView(pre.buffer).setUint32(4,h.length); return [pre,h,...bins]; }
function stoJoin(parts){ const out=new Uint8Array(parts.reduce((a,p)=>a+p.byteLength,0)); let o=0; parts.forEach(p=>{ out.set(p,o); o+=p.byteLength; }); return out; }
async function stoPack(v){ const bins=[], j=await stoEnc(v,bins); return stoJoin(stoParts({v:j},bins)); }
function stoRead(buf){ // → {head, bins} (each bin its own ArrayBuffer)
  const u=new Uint8Array(buf); if(u.length<8||u[0]!==70||u[1]!==77||u[2]!==82||u[3]!==49) throw new Error('not a fretmap file');
  const n=new DataView(u.buffer,u.byteOffset,8).getUint32(4), head=JSON.parse(new TextDecoder().decode(u.subarray(8,8+n)));
  let o=8+n; const bins=(head.b||[]).map(len=>{ const b=u.slice(o,o+len).buffer; o+=len; return b; }); return {head,bins};
}
function stoUnpack(buf){ const {head,bins}=stoRead(buf); return {v:stoDec(head.v,bins)}; }
// ---- Back up everything / Restore: localStorage and every STO_DBS store in one file
async function stoDump(secrets){ // → the file's parts (Uint8Arrays)
  const ls={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(stoKey(k)&&(secrets||!STO_SECRET.includes(k))) ls[k]=localStorage.getItem(k); }
  const recs=[], bins=[];
  for(const [db,stores] of Object.entries(STO_DBS)) for(const s of Object.keys(stores)){
    const keys=await stoTx(db,s,'readonly',o=>o.getAllKeys()).catch(()=>[])||[];
    for(const k of keys){ const v=await stoTx(db,s,'readonly',o=>o.get(k)); if(v===undefined) continue; bins.push(await stoPack(v)); recs.push({db,s,k:JSON.stringify(k)}); } }
  return stoParts({format:STO_BACKUP,at:Date.now(),ls,recs},bins);
}
// What a backup holds, by store, in words (Restore's progress and summary)
const STO_WHAT={'fretmap-gp/files':'Guitar Pro files','fretmap-takes/meta':'takes','fretmap-takes/audio':'takes’ audio','fretmap-tutor-notes/n':'study notes',
  'fretmap-tutor-pdfs/p':'books','fretmap-tutor-vec/v':'the tutor’s search index'};
const stoMB=x=>x>=1048576?`${(x/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(x/1024))} KB`;
const stoBlobBuf=b=>b.arrayBuffer?b.arrayBuffer():new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(r.error); r.readAsArrayBuffer(b); });
async function stoBytes(src,a,b){ // bytes a..b of a backup: a File/Blob is read a piece at a time, so a big file never sits in memory whole
  return new Uint8Array(typeof Blob!=='undefined'&&src instanceof Blob?await stoBlobBuf(src.slice(a,b)):src.slice(a,b)); }
async function stoBackupHead(src){ // → {head, n, size}: checks the whole file is there before anything is replaced
  const size=src.size!==undefined?src.size:src.byteLength, pre=await stoBytes(src,0,8);
  if(pre.length<8||pre[0]!==70||pre[1]!==77||pre[2]!==82||pre[3]!==49) throw new Error('this isn’t a fretmap backup file');
  const n=new DataView(pre.buffer,pre.byteOffset,8).getUint32(4); if(8+n>size) throw new Error(`the file is cut short (${stoMB(size)})`);
  let head; try{ head=JSON.parse(new TextDecoder().decode(await stoBytes(src,8,8+n))); }catch(e){ throw new Error('the file’s list of contents is damaged'); }
  if(head.format!==STO_BACKUP) throw new Error('this isn’t a fretmap backup file');
  const lens=head.b||[], recs=head.recs||[]; if(lens.length!==recs.length||!head.ls) throw new Error('the file’s list of contents is damaged');
  const end=lens.reduce((a,x)=>a+x,8+n); if(end>size) throw new Error(`the file is cut short: ${stoMB(size)} of ${stoMB(end)}`);
  return {head,n,size};
}
function stoCounts(head){ // what the file holds: {settings, key, token, 'Guitar Pro files':n, takes:n, …}
  const c={settings:Object.keys(head.ls).length,key:'fret-claude-key' in head.ls,token:'fret-gist-token' in head.ls};
  (head.recs||[]).forEach(r=>{ const w=STO_WHAT[r.db+'/'+r.s]; if(w) c[w]=(c[w]||0)+1; }); return c;
}
async function stoRestore(src,prog){ // replaces what this address keeps (and the folder's copy) with the file's; the key and token stay unless the file has them
  // src: the backup File (or an ArrayBuffer). prog({what,i,n,done,size}) is told as each record goes in (and reaches the folder).
  prog=prog||(()=>{});
  const {head,n,size}=await stoBackupHead(src); // nothing is touched until the file checks out
  if(sto.on){ await stoIdle(); sto.err=''; }
  try{ return await stoRestoreAll(src,head,n,size,prog); }catch(e){ e.partway=true; throw e; } // from here on, a failure leaves a part restored
}
async function stoRestoreAll(src,head,n,size,prog){
  const gone=[]; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(stoKey(k)&&!STO_SECRET.includes(k)&&!(k in head.ls)) gone.push(k); }
  gone.forEach(k=>localStorage.removeItem(k)); for(const [k,v] of Object.entries(head.ls)) localStorage.setItem(k,v);
  prog({what:'settings',i:0,n:head.recs.length,done:8+n,size});
  for(const [db,stores] of Object.entries(STO_DBS)) for(const s of Object.keys(stores)) await stoTx(db,s,'readwrite',o=>{ o.clear(); });
  let o=8+n;
  for(let i=0;i<head.recs.length;i++){ const r=head.recs[i], len=head.b[i], what=STO_WHAT[r.db+'/'+r.s]||'other';
    prog({what,i,n:head.recs.length,done:o,size});
    if(STO_DBS[r.db]&&STO_DBS[r.db][r.s]){ const part=await stoBytes(src,o,o+len), v=stoUnpack(part.buffer).v;
      await stoTx(r.db,r.s,'readwrite',x=>{ x.put(v); });
      if(sto.on){ await stoIdle(); if(sto.err) throw new Error(`the data folder didn’t take ${what}: ${sto.err}`); } } // one at a time, so the progress is real
    o+=len; }
  if(sto.on) await stoIdle();
  prog({what:'done',i:head.recs.length,n:head.recs.length,done:size,size});
  return {keys:Object.keys(head.ls).length,recs:head.recs.length,at:head.at,counts:stoCounts(head),size};
}
stoBoot();
if(window.__fretStoreTest!==undefined) window.__fretStore={save:()=>save(),saved:()=>saved,sto,stoDirty,stoIdle,stoSync,stoDump,stoRestore,stoRead,stoCounts,idbDo,lsPut,lsDel}; // tests/store.js
