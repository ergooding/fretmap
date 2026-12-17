// Jam checks (fast, part of npm test): reading a jam with no file and no click, without a guitar or the model.
// The note tracker inside lsAnalyzer on made-up model frames; cleanup of octave echoes and hum; fret guessing; the grid, tempo and
// swing from the playing alone; the key with a blues check; the transcript on the highway; Keep as a tab exercise; the tutor's
// context and take_info. Numbers from Evan's five test takes (2026-12-16, not in the repo): 79, 103.6, 102.9, 78.8 and 144.3 bpm.
const {JSDOM}=require('jsdom');
const fs=require('fs'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const IDB=require('fake-indexeddb');
let bad=0; const fail=(k,m)=>{bad++; console.log('FAIL',k,m===undefined?'':m);}, ok=(c,k,m)=>{if(!c) fail(k,m);};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function mk(){
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
    w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}}); w.__now=0;
    const node=()=>({type:'',connect(){},disconnect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,sampleRate:48000,createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),createDynamicsCompressor:()=>({...node(),threshold:{value:0},ratio:{value:0}}),resume(){}}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    w.indexedDB={open:(n,v)=>{if(n!=='fretmap-gp'&&n!=='fretmap-takes') throw new Error('not in tests'); return IDB.indexedDB.open(n,v);}};
    w.addEventListener('error',e=>errs.push(e.message));}});
  return {dom,errs,w:dom.window,d:dom.window.document};
}
// a seeded jitter, so the numbers don't move between runs
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
const jit=ms=>(rnd()*2-1)*ms;
(async()=>{
  const {errs,w,d}=mk(); await wait(60); const X=w.__fretDebug;
  const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};

  // ---- the note tracker: made-up frames (A3 from 500 to 900 ms, loud; E4 from 1200 to 1300 ms), through the analyzer's own windows
  { const SR=22050, NP=88, FMS=256/SR*1000, HOP=43844-7680; let wi=0;
    const tf={tensor:()=>({}),dispose(){}};
    const model={execute(){ const i=wi++, F=new Float32Array(172*NP), O=new Float32Array(172*NP);
      for(let R=0;R<172;R++){ const t=i*HOP/SR*1000+(R-15)*FMS;
        const on=(p,a,b,v)=>{ if(t>=a&&t<b) F[R*NP+p]=v; if(Math.abs(t-a)<FMS/2) O[R*NP+p]=0.9; };
        on(57-21,500,900,0.8); on(64-21,1200,1300,0.6); }
      const D=x=>({data:async()=>x}); return [D(F),D(O)]; }};
    const A=X.lsAnalyzer(tf,model); await A.push(new Float32Array(SR*2)); const r=await A.end();
    const N=r.notes||[], a3=N.find(n=>n[0]===57), e4=N.find(n=>n[0]===64);
    ok(N.length===2,'notes: two notes tracked',JSON.stringify(N));
    ok(a3&&Math.abs(a3[1]-500)<=12&&Math.abs(a3[2]-400)<=25&&a3[3]===80,'notes: start, length and loudness',JSON.stringify(a3));
    ok(e4&&Math.abs(e4[2]-100)<=25,'notes: a short note',JSON.stringify(e4));
    ok(Array.isArray(r.cand)&&r.cand.length>0,'notes: onsets still come out for Listen');
  }
  // ---- cleanup: an octave echo (quieter, within 40 ms) and a 12th go; a quiet note goes; hum under low E goes; a loud octave stays
  { const n=X.jmClean([[57,0,400,80],[69,10,300,40],[76,5,300,45],[60,500,300,30],[34,800,900,90],[69,1000,300,85],[57,1010,300,70]]);
    ok(n.map(x=>x.m).join()==='57,69,57','clean: echoes, quiet notes and hum dropped',JSON.stringify(n)); }
  // ---- frets: A minor pentatonic up and down from A2: the 5th-position box, the hand never moves
  { const ms=[45,48,50,52,55,57,60,62,64,67,69,72,69,67,64,62,60,57,55,52,50,48,45], ev=ms.map((m,i)=>({t:i*300,ms:[m],d:280,a:80}));
    X.jmFrets(ev,[40,45,50,55,59,64],null); ok(ev.every(e=>e.h===5&&e.fr[0].f>=5&&e.fr[0].f<=8),'frets: the 5th-position box',ev.map(e=>`${e.fr[0].s}/${e.fr[0].f}`).join(' '));
    const am=[{t:0,ms:[45,52,57,60,64],d:900,a:80}]; X.jmFrets(am,[40,45,50,55,59,64],null);
    ok(am[0].fr.map(x=>`${x.s}/${x.f}`).join()==='5/0,4/2,3/2,2/1,1/0','frets: an open Am chord',JSON.stringify(am[0].fr)); }
  // ---- the grid from the playing alone: 8ths at 80 bpm with ±15 ms of timing, two rests; 8ths swung 62:38 at 100 bpm
  { const u=375, ev=[]; for(let k=0;k<40;k++) if(k!==9&&k!==21) ev.push({t:1000+k*u+jit(15),ms:[57+(k%5)],d:300,a:80});
    const T=X.jmTempo(ev); ok(T&&Math.abs(T.bpm-80)<0.6&&T.unit==='8ths','tempo: 80 bpm 8ths',T&&`${T.bpm} ${T.unit}`); ok(T&&T.sd<=15,'tempo: spread',T&&T.sd);
    const B=600, sw=[]; for(let k=0;k<24;k++){ sw.push({t:k*B+jit(10),ms:[57],d:300,a:80}); if(k%4!==3) sw.push({t:k*B+0.667*B+jit(10),ms:[60],d:200,a:80}); }
    const S=X.jmTempo(sw); ok(S&&S.shuf&&Math.abs(S.bpm-100)<1&&Math.abs(S.swing-0.67)<0.03,'tempo: a shuffle at 100 bpm, swing measured',S&&`${S.bpm} ${S.unit} ${S.swing}`);
    const J1=X.jmAnalyse({notes:sw.map(e=>[e.ms[0],Math.round(e.t)+500,e.d,80]),tune:[40,45,50,55,59,64],secs:15});
    const S1=X.jmSong({jn:J1,file:'x'}).tracks[0].beats.filter(b=>!b.rest).slice(0,4).map(b=>b.t);
    ok(J1.shuf&&S1.join()==='0,480,960,1440','tempo: a shuffle written as straight 8ths',S1.join());
    ok(X.jmTempo(ev.slice(0,5))===null,'tempo: too few notes'); }
  // ---- a whole jam: an E boogie (open E, G bent up to G♯, D) at 120 bpm 8ths, then the jam on the highway
  const tune=[40,45,50,55,59,64], notes=[]; let t=500;
  const riff=[[40,47],[40,49],[40,47],[40,49],[50],[55],[56],[52]]; // E5, E6, E5, E6, D, G, G♯ (the bend's top), E
  for(let bar=0;bar<8;bar++) for(const r of riff){ for(const m of r) notes.push([m,Math.round(t+jit(10)),230,80]); t+=250; }
  notes.push([45,t,800,80],[52,t+3,800,75],[57,t+6,800,75],[61,t+9,800,70]); // an A chord at the end
  const meta={id:'kjamtest',at:Date.now(),src:'jam',skill:'jam:kjamtest',file:'Jam',secs:t/1000+1,notes,tune,capo:0,hint:null,exp:[],map:[],eids:[],star:false,ti:0,acc:'',tab:true};
  const J=X.jmAnalyse(meta);
  ok(!J.err&&Math.abs(J.bpm-120)<1,'jam: 120 bpm',J.err||J.bpm);
  ok(J.key&&J.key.root===4&&(J.key.kind==='blues'||J.key.kind==='mixo')&&J.key.mode===4,'jam: E blues or Mixolydian, not E major',JSON.stringify(J.key));
  ok(/G♯ may be a bent G/.test(J.bend),'jam: the bend caveat',J.bend);
  ok(J.bars===9&&J.chords[0]==='E5','jam: 9 bars, E5 in bar 1',J.bars+' '+J.chords.join());
  ok(J.sum.length>=7&&J.sum.every(s=>typeof s==='string'&&s.length<400),'jam: summary lines',J.sum.join('\n'));
  const song=X.jmSong({...meta,jn:J}), TR=song.tracks[0];
  ok(TR.beats.every(b=>[3840,2880,1920,1440,960,720,480,360,240,180,120].includes(b.d)),'song: written lengths only');
  ok(song.bars.every((b,i)=>TR.beats.filter(x=>x.bar===i).reduce((a,x)=>a+x.d,0)===3840),'song: every bar adds up to 4/4');
  ok(TR.beats.filter(b=>!b.rest)[0].t===0,'song: the first note is beat 1');
  // into the store and onto the highway
  w.__fretDebug.saved.lsRec=false;
  await X.jmDone(meta); await wait(30);
  const st=X.st, F=X.F;
  ok(st.gp&&st.gp.jam==='kjamtest'&&st.gp.tab&&X.gpView(),'open: the jam is on the highway',st.gp&&st.gp.name);
  ok(F.key===4&&F.mode===4,'open: the key at the top follows the jam (E Mixolydian)',`${F.key} ${F.mode}`);
  ok(/Send to tutor/.test(d.body.innerHTML)&&/Keep bars 1–8 as a tab exercise/.test(d.body.innerHTML),'open: the jam rows',d.querySelector('.jmsum')?'':'no summary');
  ok(X.LS.metas.some(m=>m.id==='kjamtest'&&m.jn&&m.file.startsWith('Jam ')),'store: the reading is kept with the take');
  // Keep bars 1–8
  click(d.querySelector('[data-act="gpjmkeep"]')); await wait(10);
  const K=X.jmView().kept, R=K&&X.LOGv().routines[K.rid];
  ok(R&&R.from==='jam'&&R.items[0].ex==='tab'&&X.tabParse(R.items[0].set.tab).errs.length===0,'keep: a tab exercise that checks out',JSON.stringify(K));
  ok(R&&R.items[0].set.tab.bars.length===8&&R.items[0].set.tab.tempo===120,'keep: 8 bars at the jam’s tempo',R&&R.items[0].set.tab.tempo);
  // Send to tutor: a pill, the summary in the context, take_info for bars
  X.jmSend(); await wait(10);
  const C=X.tuCtxSend(); ok(C.c.jam&&C.c.jam.summary.length&&C.G.some(p=>p.id==='jam'),'tutor: the jam in the context with its pill',JSON.stringify(C.c.jam&&C.c.jam.label));
  const I=X.tuRunTool({name:'take_info',input:{from_bar:1,to_bar:2}});
  ok(I.bars&&Object.keys(I.bars).length===2&&/\{6,0\}/.test(Object.values(I.bars)[0]),'tutor: take_info gives the bars note by note',JSON.stringify(I).slice(0,300));
  ok(X.tuRunTool({name:'take_info',input:{from_bar:20,to_bar:22}}).error,'tutor: take_info refuses bars the jam doesn’t have');
  // the highway stopping doesn't end a jam that's recording; ✕ gives back what was open
  X.LS.take={src:'jam',id:'x'}; await X.lsEnd(); ok(X.LS.take&&X.LS.take.src==='jam','record: a highway stop leaves the jam recording'); X.LS.take=null;
  click(d.querySelector('[data-act="gpjmclose"]')); await wait(10); ok(!st.gp,'close: ✕ closes the jam');
  // Jam at the top: the pop-up lists the jam; opening it from there
  click(d.getElementById('jamBtn')); ok(!d.getElementById('jamPop').hidden&&/Earlier jams/.test(d.getElementById('jamPop').innerHTML),'top: Jam opens its pop-up with earlier jams');
  click(d.querySelector('#jamPop [data-jm="open"]')); await wait(10); ok(st.gp&&st.gp.jam==='kjamtest'&&d.getElementById('jamPop').hidden,'top: an earlier jam opens on the highway');
  // Tidy up (Exercises tab): pick many of the player's things, delete them together, undo; jams too
  { const L=X.LOGv(), q=sel=>d.querySelector(sel), qa=sel=>[...d.querySelectorAll(sel)];
    L.routines.ttidy={id:'ttidy',name:'Tutor try',created:1,updated:1,from:'tutor',items:[{uid:'tt1',ex:'box',set:{}}]};
    L.progs=L.progs||{}; L.progs['mine-ttidy']={id:'mine-ttidy',name:'Tutor prog',from:'tutor',key:0,bars:[{name:'C'},{name:'G'}],created:1,updated:1,gone:false};
    click(q('[data-mode=practice]')); click(q('[data-act=tdopen]'));
    const keys=()=>qa('.tdrow[data-k]').map(b=>b.dataset.k);
    ok(q('.tidy')&&['r:ttidy','p:mine-ttidy','r:weeknight','j:kjamtest'].every(k=>keys().includes(k))&&!q('.exlib'),'tidy: one list of sessions, progressions and jams',keys().join());
    click(q('[data-act=tdf][data-f=by][data-v=tutor]')); ok(keys().sort().join()==='p:mine-ttidy,r:ttidy','tidy: made by the tutor',keys().join());
    click(q('[data-act=tdall]')); click(q('[data-act=tdask]')); ok(/Delete 1 session, 1 progression\?/.test(q('.tidy .exconfirm')?.textContent||''),'tidy: confirm names what goes',q('.tidy .exconfirm')?.textContent);
    click(q('[data-act=tdyes]')); await wait(10);
    ok(L.routines.ttidy.gone&&!L.routines.ttidy.items.length&&L.progs['mine-ttidy'].gone&&!keys().length&&/Deleted 1 session, 1 progression/.test(q('.exundo')?.textContent||''),'tidy: deleted, with Undo',q('.exundo')?.textContent);
    click(q('[data-act=tdundo]')); await wait(10);
    ok(!L.routines.ttidy.gone&&L.routines.ttidy.items.length===1&&!L.progs['mine-ttidy'].gone&&keys().length===2,'tidy: Undo puts them back',keys().join());
    click(q('[data-act=tdf][data-f=by][data-v=any]')); click(q('[data-act=tdf][data-f=kind][data-v=j]')); click(q('.tdrow[data-k="j:kjamtest"]'));
    click(q('[data-act=tdask]')); click(q('[data-act=tdyes]')); await wait(80);
    ok(!X.LS.metas.some(m=>m.id==='kjamtest')&&!(st.gp&&st.gp.jam)&&!keys().length,'tidy: a jam and its audio go, and it closes',keys().join());
    click(q('[data-act=tdundo]')); await wait(80);
    ok(X.LS.metas.some(m=>m.id==='kjamtest')&&keys().join()==='j:kjamtest','tidy: Undo brings the jam back',keys().join());
    // search as you type, then Select all picks exactly what shows, and unpicks it again
    click(q('[data-act=tdf][data-f=kind][data-v=all]')); q('#tdFind').focus();
    const type=v=>{const f=q('#tdFind'); f.value=v; f.dispatchEvent(new w.Event('input',{bubbles:true}));}; // a click redraws the page, so find the box each time
    type('tutor TRY'); ok(keys().join()==='r:ttidy'&&d.activeElement===q('#tdFind'),'tidy: search matches as you type and keeps the box',keys().join());
    type('zzz'); ok(!keys().length&&/Nothing matches this search/.test(q('#tdBody').textContent)&&q('[data-act=tdall]').disabled,'tidy: no match');
    type('prog'); click(q('[data-act=tdall]')); ok(q('[data-act=tdall]').getAttribute('aria-pressed')==='true'&&keys().length&&keys().every(k=>q(`.tdrow[data-k="${k}"]`).getAttribute('aria-pressed')==='true')&&/^\d+ picked: \d+ progression/.test(q('.tdbar b').textContent),'tidy: Select all picks what shows',q('.tdbar b').textContent);
    type(''); ok(q('[data-act=tdall]').getAttribute('aria-pressed')==='mixed'&&q('.tdrow[data-k="r:ttidy"]').getAttribute('aria-pressed')==='false','tidy: rows the search hid stay unpicked',q('[data-act=tdall]').getAttribute('aria-pressed')+' '+keys().join());
    type('prog'); click(q('[data-act=tdall]')); ok(q('[data-act=tdall]').getAttribute('aria-pressed')==='false'&&!/picked/.test(q('.tdbar b').textContent),'tidy: Select all again unpicks them');
    click(q('[data-act=tdclose]')); ok(!q('.tidy')&&q('.exlib'),'tidy: Done goes back to the session'); }
  ok(!errs.length,'no page errors',errs.join(' | '));
  console.log(bad?`jam: ${bad} failed`:'jam: all passed'); process.exit(bad?1:0);
})().catch(e=>{console.log('FAIL crash',e.stack); process.exit(1);});
