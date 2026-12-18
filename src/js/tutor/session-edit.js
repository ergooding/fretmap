// ---- changing what the player already has (Evan, 2026-12-17: the tutor made a new session for every idea; he wants it to tune his
// drills and sessions instead). edit_session changes a saved session (LOG.routines) or, with no session open, Drill's own setup, with
// edit_draft's ops, each checked by tuCheck before it's kept. The open exercise takes the change straight away (still playing, as a
// builder chip does), and the column shows the change with Undo (st.tu.sedit) until the player undoes it or starts a new conversation.
const TU_SE_OPS=['set','unset','add','remove','move','name','how_to_use'];
const tuOwnProg=v=>!!(mineProg(v)||/^song:/.test(v||'')&&LOG.skills[v]&&!LOG.skills[v].gone); // the player's own progression or song
function tuSeItem(it){ // a saved item as a tutor item (propose_session's fields), for the check and the answer
  const s=it.set||{}, tip=it.tip||{}, o={ex:it.ex};
  if(tip.why) o.why=tip.why; if(tip.focus) o.focus=tip.focus; if(tip.moveOn) o.move_on=tip.moveOn;
  if(tip.tempoWhy) o.tempo_why=tip.tempoWhy;
  if(it.ex==='tab'){const T=s.tab||{}; Object.assign(o,{title:T.name,tempo:T.tempo,time:T.time,bars:T.bars,...(T.chords?{chord_names:T.chords}:{}),from:s.from,to:s.to,step:s.step}); return o;}
  if(it.ex==='gploop'){['a','b','from','to','step'].forEach(k=>{if(s[k]!=null) o[k]=s[k];}); return o;}
  const f=TU_FIELDS[it.ex]; if(!f){if(s.goal!=null) o.goal=s.goal; return o;} // Your songs, the quiz, a setup of yours: the goal only
  const S=fillSet(it.ex,s), line=it.ex!=='prog'||isLinePlan(S.plan);
  for(const k of f){ if(k==='chords') continue;
    if(k==='rpat'){if(strums(S)) o.rpat=S.sbg==='boom'?'boom':S.rpat; continue;} // only where the plan uses it, as tuCheck wants
    if(k==='pick'){if(picks(S)&&s.pick!=null) o.pick=s.pick; continue;}
    if((k==='pattern'||k==='tech')&&!line) continue;
    if(s[k]!=null) o[k]=s[k]; }
  return o;
}
function tuSeIn(set,fn){ // run fn in the item's own key and scale (positions and the theory checks follow them), then put the page back
  const k=set&&set.key!=null?+set.key:F.key, fam=set&&set.fam&&FAMS[set.fam]?set.fam:F.fam, md=set&&set.fam&&FAMS[set.fam]?+set.mode:F.mode;
  if(k===F.key&&fam===F.fam&&md===F.mode) return fn();
  const b=tuPgSnap(); try{F.key=k; F.fam=fam; F.mode=md; refresh(); return fn();} finally{tuPgPut(b);}
}
function tuSeErrs(o,set,sid){ // what's wrong with one item, in fretmap's words
  const n='That', iv=(k,lo,hi)=>Number.isInteger(o[k])&&o[k]>=lo&&o[k]<=hi, E=exOf(o.ex);
  if(!TU_FIELDS[o.ex]){ const e=[], bad=Object.keys(o).filter(k=>!['ex','goal',...TU_TALK].includes(k)); if(bad.length) e.push(`${E?E.name:o.ex} has no ${bad.join(', ')} the tutor can change: only goal, why, focus and move_on.`);
    if(o.goal!=null&&(E&&isQuiz(E)?!iv('goal',10,100):!iv('goal',30,260))) e.push(E&&isQuiz(E)?'goal must be a score from 10 to 100%.':'goal must be a tempo from 30 to 260 bpm.'); return e; }
  if(o.ex==='gploop'){ const e=[], g=tuSongGp(), B=g&&set&&g.name===set.file?g.song.bars.length:999; // its own file's bars when that file is open
    if(!iv('a',1,B)||!iv('b',o.a||1,B)) e.push(`a and b must be bar numbers${B<999?` from 1 to ${B}`:''}, a no later than b.`);
    if(!iv('from',30,100)) e.push('from must be 30 to 100.'); if(!iv('to',o.from||30,150)) e.push(`to must be from ${o.from||30} to 150.`); if(!iv('step',1,20)) e.push('step must be 1 to 20.');
    Object.keys(o).filter(k=>!['ex','a','b','from','to','step',...TU_TALK].includes(k)).forEach(k=>e.push(`${k} isn't one of gploop's fields (a, b, from, to, step).`));
    if(typeof o.tempo_why!=='string'||!o.tempo_why.trim()) e.push('tempo_why is missing: say in a few words why these speeds, from the song\'s tempo in those bars.');
    e.push(...tuTempoErrs(o,'That',sid??null).map(x=>x.replace(/^That: /,''))); return e; }
  const v={...o,why:o.why||'x'}; if(tuOwnProg(v.prog)) v.prog='pop'; // the player's own progressions are fine here: they're saved already
  return tuSeIn(set,()=>tuCheck({name:'x',items:[v],claims:[]},sid!==undefined?{sid}:{}).errs).map(e=>e.replace(/^Item 1( \(\w+\))?:?/,n+':'));
}
function tuSeSet(it,o){ // the tutor item back onto the saved item, keeping what it doesn't cover (key, scale, where, timer…)
  const tip={...(it.tip||{})}; tip.why=o.why||''; tip.focus=o.focus||''; tip.moveOn=o.move_on||''; if(o.tempo_why||tip.tempoWhy) tip.tempoWhy=o.tempo_why||''; if(TU_FIELDS[o.ex]) try{tip.kind=tuKind(o);}catch(e){}
  if(Object.values(tip).some(Boolean)||it.tip) it.tip=tip;
  const s=it.set||{};
  if(o.ex==='gploop'||o.ex==='tab'){ const n=Math.min(o.to,Math.max(o.from,s.now??o.from)); // the speed reached stays, inside the new range
    if(o.ex==='tab'){const T=tuSetOf(o).tab, T0=s.tab||{}; it.set={...s,tab:{...T0,...T,tuning:T0.tuning||T.tuning,capo:T0.capo??T.capo},from:o.from,to:o.to,step:o.step,now:n};}
    else it.set={...s,a:o.a,b:o.b,from:o.from,to:o.to,step:o.step,now:n};
    return; }
  if(!TU_FIELDS[o.ex]){ it.set={...s}; if(o.goal!=null) it.set.goal=o.goal; else delete it.set.goal; return; }
  const ns={...s}; TU_FIELDS[o.ex].forEach(k=>delete ns[k]); delete ns.sbg;
  const t=tuSetOf(o); delete t.key; delete t.fam; delete t.mode; it.set={...ns,...t};
}
const tuSeLine=(it,i,open)=>{ const E=exOf(it.ex); if(!E) return `${i+1}. ${it.ex} (fretmap no longer has this exercise)`;
  const s=fillSet(it.ex,it.set), c=tuChips(it,null); if(isQuiz(E)) c[c.length-1]=`goal ${s.goal}%`; const sm=tuStrumText(s), tp=it.tip||{};
  return `${i+1}. ${E.name}: ${c.join(' · ')}${sm?` · strum ${sm}`:''}${tp.focus?` · focus: ${tp.focus}`:''}${tp.moveOn?` · move on: ${tp.moveOn}`:''}${open?' (open in Drill now)':''}${it.ex==='tab'?`\n${tabAscii(it.set.tab)}`:''}`; };
const tuSeOpen=r=>st.ex&&r&&st.ex.rid===r.id?r.items.findIndex(x=>x.uid===st.ex.uid):-1;
function tuSeView(r){ const at=tuSeOpen(r), sk=r.song&&LOG.skills[r.song];
  return {session:r.name,id:r.id,...(sk?{song:sk.name}:{}),...(r.how?{how_to_use:r.how}:{}),items:r.items.map((it,i)=>tuSeLine(it,i,i===at))}; }
function tuSeList(){ return routines().map(r=>{const sk=r.song&&LOG.skills[r.song]; return `${r.name} (id ${r.id}, ${r.items.length} item${r.items.length===1?'':'s'}${sk?`, ${sk.name}`:''}${r.from==='tutor'?', made by you':''}${tuSeOpen(r)>=0?', open now':''})`;}); }
function tuSeFind(q){ // a saved session by id or name; '' = the one open now
  if(q==null||q===''){ const r=st.ex&&st.ex.rid&&LOG.routines[st.ex.rid]; return r&&!r.gone?{r}:{}; }
  const L=routines(), x=String(q).trim(), byId=L.find(r=>r.id===x); if(byId) return {r:byId};
  const m=L.filter(r=>r.name.toLowerCase()===x.toLowerCase()); if(m.length===1) return {r:m[0]};
  return {error:m.length?`More than one session is called "${x}"; give its id.`:`No saved session is called "${x}".`,sessions:tuSeList()};
}
function tuSeOps(items,ops,openAt,head,drill,sid=null,r0=null){ // edit_draft's ops on a copy of the items; each op kept only if it adds no error
  const res=[], idx=x=>{const i=x==null||x===''?openAt:+x-1; return Number.isInteger(i)&&i>=0&&i<items.length?i:-1;}, what=[];
  const noItem=`item must be 1 to ${items.length}${openAt>=0?', or left out for the item open now':''}.`;
  for(const o of (Array.isArray(ops)?ops:[]).slice(0,30)){ let r; const op=o&&o.op;
    if(drill&&!['set','unset'].includes(op)){res.push({op,ok:false,errors:['With no saved session open, only Drill\'s own setup can change (set and unset). To change a session, name it in session.']}); continue;}
    switch(op){
      case 'name': case 'how_to_use': { const v=String(o.value??'').trim().slice(0,op==='name'?60:800); if(op==='name'&&!v){r={ok:false,errors:['value must be the name.']}; break;}
        const ne=op==='name'?tuSongNameErrs([['The name',v]],sid):[]; if(ne.length){r={ok:false,errors:ne}; break;}
        head[op==='name'?'name':'how']=v; what.push(op==='name'?`renamed "${v}"`:'how to use it'); r={ok:true}; break; }
      case 'set': case 'unset': { const i=idx(o.item); if(i<0){r={ok:false,errors:[noItem]}; break;}
        const it=items[i], o0=tuSeItem(it), o1={...o0}, ch=op==='set'?(o.fields&&typeof o.fields==='object'?o.fields:{[o.field]:o.value}):Object.fromEntries([].concat(o.fields?Object.keys(o.fields):o.field).map(k=>[k,null]));
        if('ex' in ch){r={ok:false,errors:['To change ex, remove the item and add another.']}; break;}
        if(!Object.keys(ch).length||Object.keys(ch).some(k=>!k||k==='undefined')){r={ok:false,errors:['Give field and value, or fields.']}; break;}
        let now=null; if('now' in ch){ if(it.ex!=='gploop'&&it.ex!=='tab'){r={ok:false,errors:['now is the speed a song loop or tab plays at next; this item is neither.']}; break;} now=ch.now; delete ch.now; }
        for(const [k,v] of Object.entries(ch)){ if(v==null) delete o1[k]; else o1[k]=v; }
        if(o1.ex==='prog'){ const S=fillSet('prog',tuSetOf(o1)); // a new plan drops the fields it doesn't use (a strum for a picked plan…)
          if(!strums(S)&&!('rpat' in ch)) delete o1.rpat; if(!picks(S)&&!('pick' in ch)) delete o1.pick;
          if(!isLinePlan(S.plan)) ['pattern','tech'].forEach(k=>{if(!(k in ch)) delete o1[k];}); }
        const before=tuSeErrs(o0,it.set,sid), fresh=tuSeErrs(o1,it.set,sid).filter(e=>!before.includes(e));
        if('prog' in ch||'title' in ch){const se=('prog' in ch)&&tuSeSongErr(sid,{ex:o1.ex,prog:o1.prog},null); if(se) fresh.push(se); if(o1.ex==='tab') fresh.push(...tuSongNameErrs([['The title',o1.title]],sid));}
        if(now!=null&&!(Number.isInteger(now)&&now>=(o1.from||30)&&now<=(o1.to||150))) fresh.push(`now must be from ${o1.from} to ${o1.to} (percent).`);
        if(fresh.length){r={ok:false,errors:fresh}; break;}
        tuSeSet(it,o1); if(now!=null) it.set.now=now; what.push(`item ${i+1}: ${op==='set'?Object.keys(ch).concat(now!=null?['now']:[]).join(', '):'unset '+Object.keys(ch).join(', ')}`); r={ok:true,item:i+1}; break; }
      case 'add': { if(items.length>=12){r={ok:false,errors:['A session holds 12 items here.']}; break;}
        const it={...(o.fields||{}),ex:o.ex||(o.fields||{}).ex}; if(!TU_FIELDS[it.ex]){r={ok:false,errors:['ex must be one of box, tech, tones, prog, gploop, tab.']}; break;}
        if(it.prog==='new'||it.chords!=null){r={ok:false,errors:['A new progression can\'t be added to a saved session; use one of the built-in progressions or the player\'s own (practice_history "known" lists them), or propose a new session.']}; break;}
        {const se=tuSeSongErr(sid,it,r0), ne=it.ex==='tab'?tuSongNameErrs([['The title',it.title]],sid):[]; if(se||ne.length){r={ok:false,errors:[se,...ne].filter(Boolean)}; break;}}
        const v={...it}; if(tuOwnProg(v.prog)) v.prog='pop';
        const e=it.ex==='gploop'?tuSeErrs(it,{file:(tuSongGp()||{}).name},sid).concat(tuSongGp()?[]:['gploop needs a Guitar Pro file open on the highway, and none is.']):tuSeIn(tuSongKeySet(sid),()=>tuCheck({name:'x',items:[v],claims:[]},{sid}).errs).map(x=>x.replace(/^Item 1( \(\w+\))?:?/,'That:'));
        if(e.length){r={ok:false,errors:e}; break;}
        const t=tuSeIn(tuSongKeySet(sid),()=>tuItems({items:[it]}))[0], {chords,...set}=t.set; items.push({uid:rid('i')+items.length,ex:t.ex,set,tip:{kind:t.kind||'',why:String(t.why||'').slice(0,400),focus:String(t.focus||'').slice(0,300),moveOn:String(t.moveOn||'').slice(0,200),tempoWhy:String(t.tempoWhy||'').slice(0,200)}});
        what.push(`added item ${items.length}`); r={ok:true,item:items.length}; break; }
      case 'remove': { const i=idx(o.item); if(i<0){r={ok:false,errors:[noItem]}; break;} if(items.length<2){r={ok:false,errors:['That\'s the session\'s only item.']}; break;}
        items.splice(i,1); what.push(`removed item ${i+1}`); r={ok:true}; break; }
      case 'move': { const i=idx(o.item), j=+o.to-1; if(i<0||!(Number.isInteger(j)&&j>=0&&j<items.length)){r={ok:false,errors:['item and to must be item numbers.']}; break;}
        items.splice(j,0,items.splice(i,1)[0]); what.push(`moved item ${i+1} to ${j+1}`); r={ok:true}; break; }
      default: r={ok:false,errors:[`op must be one of ${TU_SE_OPS.join(', ')}.`]};
    }
    res.push({op,...r}); }
  return {res,what};
}
function tuSeLive(it,was){ // the open exercise takes its new settings, as a builder chip does (still playing)
  const E=exOf(it.ex); if(!E) return; const s=fillSet(it.ex,it.set), same=JSON.stringify({...was,goal:0})===JSON.stringify({...it.set,goal:0});
  st.ex.base=s; st.ex.goal=s.goal;
  if(same||isQuiz(E)||E.id==='songs'){render(); return;} // the goal or the words only
  if(E.tab||E.loop){exStart({rid:st.ex.rid,uid:it.uid,ex:it.ex,set:it.set}); return;}
  const song=/^song:/.test(s.prog)&&LOG.skills[s.prog]&&!LOG.skills[s.prog].gone; if(song) setFocusSong(s.prog); else leaveSongFocus();
  applyBuild(song?{...s,key:null,pos:null}:s); st.visible=new Set(cur.allowed); fillSelects(); save(); if(st.mode==='drill') regen(); else render();
}
const tuSeDrillLine=it=>tuSeLine(it,0,true).replace(/^1\. /,'').replace(st.ex?/$^/:/ · goal \d+ bpm/,'');
function tuSeDrill(){ // Drill's own setup as one prog item (the builder offers every row)
  const s={...captureBuild(),key:F.key,fam:F.fam,mode:F.mode}; if(D.where==='focus'&&F.pos!=null) s.pos=F.pos; if(st.ex&&st.ex.goal!=null) s.goal=st.ex.goal; else delete s.goal;
  return {uid:'drill',ex:'prog',set:s};
}
function tuSessEdit(x){
  const T=st.tu, why=String(x.why||'').trim().slice(0,120), ops=Array.isArray(x.ops)?x.ops:[];
  const f=tuSeFind(x.session); if(f.error) return {error:f.error,sessions:f.sessions};
  if(!f.r&&!ops.length) return {sessions:tuSeList(),...(st.ex?{}:{drill:tuSeDrillLine(tuSeDrill())}),note:'No session is open. Name one in session to see or change it; with none named, set and unset change Drill\'s own setup.'};
  if(f.r&&!ops.length) return tuSeView(f.r);
  if(!f.r){ // Drill's own setup, live
    const it=tuSeDrill(), was=JSON.stringify(it.set), snap={...tuPgSnap(),goal:st.ex?st.ex.goal:null};
    const {res,what}=tuSeOps([it],ops,0,{},true); if(!what.length) return {done:false,results:res,drill:tuSeDrillLine(it)};
    const s=fillSet('prog',it.set); if(st.ex) st.ex.goal=s.goal; applyBuild({...s,pos:it.set.pos}); st.visible=new Set(cur.allowed); fillSelects(); save(); if(st.mode==='drill') regen(); else render();
    if(!T.sedit||T.sedit.rid) T.sedit={rid:null,snap,say:[]}; T.sedit.say.push(...what.map(w=>w.replace(/^item 1: /,'')));
    T.msgs.push({who:'note',t:`The tutor changed Drill's setup: ${what.join('; ').replace(/item 1: /g,'')}${why?` (${why})`:''}. Undo is below.`}); tuLog({kind:'sedit',where:'drill',ops,why,was:JSON.parse(was),now:it.set});
    return {done:true,results:res,drill:tuSeDrillLine(it),note:'Drill plays the new setup straight away (still playing if it was). It isn\'t saved to a session; the player sees the change with an Undo button.'};
  }
  const r=f.r, copy=JSON.parse(JSON.stringify(r)), openUid=tuSeOpen(r)>=0?st.ex.uid:null, wasSet=openUid?JSON.parse(JSON.stringify(r.items.find(i=>i.uid===openUid).set)):null;
  const sid=routineSong(r), {res,what}=tuSeOps(copy.items,ops,tuSeOpen(r),copy,false,sid,r);
  if(!what.length) return {done:false,results:res,...tuSeView(r)};
  if(!T.sedit||T.sedit.rid!==r.id) T.sedit={rid:r.id,was:JSON.stringify(r),name:r.name,say:[]}; T.sedit.say.push(...what);
  Object.assign(r,{name:copy.name,items:copy.items}); if(copy.how) r.how=copy.how; touch(r);
  if(openUid){const i=r.items.findIndex(x=>x.uid===openUid); if(i>=0){setRun(r,{at:i}); tuSeLive(r.items[i],wasSet);}}
  T.msgs.push({who:'note',t:`The tutor changed the session “${r.name}”${sid?` (for ${tuSongName(sid)})`:''}: ${what.join('; ')}${why?` (${why})`:''}. Undo is below.`});
  tuLog({kind:'sedit',where:r.name,rid:r.id,ops,why});
  return {done:true,results:res,...tuSeView(r),note:`Saved in the Exercises tab.${openUid?' The open exercise plays the change straight away.':''} The player sees the change with an Undo button.`};
}
function tuSessUndo(){
  const T=st.tu, u=T.sedit; if(!u) return; T.sedit=null;
  if(!u.rid){ const goal=u.snap.goal; tuPgPut(u.snap); if(st.ex&&goal!=null) st.ex.goal=goal; fillSelects(); save(); if(st.mode==='drill') regen(); else render();
    T.msgs.push({who:'note',t:'Drill\'s setup put back.'}); tuLog({kind:'player',action:'undid the drill change'}); return; }
  const r=LOG.routines[u.rid]; if(!r) return; const openUid=tuSeOpen(r)>=0?st.ex.uid:null, wasSet=openUid&&r.items.find(i=>i.uid===openUid)?JSON.parse(JSON.stringify(r.items.find(i=>i.uid===openUid).set)):null;
  LOG.routines[u.rid]=JSON.parse(u.was); const r1=LOG.routines[u.rid]; touch(r1);
  if(openUid){const i=r1.items.findIndex(x=>x.uid===openUid); if(i>=0){setRun(r1,{at:i}); tuSeLive(r1.items[i],wasSet||{});}}
  T.msgs.push({who:'note',t:`Session “${r1.name}” put back as it was.`}); tuLog({kind:'player',action:'undid the session change',session:r1.name});
}
// ---- a new session or an update (Evan, 2026-12-17: before suggesting a session the tutor checks whether he wants a fresh set of
// exercises or one he has expanded or updated, so he can try it, see whether it works and iterate). A proposal goes back unshown
// until the player has said which; the tutor asks with "Choice: " lines (buttons). Their answer holds until a session is saved.
function tuScopeWords(t){ const s=String(t||'').toLowerCase().trim();
  if(/^(a |make (it )?a )?(new|fresh|separate)\b/.test(s)) return 'new';
  if(/^(update|expand|extend|change|edit|tweak|adjust|add (it |them |this |these )?to|build on)\b/.test(s)) return 'edit';
  const nw=/\b(new|fresh|another|separate|different)\b[^.?!]{0,30}\b(session|routine|set of exercises|exercises)\b|\bfrom scratch\b|\bstart (over|fresh)\b/.test(s);
  const ed=/\b(update|expand|extend|tweak|adjust|edit|modify|build on|add (it |them |this |these )?to)\b[^.?!]{0,40}\b(session|routine|existing|current|the one|it)\b|\b(existing|current|same|my) (session|routine)\b/.test(s);
  return nw&&!ed?'new':ed&&!nw?'edit':null; }
function tuScopeList(){ // the saved sessions that most likely fit: the open one, then ones for the song open now, then the latest;
  // with a song open, never another song's sessions (Evan, 2026-12-17: Box Elder exercises ended up in a Transport Is Arranged session)
  const open=st.ex&&st.ex.rid, song=(()=>{try{return tuAbout().song||null;}catch(e){return null;}})();
  return routines().filter(r=>r.id===open||!song||!routineSong(r)||routineSong(r)===song).map(r=>({r,w:(r.id===open?4:0)+(song&&routineSong(r)===song?2:0),t:r.updated||r.created||0})).sort((a,b)=>b.w-a.w||b.t-a.t).slice(0,4).map(x=>x.r); }
function tuScopeGate(){ // why a proposal can't show yet, or null
  const T=st.tu; if(T.scope==='new'||T.scope==='answered') return null;
  const L=tuScopeList(); if(!L.length) return null; // nothing that fits to update (another song's sessions aren't offered)
  const song=r=>{const s=routineSong(r); return s&&LOG.skills[s]?`, for ${LOG.skills[s].name}`:'';};
  const list=L.map(r=>`"${r.name}" (id ${r.id}, ${r.items.length} item${r.items.length===1?'':'s'}${song(r)}${st.ex&&st.ex.rid===r.id?', open now':''})`).join('; ');
  if(T.scope==='edit') return `Not shown: the player asked to change a session they already have. Change it with edit_session (name it in session; ${list}) and say in a line what changed. Propose a new session only if they ask for one.`;
  return `Not shown yet: before a new session, check with the player whether they want a fresh session or to expand or update one they already have. Reply with one short question, then one line per answer starting "Choice: ": "Choice: A new session", and "Choice: Update <session name>" for the saved sessions that fit what they asked (up to three). Their saved sessions, most likely first: ${list}. Don't propose or edit anything in this reply; fretmap shows a proposal once they've answered.`; }
// ---- which song a session is for (Evan, 2026-12-17: the tutor wrote exercises for Box Elder and they were filed under Transport Is
// Arranged). The song comes from fretmap's own data, never from the tutor's words: a new session is for the song open when the tutor
// proposed it (else the song whose chords its items play), kept with the proposal so Accept files it there even if another file is open
// by then; a saved session is for routineSong. A name, tab title or progression name that names another saved song is refused, and so
// is material from one song (a song loop or tab from the open file, a song's chords) going into another song's session.
function tuSongOpen(){ const a=(()=>{try{return tuAbout();}catch(e){return {};}})(); return a.song&&isSong(a.song)?a.song:null; }
const tuSongName=id=>id&&LOG.skills[id]?LOG.skills[id].name:'';
function tuSongsNamed(t){ // the saved songs a text names, as whole words (a song whose name sits inside a longer named one doesn't count)
  const s=String(t||'').toLowerCase(); if(!s.trim()) return [];
  const rx=n=>new RegExp(`(^|[^\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}($|[^\\p{L}\\p{N}])`,'u');
  const hit=Object.keys(LOG.skills).filter(isSong).map(id=>({id,n:LOG.skills[id].name.toLowerCase().trim()})).filter(x=>x.n.length>=3&&rx(x.n).test(s));
  return hit.filter(x=>!hit.some(y=>y!==x&&y.n.length>x.n.length&&y.n.includes(x.n))).map(x=>x.id); }
function tuSongNameErrs(texts,sid){ // texts: [[what, text]]; each may name only the session's own song
  if(!sid) return []; const out=[];
  for(const [what,t] of texts){ const other=tuSongsNamed(t).filter(id=>id!==sid);
    if(other.length) out.push(`${what} "${String(t).slice(0,60)}" names ${other.map(id=>`"${tuSongName(id)}"`).join(' and ')}, but this session is for "${tuSongName(sid)}". Name it for "${tuSongName(sid)}", or leave the song's name out.`); }
  return out; }
function tuPropSong(P){ // the song a proposal is for. A song loop plays the open file, so then it's the open song. Otherwise the one song
  // its name, tab titles, progression name or chords name; else the one song the player's request names (Evan, 2026-12-18: asked for
  // Box Elder with Transport Is Arranged open); else the open song.
  const open=tuSongOpen(), items=P&&Array.isArray(P.items)?P.items.filter(Boolean):[];
  if(open&&items.some(it=>it.ex==='gploop')) return open;
  const one=L=>{const S=[...new Set(L)]; return S.length===1?S[0]:S.length?'many':null;};
  const own=one([...items.map(it=>isSong(it.prog)?it.prog:null).filter(Boolean),...tuSongsNamed(P&&P.name),...items.flatMap(it=>it.ex==='tab'?tuSongsNamed(it.title):[]),...tuSongsNamed(P&&P.newProgression&&P.newProgression.name)]);
  if(own==='many') return open; if(own) return own;
  const asked=one(tuSongsNamed(tuAskText())); if(asked&&asked!=='many') return asked;
  return open; }
function tuAskText(){ // what the player asked for this proposal: their message, or the one before when they pressed Set it up
  const T=st.tu||{}, me=(T.msgs||[]).filter(m=>m.who==='me').map(m=>m.t);
  return /^Yes, set that up as a session\.?$/.test(String(T.ask||'').trim())?me[me.length-2]||'':T.ask||''; }
// a song's own key (Evan's log, 2026-12-18: song sessions were saved in whatever key was at the top, so Box Elder's A, E and D drilled
// in A minor and E Mixolydian, and its scale lines started and ended on E): the open file's (the player's pick, else what fretmap
// worked out), else the song's saved key. A builder key fits it when it has the same tonic and the same 3rd, so a mode or scale the
// player picked on the song's own root (E Mixolydian for an E major song, A minor pentatonic for A minor) is kept.
function tuSongKeyOf(sid){
  if(!sid||!LOG.skills[sid]) return null;
  if(sid===tuSongOpen()){ try{ const K=gpKeyOf(tuSongGp()); if(K&&K.key!=null) return {key:+K.key,minor:!!K.minor}; }catch(e){} }
  const sk=LOG.skills[sid]; return sk.key==null?null:{key:+sk.key,minor:!!sk.minor}; }
function tuKeyIvs(set){ const f=FAMS[set&&set.fam]||FAMS.major, n=f.steps.length, m=+(set&&set.mode)||0; return new Set(f.steps.map((_,i)=>(f.steps[(i+m)%n]-f.steps[m%n]+12)%12)); }
const tuKeyFits=(set,K)=>!!set&&!!K&&set.key!=null&&+set.key===K.key&&tuKeyIvs(set).has(K.minor?3:4);
const tuKeySetOf=K=>({key:K.key,fam:'major',mode:K.minor?5:0});
function tuKeyLabel(set){ const f=FAMS[set.fam]||FAMS.major, m=(f.modes.find(x=>x[1]===+set.mode)||f.modes[0])[0];
  const name=set.fam==='major'&&+set.mode===0?'major':set.fam==='major'&&+set.mode===5?'minor':m.replace(/ \(.*\)$/,'');
  return `${noteName(+set.key,+set.key)} ${name}`; }
function tuSongKeySet(sid){ // the key a session for this song is built and checked in, when the top bar's doesn't fit the song
  const K=tuSongKeyOf(sid); if(!K||tuKeyFits({key:F.key,fam:F.fam,mode:F.mode},K)) return null; return tuKeySetOf(K); }
function tuOutKey(bars,set){ // chords of a new progression with notes outside the session's key: a warning, not a refusal (borrowed chords are real)
  const iv=tuKeyIvs(set), out=[];
  (Array.isArray(bars)?bars:[]).forEach((b,i)=>{ const fr=parseFrets(b&&b.frets); if(!fr) return;
    const xs=[...new Set(fr.map((f,s)=>f==null?null:(MIDI[s]+f)%12).filter(p=>p!=null&&!iv.has(((p-set.key)%12+12)%12)))];
    if(xs.length) out.push(`${b.name} (chord ${i+1}) has ${xs.map(p=>noteName(p,+set.key)).join(', ')}`); });
  return out.length?`Outside ${tuKeyLabel(set)}: ${out.join('; ')}. Fine for a borrowed chord; otherwise the key or the chord is wrong.`:''; }
function tuPropCheck(P){ // tuCheck in the session's song's key, plus the song checks
  const sid=tuPropSong(P), ks=tuSongKeySet(sid), k=tuSeIn(ks,()=>tuCheck(P)); k.errs.push(...tuPropSongErrs(P));
  if(ks){ const say=`This session is for "${tuSongName(sid)}", so fretmap builds and checks it in that song's key, ${tuKeyLabel(ks)}, not the ${keyName()} ${modeName()} at the top.`;
    if(k.errs.length) k.errs.unshift(say); else k.checks.unshift(esc(say)); }
  const warn=P&&P.newProgression?tuOutKey(P.newProgression.bars,ks||{key:F.key,fam:F.fam,mode:F.mode}):''; if(warn) k.checks.push(esc('⚠ '+warn));
  return k; }
function tuPropBuild(P){ const sid=tuPropSong(P), ks=tuSongKeySet(sid), warn=P&&P.newProgression?tuOutKey(P.newProgression.bars,ks||{key:F.key,fam:F.fam,mode:F.mode}):''; return {items:tuSeIn(ks,()=>tuItems(P)),song:sid,songKey:ks,...(warn?{warn}:{})}; }
function tuPropSongErrs(P){
  if(!P||typeof P!=='object') return []; const sid=tuPropSong(P), items=Array.isArray(P.items)?P.items:[], errs=[];
  if(sid) items.forEach((it,i)=>{ if(it&&isSong(it.prog)&&it.prog!==sid) errs.push(`Item ${i+1}: prog plays the chords of "${tuSongName(it.prog)}", but the song open is "${tuSongName(sid)}". A session is for one song: open "${tuSongName(it.prog)}" first, or use "${tuSongName(sid)}"'s chords.`); });
  return errs.concat(tuSongNameErrs([['The session name',P.name],...items.map((it,i)=>it&&it.ex==='tab'?[`Item ${i+1}'s title`,it.title]:null).filter(Boolean),...(P.newProgression?[['The new progression\'s name',P.newProgression.name]]:[])],sid)); }
function tuSeSongErr(sid,it,r){ // a new or changed item in a saved session must come from the session's own song
  const open=tuSongOpen(), g=tuSongGp();
  if(it.ex==='gploop'||it.ex==='tab'){ const files=r?r.items.filter(x=>x.ex==='gploop'&&x.set&&x.set.file).map(x=>x.set.file):[];
    if(sid&&open!==sid) return `This session is for "${tuSongName(sid)}", but the song open is ${open?`"${tuSongName(open)}"`:g?`the file ${g.name}`:'none'}; a ${it.ex==='tab'?'tab':'song loop'} from it can't go in this session. Have the player open "${tuSongName(sid)}" first, or propose a new session for the open song.`;
    if(!sid&&it.ex==='gploop'&&g&&files.length&&!files.includes(g.name)) return `This session's song loops play ${files[0]}, but the file open is ${g.name}; a song loop from it can't go in this session. Propose a new session for it instead.`; }
  if(sid&&isSong(it.prog)&&it.prog!==sid) return `This session is for "${tuSongName(sid)}"; prog can't be the chords of "${tuSongName(it.prog)}".`;
  return ''; }
// ---- song sessions saved in another key are moved to the song's (Evan's log, 2026-12-18). Once, at start: each item of a session for a
// song (routineSong) whose key doesn't fit the song's (tuKeyFits) takes the song's key, its position the nearest one in the new key. The
// old values stay on the session (r.rekey.was) so Exercises shows the change with Undo; after Undo the session is left as it is.
function tuRekeyAll(){ const done=[];
  for(const r of routines()){ if(r.rekey) continue; const sid=routineSong(r), K=sid&&tuSongKeyOf(sid); if(!K) continue;
    const was={}, to=tuKeySetOf(K); let from=null;
    r.items.forEach(it=>{ const s=it.set; if(!s||s.key==null||it.ex==='gploop'||it.ex==='tab'||tuKeyFits(s,K)) return;
      const old={key:s.key,fam:s.fam,mode:s.mode,...(s.pos!=null?{pos:s.pos}:{})}; from=from||old;
      let pos=s.pos; if(pos!=null&&pos!==-1){ const L=tuSeIn(to,()=>positions(F.key).map(p=>p.lo)); pos=L.length?L.reduce((a,b)=>Math.abs(b-s.pos)<Math.abs(a-s.pos)?b:a):-1; }
      was[it.uid]=old; Object.assign(s,to,pos!=null?{pos}:{}); });
    if(from){ r.rekey={t:now(),state:'new',song:sid,from:tuKeyLabel(from),to:tuKeyLabel(to),was}; touch(r); done.push(r.name); } }
  return done; }
function tuRekeyUndo(r){ if(!r||!r.rekey||!r.rekey.was) return;
  r.items.forEach(it=>{ const o=r.rekey.was[it.uid]; if(!o) return; const s=it.set; ['key','fam','mode','pos'].forEach(k=>{if(o[k]!==undefined) s[k]=o[k]; else delete s[k];}); });
  r.rekey={state:'undone',t:now()}; touch(r); }
function tuRekeyHTML(r){ const k=r&&r.rekey; if(!k||k.state!=='new') return '';
  return `<p class="hint exundo" role="status">Moved to ${esc(k.to)}, ${esc(tuSongName(k.song)||'the song')}’s key (it was saved in ${esc(k.from)}), so scale lines start and end on its root. <button class="chip" data-act="exrekeyok" data-tip="Keep ${esc(k.to)}.">OK</button><button class="chip" data-act="exrekeyundo" data-tip="Put this session back in ${esc(k.from)}.">Undo</button></p>`; }
