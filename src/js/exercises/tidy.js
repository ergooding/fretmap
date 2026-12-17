// ---- Tidy up (Evan, 2026-12-17; mockup https://claude.ai/artifact/NmgeKjEDQFEFZbAiofGisn): one list of everything the player made
// (sessions, their own exercises, their own progressions, jams), searched as you type (st.tdQ, #tdFind) and filtered by kind, maker and last played, picked many at a time and
// deleted together, with Undo for this visit. Deletes work as the single ones do: sessions, exercises and progressions are marked gone
// (so the delete syncs), a jam's take and audio leave IndexedDB (Undo puts back the copy held in st.tdUndo). Built-in exercises
// aren't listed. st.tidy shows it in the Exercises tab's main column; st.tdF the filters, st.tdSel the picked keys.
const TD_KINDS=[['all','All'],['r','Sessions'],['u','Exercises'],['p','Progressions'],['j','Jams']];
const TD_BYS=[['any','Anyone'],['tutor','The tutor'],['you','You']];
const TD_WHENS=[['any','Any time'],['never','Never'],['old','Over 30 days ago']];
const TD_OLD=30*864e5;
function tdItems(){ // [{key:'r:id', k, name, detail, by, song, made, last, used}]; last 0 = never played
  const E=LOG.sessions.flatMap(s=>s.entries||[]), keep=routines(), out=[];
  const byRid=new Map(), byUid=new Map(); E.forEach(e=>{ if(e.rid) byRid.set(e.rid,Math.max(byRid.get(e.rid)||0,e.t||0)); if(e.uid) byUid.set(e.uid,Math.max(byUid.get(e.uid)||0,e.t||0)); });
  const usedBy=f=>keep.filter(r=>r.items.some(f)).length, uses=n=>n?`${n} session${n>1?'s':''}`:'';
  keep.forEach(r=>{ const sid=routineSong(r), n=r.items.length;
    out.push({key:'r:'+r.id,k:'r',name:r.name,detail:`${n} step${n===1?'':'s'}`,by:r.from==='tutor'?'tutor':'you',song:sid?LOG.skills[sid].name:'',
      made:r.created||0,last:Math.max(runOf(r).t||0,byRid.get(r.id)||0),used:''}); });
  Object.values(LOG.exuser||{}).filter(u=>!u.gone).forEach(u=>{ const id='u:'+u.id, X=exOf(id); if(!X) return;
    const uids=keep.flatMap(r=>r.items.filter(x=>x.ex===id).map(x=>x.uid));
    out.push({key:id,k:'u',name:X.name,detail:'Drill setup',by:'you',song:'',made:u.created||0,last:Math.max(0,...uids.map(x=>byUid.get(x)||0)),used:uses(usedBy(x=>x.ex===id))}); });
  Object.values(LOG.progs||{}).filter(p=>p&&!p.gone&&p.id).forEach(p=>{ const tag=`:${p.id}:`;
    out.push({key:'p:'+p.id,k:'p',name:p.name,detail:(p.bars||[]).map(b=>b.name).join(' '),by:p.from==='tutor'?'tutor':'you',song:'',made:p.created||p.updated||0,
      last:Math.max(0,...E.filter(e=>String(e.skill||'').includes(tag)).map(e=>e.t||0)),used:uses(usedBy(x=>(x.set||{}).prog===p.id))}); });
  (typeof jmList==='function'?jmList():[]).forEach(m=>{ const J=m.jn&&!m.jn.err?m.jn:null;
    out.push({key:'j:'+m.id,k:'j',name:m.file||'Jam',detail:`${minSec(m.secs||0)}${J?` · ${J.key.name} · ${Math.round(J.bpm)} bpm`:''}`,by:'you',song:'',made:m.at||0,last:m.at||0,used:''}); });
  return out;
}
const TD_KIND_N={r:'session',u:'exercise',p:'progression',j:'jam'};
function tdShown(items){ const F=st.tdF, t=now(), q=(st.tdQ||'').trim().toLowerCase().split(/\s+/).filter(Boolean); // every word typed must be in the row
  const hit=x=>{ const h=[x.name,x.detail,x.song,TD_KIND_N[x.k],x.by==='tutor'?'tutor':'you'].join(' ').toLowerCase(); return q.every(w=>h.includes(w)); };
  return items.filter(x=>hit(x)&&(F.kind==='all'||x.k===F.kind)&&(F.by==='any'||x.by===F.by)&&(F.when==='any'||(F.when==='never'?!x.last:x.last&&t-x.last>TD_OLD)))
    .sort((a,b)=>(a.last||-1)-(b.last||-1)||(a.made||0)-(b.made||0)); }
const TD_NAME={r:['session','sessions'],u:['exercise','exercises'],p:['progression','progressions'],j:['jam','jams']};
function tdCount(xs){ return ['r','u','p','j'].map(k=>{const n=xs.filter(x=>x.k===k).length; return n?`${n} ${TD_NAME[k][n>1?1:0]}`:'';}).filter(Boolean).join(', '); }
function tidyHTML(){
  return `<section class="exopen tidy"><div class="exs-head"><span class="st-lab">Tidy up</span><span class="hint">Your sessions, exercises, progressions and jams, in one list.</span><span class="sp"></span><button class="btn primary" data-act="tdclose" data-tip="Close Tidy up and go back to your session.">Done</button></div>
    <input type="search" class="sl-find" id="tdFind" placeholder="Search by name, chords, song…" value="${esc(st.tdQ||'')}" aria-label="Search what you’ve made" autocomplete="off">
    <div class="tdbody" id="tdBody">${tdBodyHTML()}</div></section>`;
}
function tdBodyHTML(){ // everything under the search box, redrawn on each letter typed (the box keeps its focus)
  if(!st.tdF) st.tdF={kind:'all',by:'any',when:'any'}; if(!st.tdSel) st.tdSel=new Set();
  const all=tdItems(), keys=new Set(all.map(x=>x.key)); [...st.tdSel].forEach(k=>{if(!keys.has(k)) st.tdSel.delete(k);});
  const shown=tdShown(all), pk=all.filter(x=>st.tdSel.has(x.key)), F=st.tdF;
  const seg=(f,opts,lab)=>`<span class="tdf"><span class="st-lab">${lab}</span><span class="seg" role="group" aria-label="${lab}">${opts.map(([v,l])=>`<button data-act="tdf" data-f="${f}" data-v="${v}" aria-pressed="${F[f]===v}">${l}</button>`).join('')}</span></span>`;
  const kept=new Set(routines().filter(r=>!st.tdSel.has('r:'+r.id)).map(r=>r.id));
  const hurt=pk.filter(x=>(x.k==='u'||x.k==='p')&&routines().some(r=>kept.has(r.id)&&r.items.some(it=>x.k==='u'?it.ex===x.key:(it.set||{}).prog===x.key.slice(2))));
  const warn=hurt.map(x=>x.k==='u'?`${esc(x.name)} comes out of the sessions you’re keeping.`:`Steps that play ${esc(x.name)} will play another progression.`).join(' ');
  const U=st.tdUndo, n=pk.length;
  const row=x=>`<button class="tdrow" data-act="tdpick" data-k="${esc(x.key)}" aria-pressed="${st.tdSel.has(x.key)}" data-tip="${st.tdSel.has(x.key)?'Unpick':'Pick'} ${esc(x.name)}.">
    <span class="tdbox" aria-hidden="true"></span><span class="tdn"><b>${esc(x.name)}</b><small>${esc(x.detail)}</small></span><span>${TD_NAME[x.k][0][0].toUpperCase()+TD_NAME[x.k][0].slice(1)}</span>
    <span>${x.by==='tutor'?'The tutor':'You'}</span><span class="tdm">${esc(x.song)}</span><span class="tdm">${x.made?dayText(x.made):''}</span><span class="${x.last?'':'tdnever'}">${x.last?dayText(x.last):'Never'}</span><span class="tdm">${x.used}</span></button>`;
  const on=shown.filter(x=>st.tdSel.has(x.key)).length, all3=!shown.length?'false':on===shown.length?'true':on?'mixed':'false';
  return `<div class="tdfs">${seg('kind',TD_KINDS,'Kind')}${seg('by',TD_BYS,'Made by')}${seg('when',TD_WHENS,'Last played')}</div>
    <div class="tdbar"><button class="tdsel" data-act="tdall" aria-pressed="${all3}"${shown.length?'':' disabled'} data-tip="${all3==='true'?'Unpick every row shown.':'Pick every row the search and filters show.'}"><span class="tdbox" aria-hidden="true"></span>Select all${shown.length?` ${shown.length}`:''}</button>
      <b>${n?`${n} picked: ${tdCount(pk)}`:'Pick rows to delete'}</b><button class="chip" data-act="tdnone"${n?'':' disabled'} data-tip="Unpick everything.">Clear</button><span class="sp"></span>
      ${n?`<button class="btn danger" data-act="tdask" data-tip="Delete what you picked. You’ll confirm first.">Delete ${n}…</button>`:''}</div>
    ${st.tdAsk&&n?`<div class="exconfirm" role="alertdialog" aria-label="Delete ${n} picked"><span><b>Delete ${tdCount(pk)}?</b> ${warn} Your practice log and ✓ progress stay, and you can undo.</span><span class="row"><button class="btn" data-act="tdno" data-tip="Keep them.">Cancel</button><button class="btn danger" data-act="tdyes" data-tip="Delete them, on every device that syncs (jams are only in this browser).">Delete</button></span></div>`:''}
    ${U?`<p class="hint exundo" role="status">${U.busy?'Deleting…':`Deleted ${esc(U.text)}.`} ${U.busy?'':`<button class="chip" data-act="tdundo" data-tip="Put back everything you just deleted.">Undo</button>`}</p>`:''}
    <div class="tdlist" role="group" aria-label="Your things"><div class="tdrow tdhead" aria-hidden="true"><span></span><span>Name</span><span>Kind</span><span>Made by</span><span>Song</span><span>Made</span><span>Last played</span><span>Used in</span></div>
      ${shown.map(row).join('')||`<p class="hint">Nothing matches ${st.tdQ&&st.tdQ.trim()?'this search':'these filters'}.</p>`}</div>
    <p class="hint">Starting points and Ear exercises are built in and aren’t listed. The ones you’ve played least recently are at the top.</p>`;
}
async function tdDelete(){
  const all=tdItems(), pk=all.filter(x=>st.tdSel.has(x.key)); if(!pk.length) return;
  const U={text:tdCount(pk),r:[],u:[],p:[],j:[],busy:true}, t=now(), id=x=>x.key.slice(2);
  st.tdSel=new Set(); st.tdAsk=false; st.tdUndo=U;
  pk.filter(x=>x.k==='r').forEach(x=>{ const r=LOG.routines[id(x)]; U.r.push(JSON.parse(JSON.stringify(r))); r.gone=true; r.items=[]; r.updated=t;
    if(st.ex&&st.ex.rid===r.id) st.ex=null; if(saved.rid===r.id) saved.rid=null; });
  pk.filter(x=>x.k==='u').forEach(x=>{ const u=LOG.exuser[id(x)], at=[];
    routines().forEach(r=>r.items.forEach((it,k)=>{ if(it.ex===x.key) at.push({rid:r.id,k,it}); }));
    routines().forEach(r=>{ const n=r.items.length; r.items=r.items.filter(it=>it.ex!==x.key); if(r.items.length!==n) r.updated=t; });
    U.u.push({u:{...u},at}); Object.assign(u,{gone:true,updated:t}); if(st.ex&&st.ex.ex===x.key) st.ex=null; });
  pk.filter(x=>x.k==='p').forEach(x=>{ const p=LOG.progs[id(x)]; U.p.push({...p}); mineDelete(p.id); });
  saveLog(); save(); render();
  const js=pk.filter(x=>x.k==='j').map(id);
  if(js.length){
    for(const j of js){ const m=LS.metas.find(x=>x.id===j); if(!m) continue; let bytes=null; try{ bytes=await lsAudio(j); }catch(e){} U.j.push({m,bytes}); }
    if(js.some(j=>st.gp&&st.gp.jam===j)){ if(LS.pb&&js.includes(LS.pb.id)) lsPbStop(); lsView(null); exEnd(); }
    try{ await lsDel(js); await lsLoad(); }catch(e){}
  }
  U.busy=false; render(); if(typeof jmShow==='function') jmShow();
}
async function tdUndoIt(){
  const U=st.tdUndo; if(!U||U.busy) return; st.tdUndo=null; const t=now();
  U.r.forEach(r=>{ LOG.routines[r.id]={...r,gone:false,updated:t}; });
  U.u.forEach(({u,at})=>{ LOG.exuser[u.id]={...u,gone:false,updated:t};
    at.forEach(({rid,k,it})=>{ const r=LOG.routines[rid]; if(!r||r.gone||r.items.some(x=>x.uid===it.uid)) return; r.items.splice(Math.min(k,r.items.length),0,it); r.updated=t; }); });
  U.p.forEach(p=>{ LOG.progs[p.id]={...p,gone:false,updated:t}; });
  saveLog(); render();
  if(U.j.length){ for(const {m,bytes} of U.j){ try{ await lsPut(m,bytes); }catch(e){} } await lsLoad(); render(); if(typeof jmShow==='function') jmShow(); }
}
function tdAct(act,b){
  if(act==='tdopen'){ st.tidy=true; st.exEdit=false; st.tdAsk=false; render(); return true; }
  if(act==='tdclose'){ st.tidy=false; st.tdAsk=false; st.tdSel=new Set(); st.tdQ=''; render(); return true; }
  if(act==='tdf'){ st.tdF[b.dataset.f]=b.dataset.v; st.tdAsk=false; render(); return true; }
  if(act==='tdpick'){ const k=b.dataset.k; st.tdSel.has(k)?st.tdSel.delete(k):st.tdSel.add(k); st.tdAsk=false; render(); return true; }
  if(act==='tdall'){ const sh=tdShown(tdItems()), all=sh.length&&sh.every(x=>st.tdSel.has(x.key)); sh.forEach(x=>all?st.tdSel.delete(x.key):st.tdSel.add(x.key)); st.tdAsk=false; render(); return true; }
  if(act==='tdnone'){ st.tdSel=new Set(); st.tdAsk=false; render(); return true; }
  if(act==='tdask'){ st.tdAsk=true; render(); return true; }
  if(act==='tdno'){ st.tdAsk=false; render(); return true; }
  if(act==='tdyes'){ tdDelete(); return true; }
  if(act==='tdundo'){ tdUndoIt(); return true; }
  return false;
}
