    const end=base+buf.length-(last?0:Z+1), out=[];
    while(pos<end){ const c=Math.floor(pos), fr=pos-c; let s=0, ws=0;
      for(let k=-Z;k<=Z;k++){ const i=c+k-base; if(i<0||i>=buf.length) continue; const d=k-fr, xx=d*cut, w=(xx===0?1:Math.sin(Math.PI*xx)/(Math.PI*xx))*(0.5+0.5*Math.cos(Math.PI*d/(Z+1))); s+=buf[i]*w; ws+=w; }
      out.push(ws?s/ws:0); pos+=r; }
    const drop=Math.floor(pos)-Z-1-base; if(drop>0){buf=buf.slice(drop); base+=drop;}
    return Float32Array.from(out); }};
}
function lsAnalyzer(tf,model){ // 22,050 Hz in; Basic Pitch's onset peaks and note starts out, as candidates [midi, ms, strength 0-100, kind 0 onset | 1 start, input level dB]
  // Windows as basic-pitch frames them: 43,844 samples every 36,164, the first after 3,840 samples of silence; each keeps its frames
  // 15 to 156. Their times are worked out per window (142 frames of 256 samples is a little more than the hop, so a running count drifts).
  const SR=22050, AN=43844, OVL=7680, HOP=AN-OVL, NP=88;
  let buf=new Float32Array(OVL/2), n=0, wi=0, pO=null, pO2=null, pT=0, pT2=0, pL=-120, pF=new Float32Array(NP); const cand=[], msA=[], lvs=[];
  // notes with lengths (Jam, 2026-12-16): Basic Pitch's own note tracking as the frames come. A note starts at an onset peak of 0.5+,
  // lasts while its frame stays 0.3+ (11 quiet frames allowed), and needs 8 frames (93 ms). [midi, start ms, length ms, loudness 0-100]
  const NT=[], nAct=new Array(NP).fill(null), FMS=256/SR*1000;
  const nFin=(p,s)=>{ const d=s.last-s.t0+FMS; if(s.n&&d>=8*FMS-0.5) NT.push([p+21,Math.round(s.t0),Math.round(d),Math.round(s.sum/s.n*100)]); nAct[p]=null; };
  function nStep(a,b,c,fb,t){ for(let p=0;p<NP;p++){ let s=nAct[p]; const pk=b[p]>=0.5&&b[p]>=a[p]&&b[p]>c[p];
    if(pk&&(!s||t-s.t0>=3*FMS)){ if(s) nFin(p,s); s=nAct[p]={t0:t,last:t,sum:0,n:0,low:0}; }
    if(s){ if(fb[p]>=0.3){s.sum+=fb[p]; s.n++; s.last=t; s.low=0;} else if(++s.low>11) nFin(p,s); } } }
  let busy=Promise.resolve();
  function rows(O,F,t0,L){ // peak picking across window edges: an onset is a local peak at least 0.2 high; a start is a frame rising through 0.3.
    // L: each frame's input level in dB, so the matcher can drop what the model "hears" in hiss (it is level-blind: quiet noise reads as notes)
    for(let r=0;r<142;r++){ const o=O.subarray(r*NP,r*NP+NP), f=F.subarray(r*NP,r*NP+NP), t=t0+r*256/SR*1000, lv=Math.max(L[r],L[r+1]||-120,L[r+2]||-120,L[r+3]||-120);
      lvs.push(L[r]);
      if(pO&&pO2) for(let p=0;p<NP;p++){ const a=pO2[p], b=pO[p], c=o[p]; if(b>=0.2&&b>=a&&b>c){ const den=a-2*b+c, d=den?0.5*(a-c)/den:0; cand.push([p+21,Math.round(pT+d*(d<0?pT-pT2:t-pT)),Math.round(b*100),0,pL]); } }
      for(let p=0;p<NP;p++) if(f[p]>=0.3&&pF[p]<0.3) cand.push([p+21,Math.round(t),Math.round(f[p]*100),1,lv]);
      if(pO&&pO2) nStep(pO2,pO,o,pF,pT);
      pO2=pO; pT2=pT; pO=o.slice(); pT=t; pF=f.slice(); pL=lv; }
  }
  async function win(seg,i){ const t=Date.now(), inp=tf.tensor(seg,[1,AN,1]); const [F,O]=model.execute(inp,['Identity_1','Identity_2']);
    const fa=await F.data(), oa=await O.data(); tf.dispose([inp,F,O]);
    const L=new Float32Array(146); for(let r=0;r<146;r++){ let e=0; const a=(15+r)*256; for(let k=a;k<a+256&&k<AN;k++) e+=seg[k]*seg[k]; L[r]=Math.round(10*Math.log10(e/256+1e-12)); }
    rows(oa.subarray(15*NP,157*NP),fa.subarray(15*NP,157*NP),i*HOP/SR*1000,L); msA.push(Date.now()-t); }
  function take(final){ // every full window that's there; at the end, the rest padded with silence
    while(buf.length>=AN||final&&buf.length>OVL/2){ let seg=buf.slice(0,AN); if(seg.length<AN){const z=new Float32Array(AN); z.set(seg); seg=z;}
      const i=wi++; busy=busy.then(()=>win(seg,i)); buf=buf.length>HOP?buf.slice(HOP):new Float32Array(0); }
    return busy; }
  return {push(x){ const nb=new Float32Array(buf.length+x.length); nb.set(buf); nb.set(x,buf.length); buf=nb; n+=x.length; return take(false); },
    async end(){ await take(true); const T=n/SR*1000, sl=lvs.slice(0,Math.ceil(T/1000*SR/256)).sort((a,b)=>a-b), lvl=sl.length?sl[Math.floor(sl.length*0.95)]:-120; // the playing level: loud frames, not the peak
      nAct.forEach((s,p)=>{if(s) nFin(p,s);}); const notes=NT.filter(x=>x[1]<=T+30).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
      return {cand:cand.filter(c=>c[1]<=T+30).sort((a,b)=>a[1]-b[1]||a[0]-b[0]),notes,lvl,secs:n/SR,ms:msA.length?Math.round(msA.reduce((a,b)=>a+b,0)/msA.length):0}; }};
}
function lsWorkerMain(self){ // the analysis worker: TensorFlow.js from the files the page fetched and checked, then one analyser per take
  let tf=null, model=null; const J={}; const q=[]; let busy=false;
  const post=m=>self.postMessage(m);
  self.onmessage=e=>{q.push(e.data); if(!busy) run();};
  async function run(){ busy=true; while(q.length){ const m=q.shift(); try{ await handle(m); }catch(err){ post({cmd:'err',id:m.id,msg:String(err&&err.message||err)}); } } busy=false; }
  async function handle(m){
    if(m.cmd==='init'){ const url=(b,t)=>URL.createObjectURL(new Blob([b],{type:t}));
      self.importScripts(url(m.f.core,'text/javascript'),url(m.f.conv,'text/javascript'),url(m.f.wasm,'text/javascript')); tf=self.tf;
      const s=url(m.f.simd,'application/wasm'), p=url(m.f.plain,'application/wasm');
      tf.wasm.setWasmPaths({'tfjs-backend-wasm.wasm':p,'tfjs-backend-wasm-simd.wasm':s,'tfjs-backend-wasm-threaded-simd.wasm':s});
      await tf.setBackend('wasm'); await tf.ready();
      const mj=JSON.parse(new TextDecoder().decode(m.f.mj));
      model=await tf.loadGraphModel(tf.io.fromMemory({modelTopology:mj.modelTopology,weightSpecs:mj.weightsManifest[0].weights,weightData:m.f.mw}));
      post({cmd:'ready',backend:tf.getBackend()}); return; }
    if(m.cmd==='start'){ J[m.id]={rs:lsResampler(m.rate,22050),an:lsAnalyzer(tf,model)}; return; }
    const j=J[m.id]; if(!j) return;
    if(m.cmd==='push'){ await j.an.push(j.rs.push(m.pcm,false)); post({cmd:'prog',id:m.id}); return; }
    if(m.cmd==='end'){ await j.an.push(j.rs.push(new Float32Array(0),true)); const r=await j.an.end(); delete J[m.id]; post({cmd:'done',id:m.id,...r}); return; }
    if(m.cmd==='drop'){ delete J[m.id]; }
  }
}
// ---- fetching the model's files once: Cache Storage, checked by SHA-256 before use
async function lsHex(buf){ const h=await crypto.subtle.digest('SHA-256',buf); return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join(''); }
async function lsFetch(k,onBytes){
  const [path,sha]=LS_FILES[k], url=LS_CDN+path; let cache=null; try{cache=await caches.open(LS_CACHE);}catch(e){}
  let res=cache&&await cache.match(url), buf=res&&await res.arrayBuffer();
