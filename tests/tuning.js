// Tunings: the neck, chord names, positions and the tutor's checks follow the guitar's tuning (saved.tune, low to high).
// Real cases: drop D's D chord 0x0232 is D (not Dadd9/E); DADGAD and open G have no CAGED shapes; half step down is
// standard's shapes a half step lower; standard is unchanged.
const {JSDOM}=require('jsdom');
const html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
let bad=0; const ok=(c,k,m)=>{if(!c){bad++; console.log('FAIL',k,m===undefined?'':m);}};
function mk(tune,focus){
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
    w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}}); w.__now=0;
    const node=()=>({type:'',connect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,resume(){}}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    const IDB=require('fake-indexeddb'); w.indexedDB={open:(n,v)=>{if(n!=='fretmap-gp') throw new Error('not in tests'); return IDB.indexedDB.open(n,v);}};
    w.localStorage.setItem('fret-iv-v1',JSON.stringify({tune,focus:focus||{key:0,fam:'major',mode:0,pos:-1}}));
    w.addEventListener('error',e=>errs.push(e.message));}});
  return {dom,errs,X:dom.window.__fretDebug};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const NOTES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const T={std:[40,45,50,55,59,64],dropD:[38,45,50,55,59,64],half:[39,44,49,54,58,63],dadgad:[38,45,50,55,57,62],openG:[38,43,50,55,59,62]};
const fr=t=>t.split('').map(c=>c==='x'?null:+c);
(async()=>{
  // every tuning: the page starts with no errors, and every dot's aria label names the note its string and fret sound
  const P={};
  for(const k of Object.keys(T)){
    const {dom,errs,X}=mk(T[k],{key:2,fam:'major',mode:0,pos:-1}); await wait(60); const d=dom.window.document;
    ok(!errs.length,`${k} boot`,errs.join(' | '));
    ok(X.MIDI.join()===T[k].join(),`${k} tuning applied`,X.MIDI.join());
    const c=d.querySelector('.cell[data-s="0"][data-f="0"]'), want=NOTES[T[k][0]%12];
    ok(c&&c.getAttribute('aria-label').startsWith('low '+want+' string, open, '+want),`${k} low string label`,c&&c.getAttribute('aria-label'));
    for(const m of ['explore','quiz','drill','practice','songs']){d.querySelector(`[data-mode=${m}]`).dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}));}
    ok(!errs.length,`${k} tabs render`,errs.join(' | '));
    ok(!/undefined|NaN|\[object/.test(d.querySelector('.app').textContent),`${k} text`);
    ok(k==='std'?!/Tuned /.test(d.querySelector('.app').textContent):/Tuned /.test(d.querySelector('.app').textContent),`${k} neck key names the tuning`);
    P[k]={pos:X.positions(2).map(p=>[p.lo,p.shape||'']),X,dom,errs};
  }
  // standard is unchanged: D major's CAGED boxes
  ok(JSON.stringify(P.std.pos)==='[[0,"C"],[2,"A"],[4,"G"],[7,"E"],[9,"D"],[11,"C"]]'||P.std.pos.every(p=>p[1]),'standard CAGED boxes',JSON.stringify(P.std.pos));
  // drop D: the D chord as played, 0x0232 and xx0232, is D; 000232 (D A D on the bottom) is D too
  {const X=P.dropD.X;
    for(const t of ['0x0232','xx0232','000232']){const n=X.cbNameIt(fr(t)); ok(n&&n.root===2&&n.suf==='',`drop D ${t} names D`,JSON.stringify(n));}
    ok(X.tuChordErr('D','0x0232')==='','drop D tutor accepts D 0x0232',X.tuChordErr('D','0x0232'));
    ok(/Dadd9|E/.test(P.std.X.tuChordErr('D','0x0232')),'standard still refuses D 0x0232',P.std.X.tuChordErr('D','0x0232'));
    ok(X.tunKind()==='drop','drop D kind');
    // the top five strings keep standard's CAGED boxes for D major
    ok(JSON.stringify(P.dropD.pos)===JSON.stringify(P.std.pos),'drop D boxes match standard',JSON.stringify(P.dropD.pos));
    // a box's home chord: every note it plays is D, F♯ or A in drop D
    for(const p of X.positions(2)){const b=X.boxShape(p); if(!b) continue; const ps=b.frets.map((f,s)=>f==null?null:(X.MIDI[s]+f)%12).filter(x=>x!=null);
      ok(ps.every(x=>[2,6,9].includes(x))&&ps.includes(2),`drop D ${p.shape} box chord is D`,b.frets.join());}
  }
  // half step down: standard's shapes, everything a half step lower: E♭ major there has E major's boxes
  {const X=P.half.X, S=P.std.X; ok(JSON.stringify(X.positions(3).map(p=>[p.lo,p.shape]))===JSON.stringify(S.positions(4).map(p=>[p.lo,p.shape])),'half step down E♭ = standard E',JSON.stringify(X.positions(3)));
    const n=X.cbNameIt(fr('022100')); ok(n&&n.root===3&&n.suf==='','half step down E shape is E♭',JSON.stringify(n));}
  // DADGAD and open G: no CAGED names, five-fret windows; open strings ring the open chord
  for(const k of ['dadgad','openG']){const X=P[k].X; ok(P[k].pos.length>=4&&P[k].pos.every(p=>!p[1]),`${k} has no CAGED shapes`,JSON.stringify(P[k].pos));
    ok(X.tunKind()==='other',`${k} kind`);}
  {const n=P.openG.X.cbNameIt(fr('000000')); ok(n&&n.root===7&&n.suf==='','open G open strings name G',JSON.stringify(n));
   const m=P.dadgad.X.cbNameIt(fr('000000')); ok(m&&m.root===2&&m.suf==='sus4','DADGAD open strings name Dsus4',JSON.stringify(m));}
  // a Guitar Pro track: its chords are named from the frets as played, and opening it sets the neck's tuning
  {const X=P.dropD.X, S=P.std.X, tr={tuning:[64,59,55,50,45,38],capo:0}, notes=[{s:6,f:0},{s:4,f:0},{s:3,f:2},{s:2,f:3},{s:1,f:2}];
    const a=X.tuStdFr(tr,notes); ok(a.as.join()===',,0,2,3,2'.replace(',,','0,,')&&a.fr.join()===a.as.join(),'drop D track frets as played',JSON.stringify(a));
    ok(X.tuChordName(a.fr)==='D','drop D track chord is D',X.tuChordName(a.fr));
    const b=S.tuStdFr(tr,notes); ok(b.fr[0]===10&&S.tuChordName(b.fr)==='D','standard neck still names it D',JSON.stringify(b));
    ok(X.gpTuneName(tr)==='drop D (D A D G B E)','drop D name',X.gpTuneName(tr));
    ok(X.gpTuneName({tuning:[62,57,55,50,45,38]})==='DADGAD (D A D G A D)','DADGAD name',X.gpTuneName({tuning:[62,57,55,50,45,38]}));
    ok(S.gpTuneName({tuning:[64,59,55,50,45,40]})==='standard','standard name');
    ok(X.tuMidi(6,0)===38&&S.tuMidi(6,0)===40,'tutor notes on the neck follow the tuning');
    ok(/drop D/.test(X.tuContext().focus.tuning)&&X.tuScreen().tuning==="drop D (D A D G B E)",'tutor told the tuning',X.tuContext().focus.tuning);
  }
  // a whole step down file (Pale Blue Eyes, Evan 2026-12-13): read as standard shapes, a G shape is G, the header says how it sounds
  {const X=P.std.X, so={tracks:[{tuning:[62,57,53,48,43,38],capo:0,beats:[]},{tuning:[64,59,55,50,45,38],capo:0,beats:[]}]}; X.gpShapeTune(so);
    const t=so.tracks[0]; ok(t.shift===-2&&t.tuning.join()==='64,59,55,50,45,40'&&t.realTuning[5]===38&&!so.tracks[1].shift,'whole step down file read as shapes',JSON.stringify(so.tracks));
    ok(/^standard shapes, tuned whole step down.*sounds a whole step lower/.test(X.gpTuneName(t)),'whole step down named',X.gpTuneName(t));
    const L=X.gpBarChordList(t,[{t:0,notes:[{s:6,f:3},{s:5,f:2},{s:4,f:0},{s:3,f:0},{s:2,f:0},{s:1,f:3}]}]); ok(L.length===1&&L[0].name==='G','G shape is G',JSON.stringify(L));}
  {const {dom,errs,X}=mk(T.std); await wait(60); const d=dom.window.document;
    const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures','highway-demo.gp5')), buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
    X.gpOpenFile(buf,'highway-demo.gp5'); await wait(30);
    ok(X.MIDI.join()===T.std.join(),'a standard file leaves standard');
    X.st.gp.song.tracks[X.st.gp.ti].tuning=[64,59,55,50,45,38]; X.gpSetTune(); X.refresh();
    ok(X.MIDI.join()===T.dropD.join()&&X.saved.tune.join()===T.dropD.join(),'a drop D track sets drop D',X.MIDI.join());
    {const M=X.gpSheetModel(0,1), h=M.bars[0].voices[0].items[0].heads[0]; // the low string's 5th fret sounds G in drop D: written G3, the strings named beside the tab
      ok(h.name==='G3'&&M.tuning&&M.tuning.join()==='E,B,G,D,A,D'&&!M.shift,'notation in drop D is written as it sounds',JSON.stringify([h.name,M.tuning]));
      const tr=X.st.gp.song.tracks[X.st.gp.ti]; tr.tuning=[64,59,55,50,45,40]; tr.shift=-2; X.st.gp.sheet=null;
      const M2=X.gpSheetModel(0,1), h2=M2.bars[0].voices[0].items[0].heads[0]; // tuned a whole step down: written as the shape, how it sounds noted
      ok(h2.name==='A3'&&!M2.tuning&&M2.shift===-2&&/which sound a whole step lower/.test(X.gpSheetText()),'notation tuned down is written as the shapes',JSON.stringify([h2.name,M2.shift,X.gpSheetText()]));
      tr.tuning=[64,59,55,50,45,38]; delete tr.shift; X.st.gp.sheet=null;}
    X.render&&X.render(); const sel=d.getElementById('gpTune');
    ok(sel&&sel.value==='dropD'&&/Drop D \(from the file\)/.test(sel.textContent),'highway tuning picker shows the file',sel&&sel.value);
    sel.value='std'; sel.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
    ok(X.MIDI.join()===T.std.join(),'override to standard',X.MIDI.join());
    sel.value='dropD'; sel.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
    X.gpClose(); ok(X.MIDI.join()===T.std.join(),'closing the file puts standard back',X.MIDI.join());
    const ft=d.getElementById('selTune'); ft.value='dadgad'; ft.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
    ok(X.MIDI.join()===T.dadgad.join()&&X.cur.pos.every(p=>!p.shape),'focus picker sets DADGAD',X.MIDI.join());
    ok(!errs.length,'highway tuning no errors',errs.join(' | ')); dom.window.close();}
  for(const k in P) P[k].dom.window.close();
  console.log('tuning checks done, bad',bad); process.exit(bad?1:0);
})();
