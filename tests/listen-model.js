// Listen, with the real model (regression suite: about a minute). A take of the highway-demo loop is synthesized (plucked
// strings, 25 ms of latency, chords strummed) with planted mistakes, then run through the same Basic Pitch code the app's worker
// runs (lsResampler, lsAnalyzer from index.html) on TensorFlow.js in Node, and matched with lsMatch. It checks the planted
// mistakes are found, the rest is on time, and measures the model's timing offset (LS_BP_OFF), clean and through a distortion.
// Needs the dev dependencies (npm install). The model's two files come from node_modules/.cache/fretmap-listen, else jsDelivr,
// checked against the hashes in index.html. No one's playing is in the repo: the audio is made here.
const {JSDOM}=require('jsdom');
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const IDB=require('fake-indexeddb');
let bad=0; const fail=(k,m)=>{bad++; console.log('FAIL',k,m===undefined?'':m);}, ok=(c,k,m)=>{if(!c) fail(k,m);};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let tf, tfc; try{ tf=require('@tensorflow/tfjs-core'); require('@tensorflow/tfjs-backend-cpu'); tfc=require('@tensorflow/tfjs-converter'); }
catch(e){ console.log('FAIL listen-model needs the dev dependencies: run npm install'); process.exit(1); }
async function modelFile(key){ // [path, sha256] from index.html's LS_FILES
  const m=html.match(new RegExp(`${key}:\\['([^']+)','([0-9a-f]{64})'\\]`)); if(!m) throw new Error('LS_FILES.'+key+' not found');
  const dir=path.join(__dirname,'..','node_modules','.cache','fretmap-listen'), f=path.join(dir,m[1].split('/').pop());
  let b=fs.existsSync(f)?fs.readFileSync(f):null;
  if(!b){ const r=await fetch('https://cdn.jsdelivr.net/npm/'+m[1]); if(!r.ok) throw new Error('fetch '+m[1]+' '+r.status); b=Buffer.from(await r.arrayBuffer()); fs.mkdirSync(dir,{recursive:true}); fs.writeFileSync(f,b); }
  if(crypto.createHash('sha256').update(b).digest('hex')!==m[2]) throw new Error(m[1]+' does not match its hash');
  return b;
}
function synth(rate,notes,secs,drive){ // Karplus-Strong plucks: [seconds, midi, amplitude]
  const x=new Float32Array(Math.round(rate*secs)); let seed=3; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647*2-1;};
  for(const [t,m,a] of notes){ const f=440*2**((m-69)/12), N=Math.max(2,Math.round(rate/f)), d=new Float32Array(N).map(rnd), i0=Math.round(t*rate);
    for(let i=0;i<rate*1.2&&i0+i<x.length;i++){ if(i0+i<0) continue; const k=i%N, v=d[k]; d[k]=0.996*0.5*(v+d[(k+1)%N]); x[i0+i]+=v*a; } }
  for(let i=0;i<x.length;i++) x[i]=drive?Math.tanh(x[i]*drive)/Math.tanh(drive)*0.6:x[i]+rnd()*0.001;
  return x;
}
(async()=>{
  const mj=JSON.parse(await modelFile('mj')), mw=await modelFile('mw');
  const model=await tfc.loadGraphModel(tf.io.fromMemory({modelTopology:mj.modelTopology,weightSpecs:mj.weightsManifest[0].weights,weightData:mw.buffer.slice(mw.byteOffset,mw.byteOffset+mw.length)}));
  const errs=[]; const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
    w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}}); w.__now=0;
    const node=()=>({type:'',connect(){},disconnect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,sampleRate:48000,createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),createDynamicsCompressor:()=>({...node(),threshold:{value:0},ratio:{value:0}}),resume(){}}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    w.indexedDB={open:(n,v)=>IDB.indexedDB.open(n,v)}; w.addEventListener('error',e=>errs.push(e.message));}});
  const w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
  // the loop's notes on the audio clock, as a take records them
  X.saved.sound=true; d.querySelector('[data-mode=drill]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  const b=fs.readFileSync(path.join(__dirname,'fixtures','highway-demo.gp5')); X.gpOpenFile(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'highway-demo.gp5'); await wait(30);
  const g=X.gp; X.gpLoopPart(1); const T=X.LS.take=X.lsNewTake(g); d.querySelector('[data-act=play]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); w.clearInterval(g.timer);
  T.t0=g.count.t0-0.5; const stop=w.__now+32; while(w.__now<stop){w.__now+=0.02; X.gpSchedule(); X.gpFrame();}
  T.f0=null; d.querySelector('[data-act=play]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  T.secs=w.__now-T.t0+1; const meta=X.lsMeta(T); meta.lat=25; const E=meta.exp.filter(x=>!(x[7]&1));
  // planted: one note 70 ms late, one missing, one a semitone sharp (single notes), and an extra note nothing asks for
  const singles=E.map((x,i)=>i).filter(i=>E[i][5]===1&&E[i][0]>800&&!(E[i][7]&14)), [iLate,iMiss,iWrong]=[singles[0],singles[2],singles[singles.length-1]];
  const strum={}; const notes=E.flatMap((x,i)=>{ if(i===iMiss) return []; const k=x[9]+':'+x[1]; strum[k]=(strum[k]||0)+1; const spread=x[5]>1?(strum[k]-1)*0.012:0;
    return [[(x[0]+meta.lat+(i===iLate?70:0))/1000+spread,x[4]+(i===iWrong?1:0),0.35]]; });
  const xt=E.find(x=>x[0]>3000); notes.push([(xt[0]+250+meta.lat)/1000,xt[4]+6,0.4]); // the extra: a tritone above, off the beat
  console.log(`take: ${E.length} notes over ${meta.secs.toFixed(1)} s, ${Math.max(...E.map(x=>x[9]))} passes; planted late #${iLate}, missed #${iMiss}, wrong #${iWrong}`);
  for(const [label,drive] of [['clean',0],['distorted',8]]){
    const x=synth(48000,notes,meta.secs,drive), rs=X.lsResampler(48000,22050), an=X.lsAnalyzer(tf,model), t=Date.now();
    for(let i=0;i<x.length;i+=4096) await an.push(rs.push(x.subarray(i,i+4096),false)); await an.push(rs.push(new Float32Array(0),true));
    const r=await an.end(); meta.cand=r.cand; meta.lvl=r.lvl; const R=X.lsMatch(meta,meta.lat), mk=i=>R.mk[meta.exp.indexOf(E[i])];
    const rest=E.map((x,i)=>i).filter(i=>![iLate,iMiss,iWrong].includes(i)), kinds={}; rest.forEach(i=>{const k=mk(i).k; kinds[k]=(kinds[k]||0)+1;});
    const okDt=rest.filter(i=>mk(i).k==='ok').map(i=>mk(i).dt0!=null?mk(i).dt0-(E[i][5]>1?(E.filter(y=>y[9]===E[i][9]&&y[1]===E[i][1]).indexOf(E[i]))*12:0):mk(i).dt);
    const mean=okDt.reduce((a,b)=>a+b,0)/Math.max(1,okDt.length), heard=(kinds.ok||0)+(kinds.early||0)+(kinds.late||0), judged=rest.length-(kinds.unsure||0);
    console.log(`${label}: ${Date.now()-t} ms (${r.ms} ms a window on the CPU backend) · rest ${JSON.stringify(kinds)} · on-time mean ${mean.toFixed(1)} ms · extras ${R.X.length} · late #${iLate} ${mk(iLate).k} ${Math.round(mk(iLate).dt||0)} · missed ${mk(iMiss).k} · wrong ${mk(iWrong).k}`);
    ok(mk(iLate).k==='late'&&Math.abs(mk(iLate).dt-70)<=15,`${label}: the late note is late, by about 70 ms`,JSON.stringify(mk(iLate)));
    ok(mk(iMiss).k==='miss',`${label}: the missing note is missed`,mk(iMiss).k);
    ok(mk(iWrong).k==='wrong'||mk(iWrong).k==='miss',`${label}: the sharp note isn't counted as heard`,mk(iWrong).k);
    ok(heard/judged>=(drive?0.85:0.95),`${label}: the rest are heard`,JSON.stringify(kinds));
    ok((kinds.ok||0)/judged>=(drive?0.8:0.9),`${label}: the rest are on time`,JSON.stringify(kinds));
    ok(Math.abs(mean)<=6,`${label}: timing offset within 6 ms after LS_BP_OFF (${X.LS_BP_OFF})`,mean.toFixed(1));
    ok(R.X.some(c=>Math.abs(c.t-(xt[0]+250))<40),`${label}: the extra note is found`,JSON.stringify(R.X.slice(0,6)));
  }
  ok(!errs.length,'errors',errs.join(' | '));
  console.log('listen-model checks done, bad',bad); process.exit(bad?1:0);
})().catch(e=>{console.log('FAIL',e.stack||e); process.exit(1);});
