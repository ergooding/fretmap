// Smoke tests: fast checks (well under a minute) to run before every commit. The page starts cleanly from any saved
// Drill setup, every tab renders in both layouts with no errors or missing text, and the core actions work: playing a
// scale line and a progression, editing and flipping a strum step, clicking a note in Explore, answering a quiz question.
// The long, exhaustive checks are the regression suite (npm run test:regression).
const {JSDOM}=require('jsdom');
const html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
let bad=0; const fail=(k,m)=>{bad++; console.log('FAIL',k,m===undefined?'':m);}, ok=(c,k,m)=>{if(!c) fail(k,m);};
const BAD_TEXT=/undefined|NaN|\[object/;
function mk(wide,store,raw){
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
    w.matchMedia=q=>({matches:wide&&!/max-height/.test(q),addEventListener(){}}); w.__now=0;
    const node=()=>({type:'',connect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,resume(){}}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    if(store) w.localStorage.setItem('fret-iv-v1',JSON.stringify(store));
    if(raw) for(const k in raw) w.localStorage.setItem(k,raw[k]);
    w.addEventListener('error',e=>errs.push(e.message));}});
  return {dom,errs};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // start-up from saved Drill setups, including an unsaved sketch and a deleted custom progression
  for(const prog of ['mine-sketch','mine-gone','pop','one']){
    const {dom,errs}=mk(true,{drill:{line:'prog',prog,plan:'strum'}}); await wait(60);
    ok(!errs.length&&dom.window.__fretDebug&&dom.window.document.querySelector('[data-mode=drill]'),'boot '+prog,errs.join(' | ')); dom.window.close();
  }
  for(const wide of [true,false]){
    const L=wide?'wide':'phone', {dom,errs}=mk(wide), w=dom.window, d=w.document; await wait(60);
    const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} if(el.tagName==='OPTION'){el.selected=true; el.closest('select').dispatchEvent(new w.Event('change',{bubbles:true})); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));}; // a phone's builder rows are selects
    const mode=m=>click(d.querySelector(`[data-mode=${m}]`));
    const bc=(row,v)=>click(d.querySelector(`#exhead [data-act=bchip][data-row=${row}][data-v="${v}"]`));
    const text=tag=>{const t=d.querySelector('.app').textContent; ok(!BAD_TEXT.test(t),`${L} text ${tag}`,(t.match(BAD_TEXT)||[])[0]);};
    // every tab renders
    for(const m of ['explore','quiz','drill','practice','songs']){mode(m); ok(X.st.mode===m||m==='quiz'&&['name','find'].includes(X.st.mode),`${L} tab ${m}`,X.st.mode); text(m);}
    // Explore: click a note on the neck
    mode('explore'); click(d.querySelector('.neck .cell .dot')?.closest('.cell')); text('explore click');
    // Quiz: answer one question
    mode('quiz'); click(d.querySelector('.ans')); text('quiz answer');
    // Drill: a scale line plays notes
    const play=(secs)=>{click(d.querySelector('[data-act=play]')); w.clearInterval(X.met.timer); const stop=w.__now+secs; while(w.__now<stop){w.__now+=0.01; X.schedule(); X.pschedule&&X.pschedule();} click(d.querySelector('[data-act=play]'));};
    mode('drill'); bc('plan','line'); ok(X.st.seq.length>0&&X.st.seq.some(n=>!n.rest),`${L} scale line`); play(3); text('scale line');
    // Drill: a progression strums, and the strum grid edits and flips a step
    bc('prog','pop'); bc('plan','strum'); ok(X.cur.prog&&X.cur.prog.length===4&&X.st.seq.some(n=>n.chord),`${L} progression`,JSON.stringify({prog:X.D.prog,line:X.D.line,plan:X.D.plan,n:X.cur.prog&&X.cur.prog.length})); play(3); text('progression');
    if(d.getElementById('rgrid')){
      click(d.querySelector('.rstep[data-i="1"]')); ok(X.R.pat==='custom',`${L} strum edit`);
      const before=X.R.custom.steps[2]; click(d.querySelector('.rdir[data-i="2"]')); ok(X.R.custom.steps[2]!==before&&X.st.seq.find(n=>n.chord&&n.k===2).down===false,`${L} strum flip`,X.R.custom.steps);
    } else if(wide) fail('wide strum grid','not shown');

    // Guitar Pro files: every format reads alike, the highway opens on the right key and notes, plays, loops and closes
    if(wide){
      const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
      const sig=s=>s.tracks[0].beats.map(b=>`${b.bar}/${b.t}/${b.d}:`+b.notes.map(n=>`${n.s}.${n.f}${n.hammer?'h':''}${n.slide?'s':''}${n.bend?'b'+Math.max(...n.bend.map(p=>p.val)):''}${n.tie?'t':''}`).join(',')).join(' ');
      const R={}; for(const v of ['gp3','gp4','gp5']){R[v]=X.gpRead(fx('test-riff.'+v)); ok(R[v].format===v&&R[v].tempo===90&&R[v].tracks.length===2,`gp read ${v}`,R[v].format);}
      ok(sig(R.gp3).replace(/s/g,'')===sig(R.gp5).replace(/s/g,'')&&sig(R.gp4)===sig(R.gp5),'gp formats agree',sig(R.gp3)+' | '+sig(R.gp5));
      ok(/1\/5760\/960:2\.8b2/.test(sig(R.gp5))&&/0\/1920\/480:5\.5h/.test(sig(R.gp5))&&/1\/3840\/960:3\.7s/.test(sig(R.gp5))&&/3\/11520\/3840:1\.5t/.test(sig(R.gp5)),'gp techniques',sig(R.gp5));
      const RR=X.gpRead(fx('test-riff-repeat.gp4')); ok(X.gpOrder(RR).join()==='0,1,0,1,2,3'&&RR.tempos.length===1&&RR.tempos[0].bpm===120,'gp repeats and tempo',X.gpOrder(RR).join()+JSON.stringify(RR.tempos));
      let thrown=''; try{X.gpRead(new Uint8Array([80,75,3,4,0,0]).buffer);}catch(e){thrown=e.message;} ok(/Guitar Pro 7/.test(thrown),'gp rejects .gp',thrown);
      const key0=X.F.key;
      mode('drill'); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); const g=X.gp;
      ok(g&&!d.getElementById('hw').hidden&&d.getElementById('gpbars').children.length===12,'gp opens',g&&g.bars.length);
      ok(X.F.key===9&&X.F.fam==='major'&&X.F.mode===5,'gp key A minor',[X.F.key,X.F.fam,X.F.mode]);
      const cell=(s,f)=>d.querySelector(`.neck .cell[data-s="${s}"][data-f="${f}"] .dot`);
      const first=cell(0,5); ok(first&&first.textContent==='R'&&/now/.test(first.className),'gp neck now',first&&first.className); // A on the low E, 5th fret
      const nx=cell(0,8); ok(nx&&nx.textContent==='♭3'&&/nextv/.test(nx.className),'gp neck next',nx&&nx.className); // then C: the ♭3
      const bends=g.ev.flatMap(e=>e.notes).filter(n=>n.bend).map(n=>`${n.s}.${n.f}:`+(B=>B.word+'>'+B.to)(X.gpBendTo(n)));
      ok(bends.includes('2.8:full>R')&&bends.includes('3.7:full>5'),'gp bend targets',bends.join()); // G bent a whole step is A, D bent a whole step is E
      const fnote=g.ev.flatMap(e=>e.notes).find(n=>n.s===2&&n.f===6); ok(X.gpLabel(fnote)==='♭6','gp degree',X.gpLabel(fnote)); // F in A minor
      click(d.querySelector('[data-act=gplab][data-v=notes]')); ok(X.gpLabel(fnote)==='F'&&cell(0,5).textContent==='A','gp note names');
      click(d.querySelector('[data-act=gplab][data-v=key]'));
      // play: a bar's count-in, then the song moves with the audio clock at 70% of 84 bpm
      click(d.querySelector('[data-act=play]')); ok(g.playing,'gp plays'); w.clearInterval(g.timer);
      const run=secs=>{const stop=w.__now+secs; while(w.__now<stop){w.__now+=0.02; X.gpSchedule(); X.gpFrame();}};
      run(4.2); ok(g.cur<0.3,'gp count-in',g.cur); run(2); const rate=84*0.7/60; ok(Math.abs(g.cur-(w.__now-g.lap.t0)*rate)<0.05&&g.cur>1,'gp tempo',g.cur);
      click(d.querySelector('[data-act=play]')); ok(!g.playing,'gp pauses');
      // the Lick part loops bars 5 to 8
      const part=d.getElementById('gpPart'); part.value='1'; part.dispatchEvent(new w.Event('change',{bubbles:true}));
      ok(g.loop&&g.loop.join()==='8,11'&&Math.abs(g.cur-g.bars[8].q0)<1e-6,'gp part loop',g.loop);
      click(d.querySelector('[data-act=play]')); w.clearInterval(g.timer); run(30); ok(g.playing&&g.cur>=g.bars[8].q0-1e-6&&g.cur<=g.bars[11].q1,'gp loop wraps',g.cur);
      click(d.querySelector('[data-act=play]')); text('gp');
      // Play swaps: another Play choice goes back to Drill with your key, Guitar Pro file comes back to the highway
      ok(d.querySelector('#exhead [data-row=plan][data-act=gpopen]')&&!d.querySelector('#exhead [data-row=prog][data-act=gpopen]'),'gp under Play');
      bc('plan','line'); ok(X.gp&&X.gp.off&&d.getElementById('hw').hidden&&X.F.key===key0&&X.D.plan==='line','gp swaps out',[X.F.key,X.D.plan]); text('gp swapped out');
      click(d.querySelector('#exhead [data-row=plan][data-act=gpopen]')); ok(!X.gp.off&&!d.getElementById('hw').hidden&&X.F.key===9&&X.gp.loop&&X.gp.loop.join()==='8,11','gp swaps back',[X.F.key,X.gp.loop]);
      // the file and where you were come back on the next visit; the Songs tab opens it too; ✕ forgets it
      X.gpSeek(g.bars[9].q0); bc('plan','line'); w.dispatchEvent(new w.Event('pagehide'));
      ok(w.localStorage.getItem(X.GP_FILE_KEY)&&JSON.parse(w.localStorage.getItem(X.GP_PLACE_KEY)).off===true,'gp kept',w.localStorage.getItem(X.GP_PLACE_KEY));
      {const raw={}; for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i); raw[k]=w.localStorage.getItem(k);}
        const r=mk(true,null,raw), w2=r.dom.window, d2=w2.document; await wait(60); const X2=w2.__fretDebug, g2=X2.gp;
        ok(!r.errs.length&&g2&&g2.name==='highway-demo.gp5'&&g2.off&&g2.loop&&g2.loop.join()==='8,11'&&Math.abs(g2.cur-g2.bars[9].q0)<1e-3&&g2.prev&&g2.prev.key===key0,'gp restored',r.errs.join()+JSON.stringify(g2&&{off:g2.off,loop:g2.loop,cur:g2.cur}));
        d2.querySelector('[data-mode=songs]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        const it=d2.querySelector('.songlist [data-act=gpsong]'); ok(it&&/highway-demo|Guitar Pro/.test(it.textContent),'gp in Songs',it&&it.textContent);
        it&&it.dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        ok(X2.st.mode==='drill'&&!X2.gp.off&&!d2.getElementById('hw').hidden&&X2.F.key===9&&Math.abs(X2.gp.cur-g2.bars[9].q0)<1e-3,'gp from Songs',[X2.st.mode,X2.gp.off,X2.F.key]);
        const t2=d2.querySelector('.app').textContent; ok(!BAD_TEXT.test(t2),'gp restored text');
        d2.querySelector('[data-act=gpclose]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        ok(!X2.gp&&X2.F.key===key0&&!w2.localStorage.getItem(X2.GP_FILE_KEY)&&!w2.localStorage.getItem(X2.GP_PLACE_KEY),'gp close forgets',X2.F.key);
        d2.querySelector('[data-mode=songs]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        ok(/Open a Guitar Pro file/.test(d2.querySelector('.songlist [data-act=gpsong]')?.textContent||''),'gp Songs entry when closed');
        w2.close();}
      click(d.querySelector('#exhead [data-row=plan][data-act=gpopen]'));
      click(d.querySelector('[data-act=gpclose]')); ok(!X.gp&&d.getElementById('hw').hidden&&X.F.key===key0,'gp closes',X.F.key);
    }
    ok(!errs.length,`${L} errors`,errs.join(' | '));
    w.close();
  }
  console.log('smoke checks done, bad',bad); process.exit(bad?1:0);
})();
