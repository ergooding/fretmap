// Serves fretmap on this computer: `npm start`, then open http://localhost:8000/ (another port: `npm start -- 8080`).
// No dependencies. Only this folder is served, and only to this computer (127.0.0.1).
const http=require('http'), fs=require('fs'), path=require('path'), os=require('os'), crypto=require('crypto');
const root=__dirname, port=+(process.argv[2]||process.env.PORT||8000);
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.md':'text/plain; charset=utf-8'};
// fretmap's data on this computer (Evan, 2026-12-17: settings, notes and books kept from visit to visit, not per browser address).
// The folder is FRETMAP_DATA, else Documents/fretmap-data in your home folder; FRETMAP_DATA=off turns the store off (the page then
// keeps everything in the browser, as on GitHub Pages). It's outside this repo and never committed. In it:
//   settings.json, log.json, tutor-history.json, tutor-log.json   the page's localStorage values as written (plain JSON)
//   secrets.json        the tutor's API key and the GitHub token, only ever sent back to this page
//   kv/<name>.txt       any other value the page keeps
//   idb/<db>/<store>/   one .rec file per IndexedDB record (Guitar Pro files, takes, study notes, books' texts, vectors) and index.json
//   backups/<date>/     the four JSON files as they were before the first change of each day, the last 14 days
//   library.json        {"folders":[...]}: folders of your own books and notes for the tutor (the repo's library.json still works)
const DATA=process.env.FRETMAP_DATA==='off'?null:path.resolve(process.env.FRETMAP_DATA||path.join(os.homedir(),'Documents','fretmap-data'));
const KV_FILE={'fret-iv-v1':'settings.json','fret-log-v1':'log.json','fret-tutor-history-v1':'tutor-history.json','fret-tutor-log-v1':'tutor-log.json'};
const SECRET=['fret-claude-key','fret-gist-token'], BACKUP_DAYS=14;
// The player's library (Evan, 2026-12-17: his books and manuals available to the tutor at all times): folders on this computer named
// in library.json ({"folders":[...]}, in the data folder or next to this file and never committed: .gitignore) or FRETMAP_LIBRARY
// (folders split by ;). /library/ lists their PDFs and fretmap notes files (.json) with size and time; /library/file/<name> sends one.
// The page copies new or changed ones into its own storage, so the tutor has them without picking files. Nothing else is served.
function libFolders(){
  if(process.env.FRETMAP_LIBRARY!==undefined) return process.env.FRETMAP_LIBRARY.split(';').map(s=>s.trim()).filter(Boolean);
  for(const f of [DATA&&path.join(DATA,'library.json'),path.join(root,'library.json')].filter(Boolean)){
    try{ const o=JSON.parse(fs.readFileSync(f,'utf8')); return Array.isArray(o.folders)?o.folders.map(String):[]; }catch{}
  }
  return [];
}
function libList(){ // name → {file, size, mtime, kind}; a name met twice keeps the first
  const out=new Map(), walk=(d,depth)=>{ let es=[]; try{es=fs.readdirSync(d,{withFileTypes:true});}catch{return;}
    for(const e of es){ const f=path.join(d,e.name);
      if(e.isDirectory()){ if(depth<3&&!e.name.startsWith('.')) walk(f,depth+1); continue; }
      const ext=path.extname(e.name).toLowerCase(); if(ext!=='.pdf'&&ext!=='.json') continue; if(out.has(e.name)) continue;
      let st; try{st=fs.statSync(f);}catch{continue;}
      if(ext==='.json'){ if(st.size>4e6) continue; try{ if(JSON.parse(fs.readFileSync(f,'utf8')).format!=='fretmap-notes-1') continue; }catch{ continue; } }
      out.set(e.name,{file:f,size:st.size,mtime:Math.round(st.mtimeMs),kind:ext==='.pdf'?'pdf':'notes'}); } };
  libFolders().forEach(d=>walk(d,0)); return out;
}

// ---- the store (/api): only for this page, from this computer
const HOSTS=new Set([`localhost:${port}`,`127.0.0.1:${port}`]);
function sameSite(req){ // the Host must be ours (no DNS rebinding) and a browser's Origin, if sent, this page's own
  if(!HOSTS.has(String(req.headers.host||'').toLowerCase())) return false;
  const o=req.headers.origin; if(o!==undefined&&!HOSTS.has(String(o).toLowerCase().replace(/^http:\/\//,''))) return false;
  const s=req.headers['sec-fetch-site']; return !s||s==='same-origin'||s==='none';
}
function writeSafe(f,data){ fs.mkdirSync(path.dirname(f),{recursive:true}); const t=f+'.'+process.pid+'.tmp'; fs.writeFileSync(t,data); fs.renameSync(t,f); }
const readOr=(f,d)=>{ try{ return fs.readFileSync(f,'utf8'); }catch{ return d; } };
function dayBackup(name){ // the file as it was before today's first change, in backups/<date>/; old days pruned
  const day=new Date().toISOString().slice(0,10), dir=path.join(DATA,'backups',day), src=path.join(DATA,name), dst=path.join(dir,name);
  if(fs.existsSync(dst)||!fs.existsSync(src)) return;
  fs.mkdirSync(dir,{recursive:true}); fs.copyFileSync(src,dst);
  try{ fs.readdirSync(path.join(DATA,'backups')).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)).sort().reverse().slice(BACKUP_DAYS)
    .forEach(d=>fs.rmSync(path.join(DATA,'backups',d),{recursive:true,force:true})); }catch{}
}
const kvName=k=>/^fret[\w.-]{0,80}$/.test(k)?k:null;
const kvOther=k=>path.join(DATA,'kv',encodeURIComponent(k)+'.txt');
function kvAll(){
  const kv={};
  for(const [k,f] of Object.entries(KV_FILE)){ const v=readOr(path.join(DATA,f),null); if(v!==null) kv[k]=v; }
  try{ Object.assign(kv,JSON.parse(readOr(path.join(DATA,'secrets.json'),'{}'))); }catch{}
  try{ for(const f of fs.readdirSync(path.join(DATA,'kv'))) if(f.endsWith('.txt')) kv[decodeURIComponent(f.slice(0,-4))]=readOr(path.join(DATA,'kv',f),''); }catch{}
  return kv;
}
function kvPut(k,v){ // v null = remove
  if(SECRET.includes(k)){ const f=path.join(DATA,'secrets.json'); let o={}; try{o=JSON.parse(readOr(f,'{}'));}catch{}
    if(v===null) delete o[k]; else o[k]=v; return writeSafe(f,JSON.stringify(o,null,1)); }
  const f=KV_FILE[k]?path.join(DATA,KV_FILE[k]):kvOther(k); if(KV_FILE[k]) dayBackup(KV_FILE[k]);
  if(v===null) fs.rmSync(f,{force:true}); else writeSafe(f,v);
}
const idbName=s=>/^[\w.-]{1,64}$/.test(s)?s:null;
const idbDir=(db,s)=>path.join(DATA,'idb',db,s);
function idbIndex(db,s){ try{ return JSON.parse(readOr(path.join(idbDir(db,s),'index.json'),'{}')); }catch{ return {}; } }
const recFile=kj=>crypto.createHash('sha1').update(kj).digest('hex')+'.rec';
function body(req,max){ return new Promise((res,rej)=>{ const parts=[]; let n=0;
  req.on('data',c=>{ n+=c.length; if(n>max){ rej(new Error('too big')); req.destroy(); } else parts.push(c); }); req.on('end',()=>res(Buffer.concat(parts))); req.on('error',rej); }); }
async function api(req,res,p){
  const send=(code,o)=>{ res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(o)); };
  if(!DATA) return send(404,{error:'the store is off'});
  if(!sameSite(req)) return send(403,{error:'only fretmap on this computer'});
  const m=req.method, seg=p.split('/').slice(2).map(s=>{ try{ return decodeURIComponent(s); }catch{ return null; } });
  if(seg[0]==='kv'){
    if(seg.length===1&&m==='GET'){ fs.mkdirSync(DATA,{recursive:true}); return send(200,{app:'fretmap',dir:DATA,kv:kvAll()}); }
    const k=kvName(seg[1]||''); if(!k||seg.length!==2) return send(400,{error:'bad name'});
    if(m==='PUT'){ kvPut(k,(await body(req,200e6)).toString('utf8')); return send(200,{ok:true}); }
    if(m==='DELETE'){ kvPut(k,null); return send(200,{ok:true}); }
  }
  if(seg[0]==='idb'){
    const db=idbName(seg[1]||''), s=idbName(seg[2]||''); if(!db||!s) return send(400,{error:'bad store'});
    const dir=idbDir(db,s), ix=idbIndex(db,s), putIx=()=>writeSafe(path.join(dir,'index.json'),JSON.stringify(ix));
    if(seg.length===3){
      if(m==='GET') return send(200,Object.entries(ix).map(([k,x])=>({k,n:x.n,t:x.t})));
      if(m==='DELETE'){ fs.rmSync(dir,{recursive:true,force:true}); return send(200,{ok:true}); }
    }
    const kj=seg[3]; if(seg.length!==4||kj===null) return send(400,{error:'bad key'});
    if(m==='GET'){ const x=ix[kj]; if(!x) return send(404,{error:'none'});
      res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store'}); return fs.createReadStream(path.join(dir,x.f)).pipe(res); }
    if(m==='PUT'){ const b=await body(req,2e9), f=recFile(kj); writeSafe(path.join(dir,f),b); ix[kj]={f,n:b.length,t:Date.now()}; putIx(); return send(200,{ok:true}); }
    if(m==='DELETE'){ const x=ix[kj]; if(x){ fs.rmSync(path.join(dir,x.f),{force:true}); delete ix[kj]; putIx(); } return send(200,{ok:true}); }
  }
  return send(404,{error:'no such call'});
}

// Rebuild index.html when src/ changes (tools/watch.js, Evan 2026-12-18): once now, then on every save. A failed build keeps
// the last good index.html and puts the error in a red bar at the top of the page until a save fixes it.
const W=process.env.FRETMAP_WATCH!=='off'&&fs.existsSync(path.join(root,'src','page.html'))?require('./tools/watch.js'):null;
if(W){ W.rebuild(); W.watch(); }
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const withError=(html,e)=>html.replace(/<body[^>]*>/i,m=>m+`<div id="fretmapBuildError" style="position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#b00020;color:#fff;font:14px/1.4 system-ui,sans-serif;padding:8px 12px;white-space:pre-wrap">fretmap didn't rebuild: ${esc(e)}\nThis is the last good build. Fix src/ and save, then reload.</div>`);

http.createServer((req,res)=>{
  let p; try{p=decodeURIComponent(new URL(req.url,'http://x').pathname);}catch{res.writeHead(400); return res.end();}
  if(p.startsWith('/api/')){ let raw; try{ raw=new URL(req.url,'http://x').pathname; }catch{ raw=p; }
    return api(req,res,raw).catch(e=>{ if(!res.headersSent){ res.writeHead(500,{'Content-Type':'application/json'}); res.end(JSON.stringify({error:e.message})); } }); }
  if(p==='/library/'||p==='/library'){ const L=libList(); res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    return res.end(JSON.stringify({folders:libFolders().length,files:[...L].map(([name,x])=>({name,size:x.size,mtime:x.mtime,kind:x.kind}))})); }
  if(p.startsWith('/library/file/')){ const x=libList().get(p.slice(14)); if(!x){res.writeHead(404); return res.end('Not found');}
    res.writeHead(200,{'Content-Type':x.kind==='pdf'?'application/pdf':'application/json','Content-Length':x.size,'Cache-Control':'no-store'}); return fs.createReadStream(x.file).pipe(res); }
  if(p.endsWith('/')) p+='index.html';
  const f=path.join(root,path.normalize(p));
  if(!f.startsWith(root+path.sep)||/[\\/](\.git|node_modules)([\\/]|$)/.test(f)||path.basename(f)==='library.json'){res.writeHead(404); return res.end('Not found');}
  fs.readFile(f,(err,data)=>{
    if(err){res.writeHead(404); return res.end('Not found');}
    if(W&&W.state.error&&f===path.join(root,'index.html')) data=withError(data.toString('utf8'),W.state.error);
    res.writeHead(200,{'Content-Type':TYPES[path.extname(f).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});
    res.end(data);
  });
}).listen(port,'127.0.0.1',()=>console.log(`fretmap is running at http://localhost:${port}/  (Ctrl+C stops it)${W?'\nWatching src/: index.html rebuilds when you save':''}${DATA?`\nYour data is kept in ${DATA}`:''}`))
  .on('error',e=>{console.error(e.code==='EADDRINUSE'?`Port ${port} is in use. Try: npm start -- 8080`:e.message); process.exit(1);});
