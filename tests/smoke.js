// Smoke tests: fast checks (well under a minute) to run before every commit. The page starts cleanly from any saved
// Drill setup, every tab renders in both layouts with no errors or missing text, and the core actions work: playing a
// scale line and a progression, editing and flipping a strum step, clicking a note in Explore, answering a quiz question.
// The long, exhaustive checks are the regression suite (npm run test:regression).
const {JSDOM}=require('jsdom');
const html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
let bad=0; const fail=(k,m)=>{bad++; console.log('FAIL',k,m===undefined?'':m);}, ok=(c,k,m)=>{if(!c) fail(k,m);};
const IDB=require('fake-indexeddb'); // Guitar Pro files are kept in IndexedDB, which jsdom lacks; one store shared by every page here, as one browser
const BAD_TEXT=/undefined|NaN|\[object/;
function mk(wide,store,raw){
  const errs=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
    w.matchMedia=q=>({matches:wide&&!/max-height/.test(q),addEventListener(){}}); w.__now=0;
    const node=()=>({type:'',connect(){},disconnect(){},start(){w.__starts=(w.__starts||0)+1;},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,sampleRate:100,createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),createDynamicsCompressor:()=>({...node(),threshold:{value:0},ratio:{value:0}}),resume(){}}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    w.indexedDB={open:(n,v)=>{if(n!=='fretmap-gp'&&n!=='fretmap-tutor-notes'&&n!=='fretmap-tutor-pdfs') throw new Error('not in tests'); return IDB.indexedDB.open(n,v);}}; // only the Guitar Pro store: the tutor's handle store can't hold the tests' fake file handle, so it stays off as before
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
      let thrown=''; try{X.gpRead(new Uint8Array([80,75,3,4,0,0]).buffer);}catch(e){thrown=e.message;} ok(/Guitar Pro 7 file is damaged/.test(thrown),'gp damaged .gp',thrown);
      { // Guitar Pro 5.0 (not 5.1): its own track and mix layout, and the file can end without the last bar's line-break byte
        const R50=X.gpRead(fx('test-riff-500.gp5')); ok(/v5\.00/.test(R50.version)&&R50.tempo===90&&R50.title===R.gp5.title&&R50.tracks.map(t=>t.name+t.tuning.join()).join()===R.gp5.tracks.map(t=>t.name+t.tuning.join()).join()&&sig(R50)===sig(R.gp5),'gp read 5.00',sig(R50));
        const cut=new Uint8Array(fx('test-riff.gp5')).slice(0,-40); let why=''; try{X.gpRead(cut.buffer);}catch(e){why=e.message;} ok(/ends early \(bar 4 of 4, track 1 “Lead”\)/.test(why),'gp short file says where',why);
      }
      { // Guitar Pro 6 (.gpx: BCFZ around BCFS) and 7 (.gp: a zip) hold one XML score; the test riff reads as its .gp5 does
        const R5=X.gpRead(fx('test-riff-repeat.gp5'));
        for(const f of ['test-riff.gpx','test-riff.gp']){const R6=X.gpRead(fx(f)); ok(R6.format===f.split('.')[1]&&R6.title===R5.title&&R6.tempo===90&&JSON.stringify(R6.tempos)===JSON.stringify(R5.tempos)&&X.gpOrder(R6).join()==='0,1,0,1,2,3'&&R6.tracks.map(t=>t.name+t.tuning.join()).join()===R5.tracks.map(t=>t.name+t.tuning.join()).join()&&sig(R6)===sig(R5)&&R6.tracks[0].beats.find(b=>b.tup===3),`gp read ${f}`,sig(R6)+' | '+X.gpOrder(R6).join()+JSON.stringify(R6.tempos));}
        // by hand: drop D with a capo, triplets, dots, a 6/8 bar at a tempo given in dotted quarters, endings 1 and 2, a grace note, a tie,
        // two voices, a chord name, a bass (a second staff) and drums
        const E=X.gpRead(fx('gpif-extras.gp')), L=E.tracks[0], lb=L.beats.map(b=>`${b.bar}/${b.t}/${b.d}/${b.voice}/${b.v}${b.dot?'.':''}${b.tup?'t'+b.tup:''}${b.rest?'r':''}:`+b.notes.map(n=>`${n.s}.${n.f}${n.tie?'t':''}${n.grace?'g'+n.grace.f:''}${n.stacc?'st':''}${n.pm?'pm':''}${n.dead?'x':''}`).join(',')).join(' ');
        ok(L.tuning.join()==='64,59,55,50,45,38'&&L.capo===2&&E.keySig===1&&E.tempo===100&&JSON.stringify(E.tempos)==='[{"t":11520,"bpm":90}]'&&X.gpOrder(E).join()==='0,1,0,2,3'&&E.bars[3].len===2880&&E.bars[0].marker==='Verse','gp extras: bars, tempo, tuning',JSON.stringify(E.bars)+JSON.stringify(E.tempos));
        ok(lb==='0/0/320/0/8t3:3.2 0/320/320/0/8t3:3.4 0/640/320/0/8t3:3.5 0/960/1440/0/4.:2.3 0/2400/480/0/8:2.5 0/2880/960/0/4r: 1/3840/3360/0/2.:1.7 1/3840/3840/1/1:6.0 1/7200/480/0/8:1.7g5st 2/7680/1920/0/2:6.0,5.0,4.0 2/9600/1920/0/2:6.0t,5.0t,4.0t 3/11520/1440/0/4.:4.4 3/12960/480/0/8:5.2pm 3/13440/480/0/8:5.0x 3/13920/480/0/8:6.0','gp extras: rhythm and notes',lb);
        ok(L.beats.find(b=>b.bar===2).chordName==='D5'&&E.tracks[1].tuning.join()==='43,38,33,28'&&E.tracks[1].beats.length===4&&E.tracks[1].beats[3].d===2880&&E.tracks[2].perc&&E.tracks[2].beats.length===4,'gp extras: chord name, bass, drums',JSON.stringify(E.tracks.map(t=>[t.name,t.perc,t.tuning.length,t.beats.length])));
        // the inflater, on deflate data of each block kind: stored, fixed and dynamic Huffman codes
        const zl=require('zlib'), txt=Buffer.from('fretmap '.repeat(300)+[...Array(3000)].map((_,i)=>String.fromCharCode(32+(i*i*7)%90)).join('')), dec=b=>Buffer.from(X.gpInflate(new Uint8Array(b))).equals(txt);
        ok(dec(zl.deflateRawSync(txt,{level:0}))&&dec(zl.deflateRawSync(txt,{level:9}))&&dec(zl.deflateRawSync(txt,{strategy:zl.constants.Z_FIXED}))&&Buffer.from(X.gpInflate(new Uint8Array(zl.deflateRawSync(Buffer.from('ab'))))).toString()==='ab','gp inflate');
      }
      { // lyrics: Guitar Pro 4/5 keep five lines on one track, each from a bar; Guitar Pro 6-8 keep a track's lines or a syllable on each beat
        ok(X.gpLyrSplit('Hel-lo [spoken] wor-ld\r\none+two  - ')+''==='Hel-,lo,wor-,ld,one two','gp lyrics split',X.gpLyrSplit('Hel-lo [spoken] wor-ld\r\none+two  - ')+'');
        const b5=Buffer.from(fx('test-riff.gp5')); let p=31; const i32=()=>{const v=b5.readInt32LE(p); p+=4; return v;};
        for(let i=0;i<9;i++){const n=i32(); p+=Math.max(1,n);} for(let n=i32(),i=0;i<n;i++){const m=i32(); p+=Math.max(1,m);} // the info strings and notice lines
        const a=p; i32(); for(let i=0;i<5;i++){i32(); const n=i32(); p+=n;}
        const S=t=>{const x=Buffer.from(t,'latin1'), h=Buffer.alloc(4); h.writeInt32LE(x.length); return Buffer.concat([h,x]);}, I=v=>{const h=Buffer.alloc(4); h.writeInt32LE(v); return h;};
        const lb=Buffer.concat([b5.subarray(0,a),I(1),I(1),S('Hel-lo wor-ld'),I(2),S('a-gain'),...[0,0,0].map(()=>Buffer.concat([I(1),S('')])),b5.subarray(p)]);
        const LS=X.gpRead(lb.buffer.slice(lb.byteOffset,lb.byteOffset+lb.length)), bs=LS.tracks[0].beats.filter(b=>!b.voice&&!b.rest&&b.notes.length);
        const b1=bs.find(b=>b.bar===1);
        ok(LS.lyrics&&LS.lyrics.ti===0&&bs.slice(0,4).map(b=>b.lyr[0])+''==='Hel-,lo,wor-,ld'&&b1.lyr[1]==='a-'&&sig(LS)===sig(R.gp5)&&LS.tracks[0].beats.filter(b=>b.lyr).length>=5,'gp5 lyrics',JSON.stringify(bs.slice(0,6).map(b=>[b.bar,b.lyr])));
        ok(X.gpLyrBar(LS,0)==='Hello world'&&X.gpLyrBar(LS,1)==='again','gp lyrics as words',X.gpLyrBar(LS,0)+' | '+X.gpLyrBar(LS,1));
        ok(!R.gp5.lyrics&&!R.gp3.lyrics&&!R.gp4.lyrics,'gp no lyrics when the file has none');
        // Guitar Pro 7: the score in a zip, given a track's line of text, then syllables on beats
        const zb=Buffer.from(fx('test-riff.gp')), zl=require('zlib'); let xml=null, zp=zb.readUInt32LE(zb.length-22+16);
        for(let k=0;k<zb.readUInt16LE(zb.length-22+10);k++){ const meth=zb.readUInt16LE(zp+10), csz=zb.readUInt32LE(zp+20), nl=zb.readUInt16LE(zp+28), xl=zb.readUInt16LE(zp+30), cl=zb.readUInt16LE(zp+32), lo=zb.readUInt32LE(zp+42), nm=zb.toString('utf8',zp+46,zp+46+nl);
          const at=lo+30+zb.readUInt16LE(lo+26)+zb.readUInt16LE(lo+28), raw=zb.subarray(at,at+csz); if(/score\.gpif$/.test(nm)) xml=(meth?zl.inflateRawSync(raw):raw).toString('utf8'); zp+=46+nl+xl+cl; }
        const zipOf=(name,data)=>{const n=Buffer.from(name), L=Buffer.alloc(30), C=Buffer.alloc(46), E=Buffer.alloc(22);
          L.writeUInt32LE(0x04034b50,0); L.writeUInt32LE(data.length,18); L.writeUInt32LE(data.length,22); L.writeUInt16LE(n.length,26);
          C.writeUInt32LE(0x02014b50,0); C.writeUInt32LE(data.length,20); C.writeUInt32LE(data.length,24); C.writeUInt16LE(n.length,28); C.writeUInt32LE(0,42);
          E.writeUInt32LE(0x06054b50,0); E.writeUInt16LE(1,8); E.writeUInt16LE(1,10); E.writeUInt32LE(46+n.length,12); E.writeUInt32LE(30+n.length+data.length,16);
          const z=Buffer.concat([L,n,data,C,n,E]); return z.buffer.slice(z.byteOffset,z.byteOffset+z.length);};
        const withTrack=xml.replace(/(<Track id="0">)/,'$1<Lyrics dispatched="true"><Line><Text><![CDATA[Hel-lo wor-ld]]></Text><Offset>1</Offset></Line><Line><Text><![CDATA[]]></Text><Offset>0</Offset></Line></Lyrics>');
        const G1=X.gpRead(zipOf('Content/score.gpif',Buffer.from(withTrack))), g1=G1.tracks[0].beats.filter(b=>!b.voice&&!b.rest&&b.notes.length);
        ok(withTrack!==xml&&G1.lyrics&&G1.lyrics.ti===0&&g1.filter(b=>b.bar===0).every(b=>!b.lyr)&&g1.filter(b=>b.bar>=1).slice(0,4).map(b=>b.lyr[0])+''==='Hel-,lo,wor-,ld','gp7 track lyrics',JSON.stringify(g1.slice(0,8).map(b=>[b.bar,b.lyr])));
        const withBeat=xml.replace(/(<Beat id="0">)/,'$1<Lyrics><Line><![CDATA[Oh]]></Line><Line><![CDATA[]]></Line></Lyrics>');
        const G2=X.gpRead(zipOf('Content/score.gpif',Buffer.from(withBeat)));
        ok(withBeat!==xml&&G2.lyrics&&G2.tracks[G2.lyrics.ti].beats.filter(b=>b.lyr).map(b=>b.lyr.join('|'))+''==='Oh|','gp7 beat lyrics',JSON.stringify(G2.lyrics));
        // on the highway: under the notation in playing order (a repeat's second pass takes line 2), and in the tutor's context
        mode('drill'); X.gpOpenFile(lb.buffer.slice(lb.byteOffset,lb.byteOffset+lb.length),'lyrics.gp5'); const gl=X.gp;
        ok(gl&&gl.lyrics&&gl.lyrics.list.length>=5&&gl.lyrics.list[0].text==='Hel-'&&gl.lyrics.list.every((l,i,A)=>!i||l.q>=A[i-1].q),'gp lyrics on the highway',JSON.stringify(gl&&gl.lyrics));
        const M=X.gpSheetGet(1200,0); ok(Array.isArray(M.lyr)&&M.lyr.length>0,'gp lyrics in the notation',JSON.stringify(M.lyr));
        ok(/Lyrics under the notation/.test(d.querySelector('#exhead .fold[data-fold=gpkey]')?.textContent||''),'gp lyrics explained');
        const C=X.tuContext0(); ok(C.song&&C.song.lyrics&&/^Hello/.test(C.song.lyrics['bar 1']),'gp lyrics for the tutor',JSON.stringify(C.song&&C.song.lyrics));
        X.gpClose(); ok(!X.gp,'gp lyrics file closes');
      }
      { // grips: the shape the chord track holds, rebuilt from every note it plays while a chord lasts (grips.js). Expected shapes
        // written out by hand: open G 320003, open C x32010, power chords root + 5th, the E-shape C barre at fret 8
        const T=[64,59,55,50,45,40], bar=B=>{const tr={tuning:T,capo:0,beats:B.map(([t,ns,name])=>({bar:0,t,voice:0,rest:false,notes:ns.map(([s,f])=>({s,f})),...(name?{chordName:name}:{})}))};
          return X.tuBarChordList(tr,tr.beats,{start:0,num:4,den:4}).map(c=>`${c.name} ${c.as.map(f=>f==null?'x':f).join('')} ${c.grip?c.grip.from:'-'}${c.grip&&c.grip.kind?' '+c.grip.kind:''}`).join(' | ');};
        const t1=bar([[0,[[6,3]]],[960,[[4,0],[3,0],[2,0],[1,3]]],[1920,[[4,0]]],[2880,[[3,0],[2,0],[1,3]]]]); // boom-chuck: bass alone, then the chuck
        ok(t1==='G 3x0003 tab full','grips boom-chuck G',t1);
        const t2=bar([[0,[[5,3]]],[480,[[4,2]]],[960,[[3,0]]],[1440,[[2,1]]],[1920,[[1,0]]]]); ok(t2==='C x32010 tab full','grips arpeggio C',t2);
        const t3=bar([[0,[[5,0],[4,2],[3,2]]]])+' / '+bar([[0,[[6,5],[5,7]]]]); ok(t3==='A5 x022xx tab power / A5 57xxxx tab power','grips power chords',t3);
        const t4=bar([[0,[[5,3],[4,2],[3,0],[2,1],[1,0]]],[1920,[[1,8]]]]); ok(t4==='C x32010 tab full','grips passing note left out',t4);
        const t5=bar([[0,[[5,3],[4,2],[3,0],[2,1],[1,0]]],[1920,[[6,8],[5,10],[4,10],[3,9],[2,8],[1,8]]]]); ok(t5==='C 8-10-10-9-8-8 strum full'.replace(/-/g,''),'grips two places: the fullest strum',t5);
        const dd=(()=>{const tr={tuning:[64,59,55,50,45,38],capo:2,beats:[{bar:0,t:0,voice:0,rest:false,notes:'000232'.split('').map((f,i)=>({s:6-i,f:+f}))}]}; const c=X.tuBarChordList(tr,tr.beats,{start:0,num:4,den:4})[0]; return c&&`${c.name} ${c.as.join('')} ${c.grip.from} ${c.grip.say}`;})();
        ok(dd==='D 000232 tab full','grips drop D with a capo: the shape as played',dd);
        const t6=bar([[0,[[1,2]],'D']]); ok(t6==='D xx0232 stock stock','grips stock shape when unsure',t6);
        ok(X.tuChordErr('A5','57xxxx')===''&&/fewer than two/.test(X.tuChordErr('A5','5xxxxx'))&&/fewer than three/.test(X.tuChordErr('A','x0xxxx')),'grips two-string power chord name');
        mode('drill'); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5');
        const G=X.tuSongGrips().map(x=>`${x.c.name} ${x.c.as.map(f=>f==null?'x':f).join('')} ${x.bars.join(',')}`).join(' | ');
        ok(G==='Am x02210 1,2,5,6 | F 133211 3,7 | G 320003 4,8','grips of the demo song',G);
        const I=X.tuSongInfo({what:'grips'}); ok(I.grips&&I.grips[0].fingers==='xo231o'&&I.grips[1].fingers.startsWith('134211, barre: index across strings 6–1 at fret 1')&&I.grips[2].fingers==='21ooo3','grips fingers for the tutor',JSON.stringify(I.grips));
        ok(/Chord grips from the tab \(3\)/.test(d.querySelector('#exhead [data-fold=gpgrips]')?.textContent||''),'grips shown in the panel');
        const P=X.tuDraftOps([{op:'clear'},{op:'progression_from_song',from_bar:1,to_bar:4}]); X.tuDraftOps([{op:'clear'}]); const P1=P.results[1]; ok(P1.ok&&P1.progression.join(' / ')==='1: Am (x02210), full, the open shape / 2: F (133211), full, the E shape at fret 1 / 3: G (320003), full, the open shape','grips in progression_from_song',JSON.stringify(P));
        const sp='{"tab":"explore","grip":"133211"} | the F grip', k=X.tuPg(sp); ok(k.label&&/F as the song plays it \(133211\), with fingers/.test(k.label),'grips link label',JSON.stringify(k));
        ok(/isn’t one of the song’s grips/.test((X.tuPg('{"tab":"explore","grip":"x32010"}').errs||[]).join()),'grips link refuses another shape');
        X.tuPgGo(sp); ok(X.st.mode==='explore'&&X.saved.lkChg===true&&X.saved.fcFr.join()==='1,3,3,2,1,1'&&X.saved.lkFing&&X.saved.lkFlab,'grips link opens Explore holding it',X.st.mode+JSON.stringify(X.saved.fcFr));
        const sh=X.tuShape('1-3-3-2-1-1 | bar 3 | F'); ok(sh.grip==='F','grips Shape line knows the song’s grip',JSON.stringify(sh.errs||sh.grip));
        X.tuPgBack(); ok(X.st.mode==='drill'&&X.saved.lkChg!==true,'grips link Back');
        X.gpClose();
      }
      const key0=X.F.key;
      mode('drill'); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); const g=X.gp;
      ok(g&&!d.getElementById('hw').hidden&&!d.getElementById('gpov').hidden&&g.bars.length===12&&g.barQ===4&&g.dens.length===12,'gp opens',g&&g.bars.length);
      // the song header takes the focus bar's place: the song, its key, Dots show (Frets at first); no scale or position
      ok(d.getElementById('goal').classList.contains('gpg')&&!d.getElementById('gphead').hidden&&/Highway demo/.test(d.getElementById('gphead').textContent)&&d.getElementById('gpKey').value==='det'&&/^A minor \(detected\)$/.test(d.getElementById('gpKey').selectedOptions[0].textContent)&&X.gpLab()==='fret'&&d.querySelector('#gphead [data-act=gplab][data-v=fret][aria-pressed=true]'),'gp song header',d.getElementById('gphead').textContent);
      ok(!d.getElementById('gpPart')&&!d.querySelector('.gpbar')&&!d.querySelector('#panel [data-act=gplab]')&&d.querySelector('#exhead .fold[data-fold=gpkey] summary')?.textContent==='About this file','gp removals');
      ok(X.gpLabel(g.ev[0].notes[0])==='5'&&!d.getElementById('gpsheet').hidden,'gp frets by default, notation shown');
      // chord names above the highway: worked out from the Rhythm guitar, named once where each starts, spelled in the key
      ok(g.chords.map(c=>c.name+(c.src==='notes'?'':'!')).join()==='Am,F,G,Am,F,G,Am,F,G'&&Math.abs(g.chords[1].q-g.bars[2].q0)<1e-6&&g.chordSrc.track==='Rhythm'&&g.chordSrc.from==='notes','gp chord lane',JSON.stringify(g.chords));
      { // arpeggio bands: only the notes of one chord played one at a time; a scale run, a melody and a strummed chord aren't grouped
        const T=[64,59,55,50,45,40], M=n=>T[n.s-1]+n.f, ev=[], run=(q0,st,len,ns)=>ns.forEach(([s_,f],i)=>ev.push({q0:q0+i*st,q1:q0+i*st+len,notes:[{s:s_,f}]}));
        run(0,.5,1.4,[[5,0],[4,2],[3,2],[2,1],[1,0],[2,1],[3,2],[4,2]]); run(4,.5,.45,[[4,2],[4,3],[4,5],[3,2],[3,4],[3,5],[2,3],[2,5]]);
        run(8,.5,.45,[[1,0],[2,1],[2,3],[1,0],[1,3],[1,1],[1,0],[2,3]]); ev.push({q0:12,q1:14,notes:[[5,0],[4,2],[3,2],[2,1],[1,0]].map(([s_,f])=>({s:s_,f}))});
        run(16,2/3,1.3,[[6,0],[5,2],[4,2],[3,1],[2,0],[1,0]]);
        const A=X.gpArpFind(ev,[{q:0,name:'Am'},{q:4,name:'Am'},{q:8,name:'C'},{q:12,name:'Am'},{q:16,name:'E'}],20,M);
        ok(A.map(x=>`${x.name}:${x.a}-${x.b}:${x.n}:${x.s0}${x.s1}`).join()==='Am:0-3.5:8:15,E:16-19.333333333333332:6:16','gp arpeggio bands',JSON.stringify(A));
        ok(Array.isArray(g.arps)&&/A band behind notes marks an arpeggio/.test(d.querySelector('#exhead .fold[data-fold=gpkey]')?.textContent||''),'gp arpeggio rule explained');}
      { // click a band: its own notes as an upright chord diagram, fingers on the dots, degrees in its chord under the strings
        const A=g.arps[0], k=X.gpArpShape(A); ok(A.name==='F'&&k.fr.join()===',,,5,6,5'&&k.degs.join(' ')==='× × × 5 R 3'&&!k.more.length,'gp arpeggio shape',JSON.stringify([A,k.fr,k.degs]));
        X.gpArpOpen(A,d.getElementById('hw'),{x0:10,x1:60,y0:10,y1:40}); const el=d.getElementById('gparp');
        ok(!el.hidden&&/^F arpeggio/.test(el.textContent)&&el.querySelector('svg.updiag')&&/5fr/.test(el.textContent)&&/degree in F/.test(el.textContent),'gp arpeggio diagram opens',el.textContent);
        click(el.querySelector('[data-act=gparpx]')); ok(el.hidden&&!g.arpPop,'gp arpeggio diagram closes');}
      ok(/Chord names above the highway:.*worked out from the notes Rhythm plays/.test(d.querySelector('#exhead .fold[data-fold=gpkey]')?.textContent||''),'gp chord names explained');
      {const H=X.tuScreen().highway; ok(/^Am at bar 1, F at bar 3, G at bar 4/.test(H.chordsAboveHighway)&&/Rhythm's notes/.test(H.chordNamesFrom),'gp tutor sees the chord names',JSON.stringify(H));}
      {const tr=X.gp.song.tracks[1], pw=X.gpBarChordList(tr,[{t:0,notes:[{s:6,f:5},{s:5,f:7}]},{t:960,notes:[{s:6,f:5},{s:5,f:5}]}]); ok(pw.map(c=>c.name).join()==='A5'&&!pw[0].arp,'gp power chord, and a 4th is not one',JSON.stringify(pw));
        const ar=X.gpBarChordList(tr,[{t:0,notes:[{s:5,f:0}]},{t:480,notes:[{s:4,f:2}]},{t:960,notes:[{s:3,f:2}]},{t:1440,notes:[{s:2,f:1}]}]); ok(ar.length===1&&ar[0].name==='Am'&&ar[0].arp,'gp arpeggio named',JSON.stringify(ar));}
      {const tr=X.gp.song.tracks[1], nm=fs=>fs.map(f=>X.gpBarChordList(tr,[{t:0,notes:f.map((x,i)=>x==null?null:{s:6-i,f:x}).filter(Boolean)}]).map(c=>c.name).join()).join(' | ');
        const pw=nm([[5,7,7,null,null,null],[null,5,7,7,null,null],[3,5,5,null,null,null],[null,7,9,9,null,null]]); ok(pw==='A5 | D5 | G5 | E5','gp power chords on the chord lane (Polar Opposites shapes)',pw);
        const L=X.tuBarChordList(tr,[{t:0,notes:[{s:6,f:5},{s:5,f:7},{s:4,f:7}]}],{start:0,num:4,den:4}); ok(L.map(c=>c.name).join()==='A5','song_info names the power chord too',JSON.stringify(L));
        ok(X.tuChordName([null,null,9,0,7,7])==='Gmaj7'&&X.tuChordName([null,4,2,2,2,null])==='A/C♯'&&X.parseChord('D6/9').rel.join()==='0,2,4,7,9'&&X.parseChord('D6/9').name==='D6/9','the bass is the lowest note sounding, a chord tone in the bass spelled from the root, 6/9 read',X.tuChordName([null,null,9,0,7,7])+' '+X.tuChordName([null,4,2,2,2,null]));
        const bad=[]; for(let k=0;k<15625&&bad.length<3;k++){ const fr=[0,1,2,3,4,5].map(i=>[null,0,5,6,7][Math.floor(k/5**i)%5]); if(fr.filter(f=>f!=null).length<2) continue;
          const n=X.tuChordName(fr)||X.tuPowerName(fr); if(!n) continue; const e=X.tuChordErr(n,fr.map(f=>f==null?'x':f).join('-')); if(e) bad.push(n+' '+e); }
        ok(!bad.length,'every name fretmap gives frets passes the tutor\'s chord check',bad.join(' / '));}
      // a simplified accompaniment: the chord lane as roots, power chords or strummed chords, a strike a beat, at the file's tempo
      {const n0=g.ev.length, tp=JSON.stringify(g.tempos), T6=[64,59,55,50,45,40], mi=n=>T6[n.s-1]+n.f, P=q=>X.parseChord([...g.chords].reverse().find(c=>!c.none&&c.q<=q+1e-6).name);
        const want={roots:(e,c)=>{const p=e.notes.map(n=>mi(n)%12); return p.length===1&&p[0]===c.root;},
          power:(e,c)=>{const p=new Set(e.notes.map(n=>mi(n)%12)); return p.size===2&&p.has(c.root)&&p.has((c.root+7)%12)&&Math.min(...e.notes.map(mi))%12===c.root;},
          strum:(e,c)=>{const p=new Set(e.notes.map(n=>mi(n)%12)), t=new Set(c.rel.map(r=>(c.root+r)%12)); return e.notes.length>=3&&p.size===t.size&&[...t].every(x=>p.has(x))&&Math.min(...e.notes.map(mi))%12===c.root;}};
        for(const k of ['roots','power','strum']){ click(d.querySelector(`#exhead [data-act=gpacc][data-v=${k}]`));
          const badE=g.ev.find(e=>!want[k](e,P(e.q0)));
          ok(g.acc===k&&g.ev.length===48&&g.ev.every((e,i)=>Math.abs(e.q0-i)<1e-6)&&!badE&&JSON.stringify(g.tempos)===tp&&d.querySelector(`#exhead [data-act=gpacc][data-v=${k}][aria-pressed=true]`)&&/chord names above the highway \(Rhythm\)/.test(d.querySelector('#exhead .gpacch')?.textContent||''),`gp accompaniment ${k}`,JSON.stringify(badE||{acc:g.acc,n:g.ev.length}));}
        ok(X.gpAccVoice([38,45,50,55,59,64],X.parseChord('D5'),'power',null).join()==='0,0,0,,,'&&X.gpAccVoice([40,45,50,55,59,64],X.parseChord('C/G'),'strum',null).join()==='3,3,2,0,1,0','gp accompaniment shapes: drop D, a slash chord');
        {const v=X.gpAccVoice([42,47,52,57,61,66],X.parseChord('A'),'strum',null), M=[42,47,52,57,61,66], p=v.map((f,i)=>f==null?null:(M[i]+f)%12).filter(x=>x!=null); ok(p[0]===9&&new Set(p).size===3&&[9,1,4].every(x=>p.includes(x)),'gp accompaniment with a capo: frets from the capo',v.join());}
        click(d.querySelector('#exhead [data-act=gpacc][data-v=""]')); ok(!g.acc&&g.ev.length===n0&&!d.querySelector('#exhead .gpacch'),'gp accompaniment off',g.ev.length);}
      // play along with a recording: start together, tap to align, nudges (typed or − +), 100% speed
      {const P0=d.querySelector('#panel [data-act=gpsync]'); click(P0);
        ok(g.sync&&d.querySelector('#exhead .gpsync')&&/bpm, 100%/.test(d.getElementById('pbar').textContent),'gp play along on',d.getElementById('pbar')?.textContent);
        const spb=60/84; w.__now=10; g.cur=0; click(d.querySelector('[data-act=gpsyncgo]'));
        ok(g.playing&&Math.abs(g.count.t0-(10.15+4*spb))<1e-6&&Math.abs(g.lap.t0-g.count.t0)<1e-6,'gp start together',JSON.stringify(g.count));
        const inp=()=>d.querySelector('#exhead .gpms[data-w=off]'); inp().value='500'; inp().dispatchEvent(new w.Event('change',{bubbles:true}));
        ok(X.gpSyncData().off===500&&Math.abs(g.lap.t0-(g.count.t0+0.5))<1e-6,'gp typed nudge moves the playing song',JSON.stringify([X.gpSyncData(),g.lap.t0,g.count.t0]));
        click(d.querySelector('#exhead [data-act=gpnud][data-w=off][data-d="10"]')); ok(X.gpSyncData().off===510,'gp + nudge',X.gpSyncData().off);
        d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'[',bubbles:true})); ok(X.gpSyncData().off===500,'gp [ nudges earlier',X.gpSyncData().off);
        click(d.querySelector('[data-act=play]')); g.cur=0; w.__now=30; g.taps=[];
        const bar=4*spb; [0,1,2,3].forEach(k=>{w.__now=30+k*bar+(k%2?0.01:-0.01); click(d.querySelector('[data-act=gptap]'));});
        ok(g.playing&&Math.abs(g.lap.t0-30)<0.011&&g.lap.q0===0&&Math.abs(g.lap.sq-g.bars[4].q0)<1e-9,'gp tap to align',JSON.stringify(g.lap));
        // a nudge from the Lick section on: later bars play 200 ms later, and the song's time still maps back to its place
        g.cur=g.bars[9].q0; const fi=d.querySelector('#exhead .gpms[data-w=from]'); fi.value='200'; fi.dispatchEvent(new w.Event('change',{bubbles:true}));
        const L={t0:0,q0:0}; ok(X.gpSyncData().from[8]===200&&Math.abs(X.gpTimeOf(L,g.bars[9].q0)-(g.bars[9].q0/(84/60)+0.2))<1e-6&&Math.abs(X.gpQAt(L,X.gpTimeOf(L,g.bars[10].q0))-g.bars[10].q0)<1e-6&&Math.abs(X.gpQAt(L,X.gpTimeOf(L,g.bars[3].q0))-g.bars[3].q0)<1e-6,'gp nudge from a section on',JSON.stringify(X.gpSyncData()));
        text('play along');
        click(d.querySelector('#exhead .gpsync [data-act=gpsync]')); ok(!g.sync&&!d.querySelector('#exhead .gpsync')&&!g.playing,'gp back to practice speed'); X.saved.gpSync={}; g.cur=0; g.win=0;}
      click(d.querySelector('[data-act=gplab][data-v=key]'));
      ok(X.F.key===9&&X.F.fam==='major'&&X.F.mode===5,'gp key A minor',[X.F.key,X.F.fam,X.F.mode]);
      { // the notation and tab under the highway: the song's first bars, spelled in A minor, written an octave above how they sound
        const M=X.gpSheetModel(0,2), b1=M.bars[0].voices[0].items, b2=M.bars[1].voices[0].items, nm=it=>it.heads.map(h=>h.name).join('+');
        ok(M.sig===0&&M.bars[0].time&&!M.bars[1].time&&b1.map(nm).join()==='A3,C4,D4,E4,G4,A4'&&b1.map(it=>it.v).join()==='4,4,8,8,8,8'&&b1.map(it=>it.count).join()==='1,2,3,3 &,4,4 &'&&b1[0].up&&b1[2].gr===b1[3].gr&&b1[3].gr!==b1[4].gr,'gp notation bar 1',JSON.stringify(b1.map(it=>[nm(it),it.v,it.count])));
        ok(b2.slice(3).every(it=>it.tup===3&&it.v===8&&it.gr===b2[3].gr&&!it.up)&&b2.slice(3).map(it=>it.count).join()==='4,4 trip,4 let'&&M.bars[1].voices.length===1,'gp notation triplets',JSON.stringify(b2.map(it=>[nm(it),it.v,it.tup,it.count])));
        ok(!d.getElementById('gpsheet').hidden&&!X.tuScreen().neck&&/bars 1.*standard notation.*key signature no sharps or flats.*time 4\/4/.test(X.tuScreen().highway.notation||''),'gp tutor sees the notation',JSON.stringify(X.tuScreen().highway.notation));}
      const bends=g.ev.flatMap(e=>e.notes).filter(n=>n.bend).map(n=>`${n.s}.${n.f}:`+(B=>B.word+'>'+B.to)(X.gpBendTo(n)));
      ok(bends.includes('2.8:full>R')&&bends.includes('3.7:full>5'),'gp bend targets',bends.join()); // G bent a whole step is A, D bent a whole step is E
      const fnote=g.ev.flatMap(e=>e.notes).find(n=>n.s===2&&n.f===6); ok(X.gpLabel(fnote)==='♭6','gp degree',X.gpLabel(fnote)); // F in A minor
      click(d.querySelector('[data-act=gplab][data-v=notes]')); ok(X.gpLabel(fnote)==='F','gp note names');
      click(d.querySelector('[data-act=gplab][data-v=key]'));
      // play: a bar's count-in, then the song moves with the audio clock at 70% of 84 bpm
      click(d.querySelector('[data-act=play]')); ok(g.playing,'gp plays'); w.clearInterval(g.timer);
      const run=secs=>{const stop=w.__now+secs; while(w.__now<stop){w.__now+=0.02; X.gpSchedule(); X.gpFrame();}};
      run(4.2); ok(g.cur<0.3,'gp count-in',g.cur); run(2); const rate=84*0.7/60; ok(Math.abs(g.cur-(w.__now-g.lap.t0)*rate)<0.05&&g.cur>1,'gp tempo',g.cur);
      click(d.querySelector('[data-act=play]')); ok(!g.playing,'gp pauses');
      // the Lick part loops bars 5 to 8
      X.gpLoopPart(1);
      ok(g.loop&&g.loop.join()==='8,11'&&Math.abs(g.cur-g.bars[8].q0)<1e-6&&/Looping Lick, bars 5–8/.test(d.getElementById('gpLoopChip')?.textContent||''),'gp part loop',g.loop);
      // zoom: 1 to 16 bars; the tutor sees the same bars the highway shows
      {const W=900, v=X.gpGeom(W); ok(X.gpZoom()===4&&Math.abs((W-v.NOW)/v.PX-16)<1e-6,'gp zoom 4 bars');
        click(d.querySelector('#hwh [data-act=gpzoom][data-z="8"]')); ok(X.saved.gpZoom===8&&d.querySelector('#hwh [data-z="8"][aria-pressed=true]'),'gp zoom 8');
        const H=X.tuScreen().highway; ok(/^8 bars/.test(H.zoom)&&/^\d+–\d+$/.test(H.barsOnHighway)&&/Lick, bars 5 to 8/.test(H.loop)&&/beat 1, in Lick/.test(H.at),'gp tutor sees zoom',JSON.stringify(H));
        ok(/song on the highway: Highway demo.*dots show degrees/.test(X.tuScreen().top),'gp tutor sees the header',X.tuScreen().top);
        d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'-',bubbles:true})); ok(X.saved.gpZoom===16,'gp minus key zooms out');
        d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'+',bubbles:true})); d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'+',bubbles:true})); ok(X.saved.gpZoom===4,'gp plus key zooms in');}
      {const F0=X.F.pos; d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); ok(Math.abs(g.cur-g.bars[9].q0)<1e-6&&X.F.pos===F0,'gp arrow moves a bar',g.cur);
        d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})); ok(Math.abs(g.cur-g.bars[8].q0)<1e-6,'gp arrow back',g.cur);}
      {const k=d.getElementById('gpKey'); k.value='0:0'; k.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.F.key===0&&X.F.mode===0&&/C major/.test(d.getElementById('gpKey').selectedOptions[0].textContent),'gp key picker');
        const k2=d.getElementById('gpKey'); k2.value='9:1'; k2.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.F.key===9&&X.F.mode===5,'gp key back');}
      { // notation rules on a tab in E minor: beams by the beat, a triplet, a dotted 8th and 16th, 16ths, a rest, a tie, 6/8 in 3s,
        // accidentals that last the bar (D♯, D♮, D♯ again, F♮ against the key's F♯), a whole bar's rest, and lengths no one value writes
        const T={name:'Notation check',tempo:80,time:'4/4',bars:['8:4/2 8:3/0 8:2/0 8:1/0 8t:2/0 8t:3/0 8t:4/2 8.:3/0 16:2/0','4:2/1 16:4/2 16:3/0 16:2/1 16:1/0 8:r 8:1/0 4:1/0=','6/8 | 8:4/2 8:3/0 8:2/0 8:1/0 8:2/0 8:3/0','4/4 | 4:2/4 4:2/3 4:2/4 4:1/1','1:r']};
        ok(X.tabOpen({tab:T,key:4,fam:'major',mode:5}),'gp notation tab opens');
        const M=X.gpSheetModel(0,5), I=k=>M.bars[k].voices[0].items, f=it=>it.rest?'r':it.heads.map(h=>h.name+(h.show!=null?`[${h.show}]`:'')+(h.tie?'~':'')).join('+'), sig=k=>I(k).map(it=>`${it.count}=${f(it)}:${it.v}${it.dot?'.':''}${it.tup?'t':''}${it.rest?'':it.up?'u':'d'}`).join(' ');
        ok(M.sig===1&&M.sigAcc[3]===1,'gp notation key signature: one sharp, F♯',JSON.stringify(M.sigAcc));
        ok(sig(0)==='1=E4:8u 1 &=G4:8u 2=B4:8d 2 &=E5:8d 3=B4:8tu 3 trip=G4:8tu 3 let=E4:8tu 4=G4:8.u 4 a=B4:16u'&&I(0)[7].gr===I(0)[8].gr&&I(0)[4].gr===I(0)[6].gr,'gp notation bar of 8ths, triplet, dotted 8th',sig(0));
        ok(sig(1)==='1=C5:4d 2=E4:16u 2 e=G4:16u 2 &=C5:16u 2 a=E5:16u 3=r:8 3 &=E5:8d 4=E5~:4d'&&I(1)[1].gr===I(1)[4].gr,'gp notation 16ths, rest, tie',sig(1));
        ok(M.bars[2].time&&M.bars[2].num===6&&sig(2)==='1=E4:8u 2=G4:8u 3=B4:8u 4=E5:8d 5=B4:8d 6=G4:8d'&&I(2)[0].gr===I(2)[2].gr&&I(2)[2].gr!==I(2)[3].gr,'gp notation 6/8 beamed in 3s',sig(2));
        ok(M.bars[3].time&&sig(3)==='1=D♯5[1]:4d 2=D5[0]:4d 3=D♯5[1]:4d 4=F5[0]:4d','gp notation accidentals',sig(3));
        ok(I(4).length===1&&I(4)[0].full,'gp notation whole bar rest');
        ok(JSON.stringify(X.gpPieces(1200))==='[{"v":4,"d":960},{"v":16,"d":240}]'&&JSON.stringify(X.gpVal(320))==='{"v":8,"tup":3}'&&JSON.stringify(X.gpVal(1440))==='{"v":4,"dot":true}','gp notation lengths',JSON.stringify(X.gpPieces(1200)));
        X.tabPutBack(); ok(X.gp&&X.gp.name==='highway-demo.gp5'&&X.F.key===9,'gp notation tab put back',X.gp&&X.gp.name);
        { // the incoming line under the one being played: the next bars; the loop's start once the line reaches the loop's end; none past the end
          const L0=g.loop, nx=X.gpSheetNext; g.loop=null; const plain=[nx(0,2),nx(8,2),nx(10,2)].join();
          g.loop=[8,11]; const loop=[nx(8,2),nx(10,2),nx(8,4)].join(); g.loop=[8,9]; const short=nx(8,2); g.loop=L0;
          ok(plain==='2,10,'&&loop==='10,8,'&&short==null,'gp notation incoming line',JSON.stringify([plain,loop,short]));}
        // finger colors: one finger a fret in a position, chords as their chord diagram, open strings no finger
        X.tabOpen({tab:{name:'Fingers',tempo:84,time:'4/4',tuning:[40,45,50,55,59,64],capo:0,bars:['4:2/7 4:2/7 4:6/8 4:6/6+5/6','4:5/3+4/2+3/0+2/1+1/0 4:6/3+5/2+4/0+3/0+2/0+1/3 4:6/5+5/7+4/7+3/6+2/5+1/5 4:6/0']}});
        const fgs=X.gp.ev.map(e=>e.notes.map(n=>n.fg).join('')).join(' ');
        ok(fgs==='2 2 3 11 32010 210003 134211 0','gp finger colors',fgs);
        X.tabPutBack();
        { // a chord name's diagram: the chord as played where it's named (frets from the beat, degrees in that chord), slash bass kept;
          // a tab's names, which have no beat of their own, use the notes under them
          const sh=C=>{const k=X.gpChordShape(C); return k.fr.map(f=>f==null?'x':f).join('')+' '+k.degs.join(' ');};
          const ch=X.gp.chords.filter(c=>!c.none), am=sh(ch[0]), f=sh(ch[1]);
          ok(ch[0].name==='Am'&&am==='x02210 × R 5 R ♭3 5'&&ch[1].name==='F'&&f==='133211 R 5 R 3 5 R','gp chord name shape',JSON.stringify([am,f]));
          X.gpArpOpen(null,d.getElementById('hw'),{x0:10,x1:60,y0:2,y1:24,C:ch[1]}); const el=d.getElementById('gparp');
          ok(!el.hidden&&/^F/.test(el.textContent)&&el.querySelector('svg.updiag')&&/degree in F/.test(el.textContent),'gp chord name diagram',el.textContent);
          X.gpArpClose();
          X.tabOpen({tab:{name:'Slash',tempo:84,time:'4/4',tuning:[40,45,50,55,59,64],capo:0,chords:['D/A'],bars:['4:5/0+4/0+3/2+2/3+1/2 2:r 4:r']}});
          const sl=X.gp.chords.find(c=>!c.none), ss=sl&&sh(sl); ok(sl&&sl.name==='D/A'&&ss==='x00232 × 5 R 5 R 3','gp slash chord shape',JSON.stringify([sl&&sl.name,ss]));
          X.tabPutBack();}}
      click(d.querySelector('[data-act=play]')); w.clearInterval(g.timer); run(30); ok(g.playing&&g.cur>=g.bars[8].q0-1e-6&&g.cur<=g.bars[11].q1,'gp loop wraps',g.cur);
      click(d.querySelector('[data-act=play]')); text('gp');
      { // the timer on the highway: it runs from Go, pause keeps what's left, and when time's up the loop finishes its pass
        const tm=()=>d.querySelector('#panel select[data-tm]'), set=v=>{tm().value=String(v); tm().dispatchEvent(new w.Event('change',{bubbles:true}));};
        ok(tm(),'gp timer in the play bar'); set(30); X.gpSeek(g.bars[8].q0);
        click(d.querySelector('[data-act=play]')); w.clearInterval(g.timer); run(12); click(d.querySelector('[data-act=play]'));
        const left=X.st.tLeft; ok(!g.playing&&left>20&&left<30&&/^0:2\d left$/.test(d.getElementById('tleft').textContent),'gp timer pause keeps the time left',[left,d.getElementById('tleft').textContent]);
        click(d.querySelector('[data-act=play]')); w.clearInterval(g.timer); run(30);
        ok(g.playing&&/finishing the loop/.test(d.getElementById('tleft').textContent),'gp timer finishes the loop',d.getElementById('tleft').textContent);
        run(25); ok(!g.playing&&X.st.timeUp===30&&Math.abs(g.cur-g.bars[8].q0)<1e-6&&/Done/.test(d.getElementById('tleft').textContent),'gp timer ends at the loop’s end',[g.playing,X.st.timeUp,g.cur]);
        set(0);}
      // Play swaps: another Play choice goes back to Drill with your key, Guitar Pro file comes back to the highway
      ok(d.querySelector('#exhead [data-row=plan][data-act=gpopen]')&&!d.querySelector('#exhead [data-row=prog][data-act=gpopen]'),'gp under Play');
      bc('plan','line'); ok(X.gp&&X.gp.off&&d.getElementById('hw').hidden&&X.F.key===key0&&X.D.plan==='line','gp swaps out',[X.F.key,X.D.plan]); text('gp swapped out');
      click(d.querySelector('#exhead [data-row=plan][data-act=gpopen]')); ok(!X.gp.off&&!d.getElementById('hw').hidden&&X.F.key===9&&X.gp.loop&&X.gp.loop.join()==='8,11','gp swaps back',[X.F.key,X.gp.loop]);
      // the file and where you were come back on the next visit; the Songs tab opens it too; ✕ forgets it
      X.gpSeek(g.bars[9].q0); bc('plan','line'); w.dispatchEvent(new w.Event('pagehide')); await wait(30);
      const fid=JSON.parse(w.localStorage.getItem(X.GP_PLACE_KEY)||'{}').fid;
      ok(fid&&!w.localStorage.getItem(X.GP_FILE_KEY)&&JSON.parse(w.localStorage.getItem(X.GP_PLACE_KEY)).off===true,'gp kept',w.localStorage.getItem(X.GP_PLACE_KEY));
      let gf; for(let i=0;i<200&&!(gf=await X.gpDbGet(fid));i++) await wait(10); ok(gf?.size===2672,'gp file stored in IndexedDB'); // the write can land after pagehide's 30 ms when the run is slow (coverage)
      {const raw={}; for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i); raw[k]=w.localStorage.getItem(k);}
        const r=mk(true,null,raw), w2=r.dom.window, d2=w2.document; await wait(60); const X2=w2.__fretDebug, g2=X2.gp;
        ok(!r.errs.length&&g2&&g2.name==='highway-demo.gp5'&&g2.off&&g2.loop&&g2.loop.join()==='8,11'&&Math.abs(g2.cur-g2.bars[9].q0)<1e-3&&g2.prev&&g2.prev.key===key0,'gp restored',r.errs.join()+JSON.stringify(g2&&{off:g2.off,loop:g2.loop,cur:g2.cur}));
        d2.querySelector('[data-mode=drill]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        d2.querySelector('#exhead [data-row=plan][data-act=gpopen]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        ok(X2.st.mode==='drill'&&!X2.gp.off&&!d2.getElementById('hw').hidden&&X2.F.key===9&&Math.abs(X2.gp.cur-g2.bars[9].q0)<1e-3,'gp back after a reload',[X2.st.mode,X2.gp.off,X2.F.key]);
        const t2=d2.querySelector('.app').textContent; ok(!BAD_TEXT.test(t2),'gp restored text');
        d2.querySelector('[data-act=gpclose]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        ok(!X2.gp&&X2.F.key===key0&&!w2.localStorage.getItem(X2.GP_FILE_KEY)&&!w2.localStorage.getItem(X2.GP_PLACE_KEY),'gp close forgets',X2.F.key);
        await wait(30); ok(!(await X2.gpDbGet(fid)),'gp close drops the stored file');
        d2.querySelector('[data-mode=songs]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
        ok(/Add Guitar Pro files/.test(d2.querySelector('.songlist [data-act=gpadd]')?.textContent||''),'gp Songs entry');
        await wait(40); w2.close();}
      click(d.querySelector('#exhead [data-row=plan][data-act=gpopen]'));
      click(d.querySelector('[data-act=gpclose]')); ok(!X.gp&&d.getElementById('hw').hidden&&X.F.key===key0,'gp closes',X.F.key);
      // the other tracks, heard and not shown (Others): every track but the highway's plays on the same clock, drums on a small kit
      {X.saved.gpBack=false; X.gpOpenFile(fx('gpif-extras.gp'),'gpif-extras.gp'); await wait(30); const g=X.gp, row=()=>d.querySelector('#exhead .gpbackr');
        ok(g&&g.ti===0&&row()&&/Muted/.test(row().textContent)&&!d.getElementById('gpBackVol')&&!d.querySelector('#exhead .gpbackh'),'gp others row, off by default',row()&&row().textContent);
        click(row().querySelector('[data-act=gpback]'));
        ok(X.saved.gpBack===true&&/Playing/.test(row().textContent)&&d.getElementById('gpBackVol')&&/Heard, not shown: Bass, Drums \(drums, on a simple kit\)/.test(d.querySelector('#exhead .gpbackh')?.textContent||''),'gp others on',d.querySelector('#exhead .gpbackh')?.textContent);
        const E=X.gpBackBuild(), by=k=>E.filter(e=>e.k===k);
        ok(g.backTr.map(t=>t.name).join()==='Bass,Drums'&&by('g').length===0&&by('b').length===5&&by('b').every((e,u)=>e.m===30&&Math.abs(e.q0-g.bars[u].q0)<1e-9)&&by('d').map(e=>e.m).join()==='36,36,36,36,38'&&Math.abs(by('d')[4].q1-by('d')[4].q0-1.5)<1e-9,'gp others: bass and drums in playing order',JSON.stringify(E));
        g.backN=0; w.__starts=0; X.gpBackQueue({t0:100,q0:0,sq:0},0,g.total); ok(g.backN===10&&w.__starts>=10,'gp others are scheduled',[g.backN,w.__starts]);
        g.backN=0; X.gpBackQueue({t0:100,q0:0,sq:0},g.bars[1].q0,g.bars[2].q0); ok(g.backN===2,'gp others in a loop\'s stretch only',g.backN);
        const vi=d.getElementById('gpBackVol'); vi.value='30'; vi.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.gpBackVol===30&&d.getElementById('gpBackVol').value==='30','gp others volume',X.saved.gpBackVol);
        {const sp=d.getElementById('gpSpot'); ok(sp&&sp.value==='35'&&Math.abs(X.gpSpotGain()-0.3*(1-0.65*0.35))<1e-9&&X.gpSpotHz()<18000&&X.gpSpotHz()>700,'gp spotlight default mild',[sp&&sp.value,X.gpSpotGain(),X.gpSpotHz()]);
          sp.value='100'; sp.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.gpSpot===100&&X.gpSpotHz()===700&&Math.abs(X.gpSpotGain()-0.3*0.35)<1e-9,'gp spotlight full',[X.gpSpotHz(),X.gpSpotGain()]);
          const s0=d.getElementById('gpSpot'); s0.value='0'; s0.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.gpSpot===0&&X.gpSpotHz()===18000&&Math.abs(X.gpSpotGain()-0.3)<1e-9,'gp spotlight off',[X.gpSpotHz(),X.gpSpotGain()]); delete X.saved.gpSpot;}
        g.ti=1; const T=X.gpBackBuild(); ok(T.filter(e=>e.k==='g'&&e.q0===g.bars[3].q0&&Math.abs(e.q1-e.q0-4)<1e-9).map(e=>e.m).join()==='40,47,52'&&g.backTr.map(t=>t.name).join()==='Lead,Drums','gp others: a tie rings on',JSON.stringify(T.filter(e=>e.k==='g'))); g.ti=0; X.gpBackBuild();
        click(row().querySelector('[data-act=gpback]')); g.backN=0; X.gpBackQueue({t0:100,q0:0,sq:0},0,g.total); ok(!X.saved.gpBack&&g.backN===0&&!d.getElementById('gpBackVol')&&!d.getElementById('gpSpot'),'gp others off');
        text('gp others'); click(d.querySelector('[data-act=gpclose]')); await wait(30);}
      // Guitar Pro files become songs: several at once, each stored once, one failing never stops the rest
      for(const f of await X.gpDbList()) if(f.name==='lyrics.gp5') await X.gpDbDel(f.id); // the lyrics test's file, kept when it opened
      {const fz=f=>({name:f,buf:fx(f)}), R=await X.gpImport([fz('highway-demo.gp5'),fz('test-riff.gp4'),fz('test-riff-repeat.gp5'),fz('highway-demo.gp5'),{name:'new.gp',buf:new Uint8Array([80,75,3,4]).buffer},{name:'junk.gp5',buf:new Uint8Array(40).buffer}]);
        ok(R.map(r=>r.status).join()==='added,added,clash,dup,fail,fail','gp import statuses',R.map(r=>r.status+':'+(r.msg||'')).join(' | '));
        const sk=X.LOG.skills[R[0].song];
        ok(sk&&sk.name==='Highway demo in A minor'&&sk.artist==='Self-made test file'&&sk.key===9&&sk.minor===true&&sk.tempo===84&&sk.gp&&sk.gp.file==='highway-demo.gp5'&&sk.key===9&&sk.minor&&sk.tempo===84,'gp song fields',JSON.stringify(sk&&{k:sk.key,m:sk.minor,t:sk.tempo,gp:sk.gp&&sk.gp.file}));
        {const N=(f,n,ar)=>X.gpNameFromFile({name:n,artist:ar},f);
          const a1=N('Pavement_-_Cream_Of_Gold.gp4','',''), a2=N('Cream of Gold - Pavement.gp5','Cream of gold',''), a3=N('riff.gp5','',''), a4=N('X - Y.gp5','T','Me');
          ok(a1.name==='Cream Of Gold'&&a1.artist==='Pavement'&&a2.artist==='Pavement'&&a2.name==='Cream of gold'&&!a3.name&&!a3.artist&&a4.name==='T'&&a4.artist==='Me'&&!a4.named.length,'gp artist and title from the file name',JSON.stringify([a1,a2,a3,a4]));}
        ok(sk&&sk.parts.map(p=>p.name+': '+p.text).join(' | ')==='Riff: (Am, Am, F, G) x2 | Lick: (Am) x2, F, G','gp song parts',sk&&JSON.stringify(sk.parts)); // A minor: i, ♭VI, ♭VII
        ok((await X.gpDbList()).length===2,'gp files stored once');
        mode('songs'); text('gp songs');
        await X.gpOpenSong(R[0].song); ok(X.gp&&X.gp.name==='highway-demo.gp5'&&X.st.mode==='drill','gp opens from its song');
        click(d.querySelector('[data-act=gpclose]')); await wait(30); ok((await X.gpDbList()).length===2,'gp close keeps a song’s file');
        // the Songs tab: a line per song with a search, a song's file and Play along, files picked or dropped, the Files view
        mode('songs'); await wait(30);
        const rows=()=>[...d.querySelectorAll('#slRows tr')].map(r=>r.textContent);
        ok(rows().some(t=>/Highway demo in A minor.*Am.*84.*GP/.test(t)),'songs list line',rows().join(' | '));
        const fi=d.getElementById('slFind'); fi.value='riff'; fi.dispatchEvent(new w.Event('input',{bubbles:true})); ok(rows().length===1&&/test riff/i.test(rows()[0]),'songs search',rows().join(' | '));
        fi.value=''; fi.dispatchEvent(new w.Event('input',{bubbles:true}));
        click(d.querySelector(`.sl-b[data-id="${R[0].song}"]`)); await wait(20);
        ok(/highway-demo\.gp5/.test(d.querySelector('.gp-file')?.textContent||'')&&d.querySelector('.gp-file [data-act=gpplay]'),'song page file row',d.querySelector('.gp-file')?.textContent);
        click(d.querySelector('.gp-file [data-act=gpplay]')); await wait(30); ok(X.gp&&X.st.mode==='drill','Play along opens the highway'); click(d.querySelector('[data-act=gpclose]')); await wait(20);
        mode('songs'); await wait(30); click(d.querySelector(`.sl-b[data-id="${R[0].song}"]`)); await wait(20); click(d.querySelector('.gp-file [data-act=gpplayacc]')); await wait(30); ok(X.gp&&X.gp.acc==='strum'&&X.gp.accTr&&X.st.mode==='drill','Simplified accompaniment opens the highway with the last kind',X.gp&&X.gp.acc); click(d.querySelector('[data-act=gpclose]')); await wait(20);
        mode('songs'); const F2=(f,n)=>new w.File([require('fs').readFileSync(require('path').join(__dirname,'fixtures',f))],n||f);
        await X.gpRunImport([F2('test-riff-repeat.gp3','another.gp3'),new w.File([new Uint8Array([80,75,3,4])],'later.gp')]); await wait(30);
        const imp=d.querySelector('.gp-imp')?.textContent||''; ok(/Done/.test(imp)&&/already has a different file/.test(imp)&&/Guitar Pro 7 file is damaged/.test(imp),'import panel',imp.slice(0,300)); text('import panel');
        click(d.querySelector('[data-act=gpimpnew]')); await wait(40); ok(Object.values(X.LOG.skills).some(sk=>sk.name==='Fretmap test riff (2)'&&sk.gp),'clash added as its own song');
        click(d.querySelector('.songlist [data-act=gpfiles]')); await wait(20); ok(/Guitar Pro files kept in this browser/.test(d.querySelector('.song-ed').textContent)&&d.querySelectorAll('.gp-ft tbody tr').length===3,'files view',d.querySelectorAll('.gp-ft tbody tr').length); text('files view');
        click(d.querySelector('[data-act=gpfclear]')); click(d.querySelector('[data-act=gpfclear]')); await wait(40); ok((await X.gpDbList()).length===0&&!d.querySelector('.songlist [data-act=gpfiles]'),'remove all files');
        click(d.querySelector(`.sl-b[data-id="${R[0].song}"]`)); await wait(20); ok(/not in this browser/.test(d.querySelector('.gp-file')?.textContent||'')&&!d.querySelector('.gp-file [data-act=gpplay]'),'song without its file');
        await X.gpDbClear();}
    }
    ok(!errs.length,`${L} errors`,errs.join(' | '));
    w.close();
  }

  // the tutor: no key, then a key; what it sends; a proposal checked, edited and accepted; a song loop; bad proposals refused
  for(const wide of [true,false]){
    const L=wide?'wide':'phone', {dom,errs}=mk(wide), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const T=()=>d.getElementById('tutor'), q=sel=>T().querySelector(sel)||d.getElementById('setpage').querySelector(sel), TS=()=>T().textContent+d.getElementById('setpage').textContent; // the tutor's settings are in Settings › Tutor
    const calls=[], replies=[];
    w.fetch=async(url,o)=>{calls.push({url,h:o.headers,b:JSON.parse(o.body)}); const r=replies.shift()||{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'};
      return r.status?{ok:false,status:r.status,json:async()=>({error:{message:'bad key'}})}:{ok:true,status:200,json:async()=>({usage:{input_tokens:300,output_tokens:600,cache_read_input_tokens:2500,cache_creation_input_tokens:200,cache_creation:{ephemeral_1h_input_tokens:200,ephemeral_5m_input_tokens:0}},...r})};};
    const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
    ok(T().hidden,`${L} tutor starts hidden`);
    click(d.getElementById('tutorBtn')); ok(!T().hidden&&!T().querySelector('#tuKeyIn')&&(click(q('[data-tu=set]')),q('#tuKeyIn'))&&X.st.setOn&&!/sk-ant-test/.test(T().innerHTML),`${L} tutor asks for a key`);
    { // the beat grid, worked out in code: eighths, a dotted rhythm, rests, triplets, 16ths, 6/8, ties, a gap, a second voice
      const H=(num,den,len)=>({num,den,start:3840,len:len||num*3840/den,feel:0}), B=(t,d,v,o={})=>({bar:0,t:3840+t,d,v,voice:0,notes:o.n===undefined?[{s:3,f:5}]:o.n,...o}), G=(h,bs)=>X.tuBarGrid(bs,h,n=>n.hammer?['slur to next']:[]);
      const e8=G(H(4,4),[0,1,2,3,4,5,6,7].map(i=>B(i*480,480,8)));
      ok(e8==='4/4: 1 = {3,5}, 8th | 1 & = {3,5}, 8th | 2 = {3,5}, 8th | 2 & = {3,5}, 8th | 3 = {3,5}, 8th | 3 & = {3,5}, 8th | 4 = {3,5}, 8th | 4 & = {3,5}, 8th',`${L} grid: eighths`,e8);
      const dot=G(H(4,4),[B(0,1440,4,{dot:true}),B(1440,480,8),B(1920,720,8,{dot:true}),B(2640,240,16),B(2880,960,4,{n:[],rest:true})]);
      ok(dot==='4/4: 1 = {3,5}, dotted quarter | 2 & = {3,5}, 8th | 3 = {3,5}, dotted 8th | 3 a = {3,5}, 16th | 4 = rest, quarter',`${L} grid: dotted rhythm and a rest`,dot);
      const tri=G(H(4,4),[B(0,960,4),B(960,320,8,{tup:3}),B(1280,320,8,{tup:3}),B(1600,320,8,{tup:3}),B(1920,240,16),B(2160,240,16),B(2400,240,16),B(2640,240,16)]);
      ok(tri==='4/4: 1 = {3,5}, quarter | 2 = {3,5}, 8th triplet | 2 trip = {3,5}, 8th triplet | 2 let = {3,5}, 8th triplet | 3 = {3,5}, 16th | 3 e = {3,5}, 16th | 3 & = {3,5}, 16th | 3 a = {3,5}, 16th | 4 = nothing written to the end of the bar',`${L} grid: triplets, 16ths, a short bar`,tri);
      const c68=G(H(6,8),[B(0,1440,4,{dot:true,n:[{s:2,f:1,tie:true}]}),B(1440,480,8),B(1920,480,8,{n:[]}),B(2400,480,8)]);
      ok(c68==='6/8 (counted in 8ths): 1 = held {2,1} (tied, not picked again), dotted quarter | 4 = {3,5}, 8th | 5 = rest, 8th | 6 = {3,5}, 8th',`${L} grid: 6/8 and a tie`,c68);
      const v2=G(H(4,4),[B(0,1920,2),B(1920,1920,2),{...B(960,960,4),voice:1,notes:[{s:6,f:3}]}]);
      ok(v2==='4/4: 1 = {3,5}, half | 3 = {3,5}, half || second voice: 1 = nothing written until 2 | 2 = {6,3}, quarter | 3 = nothing written to the end of the bar',`${L} grid: second voice`,v2);
    }
    { // chord names for the other guitar: a change inside a bar, an arpeggio, a slash chord, drop D
      const STD=[64,59,55,50,45,40], tr={tuning:STD,capo:0}, H={num:4,den:4,start:0,len:3840};
      const sh=(t,d,frets)=>({bar:0,t,d,voice:0,notes:frets.split('').map((f,i)=>f==='x'?null:{s:6-i,f:+f}).filter(Boolean)});
      const two=X.tuBarChords(tr,[sh(0,1920,'x32010'),sh(1920,960,'320003'),sh(2880,960,'320003')],H);
      ok(two==='C (x32010), then G (320003) on 3',`${L} chords: a change inside the bar`,two);
      const arp=X.tuBarChords(tr,[0,1,2,3].map(i=>({bar:0,t:i*960,d:960,voice:0,notes:[[5,3],[4,2],[3,0],[2,1]].map(([s,f])=>({s,f})).slice(i,i+1)})),H);
      ok(arp==='C, arpeggiated (x3201x)',`${L} chords: an arpeggio`,arp);
      const sl=X.tuBarChords(tr,[sh(0,3840,'332010')],H); ok(sl==='C/G (332010)',`${L} chords: a slash chord`,sl);
      const dd=X.tuBarChords({tuning:[64,59,55,50,45,38],capo:0},[sh(0,3840,'000232')],H); ok(dd==='D (000232)',`${L} chords: drop D`,dd);
    }
    { // chord names from a song's frets: strict, with fretmap's own names offered when the tutor's is wrong
      const E=(n,f)=>X.tuChordErr(n,f), N=X.tuChordNames(X.parseFrets?X.parseFrets('x20230'):[null,2,0,2,3,0]);
      ok(N[0]==='Bm7add11'&&N.includes('E7sus4/B')&&N.includes('D6sus2/B'),`${L} chord names for x20230`,JSON.stringify(N));
      ok(/E, which isn't in Bm7\..*fretmap's names for x20230: Bm7add11/.test(E('Bm7','x20230'))&&E('Bm7add11','x20230')===''&&E('E7sus4/B','x20230')==='',`${L} x20230: Bm7 refused, Bm7add11 and E7sus4/B accepted`,E('Bm7','x20230'));
      ok(/missing C♯ of Bm11/.test(E('Bm11','x20230')),`${L} x20230: Bm11 needs its 9th`,E('Bm11','x20230'));
      ok(/E, which isn't in D\/F♯.*Dadd9\/F♯/.test(E('D/F#','2x0230'))&&E('Dadd9/F#','2x0230')==='',`${L} 2x0230: D/F♯ refused, Dadd9/F♯ accepted`,E('D/F#','2x0230'));
      ok(/so it's a slash chord, not C\..*C\/G/.test(E('C','332010'))&&E('C/G','332010')===''&&E('Am','x02210')==='',`${L} a bass that isn't the root needs a slash name`,E('C','332010'));
      { // a top-string triad named by its root: fretmap renames it over its bass instead of refusing it (log 2026-12-13, 12-17)
        const cl=[{kind:'chord',name:'D',frets:'x-x-x-2-3-2'},{kind:'chord',name:'A',frets:'x-x-x-6-5-5'},{kind:'chord',name:'Dsus4',frets:'x-x-x-2-3-3'},{kind:'chord',name:'D',frets:'x-x-x-2-3-1'}], er=[], ck=[]; X.tuClaims(cl,er,ck,X.positions(X.cur.key));
        ok(cl.map(c=>c.name).join()==='D/A,A/C♯,Dsus4/A,D'&&er.length===1&&/isn't in D/.test(er[0])&&/spells D\/A: A is lowest/.test(ck[0]),`${L} root-named triads over another bass are renamed; wrong notes still refused`,JSON.stringify([cl.map(c=>c.name),er,ck])); }
      const pc=X.parseChords('Bm7add11 Dadd9/F# D6sus2/B Em11'); ok(pc.bars.length===4&&!pc.bad.length,`${L} the new names read back in a progression`,JSON.stringify(pc.bad));
    }
    { // the system prompt's examples are fretmap's own verdicts
      const E=X.TU_EXAMPLES; ok(E.ok.every(it=>!X.tuCheck({name:'x',items:[it],claims:[]}).errs.length||it.ex==='gploop'),`${L} tutor examples pass`,JSON.stringify(E.ok.map(it=>X.tuCheck({name:'x',items:[it],claims:[]}).errs)));
      const bad=E.bad.filter(x=>!X.tuCheck({name:'x',items:[x.item],claims:[]}).errs.includes(x.err)); ok(!bad.length,`${L} tutor rejected examples`,JSON.stringify(bad.map(x=>[x.err,X.tuCheck({name:'x',items:[x.item],claims:[]}).errs])));
    }
    w.localStorage.removeItem('fret-tutor-log-v1'); click(q('[data-tu=lmem]')); ok(X.saved.tuLog==='mem',`${L} developer log turns on`);
    q('#tuKeyIn').value='sk-ant-test'; click(q('[data-tu=setok]')); ok(w.localStorage.getItem('fret-claude-key')==='sk-ant-test'&&q('#tuIn'),`${L} tutor key saved`);
    if(wide){ // the tutor box's Enter hint shows for a moment, never lingers over the cards, and typing hides it
      const tip=d.getElementById('tip'), box=q('#tuIn'), on=()=>tip.classList.contains('on'), show=()=>X.showTip(box);
      box.blur(); box.focus(); const first=on(); await wait(2600); const gone=!on(); box.blur(); box.focus(); const again=on(); box.blur();
      ok(first&&gone&&!again,`${L} tutor Enter hint is brief, once on focus`,JSON.stringify({first,gone,again}));
      show(); const shown=on(); box.value='x'; box.dispatchEvent(new w.Event('input',{bubbles:true})); ok(shown&&!on(),`${L} tutor Enter hint gone on typing`,JSON.stringify({shown,after:on()})); box.value='';
      ok(/\.tu-item \.sumc \.chip\{[^}]*min-width:0[^}]*overflow-wrap:anywhere/.test([...d.querySelectorAll('style')].map(x=>x.textContent).join('')),`${L} tutor card chips wrap inside the panel`);
    }
    ok(!/sk-ant-test/.test(JSON.stringify(X.LOG))&&!/sk-ant-test/.test(w.localStorage.getItem('fret-iv-v1')||''),`${L} key kept apart`);
    d.querySelector('[data-mode=drill]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
    X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); X.gpLoopPart(1);
    const good={content:[{type:'text',text:'Bar 5 pulls off from {1,8} to {1,5} on each string.\n\nBend {3,7} until it sounds like {3,9}.'},{type:'tool_use',id:'tu1',name:'propose_session',input:{name:'Lick: pull-offs and the bend',minutes:15,how_to_use:'Work down the list in order, about five minutes each, and move on once a step feels easy.',
      items:[{ex:'tech',tech:'slurs',pos:5,bpm:50,tempo_why:'t',goal:70,why:'The pull-offs of bar 5, such as {1,8} to {1,5}.',focus:'Pull {1,8} down off the string so {1,5} rings.',move_on:'three clean runs at the goal'},{ex:'prog',prog:'new',plan:'tones',pattern:'arp',pos:5,bpm:50,tempo_why:'t',goal:70,why:'The changes under the Lick.',focus:'Land every finger together.',move_on:'three clean runs in a row'},{ex:'gploop',a:5,b:6,from:60,to:85,step:5,tempo_why:'t',why:'Back to the song.',focus:'Land every finger together.',move_on:'three clean runs in a row'}],
      newProgression:{name:'Lick changes',bars:[{name:'Am',frets:'x02210'},{name:'Am',frets:'x02210'},{name:'F',frets:'133211'},{name:'G',frets:'320003'}]},
      claims:[{kind:'inScale',notes:[[1,8],[1,5],[2,8],[2,5],[3,7],[3,5]]},{kind:'inPosition',pos:5,notes:[[1,8],[3,7],[4,5]]},{kind:'interval',from:[3,7],semitones:2,to:[3,9]},{kind:'chord',name:'F',frets:'133211'}]}}],stop_reason:'tool_use'};
    ok(!X.tuCheck({name:'x',items:[X.TU_EXAMPLES.ok[2]],claims:[]}).errs.length,`${L} tutor song loop example passes`);
    { // learning a song's chords: each once in song order, the hardest changes, the closest strum
      const ctx=X.tuContext().song.chordsToLearn;
      ok(ctx&&ctx.inSongOrder==='Am (x02210) ×2 → F (133211) → G (320003)'&&ctx.distinct.length===3&&/^Am \(x02210\) → F \(133211\): 1 finger stays, 5 move/.test(ctx.hardestChanges[0])&&ctx.rhythm.feel==='straight'&&/^quarters/.test(ctx.rhythm.closestStrumPatterns[0]),`${L} chords to learn`,JSON.stringify(ctx));
      const np={name:'Verse',bars:[{name:'Em7',frets:'022030'},{name:'A',frets:'x02220'},{name:'G5',frets:'3x0033'},{name:'D',frets:'xx0232'}]};
      const chk=(items,np2=np)=>X.tuCheck({name:'x',newProgression:np2,items,claims:[]}).errs;
      const rep=chk([{ex:'prog',prog:'new',plan:'strum',why:'x'}],{name:'V',bars:[{name:'Em7',frets:'022030'},{name:'Em7',frets:'022030'},{name:'Em7',frets:'022030'},{name:'A',frets:'x02220'}]});
      ok(rep.some(e=>/bars 1–3 are all Em7: give each chord once/.test(e)),`${L} a chord three times in a row is refused`,JSON.stringify(rep));
      ok(chk([{ex:'prog',prog:'145',chords:[1,2],why:'x'}]).some(e=>/needs prog "new"/.test(e))&&chk([{ex:'prog',prog:'new',chords:[1,5],why:'x'}]).some(e=>/each from 1 to 4/.test(e))&&chk([{ex:'prog',prog:'new',chords:[2,2],why:'x'}]).some(e=>/two different chords/.test(e)),`${L} chords field is checked`);
      ok(!chk([{ex:'prog',prog:'new',plan:'strum',rpat:'faithful',bpm:50,tempo_why:'t',goal:55,why:'x'},{ex:'prog',prog:'new',plan:'strum',rpat:'faithful',chords:[2,3],bpm:50,tempo_why:'t',goal:50,why:'x'},{ex:'prog',prog:'new',plan:'strum',rpat:'faithful',chords:[1,1,1,1,2,3,4,4],bpm:50,tempo_why:'t',goal:60,why:'x'}]).length,`${L} the default chord session passes`);
      { // the tutor's tools: song facts, options, and a draft checked one change at a time
        const si=X.tuSongInfo({what:'chords',from_bar:5,to_bar:8});
        ok(si.eachOnce&&si.eachOnce.join(' / ')==='1: Am (x02210), full, the open shape / 2: F (133211), full, the E shape at fret 1 / 3: G (320003), full, the open shape'&&/^Am ×2 \(bars 5–6\) → F/.test(si.songOrder),`${L} song_info chords`,JSON.stringify(si));
        { const c0={focus:{key:'A'},song:{file:'f',bars:'1–8'.repeat(40),yourSpeed:'50%',chordsOn_X:{a:1}},progress:['p']}, D0=X.tuCtxDiff(c0,null), c1={focus:{key:'A'},song:{file:'f',bars:'1–8'.repeat(40),yourSpeed:'60%'},progress:['p']}, D1=X.tuCtxDiff(c1,D0.flat), D2=X.tuCtxDiff({...c1,song:{...c1.song,file:'g'}},D1.flat);
          ok(!D0.part&&JSON.stringify(D1.part)==='{"song":{"yourSpeed":"60%"},"noLongerSent":["song: chordsOn_X"]}'&&!D2.part,`${L} the context sends only the parts that changed`,JSON.stringify([D1.part,D2.part])); }
        ok(X.tuBarSpan([3,4,5,9])==='3–5, 9'&&/from the notes in the file/.test(si.about||''),`${L} song_info says where its chords come from`,JSON.stringify([X.tuBarSpan([3,4,5,9]),si.about]));
        const fe=X.tuSongInfo({what:'feel',from_bar:5,to_bar:8}); ok(fe.feel==='straight'&&fe.steps&&Object.values(fe.steps).every(t=>/: 1 /.test(t)),`${L} song_info feel`,JSON.stringify(fe));
        const op=X.tuOptions('prog'); ok(op.fields.rpat.some(x=>/^boom: Boom-chuck/.test(x))&&op.fields.rpat.some(x=>/^faithful: Down, down-up, up-down-up: 1 down · 2 down · 2& up · 3& up · 4 down · 4& up$/.test(x)),`${L} exercise_options strums`,JSON.stringify(op.fields.rpat.slice(0,6)));
        const R=X.tuDraftOps([{op:'clear'},{op:'name',value:'Lick chords'},{op:'progression_from_song',from_bar:5,to_bar:8},
          {op:'add',ex:'prog',fields:{prog:'new',plan:'strum',rpat:'boom',bpm:50,tempo_why:'t',goal:55,why:'Each chord once.',focus:'Land every finger together.',move_on:'three clean runs in a row'}},
          {op:'add',ex:'prog',fields:{prog:'new',plan:'strum',rpat:'zigzag',bpm:50,tempo_why:'t',goal:55,why:'x'}},
          {op:'add',ex:'prog',fields:{prog:'new',plan:'strum',bpm:50,tempo_why:'t',goal:55,why:'x'}},
          {op:'set',item:1,field:'goal',value:500},
          {op:'add',ex:'prog',fields:{prog:'new',plan:'strum',rpat:'faithful',chords:[1,2,3],bpm:50,tempo_why:'t',goal:60,why:'The real order.'}},{op:'set',item:2,field:'focus',value:'Keep strumming through the change.'},{op:'set',item:2,field:'move_on',value:'a clean run at the goal'}]), res=R.results, D0=R.draft;
        ok(res[2].ok&&res[2].progression.length===3&&res[2].songOrderAsChords.join()==='1,2,3',`${L} draft: chords from the song, repeats collapsed`,JSON.stringify(res[2]));
        ok(!res[4].ok&&/rpat "zigzag" isn't one of: .*boom/.test(res[4].errors[0])&&!res[5].ok&&/needs rpat/.test(res[5].errors[0])&&!res[6].ok&&/goal must be/.test(res[6].errors[0])&&res[7].ok,`${L} draft: bad changes refused at once`,JSON.stringify(res.slice(4)));
        ok(D0.items.length===2&&/Boom-chuck/.test(D0.items[0])&&/50 → 55 bpm/.test(D0.items[0])&&/the song is at 84 bpm/.test(D0.items[0])&&/strum Boom-chuck/.test(D0.items[0])&&/Am → F → G/.test(D0.items[1])&&/strum Down, down-up, up-down-up: 1 down/.test(D0.items[1])&&/^nothing/.test(D0.stillToFix),`${L} draft: shown as fretmap builds it`,JSON.stringify(D0));
        const P0={name:'x',newProgression:X.tu.draft.newProgression,items:X.tu.draft.items,claims:[]};
        const pe=X.tuCheck({...P0,reply:'Strum straight 8ths at 70 bpm.'}).errs; ok(pe.some(e=>/says straight 8ths, but the session strums boom-chuck and down, down-up/.test(e))&&pe.some(e=>/says 70 bpm/.test(e))&&!X.tuCheck({...P0,reply:'Slow boom-chuck first, so the shapes sink in.'}).errs.length,`${L} reply can't describe another session`,JSON.stringify(pe));
        ok(X.tuCheck({name:'x',items:[{ex:'prog',prog:'145',plan:'arp',rpat:'faithful',why:'x'}],claims:[]}).errs.some(e=>/rpat only applies/.test(e)),`${L} a strum on a picked item is refused`);
        { // every exercise the tutor makes carries its tempo, chosen from the song (Evan, 2026-12-18); the demo file is at 84 bpm
          const pi=o=>({ex:'prog',prog:'145',plan:'strum',rpat:'backbeat',why:'x',...o}), ce=(...its)=>X.tuCheck({name:'x',items:its,claims:[]}).errs.join(' | ');
          const miss=ce(pi({goal:70,tempo_why:'t'})), noWhy=ce(pi({bpm:50,goal:70})), nan=ce(pi({bpm:'slow',goal:70,tempo_why:'t'}));
          ok(/bpm is missing.*the song is at 84 bpm/.test(miss)&&/tempo_why is missing/.test(noWhy)&&/bpm must be a whole number/.test(nan)&&/goal is missing/.test(ce(pi({bpm:50,tempo_why:'t'}))),`${L} tempo: bpm, goal and tempo_why required, no default`,[miss,noWhy,nan].join(' / '));
          ok(/goal 120 bpm is far above the song's own tempo \(the song is at 84 bpm\)/.test(ce(pi({bpm:60,goal:120,tempo_why:'t'})))&&/bpm 90 starts faster than the song itself/.test(ce(pi({bpm:90,goal:95,tempo_why:'t'})))&&/bpm 70 is above its goal 60/.test(ce(pi({bpm:70,goal:60,tempo_why:'t'})))&&!ce(pi({bpm:50,goal:84,tempo_why:'t'})),`${L} tempo: checked against the song's tempo`,ce(pi({bpm:90,goal:120,tempo_why:'t'})));
          const lp=ce({ex:'gploop',a:5,b:6,from:60,to:130,step:5,tempo_why:'t',why:'x'}), lw=ce({ex:'gploop',a:5,b:6,from:60,to:100,step:5,why:'x'}), tb=ce({ex:'tab',title:'t',tempo:84,time:'4/4',bars:['1:r'],from:60,to:130,step:5,tempo_why:'t',why:'x'});
          ok(/to 130% is far above the song's own speed \(the song is at 84 bpm in bars 5–6\)/.test(lp)&&/tempo_why is missing/.test(lw)&&/109 bpm, far above/.test(tb),`${L} tempo: song loops and tabs too`,[lp,lw,tb].join(' / '));
          const R2=X.tuDraftOps([{op:'clear'},{op:'add',ex:'prog',fields:{prog:'145',plan:'strum',rpat:'backbeat',why:'x',goal:70}},{op:'add',ex:'prog',fields:{prog:'145',plan:'strum',rpat:'backbeat',why:'x',bpm:50,goal:70,tempo_why:'half the song'}},{op:'unset',item:1,field:'bpm'},{op:'set',item:1,field:'bpm',value:100},{op:'set',item:1,field:'bpm',value:60}]).results;
          ok(!R2[1].ok&&/bpm is missing/.test(R2[1].errors.join())&&R2[2].ok&&!R2[3].ok&&!R2[4].ok&&/starts faster/.test(R2[4].errors.join())&&R2[5].ok&&X.tu.draft.items[0].bpm===60,`${L} tempo: edit_draft needs it, can't unset it`,JSON.stringify(R2));
          const lk=X.tuPg(JSON.stringify({drill:{ex:'box',pattern:'updown'}})+' | a box'); ok(lk&&!lk.error&&!(lk.errs||[]).length,`${L} tempo: a page link's drill needs none`,JSON.stringify(lk).slice(0,300)); }
        X.tuDraftOps([{op:'clear'}]); }
    }
    replies.push(good); q('#tuIn').value='The pull-offs in bar 5 are sloppy, a new session please'; click(q('[data-tu=send]')); await wait(30);
    const c0=calls[0]; ok(c0&&c0.url==='https://api.anthropic.com/v1/messages'&&c0.h['x-api-key']==='sk-ant-test'&&c0.h['anthropic-dangerous-direct-browser-access']==='true'&&c0.b.tools[0].name==='propose_session',`${L} tutor request`,c0&&JSON.stringify(c0.h));
    const sent=c0&&c0.b.messages[0].content.map(x=>x.text||'').join(' ');
    ok(/"bar 5":"4\/4: 1 = \{1,8\} slur to next, 8th \| 1 & = \{1,5\}, 8th/.test(sent)&&/\{1,8\} slur to next/.test(sent)&&!/"bar 1"/.test(sent)&&/"bar 7":"F \(133211\)"/.test(sent)&&/works the key out from the notes and chords: A minor, sure/.test(sent)&&/"tuning":"standard, no capo"/.test(sent)&&/"sections":\["Riff: bars 1–4","Lick: bars 5–8"\]/.test(sent)&&/"playOrder":"bars 1–4, 1–8 \(repeats/.test(sent)&&/"tempo":"84 bpm"/.test(sent)&&/pull-offs in bar 5/.test(sent),`${L} tutor sends the loop only`,sent&&sent.slice(0,600));
    ok(!/sk-ant-test/.test(JSON.stringify(c0.b)),`${L} key not in the body`);
    const prop=q('.tu-prop'); ok(prop&&/Lick: pull-offs/.test(prop.textContent)&&q('.tu-ok')&&/6 checks pass/.test(q('.tu-ok').textContent),`${L} tutor card`,prop&&q('.tu-ok')?.textContent);
    const tn=q('.tu-msg.ai:last-of-type .tun')||T().querySelectorAll('.tu-msg.ai .tun')[0]; ok(tn&&tn.textContent==='♭3C',`${L} tutor names notes`,tn&&tn.textContent);
    ok(/A, C, G, E, D: all in A Aeolian|all in A Aeolian/.test(q('.tu-checks').textContent)&&/D \(4\) up 2 semitones is E \(5\)/.test(q('.tu-checks').textContent),`${L} tutor checks`,q('.tu-checks').textContent);
    ok(!BAD_TEXT.test(T().textContent),`${L} tutor text`,(T().textContent.match(BAD_TEXT)||[])[0]);
    click(q('[data-tu=edit]')); click(q('[data-tu=goal][data-i="0"][data-v="5"]')); click(q('[data-tu=edok]'));
    ok(/goal 75 bpm/.test(q('.tu-prop').textContent),`${L} tutor edit goal`,q('.tu-prop').textContent);
    ok(/Starts at 50 bpm, goal 75 bpm · the song is at 84 bpm · t/.test((q('.tu-bpm')||{}).textContent),`${L} tutor card shows the tempo and the song's`,(q('.tu-bpm')||{}).textContent);
    const n0=Object.keys(X.LOG.routines).length; X.saved.bpm=120; click(q('[data-tu=accept]'));
    const r=X.LOG.routines[X.saved.rid]; ok(Object.keys(X.LOG.routines).length===n0+1&&r&&r.items.length===3&&r.items[0].set.goal===75&&r.items[0].set.key===9&&r.items[0].set.mode===5,`${L} tutor saves the session`,JSON.stringify(r&&r.items));
    const np=r&&X.LOG.progs[r.items[1].set.prog]; ok(np&&np.bars.map(b=>b.name).join()==='Am,Am,F,G',`${L} tutor saves the progression`,JSON.stringify(np));
    ok(X.st.ex&&X.st.ex.ex==='tech'&&X.st.mode==='drill'&&d.getElementById('hw').hidden&&X.F.key===9&&X.F.mode===5&&X.D.tech==='slurs',`${L} tutor starts it`,JSON.stringify([X.st.ex&&X.st.ex.ex,X.F]));
    ok(r&&r.items[0].set.bpm===50&&r.items[0].tip.tempoWhy==='t'&&X.saved.bpm===50,`${L} tutor exercise starts at its bpm`,JSON.stringify([r&&r.items[0],X.saved.bpm]));
    click(d.querySelector('[data-act=exnext]')); ok(X.st.ex&&X.st.ex.ex==='prog'&&X.cur.prog&&X.cur.prog.length===4,`${L} new progression plays`,X.D.prog);
    { // the screen the tutor is sent agrees with what's drawn: tempo, the session item, the chord lit, the dots
      const tile=d.querySelectorAll('[data-pci]')[2]; if(tile) click(tile); click(d.querySelector('[data-act=faster]'));
      const S=X.tuScreen(), on=d.querySelector('[data-pci][aria-pressed=true]'), cur=d.querySelector('.exstep[aria-current=step]'), bpm=d.getElementById('bpmVal');
      const dom=[...d.querySelectorAll('#neck .cell .dot')].filter(e=>!e.closest('.hid')).length, listed=S.neck&&typeof S.neck.dots==='object'?Object.values(S.neck.dots).join(' ').split(' ').filter(x=>/^\d+:/.test(x)).length:0;
      ok(S.tab==='Drill'&&bpm&&S.drill.tempo===`${bpm.textContent} bpm`&&on&&S.drill.chordNow.startsWith(`tile ${+on.dataset.pci+1}: ${X.cur.prog[+on.dataset.pci].ch.name}`)&&on.textContent.includes(X.cur.prog[+on.dataset.pci].ch.name)
        &&cur&&S.exercise.item.startsWith('2 of 3: ')&&cur.textContent.includes(S.exercise.item.replace(/^2 of 3: /,''))&&S.exercise.session===r.name&&dom>0&&listed===dom,`${L} tutor screen agrees with the page`,JSON.stringify([S.drill,S.exercise,bpm&&bpm.textContent,on&&on.textContent,cur&&cur.textContent,dom,listed]));
      const st0=X.tuScreenText().text; ok(/^fretmap screen at \d\d:\d\d:\d\d/.test(st0)&&st0.length<4200&&!/sk-ant|undefined|NaN/.test(st0),`${L} tutor screen text`,st0.slice(0,300));
      X.tuShow(true); X.tuRender(); ok(/fretmap screen at/.test(T().querySelector('#tuCtx').textContent),`${L} what the tutor is sent shows the screen`); if(!wide) X.tuShow(false); }
    click(d.querySelector('[data-act=exnext]')); const g=X.gp;
    ok(X.st.ex&&X.st.ex.ex==='gploop'&&!d.getElementById('hw').hidden&&g.loop&&g.loop.join()==='8,9'&&Math.abs(X.saved.gpSpeed-0.6)<1e-9,`${L} song loop opens`,JSON.stringify([g&&g.loop,X.saved.gpSpeed]));
    { // the stretch on the loop is counted as it plays; marking it clean speeds up from the top of the next pass
      const run=secs=>{const stop=w.__now+secs; while(w.__now<stop){w.__now+=0.02; X.gpSchedule(); X.gpFrame();}};
      ok(d.querySelector('#pbar [data-act=gpgrade][data-v=clean]')?.disabled,`${L} nothing to mark before playing`);
      X.gpPlay(); w.clearInterval(g.timer); run(25); const r0=X.gpRunNow();
      ok(r0&&r0.passes===2&&/2 passes/.test(d.getElementById('gppass')?.textContent||''),`${L} song loop passes counted`,JSON.stringify(r0&&{p:r0.passes,s:r0.secs}));
      click(d.querySelector('#pbar [data-act=gpgrade][data-v=mostly]')); ok(Math.abs(X.saved.gpSpeed-0.6)<1e-9&&g.pend==null&&g.lg.grade==='mostly'&&!g.lg.clean,`${L} mostly: logged, no speed-up`);
      click(d.querySelector('#pbar [data-act=gpgrade][data-v=clean]')); ok(Math.abs(X.saved.gpSpeed-0.6)<1e-9&&Math.abs(g.pend-0.65)<1e-9&&r.items[2].set.now===65&&g.lg.clean&&g.lg.grade==='clean'&&d.querySelector('#pbar [data-act=gpgrade][data-v=clean][aria-pressed=true]'),`${L} clean stretch waits for the next pass`,JSON.stringify([X.saved.gpSpeed,g.pend]));
      run(10); ok(Math.abs(X.saved.gpSpeed-0.65)<1e-9&&g.pend==null&&g.lg&&!g.lg.clean&&X.lg.last.clean&&X.lg.last.grade==='clean'&&X.lg.last.cleanPct===60&&X.lg.last.passes>=2,`${L} clean stretch speeds up`,JSON.stringify([X.saved.gpSpeed,X.lg.last]));
      X.gpPause();
      { // what a highway result keeps for the tutor (Evan, 2026-12-15): times, start and stop bars, partial passes, a comment; short runs count
        const D0=w.Date.now, base=D0()-w.__now*1000; w.Date.now=()=>base+w.__now*1000;
        try{ const B0=g.bars[g.loop[0]].bi+1, B1=g.bars[g.loop[1]].bi+1;
          g.noMerge=true; X.gpPlay(); w.clearInterval(g.timer); run(5); X.gpPause(); const e1=X.lg.last;
          ok(e1&&e1.secs>=3&&e1.secs<15&&e1.end>e1.t&&e1.runs&&e1.runs.length===1&&e1.runs[0].from>=B0&&e1.runs[0].to>=B0&&e1.runs[0].to<=B1&&typeof e1.part==='number',`${L} highway result: a short run is logged with its times and bars`,JSON.stringify(e1));
          X.gpPlay(); w.clearInterval(g.timer); run(4); X.gpPause();
          ok(X.lg.last===e1&&e1.runs.length===2&&e1.runs[1].secs>=3&&e1.runs[1].t0>=e1.runs[0].t1,`${L} a short run on the same loop joins the stretch`,JSON.stringify(e1.runs));
          const box=d.querySelector('#gppass .rnote'); ok(box&&!box.disabled&&box.dataset.tip,`${L} comment box beside the marks`);
          box.value='  B string buzzed in bar 10 '; box.dispatchEvent(new w.Event('input',{bubbles:true})); box.dispatchEvent(new w.Event('change',{bubbles:true}));
          ok(e1.note==='B string buzzed in bar 10'&&JSON.parse(w.localStorage.getItem('fret-log-v1')).sessions.some(s=>s.entries.some(x=>x.id===e1.id&&x.note===e1.note)),`${L} comment saved with the result`,JSON.stringify(e1.note));
          X.render(); ok(d.querySelector('#gppass .rnote')?.value===e1.note,`${L} comment shows again after a redraw`);
          const tx=X.tuEntryText(e1);
          ok(/\d+:\d\d:\d\d to \d+:\d\d:\d\d/.test(tx)&&/\d+ s played in 2 runs/.test(tx)&&/started at bar \d+, stopped at bar \d+/.test(tx)&&/\d+ partial/.test(tx)&&/comment: “B string buzzed in bar 10”/.test(tx)&&/runs: .* \| /.test(tx)&&!/undefined|NaN/.test(tx),`${L} the tutor gets the result's details`,tx);
          const sent=JSON.stringify(X.tuContext()); ok(sent.includes(e1.id)&&/B string buzzed/.test(sent),`${L} the open track's latest results go in the tutor's context`,sent.slice(0,200));
        } finally{ w.Date.now=D0; } }
    }
    ok(!BAD_TEXT.test(d.querySelector('.app').textContent),`${L} song loop text`);
    ok(wide?!T().hidden:T().hidden,`${L} tutor after accept`); if(!wide) click(d.getElementById('tutorBtn'));
    // bad proposals: one retry with the errors, then refused
    const bad={content:[{type:'text',text:'Try this.'},{type:'tool_use',id:'tu2',name:'propose_session',input:{name:'X',items:[{ex:'box',pattern:'zigzag',pos:4,bpm:50,tempo_why:'t',goal:70,why:'x'}],claims:[{kind:'inScale',notes:[[2,6],[1,4]]}]}}],stop_reason:'tool_use'};
    const k0=calls.length; replies.push(bad,{...bad,content:[bad.content[0],{...bad.content[1],id:'tu3'}]}); q('#tuIn').value='something else, a new session'; click(q('[data-tu=send]')); await wait(30);
    const retry=calls[k0+1], last=retry&&retry.b.messages[retry.b.messages.length-1].content[0];
    ok(calls.length===k0+2&&last&&last.type==='tool_result'&&last.is_error&&/zigzag/.test(last.content)&&/\{1,4\} is not in A Aeolian/.test(last.content)&&/pos 4/.test(last.content),`${L} tutor retries with the errors`,last&&last.content);
    ok(calls[k0].b.messages.at(-1).content[0].type==='tool_result'&&calls[k0].b.messages.at(-1).content[0].tool_use_id==='tu1',`${L} tutor reports the accept`);
    ok(!q('.tu-prop')&&q('.tu-err'),`${L} tutor refuses a bad proposal`);
    { const sentH=calls[k0].b.messages.at(-1).content.map(x=>x.text||'').join(' ');
      ok(!/the player said/.test(sentH)&&/you proposed “Lick: pull-offs[^”]*” \(Picking technique, slurs, goal 70 bpm;[^)]*Song loop, bars 5–6, 60% to 85%\): accepted after editing\. Since then: Picking technique goal 75 bpm/.test(sentH)&&/Song loop, bars 5–6 at 65% of 85%/.test(sentH)&&X.tuHist().some(h=>h.x==='The pull-offs in bar 5 are sloppy, a new session please'),`${L} tutor sends its history`,(sentH.match(/"history":\[[^\]]*\]/)||[''])[0].slice(0,900));
      const lsH=JSON.parse(w.localStorage.getItem('fret-tutor-history-v1')||'{}');
      ok(lsH.items&&lsH.items.length===X.tuHist().length&&!('tuhist' in X.LOG)&&!/pull-offs in bar 5/.test(JSON.stringify(X.LOG)),`${L} tutor history stays out of the practice log`);
      { // the tutor's memory: each exchange tagged with what was open, its answer and Note kept; results linked both ways; recall and progress tools
        const pend=X.tu.pending; X.tu.pending=null; // the refused proposal's answer still goes with the next message after this block
        const s0=X.tuHist().find(h=>h.k==='said'&&/pull-offs in bar 5/.test(h.x));
        ok(s0&&s0.c&&s0.about&&s0.about.file&&s0.about.bars&&s0.about.bars[0]===5&&s0.about.chords&&s0.about.chords.length&&/Bar 5 pulls off/.test(s0.a||''),`${L} memory: an exchange is tagged and its answer kept`,JSON.stringify(s0));
        replies.push({content:[{type:'text',text:'Keep the thumb low behind the neck.\nNote: F to C in bars 5–6 still slow at 60 bpm; thumb drags off the barre'}],stop_reason:'end_turn'});
        q('#tuIn').value='the F to C change drags, make a new session'; click(q('[data-tu=send]')); await wait(30);
        const s1=X.tuHist().filter(h=>h.k==='said').pop(), rem=[...T().querySelectorAll('.tu-note')].pop();
        ok(s1&&/^F to C in bars 5–6 still slow/.test(s1.note||'')&&/Keep the thumb low/.test(s1.a)&&!/Note:/.test(s1.a),`${L} memory: the Note is kept`,JSON.stringify(s1));
        ok(rem&&/^Remembered: F to C/.test(rem.textContent)&&!/Note:/.test(T().textContent),`${L} memory: the Note shows as remembered`,rem&&rem.textContent);
        ok(!/thumb drags/.test(JSON.stringify(X.LOG))&&/thumb drags/.test(w.localStorage.getItem('fret-tutor-history-v1')),`${L} memory: stays out of the practice log`);
        const c1=s1.c, pid=r&&r.items[1].set.prog, sk=Object.keys(X.LOG.skills).find(k=>/^prog:/.test(k))||Object.keys(X.LOG.skills)[0];
        const ent={id:'etest',skill:sk,t:s1.t+60e3,secs:300,bpm:[58,64],sub:2,passes:4,prog:pid,clean:62}; X.LOG.sessions.push({id:'stest',start:ent.t,end:ent.t+300e3,entries:[ent]});
        X.tuLinkEntry(ent); ok(X.tuMem().links.etest===c1,`${L} memory: a result links to its conversation`,JSON.stringify(X.tuMem().links));
        const old={id:'eold',skill:sk,t:s1.t-90*864e5,secs:200,bpm:[50,50],sub:2,passes:2,clean:50}; X.LOG.sessions.unshift({id:'sold',start:old.t,end:old.t,entries:[old]});
        X.tu.cid='cnext'; // a later conversation
        const rc=X.tuRecall({query:'F C change slow'}); ok(rc.found&&rc.results[0].conversation===c1&&/thumb drags/.test(rc.results[0].note)&&rc.results[0].resultsSince.some(x=>/clean at 62/.test(x)),`${L} recall: finds the conversation and the results since`,JSON.stringify(rc).slice(0,600));
        const rp=X.tuPractice({what:'recent'}), rpe=rp.entries.find(e=>e.conversation===c1); ok(rpe&&/clean at 62/.test(rpe.result)&&/thumb drags/.test(rpe.talk),`${L} progress: recent results carry their conversation`,JSON.stringify(rp).slice(0,500));
        const hc=X.tuPractice({what:'hardest_changes'}); ok(Array.isArray(hc.fromPractice)&&hc.fromPractice.some(x=>x.change==='Am ↔ F'&&x.bestClean==='62 bpm')&&hc.notesAboutChanges.some(x=>/F to C/.test(x)),`${L} progress: hardest changes`,JSON.stringify(hc).slice(0,600));
        const tt=X.tuPractice({what:'tempo_trend',days:365}); ok(Array.isArray(tt.skills)&&tt.skills.some(x=>/first 50 bpm/.test(x.clean)&&/best 62/.test(x.clean)&&x.trend==='faster'),`${L} progress: tempo trend`,JSON.stringify(tt).slice(0,500));
        const stl=X.tuPractice({what:'stale'}); ok(stl.notPlayedFor==='14 days'&&!stl.error,`${L} progress: stale`,JSON.stringify(stl).slice(0,300));
        const k1=calls.length; replies.push({content:[{type:'tool_use',id:'trc',name:'recall',input:{query:'F to C'}}],stop_reason:'tool_use'},{content:[{type:'text',text:'Last time F to C was slow.'}],stop_reason:'end_turn'});
        q('#tuIn').value='what did we say about F to C?'; click(q('[data-tu=send]')); await wait(30);
        const tr=calls[k1+1]&&calls[k1+1].b.messages.at(-1).content[0], sentM=calls[k1]&&calls[k1].b.messages.at(-1).content.map(x=>x.text||'').join(' ');
        ok(tr&&tr.type==='tool_result'&&tr.tool_use_id==='trc'&&/thumb drags/.test(tr.content),`${L} recall runs as a tool`,tr&&String(tr.content).slice(0,300));
        ok(/notesAboutWhatIsOpen/.test(sentM)&&/thumb drags/.test(sentM),`${L} memory: earlier notes about the open song go in the context`,sentM&&sentM.slice(0,300));
        ok(calls[k1].b.tools.some(t=>t.name==='practice_history')&&calls[k1].b.tools.some(t=>t.name==='recall'),`${L} memory tools offered`);
        { // search by meaning: off until turned on; with a stand-in model, recall finds a message no word of the query matches
          replies.push({content:[{type:'text',text:'Press closer to the fret.\nNote: the F barre sounds muted on string 3'}],stop_reason:'end_turn'});
          q('#tuIn').value='my F chord'; click(q('[data-tu=send]')); await wait(30); X.tu.cid='cvec';
          const G=[['muffled','muted','buzz','buzzes','dead'],['barre','f']], vecOf=t=>{const v=new Array(32).fill(0); for(const w0 of String(t).toLowerCase().match(/[a-z0-9]+/g)||[]){const g=G.findIndex(x=>x.includes(w0)); v[g>=0?g:2+[...w0].reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,7)%30]+=g>=0?10:1;} const n=Math.hypot(...v)||1; return v.map(x=>x/n);};
          click(q('[data-tu=set]')); ok(/Search by meaning/.test(TS())&&q('[data-tu=von]')&&!X.saved.tuVec,`${L} meaning: off until turned on`);
          ok(!(await X.tuRecallRun({query:'muffled'})).found,`${L} meaning: words alone don't find it`);
          w.__fretEmbed=async ts=>ts.map(vecOf); click(q('[data-tu=von]')); await wait(80);
          const nS=X.tuHist().filter(h=>h.k==='said').length; ok(X.saved.tuVec&&X.tuV.vec.size===nS&&new RegExp(`${nS} of ${nS} conversation messages`).test(TS()),`${L} meaning: every message gets a vector`,`${X.tuV.vec.size} of ${nS}: ${q('.tu-acts [data-tu=voff]')?'':'no off'}`);
          const mv=await X.tuRecallRun({query:'muffled'}); ok(mv.found&&/muted on string 3/.test(mv.results[0].note||'')&&/meaning/.test(mv.how),`${L} meaning: recall finds it by meaning`,JSON.stringify(mv).slice(0,400));
          click(q('[data-tu=voff]')); ok(!X.tuV.vec.size&&!X.saved.tuVec&&q('[data-tu=von]'),`${L} meaning: turned off, vectors gone`); delete w.__fretEmbed;
          { // the real model never downloaded (Evan, 2026-12-18): a download that goes quiet is an error with Retry; Retry starts it again
            const PW=w.Worker, CO=w.URL.createObjectURL; let mode='silent'; w.URL.createObjectURL=()=>'blob:test';
            w.Worker=function(){ const me=this; me.terminate=()=>{}; me.postMessage=m=>{ if(mode==='ok') setTimeout(()=>me.onmessage({data:m.texts?{id:m.id,v:m.texts.map(t=>new w.Float32Array(vecOf(t)))}:{id:m.id,ok:true}}),0); }; setTimeout(()=>me.onmessage&&me.onmessage({data:{hello:true}}),0); };
            X.tuV.ext=null; X.tuV.loading=null; X.tuV.stallMs=60; click(q('[data-tu=von]')); await wait(20);
            ok(/Starting the model|Downloading the model/.test(TS()),`${L} meaning: Settings shows the model loading`,TS().slice(-300));
            await wait(300); ok(/download stopped/.test(TS())&&q('[data-tu=vretry]')&&!X.tuV.loading,`${L} meaning: a stalled download says so, with Retry`,TS().slice(-300));
            mode='ok'; click(q('[data-tu=vretry]')); await wait(150);
            ok(X.tuV.ext&&!X.tuV.err&&!q('[data-tu=vretry]')&&/can be found by meaning/.test(TS()),`${L} meaning: Retry loads the model`,TS().slice(-300));
            click(q('[data-tu=voff]')); X.tuV.ext=null; X.tuV.loading=null; X.tuV.stallMs=60000; w.Worker=PW; w.URL.createObjectURL=CO; }
          { // the worker answers a message that arrives while transformers.js is still loading (it used to be dropped)
            const out=[], me={postMessage:m=>out.push(m)}; let go; const gate=new Promise(r=>go=r);
            const T={env:{},pipeline:async()=>async texts=>({dims:[texts.length,2],data:new Float32Array(texts.length*2).fill(0.5)})};
            const AF=Object.getPrototypeOf(async function(){}).constructor;
            await new AF('self','__imp','caches',X.TU_VWORKER.replace(/\bimport\(/,'__imp('))(me,async()=>{ await gate; return T; },{keys:async()=>[]});
            ok(typeof me.onmessage==='function'&&out.some(m=>m.hello),`${L} meaning: the worker listens before it loads anything`);
            me.onmessage({data:{id:1,texts:null}}); go(); await wait(20); me.onmessage({data:{id:2,texts:['a']}}); await wait(20);
            ok(out.some(m=>m.id===1&&m.ok)&&out.some(m=>m.id===2&&m.v&&m.v.length===1),`${L} meaning: the first message is answered once the library loads`,JSON.stringify(out)); }
          X.setClose(); await wait(30); }
        X.LOG.sessions=X.LOG.sessions.filter(s=>s.id!=='stest'&&s.id!=='sold'); X.tu.pending=pend; }
      let wrote=''; const hnd={name:'fretmap-tutor-history.json',getFile:async()=>({text:async()=>JSON.stringify({v:1,items:[{id:'hold',k:'said',x:'from the file',t0:1,t:1}]})}),createWritable:async()=>({write:async t=>{wrote=t;},close:async()=>{}})};
      w.showSaveFilePicker=async()=>hnd; click(q('[data-tu=set]')); ok(/the player said/.test(q('.tu-hist').textContent)&&q('[data-tu=hfile]'),`${L} tutor history in settings`);
      click(q('[data-tu=hfile]')); await wait(400);
      ok(X.tuF.ok&&/from the file/.test(q('.tu-hist').textContent)&&/written to fretmap-tutor-history.json/.test(TS())&&/from the file/.test(wrote)&&/pull-offs in bar 5/.test(wrote),`${L} tutor history writes a file`,wrote.slice(0,200));
      const n0=X.tuHist().length; click(q('[data-tu=hclear]')); await wait(400);
      ok(!q('.tu-hist')&&!X.tuHist().length&&JSON.parse(wrote).items.length===0&&!Object.keys(X.tuMem().links).length,`${L} tutor history clears`,n0);
      click(q('[data-tu=hstop]')); ok(!X.tuF.h&&q('[data-tu=hfile]'),`${L} tutor stops writing the file`); delete w.showSaveFilePicker; X.setClose(); await wait(30); }
    const ck=calls[k0], cc=x=>JSON.stringify(x);
    ok(c0.b.cache_control&&c0.b.cache_control.type==='ephemeral'&&c0.b.cache_control.ttl==='1h'&&c0.b.system[0].cache_control&&c0.b.system[0].cache_control.ttl==='1h',`${L} tutor caches`,cc([c0.b.cache_control,c0.b.system[0].cache_control]));
    ok(cc(ck.b.system)===cc(c0.b.system)&&cc(ck.b.tools)===cc(c0.b.tools)&&cc(ck.b.messages.slice(0,c0.b.messages.length))===cc(c0.b.messages),`${L} tutor prefix stays the same`);
    click(q('[data-tu=set]')); ok(/came from the cache/.test(TS())&&/2,500 tokens read from the cache/.test(TS()),`${L} tutor shows cache use`,TS().slice(0,600)); X.setClose(); await wait(30);
    replies.push({status:401}); q('#tuIn').value='hello'; click(q('[data-tu=send]')); await wait(30);
    ok(/didn’t accept the API key/.test(T().textContent)&&calls.at(-1).b.messages.at(-1).content[0].tool_use_id==='tu3',`${L} tutor shows an API error`);
    { const ti=q('#tuIn'); ti.focus(); ti.value='slow '; ti.setSelectionRange(5,5); const p0=[X.st.playing,X.gp&&X.gp.playing], mode0=X.st.mode;
      const ev=new w.KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}); ti.dispatchEvent(ev);
      ok(!ev.defaultPrevented&&JSON.stringify([X.st.playing,X.gp&&X.gp.playing])===JSON.stringify(p0)&&d.activeElement===ti&&X.st.mode===mode0,`${L} space types in the tutor`,JSON.stringify([ev.defaultPrevented,p0,X.st.playing,d.activeElement&&d.activeElement.id]));
      const e2=new w.KeyboardEvent('keydown',{key:'2',bubbles:true,cancelable:true}); ti.dispatchEvent(e2); ok(X.st.mode===mode0,`${L} number keys type in the tutor`);
      X.tuRender(); const t2=q('#tuIn'); ok(d.activeElement===t2&&t2.value==='slow '&&t2.selectionStart===5,`${L} tutor keeps focus and draft on re-render`,JSON.stringify([d.activeElement&&d.activeElement.id,t2.value,t2.selectionStart]));
      t2.value='bar 6 too'; click(q('[data-tu=send]')); await wait(30);
      ok(d.activeElement===q('#tuIn')&&q('#tuIn').value==='',`${L} tutor keeps focus after a reply`,d.activeElement&&(d.activeElement.id||d.activeElement.tagName)); }
    { // replies read as a short answer, a list, bold bars and a session button
      replies.push({content:[{type:'text',text:'Hold the shape.\n\n- **Bars 1–2**: only the top string moves: {1,5} {1,8}\n- Keep it relaxed.\n\nOffer: Loop bars 1–2 from 30%.'}],stop_reason:'end_turn'});
      q('#tuIn').value='how do I play bar 1'; click(q('[data-tu=send]')); await wait(30);
      const last=[...T().querySelectorAll('.tu-msg.ai')].pop();
      ok(last&&last.querySelector('p').textContent==='Hold the shape.'&&last.querySelectorAll('ul li').length===2&&last.querySelector('li b').textContent==='Bars 1–2'&&last.querySelectorAll('li .tun').length===2&&last.querySelector('.tu-offer [data-tu=offer]')&&!/Offer:|\*\*/.test(last.textContent),`${L} tutor reply is scannable`,last&&last.innerHTML.slice(0,300));
      { const g=X.tuShape('5-7-7-x-x-x | bar 1 | Hold it'), am=X.tuShape('x-0-2-2-1-0'), nb=X.tuShape('5-8-7-x-x-x | bar 1'), wide4=X.tuShape('1-x-x-x-x-9'), b9=X.tuShape('x02210 | bar 99');
        ok(g.svg&&g.bar===1&&g.fingers===3&&!g.errs,`${L} shape: one from the bar draws`,JSON.stringify(g.errs));
        ok(am.name==='Am'&&/<svg class="updiag"/.test(am.svg),`${L} shape: named from its notes`,am.name);
        ok(nb.errs&&/bar 1 on Lead doesn’t play \{5,8\}/.test(nb.errs[0]),`${L} shape: a note not in the bar is refused`,JSON.stringify(nb.errs));
        ok(wide4.errs&&/spans frets 1–9/.test(wide4.errs.join()),`${L} shape: an unplayable stretch is refused`,JSON.stringify(wide4.errs));
        ok(b9.errs&&/no bar 99/.test(b9.errs.join()),`${L} shape: a bar the song doesn't have is refused`);
        { const F=X.tuShape, ex=F('x-x-x-x-x-x placeholders aside, here are the two shapes the verse leans on.');
          ok(ex.errs&&/all x, a placeholder/.test(ex.errs[0])&&ex.cap==='placeholders aside, here are the two shapes the verse leans on.',`${L} shape: the placeholder line from a real reply`,JSON.stringify(ex));
          const pr=F('Hold this: x-x-11-10-9-x through bar 10'); ok(pr.fr&&pr.fr.join()===',,11,10,9,'&&/Hold this/.test(pr.cap),`${L} shape: frets found inside words`,JSON.stringify(pr.errs||pr.fr));
          ok(F('x02210 | Am').name==='Am'&&F('x 0 2 2 1 0').name==='Am',`${L} shape: compact and spaced frets`);
          ok(/more than one set/.test((F('x02210 or x32010').errs||[''])[0]),`${L} shape: two patterns are refused`);
          ok(/7 values/.test((F('5-7-7-5-5-5-5').errs||[''])[0]),`${L} shape: seven values are refused`);
          ok(/no six frets/.test((F('the usual shape | bar 3').errs||[''])[0]),`${L} shape: no frets is refused`);
          ok(/spans frets/.test((F('1-x-x-x-x-9').errs||[''])[0]),`${L} shape: still strict on stretches`); }
        replies.push({content:[{type:'text',text:'Hold one shape.\n\nShape: 5-7-7-x-x-x | bar 1 | Hold it\nShape: 5-8-7-x-x-x | bar 1'}],stop_reason:'end_turn'});
        q('#tuIn').value='shape?'; click(q('[data-tu=send]')); await wait(30);
        const m=[...T().querySelectorAll('.tu-msg.ai')].at(-2), rq=calls.at(-1).b.messages.at(-1).content[0].text||'';
        ok(/From fretmap, not the player/.test(rq)&&/"5-8-7-x-x-x \| bar 1": bar 1 on Lead doesn’t play \{5,8\}/.test(rq)&&[...T().querySelectorAll('.tu-msg.ai')].pop().textContent==='OK.',`${L} tutor is asked once for a corrected shape`,rq);
        ok(m.querySelectorAll('.tu-shape svg').length===1&&/Every note is in bar 1/.test(m.textContent)&&m.querySelectorAll('.tu-shx').length===1&&!/Shape:/.test(m.textContent),`${L} tutor draws only checked shapes`,m.innerHTML.slice(0,300)); }
      replies.push({content:[{type:'text',text:'The verse is two shapes.\n\nShape: x-x-x-x-x-x placeholders aside, here are the two shapes the verse leans on.\n- Keep them loose.'}],stop_reason:'end_turn'},{content:[{type:'text',text:'Shape: x-0-2-2-1-0 | Verse shape'}],stop_reason:'end_turn'});
      q('#tuIn').value='verse shapes?'; click(q('[data-tu=send]')); await wait(40);
      { const ms=[...T().querySelectorAll('.tu-msg.ai')], m1=ms.at(-2), m2=ms.at(-1);
        ok(/placeholders aside, here are the two shapes/.test(m1.textContent)&&/Shape not drawn: the frets were all x, a placeholder/.test(m1.querySelector('.tu-shx').textContent)&&!m1.querySelector('.tu-err')&&/Keep them loose/.test(m1.textContent)&&m2.querySelector('.tu-shape svg'),`${L} a placeholder shape: the text stays, a quiet note, then the corrected shape`,m1.innerHTML.slice(0,300)); }
      replies.push({content:[{type:'text',text:'Ok.\n\nOffer: Loop bars 1–2 from 30%.'}],stop_reason:'end_turn'}); q('#tuIn').value='ok'; click(q('[data-tu=send]')); await wait(30);
      const last2=[...T().querySelectorAll('.tu-msg.ai')].pop();
      const n=calls.length; click(last2.querySelector('[data-tu=offer]')); await wait(30);
      ok(calls.length===n+1&&calls.at(-1).b.messages.at(-1).content.at(-1).text==='Yes, set that up as a session.'&&!T().querySelector('[data-tu=offer]'),`${L} tutor offer button asks for the session`);
      if(wide){ const g=q('.tu-grip'); g.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})); ok(X.saved.tuW>=320&&d.documentElement.style.getPropertyValue('--tuw')===X.saved.tuW+'px',`${L} tutor column resizes`,X.saved.tuW);
        g.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); ok(X.saved.tuW==null&&!d.documentElement.style.getPropertyValue('--tuw'),`${L} tutor column width resets`); }
    }
    { // the developer log: one JSON line per call and per answer, local only, no key, no system prompt text, no song notes
      const raw=w.localStorage.getItem('fret-tutor-log-v1')||'', L2=raw.trim().split('\n').map(x=>JSON.parse(x)), calls1=L2.filter(x=>x.kind==='call');
      const c1=calls1[0];
      ok(c1&&c1.v===1&&c1.conv&&c1.turn===1&&c1.model==='claude-opus-5-5'&&c1.prompt.v>0&&/^[0-9a-f]{8}$/.test(c1.prompt.hash)&&c1.prompt.chars>5000&&c1.usage.cacheRead===2500&&c1.state.file==='highway-demo.gp5'&&c1.state.bars&&c1.sent.some(x=>/pull-offs in bar 5/.test(x.text||''))&&c1.sent.some(x=>/^sent, \d+ chars$/.test(x.context||''))&&c1.tools[0].name==='propose_session'&&c1.proposal.shown&&typeof c1.ms==='number',`${L} log: a call`,JSON.stringify(c1).slice(0,400));
      ok(calls1.some(x=>x.retry==='proposal'&&x.proposal&&!x.proposal.shown)&&calls1.some(x=>x.proposal&&x.proposal.next==='retry'&&x.proposal.errs.length)&&calls1.some(x=>x.retry==='shape')&&calls1.some(x=>x.shapes&&x.shapes.some(y=>!y.ok&&y.errs.length))&&calls1.some(x=>x.error),`${L} log: retries, checks and errors`);
      ok(L2.some(x=>x.kind==='player'&&x.action==='accepted after editing'&&x.session.items.length===3)&&L2.some(x=>x.kind==='player'&&x.action==='pressed Set it up'),`${L} log: what the player did`);
      ok(!/sk-ant-test|You are the practice tutor|slur to next|noteFormat/.test(raw)&&!/fret-tutor-log/.test(JSON.stringify(X.LOG)),`${L} log: no key, no prompt text, no notes`);
      let file=''; const lh={name:'fretmap-tutor-log.jsonl',getFile:async()=>({size:file.length,text:async()=>file}),createWritable:async o=>{let pos=0, buf=o&&o.keepExistingData?file:''; return {seek:async n=>{pos=n;},write:async t=>{buf=buf.slice(0,pos)+t; pos+=t.length;},close:async()=>{file=buf;}};}};
      w.showSaveFilePicker=async()=>lh; click(q('[data-tu=set]')); click(q('[data-tu=lstop]')); click(q('[data-tu=lpick]')); await wait(60);
      X.tuLog({kind:'test',n:1}); X.tuLog({kind:'test',n:2}); await wait(80);
      const fl=file.trim().split('\n').map(x=>JSON.parse(x)); ok(fl.length===2&&fl[1].n===2&&/Writing every call to fretmap-tutor-log.jsonl/.test((X.tuRender(),X.setRender(),TS())),`${L} log: appends to a file`,file);
      click(q('[data-tu=lstop]')); ok(!X.tuL.h&&!X.saved.tuLog,`${L} log: stops`); delete w.showSaveFilePicker; X.setClose(); await wait(30); }
    { // accepting it: one progression with each chord once, one per change to rock between, one in song order
      const np={name:'Verse',bars:[{name:'Em7',frets:'022030'},{name:'A',frets:'x02220'},{name:'G5',frets:'3x0033'},{name:'D',frets:'xx0232'}]};
      replies.push({content:[{type:'text',text:'Chords first.'},{type:'tool_use',id:'tu9',name:'propose_session',input:{name:'Verse chords',how_to_use:'Work down the list in order, about five minutes each, and move on once a step feels easy.',newProgression:np,items:[{ex:'prog',prog:'new',plan:'strum',rpat:'faithful',bpm:50,tempo_why:'t',goal:55,why:'Each chord once.',focus:'Land every finger together.',move_on:'three clean runs in a row'},{ex:'prog',prog:'new',plan:'strum',rpat:'faithful',chords:[2,3],bpm:50,tempo_why:'t',goal:50,why:'The hardest change.',focus:'Land every finger together.',move_on:'three clean runs in a row'},{ex:'prog',prog:'new',plan:'strum',rpat:'faithful',chords:[1,1,1,1,2,3,4,4],bpm:50,tempo_why:'t',goal:60,why:'The real order.',focus:'Land every finger together.',move_on:'three clean runs in a row'}],claims:[]}}],stop_reason:'tool_use'});
      q('#tuIn').value='verse chords, a fresh session'; click(q('[data-tu=send]')); await wait(40);
      ok(/A → G5/.test(q('.tu-prop').textContent)&&/Em7 → A → G5 → D/.test(q('.tu-prop').textContent),`${L} the card names each item's chords`,q('.tu-prop').textContent.slice(0,300));
      click(q('[data-tu=accept]')); await wait(20); const r=X.LOG.routines[X.saved.rid], P=r.items.map(it=>X.LOG.progs[it.set.prog]);
      ok(P.every(Boolean)&&P[0].bars.map(b=>b.name).join()==='Em7,A,G5,D'&&P[1].bars.map(b=>b.name).join()==='A,G5'&&/Verse: A ↔ G5/.test(P[1].name)&&P[2].bars.length===8&&P[2].bars.map(b=>b.name).join()==='Em7,Em7,Em7,Em7,A,G5,D,D'&&r.items.every(it=>!('chords' in it.set))&&X.R.pat==='faithful',`${L} the session saves its progressions`,JSON.stringify(P.map(p=>p&&[p.name,p.bars.map(b=>b.name)])));
      if(!wide) click(d.getElementById('tutorBtn')); }
    { // built with the tools: the card is written from the built session, and the session plays the strum the card shows
      const k0=calls.length;
      replies.push({content:[{type:'tool_use',id:'tt1',name:'edit_draft',input:{ops:[{op:'name',value:'Verse shapes'},{op:'progression',name:'Verse',bars:[{name:'Em7',frets:'022030'},{name:'A',frets:'x02220'},{name:'G5',frets:'3x0033'}]},{op:'add',ex:'prog',fields:{prog:'new',plan:'strum',rpat:'eighths',bpm:50,tempo_why:'t',goal:55,why:'Each chord once.',focus:'Land every finger together.',move_on:'three clean runs in a row'}}]}}],stop_reason:'tool_use'});
      replies.push({content:[{type:'tool_use',id:'tt2',name:'edit_draft',input:{ops:[{op:'set',item:1,field:'rpat',value:'boom'}]}}],stop_reason:'tool_use'});
      replies.push({content:[{type:'text',text:'A slow boom-chuck, so the shapes sink in.'},{type:'tool_use',id:'tt3',name:'propose_session',input:{use_draft:true,how_to_use:'Work down the list in order, about five minutes each, and move on once a step feels easy.',claims:[]}}],stop_reason:'tool_use'});
      q('#tuIn').value='slow boom-chuck please, a new session'; click(q('[data-tu=send]')); await wait(60);
      const tr=calls[k0+1]&&calls[k0+1].b.messages.at(-1).content[0]; const back=tr&&JSON.parse(tr.content);
      ok(calls.length===k0+3&&tr&&tr.tool_use_id==='tt1'&&back.results.every(x=>x.ok)&&/Straight 8ths/.test(back.draft.items[0]),`${L} tutor tools answer in the loop`,tr&&tr.content.slice(0,300));
      const card=q('.tu-prop'); ok(card&&/Boom-chuck: the bass note on 1 and 3/.test(card.textContent)&&!/Straight 8ths/.test(card.textContent)&&/Em7 → A → G5/.test(card.textContent),`${L} the card shows the built strum`,card&&card.textContent.slice(0,300));
      click(q('[data-tu=accept]')); await wait(20);
      ok(X.st.ex&&X.st.ex.ex==='prog'&&X.D.sbg==='boom'&&/boom-chuck/i.test(X.tuScreen().drill.rows),`${L} the session plays the card's strum`,JSON.stringify([X.D.sbg,X.R.pat,X.tuScreen().drill&&X.tuScreen().drill.rows]));
      if(!wide) click(d.getElementById('tutorBtn')); }
    click(q('[data-tu=close]')); ok(T().hidden&&!X.saved.tutor,`${L} tutor closes`);
    ok(!errs.length,`${L} tutor errors`,errs.join(' | ')); w.close();
  }
  // gear facts on demand (Evan, 2026-12-17): the GT-1000 from Boss's manuals and signal-chain practice, through gear_info
  { const {dom,errs}=mk(true), w=dom.window; await wait(40); const X=w.__fretDebug, run=input=>X.tuRunTool({name:'gear_info',input});
    const tool=X.TU_TOOLS_MORE.find(t=>t.name==='gear_info');
    ok(tool&&tool.input_schema.properties.topic.enum.includes('gt1000-send-return')&&/call gear_info first/.test(X.tuSystem()),'gear: the tutor is given gear_info and told to use it');
    const ids=X.TU_GEAR.map(t=>t.id); ok(new Set(ids).size===ids.length&&X.TU_GEAR.every(t=>t.title&&t.lines.length),'gear: topics have unique ids, titles and lines');
    let r=run({topic:'gt1000-send-return'}); ok(/BRANCH OUT/.test(r.text)&&/SEND LEVEL 0-200/.test(r.text)&&/manuals/.test(r.source),'gear: a whole topic, with its source',JSON.stringify(r).slice(0,200));
    const all=X.TU_GEAR.map(t=>t.lines.join('\n')).join('\n'); // spot checks against the Parameter Guide and Owner's Manual
    ok(['DRIVE 0-120','GAIN 0-120','PATCH LEVEL 0-200','BPM 40-250','BPM 20-250','INPUT LEVEL -20 to +20 dB','PITCH 435-445 Hz','TIME 0.1 s-10.0 s','TIME 1 ms-2000 ms','A/B BALANCE 100:0-0:100','LEVEL SELECT -10 dBu or +4 dBu'].every(x=>all.includes(x)),'gear: parameter ranges as the manuals give them');
    ok(X.TU_GEAR.find(t=>t.id==='gt1000-presets').lines.filter(l=>/^P\d\d-: /.test(l)).length===50&&/P50-: .*5 LOOPER -1OCT/.test(all)&&/P01-: 1 PREMIUM DRIVE/.test(all),'gear: all 50 preset banks named');
    r=run({search:'send level for a dry signal'}); ok(r.found>0&&r.lines.length<=12&&/^\[gt1000-send-return\]/.test(r.lines[0]),'gear: a search finds the SEND/RETURN lines first',JSON.stringify(r.lines&&r.lines.slice(0,2)));
    ok(run({search:'zzqx'}).found===0&&/isn't in them/.test(run({search:'zzqx'}).note),'gear: no match says so');
    ok(/no gear topic/.test(run({topic:'nope'}).error||'')&&run({}).topics.length===ids.length,'gear: unknown topic refused, empty call lists topics');
    ok(!errs.length,'gear errors',errs.join(' | ')); w.close();
  }
  // study notes (Evan, 2026-12-17): his books and courses as notes files kept in this browser, read through study_notes
  { const {dom,errs}=mk(true), w=dom.window; await wait(40); const X=w.__fretDebug, run=input=>X.tuRunTool({name:'study_notes',input});
    ok(X.TU_TOOLS_MORE.some(t=>t.name==='study_notes')&&/with study_notes/.test(X.tuSystem()),'notes: the tutor is given study_notes and told when to use it');
    let r=await run({search:'alternate picking'}); ok((r.lines||[]).every(l=>/^\[gt1000\//.test(l))&&/hasn't added/.test(r.note),'notes: none added says so (only the built-in GT-1000 reference)',JSON.stringify(r).slice(0,300));
    r=await run({search:'noise suppressor threshold'}); ok(r.found>0&&r.lines.some(l=>/^\[gt1000\/gt1000/.test(l)),'notes: the GT-1000 reference is a built-in source',JSON.stringify(r).slice(0,300));
    const file={format:'fretmap-notes-1',source:{id:'test-book',title:'Test Book',author:'A. Writer',kind:'book',pdf:{file:'test-book.pdf',offset:2}},topics:[
      {id:'picking',title:'Alternate picking',tags:'picking metronome speed',lines:['Practice alternate picking with a metronome, adding about 8 bpm once a tempo is clean (p.26).','Start the same exercise on an up-stroke too (p.18).']},
      {id:'test-book/legato',title:'Legato',tags:'hammer-on pull-off',lines:['Hammer-ons and pull-offs with minimal picking (p.57).']}]};
    const bad=(o,re)=>{ try{X.tuSNParse(o); return false;}catch(e){return re.test(e.message);} };
    ok(bad({...file,format:'x'},/format/)&&bad({...file,source:{id:'Bad Id!',title:'t'}},/source\.id/)&&bad({...file,topics:[]},/no topics/)&&bad({...file,topics:[file.topics[0],file.topics[0]]},/twice/)&&bad({...file,source:{...file.source,pdf:{file:'x.doc'}}},/\.pdf/)&&bad({...file,source:{...file.source,id:'gt1000'}},/^$/)===false,'notes: a bad file is refused with the reason');
    let refused=''; try{ await X.tuSNAdd({...file,source:{...file.source,id:'gt1000'}},'x.json'); }catch(e){ refused=e.message; } ok(/built-in/.test(refused),'notes: the built-in source id can\'t be replaced');
    const mine=()=>X.tuSN.src.filter(s=>!s.builtin), tv=V=>[...V.keys()].filter(k=>k.startsWith('test-book/')).length;
    await X.tuSNAdd(file,'test.json'); ok(mine().length===1&&mine()[0].topics[0].id==='test-book/picking','notes: a file added, topic ids prefixed by the source');
    r=await run({}); ok(r.sources.length===2&&r.sources[0].source==='test-book'&&r.sources[0].topics===2&&r.sources[0].pdf[0].added===false&&!r.note,'notes: the list of sources, the built-in one last',JSON.stringify(r));
    r=await run({source:'test-book'}); ok(r.topics.map(t=>t.topic).join()==='test-book/picking,test-book/legato','notes: a source lists its topics');
    r=await run({topic:'test-book/legato'}); ok(/minimal picking/.test(r.text)&&r.book==='Test Book'&&/own words/.test(r.about),'notes: a whole topic, with what the notes are');
    r=await run({search:'how fast should I raise the metronome'}); ok(r.found>0&&/^\[test-book\/picking\] \(Test Book\) Practice alternate/.test(r.lines[0])&&r.by==='words','notes: a search finds the line, tagged',JSON.stringify(r));
    ok((await run({search:'zzqx'})).found===0&&/no study-notes topic/i.test((await run({topic:'nope'})).error||''),'notes: no match and an unknown topic say so');
    // by meaning: a fake model; 'up-stroke' line has no word in common with the query but the same vector
    const vecOf=t=>{ const v=Array(4).fill(0); v[/up-stroke|reverse the pick/i.test(t)?0:/legato|hammer/i.test(t)?1:2]=1; return v; };
    w.__fretEmbed=async ts=>ts.map(vecOf); X.saved.tuVec=true; await X.tuSNEmbed(); const gl=X.TU_SN_GT.topics.reduce((n,t)=>n+t.lines.length,0); ok(tv(X.tuSN.vec)===3&&X.tuSN.vec.size===3+gl,'notes: every line gets a vector, the GT-1000 reference\'s too');
    r=await run({search:'reverse the pick direction'}); ok(r.by==='words and meaning'&&r.lines.some(l=>/up-stroke/.test(l)),'notes: a search finds a line by meaning',JSON.stringify(r));
    const {dom:dom2}=mk(true), X2=dom2.window.__fretDebug; await wait(40); await X2.tuSNLoad(); ok(X2.tuSN.src.filter(s=>!s.builtin).length===1&&tv(X2.tuSN.vec)===3&&X2.tuSN.vec.size===3+gl,'notes: kept in this browser, vectors too, across a reload');
    dom2.window.close(); delete w.__fretEmbed; delete X.saved.tuVec;
    // the books themselves: a page of the player's own PDF, read through a fake pdf.js (page n's text, or none on a 'scanned' page 7)
    w.__fretPdf=async blob=>({pages:40,text:async n=>n===7?'':`Page ${n} of ${blob.name}. `+'Alternate picking exercise, down-up, with a metronome. '.repeat(3),image:async n=>`JPEG${n}`});
    r=await run({source:'test-book',page:'26'}); ok(r.opened===false&&/hasn't added test-book\.pdf/.test(r.note),'pdf: not added yet says so',JSON.stringify(r));
    w.__fretOcr=async jpeg=>`Read from the scanned ${jpeg}: sweep picking arpeggios, one smooth motion.\n|--5--7--|--x--|`;
    const idle=async()=>{ for(let k=0;k<200&&(X.tuPdf.busy||X.tuPdf.queue.length);k++) await wait(10); };
    await X.tuPdfAdd({name:'Test-Book.PDF',size:1234}); await idle(); r=await run({});
    ok(r.sources[0].pdf[0].added===true,'pdf: added, matched by name whatever the case');
    r=await run({source:'test-book',page:'26'}); ok(r.pages.length===1&&r.pages[0].pdf_page===28&&/^Page 28 of Test-Book\.PDF/.test(r.pages[0].text)&&!r._images&&/own words/.test(r.about),'pdf: printed page 26 is PDF page 28, as text',JSON.stringify(r));
    r=await run({source:'test-book',page:'5'}); ok(!r.pages[0].text&&r._images&&r._images[0].data==='JPEG7'&&/picture/.test(r.pages[0].image),'pdf: a page with no text comes as a picture',JSON.stringify(r));
    r=await run({source:'test-book',page:'26-27',as:'image'}); ok(r.pages.length===2&&r._images.length===2&&r.pages[0].text,'pdf: as image adds pictures of the pages');
    ok(/At most 3/.test((await run({source:'test-book',page:'20-24'})).error||'')&&/page number/.test((await run({source:'test-book',page:'p.5'})).error||'')&&/not in the PDF/.test((await run({source:'test-book',page:'39'})).pages[0].error||''),'pdf: too many pages, a bad page and one past the end say so');
    r=await run({source:'gt1000',page:'12'}); ok(/5 PDFs; say which/.test(r.error||'')&&r.docs.some(d=>d.doc==='PG'),'pdf: the GT-1000 has several manuals, so doc picks one',JSON.stringify(r));
    r=await run({source:'gt1000',doc:'PG',page:'12'}); ok(r.opened===false&&/GT-1000_parameter_eng13_W\.pdf/.test(r.note),'pdf: a manual not added says so');
    // a book with no notes: any PDF is a source of its own, read once (scanned pages by OCR) and searched with the notes
    await idle(); ok(X.tuPdf.have.get('test-book.pdf').pages.length===40&&X.tuPdf.have.get('test-book.pdf').ocr===1,'library: a PDF is read into page texts, the scanned page by OCR');
    await X.tuPdfAdd({name:'Other_Book.pdf',size:9}); await idle(); r=await run({});
    const ob=r.sources.find(s=>s.source==='pdf-other-book'); ok(ob&&ob.title==='Other Book'&&ob.kind==='pdf'&&ob.pdf[0].pages===40&&ob.pdf[0].searchable===true,'library: a PDF no notes name is a book of its own',JSON.stringify(r.sources));
    r=await run({search:'sweep picking arpeggios'}); ok(r.found>0&&r.lines.some(l=>/^\[pdf-other-book p\.7\] \(Other Book\) Read from the scanned JPEG7: sweep picking/.test(l))&&r.lines.some(l=>/^\[test-book p\.5\]/.test(l))&&!r.lines.some(l=>/--x--/.test(l)),'library: a search finds book passages by page (printed page for books with notes), OCR noise dropped',JSON.stringify(r.lines));
    r=await run({source:'pdf-other-book'}); ok(/no notes/.test(r.note)&&!r.topics,'library: a book without notes says how to read it');
    r=await run({source:'pdf-other-book',page:'7'}); ok(r.pages[0].pdf_page===7&&r._images[0].data==='JPEG7','library: its pages are the PDF\'s own');
    const lc=X.tuLibCtx(); ok(lc&&lc.sources.some(t=>/^pdf-other-book: Other Book, PDF \(40 pages\)/.test(t))&&lc.sources.some(t=>/^test-book: Test Book, notes \(2 topics\), PDF/.test(t))&&/before setting exercises/.test(lc.about)&&X.tuContext().library,'library: the context lists what the tutor can read',JSON.stringify(lc));
    w.__fretEmbed=async ts=>ts.map(t=>/sweep/i.test(t)?[0,0,0,1]:[0,0,1,0]); X.saved.tuVec=true; await X.tuSNEmbed(); const pk=[...X.tuSN.vec.keys()].filter(k=>k.startsWith('pdf:other_book.pdf#'));
    ok(pk.length===X.tuPdfChunks('other_book.pdf').length&&pk.length>=40,'library: every passage gets a vector',pk.length);
    r=await run({search:'economy motion across strings'}); ok(r.by==='words and meaning','library: meaning search over passages');
    const {dom:dom3}=mk(true), X3=dom3.window.__fretDebug; await wait(40); await X3.tuSNLoad(); await X3.tuPdfLoad();
    ok(X3.tuPdf.have.get('other_book.pdf').pages.length===40&&[...X3.tuSN.vec.keys()].filter(k=>k.startsWith('pdf:other_book.pdf#')).length===pk.length&&!X3.tuPdf.queue.length,'library: page texts and vectors kept across a reload, nothing read again');
    dom3.window.close(); delete w.__fretEmbed; await X.tuSNVecClear(); delete X.saved.tuVec;
    await X.tuSNRemove('test-book'); ok(X.tuPdf.have.has('test-book.pdf')&&(await run({})).sources.some(s=>s.source==='pdf-test-book'),'library: removing notes keeps their PDF, as a book of its own');
    for(const k of [...X.tuPdf.have.keys()]) await X.tuPdfRemove(k); ok(!X.tuPdf.have.size,'library: PDFs removed'); delete w.__fretPdf; delete w.__fretOcr;
    // library folders: served by serve.js at /library/, copied in at start, kept in step (changed, gone)
    for(const k of [...X.tuPdf.have.keys()]) await X.tuPdfRemove(k);
    w.__fretPdf=async blob=>({pages:3,text:async n=>`Page ${n}. `+'Legato phrasing with hammer-ons and pull-offs, slow and even. '.repeat(2),image:async n=>`JPEG${n}`});
    let LIB=[{name:'Shelf Book.pdf',size:10,mtime:1,kind:'pdf'},{name:'shelf.json',size:5,mtime:1,kind:'notes'}], got=[];
    const notesF={format:'fretmap-notes-1',source:{id:'shelf',title:'Shelf Notes',pdf:{file:'Shelf Book.pdf',offset:0}},topics:[{id:'t',title:'T',lines:['A note (p.2).']}]};
    w.fetch=async u=>{ u=String(u); got.push(u); if(u==='library/') return {ok:true,json:async()=>({folders:1,files:LIB})};
      if(u==='library/file/Shelf%20Book.pdf') return {ok:true,blob:async()=>new w.Blob(['%PDF'])}; if(u==='library/file/shelf.json') return {ok:true,json:async()=>notesF}; return {ok:false,status:404}; };
    await X.tuLibSync(); ok(!got.some(u=>u.startsWith('library/')),'folders: away from this computer (Pages, a file) library/ is never asked for',got.join()); w.__fretServed=true; got=[];
    const PF=w.File; w.File=function(parts,name){ return {name,size:4}; }; // jsdom's File won't go into the test IndexedDB
    w.localStorage.removeItem(X.TU_LIBSYNC); await X.tuLibSync(); await idle();
    r=await run({}); const sh=r.sources.find(s=>s.source==='shelf');
    ok(sh&&sh.pdf[0].added&&sh.pdf[0].searchable===true&&X.tuLS.on&&X.tuLS.files===2&&X.tuSN.src.find(s=>s.id==='shelf').file==='shelf.json','folders: a library folder\'s notes and PDF come in at start, the PDF read',JSON.stringify(r.sources));
    got=[]; await X.tuLibSync(); ok(got.length===1,'folders: nothing unchanged is copied again',got.join());
    LIB=[{...LIB[0],mtime:2},LIB[1]]; got=[]; await X.tuLibSync(); ok(got.includes('library/file/Shelf%20Book.pdf')&&!got.includes('library/file/shelf.json'),'folders: a changed file is copied again',got.join());
    LIB=[]; await X.tuLibSync(); ok(!X.tuPdf.have.size&&!X.tuSN.src.some(s=>s.id==='shelf')&&(w.localStorage.getItem(X.TU_LIBSYNC)||'{}')==='{}','folders: files gone from the folders are dropped');
    w.fetch=async()=>({ok:false,status:404}); X.tuLS.on=false; await X.tuLibSync(); ok(!X.tuLS.on,'folders: without serve.js nothing happens');
    // the model runs in a worker, not on the page (Evan: loading books mustn't block the main thread)
    { const PW=w.Worker, sent=[]; let src='';
      w.Worker=function(url){ const me=this; setTimeout(()=>{},0); me.postMessage=m=>{ sent.push(m); setTimeout(()=>me.onmessage({data:m.texts?{id:m.id,v:m.texts.map(()=>new w.Float32Array([1,0]))}:{id:m.id,ok:true}}),0); }; me.terminate=()=>{}; src=String(url); };
      const CO=w.URL.createObjectURL; w.URL.createObjectURL=()=>'blob:test'; const E=w.__fretEmbed; delete w.__fretEmbed; X.tuV.ext=null; X.tuV.loading=null;
      const f=await X.tuVEmbedFn(), v=await f(['a','b']);
      ok(sent.length===2&&sent[0].texts===null&&v.length===2&&v[0] instanceof w.Float32Array&&/^blob:/.test(src),'library: the meaning model runs in a worker',JSON.stringify(sent)+src);
      X.tuV.ext=null; X.tuV.loading=null; w.Worker=PW; w.URL.createObjectURL=CO; if(E) w.__fretEmbed=E; }
    // a PDF that can't be read says why, with Read again, instead of "reading, 0 of ? pages" for ever
    { const PF=w.__fretPdf; w.__fretPdf=async()=>{ throw new Error('broken file'); };
      await X.tuPdfAdd({name:'Broken Book.pdf',size:3}); await idle(); await wait(30);
      const br=(await run({})).sources.find(s=>s.source==='pdf-broken-book'), st0=br&&br.pdf[0].searchable;
      ok(/^not readable: Couldn.t read it: broken file/.test(st0||''),'library: an unreadable PDF says why',JSON.stringify(br));
      X.setOpen('tutor'); await wait(30); ok(w.document.querySelector('[data-tu=snpdfagain]'),'library: Settings offers Read again for it'); X.setClose();
      await X.tuPdfRemove('Broken Book.pdf'); if(PF) w.__fretPdf=PF; else delete w.__fretPdf; }
    // folders picked in Settings (File System Access): every PDF and notes file, subfolders too; a folder waiting for an OK keeps its books
    w.fetch=async()=>({ok:false,status:404});
    const fileH=(name,body,t)=>({kind:'file',name,getFile:async()=>Object.defineProperty({name,size:body.length,lastModified:t||1},'text',{value:async()=>body,enumerable:false})}); // plain data, so the test IndexedDB keeps it
    const dirH=(name,kids,perm)=>({kind:'directory',name,perm:perm||'granted',queryPermission:async function(){return this.perm;},requestPermission:async function(){this.perm='granted'; return 'granted';},values:async function*(){ for(const k of kids) yield k; }});
    const sub=dirH('manuals',[fileH('Deep Manual.pdf','%PDF deep'),fileH('readme.txt','x')]);
    const top=dirH('guitar',[fileH('Top Book.pdf','%PDF top'),fileH('other.json','{"a":1}'),fileH('n.json',JSON.stringify({format:'fretmap-notes-1',source:{id:'dirnotes',title:'Dir Notes'},topics:[{id:'t',title:'T',lines:['x']}]})),sub]);
    w.__fretPdf=async blob=>({pages:2,text:async n=>`Page ${n}. `+'Alternate picking, strict down-up motion. '.repeat(3),image:async n=>`JPEG${n}`});
    w.localStorage.removeItem(X.TU_LIBSYNC); await X.tuLibDirsPut([top]); await X.tuLibSync(); await idle();
    r=await run({}); const nm=r.sources.map(s=>s.source);
    ok(nm.includes('pdf-top-book')&&nm.includes('pdf-deep-manual')&&nm.includes('dirnotes')&&X.tuLS.files===3&&!X.tuLS.ask,'folders: a picked folder brings in its PDFs, its subfolders\' and its notes files',nm.join());
    top.perm='prompt'; await X.tuLibSync(); r=await run({});
    ok(X.tuLS.ask&&r.sources.some(s=>s.source==='pdf-top-book')&&/Check folders/.test(X.tuLibCtx().waiting||''),'folders: a folder waiting for an OK keeps its books, and the tutor is told');
    await X.tuLibSync(true); ok(!X.tuLS.ask,'folders: a click gives the OK');
    await X.tuLibDirRemove('guitar'); r=await run({}); ok(!r.sources.some(s=>/top-book|deep-manual|dirnotes/.test(s.source)),'folders: stopping a folder takes its books out',r.sources.map(s=>s.source).join());
    ok(/Add a folder/.test(X.tuLibCtx().empty||''),'folders: with no books, the tutor knows how they get added');
    w.File=PF; delete w.fetch; delete w.__fretPdf;
    ok(!errs.length,'notes errors',errs.join(' | ')); w.close();
  }
  // the tutor sets the tempo (Evan, 2026-12-16): Drill's bpm and ramp, a file's or tab's speed, checked, shown with Undo
  { const {dom,errs}=mk(true,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const run=input=>X.tuRunTool({name:'set_tempo',input});
    ok(X.TU_TOOLS_MORE.some(t=>t.name==='set_tempo')&&/call set_tempo/.test(X.tuSystem()),'tempo: the tutor is given set_tempo and told how to use it');
    click(d.querySelector('[data-mode=drill]')); X.tuShow(true); X.saved.bpm=80; X.D.ramp=0;
    let r=run({bpm:72,why:'slower until clean'});
    ok(r.done&&X.saved.bpm===72&&r.was==='80 bpm'&&r.now==='72 bpm'&&d.getElementById('bpmVal').textContent==='72','tempo: Drill set to 72 bpm, on the play bar too',JSON.stringify(r));
    X.tuRender(); const T=d.getElementById('tutor');
    ok(/Tempo set by the tutor: Drill: 80 bpm → 72 bpm/.test(T.textContent)&&/slower until clean/.test(T.textContent)&&T.querySelector('[data-tu=tundo]'),'tempo: the change and Undo show in the column',T.textContent.slice(-400));
    ok(/30 to 260/.test(run({bpm:300,why:'x'}).error||'')&&X.saved.bpm===72,'tempo: Drill refuses 300 bpm and keeps its tempo');
    ok(/bpm/.test(run({percent:80,why:'x'}).error||'')&&/whole number/.test(run({bpm:70.5,why:'x'}).error||'')&&/one of 0, 2, 4, 8/.test(run({ramp:3,why:'x'}).error||''),'tempo: percent, fractions and odd ramps refused in Drill');
    click(T.querySelector('[data-tu=tundo]')); ok(X.saved.bpm===80&&!d.querySelector('#tutor [data-tu=tundo]')&&/Tempo put back: 80 bpm/.test(d.getElementById('tutor').textContent),'tempo: Undo puts 80 bpm back',X.saved.bpm);
    r=run({bpm:60,ramp:4,why:'climb'}); ok(r.done&&X.saved.bpm===60&&X.D.ramp===4&&r.now==='60 bpm, +4 bpm a pass','tempo: Drill tempo and ramp together',JSON.stringify(r));
    X.tuRender(); click(d.querySelector('#tutor [data-tu=tundo]')); ok(X.saved.bpm===80&&X.D.ramp===0,'tempo: Undo puts the ramp back too');
    const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
    X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); await wait(30); X.saved.gpSpeed=0.7; const b0=X.saved.bpm;
    const n=X.tuTempoNow(); ok(n.k==='gp'&&n.pct===70,'tempo: with a file open, the highway speed is the tempo',JSON.stringify(n));
    r=run({percent:85,why:'faster'}); ok(r.done&&X.saved.gpSpeed===0.85&&X.saved.bpm===b0,'tempo: file speed set to 85%, Drill untouched',JSON.stringify(r));
    const want=Math.round(n.base*0.6); r=run({bpm:want,why:'by bpm'}); ok(r.done&&Math.round(X.saved.gpSpeed*100)===60&&new RegExp(`^60% of ${n.base} bpm`).test(r.now),'tempo: bpm turned into the file\'s percent',JSON.stringify(r));
    ok(/30% to 150%/.test(run({percent:200,why:'x'}).error||'')&&/Drill's/.test(run({ramp:4,why:'x'}).error||'')&&Math.round(X.saved.gpSpeed*100)===60,'tempo: 200% and a ramp refused on the highway');
    X.tuRender(); click(d.querySelector('#tutor [data-tu=tundo]')); ok(X.saved.gpSpeed===0.85,'tempo: Undo on the highway puts the last speed back',X.saved.gpSpeed);
    ok(!errs.length,'tempo errors',errs.join(' | ')); w.close(); }
  // the tutor's quiz (Evan, 2026-12-18): one question with its answer stated, checked against fretmap's theory, graded by fretmap, result back to the tutor
  { const {dom,errs}=mk(true,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const calls=[], replies=[]; w.fetch=async(url,o)=>{calls.push(JSON.parse(o.body)); const r=replies.shift()||{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'}; return {ok:true,status:200,json:async()=>({usage:{input_tokens:1,output_tokens:1},...r})};};
    const M=x=>X.tuQzMake(JSON.parse(JSON.stringify(x))), E=x=>M(x).errs.join(' | ');
    const base={question:'q',explanation:'because',topic:'t'};
    // reading answers
    const iv=t=>{const v=X.tuQzIv(t); return v?`${v.num}:${v.semis}`:'null';};
    ok(iv('minor 3rd')==='3:3'&&iv('m3')==='3:3'&&iv('♭3')==='3:3'&&iv('b3')==='3:3'&&iv('M3')==='3:4'&&iv('major third')==='3:4'&&iv('P5')==='5:7'&&iv('perfect fifth')==='5:7'&&iv('#4')==='4:6'&&iv('dim5')==='5:6'&&iv('7')==='7:11'&&iv('♭7')==='7:10'&&iv('9')==='9:14'&&iv('tritone')==='null:6'&&iv('3 semitones')==='null:3'&&iv('major 5th')==='null'&&iv('perfect 3rd')==='null',
      'quiz: interval names, symbols and distances are read',['minor 3rd','M3','#4','dim5','9','tritone','major 5th'].map(iv).join(' '));
    const n=t=>{const v=X.tuQzNote(t); return v?v.name:'null';}; ok(n('A#')==='A♯'&&n('bb')==='B♭'&&n('B flat')==='B♭'&&n('F double sharp')==='F♯♯'&&n('H')==='null','quiz: note names in any spelling',[n('A#'),n('bb'),n('B flat')].join(' '));
    const same=(t,a,b,sp)=>X.tuQzSame(t,a,b,sp);
    ok(same('note','B♭','Bb').right&&!same('note','B♭','A#').right&&/spelled B♭/.test(same('note','B♭','A#').close)&&same('note','B♭','A#','pitch').right,'quiz: A♯ for B♭ is right only when any spelling counts');
    ok(same('chord','Am7','A minor 7').right&&same('chord','Am','Amin').right&&same('chord','C','C major').right&&!same('chord','C6','Am7/C').right&&!same('chord','G','G/B').right&&/spelled F♯/.test(same('chord','F♯','Gb').close)&&same('chord','B♭','A#','pitch').right,'quiz: chord names compared by their notes, root and bass');
    ok(same('interval','minor 3rd','♭3').right&&!same('interval','augmented 4th','dim5').right&&/augmented 4th/.test(same('interval','augmented 4th','dim5').close)&&same('interval','9','2').right&&same('interval','tritone','augmented 4th').right,'quiz: interval answers, a tritone and a 9th');
    ok(same('number','4','four').right&&same('count','1 e & a','1 e and a').right&&same('count','1 + 2 +','1 & 2 &').right&&same('text','The dominant','dominant').right&&!same('text','dominant','subdominant').right,'quiz: numbers, counts and words');
    // the stated answer must be right by fretmap's theory
    ok(!E({...base,format:'type',answer_type:'note',answers:['F♯'],check:{root:'D',interval:'major 3rd'}}),'quiz: the 3rd of D is F♯: accepted',E({...base,format:'type',answer_type:'note',answers:['F♯'],check:{root:'D',interval:'major 3rd'}}));
    ok(/G♭.*spelled the wrong way/.test(E({...base,format:'type',answer_type:'note',answers:['G♭'],check:{root:'D',interval:'major 3rd'}}))&&/wrong/.test(E({...base,format:'type',answer_type:'note',answers:['F'],check:{root:'D',interval:'major 3rd'}})),'quiz: a wrong or misspelled stated answer is refused');
    ok(/needs check/.test(E({...base,format:'type',answer_type:'chord',answers:['G']})),'quiz: a chord question without check is refused');
    ok(!E({...base,format:'type',answer_type:'chord',answers:['C'],check:{frets:'x32010'}})&&/C\/E|lowest/.test(E({...base,format:'type',answer_type:'chord',answers:['C'],check:{frets:'032010'}}))&&/doesn't spell/.test(E({...base,format:'type',answer_type:'chord',answers:['Em'],check:{notes:['C','E','G']}})),'quiz: chord answers checked against frets and notes',E({...base,format:'type',answer_type:'chord',answers:['C'],check:{frets:'032010'}}));
    ok(!E({...base,format:'choice',answer_type:'interval',choices:['major 7th','minor 7th','perfect 5th'],answers:['major 7th'],check:{from:'G',to:'F♯'}})&&/is wrong/.test(E({...base,format:'choice',answer_type:'interval',choices:['major 7th','minor 7th'],answers:['minor 7th'],check:{from:'G',to:'F♯'}})),'quiz: F♯ is the major 7th of G; minor 7th refused');
    ok(/"♭3" is right too/.test(E({...base,format:'choice',answer_type:'interval',choices:['minor 3rd','♭3','major 3rd'],answers:['minor 3rd'],check:{from:'A',to:'C'}})),'quiz: a second right choice is refused');
    ok(/exactly as in choices/.test(E({...base,format:'choice',answer_type:'text',choices:['a','b'],answers:['c']})),'quiz: a choice answer must be one of the choices');
    ok(!E({...base,format:'neck',answer_type:'place',cells:[[5,3],[6,8]],check:{root:'C',interval:'unison'}})&&/isn't C/.test(E({...base,format:'neck',answer_type:'place',cells:[[5,2]],check:{root:'C',interval:'unison'}})),'quiz: neck cells checked against the note',E({...base,format:'neck',answer_type:'place',cells:[[5,3],[6,8]],check:{root:'C',interval:'unison'}}));
    ok(/\{2,2\} is not in C/.test(E({...base,format:'type',answer_type:'text',answers:['yes'],check:{claims:[{kind:'inScale',notes:[[2,2]]}]}})),'quiz: claims are checked as check_theory does (C♯ is not in C major)');
    // the flow: the tutor explains, asks, the player answers on the card, the result goes back
    d.querySelector('[data-mode=explore]').click(); X.tuShow(true);
    const q1={type:'tool_use',id:'qz1',name:'quiz',input:{question:'What is the 3rd of D major?',format:'type',answer_type:'note',answers:['F♯'],check:{root:'D',interval:'major 3rd'},explanation:'Count D E F♯: the 3rd letter, four semitones up.',topic:'chord tones: the 3rd'}};
    replies.push({content:[{type:'text',text:'A major chord is root, major 3rd, 5th.'},q1],stop_reason:'tool_use'},{content:[{type:'text',text:'Spelled by letters, so F♯.'}],stop_reason:'end_turn'});
    d.getElementById('tuIn').value='what makes a chord major?'; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
    const T=()=>d.getElementById('tutor');
    ok(calls[0].tools.some(t=>t.name==='quiz')&&/Checking understanding \(the quiz tool\)/.test(calls[0].system[0].text),'quiz: the tutor has the tool and the prompt section');
    ok(T().querySelector('.tu-quiz #tuQzIn')&&/Quick check/.test(T().textContent)&&/What is the 3rd of D major\?/.test(T().textContent)&&T().querySelector('[data-tu=qzshow]')&&!/Count D E/.test(T().textContent),'quiz: the card shows the question, a box and Show me, not the answer',T().textContent.slice(-300));
    ok(X.tu.pending&&X.tu.pending.id==='qz1'&&calls.length===1,'quiz: the tutor waits for the answer');
    d.getElementById('tuQzIn').value='Gb'; click(T().querySelector('[data-tu=qzgo]')); await wait(40);
    ok(/Not quite: you said Gb/.test(T().textContent)&&/spelled F♯, not G♭/.test(T().textContent)&&/Count D E F♯/.test(T().textContent)&&!T().querySelector('#tuQzIn'),'quiz: Gb is the right pitch spelled wrong, with the reason',T().textContent.slice(-400));
    const sent=calls[1]&&calls[1].messages.at(-1).content, tr=sent&&sent.find(b=>b.type==='tool_result'), res=tr?JSON.parse(tr.content):{};
    ok(tr&&tr.tool_use_id==='qz1'&&res.playerAnswered==='Gb'&&res.right===false&&res.answer==='F♯'&&/spelled F♯/.test(res.note)&&sent[0].type==='tool_result','quiz: the result goes back to the tutor as the tool result',JSON.stringify(res));
    ok(!X.tu.msgs.some(m=>m.who==='me'&&/From fretmap/.test(m.t))&&/Spelled by letters/.test(T().textContent),'quiz: no message bubble for the answer; the tutor follows up');
    const H=X.tuQzHistory(); ok(H.byTopic&&H.byTopic[0].topic==='chord tones: the 3rd'&&H.byTopic[0].missedOrShown===1&&/missed \(they said “Gb”; the answer: F♯\)/.test(H.recent[0]),'quiz: the miss is remembered for practice_history quizzes',JSON.stringify(H));
    // one per message, choice buttons, Show me
    const q2={type:'tool_use',id:'qz2',name:'quiz',input:{question:'Which degree is F♯ in G major?',format:'choice',answer_type:'interval',choices:['6','7','♭7'],answers:['7'],check:{from:'G',to:'F♯'},explanation:'G A B C D E F♯: the 7th letter.',topic:'degrees of the major scale'}};
    replies.push({content:[q2],stop_reason:'tool_use'},{content:[q2],stop_reason:'tool_use'},{content:[{type:'text',text:'Fine.'}],stop_reason:'end_turn'});
    d.getElementById('tuIn').value='ok'; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
    ok(T().querySelectorAll('[data-tu=qz]').length===3,'quiz: choices are buttons');
    click(T().querySelector('[data-tu=qzshow]')); await wait(40);
    ok(/Answer:<\/b> 7/.test(T().innerHTML)&&/the 7th letter/.test(T().textContent),'quiz: Show me reveals the answer and why');
    const r2=JSON.parse(calls.at(-2).messages.at(-1).content[0].content); ok(r2.playerAsked&&r2.right===false,'quiz: Show me counts as not right',JSON.stringify(r2));
    const rr=calls.at(-1).messages.at(-1).content[0]; ok(rr.is_error&&/none straight after an answer/.test(rr.content),'quiz: no question straight after an answer',JSON.stringify(rr));
    // a neck question answered by a click; writing instead sets a question aside
    const q3={type:'tool_use',id:'qz3',name:'quiz',input:{question:'Click a C on string 5.',format:'neck',answer_type:'place',cells:[[5,3]],check:{root:'C',interval:'unison'},explanation:'String 5 is A: three frets up is C.',topic:'notes on string 5'}};
    replies.push({content:[q3],stop_reason:'tool_use'});
    d.getElementById('tuIn').value='quiz me'; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
    const cell=d.querySelector('.neck .cell[data-s="1"][data-f="3"]'); click(cell); await wait(40);
    ok(/✓ Right: string 5, fret 3 \(C\)/.test(T().textContent),'quiz: a click on the neck answers a neck question',T().textContent.slice(-300));
    const q4={...q3,id:'qz4'}; replies.push({content:[q4],stop_reason:'tool_use'}); d.getElementById('tuIn').value='again'; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
    d.getElementById('tuIn').value='never mind, what key is this?'; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
    const rs=calls.at(-1).messages.at(-1).content.find(b=>b.type==='tool_result'); ok(rs&&rs.tool_use_id==='qz4'&&/didn’t answer/.test(rs.content)&&/Not answered/.test(T().textContent),'quiz: writing instead sets the question aside and says so');
    const sys=X.tuSystem(); ok(/At most one question at a time/.test(sys)&&/explain the step they missed another way/.test(sys),'quiz: the prompt limits questions and asks for a follow-up');
    ok(!errs.length,'quiz errors',errs.join(' | ')); w.close(); }
  // the tutor tunes what the player has (Evan, 2026-12-17): edit_session changes a saved session or Drill's setup, checked, live, with Undo
  { const {dom,errs}=mk(true,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const run=input=>X.tuRunTool({name:'edit_session',input});
    ok(X.TU_TOOLS_MORE.some(t=>t.name==='edit_session')&&/call edit_session instead of proposing a new session/.test(X.tuSystem()),'edit session: the tutor is given edit_session and told to tune rather than add');
    ok(/in a response of its own/.test(X.TU_TOOL.description)&&/propose_session with use_draft true and your claims, in a response of its own/.test(X.tuSystem()),'propose alone: the tutor is told to send propose_session in its own response (a proposal next to another tool call is not shown)');
    click(d.querySelector('[data-mode=drill]')); X.tuShow(true);
    const k=X.F.key, fam=X.F.fam, mode=X.F.mode, id='rTuneTest';
    X.LOG.routines[id]={id,name:'Tune test',created:1,updated:1,from:'tutor',items:[
      {uid:'i1',ex:'prog',set:{key:k,fam,mode,prog:'145',plan:'strum',rpat:'backbeat',goal:80},tip:{kind:'chords',why:'Changes in time.',focus:'Land together.',moveOn:'three clean runs'}},
      {uid:'i2',ex:'box',set:{key:k,fam,mode,pattern:'updown',pos:-1,goal:70}},
      {uid:'i3',ex:'gploop',set:{file:'nope.gp5',track:'',ti:0,a:1,b:4,from:60,to:85,step:5,now:70}}]};
    const n0=Object.keys(X.LOG.routines).length;
    X.exStart({rid:id,uid:'i1',ex:'prog',set:X.LOG.routines[id].items[0].set}); await wait(10);
    let r=run({why:'look'}); ok(r.session==='Tune test'&&r.items.length===3&&/open in Drill now/.test(r.items[0])&&/Accents on 2 and 4/.test(r.items[0]),'edit session: no ops shows the open session as the card does',JSON.stringify(r).slice(0,400));
    r=run({why:'boom-chuck feel',ops:[{op:'set',field:'rpat',value:'boom'},{op:'set',fields:{goal:72}}]});
    const it=X.LOG.routines[id].items[0];
    ok(r.done&&it.set.sbg==='boom'&&it.set.goal===72&&X.D.sbg==='boom'&&X.st.ex.goal===72&&Object.keys(X.LOG.routines).length===n0,'edit session: the open item takes boom-chuck and goal 72, live, no new session',JSON.stringify({set:it.set,r:r.results}));
    r=run({why:'x',ops:[{op:'set',field:'goal',value:400},{op:'set',item:2,field:'pattern',value:'zigzag'},{op:'set',item:2,field:'plan',value:'strum'},{op:'set',item:3,fields:{a:5,b:2}}]});
    ok(!r.done&&r.results.every(x=>!x.ok)&&/30 to 260/.test(r.results[0].errors[0])&&/zigzag/.test(r.results[1].errors[0])&&/isn't one of its fields/.test(r.results[2].errors[0])&&/a no later than b/.test(r.results[3].errors[0])&&X.LOG.routines[id].items[0].set.goal===72,'edit session: bad values, fields and bars are refused and nothing changes',JSON.stringify(r.results));
    r=run({session:'Tune test',why:'slower start',ops:[{op:'set',item:3,fields:{from:50,now:50}},{op:'set',item:2,fields:{pattern:'thirds'},},{op:'move',item:3,to:1},{op:'name',value:'Tuned'}]});
    const R=X.LOG.routines[id];
    ok(r.done&&R.name==='Tuned'&&R.items[0].uid==='i3'&&R.items[0].set.from===50&&R.items[0].set.now===50&&R.items[2].set.pattern==='thirds'&&X.LOG.runs[id].at===1,'edit session: loop speeds, a pattern, the order and the name change; the open item keeps its place',JSON.stringify({R,run:X.LOG.runs[id]}));
    X.tuRender(); const T=d.getElementById('tutor');
    ok(/Session “Tune test” changed by the tutor/.test(T.textContent)&&T.querySelector('[data-tu=sundo]'),'edit session: the change and Undo show in the column',T.textContent.slice(-400));
    click(T.querySelector('[data-tu=sundo]')); const U=X.LOG.routines[id];
    ok(U.name==='Tune test'&&U.items[0].uid==='i1'&&U.items[0].set.rpat==='backbeat'&&U.items[0].set.goal===80&&X.D.sbg===''&&X.st.ex.goal===80&&!d.querySelector('#tutor [data-tu=sundo]'),'edit session: Undo puts the session and the open item back',JSON.stringify(U.items[0]));
    ok(/A new progression/.test(run({why:'x',ops:[{op:'add',ex:'prog',fields:{prog:'new',plan:'arp',why:'x'}}]}).results[0].errors[0]),'edit session: no new progressions in a saved session');
    r=run({why:'add a box',ops:[{op:'add',ex:'box',fields:{pattern:'g3',pos:-1,bpm:50,tempo_why:'t',goal:60,why:'Warm up.'}},{op:'remove',item:2}]});
    ok(r.done&&X.LOG.routines[id].items.length===3&&X.LOG.routines[id].items[2].ex==='box'&&X.LOG.routines[id].items[2].set.pattern==='g3'&&X.LOG.routines[id].items[2].tip.why==='Warm up.','edit session: add and remove items',JSON.stringify(r.results));
    X.tuRender(); click(d.querySelector('#tutor [data-tu=sundo]'));
    // Drill's own setup, with no session open
    X.st.ex=null; X.D.plan='strum'; X.D.sbg=''; X.R.pat='backbeat';
    r=run({why:'picked',ops:[{op:'set',fields:{plan:'arp',pick:'roll'}}]});
    ok(r.done&&X.D.plan==='arp'&&X.D.pick==='roll','edit session: Drill\'s setup changes live with no session open',JSON.stringify(r).slice(0,300));
    ok(/only Drill's own setup/.test(run({why:'x',ops:[{op:'remove',item:1}]}).results[0].errors[0]),'edit session: with no session, only set and unset');
    X.tuRender(); click(d.querySelector('#tutor [data-tu=sundo]')); ok(X.D.plan==='strum','edit session: Undo puts Drill\'s setup back',X.D.plan);
    ok(/No saved session is called/.test(run({session:'Nope',why:'x'}).error||''),'edit session: an unknown session is refused with the list');
    ok(!errs.length,'edit session errors',errs.join(' | ')); w.close(); }
  // page links: a reply's View lines become buttons that set the page, checked against fretmap's own lists; Back puts it back
  for(const wide of [true,false]){
    const L=wide?'wide':'phone', {dom,errs}=mk(wide,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const calls=[], replies=[];
    w.fetch=async(url,o)=>{calls.push(JSON.parse(o.body)); const r=replies.shift()||{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'}; return {ok:true,status:200,json:async()=>({usage:{input_tokens:1,output_tokens:1},...r})};};
    const now=()=>JSON.stringify({m:X.st.mode,k:X.F.key,f:X.F.fam,o:X.F.mode,p:X.F.pos,v:[...X.st.visible].sort((a,b)=>a-b),lab:X.saved.labels,ex:X.st.ex?X.st.ex.ex:null});
    const s0=now(), P=X.tuPg;
    { const k=P('{"tab":"explore","key":"D","scale":"major","mode":"Dorian","position":"whole"} | D Dorian: natural minor with a raised 6, so its 6 is the sound');
      ok(!k.errs&&k.label==='Explore · D Dorian · whole neck'&&now()===s0,`${L} link: checked and labelled in fretmap's words, the page left as it was`,JSON.stringify(k.errs||k.label));
      const e=s=>(P(s).errs||[]).join(' | ');
      ok(/says Phrygian, but the link shows D Dorian/.test(e('{"key":"D","mode":"Dorian"} | E Phrygian'))&&/says E, but the link shows D Dorian/.test(e('{"key":"D","mode":"Dorian"} | E Phrygian')),`${L} link: a caption naming another key or mode is refused`,e('{"key":"D","mode":"Dorian"} | E Phrygian'));
      ok(/names ♭6, which isn’t in D Dorian/.test(e('{"key":"D","mode":"Dorian"} | Dorian’s ♭6'))&&!e('{"key":"D","mode":"Dorian"} | the 6 and ♭7 of Dorian'),`${L} link: a caption's degrees must be in the scale`,e('{"key":"D","mode":"Dorian"} | Dorian’s ♭6'));
      ok(/spells it B♭/.test(e('{"key":"Bb","scale":"major","mode":"Ionian"} | A♯ major')),`${L} link: the caption spells the key as fretmap does`,e('{"key":"Bb","scale":"major","mode":"Ionian"} | A♯ major'));
      ok(/tempo isn’t a control/.test(e('{"tempo":90}'))&&/position "99" isn’t one of C Ionian/.test(e('{"key":"C","scale":"major","mode":"Ionian","position":99}'))&&/more than one scale/.test(e('{"mode":"Harmonic minor"}'))===false,`${L} link: unknown controls and positions are refused`,e('{"key":"C","scale":"major","mode":"Ionian","position":99}'));
      ok(/\{2,2\} is D♭, not in C Ionian/.test(e('{"tab":"explore","key":"C","scale":"major","mode":"Ionian","note":[2,2]}'))&&/only on Explore/.test(e('{"tab":"drill","note":[2,1]}')),`${L} link: a clicked note must be in the scale, on Explore`,e('{"tab":"explore","key":"C","scale":"major","mode":"Ionian","note":[2,2]}'));
      ok(!e('{"tab":"explore","key":"C","scale":"major","mode":"Ionian","chord":"Dm"}')&&/chord "D" isn’t one of C Ionian \(major\)’s chords/.test(e('{"tab":"explore","key":"C","scale":"major","mode":"Ionian","chord":"D"}')),`${L} link: a chord must be one of the key's`,e('{"tab":"explore","key":"C","scale":"major","mode":"Ionian","chord":"D"}'));
      ok(/drill: .*pattern "zigzag"/.test(e('{"drill":{"ex":"box","pattern":"zigzag"}}'))&&/song needs a Guitar Pro file/.test(e('{"song":{"zoom":4}}'))&&/doesn’t parse|must start/.test(e('tab=explore')),`${L} link: drills are checked like sessions; song needs a file; JSON only`,e('{"drill":{"ex":"box","pattern":"zigzag"}}'));
      const pm=P('{"tab":"explore","key":"A","scale":"pent","mode":"Minor pentatonic","degrees":["b3","5"]} | A minor pentatonic’s ♭3 and 5'); ok(!pm.errs&&/A Minor pentatonic · .* · R ♭3 5$/.test(pm.label),`${L} link: degrees to show, labelled as fretmap labels them`,JSON.stringify(pm.errs||pm.label));
      ok(now()===s0,`${L} link: checking never changes the page`,now()); }
    { // open, step through, go back
      ok(X.tuPgGo('{"tab":"explore","key":"D","scale":"major","mode":"Dorian","position":"whole","degrees":["6"]} | Dorian’s 6'),`${L} link opens`);
      ok(X.st.mode==='explore'&&X.F.key===2&&X.modeName()==='Dorian'&&d.getElementById('focusTitle').textContent==='D Dorian'&&[...X.st.visible].join()==='9',`${L} link: the page shows what the label says`,now()+d.getElementById('focusTitle').textContent);
      const chips=[...d.querySelectorAll('.ivchip[data-act=iv]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent); ok(chips.join()==='6',`${L} link: Explore's degree chips agree`,chips.join());
      ok(X.tuPgGo('{"tab":"explore","note":[3,7],"chord":"G"}'),`${L} second link opens`);
      ok(X.st.lkSel===2&&X.st.lkPin==='G'&&X.F.key===2,`${L} link: a note explained and a chord shown, in the same key`,JSON.stringify([X.st.lkSel,X.st.lkPin]));
      const sc=X.tuScreen(); ok(sc.tutor&&/opened your link/.test(sc.tutor.linkOpened||''),`${L} link: the tutor's screen says a link is open`,JSON.stringify(sc.tutor));
      X.tuPgBack(); ok(now()===s0&&!X.st.tu.back,`${L} link: Back puts the player's own setup back`,now()+' vs '+s0);
      ok(X.tuPgGo('{"drill":{"ex":"box","pattern":"thirds","goal":80},"key":"G","mode":"Mixolydian"}')&&X.st.mode==='drill'&&X.st.ex&&X.st.ex.ex==='box'&&X.F.key===7&&X.modeName()==='Mixolydian'&&X.D.pattern==='thirds',`${L} link: opens a drill without saving it`,now());
      ok(!Object.values(X.LOG.routines||{}).some(r=>r.from==='tutor'),`${L} link: no session saved`);
      X.tuPgBack(); ok(now()===s0,`${L} link: Back after a drill`,now()+' vs '+s0); }
    { // in a reply: a button, a quiet note for a bad one, one retry
      X.tuShow(true); X.st.tu.msgs.push({who:'me',t:'how do I use modes?'},{who:'ai',t:'Each mode is the same notes from a new root.\n\nView: {"tab":"explore","key":"D","scale":"major","mode":"Dorian"} | D Dorian\nView: {"tab":"explore","key":"E","scale":"major","mode":"Phrygian"} | E Dorian'}); X.tuRender();
      const T=d.getElementById('tutor'), bs=T.querySelectorAll('.tu-link [data-tu=view]');
      ok(bs.length===1&&/^▸ Explore · D Dorian/.test(bs[0].textContent)&&/Link not shown: the caption says Dorian, but the link shows E Phrygian/.test(T.textContent)&&!/View:/.test(T.textContent),`${L} link: a button for the good line, a quiet note for the bad one`,T.querySelector('.tu-msg.ai:last-child')&&T.querySelector('.tu-msg.ai:last-child').innerHTML.slice(0,400));
      click(bs[0]); if(!wide) X.tuShow(true); ok(X.st.mode==='explore'&&X.F.key===2&&d.querySelector('#tutor .tu-back [data-tu=vback]'),`${L} link: the button opens it, and Back is offered`,now());
      click(d.querySelector('#tutor [data-tu=vback]')); ok(now()===s0&&!d.querySelector('#tutor .tu-back'),`${L} link: the Back button`,now());
      replies.push({content:[{type:'text',text:'Try it.\n\nView: {"tab":"explore","key":"D","mode":"Dorian","position":99} | D Dorian'}],stop_reason:'end_turn'});
      const n=calls.length; d.getElementById('tuIn').value='modes?'; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
      const rq=calls[n+1]&&calls[n+1].messages.at(-1).content[0].text||'';
      ok(/These View lines weren't shown as links/.test(rq)&&/position "99"/.test(rq),`${L} link: the tutor is asked once to correct a bad View line`,rq.slice(0,300)); }
    { // notation and tab in a reply: checked in code, spelled in its key, claims checked, drawn with the highway's notation
      const S=X.tuStaff, ok1=S('{"key":"A minor","time":"4/4","tempo":80,"bars":["8:3/5 8:3/7 8:2/5 8:2/8 4:1/5 4:r"],"chord_names":["Am"],"notes":"A C D E G","degrees":["1","♭3","4","5","♭7"]} | A minor pentatonic lick');
      const its1=ok1.M&&ok1.M.bars[0].voices[0].items.map(i=>i.rest?'r':i.heads.map(h=>h.name).join('+')+'/'+i.count).join(' ');
      ok(!ok1.errs&&ok1.label==='1 bar of 4/4 · 80 bpm · A minor'&&ok1.M.bars[0].voices[0].items.map(i=>i.rest?'r':i.heads.map(h=>h.name).join('+')+'/'+i.count).join(' ')==='C5/1 D5/1 & E5/2 G5/2 & A5/3 r',`${L} staff: a lick written as notes with its count`,JSON.stringify(ok1.errs||its1));
      let k=S('{"key":"A minor","bars":["8:3/5 8:3/7 8:2/5 8:2/8 4:1/5 4:r"],"notes":"A C D E"}'); ok(k.errs&&/notes says A C D E, but the staff, spelled in A minor, has C D E G A/.test(k.errs[0]),`${L} staff: a notes claim that leaves one out is refused`,JSON.stringify(k.errs));
      k=S('{"key":"E♭ major","bars":["4:2/4 4:2/6 4:1/3 4:1/5"],"degrees":"1 2 3 4"}'); ok(k.errs&&/has 1 2 3 ♯4 in E♭ major/.test(k.errs[0]),`${L} staff: degrees are worked out in the key (A in E♭ is ♯4)`,JSON.stringify(k.errs));
      k=S('{"key":"F# minor","bars":["4:6/2 4:6/4 4:5/0 4:5/2"]}'); ok(!k.errs&&k.names.join(' ')==='F♯ G♯ A B'&&k.S.n===3,`${L} staff: spelled with F♯ minor's three sharps`,JSON.stringify(k.names||k.errs));
      k=S('{"bars":["8:3/5 4:3/7"]}'); ok(k.errs&&/adds up to 1.5 beats/.test(k.errs[0]),`${L} staff: a bar that doesn't add up is refused`,JSON.stringify(k.errs));
      k=S('{"bars":["4:6/1+1/9 2.:r"]}'); ok(k.errs&&/too wide to hold/.test(k.errs[0]),`${L} staff: an unplayable stretch is refused`,JSON.stringify(k.errs));
      k=S('{"key":"H minor","bars":["1:r"]}'); ok(k.errs&&/isn’t a key/.test(k.errs[0]),`${L} staff: an unknown key`);
      k=S('{"bars":["2:6/3 2:r","3/4 | 4:5/2 2:r","4:r 4:r 4:r 4:r"],"tune":1}'); ok(k.errs&&/tune isn’t a staff field/.test(k.errs[0]),`${L} staff: an unknown field`);
      k=S('{"bars":["2:6/3 2:r","3/4 | 4:5/2 2:r"]}'); ok(!k.errs&&k.M.bars[1].num===3,`${L} staff: a bar in its own time`,JSON.stringify(k.errs));
      X.st.tu.msgs.push({who:'me',t:'show me'},{who:'ai',t:'Here it is.\n\nStaff: {"key":"A minor","bars":["8:3/5 8:3/7 8:2/5 8:2/8 4:1/5 4:r"]} | The lick\nStaff: {"bars":["8:3/5 4:3/7"]} | Broken'}); X.tuShow(true); X.tuRender();
      const T=d.getElementById('tutor'), fig=T.querySelector('.tu-msg.ai:last-child .tu-staff');
      ok(fig&&/1 bar of 4\/4 · A minor · degrees 1 ♭3 4 5 ♭7/.test(fig.textContent)&&/The lick/.test(fig.textContent)&&/Staff not drawn: Bar 1 adds up/.test(T.textContent)&&!/Staff:/.test(T.textContent),`${L} staff: drawn in the reply, a quiet note for the bad one`,T.querySelector('.tu-msg.ai:last-child')&&T.querySelector('.tu-msg.ai:last-child').textContent.slice(0,300));
      replies.push({content:[{type:'text',text:'Like this.\n\nStaff: {"bars":["8:3/5 4:3/7"]} | Broken'}],stop_reason:'end_turn'});
      const n=calls.length; d.getElementById('tuIn').value='write it out'; click(T.querySelector('[data-tu=send]')); await wait(40);
      const rq=calls[n+1]&&calls[n+1].messages.at(-1).content[0].text||'';
      ok(/These Staff lines weren't drawn/.test(rq)&&/adds up to 1.5 beats/.test(rq),`${L} staff: the tutor is asked once to correct a bad Staff line`,rq.slice(0,300)); }
    { // the pills: what goes to the tutor, nested; take parts out, put them back, pin the song while the file is closed
      const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
      click(d.querySelector('[data-mode=drill]')); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); X.tuShow(true); X.tuRender();
      const T=()=>d.getElementById('tutor'), seg=id=>T().querySelector(`.tu-seg[data-p=${id}]`), btn=(id,v)=>T().querySelector(`[data-tu=cx][data-id=${id}][data-v=${v}]`);
      const tok=()=>+(/about ([\d,]+) tokens/.exec(T().querySelector('#tuCtx summary').textContent)||[0,'0'])[1].replace(/,/g,'');
      const grp=T().querySelector('.tu-grp'), t0=tok();
      ok(grp&&/highway-demo\.gp5/.test(grp.querySelector('.tu-seg.top').textContent)&&grp.querySelector('.tu-row.kid [data-id=track]')&&grp.querySelector('.tu-row.kid [data-id=bars]')&&T().querySelectorAll('.tu-grp').length===2&&seg('screen'),`${L} pills: the file heads its group, the track and bars under it, then the key`,T().querySelector('.tu-tags').textContent);
      click(btn('bars','off')); let k=X.tuCtxSend();
      ok(k.c.song&&!k.c.song.notes&&/the bars’ notes/.test(k.c.notSent)&&seg('bars').classList.contains('off')&&btn('bars','on')&&tok()<t0,`${L} pills: ✕ on the bars leaves out their notes, and the count drops`,JSON.stringify([tok(),t0,k.c.notSent]));
      click(btn('song','off')); k=X.tuCtxSend();
      ok(!k.c.song&&seg('track').classList.contains('off')&&!btn('track','on')&&!btn('track','off'),`${L} pills: ✕ on the file takes its children with it`);
      click(btn('song','on')); k=X.tuCtxSend(); ok(k.c.song&&k.c.song.track&&!k.c.song.notes,`${L} pills: ↺ puts the file back, the bars stay out`);
      click(btn('bars','on')); click(btn('song','pin')); X.gpClose(); X.tuRender(); k=X.tuCtxSend();
      ok(k.c.song&&k.c.song.notes&&/kept as it was/.test(k.c.song.pinned)&&T().querySelector('.tu-grp.pin .tu-pnote'),`${L} pills: a pinned song is still sent with the file closed`,JSON.stringify(k.c.song&&k.c.song.pinned));
      click(btn('song','unpin')); k=X.tuCtxSend(); ok(!k.c.song&&!T().querySelector('.tu-grp.pin'),`${L} pills: unpinned, it follows the page again`);
      click(btn('screen','off')); const n=calls.length; replies.push({content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'});
      d.getElementById('tuIn').value='hi'; click(T().querySelector('[data-tu=send]')); await wait(30);
      const sent=calls[n].messages.at(-1).content.map(x=>x.text||'').join('\n');
      ok(!/fretmap screen at/.test(sent)&&/chose not to send the screen/.test(sent)&&/screen isn’t sent/.test(T().querySelector('#tuCtx').innerHTML),`${L} pills: the screen left out of the message`,sent.slice(0,200));
      click(T().querySelector('[data-tu=clear]')); ok(!X.st.tu.off.size&&!Object.keys(X.st.tu.pins).length&&!seg('screen').classList.contains('off'),`${L} pills: a new conversation sends everything again`); }
    ok(!errs.length,`${L} link errors`,errs.join(' | ')); w.close();
  }
  // a message can't hang or run on (Evan, 2026-12-18): Stop, a stall timeout, a cap on lookup rounds, a progress line and
  // this conversation's cost; every way the API can fail says what happened and what to do, and the message comes back
  for(const wide of [true]){
    const L='tutor hang', {dom,errs}=mk(wide,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug, T=()=>d.getElementById('tutor');
    let mode='ok', n=0; const ans=[];
    w.fetch=(url,o)=>{ n++; const sig=o.signal;
      if(mode==='hang') return new Promise((res,rej)=>{ if(sig) sig.addEventListener('abort',()=>rej(new w.DOMException('aborted','AbortError'))); });
      if(mode==='net') return Promise.reject(new TypeError('Failed to fetch'));
      if(typeof mode==='object') return Promise.resolve({ok:false,status:mode.s,headers:{get:k=>k==='retry-after'&&mode.ra?String(mode.ra):null},json:async()=>({type:'error',error:{type:'x',message:mode.m||'boom'}})});
      const r=ans.shift()||{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'};
      if(r==='hang'){ mode='hang'; return w.fetch(url,o).finally(()=>{}); }
      return Promise.resolve({ok:true,status:200,json:async()=>({usage:{input_tokens:1000,output_tokens:500,cache_read_input_tokens:20000},...r})}); };
    X.tuShow(true); const send=async(t,ms=30)=>{ d.getElementById('tuIn').value=t; T().querySelector('[data-tu=send]').click(); await wait(ms); };
    const last=()=>X.tu.msgs.at(-1)||{}, box=()=>d.getElementById('tuIn').value;
    await send('hello'); const pill=T().querySelector('.tu-pill').textContent;
    ok(/· 1\.\d¢$/.test(pill)&&X.tu.conv.n===1&&/This conversation: 1 call/.test(T().querySelector('.tu-pill').dataset.tip||''),`${L}: the pill shows this conversation's cost`,pill);
    // Stop: the request is aborted, the message comes back to the box and the conversation is as it was
    const a0=X.tu.api.length, m0=X.tu.msgs.length; mode='hang'; await send('make me a session',30);
    const busy=d.getElementById('tuBusy'); ok(X.tu.busy&&busy&&/^Waiting for Claude’s reply… 0:0\d · this conversation about 1\.\d¢$/.test(busy.textContent)&&T().querySelector('[data-tu=stop]')&&!T().querySelector('[data-tu=send]')&&!T().querySelector('[data-tu=clear]'),`${L}: progress line and Stop while waiting`,busy&&busy.textContent);
    T().querySelector('[data-tu=stop]').click(); await wait(20);
    ok(!X.tu.busy&&last().kind==='stop'&&/^Stopped\. Nothing more is spent on it\. Your message is back in the box\.$/.test(last().t)&&box()==='make me a session'&&X.tu.api.length===a0&&X.tu.msgs.length===m0+1&&T().querySelector('.tu-err [data-tu=retry]'),`${L}: Stop rolls the message back`,JSON.stringify([last(),box(),X.tu.api.length,a0]));
    // Retry sends it again, and the failure gives way to the answer
    mode='ok'; T().querySelector('.tu-err [data-tu=retry]').click(); await wait(30);
    ok(!X.tu.msgs.some(m=>m.who==='err')&&last().who==='ai'&&box()===''&&X.tu.api.length===a0+2,`${L}: Retry sends the same message`,JSON.stringify(X.tu.msgs.map(m=>m.who)));
    // a lookup round shows on the progress line; a reply that never comes is given up after the stall time
    ans.push({content:[{type:'tool_use',id:'h1',name:'exercise_options',input:{ex:'box'}}],stop_reason:'tool_use'},'hang'); X.tu.stallMs=80; const a1=X.tu.api.length;
    await send('what can box do?',30); const bt=(d.getElementById('tuBusy')||{}).textContent||'';
    ok(/^Waiting for Claude after lookup round 1 of 12…/.test(bt),`${L}: the progress line names the lookup round`,bt);
    await wait(120); ok(!X.tu.busy&&last().kind==='stall'&&/^No answer from Claude after 0 s, so fretmap stopped waiting/.test(last().t)&&X.tu.api.length===a1&&box()==='what can box do?',`${L}: a stalled reply ends with a clear error`,JSON.stringify([last(),X.tu.api.length,a1,box()]));
    X.tu.stallMs=0; mode='ok';
    // lookups can't go on for ever: past TU_ROUNDS_MAX rounds the message ends
    for(let i=0;i<30;i++) ans.push({content:[{type:'tool_use',id:'r'+i,name:'exercise_options',input:{ex:'box'}}],stop_reason:'tool_use'});
    const n0=n; await send('loop forever',200); ok(last().kind==='loop'&&n-n0===17&&!X.tu.busy,`${L}: lookup rounds are capped`,JSON.stringify([n-n0,last()])); ans.length=0;
    // every API failure: what happened, what to do, the message back in the box
    const cases=[[{s:401},'key',/didn’t accept the API key/,['retry','set']],[{s:400,m:'Your credit balance is too low to access the Anthropic API.'},'credit',/out of credit/,['retry','link']],
      [{s:429,ra:20,m:'rate_limit_error'},'rate',/wait about 20 s/,['retry','link']],[{s:529,m:'Overloaded'},'busy',/overloaded right now \(HTTP 529\)/,['retry']],[{s:500},'busy',/having trouble/,['retry']],
      [{s:403,m:'workspace disabled'},'perm',/isn’t allowed to do that: workspace disabled/,['retry','set','link']],[{s:404,m:'model not found'},'model',/doesn’t offer the model/,['retry','set']],
      [{s:413,m:'request too large'},'long',/too long for one request/,['clear']],['net','net',/connection failed/,['retry']]];
    for(const [m,kind,re,acts] of cases){ mode=m; const a2=X.tu.api.length; await send('try '+kind,20); const e=T().querySelector('.tu-err:last-of-type')||{}, got=[...(e.querySelectorAll?e.querySelectorAll('.tu-acts [data-tu],.tu-acts a'):[])].map(b=>b.tagName==='A'?'link':b.dataset.tu);
      ok(last().kind===kind&&re.test(last().t)&&/Your message is back in the box\.$/.test(last().t)&&box()==='try '+kind&&X.tu.api.length===a2&&got.join()===acts.join(),`${L}: ${kind} (${m.s||m}) explained with ${acts.join(', ')}`,JSON.stringify([last(),got])); d.getElementById('tuIn').value=''; }
    mode='ok'; w.navigator.__defineGetter__('onLine',()=>false); await send('offline?',20); ok(last().kind==='net'&&/looks offline/.test(last().t),`${L}: offline is said plainly`,last().t); w.navigator.__defineGetter__('onLine',()=>true); d.getElementById('tuIn').value='';
    // the key removed in Settings during a conversation: nothing is sent, the message waits, the conversation stays; a new key carries on with no reload
    const k0=n, mm=X.tu.msgs.length; w.localStorage.removeItem('fret-claude-key'); await send('still there?',20);
    ok(n===k0&&/API key was removed in Settings › Tutor\. Add one there to carry on: this conversation and your unsent message will still be here\./.test(T().textContent)&&X.tu.msgs.length===mm,`${L}: a removed key keeps the conversation and the message`,T().textContent.slice(0,300));
    w.localStorage.setItem('fret-claude-key','sk-ant-new'); X.tuRender(); ok(box()==='still there?',`${L}: the message is back once a key is added`,box());
    let hk=''; const f0=w.fetch; w.fetch=(u,o)=>{hk=o.headers['x-api-key']; return f0(u,o);}; await send('still there?',30); ok(hk==='sk-ant-new'&&last().who==='ai',`${L}: a changed key is used without a reload`,hk);
    // a new sitting or another song starts a new conversation, with a note and one line to the tutor (log 2026-12-17)
    { let body=null; const f1=w.fetch; w.fetch=(u,o)=>{body=JSON.parse(o.body); return f1(u,o);};
      X.tu.lastAt-=31*60000; await send('back again',30); const first=body.messages[0].content[0].text||'';
      ok(body.messages.length===1&&/^\(From fretmap, not the player\.\) This is a new conversation: 31 minutes passed since the player's last message\. In the last one the player said "still there\?" and you answered "OK\."\.$/.test(first)&&X.tu.conv.n===1&&X.tu.msgs.some(m=>m.who==='note'&&/^New conversation, since it’s been 31 minutes since your last message/.test(m.t))&&X.tu.msgs.filter(m=>m.who==='me').length>3,`${L}: 30 idle minutes start a new conversation`,first);
      await send('and again',30); ok(body.messages.length===3&&!/new conversation/.test(body.messages[2].content.map(x=>x.text||'').join(' ')),`${L}: the next message carries on in it`,body.messages.length);
      const fb=require('fs').readFileSync(require('path').join(__dirname,'fixtures','highway-demo.gp5')); d.querySelector('[data-mode=drill]').click(); X.gpOpenFile(fb.buffer.slice(fb.byteOffset,fb.byteOffset+fb.length),'highway-demo.gp5'); await wait(20);
      await send('this song',30); ok(body.messages.length===5&&X.tu.song==='highway-demo.gp5',`${L}: opening a song keeps the conversation`,[body.messages.length,X.tu.song].join());
      X.tu.song='Box Elder.gp5'; await send('what about here?',30); const f2=body.messages[0].content[0].text||'';
      ok(body.messages.length===1&&/This is a new conversation: the player moved from Box Elder\.gp5 to highway-demo\.gp5\./.test(f2)&&X.tu.msgs.some(m=>m.who==='note'&&/since you moved to another song \(highway-demo\)/.test(m.t)),`${L}: another song starts a new conversation`,f2); w.fetch=f1; }
    T().querySelector('[data-tu=clear]').click(); ok(!X.tu.conv&&!/¢/.test(T().querySelector('.tu-pill').textContent),`${L}: a new conversation starts its cost at nothing`);
    ok(!errs.length,`${L} errors`,errs.join(' | ')); w.close();
  }
  // the tutor's tab exercises: the song's bars as tab (simplified in code), checked, drawn on the card, played on the highway, then the song comes back
  for(const wide of [true,false]){
    const L=wide?'wide':'phone', {dom,errs}=mk(wide,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
    const calls=[], replies=[]; w.fetch=async(url,o)=>{calls.push({b:JSON.parse(o.body)}); const r=replies.shift()||{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'}; return {ok:true,status:200,json:async()=>({usage:{input_tokens:1,output_tokens:1},...r})};};
    d.querySelector('[data-mode=drill]').click(); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5');
    const real=X.tuSongInfo({what:'tab',from_bar:5,to_bar:6}), easy=X.tuSongInfo({what:'tab',from_bar:5,to_bar:6,simplify:['beats','no_effects']});
    ok(real.bars.join(' | ')==='8:1/8h 8:1/5 8:2/8h 8:2/5 8:3/7h 8:3/5 8:4/7h 8:4/5 | 2:3/7b2 4:3/5pm 4:4/7pm'&&real.tempo===84&&real.time==='4/4',`${L} tab from the song`,JSON.stringify(real.bars));
    ok(easy.bars.join(' | ')==='4:1/8 4:2/8 4:3/7 4:4/7 | 2:3/7 4:3/5 4:4/7'&&/^ +Am +Am\ne /.test(easy.tab)&&easy.chord_names.join()==='Am,Am',`${L} tab simplified in code`,JSON.stringify(easy));
    { // chords and lead: a lead line over its chords, chord names on a tab, kinds kept apart, the session's own words
      const lo=X.tuSongInfo({what:'lead_over_chords',from_bar:5,to_bar:5}), b5=lo.byBar&&lo.byBar['bar 5 (Am)'];
      ok(b5&&/^\{1,8\} on 1: ♭3 of Am · \{1,5\} on 1 &: R of Am · \{2,8\} on 2: passing \(not in Am\) · \{2,5\} on 2 &: 5 of Am/.test(b5)&&/^5 of 8 notes are tones of the chord under them; on the beat, 2 of 4\.$/.test(lo.summary),`${L} lead over its chords`,JSON.stringify(lo));
      const tc=b=>X.tuCheck({name:'x',items:[{ex:'tab',title:'t',tempo:84,time:'4/4',bars:easy.bars,from:60,to:100,step:5,tempo_why:'t',why:'x',chord_names:b}],claims:[]}).errs.join(' ');
      ok(!tc(['Am','Am F@3'])&&/can't read the chord name "Xq9"/.test(tc(['Xq9']))&&/starts on beat 5/.test(tc(['Am@5']))&&/one string per bar/.test(tc(['Am','Am','Am'])),`${L} tab chord names checked`,[tc(['Xq9']),tc(['Am@5'])].join(' / '));
      ok(/^ +Am +Am +F\ne /.test(X.tuDraftOps([{op:'clear'},{op:'add',ex:'tab',fields:{title:'t',tempo:84,time:'4/4',bars:easy.bars,chord_names:['Am','Am F@3'],from:60,to:100,step:5,tempo_why:'t',why:'x'}}]).draft.items[0].split('\n').slice(1).join('\n')),`${L} chord names drawn over the tab`,X.tuDraftOps([]).draft.items[0]); X.tuDraftOps([{op:'clear'}]);
      const TW={bpm:50,goal:60,tempo_why:'t'}, K=X.tuKind, its=[{ex:'prog',prog:'145',plan:'strum',rpat:'backbeat',...TW,why:'x'},{ex:'box',pattern:'updown',...TW,why:'x'},{ex:'tones',pattern:'arp',prog:'145',...TW,why:'x'},{ex:'tab',title:'t',tempo:84,bars:['4:6/0+5/2+4/2 4:6/0+5/2+4/2 2:6/0+5/2+4/2'],from:60,to:100,step:5,tempo_why:'t',why:'x'},{ex:'tab',title:'t',tempo:84,bars:easy.bars,from:60,to:100,step:5,tempo_why:'t',why:'x'},{ex:'gploop',a:5,b:6,from:60,to:85,step:5,tempo_why:'t',why:'x'}];
      ok(its.map(K).join()==='chords,lead,bridge,chords,lead,song'&&K({ex:'prog',prog:'145',plan:'line',why:'x'})==='bridge',`${L} each item's kind`,its.map(K).join());
      const mixed=X.tuCheck({name:'x',items:[its[0],its[1],{...its[0],goal:70}],claims:[]}).errs.join(' '), apart=X.tuCheck({name:'x',items:[its[0],{...its[0],goal:70},its[2],its[1],its[5]],claims:[]}).errs;
      ok(/back and forth between chord work and lead work \(1: Chords, 2: Lead, 3: Chords\)/.test(mixed)&&!apart.length,`${L} chords and lead kept apart`,mixed+' / '+apart.join(' '));
      const ge=X.tuGuideErrs({items:[{ex:'box',why:'x',focus:'f'}]}).join(' '); ok(/how_to_use is missing/.test(ge)&&/Item 1: give move_on/.test(ge),`${L} the session's own words are asked for`,ge); }
    const it={ex:'tab',title:'Lick, on the beat',tempo:84,time:'4/4',bars:easy.bars,from:60,to:100,step:5,tempo_why:'t',why:'The notes on the beat.',focus:'Each note on the click.',move_on:'it reaches the top speed'};
    const ce=b=>X.tuCheck({name:'x',items:[{...it,bars:b}],claims:[]}).errs.join(' ');
    ok(!ce(easy.bars)&&/adds up to 3 beats/.test(ce(['4:1/5 4:1/7 4:1/8']))&&/two notes on string 2/.test(ce(['4:2/5+2/7 2.:r']))&&/span 7 frets/.test(ce(['4:6/1+1/8 2.:r']))&&/has h, but no next note on string 3/.test(ce(['4:3/5h 4:2/5 2:r']))&&/isn't <length>:<notes>/.test(ce(['3:1/5'])),`${L} tab checks`,[ce(['4:1/5 4:1/7 4:1/8']),ce(['3:1/5'])].join(' / '));
    X.tuShow(true);
    replies.push({content:[{type:'tool_use',id:'tb1',name:'song_info',input:{what:'tab',from_bar:5,to_bar:6,simplify:['beats','no_effects']}}],stop_reason:'tool_use'});
    replies.push({content:[{type:'tool_use',id:'tb2',name:'edit_draft',input:{ops:[{op:'name',value:'Lick steps'},{op:'add',ex:'tab',fields:it},{op:'add',ex:'gploop',fields:{a:5,b:6,from:60,to:85,step:5,tempo_why:'t',why:'The real part.',focus:'Land every finger together.',move_on:'three clean runs in a row'}}]}}],stop_reason:'tool_use'});
    replies.push({content:[{type:'text',text:'On the beat first, then the real thing.'},{type:'tool_use',id:'tb3',name:'propose_session',input:{use_draft:true,how_to_use:'Work down the list in order, about five minutes each, and move on once a step feels easy.',claims:[]}}],stop_reason:'tool_use'});
    await X.tuSend('I can’t play the lick, new session please'); await wait(30);
    const back=JSON.parse(calls[1].b.messages.at(-1).content[0].content), card=d.querySelector('.tu-prop'), pre=card&&card.querySelector('pre.tu-tab');
    ok(back.bars&&back.bars.length===2&&pre&&pre.textContent.split('\n').length===6&&/^e \|8-/.test(pre.textContent)&&/Lick, on the beat/.test(card.textContent)&&/2 bars of 4\/4, 84 bpm at 100%/.test(card.textContent),`${L} tab card drawn from the built tab`,card&&card.textContent.slice(0,300));
    ok(/^How to use it: Work down the list/.test(card.querySelector('.tu-how')?.textContent||'')&&[...card.querySelectorAll('.tu-grp')].map(e=>e.textContent).join()==='Lead,The song'&&/Focus: Each note on the click\.Move on when: it reaches the top speed/.test(card.textContent),`${L} the card says how to use the session`,card.textContent.slice(0,400));
    d.querySelector('[data-tu=accept]').click(); await wait(20);
    { const tip=d.querySelector('#exhead .extip'); ok(tip&&/^LeadFocus: Each note on the click\.Move on when: it reaches the top speed\.?How to use this session/.test(tip.textContent)&&X.LOG.routines[X.saved.rid].how&&X.LOG.routines[X.saved.rid].items[0].tip.focus==='Each note on the click.',`${L} Drill shows the step's focus`,tip&&tip.textContent); }
    const g=X.gp; ok(X.st.ex&&X.st.ex.ex==='tab'&&g&&g.tab&&g.keep&&g.keep.name==='highway-demo.gp5'&&!d.getElementById('hw').hidden&&g.bars.length===2&&g.loop.join()==='0,1'&&Math.abs(X.saved.gpSpeed-0.6)<1e-9&&d.querySelector('#exhead .tu-tab'),`${L} tab plays on the highway`,JSON.stringify([X.st.ex&&X.st.ex.ex,g&&g.name,g&&g.loop]));
    ok(X.gp.ev.map(e=>e.notes.map(n=>`${n.s}/${n.f}`).join('+')).join(' ')==='1/8 2/8 3/7 4/7 3/7 3/5 4/7'&&/Tab: Lick/.test(X.tuScreen().highway.file),`${L} the highway plays the tab's notes`,X.gp.ev.map(e=>e.notes.map(n=>`${n.s}/${n.f}`).join('+')).join(' '));
    { // a song loop proposed while a tab plays is checked against the song file, not the tab (log 2026-12-13)
      const lp={ex:'gploop',a:5,b:8,from:60,to:85,step:5,tempo_why:'t',why:'x'}, e=X.tuCheck({name:'x',items:[lp],claims:[]}).errs, its=X.tuItems({name:'x',items:[lp]});
      ok(!e.length&&its[0].set.file==='highway-demo.gp5'&&its[0].set.a===5,`${L} a song loop is checked against the song while a tab plays`,JSON.stringify([e,its[0].set])); }
    d.querySelector('[data-act=exnext]').click(); await wait(10);
    ok(X.st.ex&&X.st.ex.ex==='gploop'&&X.gp&&!X.gp.tab&&X.gp.name==='highway-demo.gp5'&&!d.getElementById('hw').hidden,`${L} the song comes back after the tab`,JSON.stringify([X.gp&&X.gp.name,X.st.ex&&X.st.ex.ex]));
    { // a proposal without its own words is sent back once, then shown anyway
      const k0=calls.length, bare={content:[{type:'text',text:'Rock between them.'},{type:'tool_use',id:'tg1',name:'propose_session',input:{name:'Two chords',items:[{ex:'prog',prog:'145',plan:'strum',rpat:'backbeat',bpm:50,tempo_why:'t',goal:70,why:'x'}],claims:[]}}],stop_reason:'tool_use'};
      replies.push(bare,{...bare,content:[bare.content[0],{...bare.content[1],id:'tg2'}]}); await X.tuSend('something simple, a new session'); await wait(20);
      const back=calls[k0+1]&&calls[k0+1].b.messages.at(-1).content[0];
      ok(calls.length===k0+2&&back&&back.is_error&&/how_to_use is missing/.test(back.content)&&/Item 1: give focus and move_on/.test(back.content)&&X.tu.prop&&!X.tu.prop.P.how_to_use,`${L} the session's words asked for once`,back&&back.content); }
    ok(!errs.length,`${L} tab errors`,errs.join(' | ')); w.close();
  }
  // a question about why a song works gets an explanation built from fretmap's theory facts, not a session (Evan, 2026-12-14)
  { const {dom,errs}=mk(true,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const calls=[], replies=[]; w.fetch=async(url,o)=>{calls.push(JSON.parse(o.body)); const r=replies.shift()||{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'}; return {ok:true,status:200,json:async()=>({usage:{input_tokens:1,output_tokens:1},...r})};};
    const sq=L=>L.map((n,i)=>({name:n,bar:i+1})), Th=X.tuTheoryOf({key:9,minor:false},sq(['A6','A','Aadd9','E','G♯m7','A','D','B7','E','C','G','A']),1,12), ch=n=>Th.chords.find(c=>c.chord===n);
    ok(Th.scale==='A B C♯ D E F♯ G♯'&&/^I: A .*home/.test(Th.keyChords[0])&&/^vii°: G♯dim/.test(Th.keyChords[6])&&ch('E').numeral==='V'&&ch('E').inKey&&/dominant/.test(ch('E').role),`theory: a major key's chords and numerals`,JSON.stringify(Th.keyChords));
    ok(!ch('G♯m7').inKey&&/^D♯ \(♯4/.test(ch('G♯m7').outsideTheKey)&&/^V of E \(V\), a secondary dominant: its 3rd, D♯, is a half step below E/.test(ch('B7').reading)&&/^borrowed from A minor/.test(ch('C').reading)&&ch('C').numeral==='♭III'&&/^borrowed from A minor/.test(ch('G').reading),`theory: chords from outside the key, each with its reading`,JSON.stringify([ch('G♯m7'),ch('B7').reading,ch('C')]));
    ok(/^A6, A, Aadd9: all built on A \(I\); A6 adds F♯ \(its 6\); A is the plain chord; Aadd9 adds B \(its 9\)$/.test((Th.oneChordWithColors||[])[0]||'')&&Th.changes.includes('Aadd9 → E (Iadd9 → V): the root moves down a 4th (or up a 5th); 2 notes shared (B, E)')&&/^I6 → I → Iadd9 → V → vii7/.test(Th.songOrderInNumerals),`theory: one chord with colors, root motion and shared notes`,JSON.stringify([Th.oneChordWithColors,Th.changes.slice(0,3)]));
    const Tm=X.tuTheoryOf({key:9,minor:true},sq(['Am','E','Am','D']),1,4), e=Tm.chords.find(c=>c.chord==='E');
    ok(/^V with the raised 7th \(G♯\), from harmonic minor/.test(e.reading)&&/the note that makes Dorian/.test(Tm.chords.find(c=>c.chord==='D').outsideTheKey)&&Tm.scale==='A B C D E F G',`theory: a minor key's V and Dorian IV`,JSON.stringify(Tm.chords));
    const J=X.tuJustAsking; ok(J("what's the theory behind why this song works")&&J('how does this progression work')&&J('explain the key')&&!J('why did you put these exercises together')&&!J('Yes, set that up as a session.')&&!J("I can't get the F chord, why?")&&!J('how do I play bar 5'),`a theory question is told from a request for practice`);
    const sys=X.tuSystem(); ok(/Questions about why and how/.test(sys)&&/practice_history "known"/.test(sys)&&!/If you don't call the tool, don't state such facts/.test(sys),`the prompt asks for an explanation first`);
    d.querySelector('[data-mode=drill]').click(); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); X.tuShow(true);
    const n0=Object.keys(X.LOG.routines||{}).length;
    const prop=id=>({type:'tool_use',id,name:'propose_session',input:{name:'Hear the harmony',how_to_use:'Play each step in order, a few minutes each, then go back to the song.',items:[{ex:'box',pattern:'updown',pos:-1,bpm:50,tempo_why:'t',goal:70,why:'The scale under the chords.',focus:'Land on the root.',move_on:'a clean run at the goal'}],claims:[]}});
    replies.push({content:[{type:'tool_use',id:'th1',name:'song_info',input:{what:'theory'}},{type:'tool_use',id:'th2',name:'practice_history',input:{what:'known'}},{type:'tool_use',id:'th3',name:'check_theory',input:{claims:[{kind:'chord',name:'F',frets:'133211'},{kind:'chord',name:'G',frets:'133211'}]}}],stop_reason:'tool_use'},
      {content:[{type:'text',text:'Saved you a session.'},prop('th4')],stop_reason:'tool_use'},
      {content:[{type:'text',text:'The song lives in A minor.\n1. Its scale is A B C D E F G.\n2. Am is i, F is ♭VI, G is ♭VII.\nWhich chord shares two notes with Am?\nOffer: a slow tour of Am, F and G.'}],stop_reason:'end_turn'});
    d.getElementById('tuIn').value="what's the theory behind why this song works"; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
    const res=calls[1]&&calls[1].messages.at(-1).content, r=id=>res&&res.find(x=>x.tool_use_id===id), j=id=>{try{return JSON.parse(r(id).content);}catch(e){return {};}};
    ok(calls[0]&&calls[0].tools.some(t=>t.name==='check_theory')&&/'theory'|"theory"|theory/.test(JSON.stringify(calls[0].tools.find(t=>t.name==='song_info').input_schema.properties.what.enum)),`the tutor has the theory tools`);
    ok(/^A minor/.test(j('th1').key)&&j('th1').songOrderInNumerals&&/^i/.test(j('th1').songOrderInNumerals)&&j('th1').chords.some(c=>c.chord==='F'&&c.numeral==='♭VI'),`song_info theory from the open file`,r('th1')&&r('th1').content.slice(0,300));
    ok(j('th2').drills&&j('th3').holds&&j('th3').holds.join()==='133211 spells F.'&&/isn't in G/.test(j('th3').wrong.join()),`practice_history known and check_theory answer`,[r('th2')&&r('th2').content,r('th3')&&r('th3').content].join(' | '));
    const gate=calls[2]&&calls[2].messages.at(-1).content[0];
    ok(calls.length===3&&gate&&gate.type==='tool_result'&&gate.is_error&&gate.tool_use_id==='th4'&&/asked to understand something, not for practice/.test(gate.content),`a session proposed for a theory question goes back unshown`,gate&&JSON.stringify(gate));
    ok(!d.querySelector('#tutor .tu-prop')&&Object.keys(X.LOG.routines||{}).length===n0&&!X.tu.prop&&!X.st.ex&&!/Saved to Exercises|Saved you a session/.test(d.getElementById('tutor').textContent),`a theory question saves and starts no session`,d.getElementById('tutor').textContent.slice(-400));
    ok(/Which chord shares two notes with Am\?/.test(d.getElementById('tutor').textContent)&&d.querySelector('#tutor [data-tu=offer]'),`the explanation shows, with the session only offered`);
    // twice in a row: still nothing shown or saved
    replies.push({content:[{type:'text',text:'Again.'},prop('th5')],stop_reason:'tool_use'},{content:[prop('th6')],stop_reason:'tool_use'});
    d.getElementById('tutor').querySelector('#tuIn').value='why does F go to G?'; click(d.querySelector('#tutor [data-tu=send]')); await wait(40);
    ok(!X.tu.prop&&Object.keys(X.LOG.routines||{}).length===n0&&X.tu.pending&&X.tu.pending.id==='th6'&&/not for practice/.test(X.tu.pending.out),`a second try is refused too`,JSON.stringify(X.tu.pending));
    // taking the offer: now a session may be proposed, and still waits for Accept
    // with no saved sessions there's nothing to update, so the proposal shows straight away
    const keepR=X.LOG.routines; X.LOG.routines={};
    replies.push({content:[{type:'text',text:'Here it is.'},prop('th7')],stop_reason:'tool_use'});
    X.st.tu.msgs.push({who:'ai',t:'Offer: a slow tour.'}); X.tuRender(); click(d.querySelector('#tutor [data-tu=offer]')); await wait(40);
    ok(X.tu.prop&&d.querySelector('#tutor .tu-prop')&&Object.keys(X.LOG.routines||{}).length===0,`Set it up proposes a session, shown for Accept and not saved yet`,d.getElementById('tutor').textContent.slice(-300));
    X.LOG.routines=keepR; X.tu.prop=null;
    // new or an update (Evan, 2026-12-17): with saved sessions, a proposal waits until the player says which
    { const W=X.tuScopeWords; ok(W('A new session')==='new'&&W('make a fresh session for bars 5-8')==='new'&&W('start over from scratch')==='new'&&W('Update Lick drills')==='edit'&&W('can you expand my session with a warm-up')==='edit'&&W('add it to the existing session')==='edit'&&W('the F to C change drags')===null&&W('Yes, set that up as a session.')===null,`new or update: read from the player's words`);
      ok(/check with the player whether they want a fresh session or to expand or update one/.test(X.tuSystem())&&/"Choice: /.test(X.tuSystem()),`new or update: the prompt says to ask, with Choice lines`);
      const r0={id:'rq1',name:'Lick drills',created:1,updated:5,from:'tutor',items:[{uid:'q1',ex:'box',set:{pattern:'updown',goal:70}}]}, r1={id:'rq2',name:'Old warm-up',created:1,updated:2,items:[{uid:'q2',ex:'box',set:{pattern:'updown',goal:60}}]};
      X.LOG.routines.rq1=r0; X.LOG.routines.rq2=r1; const nR=Object.keys(X.LOG.routines).length, k0=calls.length;
      replies.push({content:[{type:'text',text:'Here.'},prop('sc1')],stop_reason:'tool_use'},
        {content:[{type:'text',text:'A fresh session, or build on one you have?\nChoice: A new session\nChoice: Update Lick drills'}],stop_reason:'end_turn'});
      X.st.tu.msgs.push({who:'ai',t:'Offer: a slow tour.'}); X.tuRender(); click(d.querySelector('#tutor [data-tu=offer]')); await wait(40);
      const back=calls[k0+1]&&calls[k0+1].messages.at(-1).content[0];
      ok(back&&back.tool_use_id==='sc1'&&back.is_error&&/fresh session or to expand or update/.test(back.content)&&/"Lick drills" \(id rq1/.test(back.content)&&back.content.indexOf('Lick drills')<back.content.indexOf('Old warm-up'),`new or update: the proposal goes back unshown, with the saved sessions newest first`,back&&back.content);
      const chs=[...d.querySelectorAll('#tutor [data-tu=choice]')].map(b=>b.dataset.v);
      ok(!X.tu.prop&&!d.querySelector('#tutor .tu-prop')&&Object.keys(X.LOG.routines).length===nR&&chs.join('|')==='A new session|Update Lick drills'&&!/Choice:/.test(d.getElementById('tutor').textContent),`new or update: nothing shown or saved; the question's answers are buttons`,chs.join('|'));
      // picking Update: a proposal is sent back toward edit_session
      replies.push({content:[{type:'text',text:'Here.'},prop('sc2')],stop_reason:'tool_use'},{content:[{type:'text',text:'Changed.'}],stop_reason:'end_turn'});
      const k1=calls.length; click(d.querySelector('#tutor [data-tu=choice][data-v="Update Lick drills"]')); await wait(40);
      const back2=calls[k1+1]&&calls[k1+1].messages.at(-1).content[0];
      ok(calls[k1]&&JSON.stringify(calls[k1].messages.at(-1).content).includes('Update Lick drills')&&X.tu.scope==='edit'&&back2&&back2.tool_use_id==='sc2'&&/edit_session/.test(back2.content)&&!X.tu.prop,`new or update: Update sends the pick, and a new proposal goes back toward edit_session`,back2&&back2.content);
      ok(!d.querySelector('#tutor [data-tu=choice]'),`new or update: the buttons go once answered`);
      // picking A new session: the proposal shows for Accept
      replies.push({content:[{type:'text',text:'Here.'},prop('sc3')],stop_reason:'tool_use'});
      await X.tuSend('A new session'); await wait(40);
      ok(X.tu.prop&&X.tu.prop.id==='sc3'&&d.querySelector('#tutor .tu-prop')&&Object.keys(X.LOG.routines).length===nR,`new or update: after A new session the proposal shows`,d.getElementById('tutor').textContent.slice(-200));
      // said up front: no question
      X.tu.prop=null; X.tu.scope=null; replies.push({content:[{type:'text',text:'Here.'},prop('sc4')],stop_reason:'tool_use'});
      await X.tuSend('make me a new session for the verse'); await wait(40);
      ok(X.tu.prop&&X.tu.prop.id==='sc4',`new or update: a player who already said new isn't asked`);
      ok(!X.tuScopeGate()===!!X.tu.scope,`new or update: the answer holds until a session is saved`); }
    ok(!errs.length,'theory errors',errs.join(' | ')); w.close(); }
  // which song a session is for (Evan, 2026-12-17: the tutor's Box Elder exercises were filed under Transport Is Arranged)
  { const {dom,errs}=mk(true,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const R=await X.gpImport([{name:'highway-demo.gp5',buf:fx('highway-demo.gp5')},{name:'test-riff.gp4',buf:fx('test-riff.gp4')}]), A=R[0].song, B=R[1].song;
    X.LOG.skills[A].name='Box Elder'; X.LOG.skills[B].name='Transport Is Arranged'; d.querySelector('[data-mode=drill]').click(); X.tuShow(true);
    await X.gpOpenSong(A); await wait(20);
    const loop={ex:'gploop',a:1,b:2,from:60,to:85,step:5,tempo_why:'t',why:'x',focus:'x',move_on:'x'};
    ok(X.tuPropSong({items:[loop]})===A&&!X.tuPropSongErrs({name:'Box Elder: the riff',items:[loop]}).length,'song guard: a session is for the song open, and may name it');
    const e1=X.tuPropSongErrs({name:'Transport Is Arranged riff',items:[loop],newProgression:{name:'Transport verse',bars:[]}});
    ok(e1.length===1&&/names "Transport Is Arranged", but this session is for "Box Elder"/.test(e1[0]),'song guard: a name naming another song is refused',JSON.stringify(e1));
    { const pB={ex:'prog',prog:B,plan:'strum',rpat:'eighths',why:'x'};
      ok(X.tuPropSong({name:'x',items:[pB]})===B&&!X.tuPropSongErrs({name:'x',items:[pB]}).length&&/plays the chords of "Transport Is Arranged", but the song open is "Box Elder"/.test(X.tuPropSongErrs({name:'Box Elder warm-up',items:[pB]})[0]||''),'song guard: a session on another song\'s chords is for that song; one that also names the open song is refused'); }
    // the proposal keeps its song: Accept files it there even with another song open by then, and the card says which
    const P={name:'Riff steps',items:[loop],how_to_use:'x'}; X.st.tu.prop={P,items:X.tuItems(P),checks:[],id:'sg1',song:X.tuPropSong(P)}; X.st.tu.msgs.push({who:'prop'}); X.tuRender();
    ok(/For Box Elder/.test(d.querySelector('#tutor .tu-for')?.textContent||''),'song guard: the card shows the song',d.querySelector('#tutor .tu-prop')?.textContent.slice(0,200));
    await X.gpOpenSong(B); await wait(20); click(d.querySelector('#tutor [data-tu=accept]')); await wait(20);
    const r1=X.LOG.routines[X.saved.rid]; ok(r1&&r1.song===A&&r1.items[0].set.file==='highway-demo.gp5'&&/under Box Elder/.test(d.getElementById('tutor').textContent),'song guard: Accept files the session under the song it was made for',JSON.stringify(r1&&{song:r1.song,file:r1.items[0].set.file}));
    // update choices: with Box Elder open, Transport Is Arranged's sessions aren't offered
    X.LOG.routines.rT={id:'rT',name:'Transport Is Arranged chords',created:1,updated:9,song:B,items:[{uid:'t1',ex:'box',set:{pattern:'updown',goal:60}}]};
    await X.gpOpenSong(A); await wait(20); X.st.ex=null;
    ok(X.tuScopeList().every(r=>r.id!=='rT')&&X.tuScopeList().some(r=>r.id===r1.id),'song guard: only the open song\'s sessions are offered to update',X.tuScopeList().map(r=>r.name).join());
    // edit_session: material from the open song can't go into another song's session, nor a name for another song
    const run=input=>X.tuRunTool({name:'edit_session',input});
    let r=run({session:'rT',why:'x',ops:[{op:'add',ex:'gploop',fields:loop}]});
    ok(!r.done&&/This session is for "Transport Is Arranged", but the song open is "Box Elder"/.test(r.results[0].errors[0])&&X.LOG.routines.rT.items.length===1,'song guard: a Box Elder loop can\'t go into a Transport Is Arranged session',JSON.stringify(r).slice(0,300));
    r=run({session:'rT',why:'x',ops:[{op:'name',value:'Box Elder warm-up'}]});
    ok(!r.done&&/names "Box Elder", but this session is for "Transport Is Arranged"/.test(r.results[0].errors[0]),'song guard: renaming a session for another song is refused',JSON.stringify(r).slice(0,300));
    r=run({session:'rT',why:'x',ops:[{op:'set',item:1,field:'goal',value:65}]});
    X.tuRender(); ok(r.done&&X.LOG.routines.rT.items[0].set.goal===65&&/for Transport Is Arranged/.test(d.getElementById('tutor').textContent),'song guard: other changes still work, and the note names the session\'s song',JSON.stringify(r).slice(0,300));
    r=run({session:r1.id,why:'x',ops:[{op:'add',ex:'gploop',fields:{...loop,a:3,b:4}}]});
    ok(r.done&&X.LOG.routines[r1.id].items.length===2,'song guard: the open song\'s loop goes into its own session',JSON.stringify(r).slice(0,300));
    // a session for a song that isn't open (Evan, 2026-12-18: asked for Box Elder with Transport Is Arranged open): filed under the song
    // the name or the request names, unless a song loop plays the open file, and built and checked in that song's key
    await X.gpOpenSong(B); await wait(20); X.LOG.skills[A].key=9; X.LOG.skills[A].minor=false; X.F.mode=5; X.render();
    const pr={ex:'prog',prog:'145',plan:'strum',rpat:'eighths',bpm:50,tempo_why:'t',goal:60,why:'x',focus:'x',move_on:'x'};
    const Pb={name:'Box Elder: chords to first solo',how_to_use:'x',items:[pr]};
    const kb=X.tuPropCheck(Pb), bb=X.tuPropBuild(Pb);
    ok(X.tuPropSong(Pb)===A&&!kb.errs.length&&/builds and checks it in that song's key, A major/.test(kb.checks[0]||'')&&bb.song===A&&bb.items[0].set.key===9&&bb.items[0].set.mode===0,'song guard: a Box Elder session with Transport Is Arranged open is for Box Elder, in A major',JSON.stringify([kb.errs,kb.checks[0],bb.items[0].set]));
    X.st.tu.prop={P:Pb,...bb,checks:kb.checks,id:'sg2'}; X.st.tu.msgs.push({who:'prop'}); X.tuRender();
    ok(/For Box Elder, in A major \(not Transport Is Arranged, the song open\)/.test(d.querySelector('#tutor .tu-for')?.textContent||''),'song guard: the card says which song, its key, and that it isn\'t the open one',d.querySelector('#tutor .tu-for')?.textContent);
    click(d.querySelector('#tutor [data-tu=accept]')); await wait(20); const r2=X.LOG.routines[X.saved.rid];
    ok(r2&&r2.song===A&&r2.items[0].set.key===9&&r2.items[0].set.mode===0,'song guard: accepted, it\'s filed under Box Elder in A major',JSON.stringify(r2&&{song:r2.song,set:r2.items[0].set}));
    X.st.tu.ask='i liked the box elder-focused approach, build up to a solo over it';
    ok(X.tuPropSong({name:'Chords to first solo',items:[pr]})===A,'song guard: a name with no song takes the song the player asked about');
    X.st.tu.ask='Yes, set that up as a session.'; X.st.tu.msgs.push({who:'me',t:'what about box elder?'},{who:'me',t:'Yes, set that up as a session.'});
    ok(X.tuPropSong({name:'Chords',items:[pr]})===A,'song guard: after Set it up, the request before it counts');
    X.st.tu.ask='something for this one';
    ok(X.tuPropSong({name:'Chords',items:[pr]})===B&&X.tuPropSong({name:'Box Elder loop',items:[loop]})===B&&X.tuPropSongErrs({name:'Box Elder loop',items:[loop]}).length===1,'song guard: no song named, or a song loop of the open file: the open song (and a loop named for another song is refused)');
    // song sessions use the song's key (Evan's log, 2026-12-18): a top bar on another tonic or 3rd is replaced, a mode on the song's own
    // root is kept; chords outside the key are warned about; sessions saved in another key are moved to the song's, with Undo
    X.F.key=9; X.F.fam='major'; X.F.mode=5; X.render();
    ok(JSON.stringify(X.tuSongKeySet(A))==='{"key":9,"fam":"major","mode":0}','song key: Box Elder (A major) with A minor at the top is built in A major');
    X.F.mode=0; X.render(); ok(X.tuSongKeySet(A)===null,'song key: with A major at the top nothing changes');
    X.LOG.skills[B].key=4; X.LOG.skills[B].minor=false; X.LOG.skills[B].keyBy='you'; X.F.key=4; X.F.mode=4; X.render();
    ok(X.tuSongKeySet(B)===null&&X.tuKeyFits({key:4,fam:'pent',mode:0},{key:4,minor:false})&&!X.tuKeyFits({key:4,fam:'pent',mode:1},{key:4,minor:false}),'song key: E Mixolydian or E major pentatonic on an E major song is kept');
    const ow=X.tuOutKey([{name:'D',frets:'xx0232'},{name:'Am',frets:'x02210'}],{key:9,fam:'major',mode:5});
    ok(/^Outside A minor: D \(chord 1\) has F♯\. /.test(ow),'song key: a chord outside the key is warned about',ow);
    { const kd=X.tuPropCheck({name:'Box Elder chords',how_to_use:'x',newProgression:{name:'Verse',bars:[{name:'A',frets:'x02220'},{name:'E',frets:'022100'},{name:'D',frets:'xx0232'}]},items:[{ex:'prog',prog:'new',plan:'strum',rpat:'eighths',bpm:50,tempo_why:'t',goal:60,why:'x',focus:'x',move_on:'x'}],claims:[]});
      ok(!kd.checks.some(c=>/Outside/.test(c))&&/in that song's key, A major, not the E Mixolydian/.test(kd.checks[0]||''),'song key: Box Elder\'s A, E and D are in A major, and the check says which key',JSON.stringify(kd).slice(0,400)); }
    const rk={id:'rK',name:'Box Elder: chords to first solo',created:1,updated:1,song:A,items:[{uid:'k1',ex:'prog',set:{key:4,fam:'major',mode:4,prog:'145',plan:'line',pattern:'g3',pos:4,goal:66}},{uid:'k2',ex:'gploop',set:{file:'highway-demo.gp5',a:1,b:2,from:60,to:85,step:5,now:60}}]};
    X.LOG.routines.rK=rk; const moved=X.tuRekeyAll(), s1=X.LOG.routines.rK.items[0].set;
    ok(moved.includes('Box Elder: chords to first solo')&&s1.key===9&&s1.mode===0&&s1.fam==='major'&&Number.isInteger(s1.pos)&&X.LOG.routines.rK.rekey.from==='E Mixolydian'&&X.LOG.routines.rK.rekey.to==='A major'&&!('key' in X.LOG.routines.rK.items[1].set),'song key: a Box Elder session saved in E Mixolydian moves to A major',JSON.stringify([moved,s1,X.LOG.routines.rK.rekey]));
    X.saved.rid='rK'; d.querySelector('[data-mode=practice]').click(); await wait(20);
    ok(/Moved to A major, Box Elder’s key \(it was saved in E Mixolydian\)/.test(d.querySelector('.exopen')?.textContent||'')&&/Moved to their song’s key: Box Elder: chords to first solo \(E Mixolydian → A major\)/.test(d.querySelector('.exsess')?.textContent||''),'song key: Exercises shows the move',d.querySelector('.exopen')?.textContent.slice(0,300));
    click(d.querySelector('[data-act=exrekeyundo]')); await wait(10); const s2=X.LOG.routines.rK.items[0].set;
    ok(s2.key===4&&s2.mode===4&&s2.pos===4&&!/Moved to/.test(d.querySelector('.exopen')?.textContent||'')&&!X.tuRekeyAll().length&&X.LOG.routines.rK.items[0].set.key===4,'song key: Undo puts it back, and it stays as the player left it',JSON.stringify(s2));
    ok(!errs.length,'song guard errors',errs.join(' | ')); w.close(); }
  // deleting: a song (asked first; its Guitar Pro file goes too; the focus leaves it), and a session step (with Undo)
  for(const wide of [true,false]){
    const L=wide?'wide':'phone', {dom,errs}=mk(wide), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const click=el=>{if(!el){fail('missing',new Error().stack.split('\n')[2].trim()); return;} el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
    const fb=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return {name:f,buf:b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};};
    const keep=X.addSong('Keep me','Band','',0,0,'pop','G, C, D',{}), id=X.addSong('Delete me','Band','',7,0,'pop','G, Em, C, D',{});
    const R=await X.gpImport([fb('test-riff.gp3')]); const gid=R[0].song, fid=X.LOG.skills[gid].gp.id;
    X.saved.fsong=id; click(d.querySelector('[data-fm=song]')); click(d.querySelector('[data-mode=songs]')); const open=()=>click(d.querySelector(`.sl-b[data-id="${id}"]`)); open();
    ok(X.saved.fmode==='song'&&X.saved.fsong===id,`${L} focus on the song`,X.saved.fsong);
    click(d.querySelector(`[data-act=songdel][data-id="${id}"]`)); ok(d.querySelector('.song-ed [role=alertdialog]')&&!X.LOG.skills[id].gone,`${L} song delete asks`);
    click(d.querySelector('[data-act=songdelno]')); ok(!d.querySelector('.song-ed [role=alertdialog]')&&!X.LOG.skills[id].gone,`${L} song delete cancel`);
    open(); ok(X.st.song===id,`${L} song open`,X.st.song); click(d.querySelector(`[data-act=songdel][data-id="${id}"]`)); click(d.querySelector('[data-act=songdelyes]'));
    const rows=()=>[...d.querySelectorAll('#slRows tr')].map(r=>r.textContent).join(' | ');
    ok(X.LOG.skills[id].gone&&!X.LOG.skills[id].chords&&!/Delete me/.test(rows())&&/Keep me/.test(rows())&&X.saved.fmode!=='song',`${L} song deleted`,[rows(),X.saved.fmode]);
    ok(X.addSong('Delete me','Band','',0,0,'pop','',{})===id&&!X.LOG.skills[id].gone&&!X.LOG.skills[id].chords,`${L} a deleted song comes back fresh`,JSON.stringify(X.LOG.skills[id]));
    click(d.querySelector(`.sl-b[data-id="${gid}"]`)); await wait(20); click(d.querySelector(`[data-act=songdel][data-id="${gid}"]`));
    ok(/Guitar Pro file/.test(d.querySelector('.song-ed [role=alertdialog]')?.textContent||''),`${L} song delete names its file`);
    click(d.querySelector('[data-act=songdelyes]')); await wait(40);
    ok(X.LOG.skills[gid].gone&&!(await X.gpDbList()).some(f=>f.id===fid),`${L} song's file removed`);
    { // Drill this part: a song part's own chords, order, repeats, shapes and strum pattern in Drill; Practice is the whole song
      const sid=X.addSong('Parts song','Band','',9,0,'pop','',{});
      X.saveParts(sid,[{name:'Pre-chorus',text:'(C/E, C5) x2, (E7sus4) x2, (A) x2',strum:{pat:'tresillo',swing:false}},{name:'Chorus',text:'(A7sus4, A7sus4/E, A, A) x2, (A5) x4'},{name:'Verses',text:'([G5 . D5 G5], A) x4'},{name:'Bridge',text:''}]);
      X.LOG.skills[sid].voicings={'C/E':'032010','C5':'x3x013'};
      click(d.querySelector('[data-mode=songs]')); click(d.querySelector(`.sl-b[data-id="${sid}"]`));
      const btns=[...d.querySelectorAll(`[data-act=songplay][data-part]`)];
      ok(btns.length===3&&btns.every(x=>x.dataset.tip),`${L} a Drill this part button on each part with chords`,btns.length);
      const names=()=>X.cur.prog.map(p=>p.ch.name).join(), drill=k=>{click(d.querySelector('[data-mode=songs]')); click(d.querySelector(`.sl-b[data-id="${sid}"]`)); click(d.querySelector(`[data-act=songplay][data-part="${k}"]`));};
      drill(0);
      ok(X.st.mode==='drill'&&X.D.prog===sid&&X.D.line==='prog'&&names()==='C/E,C5,C/E,C5,E7sus4,E7sus4,A,A',`${L} Drill this part plays the part's chords in order`,[X.st.mode,X.D.prog,names()]);
      ok(X.cur.prog[0].voicing.frets.join()===[0,3,2,0,1,0].join()&&X.cur.prog[1].voicing.frets.join()===[null,3,null,0,1,3].join(),`${L} the part keeps the song's shapes`,X.cur.prog.slice(0,2).map(p=>p.voicing.frets));
      ok(X.D.plan==='strum'&&X.R.pat==='quarters'&&X.LOG.skills[sid].parts[0].strum.pat==='tresillo'&&!X.LOG.skills[sid].strum,`${L} Drill: a strum a beat, the song's patterns kept`,[X.D.plan,X.R.pat,JSON.stringify(X.LOG.skills[sid].parts[0].strum),JSON.stringify(X.LOG.skills[sid].strum)]);
      ok(/Pre-chorus/.test(d.querySelector('#panel')?.textContent+d.body.textContent),`${L} Drill names the part`);
      drill(1); ok(names()==='A7sus4,A7sus4/E,A,A,A7sus4,A7sus4/E,A,A,A5,A5,A5,A5',`${L} the chorus with its repeats`,names());
      ok(X.R.pat==='quarters',`${L} Drill on a part without its own pattern`,X.R.pat);
      drill(2); ok(X.cur.nbars===8&&names()==='G5,D5,G5,A,G5,D5,G5,A,G5,D5,G5,A,G5,D5,G5,A',`${L} a part with shared bars`,[X.cur.nbars,names()]);
      click(d.querySelector('[data-mode=songs]')); click(d.querySelector(`.sl-b[data-id="${sid}"]`)); click(d.querySelector(`[data-act=songplay][data-id="${sid}"]:not([data-part])`));
      ok(X.cur.nbars===8&&names().startsWith('G5,D5'),`${L} Practice keeps the part picked last`,[X.cur.nbars,names()]);
      // a Guitar Pro song: Drill this part opens the file looped on the part's bars
      const G=(await X.gpImport([fb('highway-demo.gp5')]))[0].song, gp=G&&X.LOG.skills[G];
      const openG=async()=>{click(d.querySelector('[data-mode=songs]')); click(d.querySelector(`.sl-b[data-id="${G}"]`)); X.gpFilesLoad(); await wait(40); X.st.songPane=null; click(d.querySelector(`.sl-b[data-id="${G}"]`));};
      const k=gp.parts.length-1; await openG(); click(d.querySelector(`[data-act=spmenu][data-part="${k}"]`));
      ok([...d.querySelectorAll('.sbmenu .mi')].map(x=>x.textContent+(x.disabled?'-off':'')).join()==='Song,Drill',`${L} the part's menu: Song, Drill`,d.querySelector('.sbmenu')?.textContent);
      click(d.querySelector(`.sbmenu [data-how=song]`)); await wait(60);
      const F=X.gp&&X.gpPartBars(X.gp.song), lp=X.gp&&X.gp.loop;
      ok(F&&F.length===gp.parts.length&&lp&&lp[0]===F[k].a&&lp[1]===F[k].b&&X.st.mode==='drill',`${L} Drill this part opens the file on the part's bars`,[gp.parts.map(p=>p.name),F,lp]);
      if(F&&F.length>1) ok(X.gp.bars[lp[0]].marker===gp.parts[k].name,`${L} the loop starts at the part's section`,X.gp.bars[lp[0]].marker);
      X.gpClose(); const orig=gp.parts.map(p=>({...p})); X.saveParts(G,gp.parts.map(p=>({...p,name:'Renamed'}))); await openG(); click(d.querySelector(`[data-act=spmenu][data-part="${k}"]`)); click(d.querySelector(`.sbmenu [data-how=song]`)); await wait(60);
      ok(!(X.gp&&!X.gp.off&&X.gp.song)&&X.D.prog===G&&X.cur.prog&&X.cur.prog.length,`${L} no matching section: the part's chords`,[X.D.prog,X.gp&&X.gp.name]);
      X.saveParts(G,orig); await openG(); click(d.querySelector(`[data-act=spmenu][data-part="${k}"]`)); click(d.querySelector(`.sbmenu [data-how=song]`)); await wait(60); ok(X.gp&&!X.gp.off&&X.gp.loop,`${L} Song again`);
      await openG(); click(d.querySelector(`[data-act=spmenu][data-part="${k}"]`)); click(d.querySelector(`.sbmenu [data-how=drill]`)); await wait(20);
      ok(!X.gp||X.gp.off||!X.gp.song?X.D.prog===G&&X.R.pat==='quarters'&&X.st.mode==='drill':false,`${L} the part's Drill on a Guitar Pro song`,[X.D.prog,X.R.pat,X.gp&&X.gp.name]);
      ok(!errs.length,`${L} Drill this part errors`,errs.join(' | '));
    }
    // a session step: removed in Edit, then Undo puts it back in its place
    click(d.querySelector('[data-mode=practice]')); X.LOG.routines={}; click(d.querySelector('[data-act=exnew]'));
    click(d.querySelector('[data-act=exdone]')); for(let k=0;k<3;k++){click(d.querySelector('[data-act=pmenu][data-m=exqa]')); click(d.querySelectorAll('[data-act=exadd]')[k]);}
    let r=X.openRoutine(); ok(r&&r.items.length===3,`${L} session made`,r&&r.items.length); const ids=r.items.map(x=>x.uid);
    click(d.querySelector('[data-act=exedit]')); click(d.querySelector('[data-act=exdel][data-i="1"]'));
    ok(r.items.length===2&&d.querySelector('[data-act=exundo]'),`${L} step removed, Undo shown`);
    click(d.querySelector('[data-act=exundo]')); ok(r.items.map(x=>x.uid).join()===ids.join()&&!d.querySelector('[data-act=exundo]'),`${L} Undo puts the step back`,r.items.map(x=>x.uid));
    { // outside Edit: a ✕ on every step and a red trashcan in the session header, each with Undo (Evan, 2026-12-18)
      click(d.querySelector('[data-act=exdone]'));
      ok(!X.st.exEdit&&d.querySelectorAll('.exi [data-act=exdel]').length===3,`${L} every step has a ✕ outside Edit`,d.querySelectorAll('.exi [data-act=exdel]').length);
      click(d.querySelector('.exi [data-act=exdel][data-i="2"]')); ok(r.items.length===2&&!X.st.exEdit&&d.querySelector('[data-act=exundo]'),`${L} ✕ outside Edit removes the step, Undo shown`);
      click(d.querySelector('[data-act=exundo]')); ok(r.items.map(x=>x.uid).join()===ids.join(),`${L} its Undo puts it back`,r.items.map(x=>x.uid));
      const tr=d.querySelector('.exs-head [data-act=exrm].extrash'); ok(tr&&tr.querySelector('svg')&&tr.nextElementSibling?.classList.contains('exqa-w'),`${L} red trashcan in the session header`);
      click(tr); ok(d.querySelector('.exconfirm [data-act=exrmyes]')&&!r.gone,`${L} trashcan asks first`);
      click(d.querySelector('[data-act=exrmno]')); ok(!d.querySelector('.exconfirm')&&!r.gone,`${L} Cancel keeps the session`);
      click(d.querySelector('.exs-head [data-act=exrm]')); click(d.querySelector('[data-act=exrmyes]'));
      ok(X.LOG.routines[r.id].gone&&!X.routines().some(x=>x.id===r.id)&&/Deleted/.test(d.querySelector('.exundo')?.textContent||''),`${L} trashcan deletes the session, Undo shown`);
      click(d.querySelector('[data-act=exrmundo]')); const back=X.LOG.routines[r.id];
      ok(back&&!back.gone&&back.items.map(x=>x.uid).join()===ids.join()&&X.openRoutine().id===r.id&&!d.querySelector('[data-act=exrmundo]'),`${L} Undo brings the session back with its steps`);
      r=back; click(d.querySelector('[data-act=exedit]'));
    }
    { // the page: sessions by song, pick up where you stopped, this session's practice, steps named by their own progression
      const fire=(el,type)=>el.dispatchEvent(new w.Event(type,{bubbles:true})), redraw=()=>{click(d.querySelector('[data-mode=drill]')); click(d.querySelector('[data-mode=practice]'));};
      const nm=d.querySelector('#exName'); nm.value='Keep me: the chords'; fire(nm,'change');
      X.LOG.progs=X.LOG.progs||{}; X.LOG.progs['mine-test']={id:'mine-test',name:'Keep me changes',key:7,created:1,updated:1,bars:[{name:'G',frets:'320003'},{name:'C',frets:'x32010'}]};
      r.items.push({uid:'ptest',ex:'prog',set:{prog:'mine-test'},tip:{kind:'chords',focus:'Keep the strum going.',moveOn:'it is clean at the goal'}});
      click(d.querySelector('[data-act=exdone]')); X.LOG.runs[r.id]={at:1,done:[],t:Date.now()};
      X.LOG.sessions.push({start:Date.now(),end:Date.now(),entries:[{id:'etest',skill:'prog:x',t:Date.now(),secs:300,bpm:[60,64],rid:r.id,uid:'ptest',grade:'mostly'}]});
      redraw(); const txt=d.querySelector('.expage').textContent;
      const grp=[...d.querySelectorAll('.exgroups>.fold')].find(f=>/Keep me/.test(f.querySelector('summary').textContent));
      ok(grp&&grp.open&&/The chords/.test(grp.textContent),`${L} page: session filed under its song`,grp&&grp.textContent);
      ok(!d.querySelector('.expick')&&/Resume at 2/.test(d.querySelector('.exs-head')?.textContent||''),`${L} page: the open session resumes from its header`);
      { const o=X.LOG.routines.zz={id:'zz',name:'Other',created:1,updated:1,items:[{uid:'q1',ex:'box',set:{}}]}; X.saved.rid='zz'; redraw();
        ok(/Resume at 2/.test(d.querySelector('.expick')?.textContent||'')&&/Keep me: the chords/.test(d.querySelector('.expick').textContent),`${L} page: pick up where you stopped`,d.querySelector('.expick')?.textContent);
        click(d.querySelector('[data-act=expick]')); ok(X.st.ex&&X.st.ex.rid===r.id&&X.st.ex.uid===r.items[1].uid,`${L} page: pick up opens the step`); delete X.LOG.routines.zz; X.saved.rid=r.id; redraw(); }
      ok(/Keep me changes/.test(txt)&&!/mine-test/.test(txt)&&/Focus: Keep the strum going/.test(txt)&&d.querySelector('.exi .exkind')?.textContent==='Chords',`${L} page: step named by its progression, with its kind and focus`,txt.slice(0,400));
      ok(/Keep me changes/.test(d.querySelector('.exrun')?.textContent||'')&&/5 min · 60→64 bpm · Mostly/.test(d.querySelector('.exrun').textContent),`${L} page: this session's practice`,d.querySelector('.exrun')?.textContent);
      { // the library is a quick add: a + beside Edit, a dropdown with Try / + Add, closing after an add (Evan, 2026-12-17)
        const qa=()=>d.querySelector('.exs-head [data-act=pmenu][data-m=exqa]'), menu=()=>d.querySelector('.exqa-m');
        ok(!d.querySelector('.exlib .fold,.exlib .extile')&&qa()&&qa().nextElementSibling===null&&qa().parentElement.nextElementSibling?.dataset.act==='exedit'&&!menu(),`${L} page: + quick add sits right before Edit, no library at the foot`);
        click(qa()); const m=menu(), t=m?m.textContent:'';
        ok(m&&/Starting points/.test(t)&&/Yours/.test(t)&&/Ear/.test(t)&&m.querySelector('[data-act=exbuild]')&&m.querySelectorAll('[data-act=extry]').length>=6&&m.querySelectorAll('[data-act=exadd]').length===m.querySelectorAll('[data-act=extry]').length&&qa().getAttribute('aria-expanded')==='true',`${L} page: + opens every exercise with Try / + Add and Build`,t.slice(0,200));
        ok(/In this session/.test(m.querySelector('[data-ex=prog]')?.textContent||'')&&/\+ Again/.test(m.querySelector('[data-ex=prog] [data-act=exadd]').textContent),`${L} page: quick add marks what's in the session`);
        d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); ok(!menu(),`${L} page: Esc closes the quick add`);
        const n=r.items.length; click(qa()); click(menu().querySelector('[data-act=exadd][data-ex=tones]'));
        ok(r.items.length===n+1&&r.items[n].ex==='tones'&&!menu(),`${L} page: + Add adds to the end and closes`,r.items.map(x=>x.ex));
        r.items.pop(); redraw();
        click(d.querySelector('[data-act=exedit]')); ok(d.querySelector('.exs-head [data-act=pmenu][data-m=exqa]'),`${L} page: quick add in Edit too`); click(d.querySelector('[data-act=exdone]'));
      }
      click(d.querySelector('[data-act=exedit]')); const sg=d.querySelector('#exSong'); sg.value=''; fire(sg,'change'); click(d.querySelector('[data-act=exdone]'));
      ok([...d.querySelectorAll('.exgroups>.fold summary')].some(s=>/Not tied to a song/.test(s.textContent))&&r.song==='',`${L} page: Edit sets no song`);
      const fd=d.querySelector('#exFind'); fd.value='nothing like it'; fire(fd,'input'); ok(/No session matches/.test(d.querySelector('#exGroups').textContent),`${L} page: search`);
      fd.value=''; fire(fd,'input');
    }
    ok(!errs.length,`${L} delete errors`,errs.join(' | ')); w.close();
  }
  // Select on the highway (Evan, 2026-12-14): drag to pick beats, loop them (whole bars or part of a bar), ask the tutor about them
  for(const wide of [true,false]){
    const L=wide?'wide':'phone', {dom,errs}=mk(wide,null,{'fret-claude-key':'sk-ant-test'}), w=dom.window, d=w.document; await wait(60); const X=w.__fretDebug;
    const fx=f=>{const b=require('fs').readFileSync(require('path').join(__dirname,'fixtures',f)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
    const calls=[]; w.fetch=async(url,o)=>{calls.push(JSON.parse(o.body)); return {ok:true,status:200,json:async()=>({usage:{input_tokens:1,output_tokens:1},content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'})};};
    const click=el=>el&&el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
    d.querySelector('[data-mode=drill]').click(); X.gpOpenFile(fx('highway-demo.gp5'),'highway-demo.gp5'); const g=X.gp, hw=d.getElementById('hw');
    const v=X.gpGeom(900), xOf=q=>v.NOW+(q-g.cur)*v.PX, ptr=(type,q)=>hw.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX:xOf(q),clientY:80,button:0}));
    const drag=(q0,q1)=>{ptr('pointerdown',q0); ptr('pointermove',(q0+q1)/2); ptr('pointermove',q1); ptr('pointerup',q1);};
    const sb=()=>d.querySelector('#hwh [data-act=gpselon]');
    ok(sb()&&sb().getAttribute('aria-pressed')==='false'&&!d.getElementById('gpSelChip'),`${L} select: the switch is over the highway, off`);
    // off: a drag scrubs as before
    {const c0=g.cur=0; drag(2,1); ok(!g.sel&&g.cur>c0,`${L} select off: a drag scrubs`,g.cur); g.cur=0; X.render();}
    click(sb()); ok(X.st.gpSelOn&&sb().getAttribute('aria-pressed')==='true'&&hw.classList.contains('sel')&&/Drag across the beats/.test(d.getElementById('hwh').textContent),`${L} select on`);
    const B=g.bars; drag(B[1].q0+2.3,B[2].q0+1.4); // from inside beat 3 of bar 2 to inside beat 2 of bar 3
    ok(g.sel&&Math.abs(g.sel.a-(B[1].q0+2))<1e-9&&Math.abs(g.sel.b-(B[2].q0+2))<1e-9&&g.cur===0,`${L} select: a drag picks whole beats and doesn't move the song`,JSON.stringify(g.sel));
    ok(/bar 2 beat 3 to bar 3 beat 2/.test(d.getElementById('gpSelChip')?.textContent||''),`${L} select: the chip names the beats`,d.getElementById('gpSelChip')?.textContent);
    drag(B[2].q0+1.4,B[1].q0+2.3); ok(Math.abs(g.sel.a-(B[1].q0+2))<1e-9&&Math.abs(g.sel.b-(B[2].q0+2))<1e-9,`${L} select: dragging backwards picks the same beats`);
    click(d.querySelector('#gpSelChip [data-act=gpselloop]'));
    ok(g.loop&&g.loop.join()==='1,2'&&Math.abs(X.gpStart()-(B[1].q0+2))<1e-9&&Math.abs(X.gpEnd()-(B[2].q0+2))<1e-9&&Math.abs(g.cur-X.gpStart())<1e-9&&/Looping bar 2 beat 3 to bar 3 beat 2/.test(d.getElementById('gpLoopChip')?.textContent||''),`${L} loop this: part of a bar loops on its beats`,JSON.stringify([g.loop,X.gpLQ(),d.getElementById('gpLoopChip')?.textContent]));
    ok(/bar 2 beat 3 to bar 3 beat 2 \(part of a bar/.test(X.tuScreen().highway.loop)&&/selected: bar 2 beat 3/.test(X.tuScreen().highway.select),`${L} loop this: the tutor's screen says so`,X.tuScreen().highway.loop);
    if(wide){ // it plays: the lap wraps at the selection's end back to its start
      click(d.querySelector('[data-act=play]')); w.clearInterval(g.timer); let lo=1e9, hi=-1;
      const stop=w.__now+14; while(w.__now<stop){w.__now+=0.02; X.gpSchedule(); X.gpFrame(); if(w.__now>X.gp.lap.t0){lo=Math.min(lo,g.cur); hi=Math.max(hi,g.cur);}}
      ok(lo>=B[1].q0+2-1e-6&&hi<=B[2].q0+2+1e-6&&hi-lo>1.5,`${L} loop this: playback stays inside the beats`,JSON.stringify([lo,hi])); click(d.querySelector('[data-act=play]'));
      X.gpKeepPlace(); const pl=JSON.parse(w.localStorage.getItem('fret-gp-place-v1')||'{}'); ok(pl.lq&&Math.abs(pl.lq[0]-(B[1].q0+2))<1e-6,`${L} loop this: the place keeps the beats`,JSON.stringify(pl.lq)); }
    // a click picks one beat; whole bars loop as bars
    ptr('pointerdown',B[3].q0+3.5); ptr('pointerup',B[3].q0+3.5);
    ok(g.sel&&Math.abs(g.sel.b-g.sel.a-1)<1e-9&&/bar 4, beat 4/.test(d.getElementById('gpSelChip').textContent),`${L} select: a click picks one beat`,d.getElementById('gpSelChip')?.textContent);
    drag(B[8].q0+0.2,B[9].q0+3.9); ok(/bars 5–6/.test(d.getElementById('gpSelChip').textContent),`${L} select: whole bars`,d.getElementById('gpSelChip')?.textContent);
    click(d.querySelector('#gpSelChip [data-act=gpselloop]')); ok(g.loop.join()==='8,9'&&!X.gpLQ().some((q,i)=>Math.abs(q-[B[8].q0,B[9].q1][i])>1e-9)&&/Looping bars 5–6/.test(d.getElementById('gpLoopChip').textContent),`${L} loop this: whole bars are a bar loop`,d.getElementById('gpLoopChip')?.textContent);
    X.gpLoopPart(1); ok(g.loop.join()==='8,11'&&Math.abs(X.gpStart()-B[8].q0)<1e-9,`${L} another loop drops the beat range`);
    // ask the tutor: a Selection pill with those beats' notes
    drag(B[8].q0+2.5,B[9].q0+0.5); click(d.querySelector('#gpSelChip [data-act=gpselask]'));
    const T=d.getElementById('tutor'), seg=T.querySelector('.tu-seg[data-p=sel]');
    ok(!T.hidden&&seg&&/Selection/.test(seg.textContent)&&/bar 5 beat 3 to bar 6 beat 1/.test(seg.textContent),`${L} ask the tutor: a Selection pill`,T.querySelector('.tu-tags')?.textContent);
    let k=X.tuCtxSend(); const S=k.c.selection, nk=S&&Object.keys(S.notes);
    ok(S&&nk.length===2&&nk[0]==='bar 5, beats 3–4'&&nk[1]==='bar 6, beat 1'&&/^4\/4: 3 = /.test(S.notes[nk[0]])&&!/(^|\| )1 = /.test(S.notes[nk[0]])&&/^4\/4: 1 = /.test(S.notes[nk[1]])&&!/ 2 = /.test(S.notes[nk[1]])&&/\{\d,\d+\}/.test(S.notes[nk[0]])&&S.chordsOverIt&&S.chordsOverIt!=='no chord named here',`${L} ask the tutor: exactly those beats, with counts, frets and chords`,JSON.stringify(S));
    d.getElementById('tuIn').value='what scale is this?'; click(T.querySelector('[data-tu=send]')); await wait(40);
    const sent=(calls.at(-1)?.messages.at(-1).content||[]).map(x=>x.text||'').join('\n');
    ok(/"selection":/.test(sent)&&/bar 5, beats 3–4/.test(sent)&&/picked exactly these beats/.test(sent),`${L} ask the tutor: the selection is sent`,sent.slice(0,300));
    click(T.querySelector('[data-tu=cx][data-id=sel][data-v=off]')); k=X.tuCtxSend(); ok(!k.c.selection&&/the selection/.test(k.c.notSent),`${L} ask the tutor: ✕ takes the selection out`,k.c.notSent);
    click(d.querySelector('#gpSelChip [data-act=gpselx]')); ok(!g.sel&&!d.getElementById('gpSelChip'),`${L} select: ✕ clears it`);
    click(sb()); ok(!X.st.gpSelOn&&!hw.classList.contains('sel'),`${L} select off again`);
    {g.cur=B[2].q0; X.render(); const c0=g.cur; drag(B[2].q0+2,B[2].q0+1); ok(!g.sel&&g.cur!==c0,`${L} select off: dragging scrubs again`);}
    ok(!errs.length,`${L} select errors`,errs.join(' | ')); w.close();
  }
  console.log('smoke checks done, bad',bad); process.exit(bad?1:0);
})();
