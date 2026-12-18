// ---- the Exercises tab (Evan approved layout A, 2026-12-14; mockup https://claude.ai/artifact/8LT9VpMCuauqQ8Ha6ok7vj): pick up where
// you stopped and your sessions grouped by song on the left, the open session in the middle (steps under the tutor's kinds, with
// Focus and Move on when), this session's practice below it; the library is the + quick add beside Edit (exQuickAdd)
const kindLabel=k=>{try{return TU_KIND[k]||'';}catch(e){return '';}}; // the tutor's section comes later in the file
const talkText=t=>{try{return tuText(t);}catch(e){return esc(t);}};
const isSong=id=>!!id&&!!LOG.skills[id]&&LOG.skills[id].kind==='song'&&!LOG.skills[id].gone;
function routineSong(r){ // the song a session is for: the one it was made or set for, else the file its song loop plays, else a song it names
  if(r.song!==undefined) return isSong(r.song)?r.song:null; // '' = set to no song in Edit
  const songs=songSteps(), lc=x=>String(x||'').toLowerCase().trim();
  for(const it of r.items){ const s=it.set||{};
    if(it.ex==='gploop'&&s.file){const m=songs.find(({s:sk})=>sk.gp&&sk.gp.file===s.file); if(m) return m.id;}
    if(isSong(s.prog)) return s.prog; if(it.ex==='songs'&&isSong(s.song)) return s.song; }
  const names=[lc(r.name),...r.items.map(it=>{const M=mineProg((it.set||{}).prog); return M?lc(M.name):'';}).filter(Boolean)];
  const by=test=>songs.filter(({s})=>lc(s.name).length>=3&&names.some(n=>test(n,lc(s.name)))).sort((a,b)=>b.s.name.length-a.s.name.length)[0];
  const m=by((n,x)=>n.startsWith(x))||by((n,x)=>new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`).test(n));
  return m?m.id:null;
}
function shortName(r,sid){ // a session's name without its song's name in front
  const n=sid&&LOG.skills[sid].name, m=n&&r.name.match(new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\s*[:\\-–—·]\\s*(.+)$`,'i'));
  return m?m[1].charAt(0).toUpperCase()+m[1].slice(1):r.name;
}
function stepRun(o,e){ // is this logged run a run of session step o ({it, E, s})
  const s=o.s;
  if(o.E.loop) return s.tab?e.skill.startsWith(`tab:${gpSlug(s.tab.name||'tab')}:`):/^gp:/.test(e.skill)&&!!e.bars&&e.bars[0]===+s.a&&e.bars[1]===+s.b&&e.skill.split(':')[2]===String(s.ti||0);
  if(isQuiz(o.E)) return e.skill==='iv'&&e.q===s.quiz;
  return o.E.id!=='songs'&&!!e.bpm&&setupRun(s,e);
}
function sessRuns(r){ // this session's runs, newest first: tagged with it (from 2026-12-14), else a run of one of its steps since it was made
  const its=r.items.filter(it=>exOf(it.ex)).map(it=>({it,E:exOf(it.ex),s:fillSet(it.ex,it.set)})), out=[];
  LOG.sessions.forEach(x=>x.entries.forEach(e=>{
    const o=e.rid?e.rid===r.id&&(its.find(o=>o.it.uid===e.uid)||{it:null}):e.t>=(r.created||0)&&its.find(o=>stepRun(o,e));
    if(o) out.push({e,it:o.it});}));
  return out.sort((a,b)=>b.e.t-a.e.t);
}
function runRowHTML(r,{e,it}){
  const sp=(a,u)=>a&&a.length?`${a[0]===a[1]?a[1]:`${a[0]}→${a[1]}`}${u}`:'', g=gradeOf(e), gl=(RESULTS.find(x=>x[0]===g)||[])[1];
  const how=e.skill==='iv'?`${e.right} of ${e.asked} right`:e.pct?sp(e.pct,'%'):sp(e.bpm,' bpm');
  return `<li><span><b>${dayText(e.t)}</b> · ${esc(it?itemLabel(r,it):'a step since removed')}</span><span class="exrun-r">${Math.max(1,Math.round((e.secs||0)/60))} min${how?` · ${how}`:''}${gl?` · <b class="${g==='clean'?'ok':''}">${gl}</b>`:''}${e.note?` · <span class="exrun-n">“${esc(e.note)}”</span>`:''}${LS.byE.has(e.id)?` <button class="icon sm" data-act="gplsopen" data-id="${LS.byE.get(e.id)}" aria-label="Play the take" data-tip="Play the take recorded on this run, on the highway with its marks.">▶</button>`:''}</span></li>`;
}
function exItemHTML(r,it,k,next){
  const E=exOf(it.ex); if(!E) return ''; // a saved setup you deleted
  const s=fillSet(it.ex,it.set), pr=stepProgress(E,s), all=pr.done, name=esc(itemLabel(r,it)), t=it.tip||{};
  const mk=all?'<span class="mk ok">✓</span>':next?'<span class="mk">▶</span>':`<span class="mk">${k+1}</span>`;
  if(st.exEdit&&st.cedit&&st.cedit.uid===it.uid) return ceditHTML(r,it,k);
  if(st.exEdit) return `<div class="exi edit" draggable="true" data-i="${k}"><span class="grip" aria-hidden="true">⋮⋮</span>
    <span class="tx"><b>${name}</b>${sumChips(E,s)}<small>${goalText(E,s)}</small></span>
    <span class="row exi-acts"><button class="icon sm" data-act="exup" data-i="${k}" aria-label="Move up" data-tip="Move ${name} up."${k?'':' disabled'}>↑</button><button class="icon sm" data-act="exdown" data-i="${k}" aria-label="Move down" data-tip="Move ${name} down."${k<r.items.length-1?'':' disabled'}>↓</button>
    ${E.loop?'':`<button class="chip" data-act="excusti" data-i="${k}" data-tip="Change where ${name} starts here and its goal. It opens right in the list.">Customize</button>`}<button class="icon sm" data-act="exdel" data-i="${k}" aria-label="Remove" data-tip="Remove ${name} from ${esc(r.name)}. Your progress stays.">✕</button></span></div>`;
  const kd=kindLabel(t.kind);
  return `<div class="exi${next?' next':''}">${mk}<span class="tx">${kd?`<span class="exkind">${kd}</span>`:''}<b>${name}</b>${sumChips(E,s)}<small>${goalText(E,s)}</small>
    ${t.focus?`<small class="extalk"><b>Focus:</b> ${talkText(t.focus)}</small>`:''}${t.moveOn?`<small class="extalk"><b>Move on when:</b> ${talkText(t.moveOn)}</small>`:''}
    <span class="exprog"><span class="bar"><i style="width:${Math.round(pr.frac*100)}%"></i></span><small>${pr.text}</small></span></span>
    <span class="row exi-go"><button class="btn" data-act="exitem" data-i="${k}" data-tip="Open ${name} in ${isQuiz(E)?'Quiz':'Drill'}, set up as this session has it.">Start</button><button class="icon sm exi-del" data-act="exdel" data-i="${k}" aria-label="Remove ${name}" data-tip="Remove ${name} from ${esc(r.name)}. Your progress stays, and you can undo.">✕</button></span></div>`;
}
function exStepsHTML(r,at){ // the steps, each with the tutor's kind (Chords, Lead, Lead over the chords, The song) on it
  return r.items.map((it,k)=>exItemHTML(r,it,k,at===k)).join('');
}
const foldAt=(k,sum,body,open)=>`<details class="fold" data-fold="${k}"${(saved.fold[k]===undefined?open:!saved.fold[k])?' open':''}><summary>${sum}</summary>${body}</details>`; // like fold, but starts shut unless open
function exSessBtn(x,r,sid){
  const run=runOf(x), fin=runDone(x), n=shortName(x,sid);
  return `<button class="exsess-item" data-act="exsel" data-id="${esc(x.id)}" aria-pressed="${!!r&&x.id===r.id}" data-tip="Open ${esc(x.name)}."><b>${esc(n)}</b><small>${x.items.length} step${x.items.length===1?'':'s'} · ${run.t?`${dayText(run.t)} · ${fin?'finished':`stopped at ${(run.at||0)+1}`}`:'not played yet'}</small></button>`;
}
function exGroupsHTML(r){ // your sessions by song, the ones with no song, then the finished ones; a search lists every match instead
  const list=routines(), q=(st.exQ||'').trim().toLowerCase(), song=new Map(list.map(x=>[x.id,routineSong(x)]));
  const sname=x=>song.get(x.id)?LOG.skills[song.get(x.id)].name:'';
  if(q){const hit=list.filter(x=>(x.name+' '+sname(x)).toLowerCase().includes(q));
    return hit.length?hit.map(x=>exSessBtn(x,r,null)).join(''):'<p class="hint">No session matches.</p>';}
  const last=x=>runOf(x).t||x.created||0, groups=new Map(), done=[];
  list.forEach(x=>{if(runDone(x)&&!(r&&x.id===r.id)) {done.push(x); return;} const g=song.get(x.id)||''; if(!groups.has(g)) groups.set(g,[]); groups.get(g).push(x);});
  const order=[...groups.keys()].sort((a,b)=>(!a)-(!b)||Math.max(...groups.get(b).map(last))-Math.max(...groups.get(a).map(last)));
  const grp=(k,label,xs,sid)=>{const t=Math.max(...xs.map(x=>runOf(x).t||0)), has=!!sid&&!!r&&xs.some(x=>x.id===r.id); // only the open session's song starts open
    return foldAt(k,`<b title="${esc(label)}">${esc(label)}</b><small>${xs.length}${t?` · ${dayText(t)}`:''}</small>`,`<div class="exsess-list">${xs.sort((a,b)=>last(b)-last(a)).map(x=>exSessBtn(x,r,sid)).join('')}</div>`,has);};
  return order.map(g=>grp(`exg:${g||'none'}`,g?LOG.skills[g].name:'Not tied to a song',groups.get(g),g||null)).join('')
    +(done.length?grp('exg:done','Finished',done,null):'');
}
function exQuickAdd(r){ // the + beside Edit (Evan, 2026-12-17: the library folded at the foot of the page opened into empty space):
  // a dropdown of every exercise (Starting points, Yours, Ear) with Try and + Add, and + Build an exercise; adding closes it
  const open=st.pmenu==='exqa', mine=userExs();
  const row=E=>{
    const inR=r.items.some(x=>x.ex===E.id), del=E.user&&st.exDel===E.id;
    const blurb=E.id==='songs'?'A song · its own strum':isQuiz(E)?'Name it · find it':'';
    return `<div class="extile exqa-r${inR?' in':''}" draggable="true" data-ex="${esc(E.id)}"><span class="tx"><b>${esc(E.name)}</b>${inR?'<span class="intag">In this session</span>':''}${blurb?`<small>${blurb}</small>`:sumChips(E,fillSet(E.id))}</span>
      <span class="et-f"><button class="chip" data-act="extry" data-ex="${esc(E.id)}" data-tip="Try ${esc(E.name)} on its own, outside a session.">Try</button>
      <button class="chip add" data-act="exadd" data-ex="${esc(E.id)}" data-tip="Add ${esc(E.name)} to the end of ${esc(r.name)}${inR?' again, with its own settings':''}.">${inR?'+ Again':'+ Add'}</button>
      ${E.user?`<button class="${del?'btn danger sm':'icon sm'}" data-act="exudel" data-ex="${esc(E.id)}" aria-label="Delete ${esc(E.name)}" data-tip="${del?`Delete ${esc(E.name)} for good, and take it out of every session.`:`Delete ${esc(E.name)}. Click again to confirm.`}">${del?'Delete':'✕'}</button>`:''}</span></div>`;};
  const menu=open?`<div class="smenu exqa-m" role="menu" aria-label="Add an exercise to ${esc(r.name)}"><p class="hint">Each one opens the same rows in Drill, set up its way.</p>
    <div class="mg"><small>Starting points</small>${EXS.filter(E=>E.grp==='Starting points').map(row).join('')}</div>
    <div class="mg"><small>Yours</small>${mine.length?mine.map(row).join(''):'<p class="hint">Set Drill up the way you like, then Save as a new exercise, and it shows up here.</p>'}</div>
    <div class="mg"><small>Ear</small>${EXS.filter(E=>E.grp==='Ear').map(row).join('')}</div>
    <button class="chip add" data-act="exbuild" data-tip="Open Drill with its rows, to build a setup and save it as an exercise of your own.">+ Build an exercise</button></div>`:'';
  return `<span class="exqa-w"><button class="icon exqa" data-act="pmenu" data-m="exqa" aria-haspopup="menu" aria-expanded="${open}" aria-label="Add an exercise" data-tip="Add an exercise to ${esc(r.name)}: starting points, your own, ear training, or build a new one.">+</button>${menu}</span>`;
}
function exPageHTML(){
  const list=routines(), r=openRoutine(), today=mins(entriesSince(startOfDay(now())));
  const pick=list.filter(x=>runOf(x).t&&!runDone(x)&&x.items.length&&!(r&&x.id===r.id)).sort((a,b)=>runOf(b).t-runOf(a).t)[0]; // the open session has its own Resume
  const pat=pick?Math.min(runOf(pick).at||0,pick.items.length-1):0;
  const sess=`<section class="exsess">${pick?`<div class="expick"><p class="st-lab">Pick up where you stopped</p><b>${esc(pick.name)}</b>
      <small>${dayText(runOf(pick).t)} · stopped at ${pat+1} of ${pick.items.length}, ${esc(itemLabel(pick,pick.items[pat]))}</small>
      <span><button class="btn primary" data-act="expick" data-id="${esc(pick.id)}" data-tip="Open step ${pat+1} of ${esc(pick.name)}, where you stopped.">▶ Resume at ${pat+1}</button></span></div>`:''}
    <input type="search" class="sl-find" id="exFind" placeholder="Find a session or song (${list.length})" value="${esc(st.exQ||'')}" aria-label="Find a session or song" autocomplete="off">
    ${(()=>{const R=list.filter(x=>x.rekey&&x.rekey.state==='new'); return R.length?`<p class="hint" role="status">Moved to their song’s key: ${R.map(x=>`${esc(x.name)} (${esc(x.rekey.from)} → ${esc(x.rekey.to)})`).join('; ')}. Open one to keep it or undo it.</p>`:'';})()}
    <p class="st-lab">Practice sessions, by song</p><div class="exgroups" id="exGroups">${exGroupsHTML(r)}</div>
    <button class="exsess-item add" data-act="exnew" data-tip="Start a new practice session and name it.">+ New session</button>
    <button class="exsess-item add" data-act="tdopen" aria-pressed="${!!st.tidy}" data-tip="List everything you’ve made (sessions, exercises, progressions, jams) to pick many and delete them at once.">Tidy up…</button>
    <p class="hint">${today} min practiced today. A clean run at the goal tempo counts in every session.</p></section>`;
  let open='';
  if(st.tidy) open=tidyHTML();
  else if(!r) open=`<section class="exopen"><p class="hint">No practice sessions yet. Make one with + New session, then add exercises with the + beside Edit.</p></section>`;
  else if(st.exEdit){
    const sid=routineSong(r);
    open=`<section class="exopen"><div class="exs-head"><span class="st-lab">Edit session</span><span class="sp"></span>${exQuickAdd(r)}<button class="btn primary" data-act="exdone" data-tip="Finish editing.">Done</button></div>
      <label class="st-lab" for="exName">Name</label><input id="exName" value="${esc(r.name)}" maxlength="60" aria-label="Session name">
      <label class="st-lab" for="exSong">Song</label><select id="exSong" aria-label="The song this session is for">${[['','No song'],...songSteps().map(({id,s})=>[id,s.name])].map(([v,l])=>`<option value="${esc(v)}"${(sid||'')===v?' selected':''}>${esc(l)}</option>`).join('')}</select>
      <div class="exlist" id="exList">${r.items.map((it,k)=>exItemHTML(r,it,k,false)).join('')||'<p class="hint">No exercises yet. Add some with the + up here.</p>'}</div>
      ${st.exUndo&&st.exUndo.rid===r.id&&exOf(st.exUndo.it.ex)?`<p class="hint exundo" role="status">Removed ${exOf(st.exUndo.it.ex).name}. <button class="chip" data-act="exundo" data-tip="Put ${exOf(st.exUndo.it.ex).name} back where it was.">Undo</button></p>`:''}
      <div class="row"><button class="chip" data-act="exdup" data-tip="Make a copy of ${esc(r.name)} with the same exercises and settings.">Duplicate session</button><button class="chip" data-act="exrm" data-tip="Delete ${esc(r.name)}. Your ✓ progress stays.">Delete session</button></div>
      ${st.exConfirm?`<div class="exconfirm" role="alertdialog" aria-label="Delete ${esc(r.name)}"><span><b>Delete ${esc(r.name)}?</b> Your ✓ progress stays.</span><span class="row"><button class="btn" data-act="exrmno" data-tip="Keep the session.">Cancel</button><button class="btn danger" data-act="exrmyes" data-tip="Delete ${esc(r.name)} on every device that syncs.">Delete</button></span></div>`:''}</section>`;
  }else{
    const run=runOf(r), fin=runDone(r), at=Math.min(run.at||0,Math.max(0,r.items.length-1)), started=!!run.t&&!fin, sid=routineSong(r);
    const go=r.items.length?(started?`<button class="btn primary" data-act="exresume" data-tip="Open step ${at+1}, where you stopped.">▶ Resume at ${at+1}</button>`:`<button class="btn primary" data-act="exover" data-tip="Start ${esc(r.name)} from its first step.">▶ Start</button>`):'';
    const when=run.t?`last played ${dayText(run.t)}, ${fin?'finished':`stopped at ${esc(itemLabel(r,r.items[at]||r.items[0]||{ex:'box'}))}`}`:'not played yet';
    const sub=[sid?esc(LOG.skills[sid].name):'',r.from==='tutor'?'from the tutor':'',when].filter(Boolean).join(' · ');
    open=`<section class="exopen"><div class="exs-head"><b>${esc(r.name)}</b><span class="sp"></span><button class="icon extrash" data-act="exrm" aria-label="Delete ${esc(r.name)}" aria-expanded="${!!st.exConfirm}" data-tip="Delete ${esc(r.name)} and its exercises. You’ll confirm first, and you can undo. Your ✓ progress stays."><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>${exQuickAdd(r)}<button class="chip" data-act="exedit" data-tip="Rename ${esc(r.name)}, set its song, reorder or remove its steps, and customize each one.">Edit</button>${started?`<button class="btn" data-act="exover" data-tip="Start ${esc(r.name)} again from its first step.">Start over</button>`:''}${go}</div>
      ${st.exConfirm?`<div class="exconfirm" role="alertdialog" aria-label="Delete ${esc(r.name)}"><span><b>Delete ${esc(r.name)}?</b> Your ✓ progress stays.</span><span class="row"><button class="btn" data-act="exrmno" data-tip="Keep the session.">Cancel</button><button class="btn danger" data-act="exrmyes" data-tip="Delete ${esc(r.name)} on every device that syncs.">Delete</button></span></div>`:''}
      <p class="hint">${sub.charAt(0).toUpperCase()+sub.slice(1)}.${sid?` <button class="chip sm" data-act="exsong" data-id="${esc(sid)}" data-tip="Open ${esc(LOG.skills[sid].name)} in the Songs tab.">Open the song</button>`:''}</p>
      ${r.how?fold('exhow','How to use this session',`<p class="hint">${talkText(r.how)}</p>`):''}
      ${tuRekeyHTML(r)}
      <p class="hint">Exercises set to Follow the focus play in the key and position in the bar above.</p>
      <div class="exlist">${exStepsHTML(r,started?at:-1)||'<p class="hint">No exercises yet. Add some with the + up here.</p>'}</div>
      ${st.exUndo&&st.exUndo.rid===r.id&&exOf(st.exUndo.it.ex)?`<p class="hint exundo" role="status">Removed ${exOf(st.exUndo.it.ex).name}. <button class="chip" data-act="exundo" data-tip="Put ${exOf(st.exUndo.it.ex).name} back where it was.">Undo</button></p>`:''}</section>`;
  }
  const RU=!st.tidy&&st.exRmUndo&&LOG.routines[st.exRmUndo.id]&&LOG.routines[st.exRmUndo.id].gone?st.exRmUndo:null;
  if(RU) open=open.replace('<section class="exopen">',`<section class="exopen"><p class="hint exundo" role="status">Deleted ${esc(RU.r.name)}. <button class="chip" data-act="exrmundo" data-tip="Put ${esc(RU.r.name)} back with all its exercises.">Undo</button></p>`);
  const runs=r?sessRuns(r):[];
  const done=r?`<section class="exruns"><p class="st-lab">This session’s practice</p>${runs.length?`<ul class="exrun">${runs.slice(0,8).map(x=>runRowHTML(r,x)).join('')}</ul>${runs.length>8?`<p class="hint">And ${runs.length-8} earlier.</p>`:''}`:'<p class="hint">Nothing played yet. Each run of a step shows up here, from the practice log.</p>'}</section>`:'';
  const lib=`<section class="exlib">${done}
    <p class="psync lsline"><span class="sval">${token()?({working:'Syncing…',ok:`Synced at ${hhmm(sync.at)}.`,err:'<span style="color:var(--bad)">Sync failed.</span>'}[sync.state]||'Gist sync is on.'):'Sync and backup'}</span><button class="chip" data-act="setopen" data-v="data" data-tip="Gist sync, export and import are in Settings › Sync and storage.">Settings ›</button></p></section>`;
  return `<div class="expage">${sess}<div class="exmain">${open}${st.tidy?'':lib}</div></div>`;
}
function exNewRoutine(name,items){
  const id=rid('r'), t=now(), r={id,name,created:t,updated:t,items:items||[]};
  LOG.routines[id]=r; saved.rid=id; saveLog(); save(); return r;
}
const newUid=()=>rid('i');
function exMove(r,from,to){
  if(from===to||from<0||to<0||from>=r.items.length||to>r.items.length) return;
  const [it]=r.items.splice(from,1); r.items.splice(to>from?to-1:to,0,it); touch(r);
}
