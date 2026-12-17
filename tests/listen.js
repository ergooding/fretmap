// Listen checks (fast, part of npm test): recording takes and checking them against the highway, without a guitar or the model.
// What the highway queues while a take records, the matcher's marks and bar results on planted mistakes, the suggestion,
// the Ogg/Opus file the take is kept in, the latency check's onset finder, the resampler, the takes' store and the Listen UI.
// The model itself runs in tests/listen-model.js (regression suite).
const {JSDOM}=require('jsdom');
const fs=require('fs'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const IDB=require('fake-indexeddb');
let bad=0; const fail=(k,m)=>{bad++; console.log('FAIL',k,m===undefined?'':m);}, ok=(c,k,m)=>{if(!c) fail(k,m);};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fx=f=>{const b=fs.readFileSync(path.join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
function mk(opts={}){
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
    w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}}); w.__now=0;
    const node=()=>({type:'',connect(){},disconnect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,sampleRate:48000,createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),createDynamicsCompressor:()=>({...node(),threshold:{value:0},ratio:{value:0}}),resume(){}}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    w.indexedDB={open:(n,v)=>{if(n!=='fretmap-gp'&&n!=='fretmap-takes') throw new Error('not in tests'); return IDB.indexedDB.open(n,v);}};
    if(opts.input){ // an input that opens: two devices, a stereo track, a graph that records what connects to what
      const A=w.AudioContext; w.__g=[]; w.AudioContext=function(){ const c=A(); c.audioWorklet={addModule:async()=>{}};
        c.createMediaStreamSource=()=>({kind:'src',to:[],connect(n){this.to.push(n);},disconnect(){}});
        c.createGain=()=>{ const n={kind:'gain',to:[],connect(x){this.to.push(x);},disconnect(){},gain:{value:1,setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(v){this.value=v;}}}; w.__g.push(n); return n; }; return c; };
      w.AudioWorkletNode=function(){ return {kind:'tap',port:{msgs:[],postMessage(m){this.msgs.push(m);}},connect(){},disconnect(){}}; };
      const devs=[{kind:'audioinput',deviceId:'d1',label:'Interface 1-2'},{kind:'audioinput',deviceId:'d2',label:'Interface 3'}];
      Object.defineProperty(w.navigator,'mediaDevices',{value:{enumerateDevices:async()=>devs,getUserMedia:async c=>{ const id=c.audio.deviceId&&c.audio.deviceId.exact||'d1'; w.__cons=c.audio;
        const tr={label:devs.find(d=>d.deviceId===id).label,getSettings:()=>({deviceId:id,channelCount:2}),addEventListener(){},stop(){}}; return {getAudioTracks:()=>[tr],getTracks:()=>[tr]}; }}}); }
    if(opts.mic){ w.AudioWorkletNode=function(){}; Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:()=>Promise.reject(Object.assign(new Error('denied'),{name:'NotAllowedError'})),enumerateDevices:async()=>[]}}); }
    w.addEventListener('error',e=>errs.push(e.message));}});
  return {dom,errs,w:dom.window,d:dom.window.document};
}
(async()=>{
  const {errs,w,d}=mk(); await wait(60); const X=w.__fretDebug;
  const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};

  // ---- the matcher on a hand-made take: 8 single notes and a 3-note chord, at 120 bpm (500 ms a beat), latency 20 ms
  // exp rows: [ms, q, string, fret, midi, notes in chord, length ms, flags, bend, pass, bar]
  const E=[[0,0,3,2,57,1,450,0,0,1,0],[500,1,3,4,59,1,450,0,0,1,0],[1000,2,2,1,60,1,450,0,0,1,0],[1500,3,2,3,62,1,450,0,0,1,0],
    [2000,4,1,0,64,1,450,0,0,1,1],[2500,5,1,1,65,1,450,4,0,1,1],[3000,6,1,3,67,1,450,0,0,1,1],[3500,7,2,1,60,1,450,0,0,1,1],
    [4000,8,5,0,45,3,900,0,0,1,2],[4000,8,4,2,52,3,900,0,0,1,2],[4000,8,3,2,57,3,900,0,0,1,2]];
  const lat=20, C=[[57,0+lat+5,90,0],[59,500+lat+70,90,0],[60,1000+lat-50,80,0],/* 62 missed */[64,2000+lat+10,90,0],/* 65 is a hammer-on target: missed → not sure */
    [68,3000+lat+5,85,0]/* a wrong note: 68 where 67 should be */,[60,3500+lat,90,0],[45,4000+lat+10,90,0],[52,4000+lat+40,80,0],/* 57 of the chord missing; 45 is its octave? no: A2 and A3 */
    [76,2000+lat+5,70,0]/* 64+12: an overtone, not an extra */,[80,3700+lat,80,0]/* an extra note nothing explains */,[57,4000+lat+60,30,1]];
  const meta={secs:5,lat,exp:E,cand:C.map(c=>[c[0],c[1]+X.LS_BP_OFF,c[2],c[3]])};
  let R=X.lsMatch(meta,lat); const k=i=>R.mk[i].k;
  ok(k(0)==='ok'&&Math.abs(R.mk[0].dt-5)<=1,'match: on time',JSON.stringify(R.mk[0]));
  ok(k(1)==='late'&&Math.abs(R.mk[1].dt-70)<=1,'match: late',JSON.stringify(R.mk[1]));
  ok(k(2)==='early'&&Math.abs(R.mk[2].dt+50)<=1,'match: early',JSON.stringify(R.mk[2]));
  ok(k(3)==='miss','match: missed',k(3)); ok(k(4)==='ok','match: on time 2',k(4));
  ok(k(5)==='unsure','match: a missed hammer-on is not sure, not missed',k(5));
  ok(k(6)==='wrong'&&R.mk[6].heard===68,'match: a wrong note (a semitone off)',JSON.stringify(R.mk[6]));
  ok(k(7)==='ok','match: same pitch again later',k(7));
  ok(k(8)==='ok'&&k(9)==='ok'&&Math.abs(R.mk[9].dt-10)<=1,'match: a strummed chord lands at its first note',JSON.stringify([R.mk[8],R.mk[9]]));
  ok(k(10)==='ok'||k(10)==='late','match: a note start without an onset still counts, inside the strum',JSON.stringify(R.mk[10]));
  ok(R.X.length===1&&R.X[0].m===80,'match: one extra note, the overtone not counted',JSON.stringify(R.X));
  const B=Object.values(R.bars).sort((a,b)=>a.u-b.u).map(b=>b.grade);
  ok(B.join()==='notyet,mostly,clean','match: bar results (70 ms late and one missed: not yet; one wrong: mostly; the chord: clean)',B.join());
  let S=X.lsSum(R); ok(S.total===10&&S.heard===8&&S.miss===1&&S.wrong===1&&S.unsure===1&&S.late===1&&S.early===1&&S.extra===1&&S.sug==='notyet','sum',JSON.stringify(S));
  ok(X.lsSumText(S)==='Heard 8 of 10 · 1 early · 1 late · 1 missed (1 not heard) · 1 wrong','sum text',X.lsSumText(S));
  // no latency for the input: the take's own steady offset is used (Evan, 2026-12-16: notes missed on an input never checked)
  { const E4=[...Array(12)].map((_,i)=>[i*300,i*.5,1,5,57+(i%5)*2,1,280,0,0,1,Math.floor(i/4)]), J=[3,-8,12,-4,0,7,-10,5,2,-6,9,-2];
    const M4={secs:5,exp:E4,cand:E4.map((x,i)=>[x[4],x[0]+85+J[i]+X.LS_BP_OFF,90,0])};
    let R4=X.lsMatch(M4,null); ok(R4.guess!=null&&Math.abs(R4.guess-85)<=6&&R4.mk.every(m=>m.k==='ok'),'latency guess: an unchecked input uses the take\'s offset',JSON.stringify([R4.guess,R4.mk.map(m=>m.k)]));
    ok(/latency \d+ ms, guessed from this take/.test(X.lsSumText(X.lsSum(R4))),'latency guess: said in the summary',X.lsSumText(X.lsSum(R4)));
    R4=X.lsMatch(M4,20); ok(R4.guess==null&&R4.mk.every(m=>m.k==='late'),'latency guess: a checked latency is kept',JSON.stringify(R4.mk.map(m=>m.k)));
    ok(X.lsMatch(M4,0).guess==null,'latency guess: an explicit 0 stays 0'); ok(X.lsLatGuess({exp:E4.slice(0,4),cand:M4.cand.slice(0,4)})==null,'latency guess: not from a handful of notes');
    // why a note was missed: too far off, an octave off, faint, under the hiss gate, nothing
    const E5=[0,600,1200,1800,2400].map((t,i)=>[t,i,1,5,60+i*2,1,500,0,0,1,0]), C5=[[60,250,90,0,-20],[74,610,90,0,-20],[64,1205,20,0,-20],[66,1800,90,0,-70],[50,2600,90,0,-20]];
    const R5=X.lsMatch({secs:4,lvl:-20,exp:E5,cand:C5.map(c=>[c[0],c[1]+X.LS_BP_OFF,c[2],c[3],c[4]])},10), w=R5.mk.map(m=>m.why).join();
    ok(w==='off,oct,weak,quiet,none','missed: why each one',w+' '+R5.mk.map(m=>m.k).join());
    ok(/5 missed \(1 heard over 120 ms off, 1 heard an octave off, 1 heard faintly, 1 lost in the hiss, 1 not heard\)/.test(X.lsSumText(X.lsSum(R5))),'missed: why, in the summary',X.lsSumText(X.lsSum(R5))); }
  {const T=X.lsTiming(R); // timing for the tutor: hits only (not the wrong or unsure notes), a chord once
    ok(T&&T.n===6&&T.early===1&&T.late===1&&Math.abs(T.mean-8)<=1&&T.worst.length===2&&Math.round(T.worst[0].dt)===70&&T.passes.length===1&&!T.drift,'timing: whole take',JSON.stringify(T&&{n:T.n,mean:T.mean,sd:T.sd,e:T.early,l:T.late,w:T.worst.map(z=>z.dt)}));}
  {const E4=[], C4=[]; for(let i=0;i<24;i++){ E4.push([i*500,i,1,0,64,1,450,0,0,1+(i>=12),i%4]); C4.push([64,i*500+Math.round(i*60/23)+X.LS_BP_OFF,90,0]); }
    const T=X.lsTiming(X.lsMatch({secs:13,exp:E4,cand:C4},0));
    ok(T&&T.drift&&T.drift.first<15&&T.drift.last>45&&T.drift.perMin>200&&T.passes.length===2&&T.passes[1].mean>T.passes[0].mean,'timing: drifting later over the take',JSON.stringify(T&&{d:T.drift,p:T.passes.map(o=>o.mean)}));}
  // latency taken off: the same take checked with latency 0 is late everywhere
  R=X.lsMatch(meta,0); ok(R.mk[0].k==='ok'&&R.mk[4].k==='ok'&&R.mk[1].k==='late'&&Math.abs(R.mk[1].dt-90)<=1,'match: latency matters',JSON.stringify(R.mk.slice(0,5)));
  // a clean take, and an octave-doubled chord note
  const E2=[[0,0,3,2,57,1,400,0,0,1,0],[500,1,3,4,59,1,400,0,0,1,0],[1000,2,5,0,45,3,900,0,0,1,1],[1000,2,4,2,52,3,900,0,0,1,1],[1000,2,3,2,57,3,900,0,0,1,1],[1000,2,2,1,57-12+24,3,900,0,0,1,1]];
  E2[5][4]=69; E2[5][5]=4; E2.forEach(e=>{if(e[1]===2) e[5]=4;});
  R=X.lsMatch({secs:3,exp:E2,cand:[[57,3+X.LS_BP_OFF,90,0],[59,505+X.LS_BP_OFF,90,0],[45,1002+X.LS_BP_OFF,90,0],[52,1015+X.LS_BP_OFF,90,0],[57,1030+X.LS_BP_OFF,80,0]]},0);
  ok(R.mk[5].k==='unsure'&&/octave/.test(R.mk[5].why),'match: a chord note doubled an octave away is not sure',JSON.stringify(R.mk[5]));
  S=X.lsSum(R); ok(S.sug==='clean'&&S.heard===5&&S.total===5,'match: clean take suggests Clean',JSON.stringify(S));
  // two notes of one pitch close together each find their own onset (fast 16ths)
  const E3=[0,125,250,375].map((t,i)=>[t,i*.25,1,5,69,1,120,0,0,1,0]);
  R=X.lsMatch({secs:1,exp:E3,cand:[[69,140+X.LS_BP_OFF,90,0],[69,258+X.LS_BP_OFF,90,0],[69,380+X.LS_BP_OFF,90,0]]},0);
  ok(R.mk.map(m=>m.k).join()==='miss,late,ok,ok'||R.mk.map(m=>m.k).join()==='miss,ok,ok,ok','match: fast notes don’t steal each other’s onsets',R.mk.map(m=>m.k+(m.dt|0)).join());

  // ---- Ogg Opus: pages, CRC, granule positions, the Opus head
  const pk=Array.from({length:120},(_,i)=>({data:new Uint8Array(40+(i%7)).fill(i),n:960}));
  const ogg=X.lsOgg(pk,312,48000); let o=0, pages=[];
  while(o<ogg.length){ ok(String.fromCharCode(...ogg.slice(o,o+4))==='OggS','ogg capture pattern at '+o); const ns=ogg[o+26], lac=ogg.slice(o+27,o+27+ns), len=lac.reduce((a,b)=>a+b,0), v=new DataView(ogg.buffer,ogg.byteOffset+o);
    const page=ogg.slice(o,o+27+ns+len), crc=v.getUint32(22,true); page.fill(0,22,26); const T=X.lsCrc(); let c=0; for(const b of page) c=((c<<8)^T[((c>>>24)^b)&255])>>>0;
    pages.push({flags:ogg[o+5],gran:v.getUint32(6,true),crcOk:c===crc,seq:v.getUint32(18,true),first:ogg.slice(o+27+ns,o+27+ns+8)}); o+=27+ns+len; }
  ok(pages.length===5&&pages.every(p=>p.crcOk)&&pages[0].flags===2&&pages.at(-1).flags===4&&pages.every((p,i)=>p.seq===i),'ogg pages',JSON.stringify(pages.map(p=>[p.flags,p.gran,p.crcOk])));
  ok(String.fromCharCode(...pages[0].first)==='OpusHead'&&String.fromCharCode(...pages[1].first)==='OpusTags'&&pages.at(-1).gran===312+120*960&&pages[2].gran===312+50*960,'ogg opus head and granules',JSON.stringify(pages.map(p=>p.gran)));

  // ---- the latency check: muted strums (noise bursts) found to within a few ms; the median gap is the latency
  {const rate=48000, n=rate*6, pcm=new Float32Array(n); let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647*2-1;};
   for(let i=0;i<n;i++) pcm[i]=rnd()*0.002; const clicks=[], f0=96000, lat=0.023;
   for(let k=0;k<12;k++){ const c=(f0/rate)+0.3+k*0.4, t=c+lat+(k%3-1)*0.003; clicks.push(c); const i0=Math.round((t-f0/rate)*rate); for(let i=0;i<rate*0.08&&i0+i<n;i++) pcm[i0+i]+=rnd()*0.5*Math.exp(-i/(rate*0.015)); }
   const on=X.lsOnsets(pcm,rate).map(s=>s+f0/rate), errs=clicks.map((c,k)=>Math.min(...on.map(t=>Math.abs(t-(c+lat+(k%3-1)*0.003))))*1000);
   ok(on.length===12&&Math.max(...errs)<2.5,'latency: strums found',JSON.stringify({n:on.length,max:Math.max(...errs)}));
   const blocks=[]; for(let i=0;i<n;i+=1024) blocks.push({f0:f0+i,pcm:pcm.slice(i,i+1024)});
   const L=X.lsLatFrom(blocks,clicks,rate); ok(L.ok&&Math.abs(L.ms-23)<=2&&L.sd<=4&&L.n===12,'latency: 23 ms measured',JSON.stringify(L));
   const L2=X.lsLatFrom(blocks.map(b=>({f0:b.f0,pcm:b.pcm.map(x=>x*0)})),clicks,rate); ok(!L2.ok&&/Heard 0 of 16/.test(L2.why),'latency: nothing heard says so',JSON.stringify(L2));}

  // ---- the resampler: a 440 Hz sine stays 440 Hz, in time, at the new rate
  {const rs=X.lsResampler(48000,22050), x=Float32Array.from({length:48000},(_,i)=>Math.sin(2*Math.PI*440*i/48000)); let y=[];
   for(let i=0;i<x.length;i+=4096) y.push(...rs.push(x.subarray(i,i+4096),false)); y.push(...rs.push(new Float32Array(0),true));
   let err=0; for(let i=200;i<y.length-200;i++) err=Math.max(err,Math.abs(y[i]-Math.sin(2*Math.PI*440*i/22050)));
   ok(Math.abs(y.length-22050)<=2&&err<0.02,'resampler',JSON.stringify({n:y.length,err}));}

  // ---- recording on the highway: what's queued becomes the take's expected notes, pass by pass, on the audio clock
  X.saved.sound=true; d.querySelector('[data-mode=drill]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); await wait(30); const g=X.gp; X.gpLoopPart(1);
  ok(d.querySelector('#exhead #lspanel details[data-fold=listen]')||d.querySelector('#lspanel details[data-fold=listen]'),'panel: Listen in the highway’s left panel');
  ok(/can’t record/.test(d.getElementById('lspanel').textContent),'panel: says so when the browser can’t record',d.getElementById('lspanel').textContent);
  const T=X.LS.take=X.lsNewTake(g); click(d.querySelector('[data-act=play]')); w.clearInterval(g.timer);
  const t0=g.count.t0; T.t0=t0-0.05; T.f0=Math.round(T.t0*48000); T.rate=48000;
  const stop=w.__now+30; while(w.__now<stop){w.__now+=0.02; X.gpSchedule(); X.gpFrame();}
  T.f0=null; click(d.querySelector('[data-act=play]')); ok(!X.LS.take,'record: pause ends the take'); // no samples came in, so nothing is saved: the test makes the record itself
  T.n=Math.round((w.__now-T.t0)*48000); T.secs=T.n/48000;
  const B1=g.bars[g.loop[0]], B2=g.bars[g.loop[1]], inLoop=g.ev.filter(e=>e.q0>=B1.q0-1e-9&&e.q0<B2.q1-1e-9), perPass=inLoop.reduce((a,e)=>a+e.notes.filter(n=>!n.tie).length,0);
  const m=X.lsMeta(T), p1=m.exp.filter(x=>x[9]===1);
  ok(m.exp.length>perPass&&p1.length===perPass,'record: the loop’s notes, each pass',JSON.stringify({all:m.exp.length,perPass,p1:p1.length}));
  ok(Math.abs(p1[0][0]-50)<=1&&p1.every(x=>x[1]>=B1.q0-1e-9&&x[1]<B2.q1),'record: times from the take’s first sample, places in the loop',JSON.stringify(p1.slice(0,3)));
  const passes=Math.max(...m.exp.map(x=>x[9])); {const p2=m.exp.filter(x=>x[9]===2).length; ok(passes>=2&&p2>0&&p2<=perPass&&m.exp.filter(x=>x[9]===2).every((x,i)=>x[1]===p1[i][1]&&x[0]>p1.at(-1)[0]),'record: a second pass, the same notes later',JSON.stringify({passes,p2}));}
  const sh=e=>X.gp.ev.find(v=>Math.abs(v.q0-e[1])<1e-6), one=p1.find(e=>e[5]===1), ev=sh(one), nn=ev.notes.find(n=>n.s===one[2]);
  ok(nn&&one[3]===nn.f&&one[4]===X.gpMidi(nn),'record: each note’s string, fret and sounding pitch',JSON.stringify(one));
  ok(m.map.length>20&&m.map.every((r,i)=>!i||r[0]>=m.map[i-1][0]),'record: the highway’s place over time',m.map.length);
  ok(Math.abs(X.lsQAt(m,p1[3][0])-p1[3][1])<0.05,'record: the place at a note’s time is that note',JSON.stringify([X.lsQAt(m,p1[3][0]),p1[3][1]]));
  // a perfect take of it, but for two planted slips in pass 1: one late, one missed
  const late=p1.findIndex(x=>x[5]===1), miss=p1.findIndex((x,i)=>i>late+1&&x[5]===1);
  m.cand=m.exp.filter(x=>!(x[9]===1&&(x===p1[miss]))).map(x=>[x[4],x[0]+(x===p1[late]?70:3)+X.LS_BP_OFF,90,0]); m.lat=0; m.eids=[];
  R=X.lsMatch(m,0); const mk1=R.exp.filter(x=>x.p===1).map(x=>R.mk[x.i].k);
  ok(mk1[late]==='late'&&mk1[miss]==='miss'&&mk1.filter(k=>k==='ok').length===mk1.length-2,'record → match: the planted slips are marked, the rest on time',mk1.join());
  m.sum=X.lsSum(R); ok(m.sum.sug==='notyet'||m.sum.sug==='mostly','record → match: a suggestion',m.sum.sug);

  // ---- the file on the fretboard (View: Fretboard over the highway): the Drill neck lights what sounds now, the rest stays
  { const vb=d.querySelector('#hwh [data-act=gpview][data-v=neck]'); ok(vb,'file view: the toggle over the highway'); click(vb);
    const nb=d.querySelector('.neck-box'); ok(X.gvNeck()&&nb.classList.contains('gp')&&nb.classList.contains('gpn')&&!d.getElementById('gpsheet').hidden&&!d.getElementById('gpov').hidden,'file view: the neck in the highway’s place, strip and notation kept');
    const e=g.ev.find(e=>e.notes.some(n=>!n.tie&&!n.dead)); g.cur=e.q0+1e-4; g.gvKey=null; X.gvDraw();
    const lit=e.notes.filter(n=>!n.tie&&!n.dead).every(n=>{const c=d.querySelector(`#neck .cell[data-s="${6-n.s}"][data-f="${n.f}"] .dot`); return c&&!c.classList.contains('faint');});
    ok(lit,'file view: the notes sounding now are lit on their strings and frets');
    ok(d.querySelector('#pbar [data-act=play]')&&d.getElementById('lspanel')&&d.getElementById('gppass')!==undefined,'file view: play bar and Listen stay');
    click(d.querySelector('#hwh [data-act=gpview][data-v=hw]')); ok(!X.gvNeck()&&!nb.classList.contains('gpn'),'file view: back to the highway'); }
  // ---- kept in this browser, listed, shown, starred, deleted
  m.size=1234; await X.lsPut(m,new Uint8Array([1,2,3])); await X.lsLoad(); X.render(); await X.lsView(m.id,true);
  ok(X.LS.view&&X.LS.view.id===m.id&&X.LS.pass===passes-1,'view: the last whole pass',JSON.stringify({p:X.LS.pass,passes}));
  const bar=()=>d.getElementById('lsbar')?.textContent.replace(/\s+/g,' ')||'';
  ok(/Take 1/.test(bar())&&/Heard \d+ of \d+/.test(bar())&&/pass \d of \d/.test(bar()),'view: the play bar line',bar());
  click(d.querySelector('[data-act=gplspass][data-v="-1"]')); ok(X.LS.pass===passes-2||passes===2&&X.LS.pass===1,'view: pass before',X.LS.pass);
  {const s1=X.lsSum(X.LS.R,1); X.LS.pass=1; X.render(); ok(new RegExp(`Heard ${s1.heard} of ${s1.total}`).test(bar())&&/1 late · 1 missed/.test(bar()),'view: pass 1 shows its slips',bar());}
  ok(/Takes of bars/.test(d.getElementById('lspanel').textContent)&&d.querySelectorAll('#lspanel .lstake').length===1,'panel: the take is listed',d.getElementById('lspanel').textContent);
  click(d.querySelector('#lspanel [data-act=gplsstar]')); await wait(40); ok((await X.lsLoad()).find(x=>x.id===m.id).star,'star keeps it');
  // the suggestion outlines a result button when the take is this stretch's
  m.eids=[g.lgLast].filter(Boolean); m.star=true; await X.lsPut(m); await X.lsLoad(); await X.lsView(m.id); X.render();
  const sug=d.querySelector('#gppass .rg.sug'); ok(sug&&sug.dataset.v===X.LS.view.sum.sug&&/suggests this one/.test(sug.dataset.tip),'suggestion: a dashed outline on the result button',sug&&sug.outerHTML);
  ok(X.LS.byE.get(g.lgLast)===m.id,'history: the run links to its take');
  { const e=X.findEntry(g.lgLast), tx=e?X.tuEntryText(e):''; // the tutor gets the take's counts and the bars that weren't clean (never the audio)
    ok(/Listen's check of the take recorded at \d+:\d\d:\d\d/.test(tx)&&new RegExp(`${m.sum.heard} of ${m.sum.total} notes heard`).test(tx)&&/1 late/.test(tx)&&/1 missed/.test(tx)&&/not clean: bar \d+ \(pass 1 /.test(tx)&&!/undefined|NaN/.test(tx),'tutor: a result carries its take\'s check',tx); }
  { const e=X.findEntry(g.lgLast), tx=e?X.tuEntryText(e):''; // and how early or late it was, with bars and beats
    ok(/timing of the heard notes against the click \(ms; \+ = late/.test(tx)&&/whole take avg [+-]?\d+ ms, spread ±\d+ ms/.test(tx)&&/furthest off: bar \d+ beat \d[^,;]* \+\d+ ms/.test(tx)&&/per bar: bar \d+ avg/.test(tx)&&!/undefined|NaN/.test(tx),'tutor: a result carries its take\'s timing',tx.slice(tx.indexOf('timing'))); }
  // tidy: the newest 20 of a loop are kept, starred ones always
  for(let i=0;i<22;i++) await X.lsPut({...m,id:'kx'+i,at:m.at+1000+i,star:false,eids:[],size:10},new Uint8Array(1));
  const gone=await X.lsTidy(); const left=(await X.lsLoad()).filter(x=>x.skill===m.skill);
  ok(gone.length===2&&gone.includes('kx0')&&gone.includes('kx1')&&left.length===21&&left.some(x=>x.id===m.id),'tidy: newest 20 a loop, plus starred',JSON.stringify({gone,n:left.length}));
  X.render(); click(d.querySelector('#lspanel [data-act=gplsdel][data-id=kx21]')); click(d.querySelector('#lspanel [data-act=gplsdel][data-id=kx21]')); await wait(60);
  ok(!(await X.lsLoad()).some(x=>x.id==='kx21'),'delete: two clicks');
  click(d.querySelector('#lsbar [data-act=gplsview]')); ok(!X.LS.view&&!d.querySelector('#lsbar .lshd'),'view: ✕ hides the marks');
  ok(!/undefined|NaN|\[object/.test(d.querySelector('.app').textContent),'no bad text');
  ok(!errs.length,'errors',errs.join(' | ')); w.close();

  // ---- Drill's takes (Evan, 2026-12-16: the drills that aren't tabs get takes too): Drill's own clock queues the notes
  { const {errs,w,d}=mk(); await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    X.saved.sound=true; click(d.querySelector('[data-mode=drill]')); await wait(20);
    ok(d.querySelector('#exhead #lspanel details[data-fold=listen]'),'drill: Listen in Drill’s left panel');
    const run=async secs=>{ click(d.querySelector('[data-act=play]')); w.clearInterval(X.met.timer); const T=X.LS.take=X.lsNewTakeD(); T.t0=w.__now; T.f0=Math.round(T.t0*48000); T.rate=48000;
      const stop=w.__now+secs; while(w.__now<stop){w.__now+=0.02; X.schedule();}
      if(X.lg.cur) X.lg.cur.t0-=60000; T.f0=null; click(d.querySelector('[data-act=play]')); ok(!X.LS.take,'drill: pause ends the take');
      T.n=Math.round((w.__now-T.t0)*48000); T.secs=T.n/48000; return T; };
    const seq=X.st.seq.slice(), notes=seq.map((n,k)=>({n,k})).filter(x=>!x.n.rest&&!x.n.chord);
    const T=await run(60*4*notes.length/X.saved.bpm/X.D.sub*1.6+3), m=X.lsMeta(T), p1=m.exp.filter(x=>x[9]===1);
    ok(m.src==='drill'&&p1.length===notes.length,'drill record: every note of the line, pass 1',JSON.stringify({src:m.src,p1:p1.length,n:notes.length}));
    ok(p1.every((x,i)=>{const n=notes[i].n; return x[11]===notes[i].k&&x[2]===6-n.s&&x[3]===n.f&&x[4]===X.MIDI[n.s]+X.capo()+n.f;}),'drill record: step, string (1 = high e), fret and pitch',JSON.stringify(p1.slice(0,2)));
    ok(m.exp.some(x=>x[9]===2)&&m.exp.filter(x=>x[9]===2).every((x,i)=>x[11]===p1[i][11]&&x[0]>p1.at(-1)[0]),'drill record: a second pass, the same steps later');
    {const step=60000/X.saved.bpm/X.D.sub; ok(Math.abs((p1[1][0]-p1[0][0])-step*(notes[1].k-notes[0].k))<=2&&Math.abs(p1[1][1]-notes[1].k/X.D.sub)<1e-3,'drill record: times on the click, places in quarters',JSON.stringify([p1[0],p1[1]]));}
    ok(m.eids.length===1&&X.lg.last&&m.eids[0]===X.lg.last.id,'drill record: linked to the logged run',JSON.stringify(m.eids));
    // a perfect take but for one planted late note in pass 1
    const late=2; m.cand=m.exp.map(x=>[x[4],x[0]+(x===p1[late]?80:3)+X.LS_BP_OFF,90,0]); m.lat=0;
    const R=X.lsMatch(m,0); m.sum=X.lsSum(R); ok(R.mk[p1[late]&&R.exp.find(e=>e.p===1&&e.q===p1[late][1]).i].k==='late'&&m.sum.late===1,'drill match: the planted late note',JSON.stringify(m.sum));
    m.size=100; await X.lsPut(m,new Uint8Array([1,2,3])); await X.lsLoad(); X.render(); await X.lsView(m.id,true); X.LS.pass=1; X.render();
    const bar=()=>d.getElementById('lsbar')?.textContent.replace(/\s+/g,' ')||'';
    ok(/Take 1/.test(bar())&&/1 late/.test(bar()),'drill view: the take’s line in Drill’s play bar',bar());
    const mk1=d.querySelectorAll('#tab b.lsk'); ok(mk1.length===notes.length&&d.querySelectorAll('#tab b.lsk.late').length===1&&d.querySelector(`#tab .tcol[data-j="${notes[late].k}"] b.lsk.late`),'drill view: rings on the tab, the late one orange',mk1.length);
    ok(/Takes of this drill/.test(d.getElementById('lspanel').textContent)&&/\d+ bpm/.test(d.querySelector('#lspanel .lstake').textContent),'drill panel: the take is listed with its tempo',d.getElementById('lspanel').textContent.replace(/\s+/g,' '));
    const sug=d.querySelector('#runres .rg.sug'); ok(sug&&sug.dataset.v===m.sum.sug,'drill suggestion: a dashed outline on the result button',sug&&sug.outerHTML);
    { const tx=X.tuEntryText(X.lg.last); ok(/Listen's check of the take/.test(tx)&&/1 late/.test(tx)&&/bar \d+ of the line/.test(tx)&&!/undefined|NaN/.test(tx),'drill tutor: the run carries its take\'s check',tx); }
    ok(X.LS.byE.get(X.lg.last.id)===m.id,'drill history: the run links to its take');
    d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'c',bubbles:true})); ok(X.gradeOf(X.lg.last)==='clean','drill keys: C marks the run Clean'); X.gradeEntry(X.lg.last,'',X.lg.last.bpm[1]); X.render();
    click(d.querySelector('[data-act=play]')); ok(/0 passes · 0:0\d/.test(d.getElementById('dtally')?.textContent||''),'drill tally: passes and time while it plays',d.getElementById('dtally')?.textContent); click(d.querySelector('[data-act=play]'));
    // ---- the same drill on the highway (View: Highway): Drill's rows, play bar and take stay; the line scrolls on the highway
    {const vb=d.querySelector('.toolbar [data-act=dview][data-v=hw]'); ok(vb&&vb.getAttribute('aria-pressed')==='false','view: the toggle under the neck, Fretboard first'); click(vb);}
    ok(X.dhOn()&&!d.getElementById('hw').hidden&&d.getElementById('gpov').hidden&&!d.getElementById('hwh').hidden&&d.querySelector('.neck-box').classList.contains('gp'),'view: Highway shows the highway, not the whole-song strip');
    ok(d.querySelector('#exhead [data-row]')&&d.getElementById('tab')&&d.querySelector('#pbar [data-act=play]')&&d.getElementById('lsbar')&&!d.getElementById('gphead').textContent.trim(),'view: Drill’s rows, tab, play bar and take line stay');
    {const g=X.dhGet(), ns=g.ev.reduce((a,e)=>a+e.notes.length,0), want=notes.length*(X.dhSameNext()?2:1);
     ok(g.drill&&ns===want&&g.ev[0].q0===notes[0].k/X.D.sub&&g.ev[0].notes[0].s===6-notes[0].n.s&&g.ev[0].notes[0].f===notes[0].n.f,'view: the highway holds Drill’s notes, step for step',JSON.stringify({ns,want}));
     ok(g.bars.every(b=>b.q1-b.q0===4),'view: 4/4 bars');}
    ok(/Bar 1 of \d+ · beat 1/.test(d.getElementById('dhWhere').textContent),'view: where on the line',d.getElementById('dhWhere').textContent);
    {click(d.querySelector('[data-act=play]')); w.clearInterval(X.met.timer); const st0=w.__now; for(let i=0;i<120;i++){w.__now+=0.02; X.schedule(); w.__fretDebug.st.playing&&w.requestAnimationFrame;}
     X.st.dhAt=null; const q0=X.dhCur(); X.st.dhAt={t:w.__now,q:2,q1:2.5}; w.__now+=0.1; const q1=X.dhCur();
     ok(q1>2&&q1<=2.5,'view: the place moves on at the tempo between steps',JSON.stringify({q0,q1})); click(d.querySelector('[data-act=play]'));}
    click(d.querySelector('.toolbar [data-act=dview][data-v=neck]')); ok(!X.dhOn()&&d.getElementById('hw').hidden&&!d.querySelector('.neck-box').classList.contains('gp'),'view: back to the fretboard');
    // a progression's strums: every string down, the top four up, a chuck not checked
    X.D.line='prog'; X.D.prog='pop'; X.D.plan='strum'; X.refresh(); X.regen(); await wait(10);
    const T2=await run(12), m2=X.lsMeta(T2), ch=m2.exp.filter(x=>x[5]>1);
    const downs=X.st.seq.filter(n=>n.chord&&X.stepKind(n.strum)!=='.'&&(n.down??n.k%2===0)), ups=X.st.seq.filter(n=>n.chord&&X.stepKind(n.strum)!=='.'&&!(n.down??n.k%2===0));
    ok(ch.length&&m2.exp.every(x=>x[2]>=1&&x[2]<=6),'drill record: strums are checked as chords',ch.length);
    ok(!ups.length||m2.exp.some(x=>x[9]===1&&x[5]<=4&&x[5]>1&&m2.exp.filter(y=>y[0]===x[0]).every(y=>y[2]<=4)),'drill record: an upstroke reaches the top four strings',JSON.stringify(ups.length));
    {X.saved.dView='hw'; X.render(); const g=X.dhGet(), names=[...new Set(X.cur.prog.map(p=>p.ch.name))], lane=[...new Set(g.chords.filter(c=>!c.none).map(c=>c.name))];
     ok(X.dhOn()&&g.ev.some(e=>e.notes.length>=4)&&names.every(n=>lane.includes(n)),'view: a progression on the highway, strums as chords, its chords named above',JSON.stringify({names,lane}));
     const up=X.st.seq.findIndex(n=>n.chord&&X.stepKind(n.strum)!=='.'&&!(n.down??n.k%2===0)); if(up>=0){const e=g.ev.find(e=>Math.abs(e.q0-X.lsQD(up))<1e-6); ok(e&&e.notes.every(n=>n.s<=4),'view: an upstroke shows the top four strings',JSON.stringify(e&&e.notes.map(n=>[n.s,n.f])));}
     X.saved.dView=''; X.render();}
    ok(!/undefined|NaN|\[object/.test(d.querySelector('.app').textContent),'drill: no bad text');
    ok(!errs.length,'drill errors',errs.join(' | ')); w.close(); }
  // ---- a tab exercise (Evan, 2026-12-17: the exercises that aren't songs must let you switch Listen on and off too)
  { const {errs,w,d}=mk({input:true}); await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    click(d.querySelector('[data-mode=drill]')); await wait(20);
    X.exStart({ex:'tab',set:{tab:{name:'Fingers',tempo:84,time:'4/4',tuning:[40,45,50,55,59,64],capo:0,bars:['4:2/7 4:2/7 4:6/8 4:6/6+5/6']}}}); await wait(20); X.render();
    const sw=()=>d.querySelector('#exhead #lspanel [data-act=gplsrec]');
    ok(X.st.gp&&X.st.gp.tab&&sw(),'tab exercise: Listen with its Record takes switch in the left panel');
    ok(/against the tab\./.test(sw()?.dataset.tip||''),'tab exercise: the switch says it checks takes against the tab',sw()?.dataset.tip);
    const was=!!X.saved.lsRec; click(sw()); await wait(10); ok(!!X.saved.lsRec===!was&&sw()&&sw().getAttribute('aria-pressed')===String(!was),'tab exercise: the switch turns Record takes on');
    click(sw()); await wait(10); ok(!!X.saved.lsRec===was,'tab exercise: and off again');
    ok(!errs.length,'tab exercise errors',errs.join(' | ')); w.close(); }

  // ---- with an input API: Record takes asks for the input; a refusal is explained
  {const {errs,w,d}=mk({mic:true}); await wait(60); const X=w.__fretDebug; X.saved.sound=true;
   d.querySelector('[data-mode=drill]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); await wait(30);
   const rec=d.querySelector('#lspanel [data-act=gplsrec]'); ok(rec&&rec.getAttribute('aria-pressed')==='false','mic: Record takes off by default');
   rec.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await wait(60);
   const t=d.getElementById('lspanel').textContent;
   ok(X.saved.lsRec&&/Input/.test(t)&&/Settings ›/.test(t)&&/Level/.test(t)&&/wasn’t allowed to use the input/.test(t),'mic: the rows show, and a refusal is explained',t.replace(/\s+/g,' ').slice(0,400));
   // Settings › Audio input (Evan, 2026-12-14): the input, its channel per input, the monitor, latency by hand
   d.querySelector('#lspanel [data-act=gplsset]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await wait(60);
   const S=d.getElementById('setpage'); ok(X.st.setOn&&!S.hidden&&d.querySelector('.app').classList.contains('m-set')&&S.querySelector('#setIn')&&S.querySelector('#setMon')&&S.querySelector('#setLatCard'),'settings: Listen’s Settings › opens Audio input',S.textContent.replace(/\s+/g,' ').slice(0,300));
   ok(w.getComputedStyle(d.getElementById('panel')).display==='none'&&d.querySelector('.app').classList.contains('m-set'),'settings: the tab steps aside');
   const chB=S.querySelector('[data-sa=ch][data-v=R]'); chB.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
   ok(X.saved.lsChs&&X.saved.lsChs[X.saved.lsIn?X.saved.lsIn.label||X.saved.lsIn.id||'default':'default']==='R'&&X.saved.lsCh==='R'&&S.querySelector('[data-sa=ch][data-v=R]').getAttribute('aria-pressed')==='true','settings: the channel is remembered for this input',JSON.stringify(X.saved.lsChs));
   X.saved.lsIn={id:'other',label:'Other input'}; X.saved.lsChN={'Other input':1}; X.setRender();
   ok(X.lsMono()&&/Mono/.test(S.querySelector('#setInCard').textContent)&&!S.querySelector('[data-sa=ch]')&&S.querySelectorAll('.smeter:not(.sscale)').length===1,'settings: a mono input has no channel to pick and one meter');
   X.saved.lsIn=null; X.saved.lsChN={}; X.setRender(); ok(S.querySelector('[data-sa=ch][data-v=R]').getAttribute('aria-pressed')==='true','settings: the first input’s channel comes back');
   X.lsLatSet(40); ok(X.lsLatOf('default')===40&&/40/.test(S.querySelector('#setLatV').textContent)&&/Set by hand/.test(S.textContent),'settings: latency set by hand',S.querySelector('#setLatSrc').textContent);
   X.saved.lsLat.default.ms=23; X.lsLatSet(23); ok(X.lsLatOf('default')===23&&X.saved.lsLat.default.set==null,'settings: back to the measured value');
   X.setMonTap({lvl:[0.5,1],wv:[0.1,0.2,1]}); ok(X.SM.clip[1]&&!X.SM.clip[0]&&X.SM.pk[0]===0.5,'settings: the monitor holds peaks and latches clipping');
   for(const sec of ['sound','tutor','data','display','audio']){ S.querySelector(`[data-sa=sec][data-v=${sec}]`).dispatchEvent(new w.MouseEvent('click',{bubbles:true})); ok(X.saved.setSec===sec&&S.querySelectorAll(".setmain").length===1&&!/undefined|NaN|\[object/.test(S.textContent),`settings: ${sec} shows on its own`,(S.textContent.match(/.{0,80}(undefined|NaN|\[object).{0,40}/)||[""])[0]); }
   ok(/Gist/.test((S.querySelector('[data-sa=sec][data-v=data]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})),S.textContent))&&S.querySelector('[data-act=lgexport]'),'settings: sync and backup moved here');
   S.querySelector('[data-sa=close]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); ok(!X.st.setOn&&S.hidden&&d.getElementById('lspanel'),'settings: Back returns to the highway');
   ok(!errs.length,'mic errors',errs.join(' | ')); w.close();}
  // ---- Input gain (Evan, 2026-12-15): per input, a GainNode between the input and the tap, live; clipping told apart before and after it
  {const {errs,w,d}=mk({input:true}); await wait(60); const X=w.__fretDebug;
   X.saved.lsIn={id:'d1',label:'Interface 1-2'}; const r=await X.lsOpen();
   ok(!w.__cons.echoCancellation&&!w.__cons.noiseSuppression&&!w.__cons.autoGainControl,'gain: the browser’s voice processing is off',JSON.stringify(w.__cons));
   ok(r.gain&&r.src.to[0]===r.gain&&r.gain.to[0]===r.node&&r.gain.gain.value===1,'gain: input → gain → tap, 0 dB to start');
   X.setOpen('audio'); await wait(20); const S=d.getElementById('setpage'), R=S.querySelector('#setGainR');
   ok(R&&S.querySelector('#setGainN')&&S.querySelector('[data-sa=gauto]')&&!S.querySelector('[data-sa=gauto]').disabled,'gain: the row shows in Settings › Audio input');
   R.value='12'; R.dispatchEvent(new w.Event('input',{bubbles:true}));
   ok(Math.abs(r.gain.gain.value-Math.pow(10,12/20))<1e-9&&S.querySelector('#setGainN').value==='12','gain: the slider sets the GainNode live',r.gain.gain.value);
   R.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.lsGain['Interface 1-2']===12&&X.lsGain()===12,'gain: kept for this input',JSON.stringify(X.saved.lsGain));
   // what the tap hears is the input times the gain: a 0.1 peak reads as 0.1·10^(12/20) on the meters, and the input's own peak is that over the gain
   const lin=X.lsGainNow(), sig=0.1*lin; X.SM.gT=X.SM.rT=0; X.setMonTap({lvl:[sig,0],wv:[sig]});
   ok(Math.abs(X.SM.last[0]-0.398)<0.001&&Math.abs(X.SM.rbuf[X.SM.head]-0.1)<1e-6,'gain: the meters read after gain, Auto reads before',JSON.stringify([X.SM.last[0],X.SM.rbuf[X.SM.head]]));
   X.setMonTap({lvl:[1,0],wv:[1]}); X.setGainWarn(); const W=S.querySelector('#setGainW');
   ok(!W.hidden&&W.textContent==='Clipping, lower the gain','gain: clipping after gain',W.textContent);
   W.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); ok(W.hidden,'gain: a click clears the warning');
   X.setMonTap({lvl:[lin,0],wv:[lin]}); X.setGainWarn(); ok(/before fretmap/.test(W.textContent),'gain: clipping before fretmap is told apart',W.textContent);
   X.SM.rT=X.SM.gT=0; X.SM.rbuf.fill(0); X.SM.rbuf[5]=0.05; X.setGainAuto(); ok(X.lsGain()===Math.round(-12-20*Math.log10(0.05))&&Math.abs(r.gain.gain.value-Math.pow(10,X.lsGain()/20))<1e-9,'gain: Auto brings the loudest peak to about −12 dB',X.lsGain());
   const g1=X.lsGain(); X.lsInPick('d2'); await wait(40);
   ok(X.lsGain()===0&&X.LS.rec&&X.LS.rec.gain.gain.value===1,'gain: another input has its own gain',X.lsGain());
   X.lsInPick('d1'); await wait(40); ok(X.lsGain()===g1&&Math.abs(X.LS.rec.gain.gain.value-Math.pow(10,g1/20))<1e-9,'gain: the first input’s gain comes back',X.lsGain());
   X.saved.lsRec=true; X.setClose(true); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); d.querySelector('[data-mode=drill]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await wait(30); X.render();
   const lp=d.getElementById('lspanel'); ok(lp&&new RegExp(`\\+${g1} dB`).test(lp.textContent)&&!lp.querySelector('#setGainR'),'gain: Listen shows the gain, no second slider',lp&&lp.textContent.replace(/\s+/g,' ').slice(0,300));
   ok(!/undefined|NaN|\[object/.test(S.textContent),'gain: no bad text');
   ok(!errs.length,'gain errors',errs.join(' | ')); w.close();}
  console.log('listen checks done, bad',bad); process.exit(bad?1:0);
})();
