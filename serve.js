// Serves fretmap on this computer: `npm start`, then open http://localhost:8000/ (another port: `npm start -- 8080`).
// No dependencies. Only this folder is served, and only to this computer (127.0.0.1).
const http=require('http'), fs=require('fs'), path=require('path');
const root=__dirname, port=+(process.argv[2]||process.env.PORT||8000);
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.md':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
  let p; try{p=decodeURIComponent(new URL(req.url,'http://x').pathname);}catch{res.writeHead(400); return res.end();}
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
