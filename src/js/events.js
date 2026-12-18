// ---------- events ----------
function setMode(m){
  if(m==='quiz') m=saved.quiz==='find'?'find':'name'; // Name it and Find it share the Quiz tab, which remembers the last one
  if(m==='name'||m==='find') saved.quiz=m;
  if(st.setOn) setClose(true); // a tab button closes Settings
  clearTimeout(st.timer); stopMet(); gpStop(); st.mode=m; st.q=null; st.sheet=false; st.exTap=null; panel.scrollTop=0; if(!wide){try{scrollTo(0,0);}catch(e){}}
  if(m==='songs'&&focusSong()&&st.song!==saved.fsong){st.song=saved.fsong; st.vpick=null;} // the Songs tab opens on the song in focus
  if(st.mode==='explore'||st.mode==='practice'||st.mode==='songs') render();
  else if(st.mode==='drill'){st.picking=false; st.seq=genSeq(); render();}
  else newQuestion();
}
document.getElementById('modes').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return;
  if(st.ex&&!(b.dataset.mode==='quiz'&&isQuiz(exOf(st.ex.ex)))) exEnd(); // a tab opens on its own controls; a session keeps your place
  setMode(b.dataset.mode);});
document.getElementById('soundBtn').addEventListener('click',()=>{saved.sound=!saved.sound;save();renderStats();if(saved.sound)tone(57);});
neck.addEventListener('click',e=>{
  const c=e.target.closest('.cell'); if(!c||gvNeck()) return; // a file on the fretboard: the neck only shows
  const p={s:+c.dataset.s,f:+c.dataset.f};
  if(tuQzNeck(p)) return; // the tutor's question asks for a spot on the neck: this click answers it
  if(st.mode==='drill'){
    if(picking()){F.pos=Math.min(p.f,8); st.picking=false; focusPosChanged(); refresh(); fillSelects(); save(); st.seq=genSeq(); play(p); render(); return;}
    if(!st.playing) play(p);
    return;
  }
  if(st.mode==='explore'&&cbXRing(p.s,p.f)){cbXAct({dataset:{cb:'spot',s:String(p.s),f:String(p.f)}}); return;} // a gold ring: the chord builder's root spot
  if(fcOn()){const fr=fcFr(); fr[p.s]=fr[p.s]===p.f?null:p.f; if(fr[p.s]!=null) play(p); save(); render(); return;} // Change the chord: the string plays here now, or rests
  play(p);
  if(st.mode==='explore'&&exSong()){st.exTap=pc(p.s,p.f); renderPrompt(); renderVoice(); return;} // a song keeps its key: the tap just says what the note is
  if(st.mode==='explore') st.cbx.on=false; // a note: the neck goes back to the key
  if(st.mode==='explore'&&lkLocked()){ // locked: the click explains the note; click it again to clear it
    if(!cur.set.has(ivOf(p,cur.key))) return;
    const q=pc(p.s,p.f), same=lkSel()===q&&(!cur.whole||(st.lkAt&&st.lkAt.s===p.s&&st.lkAt.f===p.f));
    st.lkSel=same?null:q; st.lkAt=same?null:p; st.lkPin=null; st.lkHov=null; render(); return;}
  if(st.mode==='explore'){F.key=pc(p.s,p.f);refresh();fillSelects();save();render();return;}
  if(st.mode==='find'){
    const q=st.q; if(q.answered) return;
    if(!cur.whole&&!inWin(p.f)){const fl=wide?document.getElementById('howto'):promptEl; fl.classList.remove('flash');void fl.offsetWidth;fl.classList.add('flash');return;}
    if(p.s===q.root.s&&p.f===q.root.f) return;
    q.picked=p; q.answered=true; record(ivOf(p,q.key)===q.iv); render();
  }
});
panel.addEventListener('input',e=>{ // a part's chord chips follow the chords as they're typed
  const k=e.target.dataset.part; if(k===undefined||e.target.tagName!=='TEXTAREA'||!st.song) return;
  const sk=LOG.skills[st.song], box=document.getElementById('cchips'+k), pc=parseChords(e.target.value);
  if(box) box.innerHTML=chordChips(sk,+k,e.target.value);
  const nb=document.getElementById('pbars'+k); if(nb) nb.textContent=pc.bars.length?`${pc.bars.length} bar${pc.bars.length>1?'s':''}`:'type its chords';
});
function songChange(e){
  // the open song saves as you go: each field when you leave it
  const id=st.song, sk=id&&LOG.skills[id], t=e.target; if(!sk) return false;
  if(t.dataset.sf){const f=t.dataset.sf, v=t.value.trim();
    if(f==='name'){if(!v){render(); return true;} setSong(id,{name:v.slice(0,120)});}
    else if(f==='artist') setSong(id,{artist:v.slice(0,120)});
    else if(f==='link'){if(v&&!/^https:\/\//.test(v)){const m=document.getElementById('sfMsg'); if(m) m.textContent='A link needs to start with https://, so it wasn’t saved.'; return true;} if(v) setSong(id,{link:v}); else {delete sk.link; setSong(id,{});}}
    else if(f==='key') setSong(id,{key:+v,...(sk.gp?{keyBy:'you'}:{})}); // with a file, your key wins over the one worked out
    else if(f==='minor') setSong(id,{minor:v==='1',...(sk.gp?{keyBy:'you'}:{})});
    else if(f==='capo'){const c=+v; if(c>0&&c<=9) setSong(id,{capo:c}); else {delete sk.capo; setSong(id,{});}}
    else if(f==='prog') setSong(id,{prog:PROG_BY[v]?v:'pop'});
    else if(f==='tempo'){const n=Math.round(+v); if(v&&!(n>=30&&n<=260)){const m=document.getElementById('sfMsg'); if(m) m.textContent='Tempo needs to be between 30 and 260 bpm.'; return true;} if(n) setSong(id,{tempo:n}); else {delete sk.tempo; setSong(id,{});}}
    const fs=focusSong(); if(fs&&fs.id===id&&(f==='key'||f==='minor')){F.key=sk.key; F.fam='major'; F.mode=sk.minor?5:0; fillSelects();}
    if(D.line==='prog'&&D.prog===id||fs&&fs.id===id) refresh();
    render(); return true;}
  if(t.dataset.part!==undefined||t.dataset.partName!==undefined){
    const parts=songParts(sk).map(p=>({...p})), k=+(t.dataset.part??t.dataset.partName);
    if(t.dataset.partName!==undefined) parts[k].name=t.value; else{
      const bad=parseChords(t.value).bad, el=document.getElementById('pbad'+k);
      if(bad.length){if(el) el.textContent=`Fretmap can't read ${bad.slice(0,4).map(x=>`“${x}”`).join(', ')}. Write chords like A, E6, Dmaj7, F#m, Bb7 or C/G.`; return true;} // keep what's typed, don't save it yet
      parts[k].text=t.value;}
    saveParts(id,parts); if(D.line==='prog'&&D.prog===id) refresh(); render(); return true;}
  if(t.dataset.sg==='pat'){const v=t.value, k=t.dataset.sp!==undefined?+t.dataset.sp:-1, sp=(k>=0?partStrum(id,k):sk.strum)||null, P=patOf(sp);
    const own=sp&&sp.custom; // "Your pattern" is kept while another one is picked
    setSongStrum(id,v==='custom'?{pat:'custom',swing:P.swing,custom:own?{...own}:{res:P.res,steps:P.steps}}:{pat:v,swing:!!RPAT[v].swing,...(own?{custom:{...own}}:{})},k);
    if(songNow()===id) regen(); else render(); return true;}
  return false;
}
const onChange=e=>{
  if(e.target.classList&&e.target.classList.contains('gpsel')) return; // the file's own rows
  if(e.target.classList&&e.target.classList.contains('bsel')){dropPick(e.target); return;}
  if(e.target.id==='lgFile'){const f=e.target.files[0]; if(!f) return;
    f.text().then(t=>{const err=importLog(t); st.importMsg=err||`Imported ${f.name}.`; render();}); return;}
  if(st.mode==='songs'&&songChange(e)) return;
  if(e.target.id==='exSong'){const r=openRoutine(); if(r){r.song=e.target.value; touch(r);} render(); return;}
  if(e.target.id==='exName'){const r=openRoutine(), v=e.target.value.trim(); if(r&&v&&v!==r.name){r.name=v.slice(0,60); touch(r);} render(); return;}
  if(e.target.dataset.ectm){if(st.cedit){st.cedit.d.timer=+e.target.value||0; render();} return;}
  if(e.target.dataset.tm){saved.timer=+e.target.value||0; save(); // a new time starts now
    if(st.playing||st.gp&&st.gp.playing){met.tlen=saved.timer; met.endAt=saved.timer?ac.currentTime+saved.timer:0; met.ending=false; if(st.gp) st.gp.stopAt=0;}
    else{st.tLeft=(st.paused||st.gp&&st.tLeft!=null)&&saved.timer?saved.timer:null; st.timeUp=0;}
    {const L=gpLoopS(); if(L){L.timer=saved.timer; const it=gpLoopItem(); if(it){it.set={...it.set,timer:saved.timer}; touch(LOG.routines[st.ex.rid]); saveLog();}}} // a session's tab or song loop keeps its own time
    document.querySelectorAll('select[data-tm]').forEach(x=>{if(x!==e.target) x.value=String(saved.timer);}); // the play bar and Customize show the same time
    if(st.ex&&!st.edit) renderEx(); // a session's exercise offers to keep the new time
    updTimer(); return;}
  const k=e.target.dataset.set; if(!k) return;
  const v=e.target.value;
  if(k==='rpat'){R.pat=v; if(RPAT[v]) R.swing=RPAT[v].swing; save(); keepSongStrum(); regen(); return;}
  if(k==='prog'){
    if(songProg(v)){setFocusSong(v); return;}
    if(saved.fmode==='song') saved.fmode='key'; // stays in the song's key, now playing a common progression
    D.prog=v; refresh(); save(); regen(); return;}
  D[k]=(k==='sub'||k==='ramp')?+v:v; save();
  if(k==='pattern'||k==='sub'||k==='tplay') regen(); else render();
  if(e.target.closest('.sets')) keepSets(`[data-set="${k}"]`);
};
[panel,sheetEl,exHeadEl,document.getElementById('setpage')].forEach(el=>el.addEventListener('change',onChange));
function keepSets(sel){ // the settings sheet redraws with every change; keep its scroll and focus
  const box=document.querySelector('.sets'), top=st.setsTop||0;
  if(box) box.scrollTop=top;
  const n=document.querySelector('.sets '+sel); if(n) n.focus({preventScroll:true});
}
// in the Exercises tab, drag a session's exercises to reorder them, or drag one in from the library
panel.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('.exi.edit,.extile'); if(!t) return;
  st.drag=t.dataset.ex?{ex:t.dataset.ex}:{i:+t.dataset.i}; try{e.dataTransfer.setData('text/plain',t.dataset.ex||t.dataset.i); e.dataTransfer.effectAllowed='copyMove';}catch(err){}});
panel.addEventListener('dragover',e=>{if(!st.drag||!(e.target.closest&&e.target.closest('.exlist'))) return; e.preventDefault();
  const row=e.target.closest('.exi'); panel.querySelectorAll('.exi.drop').forEach(x=>{if(x!==row) x.classList.remove('drop');}); if(row) row.classList.add('drop');});
panel.addEventListener('drop',e=>{const d=st.drag; st.drag=null; if(!d||!(e.target.closest&&e.target.closest('.exlist'))) return; e.preventDefault();
  const r=openRoutine(); if(!r) return; const row=e.target.closest('.exi.edit'), to=row?+row.dataset.i:r.items.length;
  if(d.ex){r.items.splice(to,0,{uid:newUid(),ex:d.ex,set:{}}); touch(r);} else exMove(r,d.i,to);
  render();});
panel.addEventListener('dragend',()=>{st.drag=null; panel.querySelectorAll('.exi.drop').forEach(x=>x.classList.remove('drop'));});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.fold; if(k&&!!saved.fold[k]===e.target.open){saved.fold[k]=!e.target.open; save();}},true);
panel.addEventListener('toggle',e=>{ if(e.target.classList&&e.target.classList.contains('psync')) st.syncOpen=e.target.open; },true);
const onClick=e=>{
  if(e.target.closest&&e.target.closest('[data-cb]')) return; // the chord builder handles its own
  if(e.target.classList.contains('sets-wrap')){st.sheet=false; render(); return;}
  const b=e.target.closest('button'); if(!b) return;
  const act=b.dataset.act, i=+b.dataset.i;
  if(act&&act.startsWith('gp')&&gpAct(act,b)){if(st.pmenu){st.pmenu=null; renderEx();} return;}
  if(act&&act.startsWith('td')&&tdAct(act,b)) return;
  if(st.tidy&&/^ex(sel|new|pick)$/.test(act||'')) st.tidy=false; // opening a session closes Tidy up
  if(st.exDel&&act!=='exudel') st.exDel=null;
  if(st.pmenu&&act!=='pmenu'&&!(st.pmenu==='exqa'&&act==='exudel')){ // the quick add stays open while you confirm a delete
   st.pmenu=null; if(act!=='bchip'&&act!=='echip'){if(st.mode==='practice') render(); else renderEx();}} // a click anywhere else closes a dropdown menu
  if(st.bmsg&&act!=='bnewok') st.bmsg='';
  if(b.closest('.sets')){ // keep the sheet where it was after it redraws
    st.setsTop=b.closest('.sets').scrollTop;
    const sel=`[data-act="${act}"]${b.dataset.k?`[data-k="${b.dataset.k}"]`:''}${b.dataset.v?`[data-v="${b.dataset.v}"]`:''}`;
    setTimeout(()=>keepSets(sel),0);
  }
  const ed=e.target.closest('[data-cpedit]'); if(ed){cpOpen('drill',+ed.dataset.cpedit); return;} // a bar's Edit tag
  const pb=b.dataset.pci!==undefined?b:null;
  if(pb){showProgChord(+pb.dataset.pci); return;}
  switch(act){
    case 'sheet': st.sheet=true; st.setsTop=0; render(); {const c=document.querySelector('[data-act="sheetclose"]'); if(c) c.focus();} return;
    case 'sheetclose': st.sheet=false; render(); {const g=document.querySelector('[data-act="sheet"]'); if(g) g.focus();} return;
    case 'sev': D.sev=!D.sev; refresh(); save(); regen(); return;
    case 'tog': D[b.dataset.k]=!D[b.dataset.k]; save(); if(b.dataset.k==='pad') regen(); else render(); return;
    case 'resolve': D.resolve=b.dataset.v; save(); regen(); return;
    case 'dview': saved.dView=b.dataset.v==='hw'?'hw':''; save(); render(); return;
    case 'lbl': if(b.dataset.v==='fing'){saved.fing=true; save(); render(); return;}
      if(chordPlay()) saved.fing=false;
      if(b.dataset.v==='notes') saved.labels='notes'; else {saved.labels='iv'; D.ref=b.dataset.v;} save(); render(); return;
    case 'play': togglePlay(); return;
    case 'grade': gradeRun(b.dataset.v); return;
    case 'exchip': if(st.ex) bchoose(b.dataset.row,b.dataset.v); return;
    case 'bchip': if(gpView()&&b.dataset.row==='plan') gpSwap(false); bchoose(b.dataset.row,b.dataset.v); return;
    case 'cpnew': cpOpen(b.dataset.id==='cedit'?'cedit':b.dataset.id==='explore'?'explore':'drill',0); return;
    case 'cpedit': st.cpDel=null; if(b.dataset.id==='cedit'){cpOpen('cedit',0); return;} cpOpen('drill',cur.prog&&cur.prog[cur.pci]?cur.prog[cur.pci].bar:0); return;
    case 'cpdel': if(st.cpDel!==b.dataset.id){st.cpDel=b.dataset.id; render(); return;} mineDelete(b.dataset.id); return;
    case 'bsongpick': bsong(b.dataset.id); return;
    case 'bnew': st.bnew={name:buildText(captureBuild()).replace(/&amp;/g,'&').split(' · ').slice(0,2).join(' · ').slice(0,60)}; st.bmsg=''; renderEx(); {const n=document.getElementById('bName'); if(n){n.focus(); n.select();}} return;
    case 'bnewno': st.bnew=null; renderEx(); return;
    case 'bnewok':{const el=document.getElementById('bName'), name=(el?el.value:'').replace(/[<>&"]/g,'').trim();
      if(!name){if(el) el.focus(); return;}
      saveNewEx(name); st.bnew=null; st.bmsg=`Saved as ${esc(name)}, under Yours in the Exercises tab.`; renderEx(); return;}
    case 'exgoal':{if(!st.ex) return; const q=isQuiz(exOf(st.ex.ex)); st.ex.goal=Math.max(q?50:30,Math.min(q?100:260,st.ex.goal+(+b.dataset.v))); render(); return;}
    case 'exsave': exSave(); render(); return;
    case 'exclose': exEnd(); render(); return;
    case 'excust': editStart(); {const n=exHeadEl.querySelector('.chip.bc,.chip.exc'); if(n) n.focus({preventScroll:true});} return;
    case 'edsave': editSave(); return;
    case 'edcancel': editCancel(); return;
    case 'pmenu':{const m=b.dataset.m; st.pmenu=st.pmenu===m?null:m; if(st.mode==='practice') render(); else renderEx();
      const mm=st.pmenu&&document.querySelector('.smenu:not([hidden])'); if(mm&&mm.scrollIntoView) mm.scrollIntoView({block:'nearest'});
      const n=document.querySelector(st.pmenu?'.smenu:not([hidden]) .mi[aria-checked="true"],.smenu:not([hidden]) .mi':`[data-act="pmenu"][data-m="${m}"]`); if(n) n.focus({preventScroll:true}); return;}
    case 'echip': cchoose(b.dataset.row,b.dataset.v); return;
    case 'ecsave': ceditSave(); return;
    case 'eccancel': st.cedit=null; render(); return;
    case 'ecgoal':{const c=st.cedit; if(!c) return; const q=isQuiz(exOf(c.ex)); c.d.goal=Math.max(q?50:30,Math.min(q?100:260,c.d.goal+(+b.dataset.v))); render(); return;}
    case 'exgo': case 'exprev': case 'exnext':{const r=st.ex&&LOG.routines[st.ex.rid]; if(!r) return; const k=r.items.findIndex(x=>x.uid===st.ex.uid);
      exGo(r,act==='exgo'?i:act==='exprev'?k-1:k+1); return;}
    case 'exleave': exEnd(); setMode('practice'); return;
    case 'exsel': saved.rid=b.dataset.id; st.exEdit=false; st.exUndo=null; st.exRmUndo=null; st.exConfirm=false; st.cedit=null; save(); render(); return;
    case 'exnew':{exNewRoutine(`Session ${routines().length+1}`); st.exEdit=true; st.exConfirm=false; render(); const el=document.getElementById('exName'); if(el){el.focus(); el.select();} return;}
    case 'exedit': st.exEdit=true; st.exConfirm=false; render(); return;
    case 'exdone': st.exEdit=false; st.exUndo=null; st.exConfirm=false; st.cedit=null; render(); return;
    case 'exup': case 'exdown':{const r=openRoutine(); if(r) exMove(r,i,act==='exup'?i-1:i+2); render(); return;}
    case 'excusti':{const r=openRoutine(), it=r&&r.items[i]; if(it) ceditStart(r,it); return;}
    case 'exdel':{const r=openRoutine(); if(!r||!r.items[i]) return; st.exUndo={rid:r.id,k:i,it:r.items[i]}; r.items.splice(i,1); touch(r); render(); return;}
    case 'exundo':{const u=st.exUndo, r=openRoutine(); st.exUndo=null; if(!u||!r||r.id!==u.rid) return render(); r.items.splice(Math.min(u.k,r.items.length),0,u.it); touch(r); render(); return;}
    case 'exdup':{const r=openRoutine(); if(!r) return; exNewRoutine(`${r.name} copy`,r.items.map(it=>({uid:newUid(),ex:it.ex,set:JSON.parse(JSON.stringify(it.set||{}))}))); render(); return;}
    case 'exrm': st.exConfirm=true; render(); return;
    case 'exrmno': st.exConfirm=false; render(); return;
    case 'exrmyes':{const r=openRoutine(); if(!r) return; st.exRmUndo={id:r.id,r:JSON.parse(JSON.stringify(r))}; st.exUndo=null; r.gone=true; r.items=[]; touch(r); // kept as a marker, so a sync doesn't bring it back
      if(st.ex&&st.ex.rid===r.id) st.ex=null; st.exConfirm=false; st.exEdit=false; saved.rid=null; save(); render(); return;}
    case 'exrekeyok':{const r=openRoutine(); if(r&&r.rekey){r.rekey={...r.rekey,state:'ok'}; delete r.rekey.was; touch(r);} render(); return;}
    case 'exrekeyundo':{const r=openRoutine(); tuRekeyUndo(r); render(); return;}
    case 'exrmundo':{const u=st.exRmUndo; st.exRmUndo=null; if(u&&LOG.routines[u.id]&&LOG.routines[u.id].gone){LOG.routines[u.id]={...u.r,gone:false,updated:now()}; saved.rid=u.id; st.exEdit=false; saveLog(); save();} render(); return;} // the session trashcan's Undo (Evan, 2026-12-18)
    case 'exitem': exGo(openRoutine(),i); return;
    case 'expick':{const r=LOG.routines[b.dataset.id]; if(r){st.exEdit=false; exGo(r,Math.min(runOf(r).at||0,r.items.length-1));} return;}
    case 'exsong':{const id=b.dataset.id; if(!isSong(id)) return; setMode('songs'); st.song=id; st.newSong=false; st.vpick=null; st.songPane=null; render(); return;}
    case 'exresume':{const r=openRoutine(); if(r) exGo(r,Math.min(runOf(r).at||0,r.items.length-1)); return;}
    case 'exover':{const r=openRoutine(); if(!r||!r.items.length) return; LOG.runs[r.id]={at:0,done:[],t:0}; exGo(r,0); return;}
    case 'extry': exStart({ex:b.dataset.ex}); return;
    case 'exbuild': exEnd(); setMode('drill'); return;
    case 'exudel':{const id=b.dataset.ex, u=LOG.exuser[id.slice(2)]; if(!u) return;
      if(st.exDel!==id){st.exDel=id; render(); return;}
      st.exDel=null; Object.assign(u,{gone:true,updated:now()}); routines().forEach(r=>{const n=r.items.length; r.items=r.items.filter(x=>x.ex!==id); if(r.items.length!==n) r.updated=now();});
      if(st.ex&&st.ex.ex===id) st.ex=null; saveLog(); render(); return;}
    case 'exadd':{const r=openRoutine()||exNewRoutine('My session'); r.items.push({uid:newUid(),ex:b.dataset.ex,set:{}}); touch(r); render(); return;}
    case 'songopen': st.song=b.dataset.id; st.newSong=false; st.vpick=null; st.songPane=null; if(st.gpNew) st.gpNew.delete(st.song);
      if(focusSong()&&saved.fsong!==st.song){setFocusSong(st.song);} // in Song mode, the open song is the focus
      if(st.mode!=='songs') setMode('songs'); else render(); return;
    case 'songform': st.newSong=true; st.songPane=null; st.prefill=null; st.vpick=null; if(st.mode!=='songs') setMode('songs'); else render(); {const el=document.getElementById('sgName'); if(el) el.focus();} return;
    case 'songcancel': st.newSong=false; st.prefill=null; render(); return;
    case 'songdel': st.songDel=b.dataset.id; render(); return;
    case 'songdelno': st.songDel=null; render(); return;
    case 'songdelyes': songDelete(b.dataset.id); return;
    case 'songadd':{
      const val=id=>{const el=document.getElementById(id); return el?el.value:'';};
      const say=m=>{const el=document.getElementById('sgMsg'); if(el) el.textContent=m;}; // nothing typed is lost
      const text=val('sgChords'), bad=parseChords(text).bad;
      if(!val('sgName').trim()){say('Give it a title first.'); return;}
      if(bad.length){say(`Fretmap can't read ${bad.slice(0,4).map(x=>`“${x}”`).join(', ')}. Write chords like A, E6, Dmaj7, F#m, Bb7 or C/G.`); return;}
      const id=addSong(val('sgName'),val('sgArtist'),val('sgLink'),-1,0,'pop',text,{});
      saveParts(id,[{name:'Verse',text}]); st.song=id; st.newSong=false; st.prefill=null; render(); return;}
    case 'songkeydet':{const id=b.dataset.id, sk=LOG.skills[id], K=sk&&sk.gp&&kdK(sk.gp.kd); if(!K) return; delete sk.keyBy; setSong(id,{key:K.key,minor:K.minor});
      const fs=focusSong(); if(fs&&fs.id===id){F.key=K.key; F.fam='major'; F.mode=K.minor?5:0; fillSelects(); refresh();}
      if(st.gp&&!st.gp.tab&&st.gp.fid===sk.gp.id) st.gp.guess=gpKeyOf(st.gp); render(); return;}
    case 'rate':{const id=b.dataset.id, r=+b.dataset.v, sk=LOG.skills[id]; if(sk) setSong(id,{rating:sk.rating===r?r-1:r}); render(); return;}
    case 'songedit': cpOpen('song',cur.prog&&cur.prog[cur.pci]?cur.prog[cur.pci].bar:0); return;
    case 'songexplore':{const id=b.dataset.id; if(!LOG.skills[id]) return; if(saved.fmode!=='song'||saved.fsong!==id) setFocusSong(id); setMode('explore'); return;}
    case 'songplay':{const id=b.dataset.id; if(!LOG.skills[id]) return;
      if(saved.fmode!=='song') saved.fkey={key:F.key,fam:F.fam,mode:F.mode,pos:F.pos,line:D.line,prog:songProg(D.prog)?'pop':D.prog}; // Practice puts the focus on the song
      saved.fmode='song'; saved.fsong=id;
      const how=b.dataset.how; st.spm=null;
      if(how) saved.spart={...(saved.spart||{}),[id]:+b.dataset.part}; // a part's Song or Drill: only that part; Practice keeps the part picked last
      if(how==='song'&&songPartFile(id)){gpOpenSongPart(id,+b.dataset.part); return;} // the song's Guitar Pro file, looped on the part's bars
      if(how==='drill'){if(st.gp&&!st.gp.off) gpSwap(false); applySetup({...songSetup(LOG.skills[id],id),plan:'strum'},false); D.sbg=''; R.pat='quarters'; R.swing=false; save(); // its chords, a down strum a beat to the click (not saved to the song)
        document.querySelector('#modes [data-mode="drill"]').click(); return;}
      applySetup(songSetup(LOG.skills[id],id)); return;}
    case 'spmenu':{const k=+b.dataset.part; st.spm=st.spm===k?null:k; render(); const n=st.spm!=null&&document.querySelector('.sbmenu .mi:not([disabled])'); if(n) n.focus({preventScroll:true}); return;}
    case 'partadd':{const sk=LOG.skills[st.song]; if(!sk) return; const parts=songParts(sk).map(p=>({...p})), used=new Set(parts.map(p=>p.name));
      parts.push({name:['Chorus','Bridge','Intro','Outro','Solo'].find(x=>!used.has(x))||`Part ${parts.length+1}`,text:''}); saveParts(st.song,parts); render();
      {const ta=document.querySelector(`textarea[data-part="${parts.length-1}"]`); if(ta) ta.focus();} return;}
    case 'partdel':{const sk=LOG.skills[st.song]; if(!sk) return; const parts=songParts(sk).filter((p,k)=>k!==+b.dataset.part); st.vpick=null; saveParts(st.song,parts); if(D.line==='prog'&&D.prog===st.song) refresh(); render(); return;}
    case 'vpick':{const n=b.dataset.n, k=+b.dataset.part; st.vpick=st.vpick&&st.vpick.n===n&&st.vpick.part===k?null:{n,part:k}; render(); return;}
    case 'vset': case 'vtype': case 'vclear':{
      const sk=LOG.skills[st.song], n=b.dataset.n; if(!sk) return;
      let f=act==='vset'?parseFrets(b.dataset.f):act==='vtype'?parseFrets((document.getElementById('vType')||{}).value):null;
      if(act==='vtype'&&!f){const m=document.getElementById('vMsg'); if(m){m.textContent=`That needs six strings, ${tunLH()}, such as x32010 or x02220.`; m.style.color='var(--bad)';} return;}
      const vs={...(sk.voicings||{})}; if(f) vs[n]=fretText(f); else delete vs[n];
      setSong(st.song,{voicings:vs}); if(D.line==='prog'&&D.prog===st.song) refresh();
      if(f) hearFrets(f); render(); return;}
    case 'vhear':{const sk=LOG.skills[st.song], n=b.dataset.n, typed=parseFrets((document.getElementById('vType')||{}).value);
      const f=typed||(sk.voicings&&sk.voicings[n]&&parseFrets(sk.voicings[n]))||autoVoicing(n,sk.key??0); if(f) hearFrets(f); return;}
    case 'sgstep': case 'sgdir': case 'sgres': case 'sgswing':{ // the song's strum pattern, or a part's own (data-sp)
      const sk=LOG.skills[st.song]; if(!sk) return; const k=b.dataset.sp!==undefined?+b.dataset.sp:-1, sp=(k>=0?partStrum(st.song,k):sk.strum)||null, P=patOf(sp);
      if(act==='sgstep'||act==='sgdir'){const c=P.steps[i], nx=act==='sgstep'?nextStep(c):FLIP_OF[c]; if(!nx) return; setSongStrum(st.song,{pat:'custom',swing:P.swing,custom:{res:P.res,steps:P.steps.slice(0,i)+nx+P.steps.slice(i+1)}},k);}
      else if(act==='sgres'){const res=+b.dataset.v; if(res===P.res) return; setSongStrum(st.song,{pat:'custom',swing:P.swing,custom:{res,steps:reGrid(P.steps,res)}},k);}
      else setSongStrum(st.song,{...(sp&&sp.pat?sp:{pat:P.id}),swing:!P.swing},k);
      if(songNow()===st.song) regen(); else render(); return;}
    case 'pown':{const k=+b.dataset.part; if(!LOG.skills[st.song]) return; setPartOwn(st.song,k,!partStrum(st.song,k)); if(songNow()===st.song) regen(); else render(); return;}
    case 'spown':{const id=songNow(), k=id?songPart(id):-1; if(k<0) return; setPartOwn(id,k,!partStrum(id,k)); regen(); return;}
    case 'lgtoken':{const t=(document.getElementById('lgToken').value||'').trim(); if(!t) return; setToken(t); sync.state=''; render(); syncNow(); return;}
    case 'lgsync': syncNow(); return;
    case 'setopen': setOpen(b.dataset.v); return;
    case 'lgforget': setToken(''); sync.state=''; render(); return;
    case 'lgexport': exportLog(); return;
    case 'lgimport': document.getElementById('lgFile').click(); return;
    case 'rstep': case 'rdir':{ // a step's kind (strum, accent, chuck, ghost), or the way it's strummed
      const P=curPat(), c0=P.steps[i]; if(act==='rdir'&&!FLIP_OF[c0]) return;
      if(R.pat!=='custom'){R.custom={res:P.res,steps:P.steps}; R.pat='custom';}
      const c=R.custom.steps[i], nx=act==='rdir'?FLIP_OF[c]:nextStep(c);
      R.custom.steps=R.custom.steps.slice(0,i)+nx+R.custom.steps.slice(i+1); save(); keepSongStrum();
      st.seq=genSeq(); if(st.playing){logStop(); logStart();} render(); // same length, so a running drill carries on with the new pattern
      if(D.notes&&nx!=='.'&&cur.voicing&&!st.playing) try{ensureAC(); rstrum(ac.currentTime+0.02,cur.voicing,stepDown(nx,i),nx,0.3);}catch(err){} // hear the new step
      return;}
    case 'rres':{
      const res=+b.dataset.v, sp=R.custom.steps; if(res===R.custom.res) return;
      R.custom={res,steps:reGrid(sp,res)};
      save(); keepSongStrum(); regen(); return;}
    case 'feel':{ // the practice bar's Feel: straight or shuffled
      R.swing=b.dataset.v==='shuffle'; save(); keepSongStrum(); if(st.playing){logStop(); logStart();} render(); return;}
    case 'rtog':{
      const k=b.dataset.k; R[k]=!R[k]; save(); keepSongStrum();
      if(st.playing){logStop(); logStart();}
      render(); return;}
    case 'restart': stopMet(); startMet(0); return;
    case 'slower': case 'faster':
      saved.bpm=Math.max(30,Math.min(260,saved.bpm+(act==='faster'?4:-4))); save(); document.getElementById('bpmVal').textContent=saved.bpm; return;
    case 'tap':{
      const now=performance.now(); met.taps=met.taps.filter(t=>now-t<2500); met.taps.push(now);
      if(met.taps.length>=2){const d=(met.taps[met.taps.length-1]-met.taps[0])/(met.taps.length-1); saved.bpm=Math.max(30,Math.min(260,Math.round(60000/d))); save(); document.getElementById('bpmVal').textContent=saved.bpm;}
      return;}
    case 'keepbox': st.picking=false; st.seq=genSeq(); render(); return;
    case 'exch':{const E=exSong(); if(!E) return; if(st.exName!==b.dataset.n){st.lkFv=null; st.lkFh=null;} st.exName=b.dataset.n; st.exTap=null; render();
      if(saved.sound){const f=exVoicing(E,b.dataset.n); if(f) hearFrets(f);}
      if(b.closest('.cchips')){const el=[...document.querySelectorAll('.cchips [data-act="exch"]')].find(x=>x.dataset.n===b.dataset.n); if(el) el.focus();} return;}
    case 'fcset':{const k=b.dataset.k, x=k&&lkChords().find(c=>c.ch.name===k); saved.fcFr=x&&x.v?x.v.frets.slice():FC_NONE.slice(); if(x&&x.v&&saved.sound) hearFrets(saved.fcFr); break;}
    case 'fchear':{const fr=fcFr(); if(fr.some(f=>f!=null)) hearFrets(fr); return;}
    case 'lkhear':{const x=st.lkPin&&lkChords().find(c=>c.ch.name===st.lkPin), f=x&&(fingPick(x.ch,cur.key)||(x.v&&x.v.frets)); if(f) hearFrets(f); return;}
    case 'exhear':{const E=exSong(); const f=E&&E.sel&&((st.lkFv&&E.c&&fingPick(E.c,E.key))||exVoicing(E,E.sel)); if(f) hearFrets(f); return;}
    case 'exlab': if(b.dataset.v==='fing'){saved.lkFing=saved.lkFlab=true; break;} fingOff(); saved.exlab=b.dataset.v; break;
    case 'lksev': D.sev=!D.sev; st.lkPin=null; st.lkHov=null; refresh(); break;
    case 'lkch':{const k=b.dataset.k; st.cbx.on=false;
      if(fcOn()){const x=lkChords().find(c=>c.ch.name===k); if(x&&x.v){saved.fcFr=x.v.frets.slice(); if(saved.sound) hearFrets(saved.fcFr);} st.lkHov=null; break;} st.lkPin=st.lkPin===k?null:k; st.lkHov=null; st.lkFv=null; st.lkFh=null;
      const x=st.lkPin&&lkChords().find(c=>c.ch.name===k); if(x&&x.v&&saved.sound) hearFrets(x.v.frets); break;}
    case 'iv': st.visible.has(i)?st.visible.delete(i):st.visible.add(i); break;
    case 'show': st.visible=new Set(b.dataset.v==='chord'?chordTones():cur.allowed); break;
    case 'labels': if(b.dataset.v==='fing'){saved.lkFing=saved.lkFlab=true; break;} fingOff(); saved.labels=b.dataset.v; break; // Fingers: finger numbers on the chord's dots, and its shapes up the neck
    case 'xheard': saved.xHeard=!saved.xHeard; break; // Explore: with a chord on the neck, show only the notes it sounds
    case 'lktri': saved.lkTri=b.dataset.v==='tri'; st.lkFv=null; st.lkFh=null; break;
    case 'lktstr': saved.lkTstr=b.dataset.v; st.lkFv=null; st.lkFh=null; break;
    case 'lkfv':{const t=b.dataset.f; st.cbx.on=false; st.lkFv=st.lkFv&&fretText(st.lkFv)===t?null:JSON.parse(b.dataset.j); st.lkFh=null; if(st.lkFv&&saved.sound) hearFrets(st.lkFv); break;}
    case 'lock': st.cbx.on=false; saved.lkChg=b.dataset.v==='chord'; saved.lkLock=b.dataset.v!=='off'; st.lkSel=null; st.lkAt=null; st.lkPin=null; st.lkHov=null; break;
    case 'answer':{const q=st.q;if(q.answered)return;q.picked=i;q.answered=true;record(i===q.iv);play(q.root);play(q.target,.45);break;}
    case 'hear': play(st.q.root);play(st.q.target,.5); return;
    case 'quiz': if(b.dataset.v!==st.mode) setMode(b.dataset.v); return;
    case 'next': newQuestion(); return;
    case 'reset': saved.hits=0;saved.total=0;saved.streak=0;saved.best=0;saved.weights=Array(12).fill(1); break;
    default: return;
  }
  save(); render();
};
[panel,sheetEl,exHeadEl,exStripEl,document.getElementById('setpage')].forEach(el=>el.addEventListener('click',onClick));
panel.addEventListener('click',e=>{const tr=e.target.closest&&e.target.closest('.sl-t tbody tr'); if(tr&&!e.target.closest('button')){const b=tr.querySelector('.sl-b'); if(b) b.click();}});
panel.addEventListener('input',e=>{if(e.target.id==='tdFind'){st.tdQ=e.target.value; st.tdAsk=false; const t=document.getElementById('tdBody'); if(t) t.innerHTML=tdBodyHTML(); return;}
  if(e.target.id==='exFind'){st.exQ=e.target.value; const t=document.getElementById('exGroups'); if(t) t.innerHTML=exGroupsHTML(openRoutine()); return;}
  if(e.target.id!=='slFind') return; st.songQ=e.target.value; const t=document.getElementById('slRows'); if(t) t.innerHTML=songRows(songSteps());});
function hearFrets(f){ try{ensureAC(); let j=0; f.forEach((x,s)=>{if(x!==null) toneAt(MIDI[s]+capo()+x,ac.currentTime+0.02+(j++)*0.03,0.16);});}catch(err){} }
function strumNow(){ if(!cur.voicing) return; try{ensureAC(); strum(ac.currentTime+0.02,0.2);}catch(err){} st.flashUntil=Date.now()+1600; renderBoard(); setTimeout(renderBoard,1650); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&st.sheet&&document.getElementById('gloss').hidden){st.sheet=false; render(); const g=document.querySelector('[data-act="sheet"]'); if(g) g.focus();} });
// Space always plays or pauses the drill while the page has focus, whatever control was last clicked.
// Captured before buttons and menus see it, so it never also re-clicks a focused button.
let spaceHandled=false;
const typingIn=t=>!!t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.tagName==='INPUT'&&!/^(checkbox|radio|range|button|submit|reset|color|file)$/i.test(t.type)||!!(t.closest&&t.closest('#tutor'))||!!st.setOn);
document.addEventListener('keydown',e=>{
  if(e.key!==' '||typingIn(e.target)||e.metaKey||e.ctrlKey||e.altKey||st.mode!=='drill'||picking()||!document.getElementById('gloss').hidden||cpOpen_()) return;
  e.preventDefault(); e.stopPropagation(); spaceHandled=true;
  if(!e.repeat){ if(document.activeElement&&document.activeElement!==document.body) document.activeElement.blur(); togglePlay(); }
},true);
document.addEventListener('keyup',e=>{ if(e.key===' '&&spaceHandled){ e.preventDefault(); e.stopPropagation(); spaceHandled=false; } },true);
document.addEventListener('keypress',e=>{ if(e.key===' '&&spaceHandled){ e.preventDefault(); e.stopPropagation(); } },true);
document.addEventListener('keydown',e=>{
  const tag=e.target.tagName;
  if(e.key===' '||typingIn(e.target)||tag==='SELECT'||tag==='INPUT'||tag==='TEXTAREA'||e.metaKey||e.ctrlKey||e.altKey||cpOpen_()) return;
  else if((e.key==='ArrowRight'||e.key==='ArrowLeft')){ e.preventDefault(); document.querySelector(`[data-step="${e.key==='ArrowRight'?1:-1}"]`).click(); }
  else if('12345'.includes(e.key)&&e.key.length===1){ document.querySelectorAll('#modes button')[+e.key-1].click(); }
});
document.addEventListener('keydown',e=>{ // Drill's own (the highway's are in its block): C marks the run just played Clean; + − zoom Drill's highway
  if(st.mode!=='drill'||gpView()||typingIn(e.target)||e.metaKey||e.ctrlKey||e.altKey||cpOpen_()||!document.getElementById('gloss').hidden) return; const k=e.key;
  if((k==='c'||k==='C')&&canClean()){ e.preventDefault(); if(gradeOf(lg.last)!=='clean') gradeRun('clean'); return; }
  if(dhOn()&&(k==='+'||k==='='||k==='-')){ e.preventDefault(); const i=GP_ZS.indexOf(gpZoom()); gpZoomTo(GP_ZS[Math.max(0,Math.min(4,i+(k==='-'?1:-1)))]); }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&st.playing) pauseMet(); if(document.hidden&&st.gp&&st.gp.playing) gpPause(); if(document.hidden) syncNow();});



