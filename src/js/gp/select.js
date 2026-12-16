// ---- Select (Evan, 2026-12-14: click and drag on the highway to isolate smaller loops, and to show the tutor which part to talk
// about). The Select switch over the highway (st.gpSelOn, this visit only): while on, a drag across the highway or either line of
// the notation picks whole beats (gpBeatQ: quarters, dotted quarters in 6/8), drawn blue there and on the strip, kept in
// st.gp.sel {a, b} in quarters. A click picks one beat. Its chip: Loop this (whole bars = a bar loop; else a beat range, g.loopQ)
// and Ask the tutor (st.tu.sel: a Selection pill whose context has exactly those beats' notes and the chords over them). Off, a drag
// scrubs and a click jumps or opens a shape, as before; the selection stays until ✕.
function gpCell(q){ // the beat a place falls in: [start, end] in quarters
  const g=st.gp; q=Math.max(0,Math.min(g.total-1e-6,q)); const B=g.bars[gpBarAt(q)], bq=gpBeatQ(B), s=B.q0+Math.floor((q-B.q0)/bq+1e-9)*bq;
  return [s,Math.min(B.q1,s+bq)];
}
function gpBeatAt(q,end){ // {u, bi, beat, edge}: the bar and beat a place starts (or, with end, the last beat before it ends)
  const g=st.gp, p=end?q-1e-6:q, u=gpBarAt(Math.max(0,p)), B=g.bars[u];
  return {u,bi:B.bi+1,beat:Math.floor((p-B.q0)/gpBeatQ(B)+1e-9)+1,edge:Math.abs(q-(end?B.q1:B.q0))<1e-6};
}
function gpSelText(S){ // "bar 5", "bars 5–8", "bar 5, beats 2–3", "bar 5 beat 3 to bar 6 beat 2"
  const a=gpBeatAt(S.a), b=gpBeatAt(S.b,true);
  if(a.edge&&b.edge) return a.u===b.u?`bar ${a.bi}`:`bars ${a.bi}–${b.bi}`;
  if(a.u===b.u) return a.beat===b.beat?`bar ${a.bi}, beat ${a.beat}`:`bar ${a.bi}, beats ${a.beat}–${b.beat}`;
  return `bar ${a.bi} beat ${a.beat} to bar ${b.bi} beat ${b.beat}`;
}
function gpSelHTML(){
  const g=st.gp, on=!!st.gpSelOn, S=g&&g.sel;
  return `<span class="gpsel"><span class="seg" role="group" aria-label="Select"><button data-act="gpselon" aria-pressed="${on}" data-tip="Select: drag across the highway or the notation to pick beats, then loop them or ask the tutor about them. Off: a drag scrubs and a click jumps.">Select</button></span>${S?`<span class="selchip" id="gpSelChip"><span>${esc(gpSelText(S))}</span><button data-act="gpselloop" data-tip="Loop these beats: Play repeats just them.">Loop this</button><button data-act="gpselask" data-tip="Open the tutor with these beats as context: their notes, tab and chords.">Ask the tutor</button><button class="x" data-act="gpselx" aria-label="Clear the selection" data-tip="Clear the selection.">✕</button></span>`:on?'<span class="hint">Drag across the beats you want</span>':''}</span>`;
}
let gpSelD=null; // the drag that's selecting: its first beat
function gpSelFrom(q){ const c=gpCell(q); gpSelD={a:c[0],b:c[1]}; st.gp.sel={a:c[0],b:c[1]}; gpHighway(); gpOv(); }
function gpSelTo(q){ if(!gpSelD||!gpOn()) return; const c=gpCell(q), S={a:Math.min(gpSelD.a,c[0]),b:Math.max(gpSelD.b,c[1])}, o=st.gp.sel;
  if(o&&o.a===S.a&&o.b===S.b) return; st.gp.sel=S; gpHighway(); gpOv(); }
function gpSelEnd(){ if(!gpSelD) return; gpSelD=null; render(); }
function gpSelLoop(){ // whole bars loop as bars; part of a bar as a beat range
  const g=st.gp, S=g.sel; if(!S) return; const a=gpBarAt(S.a), b=gpBarAt(S.b-1e-6), L=[a,b];
  g.loop=L; g.loopQ=Math.abs(S.a-g.bars[a].q0)<1e-6&&Math.abs(S.b-g.bars[b].q1)<1e-6?null:{a:S.a,b:S.b,of:L};
  gpSeek(gpStart()); render();
}
function gpSelAsk(){ // the selection goes to the tutor as a pill (a new one replaces it); the tutor opens with the box ready
  const g=st.gp, S=g.sel; if(!S) return;
  st.tu.sel={name:g.name,ti:g.ti,a:S.a,b:S.b,label:gpSelText(S)};
  if(st.tu.off) [...st.tu.off].forEach(k=>{if(k.startsWith('sel:')) st.tu.off.delete(k);});
  tuShow(true); tuRender(); setTimeout(()=>{const i=document.getElementById('tuIn'); if(i) i.focus();},0);
}
['hw','gpsheet','gpsheet2'].forEach(id=>{ const c=document.getElementById(id);
  const qOf=e=>{ if(id!=='hw') return gpSheetQx(e.clientX,c); const r=c.getBoundingClientRect(), v=gpGeom(r.width||gpHwW()); return st.gp.cur+(e.clientX-r.left-v.NOW)/v.PX; };
  c.addEventListener('pointerdown',e=>{ if(!gpOn()||!st.gpSelOn||st.mode!=='drill'||e.button>0) return; const q=qOf(e); if(q==null) return;
    e.preventDefault(); e.stopPropagation(); try{c.setPointerCapture(e.pointerId);}catch(_){} gpSelD=null; gpSelFrom(q); gpSelD.el=c; });
  c.addEventListener('pointermove',e=>{ if(!gpSelD||gpSelD.el!==c) return; const q=qOf(e); if(q!=null) gpSelTo(q); });
  c.addEventListener('pointerup',()=>{ if(gpSelD&&gpSelD.el===c) gpSelEnd(); });
  c.addEventListener('pointercancel',()=>{ if(gpSelD&&gpSelD.el===c) gpSelEnd(); });
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.gp&&st.gp.arpPop){gpArpClose();} });

// The open file stays in this browser between visits (Evan, 2026-12-13): its bytes and where you were, under their own
// keys, never synced or exported. Last change wins; ✕ (gpClose) forgets it.
const GP_FILE_KEY='fret-gp-file-v1', GP_PLACE_KEY='fret-gp-place-v1';
function gpKeepFile(bytes,name){ // the open file goes to this browser's file store; the place notes which file it is
  const id=gpHash(bytes); if(st.gp) st.gp.fid=id; gpKept=null; gpKeepPlace();
  gpDbGet(id).then(r=>r||gpDbPut({id,name,size:bytes.length,added:now(),bytes:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)})).catch(()=>{}); // no store: it stays open for this visit only
}
let gpKept=null;
function gpKeepPlace(){
  const g=st.gp; if(!g) return;
  if(!g.fid) return;
  const v=JSON.stringify({fid:g.fid,name:g.name,ti:g.ti,acc:g.acc||'',loop:g.loop,lq:gpLoopBeats()?gpLQ():null,cur:Math.round(g.cur*1000)/1000,off:!!g.off,prev:g.prev||null});
  if(v===gpKept) return; gpKept=v;
  try{localStorage.setItem(GP_PLACE_KEY,v);}catch(e){}
}
function gpForget(){ // ✕: forget the place; the file goes too unless a song keeps it
  const id=st.gp&&st.gp.fid; gpKept=null; try{localStorage.removeItem(GP_FILE_KEY); localStorage.removeItem(GP_PLACE_KEY);}catch(e){}
  if(id&&!gpSongOf(id)) gpDbDel(id).catch(()=>{});
}
async function gpRestore(){
  let pl={}; try{pl=JSON.parse(localStorage.getItem(GP_PLACE_KEY)||'{}')||{};}catch(e){}
  try{ // a file kept by the first version, in localStorage: move it to the file store
    const f=JSON.parse(localStorage.getItem(GP_FILE_KEY)||'null');
    if(f&&f.data){const bin=atob(f.data), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
      const id=gpHash(u); await gpDbPut({id,name:f.name||'Guitar Pro file',size:u.length,added:now(),bytes:u.buffer}); pl.fid=id; pl.name=f.name;
      localStorage.removeItem(GP_FILE_KEY); localStorage.setItem(GP_PLACE_KEY,JSON.stringify(pl));}
  }catch(e){}
  if(!pl.fid||st.gp) return false;
  let rec, song; try{rec=await gpDbGet(pl.fid); if(!rec) throw 0; song=gpShapeTune(gpRead(rec.bytes));}catch(e){try{localStorage.removeItem(GP_PLACE_KEY);}catch(_){} return false;}
  if(st.gp) return false; // a file was opened meanwhile
  const six=song.tracks.map((t,i)=>gpSix(t)?i:-1).filter(i=>i>=0); if(!six.length) return false;
  const ti=six.includes(pl.ti)?pl.ti:six[0];
  st.gp={song,name:pl.name||rec.name||'Guitar Pro file',fid:pl.fid,ti,prev:pl.prev||{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode},cur:0,playing:false,loop:null,win:0,lap:null,off:!!pl.off,acc:GP_ACC.some(x=>x[0]===pl.acc)?pl.acc:''};
  if(saved.gpSpeed==null) saved.gpSpeed=0.7;
  gpBuild(); st.gp.det=gpKeyGuess(song); st.gp.guess=gpKeyOf(st.gp); // the key at the top was saved with the rest of the page
  const g=st.gp;
  if(Array.isArray(pl.loop)&&pl.loop.length===2&&pl.loop[0]>=0&&pl.loop[1]<g.bars.length&&pl.loop[0]<=pl.loop[1]){ g.loop=pl.loop;
    const q=pl.lq; if(Array.isArray(q)&&q[0]>=g.bars[g.loop[0]].q0-1e-6&&q[1]<=g.bars[g.loop[1]].q1+1e-6&&q[0]<q[1]) g.loopQ={a:q[0],b:q[1],of:g.loop}; }
  if(typeof pl.cur==='number'&&pl.cur>=0&&pl.cur<g.total) g.cur=pl.cur;
  g.win=gpWinFor(g.cur,0);
  gpKept=null; return true;
}
addEventListener('pagehide',()=>{if(st.gp) gpKeepPlace();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&st.gp) gpKeepPlace();});


