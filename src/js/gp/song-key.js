// 2. Chords: the chords the chord guitar plays (as the chord lane names them from the notes), counted by how many bars
//    each lasts; the share that belongs to a key is added. A key none of the chords belong to loses.
// 3. Home note (it decides between a major key and its relative minor, which share their notes): the bass of the first
//    downbeat, the last chord's root, the root of the chord held longest, and the note most returned to.
// 4. The gap between the best key and the next gives how sure: sure, fairly sure, not sure.
const KK_MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88], KK_MIN=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const KEY_MAJ_N=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'], KEY_MIN_N=['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B']; // fewest sharps or flats
const keyText=(k,m)=>`${(m?KEY_MIN_N:KEY_MAJ_N)[k]} ${m?'minor':'major'}`;
const KEY_SURE=.3, KEY_FAIR=.12, KEY_SEC_GAP=.25; // score gaps: sure, fairly sure; a section's key must beat the song's by KEY_SEC_GAP to count as a change
function keyFits(c,k,m){ // a chord belongs to a key when all its notes are in the scale; in minor the V and vii° may take the raised 7th
  const rel=c.pcs.map(p=>((p-k)%12+12)%12);
  if(rel.every(r=>(m?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).includes(r))) return true;
  const d=((c.root-k)%12+12)%12; return !!m&&(d===7||d===11)&&rel.every(r=>(d===7?[7,11,2,5]:[11,2,5,8]).includes(r)); // V or V7, vii° or vii°7 of the harmonic minor: not G+ in C minor, whose D♯ isn't the key's E♭
}
function keyPearson(x,y){ const n=x.length, mx=x.reduce((a,b)=>a+b,0)/n, my=y.reduce((a,b)=>a+b,0)/n; let s=0, sx=0, sy=0;
  for(let i=0;i<n;i++){const a=x[i]-mx, b=y[i]-my; s+=a*b; sx+=a*a; sy+=b*b;} return sx&&sy?s/Math.sqrt(sx*sy):0; }
function keyRank(D,ks=0){ // D: {notes:[{pc, w, down}], chords:[{root, pcs, minor, w (bars)}], first: pc, last: {root, minor}}
  const h=Array(12).fill(0), hd=Array(12).fill(0); for(const n of D.notes){h[n.pc]+=n.w; if(n.down) hd[n.pc]+=n.w;}
  if(!h.some(x=>x>0)) return null;
  const cw=D.chords.reduce((a,c)=>a+c.w,0), held=Array(12).fill(0); D.chords.forEach(c=>{held[c.root]+=c.w;});
  const hTop=cw?held.indexOf(Math.max(...held)):null, mh=Math.max(...h), mhd=Math.max(...hd), sig=ks?((ks*7)%12+12)%12:null;
  const rank=[];
  for(const m of [0,1]) for(let k=0;k<12;k++){
    const r=keyPearson(h,h.map((_,i)=>(m?KK_MIN:KK_MAJ)[(i-k+12)%12]));
    const cf=cw?D.chords.filter(c=>keyFits(c,k,m)).reduce((a,c)=>a+c.w,0)/cw:null;
    const L=D.last, home=.12*(D.first===k)+(L&&L.root===k?.12+(L.minor===!!m?.04:0):0)+.12*(hTop===k)+.15*(.5*h[k]/mh+.5*(mhd?hd[k]/mhd:h[k]/mh));
    const s=r+(cf==null?0:.8*cf-(cf===0?1:0))+home+(sig!=null&&(m?(sig+9)%12:sig)===k?.08:0);
    rank.push({key:k,minor:!!m,s,r,cf}); }
  rank.sort((a,b)=>b.s-a.s);
  const margin=rank[0].s-rank[1].s;
  return {key:rank[0].key,minor:rank[0].minor,margin,conf:margin>=KEY_SURE?'sure':margin>=KEY_FAIR?'fairly sure':'not sure',alts:rank.slice(1,3).map(x=>({key:x.key,minor:x.minor,gap:rank[0].s-x.s})),rank};
}
function gpKeyData(s,a=0,b=s.bars.length-1){ // the notes and chords of file bars a to b, for keyRank (pitches as they sound, capo in)
  const notes=[]; let first=null;
  for(const tr of s.tracks){ if(tr.perc) continue;
    for(const bt of tr.beats){ if(bt.rest||bt.bar<a||bt.bar>b||!bt.notes.length) continue; const h=s.bars[bt.bar]; if(!h) continue;
      const ns=bt.notes.filter(n=>!n.dead&&tr.tuning[n.s-1]!=null); if(!ns.length) continue;
      const unit=GP_TPQ*4/h.den, off=bt.t-h.start, ms=ns.map(n=>tr.tuning[n.s-1]+(tr.capo||0)+n.f), lo=Math.min(...ms), d=Math.min(4,Math.max(bt.d,GP_TPQ/8)/GP_TPQ);
      ns.forEach((n,i)=>{ const m=ms[i], on=!n.tie, down=on&&off===0; let w=d*(down?1.6:on&&off%unit===0?1.2:1); if(ns.length>1&&m===lo) w*=1.3; if(m<48) w*=1.2; notes.push({pc:m%12,w,down}); });
      if(!ns.every(n=>n.tie)&&(!first||bt.t<first.t||bt.t===first.t&&lo<first.m)) first={t:bt.t,m:lo}; }}
  const chords=[], ct=gpChordTrack(s);
  if(ct){ const tr=ct.t, by={}; tr.beats.forEach(bt=>{ if(!bt.voice&&!bt.rest&&bt.notes.length&&bt.bar>=a&&bt.bar<=b) (by[bt.bar]=by[bt.bar]||[]).push({...bt,chordName:null}); }); // named from what sounds
    for(let bi=a;bi<=b;bi++){ const h=s.bars[bi], bs=(by[bi]||[]).sort((x,y)=>x.t-y.t); if(!bs.length) continue;
      const L=gpBarChordList(tr,bs);
      L.forEach((c,i)=>{ const P=parseChord(c.name); if(!P) return; const t1=i+1<L.length?L[i+1].t:h.start+h.len;
        chords.push({root:P.root,pcs:[...new Set(P.rel.map(r=>(P.root+r)%12))],minor:P.rel.includes(3)&&!P.rel.includes(4),w:Math.max(0,t1-Math.max(c.t,h.start))/h.len}); }); }}
  const lc=chords[chords.length-1];
  return {notes,chords,first:first?first.m%12:null,last:lc?{root:lc.root,minor:lc.minor}:null};
}
function gpKeySecs(s,R){ // sections (markers, else 8-bar stretches) whose own key clearly isn't the song's: not its relative, and well ahead of it
  const B=s.bars, marked=B.some(h=>h.marker), secs=[];
  if(marked){ B.forEach((h,i)=>{ if(h.marker||!i) secs.push({name:h.marker||'Intro',a:i}); }); }
  else if(B.length>=16) for(let i=0;i<B.length;i+=8) secs.push({name:'',a:i});
  secs.forEach((x,j)=>{x.b=(j+1<secs.length?secs[j+1].a:B.length)-1;});
  const pair=(k,m)=>m?(k+3)%12:k, out=[];
  for(const x of secs){ if(x.b-x.a<1) continue; const D=gpKeyData(s,x.a,x.b); if(D.notes.length<8) continue;
    const Q=keyRank(D,0); if(!Q||pair(Q.key,Q.minor)===pair(R.key,R.minor)) continue;
    const own=Math.max(...Q.rank.filter(y=>pair(y.key,y.minor)===pair(R.key,R.minor)).map(y=>y.s));
    if(Q.rank[0].s-own<KEY_SEC_GAP) continue;
    const L=out[out.length-1];
    if(!x.name&&L&&!L.name&&L.b===x.a-1&&L.key===Q.key&&L.minor===Q.minor){L.b=x.b; continue;} // stretches in the same new key join
    out.push({name:x.name,a:x.a,b:x.b,key:Q.key,minor:Q.minor,conf:Q.conf}); }
  out.forEach(x=>{if(!x.name) x.name=`Bars ${x.a+1}–${x.b+1}`;});
  return out;
}
function gpKeyGuess(song){ // {key, minor, conf, alts, secs} worked out as above, with ks the file's signature and maj/min the key's relative pair
  const ks=Math.max(-7,Math.min(7,song.keySig||0)), R=keyRank(gpKeyData(song),ks)||{key:((ks*7)%12+12)%12,minor:false,conf:'not sure',alts:[],margin:0};
  const maj=R.minor?(R.key+3)%12:R.key;
  return {key:R.key,minor:R.minor,ks,maj,min:(maj+9)%12,conf:R.conf,margin:R.margin,alts:R.alts,secs:R.rank?gpKeySecs(song,R):[]};
}
function keySay(K,alt=true){ // "F♯ minor, fairly sure; A major also possible"
  const a=alt&&K.conf!=='sure'&&K.alts&&K.alts[0];
  return `${keyText(K.key,K.minor)}, ${K.conf}${a?`; ${keyText(a.key,a.minor)} also possible`:''}`;
}
const gpKdOf=K=>({key:K.key,minor:K.minor,conf:K.conf,alts:(K.alts||[]).slice(0,2).map(a=>[a.key,a.minor?1:0]),secs:(K.secs||[]).map(x=>[x.name,x.a,x.b,x.key,x.minor?1:0])}); // the summary a song keeps (synced)
const kdK=kd=>kd&&{key:kd.key,minor:!!kd.minor,conf:kd.conf,alts:(kd.alts||[]).map(([k,m])=>({key:k,minor:!!m})),secs:(kd.secs||[]).map(([name,a,b,k,m])=>({name,a,b,key:k,minor:!!m}))};
function gpKeyOf(g){ // the key the open song is in: the player's choice for its song when made, else what fretmap worked out
  const det=g.det||(g.det=gpKeyGuess(g.song)), sid=!g.tab&&g.fid&&gpSongOf(g.fid), sk=sid&&LOG.skills[sid], you=!!(sk&&sk.keyBy==='you');
  const key=you?sk.key??0:det.key, minor=you?!!sk.minor:det.minor, maj=minor?(key+3)%12:key;
  return {...det,key,minor,maj,min:(maj+9)%12,det,by:you?'you':null,sid:sid||null};
}
const gpSecKey=(K,bi)=>{const x=K&&(K.secs||[]).find(y=>bi>=y.a&&bi<=y.b); return x&&(x.key!==K.key||x.minor!==K.minor)?x:null;}; // the key change a file bar is in
function gpOpenFile(buf,name,acc){
  let song; const bytes=new Uint8Array(buf.slice?buf.slice(0):buf); // a copy to keep in this browser
  const fail=m=>{if(gpView()) st.gpErr=m; else st.bmsg=esc(m); render(); return false;}; // shown in the file's rows, or Drill's own
  try{song=gpShapeTune(gpRead(buf));}catch(e){return fail(`Couldn’t read ${name}: ${e.message}.`);}
  const ti=song.tracks.findIndex(gpSix);
  if(ti<0) return fail(`${name} has no 6-string guitar track to show.`);
  gpStop();
  if(st.gp&&st.gp.tab) tabPutBack();
  if(st.ex&&st.ex.ex!=='gploop') exEnd(); // a song loop waits for its file
  stopMet(); st.paused=false;
  const prev=st.gp&&!st.gp.off&&st.gp.prev||{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()}; // the key and tuning to come back to
  st.gpErr=''; st.gp={song,name,ti,prev,cur:0,playing:false,loop:null,win:0,lap:null,acc:acc||''};
  if(saved.gpSpeed==null) saved.gpSpeed=0.7;
  if(saved.fold.gpkey===undefined) saved.fold.gpkey=true; // the explainer starts folded, as the others do
  gpBuild(); gpSetTune(); gpKeepFile(bytes,name); gpSetKey(); // the file's id first: a key you set for its song wins
  if(st.mode!=='drill') setMode('drill'); else render();
  if(gpLoopS()) gpLoopOpened();
  return true;
}
function gpSetKey(){
  const g=st.gp; g.det=g.det||gpKeyGuess(g.song); const k=g.guess=gpKeyOf(g);
  if(k.sid&&!k.by){ const sk=LOG.skills[k.sid], kd=gpKdOf(k.det); // the song follows what fretmap works out, until you set its key
    if(sk.gp&&(sk.key!==k.key||!!sk.minor!==k.minor||JSON.stringify(sk.gp.kd)!==JSON.stringify(kd))) setSong(k.sid,{key:k.key,minor:k.minor,gp:{...sk.gp,kd}}); }
  if(saved.fmode==='song') saved.fmode='key';
  Object.assign(F,{key:k.key,fam:'major',mode:k.minor?5:0});
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects();
}
function gpKeyPick(v){ // the Key picker: a key you pick is kept for the song (keyBy 'you'); Detected goes back to fretmap's
  const g=st.gp, D=g.det||(g.det=gpKeyGuess(g.song)), sid=!g.tab&&g.fid&&gpSongOf(g.fid); let k, m;
  if(v==='det'){k=D.key; m=D.minor;} else {const a=v.split(':').map(Number); k=a[0]; m=!!a[1];}
  if(sid){ const sk=LOG.skills[sid]; if(v==='det'){delete sk.keyBy; setSong(sid,{key:k,minor:m,...(sk.gp?{gp:{...sk.gp,kd:gpKdOf(D)}}:{})});} else setSong(sid,{key:k,minor:m,keyBy:'you'}); }
  g.guess=gpKeyOf(g); if(!sid) Object.assign(g.guess,{key:k,minor:m,maj:m?(k+3)%12:k,min:m?k:(k+9)%12});
  Object.assign(F,{key:k,fam:'major',mode:m?5:0}); refresh(); st.visible=new Set(cur.allowed); save(); fillSelects(); render();
}
function gpClose(){
  if(st.gp&&st.gp.tab){exEnd(); render(); return;} // ✕ on a tab ends the exercise and gives the song back
  if(!st.gp) return; gpStop(); gpForget(); const p=st.gp.prev; st.gp=null; st.gpErr='';
  if(p){Object.assign(F,{key:p.key,fam:p.fam,mode:p.mode}); if(p.fmode==='song'&&focusSong()===null) saved.fmode='song'; if(tunOK(p.tune)) tuneTo(p.tune);}
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects(); regen();
}
function gpBuild(){
  st.gp.arpPop=null; {const p=document.getElementById('gparp'); if(p) p.hidden=true;} // a band's shape belongs to the bands it was drawn from
  {const g=st.gp; g.accTr=g.acc&&!g.tab?gpAccTrack(g.acc):null; if(!g.accTr) g.acc='';}
  // the playing order (repeats unrolled), each beat of the track at its place in quarter notes, and the tempo changes
  const g=st.gp, s=g.song, tr=gpTr(), order=gpOrder(s), byBar={}, srcOf=new Map();
  tr.beats.forEach(b=>{(byBar[b.bar]=byBar[b.bar]||[]).push(b);});
  g.bars=[]; g.ev=[]; g.tempos=[{q:-1e9,bpm:s.tempo}];
  let q=0;
  order.forEach((bi,u)=>{const h=s.bars[bi], len=h.len/GP_TPQ;
    g.bars.push({bi,q0:q,q1:q+len,num:h.num,den:h.den,marker:h.marker||'',pass:order.slice(0,u).filter(x=>x===bi).length+1});
    for(const b of byBar[bi]||[]) if(!b.rest&&b.notes.length) g.ev.push({q0:q+(b.t-h.start)/GP_TPQ,q1:q+(b.t-h.start+b.d)/GP_TPQ,u,notes:b.notes.map(n=>{const c={...n}; srcOf.set(c,n); return c;})}); // a copy each pass, so the links below stay in one pass
    for(const t of s.tempos) if(t.t>=h.start&&t.t<h.start+h.len) g.tempos.push({q:q+(t.t-h.start)/GP_TPQ,bpm:t.bpm});
    q+=len;});
  g.total=q; g.ev.sort((a,b)=>a.q0-b.q0); g.tempos.sort((a,b)=>a.q-b.q);
  const last={}; // each note knows the next one on its string: hammer-ons, pull-offs and slides go to it, ties continue it
  for(const e of g.ev) for(const n of e.notes){ if(last[n.s]) last[n.s].next={e,n}; last[n.s]=n; }
  g.parts=[]; g.bars.forEach((b,u)=>{ if(b.marker&&b.pass===1) g.parts.push({name:b.marker,a:u}); });
  g.parts.forEach((p,i)=>{const nx=g.parts[i+1]; p.b=(nx?nx.a:g.bars.length)-1;});
  const lens={}; g.bars.forEach(b=>{const k=Math.round((b.q1-b.q0)*1000)/1000; lens[k]=(lens[k]||0)+1;}); // zoom counts bars of the song's usual length
  g.barQ=+Object.keys(lens).sort((a,b)=>lens[b]-lens[a])[0]||4;
  g.dens=g.bars.map(()=>0); for(const e of g.ev) g.dens[e.u]+=e.notes.filter(n=>!n.tie).length;
  gpFingers(g,srcOf);
  gpChords();
  g.cur=Math.min(g.cur||0,g.total); g.win=gpWinFor(g.cur,0);
}
// ---- finger colors (Evan, 2026-12-14: a toggle that colors each note by the finger to fret it with, a legend in the song header).
// Guitar Pro files carry no fingering, so fretmap works one out. The hand sits in a position: the index finger at fret p, one finger a
// fret, so fret p is 1 (index), p+1 is 2, p+2 is 3, p+3 is 4 (pinky). A note one fret past the pinky or one below the index is a
// stretch. Through the whole track the hand takes the positions that need the fewest and shortest shifts (a shortest path over every
// beat), preferring the index on the lowest note it plays. A beat of three or more fretted notes is a chord: it takes the fingers
