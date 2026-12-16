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
