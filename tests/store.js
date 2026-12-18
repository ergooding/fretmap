// The store on this computer (src/js/core/store.js and serve.js's /api): a real serve.js on a spare port with its own data folder,
// and pages at its address in jsdom, each with its own browser storage (localStorage, fake IndexedDB).
// 1. /api: only this page's Host and Origin; settings, log and secrets as files; IndexedDB records; daily backups.
// 2. a page writes: settings, a Guitar Pro file and a take reach the folder; a deleted take leaves it.
// 3. a new browser at the same address starts with the folder's settings and gets the records (then starts again once).
// 4. a write while the server is down is remembered and wins at the next start.
// 5. Back up everything / Restore: one file carries it all; the key only when asked; restore replaces.
// 5b. Restore from the Settings card: the picked file isn't lost when the card re-renders (Evan 2026-12-18: nothing happened);
//     a big backup is read a piece at a time with progress, the folder gets every record, a cut-short file changes nothing.
// 6. anywhere else (GitHub Pages, a page with no store) nothing is fetched and nothing breaks.
const {JSDOM}=require('jsdom'), fs=require('fs'), path=require('path'), os=require('os'), http=require('http'), {spawn}=require('child_process');
const FIDB=require('fake-indexeddb');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let bad=0; const ok=(c,k,m)=>{ if(!c){ bad++; console.log('FAIL',k,m===undefined?'':m); } };
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const OS=FIDB.IDBObjectStore.prototype, ORIG={put:OS.put,add:OS.add,delete:OS.delete,clear:OS.clear};
const SP={}; // Storage.prototype per window is its own, so nothing to put back there
const data=fs.mkdtempSync(path.join(os.tmpdir(),'fretmap-data-')), port=9000+Math.floor(Math.random()*900), base=`http://127.0.0.1:${port}`;
let srv;
const start=()=>new Promise(r=>{ srv=spawn(process.execPath,[path.join(__dirname,'..','serve.js'),String(port)],{stdio:'pipe',env:{...process.env,FRETMAP_DATA:data,FRETMAP_LIBRARY:''}});
  srv.stdout.once('data',()=>r()); setTimeout(r,3000); });
const stop=()=>new Promise(r=>{ srv.once('exit',r); srv.kill(); });
const raw=(method,p,{host,origin,body}={})=>new Promise(r=>{ const q=http.request({host:'127.0.0.1',port,path:p,method,headers:{Host:host||`127.0.0.1:${port}`,...(origin?{Origin:origin}:{})}},res=>{
  const c=[]; res.on('data',x=>c.push(x)); res.on('end',()=>r({code:res.statusCode,body:Buffer.concat(c)})); }); q.on('error',e=>r({code:0,err:e.message})); if(body) q.write(body); q.end(); });
function page(url,{store=true,idb}={}){
  const errs=[], calls=[]; Object.assign(OS,ORIG);
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url,beforeParse(w){
    w.__fretStoreTest=store; w.TextEncoder=TextEncoder; w.TextDecoder=TextDecoder; w.__fretStoreReload=()=>{ w.__reloads=(w.__reloads||0)+1; };
    w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}});
    const node=()=>({connect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {currentTime:0,state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,resume(){}}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    w.indexedDB=idb||new FIDB.IDBFactory(); w.IDBObjectStore=FIDB.IDBObjectStore; w.IDBKeyRange=FIDB.IDBKeyRange;
    w.fetch=(u,o={})=>{ const full=new URL(String(u),url).href; calls.push(full);
      if(!full.startsWith(base)) return Promise.reject(new Error('offline in tests'));
      return fetch(full,{...o,headers:{...(o.headers||{}),Origin:base}}); };
    w.addEventListener('error',e=>errs.push(e.message));
  }});
  return {dom,w:dom.window,errs,calls};
}
const S=w=>w.__fretStore;
const idbGet=(w,db,s,k)=>new Promise((res,rej)=>{ const q=w.indexedDB.open(db); q.onsuccess=()=>{ const d=q.result; if(!d.objectStoreNames.contains(s)){ d.close(); return res(undefined); } const r=d.transaction(s).objectStore(s).get(k); r.onsuccess=()=>{ d.close(); res(r.result); }; r.onerror=()=>rej(r.error); }; q.onerror=()=>rej(q.error); });
const lsPut=(w,meta,bytes)=>S(w).lsPut(meta,bytes);
const file=f=>path.join(data,f), readJ=f=>{ try{ return JSON.parse(fs.readFileSync(file(f),'utf8')); }catch(e){ return null; } };
(async()=>{
  await start();
  // 1. /api
  const k0=await raw('GET','/api/kv'); const K0=JSON.parse(k0.body); ok(k0.code===200&&K0.app==='fretmap'&&K0.dir===data&&!Object.keys(K0.kv).length,'api: an empty folder',k0.body.toString());
  ok((await raw('GET','/api/kv',{host:'evil.example:'+port})).code===403,'api: another Host is refused (no DNS rebinding)');
  ok((await raw('PUT','/api/kv/fret-iv-v1',{origin:'https://evil.example',body:'{}'})).code===403,'api: another page’s Origin is refused');
  ok((await raw('PUT','/api/kv/bad%20name',{body:'x'})).code===400,'api: only fretmap’s own names');
  ok((await raw('PUT','/api/kv/fret-claude-key',{origin:base,body:'sk-test'})).code===200&&readJ('secrets.json')['fret-claude-key']==='sk-test','api: the key goes to secrets.json');
  await raw('DELETE','/api/kv/fret-claude-key',{origin:base}); ok(!('fret-claude-key' in readJ('secrets.json')),'api: and comes out again');
  await raw('PUT','/api/kv/fret-log-v1',{origin:base,body:'{"v":1}'}); await raw('PUT','/api/kv/fret-log-v1',{origin:base,body:'{"v":2}'});
  const day=new Date().toISOString().slice(0,10);
  ok(readJ('log.json').v===2&&readJ(`backups/${day}/log.json`).v===1,'api: log.json, and the day’s first version kept in backups/');
  await raw('PUT',`/api/idb/fretmap-gp/files/${encodeURIComponent('"a/b"')}`,{origin:base,body:Buffer.from('FMR1-ish')});
  const L1=JSON.parse((await raw('GET','/api/idb/fretmap-gp/files')).body);
  ok(L1.length===1&&L1[0].k==='"a/b"'&&L1[0].n===8,'api: a record listed by its key',JSON.stringify(L1));
  ok((await raw('GET',`/api/idb/fretmap-gp/files/${encodeURIComponent('"a/b"')}`)).body.toString()==='FMR1-ish','api: and read back');
  await raw('DELETE','/api/idb/fretmap-gp/files',{origin:base}); ok(!JSON.parse((await raw('GET','/api/idb/fretmap-gp/files')).body).length,'api: a store cleared');
  await raw('DELETE','/api/kv/fret-log-v1',{origin:base});
  ok((await raw('GET','/library.json')).code===404,'serve: library.json isn’t served');

  // 2. a page writes
  const url=base+'/', A=page(url); await wait(150);
  ok(A.w.__fretDebug&&S(A.w)&&S(A.w).sto.on,'page: the store is on at serve.js’s address',A.errs.join(' | '));
  A.w.__fretDebug.saved.bpm=97; S(A.w).save();
  const gp={id:'g1',name:'Riff.gp5',size:4,added:1,bytes:new A.w.Uint8Array([1,2,3,4]).buffer};
  await S(A.w).idbDo('fretmap-gp','files','id','readwrite',o=>o.put(gp));
  await lsPut(A.w,{id:'t1',skill:'x',at:1,size:3},new A.w.Uint8Array([9,8,7]).buffer); await lsPut(A.w,{id:'t2',skill:'x',at:2,size:1},new A.w.Uint8Array([5]).buffer);
  await S(A.w).lsDel(['t2']);
  await S(A.w).stoIdle(); await wait(50); await S(A.w).stoIdle();
  ok(readJ('settings.json')&&readJ('settings.json').bpm===97,'page: settings reach settings.json');
  const files=JSON.parse((await raw('GET','/api/idb/fretmap-gp/files')).body), metas=JSON.parse((await raw('GET','/api/idb/fretmap-takes/meta')).body);
  ok(files.length===1&&files[0].k==='"g1"','page: a Guitar Pro file reaches the folder',JSON.stringify(files));
  ok(metas.map(x=>x.k).join()==='"t1"','page: a take reaches it, a deleted one leaves it',JSON.stringify(metas));
  ok(!Object.keys(S(A.w).stoDirty().ls).length&&!Object.keys(S(A.w).stoDirty().idb).length,'page: nothing left waiting',JSON.stringify(S(A.w).stoDirty()));
  ok(!A.errs.length,'page: no errors',A.errs.join(' | '));
  A.dom.window.close();

  // 3. a new browser at the same address
  const B=page(url); await wait(150);
  ok(B.w.__fretDebug.saved.bpm===97,'new browser: starts with the folder’s settings',B.w.__fretDebug.saved.bpm);
  await S(B.w).stoSync();
  const g=await idbGet(B.w,'fretmap-gp','files','g1'), au=await idbGet(B.w,'fretmap-takes','audio','t1');
  ok(g&&g.name==='Riff.gp5'&&new Uint8Array(g.bytes).join()==='1,2,3,4','new browser: gets the Guitar Pro file, bytes and all');
  ok(au&&new Uint8Array(au.bytes).join()==='9,8,7'&&!(await idbGet(B.w,'fretmap-takes','meta','t2')),'new browser: gets the take, not the deleted one');
  ok(B.w.__reloads===1,'new browser: starts again once to read them',B.w.__reloads);
  B.dom.window.close();

  // 4. a write while the server is down
  const idbC=new FIDB.IDBFactory(), C=page(url,{idb:idbC}); await wait(150);
  await stop();
  C.w.__fretDebug.saved.bpm=123; S(C.w).save(); await S(C.w).idbDo('fretmap-gp','files','id','readwrite',o=>o.put({...gp,id:'g2',bytes:new C.w.Uint8Array([7]).buffer}));
  await S(C.w).stoIdle(); await wait(30);
  ok(S(C.w).stoDirty().ls['fret-iv-v1']==='put'&&S(C.w).stoDirty().idb['fretmap-gp|files|"g2"']==='put'&&S(C.w).sto.err,'server down: the writes are remembered',JSON.stringify(S(C.w).stoDirty()));
  const lsC=C.w.localStorage, keep={}; for(let i=0;i<lsC.length;i++) keep[lsC.key(i)]=lsC.getItem(lsC.key(i)); C.dom.window.close();
  await start();
  const D=page(url,{idb:idbC}); // the same browser again
  // (jsdom gives each page its own localStorage: carry the last page's over, as a browser would)
  await wait(10);
  D.dom.window.close();
  const D2=(()=>{ Object.assign(OS,ORIG); const p=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url,beforeParse(w){
    for(const [k,v] of Object.entries(keep)) w.localStorage.setItem(k,v);
    w.__fretStoreTest=true; w.__fretStoreReload=()=>{}; w.TextEncoder=TextEncoder; w.TextDecoder=TextDecoder; w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}});
    w.AudioContext=function(){return {currentTime:0,state:'running',destination:{},resume(){},createGain:()=>({connect(){},gain:{value:0,setValueAtTime(){}}}),createOscillator:()=>({connect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){}}})}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    w.indexedDB=idbC; w.IDBObjectStore=FIDB.IDBObjectStore; w.IDBKeyRange=FIDB.IDBKeyRange;
    w.fetch=(u,o={})=>fetch(new URL(String(u),url).href,{...o,headers:{...(o.headers||{}),Origin:base}}); }}); return {w:p.window}; })();
  await wait(150); await S(D2.w).stoSync();
  ok(D2.w.__fretDebug.saved.bpm===123&&readJ('settings.json').bpm===123,'server back: the remembered settings win and reach the folder',readJ('settings.json').bpm);
  ok(JSON.parse((await raw('GET','/api/idb/fretmap-gp/files')).body).some(x=>x.k==='"g2"'),'server back: the remembered file reaches the folder');
  ok(!Object.keys(S(D2.w).stoDirty().ls).length&&!Object.keys(S(D2.w).stoDirty().idb).length,'server back: nothing left waiting');

  // 5. Back up everything / Restore
  D2.w.localStorage.setItem('fret-claude-key','sk-secret'); await S(D2.w).stoIdle();
  ok(readJ('secrets.json')['fret-claude-key']==='sk-secret','backup: (the key is in secrets.json)');
  const join=parts=>Buffer.concat(parts.map(p=>Buffer.from(p.buffer,p.byteOffset,p.byteLength)));
  const plain=join(await S(D2.w).stoDump(false)), withKey=join(await S(D2.w).stoDump(true));
  const head=b=>S(D2.w).stoRead(new Uint8Array(b).buffer).head;
  ok(head(plain).format==='fretmap-backup-1'&&!('fret-claude-key' in head(plain).ls)&&head(withKey).ls['fret-claude-key']==='sk-secret','backup: the key only when asked');
  ok(head(plain).recs.some(r=>r.db==='fretmap-gp'&&r.k==='"g2"')&&head(plain).recs.some(r=>r.db==='fretmap-takes'&&r.s==='audio'),'backup: Guitar Pro files and takes in it',JSON.stringify(head(plain).recs));
  // 5c. a big backup (40 MB take) restored a piece at a time into a page with the store: progress, the folder gets it all
  { const big=new Uint8Array(40*1048576); for(let i=0;i<big.length;i+=4096) big[i]=i>>>12&255;
    await S(D2.w).idbDo('fretmap-takes','audio','id','readwrite',o=>o.put({id:'bigtake',bytes:big}));
    await S(D2.w).idbDo('fretmap-takes','meta','id','readwrite',o=>o.put({id:'bigtake',at:1}));
    await S(D2.w).stoIdle();
    const file=new D2.w.Blob(await S(D2.w).stoDump(true)); ok(file.size>40*1048576,'big backup: over 40 MB',file.size);
    const prog=[]; D2.w.localStorage.setItem('fret-iv-v1',JSON.stringify({bpm:77})); await S(D2.w).stoIdle();
    // cut short: refused before anything changes
    let err=null; try{ await S(D2.w).stoRestore(file.slice(0,file.size-1000)); }catch(e){ err=e; }
    ok(err&&/cut short/.test(err.message)&&!err.partway,'cut-short file: refused, said plainly',err&&err.message);
    ok(JSON.parse(D2.w.localStorage.getItem('fret-iv-v1')).bpm===77,'cut-short file: nothing here changed');
    err=null; try{ await S(D2.w).stoRestore(new D2.w.Blob([new Uint8Array([1,2,3,4,5,6,7,8,9])])); }catch(e){ err=e; }
    ok(err&&/isn’t a fretmap backup/.test(err.message),'not a backup: said plainly',err&&err.message);
    const t0=Date.now(), r=await S(D2.w).stoRestore(file,p=>prog.push(p));
    ok(r.counts.takes>=2&&r.counts['Guitar Pro files']>=1&&r.counts.key,'big backup: counts',JSON.stringify(r.counts));
    ok(prog.length>=r.recs&&prog.every((p,i)=>!i||p.done>=prog[i-1].done)&&prog[prog.length-1].done===file.size,'big backup: progress through the whole file',prog.length);
    ok(prog.some(p=>p.what==='takes’ audio'),'big backup: progress names what it restores');
    const ix=JSON.parse((await raw('GET','/api/idb/fretmap-takes/audio')).body).find(x=>x.k==='"bigtake"');
    ok(ix&&ix.n>40*1048576,'big backup: the folder has the 40 MB take',JSON.stringify(ix));
    const back=await idbGet(D2.w,'fretmap-takes','audio','bigtake'); ok(back&&back.bytes.length===big.length&&back.bytes[4096*7]===7,'big backup: the take comes back whole');
    ok(JSON.parse(D2.w.localStorage.getItem('fret-iv-v1')).bpm===123,'big backup: settings restored');
    ok(Date.now()-t0<60000,'big backup: restored in under a minute',Date.now()-t0); }
  // restore into a page on GitHub Pages (no store): it replaces what was there
  const P=page('https://ergooding.github.io/fretmap/',{store:false}); await wait(150);
  ok(!S(P.w)||!S(P.w).sto.on,'Pages: no store');
  await S(P.w).idbDo('fretmap-gp','files','id','readwrite',o=>o.put({...gp,id:'old'}));
  const r=await S(P.w).stoRestore(new Uint8Array(withKey).buffer);
  ok(r.recs===head(withKey).recs.length&&P.w.localStorage.getItem('fret-claude-key')==='sk-secret','restore: everything comes in',JSON.stringify(r));
  ok(!(await idbGet(P.w,'fretmap-gp','files','old'))&&(await idbGet(P.w,'fretmap-gp','files','g2')),'restore: replaces what was there');
  ok(JSON.parse(P.w.localStorage.getItem('fret-iv-v1')).bpm===123,'restore: settings');
  ok(!P.calls.some(u=>u.includes('/api/')),'Pages: nothing fetched from a store',P.calls.join(' '));
  ok(!P.errs.length,'Pages: no errors',P.errs.join(' | '));
  // the Settings card
  P.w.__fretDebug.st.setOn=true; P.w.__fretDebug.saved.setSec='data'; P.w.__fretDebug.render();
  const card=P.w.document.getElementById('setpage').textContent;
  ok(/Everything fretmap keeps/.test(card)&&/In this browser, for this address only/.test(card)&&/Back up everything/.test(card),'Settings: the card says where things are kept',card.slice(0,300));
  // 5b. Restore from the card (the file box used to be re-rendered away, so a picked file did nothing)
  { let box=null; const clk=P.w.HTMLInputElement.prototype.click; P.w.HTMLInputElement.prototype.click=function(){ if(this.type==='file') box=this; else clk.call(this); };
    const btn=()=>P.w.document.querySelector('[data-sa="storest"]');
    btn().click(); ok(/replaces everything/.test(btn().textContent),'Restore card: asks first',btn().textContent);
    btn().click(); ok(box&&box.accept==='.fretmap','Restore card: the second click opens a file picker');
    await S(P.w).idbDo('fretmap-gp','files','id','readwrite',o=>o.put({...gp,id:'old2'}));
    const f=new P.w.File([withKey],'fretmap-backup.fretmap'); Object.defineProperty(box,'files',{value:[f]}); box.dispatchEvent(new P.w.Event('change'));
    let msg=''; for(let i=0;i<100&&!/Starting again|Couldn/.test(msg);i++){ await wait(30); msg=P.w.__fretDebug.st.stoMsg||''; }
    ok(/Restored \d+ song files?, 1 take/.test(msg)&&!/ 0 /.test(msg)&&/the tutor’s API key/.test(msg),'Restore card: the picked file is restored, with a summary',msg);
    ok(!(await idbGet(P.w,'fretmap-gp','files','old2'))&&(await idbGet(P.w,'fretmap-gp','files','g2')),'Restore card: what was there is replaced');
    const r0=P.w.__reloads||0; await wait(1700); ok((P.w.__reloads||0)>r0,'Restore card: fretmap starts again afterwards');
    P.w.HTMLInputElement.prototype.click=clk; }
  P.dom.window.close();

  await stop(); fs.rmSync(data,{recursive:true,force:true});
  console.log(bad?`${bad} store checks failed`:'store checks passed'); process.exit(bad?1:0);
})().catch(async e=>{ console.log('FAIL',e.stack); try{ await stop(); }catch(x){} process.exit(1); });
