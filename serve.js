// Serves fretmap on this computer: `npm start`, then open http://localhost:8000/ (another port: `npm start -- 8080`).
// No dependencies. Only this folder is served, and only to this computer (127.0.0.1).
const http=require('http'), fs=require('fs'), path=require('path');
const root=__dirname, port=+(process.argv[2]||process.env.PORT||8000);
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.md':'text/plain; charset=utf-8'};
// The player's library (Evan, 2026-12-17: his books and manuals available to the tutor at all times): folders on this computer named
// in library.json ({"folders":[...]}, next to this file and never committed: .gitignore) or FRETMAP_LIBRARY (folders split by ;).
// /library/ lists their PDFs and fretmap notes files (.json) with size and time; /library/file/<name> sends one. The page copies
// new or changed ones into its own storage, so the tutor has them without picking files. Nothing else in those folders is served.
function libFolders(){
  if(process.env.FRETMAP_LIBRARY) return process.env.FRETMAP_LIBRARY.split(';').map(s=>s.trim()).filter(Boolean);
  try{ const o=JSON.parse(fs.readFileSync(path.join(root,'library.json'),'utf8')); return Array.isArray(o.folders)?o.folders.map(String):[]; }catch{ return []; }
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
http.createServer((req,res)=>{
  let p; try{p=decodeURIComponent(new URL(req.url,'http://x').pathname);}catch{res.writeHead(400); return res.end();}
  if(p==='/library/'||p==='/library'){ const L=libList(); res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    return res.end(JSON.stringify({folders:libFolders().length,files:[...L].map(([name,x])=>({name,size:x.size,mtime:x.mtime,kind:x.kind}))})); }
  if(p.startsWith('/library/file/')){ const x=libList().get(p.slice(14)); if(!x){res.writeHead(404); return res.end('Not found');}
    res.writeHead(200,{'Content-Type':x.kind==='pdf'?'application/pdf':'application/json','Content-Length':x.size,'Cache-Control':'no-store'}); return fs.createReadStream(x.file).pipe(res); }
  if(p.endsWith('/')) p+='index.html';
  const f=path.join(root,path.normalize(p));
  if(!f.startsWith(root+path.sep)||/[\\/](\.git|node_modules)([\\/]|$)/.test(f)){res.writeHead(404); return res.end('Not found');}
  fs.readFile(f,(err,data)=>{
    if(err){res.writeHead(404); return res.end('Not found');}
    res.writeHead(200,{'Content-Type':TYPES[path.extname(f).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});
    res.end(data);
  });
}).listen(port,'127.0.0.1',()=>console.log(`fretmap is running at http://localhost:${port}/  (Ctrl+C stops it)`))
  .on('error',e=>{console.error(e.code==='EADDRINUSE'?`Port ${port} is in use. Try: npm start -- 8080`:e.message); process.exit(1);});
