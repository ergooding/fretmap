  if(what==='recent'){ const L=TUH.links||{};
    const conv=c=>{const h=tuHist().filter(h=>h.c===c&&h.k==='said'); const n=h.filter(h=>h.note).map(h=>h.note); return n.length?n.slice(-2).join('; '):h.length?`talked about: ${h[h.length-1].x.slice(0,80)}`:'';};
    return {entries:E.slice(-15).reverse().map(e=>({id:e.id,result:tuEntryText(e),...(L[e.id]?{conversation:L[e.id],talk:conv(L[e.id])}:{})})),
      songLoops:TUH.items.filter(h=>h.k==='res'&&h.t0>=since).slice(-10).reverse().map(h=>`${dayText(h.t0)}: ${h.songName} ${h.what} at ${h.pct}% of ${h.to}%${h.done?', reached':''}`)}; }
  if(what==='tempo_trend'){ const by={}; E.filter(e=>e.t>=since).forEach(e=>{(by[e.skill]=by[e.skill]||[]).push(e);});
    const rows=Object.entries(by).map(([id,es])=>{const cl=es.filter(e=>e.clean), f=cl[0], l=cl[cl.length-1], best=cl.reduce((m,e)=>Math.max(m,e.clean),0);
      return {skill:nm(id),times:es.length,minutes:Math.round(es.reduce((n,e)=>n+e.secs,0)/60),played:`${es[0].bpm[0]} bpm on ${dayText(es[0].t)} to ${es[es.length-1].bpm[1]} bpm on ${dayText(es[es.length-1].t)}`,
        clean:cl.length?`first ${f.clean} bpm (${dayText(f.t)}), last ${l.clean} (${dayText(l.t)}), best ${best}`:'never marked clean',
        trend:cl.length<2?'too few clean marks to say':l.clean>f.clean?'faster':l.clean<f.clean?'slower':'level'};}).sort((a,b)=>b.times-a.times).slice(0,12);
    return {days,skills:rows.length?rows:'Nothing practiced in that time.'}; }
  if(what==='stale'){ const last={}; tuEntries().filter(e=>tuSkillMatch(e.skill,x.about)).forEach(e=>{const o=last[e.skill]||{n:0,best:0}; last[e.skill]={t:e.t,n:o.n+1,best:Math.max(o.best,e.clean||0)};});
    const rows=Object.entries(last).filter(([,o])=>o.t<since&&(o.n>=2||o.best)).sort((a,b)=>a[1].t-b[1].t).slice(0,12).map(([id,o])=>`${nm(id)}: last played ${dayText(o.t)}, ${o.n} time${o.n>1?'s':''}${o.best?`, best clean ${o.best} bpm`:''}`);
    const loops=Object.values(LOG.routines||{}).filter(r=>!r.gone).flatMap(r=>r.items.filter(it=>it.ex==='gploop'&&it.set&&it.set.now&&it.set.now<it.set.to).map(it=>({r,it}))).filter(({r})=>(r.updated||0)<since).map(({r,it})=>`${r.name}: song loop bars ${it.set.a}–${it.set.b} left at ${it.set.now}% of ${it.set.to}%`);
    return {notPlayedFor:`${days} days`,skills:rows.length?rows:'Nothing has gone stale.',...(loops.length?{songLoops:loops}:{})}; }
  if(what==='hardest_changes'){ // changes from the progressions practiced: how fast they are clean, and what was said about them
    const pairs=new Map(), notes=tuHist().filter(h=>h.k==='said'&&h.note);
    E.filter(e=>e.prog&&e.t>=since).forEach(e=>{const p=(LOG.progs||{})[e.prog]; if(!p||!p.bars) return; const n=p.bars.map(b=>b.name);
      for(let i=1;i<n.length;i++){ if(n[i]===n[i-1]) continue; const k=[n[i-1],n[i]].sort().join(' ↔ '), o=pairs.get(k)||{k,a:n[i-1],b:n[i],times:0,best:0,last:0};
        o.times++; o.best=Math.max(o.best,e.clean||0); o.last=Math.max(o.last,e.t); pairs.set(k,o);} });
    const said=(a,b)=>notes.filter(h=>{const t=tuToks(`${h.note} ${h.x}`); return t.includes(a.toLowerCase())&&t.includes(b.toLowerCase());}).slice(-2).map(h=>`${dayText(h.t0)}: ${h.note}`);
    let song=null; try{ const g=st.gp&&st.gp.tab?st.gp.keep:st.gp; if(g&&g.song&&!g.off){const g1=st.gp; st.gp=g; try{const a=tuAbout().bars||[1,g.song.bars.length]; song=tuSongInfo({what:'changes',from_bar:a[0],to_bar:a[1]});}finally{st.gp=g1;}} }catch(e){}
    const rows=[...pairs.values()].sort((p,q)=>(p.best||0)-(q.best||0)||q.times-p.times).slice(0,10).map(p=>({change:p.k,practiced:p.times,bestClean:p.best?`${p.best} bpm`:'never clean',last:dayText(p.last),...(said(p.a,p.b).length?{notes:said(p.a,p.b)}:{})}));
    return {fromPractice:rows.length?rows:'No chord progressions practiced in that time.',...(song&&song.hardestFirst?{openSongByFingerMovement:song.hardestFirst}:{}),
      notesAboutChanges:notes.filter(h=>/→|↔|\bto\b|change/i.test(h.note)).slice(-6).map(tuNoteLine)}; }
  if(what==='known'){ // everything ever practiced, for building an explanation on what the player already knows
    const by={}; E.forEach(e=>{const o=by[e.skill]||(by[e.skill]={n:0,secs:0,best:0,last:0}); o.n++; o.secs+=e.secs||0; o.best=Math.max(o.best,e.clean||0); o.last=Math.max(o.last,e.t);});
    const drills=Object.entries(by).sort((p,q)=>q[1].n-p[1].n).slice(0,25).map(([id,o])=>`${nm(id)}: ${o.n} time${o.n>1?'s':''}, ${Math.round(o.secs/60)} min, last ${dayText(o.last)}, ${o.best?`best clean ${o.best} bpm`:'never marked clean'}`);
    const pids=[...new Set(E.map(e=>e.prog).filter(Boolean))], progs=pids.map(id=>(LOG.progs||{})[id]).filter(p=>p&&p.bars).slice(0,12).map(p=>`${p.name}: ${p.bars.map(b=>b.name).join(' → ')}`);
    const notes=tuHist().filter(h=>h.k==='said'&&h.note).slice(-12).map(tuNoteLine);
    return {drills:drills.length?drills:'Nothing practiced yet.',...(progs.length?{progressionsPlayed:progs}:{}),...(notes.length?{yourNotes:notes}:{}),also:'About the player (in the instructions) is in their own words.'}; }
  return {error:'what must be one of: recent, tempo_trend, stale, hardest_changes, known.'};
}
function tuNotesHere(){ // takeaways from earlier conversations about what's open now, for the context
  const a=tuAbout(); if(!a.song&&!a.file&&!a.skill) return null;
  const N=tuHist().filter(h=>h.k==='said'&&h.note&&h.c!==st.tu.cid&&h.about&&(a.file&&h.about.file===a.file||a.song&&h.about.song===a.song||!a.file&&a.skill&&h.about.skill===a.skill));
  return N.length?N.slice(-6).map(tuNoteLine):null;
}
// ---- search by meaning (Evan chose an in-browser model, 2026-12-13): off until turned on in the tutor's settings. Then
// transformers.js (jsDelivr) and a small sentence model (Hugging Face, about 23 MB) are fetched once, cached by the browser,
// and run here; nothing the player writes leaves the browser for this. Each exchange's text becomes a vector kept in
// IndexedDB 'fretmap-tutor-vec' (local only, like the history). Tests set window.__fretEmbed in place of the model.
const TU_VLIB='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2', TU_VMODEL='Xenova/all-MiniLM-L6-v2', TU_VMIN=0.3;
