  const q=indexedDB.open('fretmap-gp',1); q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'id'}); q.onerror=()=>rej(q.error);
  q.onsuccess=()=>{const db=q.result, tx=db.transaction('files',mode); let r; try{r=f(tx.objectStore('files'));}catch(e){db.close(); return rej(e);}
    tx.oncomplete=()=>{db.close(); res(r&&typeof r==='object'&&'readyState' in r?r.result:r);}; tx.onerror=tx.onabort=()=>{db.close(); rej(tx.error||new Error('the file store failed'));};};});}
const gpDbPut=rec=>gpDb('readwrite',o=>o.put(rec)), gpDbGet=id=>gpDb('readonly',o=>o.get(id)), gpDbDel=id=>gpDb('readwrite',o=>o.delete(id)), gpDbClear=()=>gpDb('readwrite',o=>o.clear());
function gpDbList(){ // each stored file's name, size and date, without its bytes
  return gpDb('readonly',o=>{const out=[]; o.openCursor().onsuccess=e=>{const c=e.target.result; if(!c) return; const {id,name,size,added}=c.value; out.push({id,name,size,added}); c.continue();}; return out;});}
function gpHash(u){ // the same bytes give the same id, so a file is stored and added once
  let a=0x811c9dc5, b=0x2545f491; for(let i=0;i<u.length;i++){a=Math.imul(a^u[i],16777619); b=Math.imul(b^u[i],0x5bd1e995); b^=b>>>15;}
  return 'gp'+(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')+u.length.toString(36);}
const gpSongOf=fid=>{const e=Object.entries(LOG.skills).find(([,sk])=>sk.kind==='song'&&!sk.gone&&sk.gp&&sk.gp.id===fid); return e?e[0]:null;};
function gpInKey(K,fn){ // name chords as the song's key spells them (B♭ in F, A♯ in B), whatever the focus key is
  const keep={key:cur.key,A7:cur.A7,oname:cur.oname}; cur.key=K.key; cur.A7=K.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]; cur.oname=null;
  try{return fn();}finally{Object.assign(cur,keep);}}
function gpChordTrack(s){ // the guitar that plays the chords: the file's own chord names first, then the most beats of three or more strings
  const sc=t=>t.beats.filter(b=>b.chordName).length*100+t.beats.filter(b=>!b.rest&&new Set(b.notes.filter(n=>!n.dead).map(n=>n.s)).size>=3).length;
  return s.tracks.map((t,i)=>({t,i})).filter(x=>gpSix(x.t)).sort((a,b)=>sc(b.t)-sc(a.t))[0]||null;}
function gpBarText(tr,h,bi){ // one bar as the Songs tab writes it: A, or [A . . E] when the chord changes on a beat
  const bs=tr.beats.filter(b=>b.bar===bi), L=tuBarChordList(tr,bs,h);
  if(!L.length) for(const b of bs.filter(b=>!b.voice&&!b.rest).sort((x,y)=>x.t-y.t)){ // a power chord: a root and its 5th, the lowest note the root
    const ns=b.notes.filter(n=>!n.dead).map(n=>tr.tuning[n.s-1]+n.f).sort((x,y)=>x-y), pcs=[...new Set(ns.map(m=>m%12))];
    if(pcs.length===2&&(pcs[1]-pcs[0]+12)%12===7){const nm=cbSp(ns[0]%12)+'5'; if(!L.length||L[L.length-1].name!==nm) L.push({name:nm,t:b.t});}}
  if(!L.length) return null;
  const n=Math.max(1,h.num), unit=GP_TPQ*4/h.den, slot=Array(n).fill('.');
  L.forEach(c=>{slot[Math.min(n-1,Math.max(0,Math.round((c.t-h.start)/unit)))]=c.name;}); if(slot[0]==='.') slot[0]=L[0].name;
  const names=slot.filter(x=>x!=='.'); return new Set(names).size<2?names[0]:'['+slot.join(' ')+']';}
function gpSqueeze(B){ // runs of the same bars become (A, E) x4
  const out=[]; let i=0;
  while(i<B.length){ let best=null;
    for(let L=1;L<=8&&i+2*L<=B.length;L++){ const u=B.slice(i,i+L).join(); let n=1; while(n<16&&i+(n+1)*L<=B.length&&B.slice(i+n*L,i+(n+1)*L).join()===u) n++; if(n>1&&(!best||n*L>best.n*best.L)) best={L,n}; }
    if(best){out.push(`(${B.slice(i,i+best.L).join(', ')}) x${best.n}`); i+=best.L*best.n;} else out.push(B[i++]); }
  return out.join(', ');}
function gpSongParts(s,tr){ // a part for each section in playing order (a marker starts one), its chords a bar each
  const order=gpOrder(s), marked=s.bars.some(h=>h.marker), parts=[]; let p=null;
  order.forEach(bi=>{const h=s.bars[bi]; if(!p||h.marker){ const name=h.marker||(marked?'Intro':'Song'); if(p&&p.name===name) {} else {p={name,bars:[]}; parts.push(p);} } p.bars.push(gpBarText(tr,h,bi));});
  let last=null; const out=[];
  for(const q of parts){ const B=q.bars.map(x=>x||last); const first=B.find(Boolean); for(let i=0;i<B.length&&!B[i];i++) B[i]=first; // a bar with no chord holds the one before
    if(B.length) last=B[B.length-1]||last;
    for(let k=0;k<B.length;k+=64) out.push({name:(k?`${q.name} (${k/64+1})`:q.name).slice(0,40),text:B.slice(k,k+64).every(Boolean)?gpSqueeze(B.slice(k,k+64)):''}); }
  return out;}
function gpSongInfo(s){ // everything fretmap can read from a file for its Songs tab entry, worked out in code
  const ct=gpChordTrack(s); if(!ct) throw new Error('it has no 6-string guitar track');
  const K=gpKeyGuess(s), tr=ct.t, parts=gpInKey(K,()=>gpSongParts(s,tr)), any=parts.some(p=>p.text);
  const meters=[]; s.bars.forEach((h,i)=>{const m=`${h.num}/${h.den}`; if(!i||m!==meters[meters.length-1]) meters.push(m);});
  return {name:(s.title||'').trim(),artist:(s.artist||'').trim(),album:(s.album||'').trim(),key:K.key,minor:!!K.minor,tempo:s.tempo,
    tempos:[...new Set((s.tempos||[]).map(t=>t.bpm).filter(x=>x>0))],capo:tr.capo||0,tuning:gpTuneName(tr),meters:[...new Set(meters)],bars:s.bars.length,
    tracks:s.tracks.map(t=>[t.name,gpSix(t)?1:0]),chordTrack:ct.i,sections:s.bars.map((h,i)=>h.marker?[h.marker,i+1]:null).filter(Boolean),
    parts,chordsFrom:any?(tr.beats.some(b=>b.chordName)?'file':'notes'):'none',kd:gpKdOf(K)};}
function gpNameFromFile(I,file){ // a file with no title or artist inside it: read them from a name like "Artist - Title.gp4" (or Artist_-_Title)
  const base=file.replace(/\.gp\w*$/i,'').replace(/_+/g,' ').replace(/\s+/g,' ').trim(), m=base.split(/\s+[-–—]\s+/);
  I.named=[];
  if(m.length!==2||!m[0]||!m[1]) return I;
  const same=(a,b)=>a.toLowerCase().replace(/[^a-z0-9]+/g,'')===b.toLowerCase().replace(/[^a-z0-9]+/g,'');
  if(!I.name){I.name=m[1]; I.named.push('title'); if(!I.artist){I.artist=m[0]; I.named.push('artist');}}
  else if(!I.artist){const k=same(m[1],I.name)?0:same(m[0],I.name)?1:-1; if(k>=0){I.artist=m[k]; I.named.push('artist');}}
  return I;
}
async function gpImport(files,onEach,opt={}){ // files: [{name, buf}]; one result each, and one file failing never stops the rest
  // opt.asNew: add it as its own song even when one has its title; opt.into: the song this file is for (replace or add its file)
  const out=[];
  for(const f of files){ const r={file:f.name}; out.push(r);
    try{
      if(!/\.(gp[345]|gpx|gp)$/i.test(f.name)) throw new Error('it isn’t a Guitar Pro file (.gp3, .gp4, .gp5, .gpx or .gp)');
      const u=new Uint8Array(f.buf), id=gpHash(u), had=gpSongOf(id);
      if(had&&!(opt.into&&had===opt.into)){r.status='dup'; r.song=had; r.msg=`already in your songs as ${LOG.skills[had].name}`; continue;}
      let song; try{song=gpShapeTune(gpRead(u.buffer.slice(u.byteOffset,u.byteOffset+u.length)));}catch(e){throw new Error(e.message);}
      const I=gpNameFromFile(gpSongInfo(song),f.name); let name=(I.name||f.name.replace(/\.gp\d$/i,'').replace(/[_]+/g,' ')).trim().slice(0,80);
      const slugOf=n=>'song:'+(n+' '+I.artist).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      let sid=opt.into||slugOf(name), o=LOG.skills[sid];
      if(!opt.into&&o&&!o.gone&&o.gp){
        if(!opt.asNew){r.status='clash'; r.song=sid; r.msg=`${o.name} already has a different file (${o.gp.file})`; continue;}
        for(let k=2;;k++){const n2=`${name} (${k})`; if(!(LOG.skills[slugOf(n2)]&&!LOG.skills[slugOf(n2)].gone)){name=n2; sid=slugOf(n2); o=LOG.skills[sid]; break;}}
      }
      await gpDbPut({id,name:f.name,size:u.length,added:now(),bytes:u.buffer.slice(u.byteOffset,u.byteOffset+u.length)});
      const gp={id,file:f.name,size:u.length,tuning:I.tuning,album:I.album||undefined,meters:I.meters,tempos:I.tempos,bars:I.bars,tracks:I.tracks,chordTrack:I.chordTrack,sections:I.sections,chordsFrom:I.chordsFrom,kd:I.kd};
      if(o&&!o.gone){ // a song already here: link the file, and fill only what's empty
        const old=o.gp&&o.gp.id, typed=!!(o.chords&&o.chords.length);
        if(!typed&&I.parts.some(p=>p.text)) saveParts(sid,I.parts);
        setSong(sid,{gp,...(o.artist?{}:{artist:I.artist}),...(o.tempo?{}:{tempo:I.tempo}),...(o.capo?{}:{capo:Math.min(9,I.capo)}),...(o.keyBy==='you'?{}:typed?(o.key!==I.key||!!o.minor!==I.minor?{keyBy:'you'}:{}):{key:I.key,minor:I.minor})}); // a typed song's key is yours
        if(old&&old!==id&&!gpSongOf(old)) await gpDbDel(old).catch(()=>{}); // the file it replaced, unless another song keeps it
        r.status='linked'; r.msg=opt.into?'its file is now this one':`linked to your song ${o.name}`;
      }else{
        const nid=addSong(name,I.artist,'',I.key,I.minor?1:0,'pop','',{}); if(!nid) throw new Error('it has no title');
        if(I.parts.some(p=>p.text)) saveParts(nid,I.parts);
        setSong(nid,{gp,key:I.key,minor:I.minor,tempo:I.tempo||undefined,capo:Math.min(9,I.capo)}); sid=nid;
        r.status='added';
      }
      r.song=sid; r.info=I; if(I.named.length) r.note=`${I.named.join(' and ')} from the file name`;
    }catch(e){r.status='fail'; r.msg=`couldn’t read it: ${String(e&&e.message||e).replace(/\.$/,'')}`;}
    finally{ if(onEach) onEach(r,out.length,files.length); }
  }
  gpFilesLoad(); return out;}
function gpFilesLoad(){ // the files kept in this browser, for the list and the Files view
  if(st.gpFiles===undefined) st.gpFiles=null;
  return gpDbList().catch(()=>[]).then(l=>{st.gpFiles=l.sort((a,b)=>(b.added||0)-(a.added||0)); if(st.mode==='songs') render();});}
const gpBuf=f=>f.arrayBuffer?f.arrayBuffer():new Promise((ok,no)=>{const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>no(r.error); r.readAsArrayBuffer(f);}); // a picked or dropped file's bytes
const gpMB=n=>n<1024*1024?`${Math.max(1,Math.round(n/1024))} KB`:`${(n/1048576).toFixed(1)} MB`;
async function gpRunImport(list,into){ // files picked or dropped on the Songs tab
  const fs=[...list]; if(!fs.length) return;
  if(into){ const f=fs[0], buf=await gpBuf(f).catch(()=>new ArrayBuffer(0)); const [r]=await gpImport([{name:f.name,buf}],null,{into});
    st.songPane=null; st.song=into; if(r.status==='fail'||r.status==='dup') st.bmsg=esc(`${f.name}: ${r.msg}.`); await gpFilesLoad(); render(); return; }
  st.imp={total:fs.length,res:[],bufs:{},names:fs.map(f=>f.name)}; st.songPane='imp'; st.newSong=false; st.gpNew=st.gpNew||new Set();
  if(st.mode!=='songs') setMode('songs'); else render();
  const items=[]; for(const f of fs){ let buf; try{buf=await gpBuf(f);}catch(e){buf=new ArrayBuffer(0);} items.push({name:f.name,buf}); st.imp.bufs[f.name]=buf; }
  await gpImport(items,r=>{st.imp.res.push(r); if(r.status==='added') st.gpNew.add(r.song); if(st.mode==='songs'&&st.songPane==='imp') render();});
  await gpFilesLoad(); render();}
function gpImpHTML(){
  const I=st.imp, n=I.res.length, c=k=>I.res.filter(r=>r.status===k).length;
  const sum=[[c('added'),'added'],[c('linked'),'linked'],[c('dup'),'already here'],[c('clash'),'need a choice'],[c('fail'),'couldn’t be read']].filter(x=>x[0]).map(x=>x.join(' ')).join(', ');
  const det=r=>{const X=r.info; if(!X) return ''; const sk=LOG.skills[r.song]||{};
    const ch=X.chordsFrom==='file'?'the file’s own chord names':X.chordsFrom==='notes'?`chords from the ${(X.tracks[X.chordTrack]||['guitar'])[0]||'guitar'} track`:'no chords found: practice it with Play along';
    return [songKey(sk),X.tempo?`${X.tempo} bpm`:'',X.tuning!=='standard'?X.tuning:'',X.capo?`capo ${X.capo}`:'',`${X.parts.length} part${X.parts.length===1?'':'s'}`,ch].filter(Boolean).join(' · ');};
  const ic={added:'✓',linked:'✓',dup:'!',clash:'!',fail:'✕'};
  const rows=I.res.map((r,i)=>{const sk=r.song&&LOG.skills[r.song], nm=sk?esc(sk.name):'';
    const t=r.status==='added'?`Added · ${nm}${sk&&sk.artist?' — '+esc(sk.artist):''}`:r.status==='linked'?`Linked · ${esc(r.msg)}`:r.status==='dup'?`Already in your songs as ${nm}`:r.status==='clash'?esc(r.msg[0].toUpperCase()+r.msg.slice(1)):`Couldn’t read it: ${esc(r.msg.replace(/^couldn’t read it: /,''))}`;
    const small=esc(r.file)+(r.status==='added'||r.status==='linked'?' · '+esc(det(r))+(r.note?' · '+esc(r.note):''):'');
    const acts=r.status==='added'||r.status==='linked'||r.status==='dup'?`<button class="chip" data-act="gpshow" data-id="${esc(r.song)}">${r.status==='dup'?'Show song':'Open'}</button>`:r.status==='clash'?`<button class="chip" data-act="gpimpnew" data-i="${i}">Add as its own song</button><button class="chip" data-act="gpshow" data-id="${esc(r.song)}">Show song</button>`:'';
    return `<div class="gp-r ${r.status}"><span class="ic">${ic[r.status]}</span><span><b>${t}</b><small>${small}</small></span><span class="acts">${acts}</span></div>`;}).join('')
    +I.names.slice(n).map((f,k)=>`<div class="gp-r"><span class="ic">…</span><span><b>${k?'Waiting':'Reading…'}</b><small>${esc(f)}</small></span><span></span></div>`).join('');
  return `<section class="sbox gp-imp"><div class="sb-top"><b>Adding ${I.total} Guitar Pro file${I.total>1?'s':''}</b><button class="chip" data-act="gpimpx" aria-label="Close">✕</button></div>
    <p class="hint">Each file becomes a song, filled in from the file. Nothing is uploaded: the files are kept in this browser.</p>
    <div class="gp-prog"><i style="width:${Math.round(n/I.total*100)}%"></i></div><p class="hint">${n<I.total?`${n} of ${I.total}`:'Done'}${sum?' · '+sum:''}</p>
    <div>${rows}</div>${gpStoreLine()}</section>`;}
function gpStoreLine(){const L=st.gpFiles||[]; return L.length?`<div class="row"><small class="hint">Files kept in this browser: ${L.length} · ${gpMB(L.reduce((a,f)=>a+(f.size||0),0))}</small><button class="chip" data-act="gpfiles">Manage files</button></div>`:'';}
function gpFilesHTML(){
  const L=st.gpFiles||[], tot=gpMB(L.reduce((a,f)=>a+(f.size||0),0));
  const rows=L.map(f=>{const sid=gpSongOf(f.id), sk=sid&&LOG.skills[sid]; return `<tr><td>${esc(f.name)}</td><td>${sk?`<button class="sl-b" data-act="gpshow" data-id="${esc(sid)}">${esc(sk.name)}</button>`:'<span class="hint">no song</span>'}</td><td class="n">${gpMB(f.size||0)}</td><td><button class="chip" data-act="gpfdel" data-id="${esc(f.id)}">Remove</button></td></tr>`;}).join('');
  return `<section class="sbox"><div class="sb-top"><b>Guitar Pro files kept in this browser</b><button class="chip" data-act="gpimpx" aria-label="Close">✕</button></div>
    <p class="hint">${L.length} file${L.length===1?'':'s'} · ${tot}. They stay on this computer, in this browser’s storage for fretmap: never uploaded, synced to your gist or put in a backup. Clearing this site’s data in the browser removes them too.</p>
    ${L.length?`<table class="gp-ft"><thead><tr><th>File</th><th>Song</th><th class="n">Size</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <div class="row">${st.gpClearAsk?`<b>Remove all ${L.length} files?</b> <button class="btn" data-act="gpfclear">Remove all</button><button class="btn" data-act="gpfkeep">Keep them</button>`:'<button class="btn" data-act="gpfclear">Remove all files</button>'}<small class="hint">Songs keep their chords and parts; only Play along needs the file.</small></div>`:'<p class="hint">No files yet.</p>'}</section>`;}
document.getElementById('gpFiles').addEventListener('change',e=>{const into=st.gpInto; st.gpInto=null; gpRunImport(e.target.files||[],into);});
document.addEventListener('dragover',e=>{ if(st.mode!=='songs'||!e.dataTransfer||![...(e.dataTransfer.types||[])].includes('Files')) return; e.preventDefault();
  if(!st.gpDrop){st.gpDrop=true; const el=document.querySelector('.songs'); if(el) el.classList.add('drop-on');} });
document.addEventListener('dragleave',e=>{ if(e.relatedTarget||!st.gpDrop) return; st.gpDrop=false; const el=document.querySelector('.songs'); if(el) el.classList.remove('drop-on'); });
document.addEventListener('drop',e=>{ if(st.mode!=='songs'||!e.dataTransfer||!e.dataTransfer.files||!e.dataTransfer.files.length) return; e.preventDefault(); st.gpDrop=false; gpRunImport(e.dataTransfer.files); });
// ---- Drill this part, on the song's Guitar Pro file
// A song made from a file has a part per section, in playing order (gpSongParts). gpPartBars gives each of those parts its
// bars in the same playing order (unrolled bars u, as the highway counts them). A song's part k is the file's part k when the
// song still has the file's parts by name; otherwise the nth part of the same name in the file, if there is one. No match:
// Drill plays the part's typed chords instead.
function gpPartBars(s){
  const order=gpOrder(s), marked=s.bars.some(h=>h.marker), parts=[]; let p=null;
  order.forEach((bi,u)=>{const h=s.bars[bi]; if(!p||h.marker){ const name=h.marker||(marked?'Intro':'Song'); if(!(p&&p.name===name)){p={name,us:[]}; parts.push(p);} } p.us.push(u);});
  const out=[]; for(const q of parts) for(let k=0;k<q.us.length;k+=64) out.push({name:(k?`${q.name} (${k/64+1})`:q.name).slice(0,40),a:q.us[k],b:q.us[Math.min(k+64,q.us.length)-1]});
  return out;}
function songPartFile(id){const sk=LOG.skills[id]; return !!(sk&&sk.gp&&(st.gpFiles||[]).some(f=>f.id===sk.gp.id));}
function songPartBars(sk,k,s){ // the file's bars for the song's part k: {name,a,b} in playing order, or null if no part matches
  const sp=songParts(sk), P=sp[k]; if(!P) return null;
  const F=gpPartBars(s);
  if(sp.length===F.length&&sp.every((x,j)=>x.name===F[j].name)) return F[k];
  const nth=sp.slice(0,k).filter(x=>x.name===P.name).length, hit=F.filter(x=>x.name===P.name)[nth];
  return hit||null;}
async function gpOpenSongPart(id,k){
  const sk=LOG.skills[id]; let R=null;
  try{const rec=await gpDbGet(sk.gp.id); R=rec&&songPartBars(sk,k,gpShapeTune(gpRead(rec.bytes)));}catch(e){}
  if(!R){ applySetup(songSetup(sk,id)); // no file, or its sections don't line up with this part: the part's chords
    st.bmsg=esc(`${sk.gp.file} has no section that matches ${songParts(sk)[k].name}, so Drill plays the part’s chords.`); render(); return false;}
  if(!await gpOpenSong(id)) return false;
  st.gp.loop=[R.a,R.b]; gpSeek(gpStart()); render(); return true;}
async function gpOpenSong(id,acc){ // a song's file, on Drill's highway
  const sk=LOG.skills[id]; if(!sk||!sk.gp) return false;
  let rec=null; try{rec=await gpDbGet(sk.gp.id);}catch(e){}
  if(!rec){st.bmsg=esc(`${sk.gp.file} isn’t in this browser. Add it again from the Songs tab.`); render(); return false;}
  return gpOpenFile(rec.bytes,rec.name,acc);}
gpRestore().then(ok=>{if(ok) render();}); // after the file store's functions are defined

// ---------- the tutor: Claude, with your own API key, suggests practice sessions made of fretmap's exercises ----------
// Off until you paste a key (Evan, 2026-12-13). The browser calls api.anthropic.com itself; the key stays in this
// browser's localStorage under its own name and is never synced, exported or written to the repo. What it sends: the
// bars you're looping on one track (or 8 bars around where you are), the other guitar track's chord shapes, the key and
// positions at the top, Drill's setup, the exercise list and how many of each exercise's chips are clean. A proposal is
