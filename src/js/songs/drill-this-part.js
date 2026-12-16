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

