// The song's key, worked out from a Guitar Pro file's notes and chords (keyRank, gpKeyData, gpKeyGuess, gpKeySecs):
// synthetic songs built from note lists, so every case is deterministic. An F♯ minor riff with no key signature is
// F♯ minor (A major the alternative); a plain C major progression is C major; an A minor piece with its major V is
// A minor; a chorus that moves to E major is flagged; a signature is only a hint; the test fixtures still read.
const {JSDOM}=require('jsdom');
const fs=require('fs'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let bad=0; const ok=(c,k,m)=>{if(!c){bad++; console.log('FAIL',k,m===undefined?'':m);}};
const errs=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
  w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}}); w.__now=0;
  const node=()=>({type:'',connect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
  w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,resume(){}}};
  w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
  const IDB=require('fake-indexeddb'); w.indexedDB={open:(n,v)=>{if(n!=='fretmap-gp') throw new Error('not in tests'); return IDB.indexedDB.open(n,v);}};
  w.addEventListener('error',e=>errs.push(e.message));}});
const X=dom.window.__fretDebug, TPQ=960, TUNE=[64,59,55,50,45,40]; // high e first, as Guitar Pro lists strings
// a note list → a gpRead-shaped song: bars of [[midi...], quarters] beats, one guitar track
function place(ms){ // each pitch on its own string, low notes on low strings
  if(ms.length===1){ const m=ms[0]; for(const lim of [4,15]) for(let s=6;s>=1;s--){const f=m-TUNE[s-1]; if(f>=0&&f<=lim) return [{s,f}];} } // a single note in first position
  const out=[]; let s=6;
  for(const m of ms.slice().sort((a,b)=>a-b)){ while(s>=1&&!(m-TUNE[s-1]>=0&&m-TUNE[s-1]<=15)) s--; if(s<1) throw new Error('can’t place '+m); out.push({s,f:m-TUNE[s-1]}); s--; }
  return out;
}
function song(bars,{keySig=0,markers={}}={}){
  const B=[], beats=[]; let t=0;
  bars.forEach((bar,i)=>{ B.push({start:t,len:4*TPQ,num:4,den:4,marker:markers[i]||''}); let u=t;
    for(const [ms,q] of bar){ beats.push({bar:i,t:u,d:q*TPQ,notes:place(ms),rest:false}); u+=q*TPQ; } t+=4*TPQ; });
  return {keySig,tempo:100,tempos:[],title:'Test',artist:'',format:'gp5',bars:B,tracks:[{name:'Guitar',perc:false,tuning:TUNE,capo:0,beats}]};
}
const arp=ms=>[...ms,...ms.slice(1,-1).reverse()].slice(0,8).map(m=>[[m],.5]); // a bar of 8ths up and back down the chord
const strum=ms=>[[ms,1],[ms,1],[ms,1],[ms,1]];
const V={C:[48,52,55,60,64],G:[43,47,50,55,59,67],Am:[45,52,57,60,64],F:[41,48,53,57,60,65],Dm:[50,57,62,65],E:[40,47,52,56,59,64],
  A:[45,52,57,61,64],B:[47,54,59,63,66],D:[50,57,62,66],Fsm:[42,49,54,57,61],Bm:[47,54,59,62,66],Csm:[49,56,61,64]};
if(process.env.KEYDBG){const G=X.gpKeyGuess; X.gpKeyGuess=s=>{const K=G(s); console.log('  >',say(K),K.margin.toFixed(3),JSON.stringify(K.secs)); return K;};} // KEYDBG=1 shows each reading
const say=K=>`${K.key}:${K.minor?'m':'M'} ${K.conf} alts ${(K.alts||[]).map(a=>a.key+(a.minor?'m':'M')).join(',')}`;

// 1. an F♯ minor riff with no key signature: F♯, C♯ and G♯ all through it, arpeggiated F♯m, D, E
{ const sg=song(['Fsm','Fsm','D','E','Fsm','Fsm','E','Fsm'].map(c=>arp(V[c]))), K=X.gpKeyGuess(sg);
  ok(K.key===6&&K.minor,'F♯ minor riff → F♯ minor',say(K));
  ok(K.alts[0]&&K.alts[0].key===9&&!K.alts[0].minor,'F♯ minor riff: A major the alternative',say(K));
  ok(K.conf!=='not sure','F♯ minor riff: at least fairly sure',say(K));
  ok(X.keySay(K).startsWith('F♯ minor, '),'spelled F♯ minor',X.keySay(K));
  ok(!K.secs.length,'F♯ minor riff: no key change',JSON.stringify(K.secs));
  const D=X.gpKeyData(sg); ok(D.chords.length>=8&&D.chords.every(c=>X.keyFits(c,6,1)),'every chord of the riff belongs to F♯ minor',JSON.stringify(D.chords.map(c=>c.root)));
  ok(!D.chords.every(c=>X.keyFits(c,0,0)),'the old reading, C major, holds none of them'); }
// 2. a plain C major progression, strummed
{ const K=X.gpKeyGuess(song(['C','G','Am','F','C','F','G','C'].map(c=>strum(V[c]))));
  ok(K.key===0&&!K.minor,'C major progression → C major',say(K)); ok(X.keySay(K).startsWith('C major'),'says C major',X.keySay(K)); }
// 3. an A minor piece, with E major (the harmonic-minor V) and a closing Am
{ const K=X.gpKeyGuess(song(['Am','Dm','E','Am','F','G','E','Am'].map(c=>strum(V[c]))));
  ok(K.key===9&&K.minor,'A minor piece → A minor',say(K)); }
// 4. a section that modulates: a C major verse, a chorus in E major
{ const verse=['C','F','G','C','Am','F','G','C','C','F','G','C','Am','F','G','C'], chorus=['E','A','B','E','A','B','E','E'];
  const sg=song([...verse,...chorus,'C','F','G','C'].map(c=>strum(V[c])),{markers:{0:'Verse',16:'Chorus',24:'Outro'}}), K=X.gpKeyGuess(sg);
  ok(K.key===0&&!K.minor,'modulating song: C major overall',say(K));
  const c=K.secs.find(x=>x.name==='Chorus');
  ok(c&&c.key===4&&!c.minor&&c.a===16&&c.b===23,'the chorus is flagged as E major',JSON.stringify(K.secs));
  ok(K.secs.length===1,'only the chorus changes key',JSON.stringify(K.secs));
  ok(X.gpSecKey(K,18)&&X.gpSecKey(K,18).key===4&&!X.gpSecKey(K,3),'gpSecKey finds the bar’s key change'); }
// 5. no markers: 8-bar stretches; a relative-minor stretch is not a key change
{ const sg=song([...Array(8).fill('C').map((_,i)=>['C','F','G','C'][i%4]),...['Am','Dm','E','Am','Am','Dm','E','Am']].map(c=>strum(V[c]))), K=X.gpKeyGuess(sg);
  ok(!K.secs.some(x=>(x.minor?(x.key+3)%12:x.key)===(K.minor?(K.key+3)%12:K.key)),'a relative major/minor stretch is never a key change',JSON.stringify(K.secs)); }
// 6. the file's key signature is only a hint: a wrong one doesn't win over the notes, an empty one isn't C major
{ const K=X.gpKeyGuess(song(['Fsm','Fsm','D','E','Fsm','Fsm','E','Fsm'].map(c=>arp(V[c])),{keySig:-2}));
  ok(K.key===6&&K.minor,'a wrong signature (2 flats) doesn’t beat the notes',say(K)); ok(K.ks===-2,'the signature is kept as ks'); }
// 7. a key the chords all sit outside loses, however the notes lean
{ const D={notes:[{pc:0,w:4,down:true},{pc:4,w:2,down:false},{pc:7,w:2,down:false}],chords:[{root:2,pcs:[2,6,9],minor:false,w:4}],first:0,last:{root:2,minor:false}};
  const R=X.keyRank(D,0); ok(!(R.key===0&&!R.minor),'all chords outside: that key loses',JSON.stringify([R.key,R.minor])); }
// 8. the fixtures still read, with a confidence and text
for(const f of fs.readdirSync(path.join(__dirname,'fixtures')).filter(f=>/\.(gp[345]|gpx|gp)$/.test(f))){
  try{ const b=fs.readFileSync(path.join(__dirname,'fixtures',f)), s=X.gpRead(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)), K=X.gpKeyGuess(s);
    ok(K.key>=0&&K.key<12&&['sure','fairly sure','not sure'].includes(K.conf)&&/^[A-G][♯♭]? (major|minor), /.test(X.keySay(K)),`fixture ${f} key`,say(K));
    console.log(`  ${f}: ${X.keySay(K)}`); }
  catch(e){ ok(false,`fixture ${f}`,e.message); }
}
// 9. on the page: the Key picker's Detected, your own key kept for the song and the way back; the Songs editor; Explore's key change
(async()=>{
  const w=dom.window, d=w.document, wait=ms=>new Promise(r=>setTimeout(r,ms));
  const click=el=>{if(!el){ok(false,'missing element',new Error().stack.split('\n')[2].trim()); return;} if(el.tagName==='OPTION'){el.selected=true; el.closest('select').dispatchEvent(new w.Event('change',{bubbles:true})); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
  await wait(50);
  const b=fs.readFileSync(path.join(__dirname,'fixtures','highway-demo.gp5')), [r]=await X.gpImport([{name:'highway-demo.gp5',buf:b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}]), id=r.song, sk=()=>X.LOG.skills[id];
  ok(sk().gp.kd&&sk().gp.kd.key===9&&sk().gp.kd.minor&&sk().gp.kd.conf==='sure'&&sk().key===9&&!sk().keyBy,'the song keeps what was worked out',JSON.stringify(sk().gp.kd));
  await X.gpOpenSong(id); await wait(20);
  const pick=()=>d.getElementById('gpKey');
  ok(pick().value==='det'&&/^A minor \(detected\)$/.test(pick().selectedOptions[0].textContent),'the picker shows Detected',pick().value);
  ok(/^Sure$/.test((d.getElementById('gpKd')||{}).textContent||''),'the header says how sure');
  click(pick().querySelector('option[value="0:0"]')); await wait(10);
  ok(sk().keyBy==='you'&&sk().key===0&&!sk().minor&&X.F.key===0&&X.F.mode===0,'a picked key is kept for the song',JSON.stringify([sk().keyBy,sk().key,X.F.key]));
  ok(/Your choice · detected A minor/.test((d.getElementById('gpKd')||{}).textContent||''),'the header says it’s your choice');
  click(d.querySelector('[data-act=gpclose]')); await wait(20); await X.gpOpenSong(id); await wait(20);
  ok(pick().value==='0:0'&&X.F.key===0&&X.gp.guess.by==='you','reopened: your key wins over detection',pick().value);
  click(pick().querySelector('option[value="det"]')); await wait(10);
  ok(!sk().keyBy&&sk().key===9&&sk().minor&&X.F.key===9&&X.F.mode===5&&pick().value==='det','Detected puts fretmap’s key back',JSON.stringify([sk().keyBy,sk().key,X.F.key]));
  // the Songs editor: your key, and Use detected
  click(pick().querySelector('option[value="2:0"]')); await wait(10); click(d.querySelector('[data-act=gpclose]')); await wait(20);
  click(d.querySelector('[data-mode=songs]')); click(d.querySelector(`.sl-b[data-id="${id}"]`)); await wait(10);
  const kd=d.querySelector('.se-kd');
  ok(kd&&/You set the key\. Fretmap worked out A minor, sure from the file\./.test(kd.textContent)&&kd.querySelector('[data-act=songkeydet]'),'the editor says you set it',kd&&kd.textContent);
  click(d.querySelector('[data-act=songkeydet]')); await wait(10);
  ok(!sk().keyBy&&sk().key===9&&sk().minor&&/Key worked out from the file: A minor, sure\./.test(d.querySelector('.se-kd').textContent),'Use detected in the editor',JSON.stringify([sk().keyBy,sk().key]));
  const sel=d.querySelector('[data-sf="key"]'); sel.value='4'; sel.dispatchEvent(new w.Event('change',{bubbles:true})); await wait(10);
  ok(sk().keyBy==='you'&&sk().key===4,'the editor’s Key field is your choice too',JSON.stringify([sk().keyBy,sk().key]));
  click(d.querySelector('[data-act=songkeydet]')); await wait(10);
  // Explore: a part in a key of its own numbers its chords in that key (Lick played as C major here: Am vi, F IV, G V)
  sk().gp.kd.secs=[['Lick',4,7,0,0]];
  click(d.querySelector(`[data-act=songexplore][data-id="${id}"]`)); await wait(10);
  const parts=[...d.querySelectorAll('.ex-part')], lick=parts.find(p=>/Lick/.test(p.textContent)), riff=parts.find(p=>/Riff/.test(p.textContent));
  ok(lick&&/Key change: C major/.test(lick.textContent)&&[...lick.querySelectorAll('.rn')].map(x=>x.textContent).join()==='vi,vi,IV,V','the Lick is numbered in C major',lick&&lick.textContent);
  ok(riff&&!/Key change/.test(riff.textContent)&&[...riff.querySelectorAll('.rn')].map(x=>x.textContent).join()==='i,i,♭VI,♭VII,i,i,♭VI,♭VII','the Riff stays in A minor',riff&&riff.textContent);
  ok(/Lick changes key to C major/.test(d.querySelector('.ex-sum:last-of-type, .ex-song').textContent),'the summary names the key change');
  ok(!/undefined|NaN|\[object/.test(d.querySelector('.app').textContent),'no broken text');
  ok(!errs.length,'no page errors',errs.join(' | '));
  console.log(bad?`key: ${bad} failed`:'key: all passed'); process.exit(bad?1:0);
})();
