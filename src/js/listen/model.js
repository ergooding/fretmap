// ---- the model's files: pinned versions, checked against these hashes (the npm packages' own bytes, which jsDelivr serves)
const LS_CDN='https://cdn.jsdelivr.net/npm/', LS_CACHE='fretmap-listen-v1';
const LS_FILES={
  core:['@tensorflow/tfjs-core@4.22.0/dist/tf-core.min.js','0924438788ff7da57b14d0f7c45a05d81611a5a4b52653da6d065e86d348757c'],
  conv:['@tensorflow/tfjs-converter@4.22.0/dist/tf-converter.min.js','0cf35a2982b637997e8cae097c991c0123b7d5393b3d45730aa732b907c6cd1b'],
  wasm:['@tensorflow/tfjs-backend-wasm@4.22.0/dist/tf-backend-wasm.min.js','691bbec0ef8b5a7f17f212e9c5d85832030f90d030b46e99acb4dea1fb16f009'],
  simd:['@tensorflow/tfjs-backend-wasm@4.22.0/dist/tfjs-backend-wasm-simd.wasm','77ebb28a6d34f371dbbf2086b7f2de8994acd8ea5a3cf1fa24d2c26c840cac7b'],
  plain:['@tensorflow/tfjs-backend-wasm@4.22.0/dist/tfjs-backend-wasm.wasm','70a5d516060464e5269f01c74bac1772d6b8ab6cb612acf16b5cdaf61f78d892'],
  mj:['@spotify/basic-pitch@1.0.1/model/model.json','1ed1aaee3409ec1dc098c8b01f430c0911f6fe9412e7af8086750f9e8f302f68'],
  mw:['@spotify/basic-pitch@1.0.1/model/group1-shard1of1.bin','b142a95737a52e1e412d5f92e73d8bb80dfe8d04941acc0702f11f4524fb377c']};
const LS_CAP_MB=1024, LS_KEEP=20; // takes: at most this much in all, and the newest 20 of each loop (starred ones are always kept)
// Matching rules (the plan's first draft): on time within 35 ms; early or late up to 120 ms; a chord's notes may spread 80 ms
const LS_OK=35, LS_WIN=120, LS_STRUM=80, LS_ON=0.3, LS_WRONG=0.5, LS_XTRA=0.5; // ms; onset strengths 0-1
// what the model reports where the input is this far under the take's playing level is hiss, not playing (dB)
const LS_GATE=30;
// Basic Pitch's onset peaks sit about 5 ms before the real attack on plucked test notes (tests/listen-model.js measures it); put back
const LS_BP_OFF=-5;
// No latency for this input (never checked; callers pass null): the take's own steady offset, found the way Check latency finds it: for each
// written note, the strongest onset of its pitch within -60..400 ms of it; the busiest 10 ms bin (±20 ms); the median near it.
// Needs at least 6 such notes and a third of the take's. Without it an unchecked input marks most notes late, or misses them.
function lsLatGuess(meta){
  const by={}; (meta.cand||[]).forEach(c=>{ if(!c[3]&&c[2]>=LS_ON*100) (by[c[0]]=by[c[0]]||[]).push(c); });
  const d=[], hist=new Map(); let n=0;
  (meta.exp||[]).forEach(x=>{ if(x[7]&7) return; n++; let top=null; for(const c of by[x[4]]||[]){ const v=c[1]-LS_BP_OFF-x[0]; if(v>=-60&&v<=400&&(!top||c[2]>top[0])) top=[c[2],v]; }
    if(top){ d.push(top[1]); const b=Math.round(top[1]/10); hist.set(b,(hist.get(b)||0)+1); } });
  let best=null, bc=0; hist.forEach((_,b)=>{ let c=0; for(let k=b-2;k<=b+2;k++) c+=hist.get(k)||0; if(c>bc){bc=c; best=b;} });
  if(best==null) return null; const near=d.filter(v=>Math.abs(v-best*10)<=40).sort((a,b)=>a-b);
  if(near.length<6||near.length<n/3) return null;
  return Math.max(0,Math.min(400,Math.round(near[Math.floor(near.length/2)])));
}
const LS={rec:null, take:null, w:null, wState:'', wPct:0, wErr:'', view:null, pass:0, pb:null, metas:[], byE:new Map(), used:0, lvl:[0,0], cal:null, devs:null, inErr:''};
