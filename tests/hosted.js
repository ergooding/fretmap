// Hosted and local checks: the app runs the same from GitHub Pages (https://ergooding.github.io/fretmap/) and from
// `npm start` (http://localhost:8000/). At each address every tab renders with no errors, a Guitar Pro file reads,
// and the tutor opens; without a key it sends nothing. Then serve.js serves index.html and refuses .git.
const {JSDOM}=require('jsdom'), fs=require('fs'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let bad=0; const ok=(c,k,m)=>{if(!c){bad++; console.log('FAIL',k,m===undefined?'':m);}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  for(const url of ['https://ergooding.github.io/fretmap/','http://localhost:8000/']){
    const errs=[], calls=[];
    const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url,beforeParse(w){
      w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}});
      const node=()=>({connect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
      w.AudioContext=function(){return {currentTime:0,state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,resume(){}}};
      w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
      w.fetch=(u)=>{calls.push(String(u)); return Promise.reject(new Error('offline in tests'));};
      w.addEventListener('error',e=>errs.push(e.message));}});
    const w=dom.window, d=w.document; await wait(80);
    const X=w.__fretDebug, click=el=>el&&el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
    ok(X,url+' boots',errs.join(' | '));
    for(const m of ['explore','quiz','drill','practice','songs']){
      click(d.querySelector(`[data-mode=${m}]`)); const t=d.querySelector('.app').textContent;
      ok(X.st.mode===m||m==='quiz'&&['name','find'].includes(X.st.mode),url+' tab '+m,X.st.mode);
      ok(!/undefined|NaN|\[object/.test(t),url+' text '+m);
    }
    const b=fs.readFileSync(path.join(__dirname,'fixtures','test-riff.gp5'));
    const s=X.gpRead(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)); ok(s&&s.format==='gp5'&&s.tracks.length===2,url+' Guitar Pro read');
    ok(d.getElementById('gpFile'),url+' Guitar Pro picker');
    click(d.getElementById('tutorBtn')); await wait(30);
    ok(d.getElementById('tutor')&&d.getElementById('tutor').textContent.trim().length>0,url+' tutor opens');
    ok(!calls.some(u=>/anthropic/.test(u)),url+' no key, nothing sent',calls.join(' '));
    ok(!errs.length,url+' no errors',errs.join(' | '));
    dom.window.close();
  }
  // serve.js
  const {spawn}=require('child_process'), port=8000+Math.floor(Math.random()*900)+50;
  const lib=fs.mkdtempSync(path.join(require('os').tmpdir(),'fretmap-lib-')); fs.mkdirSync(path.join(lib,'manuals'));
  fs.writeFileSync(path.join(lib,'A Book.pdf'),'%PDF-1.4 test'); fs.writeFileSync(path.join(lib,'manuals','m.pdf'),'%PDF m'); fs.writeFileSync(path.join(lib,'notes.json'),JSON.stringify({format:'fretmap-notes-1'}));
  fs.writeFileSync(path.join(lib,'other.json'),'{"x":1}'); fs.writeFileSync(path.join(lib,'secret.txt'),'no');
  const srv=spawn(process.execPath,[path.join(__dirname,'..','serve.js'),String(port)],{stdio:'pipe',env:{...process.env,FRETMAP_LIBRARY:lib,FRETMAP_DATA:"off",FRETMAP_WATCH:"off"}});
  await new Promise(r=>{srv.stdout.once('data',r); setTimeout(r,2000);});
  const get=p=>new Promise(r=>require('http').get({host:'127.0.0.1',port,path:p},res=>{let n=0; res.on('data',c=>n+=c.length); res.on('end',()=>r({code:res.statusCode,type:res.headers['content-type'],n}));}).on('error',e=>r({code:0,err:e.message})));
  const a=await get('/'); ok(a.code===200&&/text\/html/.test(a.type)&&a.n===Buffer.byteLength(html),'serve index.html',JSON.stringify(a));
  const g=await get('/.git/config'); ok(g.code===404,'serve refuses .git',g.code);
  const u=await get('/%2e%2e/%2e%2e/package.json'); ok(u.code===404||u.n===fs.statSync(path.join(__dirname,'..','package.json')).size,'serve stays in its folder',JSON.stringify(u));
  const getJ=p=>new Promise(r=>require('http').get({host:'127.0.0.1',port,path:p},res=>{let b=''; res.on('data',c=>b+=c); res.on('end',()=>{ try{r(JSON.parse(b));}catch(e){r(null);} });}).on('error',()=>r(null)));
  const L=await getJ('/library/'), nm=L&&L.files.map(f=>f.name).sort().join();
  ok(L&&L.folders===1&&nm==='A Book.pdf,m.pdf,notes.json','serve lists the library folder\'s PDFs and notes files only',JSON.stringify(L));
  const b=await get('/library/file/A%20Book.pdf'); ok(b.code===200&&/pdf/.test(b.type)&&b.n===13,'serve sends a library file',JSON.stringify(b));
  ok((await get('/library/file/secret.txt')).code===404&&(await get('/library/file/..%2Fsecret.txt')).code===404,'serve sends nothing else from the folders');
  srv.kill(); fs.rmSync(lib,{recursive:true,force:true});
  // serve.js rebuilds index.html when src/ changes, and shows a failed build on the page (tried in a copy of the folder)
  { const R=path.join(__dirname,'..'), T=fs.mkdtempSync(path.join(require('os').tmpdir(),'fretmap-watch-'));
    for(const f of ['serve.js','index.html','tools/build.js','tools/watch.js']){ fs.mkdirSync(path.dirname(path.join(T,f)),{recursive:true}); fs.copyFileSync(path.join(R,f),path.join(T,f)); }
    fs.cpSync(path.join(R,'src'),path.join(T,'src'),{recursive:true});
    const p2=port+1, s2=spawn(process.execPath,[path.join(T,'serve.js'),String(p2)],{stdio:'pipe',env:{...process.env,FRETMAP_DATA:'off',FRETMAP_WATCH:''}});
    let out=''; s2.stdout.on('data',c=>out+=c); s2.stderr.on('data',c=>out+=c);
    const until=async(f,ms=5000)=>{ for(let t=0;t<ms;t+=100){ if(f()) return true; await wait(100); } return false; };
    const page=()=>new Promise(r=>require('http').get({host:'127.0.0.1',port:p2,path:'/'},res=>{let b=''; res.on('data',c=>b+=c); res.on('end',()=>r(b));}).on('error',()=>r('')));
    const out1=path.join(T,'index.html'), css=path.join(T,'src',fs.readFileSync(path.join(T,'src','files.txt'),'utf8').split('\n').map(l=>l.replace(/#.*/,'').trim()).find(l=>l.endsWith('.css')));
    ok(await until(()=>/Watching src/.test(out)),'serve says it watches src/',out); await wait(200);
    fs.appendFileSync(css,'/* watch check */\n');
    ok(await until(()=>fs.readFileSync(out1,'utf8').includes('/* watch check */')),'serve rebuilds index.html when src/ changes',out);
    const good=fs.readFileSync(out1,'utf8');
    fs.appendFileSync(css,'/* no newline */');
    ok(await until(()=>/build failed/.test(out)),'a failed build is reported',out);
    ok(/fretmapBuildError[^]*must end with a newline/.test(await page()),'a failed build shows on the page'); ok(fs.readFileSync(out1,'utf8')===good,'a failed build leaves index.html as it was');
    fs.appendFileSync(css,'\n');
    ok(await until(()=>fs.readFileSync(out1,'utf8').includes('/* no newline */')),'a fixed build rebuilds',out);
    ok(!/fretmapBuildError/.test(await page()),'the error bar goes once it builds');
    const m=fs.statSync(out1).mtimeMs; await wait(800); ok(fs.statSync(out1).mtimeMs===m,'rebuilding index.html does not wake the watcher');
    s2.kill(); fs.rmSync(T,{recursive:true,force:true}); }
  console.log(bad?`${bad} hosted checks failed`:'hosted checks passed'); process.exit(bad?1:0);
})();
