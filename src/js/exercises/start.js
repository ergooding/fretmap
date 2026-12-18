// ---- starting and leaving an exercise
function leaveSongFocus(){ // an exercise that isn't a song puts the focus back on the key you had
  if(saved.fmode!=='song') return; saved.fmode='key'; const k=saved.fkey;
  if(k) Object.assign(F,{key:k.key,fam:k.fam,mode:k.mode,pos:k.pos});
  if(songProg(D.prog)) D.prog=k&&k.prog||'pop';
}
const openBox=()=>(cur.pos[0]||{lo:0}).lo; // bluegrass styles play in the lowest box, next to the open strings
function toDrill(){ if(st.mode!=='drill') setMode('drill'); else {st.picking=false; regen();} }
function exStart(o){ // one entry in the browser's history for the whole switch
  const busy=st.navBusy; st.navBusy=true;
  try{exStartNow(o);}finally{st.navBusy=busy;}
  navSync();
}
function applyBuild(s){
  // a setup onto Drill: the chords, how to play each, the pattern, technique and strum, then where on the neck
  D.guide='full';
  if(s.prog==='one'||PROG_BY[s.prog]||mineProg(s.prog)) D.prog=s.prog; else if(!songProg(D.prog)) D.prog='pop';
  D.chord=+s.chord||0; D.plan=PLAY_CH.some(p=>p[0]===s.plan)?s.plan:'both'; D.sbg=s.sbg==='boom'?'boom':''; D.pick=PICK_CH.some(p=>p[0]===s.pick)?s.pick:'arp';
  if(s.pattern) D.pattern=s.pattern;
  if(s.plan==='triads'){if(TSTR.some(x=>x[0]===s.tstr)) D.tstr=s.tstr; if(TINV.some(x=>x[0]===s.tinv)) D.tinv=s.tinv; if(TPLAY.some(x=>x[0]===s.tplay)) D.tplay=s.tplay;}
  D.tech=TECH[s.tech]?s.tech:'any'; D.over=s.over==='restart'?'restart':'through';
  if(s.sub) D.sub=+s.sub; if(s.sev!==undefined) D.sev=!!s.sev; D.resolve=s.resolve==='chord'?'chord':'key';
  if(s.key!=null) F.key=+s.key;
  if(s.fam&&FAMS[s.fam]&&FAMS[s.fam].modes[+s.mode]){F.fam=s.fam; F.mode=+s.mode;}
  refresh();
  if(RPAT[s.rpat]&&!songNow()){R.pat=s.rpat; R.swing=!!RPAT[s.rpat].swing;}
  const w=WHERE.some(x=>x[0]===s.where)?s.where:'focus';
  if(s.pos!=null&&w!=='open'&&w!=='whole') F.pos=+s.pos;
  delete D.bgFrom;
  if(w==='focus'){D.where=F.pos<0?'whole':'focus'; if(F.pos>=0) D.wpos=F.pos;
    if(isBG(D)&&s.pos==null){D.bgFrom=D.where; setWhere('open');}} // a bluegrass style plays in the open position, unless the exercise has its own box
  else setWhere(w);
  refresh();
}
function exStartNow(o){
  const E=exOf(o.ex); if(!E) return;
  const s=fillSet(o.ex,o.set);
  stopMet(); st.paused=false; st.sheet=false; st.picking=false; st.bnew=null; st.edit=null; st.pmenu=null;
  if(st.gp&&st.gp.tab&&!(E.tab&&st.gp.name===tabName(s))) tabPutBack(); // a tab gives the highway back to the song file
  st.ex={rid:o.rid||null,uid:o.uid||null,ex:o.ex,base:s,goal:s.goal};
  if(E.tab||E.loop){saved.timer=+s.timer||0; st.tLeft=null; st.timeUp=0;} // a tab or song loop runs on its own timer too
  if(E.tab){st.gpErr=''; if(tabOpen(s)) gpLoopApply(); else toDrill(); return;}
  if(E.loop){st.gpErr=''; if(gpLoopReady(s)) gpLoopApply(); else toDrill(); return;}
  if(isQuiz(E)){ if(st.mode!==s.quiz) setMode(s.quiz); else render(); return; }
  saved.timer=+s.timer||0; st.tLeft=null; st.timeUp=0; // each exercise runs on its own timer, or none
  if(Number.isInteger(s.bpm)&&s.bpm>=30&&s.bpm<=260) saved.bpm=s.bpm; // a tutor-made exercise starts at the tempo it was made with (Evan, 2026-12-18)
  if(E.id==='songs'){
    const list=rowChips(E.rows[0],s), id=LOG.skills[s.song]&&!LOG.skills[s.song].gone?s.song:(list[0]||[])[0];
    if(id){setFocusSong(id); setPlay(()=>{D.plan=s.plan||D.plan; D.sbg=s.sbg; D.pick=s.pick;}); toDrill();} else {leaveSongFocus(); refresh(); fillSelects(); toDrill();}
    return;
  }
  const song=/^song:/.test(s.prog)&&LOG.skills[s.prog]&&!LOG.skills[s.prog].gone; // a setup you saved over one of your songs
  if(song) setFocusSong(s.prog); else leaveSongFocus();
  applyBuild(song?{...s,key:null,pos:null}:s);
  st.visible=new Set(cur.allowed); fillSelects(); save();
  toDrill();
}
function exGo(r,i){const it=r&&r.items[i]; if(!it||!exOf(it.ex)) return; saved.rid=r.id; setRun(r,{at:i}); exStart({rid:r.id,uid:it.uid,ex:it.ex,set:it.set});}
function exEnd(){if(st.gp&&st.gp.tab) tabPutBack(); st.ex=null; st.bnew=null; st.edit=null; st.pmenu=null;}
function bchoose(k,v){
  // a chip in the builder: switch that choice and keep playing
  if(k==='quiz'){if(st.mode!==v) setMode(v); return;}
  if(k==='chord'&&D.prog==='one'&&+v===D.chord&&!st.playing){strumNow(); return;} // the chord that's on: hear it
  if(k==='wpos'||k==='ekey'){if(st.edit) editPick(k,v); return;}
  switch(k){
    case 'prog': if(saved.fmode==='song') saved.fmode='key'; D.prog=v; break; // a common progression stays in the song's key
    case 'chord': if(D.prog!=='one'){if(saved.fmode==='song') saved.fmode='key'; D.prog='one';} D.chord=+v; break;
    case 'spart': if(!songProg(D.prog)) return; saved.spart={...(saved.spart||{}),[D.prog]:+v}; break;
    case 'plan': setPlan(v); break;
    case 'pick': setPlay(()=>{D.pick=v;}); break;
    case 'tstr': D.tstr=v; break;
    case 'tinv': D.tinv=v; st.tturn=0; break;
    case 'tplay': D.tplay=v; break;
    case 'lpat': case 'tpat': D.pattern=v; break;
    case 'tech': D.tech=v; break;
    case 'over': D.over=v; break;
    case 'rpat': setStrum(v); keepSongStrum(); break; // a song keeps the pattern you pick for it
    case 'where': setWhere(v); break;
    case 'pos': F.pos=+v; break;
    default: return;
  }
  refresh(); fillSelects(); save(); regen();
}
function bsong(id){ // a song from the Chords row's menu: its key and chords, keeping how you play each chord
  if(!LOG.skills[id]) return;
  const plan=D.plan, sbg=D.sbg, pick=D.pick; setFocusSong(id);
  if(D.plan!==plan){setPlay(()=>{D.plan=plan; D.sbg=sbg; D.pick=pick;}); save(); if(st.mode==='drill') regen(); else render();}
}
function captureBuild(){
  const s={prog:D.prog,chord:D.chord,plan:D.plan,sbg:D.sbg,pick:D.pick,tech:D.tech,over:D.over,where:D.where,sub:D.sub,sev:D.sev,resolve:D.resolve,timer:saved.timer||0};
  if(isLinePlan(D.plan)) s.pattern=D.pattern;
  if(D.plan==='triads') Object.assign(s,{tstr:D.tstr,tinv:D.tinv,tplay:D.tplay});
  if(RPAT[R.pat]&&!songNow()) s.rpat=R.pat;
  return s;
}
function exCapture(){ // the exercise's settings as Drill has them now, to compare with or save to the session
  const E=exOf(st.ex.ex), b=st.ex.base, s={...b,goal:st.ex.goal};
  if(isQuiz(E)){if(st.mode==='name'||st.mode==='find') s.quiz=st.mode; return s;}
  Object.assign(s,captureBuild());
  if(!isLinePlan(D.plan)) s.pattern=b.pattern;
  if(!RPAT[s.rpat]) s.rpat=b.rpat;
  if(songProg(D.prog)&&(E.id==='songs'||!/^song:/.test(b.prog||''))){s.prog=b.prog; if(E.id==='songs') s.song=D.prog;} // the song is the focus's, not the setup's
  s.pos=D.where==='focus'&&b.pos!=null?F.pos:b.pos; // each shape in turn moves every pass; the start stays
  if(D.where==='focus'&&b.where!=='focus'&&b.where) s.pos=F.pos;
  if(D.where==='whole'&&(b.where||'focus')==='focus'&&b.pos==null) s.where=b.where; // following a focus that's the whole neck is still following the focus
  return s;
}
const EX_KEYS=['fam','mode','tstr','tinv','tplay','prog','chord','plan','sbg','pick','pattern','tech','over','rpat','where','pos','sub','sev','resolve','song','quiz','goal','timer'];
function exChange(){ // what's different from the session's settings for this exercise, in words, or ''
  if(!st.ex||!st.ex.rid) return '';
  const E=exOf(st.ex.ex), b=st.ex.base, c=exCapture();
  if(isQuiz(E)) return c.quiz!==b.quiz?`You changed the quiz from ${rowLabel(E.rows[0],b.quiz)}.`:c.goal!==b.goal?`You changed the goal from ${b.goal}%.`:'';
  const ov=overList(), lab={prog:['chords',v=>progName(v)],chord:['the chord',v=>(ov[+v]||ov[0]).name],plan:['how you play each chord',v=>listLabel(PLAY_CH,v)],
    pattern:[D.plan==='tones'?'the chord-tone pattern':'the line',patLabel],over:['how the line meets the changes',v=>listLabel(OVER_CH,v)],tech:['the technique',v=>listLabel(TECH_CH,v)],
    sbg:['the strum',v=>v==='boom'?'Boom-chuck':'a strum pattern'],rpat:['the strum pattern',v=>RPAT[v]?RPAT[v].name:v],pick:['the pick',v=>listLabel(PICK_CH,v)],tstr:['the strings',v=>tSetName(v)],tinv:['the inversion',v=>listLabel(TINV,v)],tplay:['how each triad is played',v=>listLabel(TPLAY,v)],where:['where you play',v=>listLabel(WHERE,v)]};
  const live=k=>k==='chord'?c.prog==='one':k==='pattern'?isLinePlan(c.plan):k==='over'?c.plan==='line'&&c.prog!=='one':k==='tech'?isLinePlan(c.plan)
    :k==='sbg'?strums(c):k==='rpat'?strums(c)&&c.sbg!=='boom'&&!songNow():k==='pick'?picks(c):['tstr','tinv','tplay'].includes(k)?c.plan==='triads':true;
  for(const k of Object.keys(lab)){ if(!live(k)||E.id==='songs'&&k==='prog'||k==='rpat'&&b.rpat==null) continue; // a setup with no strum of its own keeps whatever strum is on
    if(String(c[k]??'')!==String(b[k]??'')) return `You changed ${lab[k][0]} from ${esc(lab[k][1](b[k]))}.`; }
  if(c.goal!==b.goal) return `You changed the goal from ${b.goal}${pct(E)}.`;
  if((+c.timer||0)!==(+b.timer||0)) return `You changed the timer from ${timeLabel(b.timer)}.`;
  if(['pos','sub','sev','resolve'].some(k=>b[k]!==undefined&&b[k]!==null&&String(c[k])!==String(b[k]))) return 'You changed this exercise’s settings.';
  return '';
}
function exSave(){
  const r=st.ex&&LOG.routines[st.ex.rid], it=r&&r.items.find(x=>x.uid===st.ex.uid); if(!it) return;
  const c=exCapture(), set={}; EX_KEYS.forEach(k=>{if(c[k]!==undefined&&c[k]!==null) set[k]=c[k];});
  if(c.key!=null) set.key=c.key; if(st.ex.base.pos==null&&c.pos===st.ex.base.pos) delete set.pos;
  it.set=set; touch(r); st.ex.base=fillSet(it.ex,set);
}
function saveNewEx(name){
  // Save as a new exercise: this setup, under Yours in the library
  name=String(name||'').trim().slice(0,60); if(!name) return false;
  const id=rid('x'), t=now(), set={...captureBuild(),goal:st.ex?st.ex.goal:Math.max(40,Math.min(260,saved.bpm))};
  if(songNow()) set.prog=songNow();
  LOG.exuser[id]={id,name,set,created:t,updated:t}; saveLog(); return id;
}
