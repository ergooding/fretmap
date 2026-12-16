// ---- Customize: where an exercise starts and its goal, for one session item, as your default, or your own setup's.
// In Drill the exercise's own rows switch to editing in place and the neck plays what you pick; Cancel puts Drill back.
// In the Exercises tab a session's exercise opens the same rows right in the list.
function editStart(){
  if(!st.ex) return; const b=st.ex.base, E=exOf(st.ex.ex);
  st.edit={snap:JSON.parse(JSON.stringify({D,F,R,bpm:saved.bpm,timer:saved.timer||0,goal:st.ex.goal,fmode:saved.fmode,fsong:saved.fsong,fkey:saved.fkey,spart:saved.spart,mode:st.mode})),
    key:b.key??null,pos:(b.where||'focus')==='focus'&&b.pos!=null?+b.pos:null,name:E.name};
  st.pmenu=null; st.bnew=null; render();
}
function editCancel(){
  const e=st.edit; if(!e) return; st.edit=null; st.pmenu=null; const o=e.snap;
  [[D,o.D],[F,o.F],[R,o.R]].forEach(([a,b])=>{Object.keys(a).forEach(k=>delete a[k]); Object.assign(a,b);});
  Object.assign(saved,{bpm:o.bpm,timer:o.timer||0,fmode:o.fmode,fsong:o.fsong,fkey:o.fkey,spart:o.spart}); if(st.ex) st.ex.goal=o.goal;
  refresh(); fillSelects(); save();
  if(st.mode!==o.mode) setMode(o.mode); else regen();
}
function editSave(){
  const e=st.edit; if(!e||!st.ex) return; const E=exOf(st.ex.ex), c=exCapture(), set={};
  EX_KEYS.forEach(k=>{if(c[k]!==undefined&&c[k]!==null) set[k]=c[k];});
  if(!isQuiz(E)&&E.id!=='songs'){ // the key and box it's pinned to; each shape in turn starts in the shape playing now
    delete set.pos; if(e.key!=null) set.key=e.key;
    const pos=D.where==='focus'?e.pos:D.where==='cycle'?F.pos:null; if(pos!=null) set.pos=pos;
  }
  st.edit=null; st.pmenu=null;
  const r=st.ex.rid&&LOG.routines[st.ex.rid], it=r&&r.items.find(x=>x.uid===st.ex.uid);
  if(it){it.set=set; touch(r);}
  else if(E.user){const nm=String(e.name||'').replace(/[<>&"]/g,'').trim().slice(0,60); E.user.set=set; if(nm) E.user.name=nm; E.user.updated=now(); saveLog();}
  else{LOG.exprefs[st.ex.ex]={set,updated:now()}; saveLog();}
  st.ex.base=fillSet(st.ex.ex,it?set:null); save(); render();
}
function editPick(k,v){ // the Key and Follow the focus menus in Drill's Customize
  const e=st.edit;
  if(k==='ekey'){e.key=v===''?null:+v; if(e.key!=null) F.key=e.key; refresh();
    if(e.pos!=null&&!cur.pos.some(p=>p.lo===e.pos)) e.pos=null;} // the boxes move with the key
  else{e.pos=v===''?null:+v; if(D.where!=='focus') setWhere('focus'); if(e.pos!=null) F.pos=e.pos;}
  refresh(); fillSelects(); save(); regen();
}
function ceditStart(r,it){
  const d=fillSet(it.ex,it.set);
  if((d.where||'focus')==='focus'&&d.pos!=null&&+d.pos<0){d.where='whole'; d.pos=null;}
  st.cedit={rid:r.id,uid:it.uid,ex:it.ex,d}; st.pmenu=null; render();
}
function cchoose(k,v){
  // a chip in an exercise opened for editing in the Exercises tab: it changes where that exercise starts
  const c=st.cedit; if(!c) return; const d=c.d;
  switch(k){
    case 'prog': d.prog=v; if(v!=='one') d.chord=0; break;
    case 'chord': d.prog='one'; d.chord=+v; break;
    case 'plan': d.plan=v; {const lp=v==='tones'?TONE_PATS:LINE_PATS; if(isLinePlan(v)&&!lp.includes(d.pattern)) d.pattern=lp[0];} break;
    case 'lpat': case 'tpat': d.pattern=v; break;
    case 'tech': d.tech=v; break;
    case 'over': d.over=v; break;
    case 'rpat': if(v==='boom') d.sbg='boom'; else{d.sbg=''; if(RPAT[v]) d.rpat=v;} break;
    case 'pick': d.pick=v; break;
    case 'tstr': d.tstr=v; break;
    case 'tinv': d.tinv=v; break;
    case 'where': d.where=v; if(v!=='cycle') d.pos=null; break;
    case 'wpos': d.where='focus'; d.pos=v===''?null:+v; break;
    case 'pos': d.pos=+v; break;
    case 'ekey': d.key=v===''?null:+v; if(d.pos!=null&&!positions(d.key??cur.key).some(p=>p.lo===+d.pos)) d.pos=null; break;
    case 'sev': d.sev=!d.sev; break;
    case 'song': d.song=v; break;
    case 'quiz': d.quiz=v; break;
    default: return;
  }
  render();
}
function ceditSave(){
  const c=st.cedit, r=c&&LOG.routines[c.rid], it=r&&r.items.find(x=>x.uid===c.uid); st.cedit=null; st.pmenu=null; if(!it){render(); return;}
  const set={}; [...EX_KEYS,'key'].forEach(k=>{const v=c.d[k]; if(v!==undefined&&v!==null&&v!=='') set[k]=v;});
  it.set=set; touch(r); if(st.ex&&st.ex.uid===c.uid) st.ex.base=fillSet(it.ex,set); render();
}
function ceditHTML(r,it,k){
  const c=st.cedit, E=exOf(it.ex), d=c.d, ctx={V:{...d,rpat:d.rpat||R.pat},live:false,act:'echip',E,s:d,edit:true,pin:(d.where||'focus')==='focus'?d.pos:null};
  if(isQuiz(E)) ctx.rows=[{k:'quiz',name:'Quiz'}];
  else if(E.id==='songs') ctx.rows=[{k:'song',name:'Song'},...bRows(ctx.V,false).filter(x=>['plan','rpat','pick'].includes(x.k))];
  return `<div class="exi open" data-i="${k}"><span class="mk">${k+1}</span><div class="tx ed"><div class="exh-title"><b>${esc(E.name)}</b><small>Customize · for ${esc(r.name)}</small></div>
    ${rowsHTML(ctx)}${mineEditBar(d.prog,'cedit')}${isQuiz(E)||E.id==='songs'?'':keyLine(ctx,d.key)}${goalLine(E,d.goal,'ecgoal','ecsave','eccancel','Save',`Keep these settings for ${esc(E.name)} in ${esc(r.name)}.`,isQuiz(E)?'':timerSel(d.timer,'data-ectm="1"',timerTip(esc(E.name),`you reach it in ${esc(r.name)}`)))}</div></div>`;
}
// what an exercise starts with, as the chips it shows in Drill
function playBits(s,song){
  const out=[listLabel(PLAY_CH,s.plan)];
  if(s.plan==='line'){out.push(patLabel(s.pattern)); if(s.over==='restart'&&s.prog!=='one') out.push('From each chord');}
  if(s.plan==='tones') out.push(patLabel(s.pattern));
  if(s.plan==='triads'){out.push(tSetName(s.tstr)); out.push(listLabel(TINV,s.tinv||'close'));}
  if(isLinePlan(s.plan)&&TECH[s.tech]) out.push(listLabel(TECH_CH,s.tech));
  if(strums(s)){if(s.sbg==='boom') out.push('Boom-chuck'); else if(!song&&RPAT[s.rpat]) out.push(rowName(RPAT[s.rpat].name));}
  if(picks(s)&&s.pick!=='arp') out.push(listLabel(PICK_CH,s.pick));
  return out;
}
function sumList(E,s){
  if(E.loop) return gpLoopChips(s);
  if(E.id==='songs'){const sk=LOG.skills[s.song]; return [sk&&!sk.gone?sk.name:'Your songs, in order',...playBits(s,true)];}
  if(isQuiz(E)) return [rowLabel(E.rows[0],s.quiz)];
  const S=/^song:/.test(s.prog||'')&&LOG.skills[s.prog], ov=overList();
  const out=[s.prog==='one'?`One chord, ${bareRoman((ov[+s.chord||0]||ov[0]).roman)}`:S?S.name:progName(s.prog),...playBits(s,!!S)];
  if(s.where&&s.where!=='focus') out.push(listLabel(WHERE,s.where));
  else if(s.pos!=null) out.push(+s.pos<0?'Whole neck':(positions(s.key??cur.key).find(p=>p.lo===+s.pos)||{label:`Frets ${s.pos}–${+s.pos+4}`}).label);
  if(s.key!=null) out.push(`Key of ${keyName(+s.key)}${s.fam&&FAMS[s.fam]&&FAMS[s.fam].modes[+s.mode]?' '+FAMS[s.fam].modes[+s.mode][0].replace(/ \(.*/,''):''}`);
  return out;
}
const sumChips=(E,s)=>`<span class="sumc">${sumList(E,s).map(x=>`<span class="chip sm">${esc(x)}</span>`).join('')}</span>`;
const goalText=(E,s)=>(E.loop?`speed ${s.now||s.from}% now, up to ${s.to}%`:E.id==='songs'?'each song’s own tempo':`goal ${s.goal}${isQuiz(E)?'% right':' bpm'}`)+(!isQuiz(E)&&+s.timer?` · ⏱ ${timeLabel(s.timer)}`:'');
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.spm!=null){st.spm=null; render(); const n=document.querySelector('[data-act=spmenu]'); if(n) n.focus({preventScroll:true});} });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.pmenu){const m=st.pmenu; st.pmenu=null; if(st.mode==='practice') render(); else renderEx();
  const n=document.querySelector(`[data-act="pmenu"][data-m="${m}"]`); if(n) n.focus(); e.stopPropagation();} },true);
document.addEventListener('click',e=>{ if(st.spm!=null&&!e.target.closest('.sbp')){st.spm=null; render();} });
document.addEventListener('click',e=>{ if(st.pmenu&&!e.target.closest('.smenu,[data-act="pmenu"]')&&!e.target.closest('button')){st.pmenu=null; if(st.mode==='practice') render(); else renderEx();} });
exHeadEl.addEventListener('input',e=>{ if(e.target.id==='edName'&&st.edit) st.edit.name=e.target.value; });
exHeadEl.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.id==='bName'){e.preventDefault(); const b=exHeadEl.querySelector('[data-act="bnewok"]'); if(b) b.click();} });
