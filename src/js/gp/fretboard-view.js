// ---- a file (or tab exercise) on the fretboard (Evan, 2026-12-16): View: Fretboard in the bar over it (saved.gView). The Drill neck
// lights the notes sounding at the now line (degree colors, Dots show's labels, finger colors when on) and fades the next beat's
// notes in; about 7 frets follow them. The strip, the bar line, the notation and tab (with a take's marks), the play bar, Listen
// and the left panel are the highway's own. Drawn only when what sounds changes (g.gvKey); clicks on the neck do nothing here.
function gvNeck(){ return st.mode==='drill'&&gpView()&&saved.gView==='neck'&&!!(st.gp&&st.gp.song); }
function gvDraw(){
  const g=st.gp; if(!g||!g.ev) return; gpSheet();
  const now=[], nx=[]; let nq=null;
  for(const e of g.ev){ if(e.q1<=g.cur-1e-9) continue; if(e.q0<=g.cur+1e-9){ now.push(...e.notes); continue; }
    if(nq==null) nq=e.q0; if(e.q0>nq+1e-9) break; nx.push(...e.notes.filter(n=>!n.tie)); }
  const FG=gpFingOn(), key=[now,nx].map(L=>L.map(n=>`${n.s}/${n.f}/${n.dead?1:0}/${n.fg}`).join(',')).join('|')+`|${gpLab()}|${FG}|${cur.key}|${g.ti}|${horiz}`;
  if(g.gvKey===key) return; g.gvKey=key;
  const fr=[...now,...nx].filter(n=>!n.dead).map(n=>n.f), fz=fr.filter(f=>f>0), lo=fz.length?Math.min(...fz):1, hi=fz.length?Math.max(...fz):1;
  const a=fr.includes(0)||lo<=3?0:Math.min(NF-7,lo-1); setZoom(a,Math.min(NF,Math.max(a+7,hi+1)));
  const at={}; nx.forEach(n=>{at[(6-n.s)+':'+n.f]={n,nx:true};}); now.forEach(n=>{at[(6-n.s)+':'+n.f]={n};});
  const one=now.filter(n=>!n.tie&&!n.dead), lit=one.length===1?6-one[0].s:-1;
  [...strsEl.children].forEach((sp,s)=>{sp.classList.toggle('play',s===lit); if(s===lit) sp.style.setProperty('--c',FG?gpFgCol(one[0]):COL[gpIv(one[0])]);});
  barreEl.style.display='none'; nextTagEl.hidden=true;
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){ const c=cells[s][f], A=at[s+':'+f]; c.classList.remove('out');
    if(!A){dot(c,null); continue;} const n=A.n, iv=gpIv(n);
    dot(c,n.dead?{t:'×',cls:'mute'+(A.nx?' faint':'')}:{t:gpLabel(n),c:FG?gpFgCol(n):COL[iv],cls:(iv===0&&!FG?'root':'')+(gpOut(iv)&&!FG?' outk':'')+(A.nx?' faint':'')}); }
}
