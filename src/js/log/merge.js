// ---- merging two copies of the log (another device's, or an imported file): nothing is ever dropped
function mergeLogs(a,b){
  const sessions={};
  [...(a.sessions||[]),...(b.sessions||[])].forEach(s=>{
    const x=sessions[s.id];
    if(!x){sessions[s.id]={...s,entries:s.entries.map(e=>({...e}))}; return;}
    x.start=Math.min(x.start,s.start); x.end=Math.max(x.end,s.end);
    s.entries.forEach(e=>{const o=x.entries.find(o=>o.id===e.id);
      if(!o) x.entries.push({...e});
      else mergeEntry(o,e);});
    x.entries.sort((p,q)=>p.t-q.t);
  });
  const skills={...(a.skills||{})};
  Object.entries(b.skills||{}).forEach(([id,s])=>{
    const o=skills[id]; if(!o){skills[id]={...s}; return;}
    skills[id]=(s.updated||0)>=(o.updated||0)?{...o,...s}:{...s,...o}; // the newer edit (a song's rating, say) wins
  });
  // sessions you set up, how far you got in each, and your defaults: the newer copy of each wins
  const newer=(x,y,f)=>{const o={...(x||{})}; Object.entries(y||{}).forEach(([id,v])=>{const u=o[id]; if(!u||(v[f]||0)>(u[f]||0)) o[id]=v;}); return o;};
  return {v:1,sessions:Object.values(sessions).sort((p,q)=>p.start-q.start),skills,gist:a.gist||null,
    routines:newer(a.routines,b.routines,'updated'),runs:newer(a.runs,b.runs,'t'),exprefs:newer(a.exprefs,b.exprefs,'updated'),exuser:newer(a.exuser,b.exuser,'updated'),progs:newer(a.progs,b.progs,'updated')};
}
function mergeEntry(o,e){ // the same run in two copies: the fuller one wins, and no mark or comment from either is lost
  const ec=e.grade==='clean'||(!e.grade&&e.clean), oc=o.grade==='clean'||(!o.grade&&o.clean);
  const win=(e.asked||0)>(o.asked||0)||(ec&&!oc)||(e.secs||0)>(o.secs||0)?e:o, lose=win===e?o:e;
  const cl=(ec||oc)?(win===e?ec:oc)?win:lose:null; // a Clean mark on either copy is kept
  const grade=cl?'clean':win.grade||lose.grade, note=win.note||lose.note, m={...lose,...win};
  delete m.grade; delete m.clean; delete m.cleanPct; delete m.note;
  if(grade) m.grade=grade; if(cl){ if(cl.clean!=null) m.clean=cl.clean; if(cl.cleanPct!=null) m.cleanPct=cl.cleanPct; }
  if(note) m.note=note;
  ['secs','passes'].forEach(k=>{const v=Math.max(o[k]||0,e[k]||0); if(v||k in m) m[k]=v;}); // one copy may have seen more of it
  Object.keys(o).forEach(k=>delete o[k]); Object.assign(o,m);
}
function relink(){ if(lg.last) lg.last=findEntry(lg.last.id)||lg.last; } // merging copies entries; keep pointing at the live one
const exportable=()=>({v:1,sessions:LOG.sessions,skills:LOG.skills,routines:LOG.routines,runs:LOG.runs,exprefs:LOG.exprefs,exuser:LOG.exuser,progs:LOG.progs||{}});
function exportLog(){
  const blob=new Blob([JSON.stringify(exportable(),null,1)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`fretmap-log-${dayKey(now())}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function importLog(text){
  let o; try{o=JSON.parse(text);}catch(e){return 'That file isn’t a Fretmap log.';}
  if(!o||o.v!==1||!Array.isArray(o.sessions)) return 'That file isn’t a Fretmap log.';
  LOG=mergeLogs(LOG,o); relink(); saveLog(); return '';
}
