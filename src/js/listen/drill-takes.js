function lsNewTakeD(){ const sk=skillNow();
  return {id:rid('k'),g:null,src:'drill',at:now(),n:0,peak:0,f0:null,t0:null,exp:[],laps:[],map:[],pend:[],cut:null,enc:null,anOn:true,started:false,lap:null,pass:1,u0:null,
    fid:null,file:sk.name,ti:0,track:'',acc:'',tab:false,skill:sk.id,lk:'drill:'+sk.id+(loopOn()?`:${st.loop.a}-${st.loop.b}`:''),loop:null,lq:null,bars:null,pct:100,bpm:saved.bpm,lat:lsLat(),inp:lsInKey(),eidsD:[]};
}
function lsBeginD(){ if(!saved.lsRec||LS.take||!lsDrillOn()) return; lsBeginT(lsNewTakeD()); }
function lsEndD(){ if(lsDrillTake()) lsEnd(); }
function lsQD(k){ const n=st.seq[k]; if(!n) return 0; return n.n?((n.bar||0)-((st.seq[0]&&st.seq[0].bar)||0))*4+n.k*4/n.n:k/D.sub; } // where step k sits, in quarters from the line's start
function lsExpD(t,k){ const T=lsDrillTake(); if(!T) return; const n=st.seq[k]; if(!n) return;
  const q=lsQD(k), u=Math.floor(q/4+1e-9); T.map.push([Math.round(t*1000),Math.round(q*1e4)/1e4,T.pass]); if(n.rest) return;
  const d=Math.round((n.n?60/saved.bpm*4/n.n:60/saved.bpm/D.sub)*1000);
  const push=(s,f,ch,fl)=>T.exp.push({t:t*1000,q,s:6-s,f,m:MIDI[s]+capo()+f,ch,d,fl,bt:0,p:T.pass,u,k});
  if(n.chord){ // a strum: the strings it sounds (an upstroke only reaches the top four, as Drill plays it); a chuck is muted, so not checked
    const c=n.n?stepKind(n.strum||'x'):'x'; if(c==='.') return;
    const v=n.n?(n.v||(cur.prog&&cur.prog[n.ci]&&cur.prog[n.ci].voicing)):cur.voicing; if(!v) return;
    const down=n.n?(n.down??n.k%2===0):true, ss=(down?[0,1,2,3,4,5]:[5,4,3,2]).filter(s=>v.frets[s]!==null&&v.frets[s]!==undefined);
    ss.forEach(s=>push(s,v.frets[s],ss.length,c==='m'?1:0)); return; }
  push(n.s,n.f,1,n.sl?4:0);
}
function lsTabMarksD(){ // a take's marks on Drill's tab: a ring in the result's color around each fret of the pass shown (dashed: missed)
  const el=document.getElementById('tab'); if(!el) return;
  el.querySelectorAll('b.lsk').forEach(b=>{b.className=b.className.replace(/\s*\blsk\b.*$/,'');});
  const m=LS.view; if(!m||m.src!=='drill'||!lsHere()||!LS.R) return; const R=LS.R;
  R.exp.forEach(e=>{ if(e.p!==LS.pass) return; const M=R.mk[e.i]; if(!M||M.k==='none'||M.k==='unsure') return; const k=m.exp[e.i][11]; if(k==null) return;
    const n=st.seq[k], col=el.querySelector(`.tcol[data-j="${k}"]`); if(!n||!col) return; const s=6-e.s;
    if(!n.chord&&(n.s!==s||n.f!==e.f)) return; // the line changed since this take: no mark
    const ln=col.querySelectorAll('.ln')[5-s], B=ln&&ln.querySelector('b'); if(B) B.className=(B.className?B.className+' ':'')+'lsk '+M.k; });
}
function lsSugD(){ const m=LS.view; if(!m||!m.sum||m.src!=='drill'||!lsHere()||!lg.last) return ''; return (m.eids||[]).includes(lg.last.id)?m.sum.sug:''; }
function lsExpect(L,a,b){ // the notes gpQueue is about to play, with their audio times: what the take is checked against
  const T=LS.take, g=st.gp; if(!T||g!==T.g) return;
  if(L!==T.lap){ T.lap=L; T.pass++; T.laps.push([Math.round((L.t0)*1000),L.q0]); }
  const leg=lsLegato(g), sh=(gpTr()||{}).shift||0;
  for(const e of g.ev){ if(e.q0>=b-1e-9) break; if(e.q0<a-1e-9) continue;
    const ns=e.notes.filter(n=>!n.tie), t=gpTimeOf(L,e.q0); if(!ns.length) continue;
    let end=e.q1; const dur=Math.round((gpTimeOf(L,end)-t)*1000);
    ns.forEach(n=>T.exp.push({t:t*1000,q:e.q0,s:n.s,f:n.f,m:gpMidi(n)+sh,ch:ns.filter(x=>!x.dead).length,d:dur,
      fl:(n.dead?1:0)|(n.ghost?2:0)|(leg.has(n)?4:0)|(n.bend?8:0),bt:n.bend?Math.round(Math.max(...n.bend.map(p=>p.val))):0,p:T.pass,u:gpBarAt(e.q0)})); }
}
function lsLegato(g){ // notes that aren't picked: the targets of hammer-ons, pull-offs and slides
  if(g.lsLeg&&g.lsLeg.ev===g.ev) return g.lsLeg.set; const set=new Set();
  for(const e of g.ev) for(const n of e.notes) if(n.next&&(n.hammer||n.slide==='legato')) set.add(n.next.n);
  g.lsLeg={ev:g.ev,set}; return set; }
function lsMapTick(){ const T=LS.take, g=st.gp; if(!T||g!==T.g||!g.lap||ac.currentTime<g.lap.t0) return; const t=Math.round(ac.currentTime*1000);
  const last=T.map[T.map.length-1]; if(!last||t-last[0]>=80) T.map.push([t,Math.round(g.cur*1e4)/1e4,T.pass]); }
function lsSeekCut(){ const T=LS.take; if(!T) return; const t=ac.currentTime*1000; T.exp=T.exp.filter(x=>x.t<t); T.lap=null; } // a jump: what was queued past now won't play
function lsMeta(T){ // a finished take's record: times in ms from its first sample; exp = [ms, q, string, fret, midi, notes in the chord, length ms, flags, bend, pass, bar]
  const rel=ms=>Math.round(ms-T.t0*1000);
  return {id:T.id,at:T.at,fid:T.fid,file:T.file,ti:T.ti,track:T.track,acc:T.acc,tab:T.tab,skill:T.skill,lk:T.lk,loop:T.loop,lq:T.lq,bars:T.bars,pct:T.pct,bpm:T.bpm,lat:T.lat,inp:T.inp,secs:Math.round(T.secs*10)/10,
    eids:T.eidsD?T.eidsD.slice():T.eid?[T.eid]:[],star:false,...(T.src?{src:T.src}:{}),...(T.src==='jam'?{tune:T.tune,capo:T.capo,hint:T.hint}:{}),peak:Math.round(T.peak*100)/100,
    exp:T.exp.map(x=>{const r=[rel(x.t),Math.round(x.q*1e4)/1e4,x.s,x.f,x.m,x.ch,x.d,x.fl,x.bt,x.p,x.u]; if(x.k!=null) r.push(x.k); return r;}).filter(x=>x[0]>=0&&x[0]<=T.secs*1000+50),
    map:T.map.map(([t,q,p])=>[rel(t),q,p]).filter(x=>x[0]>=0)};
}
async function lsEnd(who){
  const T=LS.take; if(!T) return; if(T.src==='jam'&&who!=='jam') return; // a jam ends only with its own Stop, not when the highway stops
  LS.take=null;
  if(LS.rec) LS.rec.node.port.postMessage({on:false});
  const g=T.g; T.eid=g&&g.lgEnd>=T.at?g.lgLast:null; // the log entry this run went into (none when it was too short to log)
  T.secs=T.f0==null?0:T.n/T.rate;
  await new Promise(r=>setTimeout(r,60)); // the worklet's last block
  if(T.anOn&&!T.started&&LS.wP){ try{ await LS.wP; await new Promise(r=>setTimeout(r,0)); }catch(e){} } // the note reader was still loading: check this take once it's there
  if(T.f0==null||T.secs<1){ T.dead=true; if(T.started) LS.w.postMessage({cmd:'drop',id:T.id}); lsShow(); return; } // nothing (or under a second) came in
  T.state='saving'; LS.busy=T; lsShow();
  const meta=lsMeta(T);
  let bytes=null; try{ const r=T.enc?await T.enc.end():null; if(r){bytes=r.bytes; meta.mime=r.mime; meta.size=bytes.length;} }catch(e){ meta.encErr=String(e.message||e); }
  try{ if(T.started){ LS.w.postMessage({cmd:'end',id:T.id}); const r=await T.job; meta.cand=r.cand; meta.lvl=r.lvl; if(r.notes) meta.notes=r.notes; meta.an={ms:r.ms,backend:LS.backend}; }
    else meta.an={none:LS.wState==='error'?LS.wErr:'the note reader wasn’t ready'}; }catch(e){ meta.an={none:String(e.message||e)}; }
  if(meta.cand&&T.src!=='jam') meta.sum=lsSum(lsMatch(meta,meta.lat||null)); // a jam has nothing to match against
  try{ await lsPut(meta,bytes); await lsTidy(); }catch(e){ LS.inErr=`The take couldn’t be kept: ${e.message||e}`; }
  LS.busy=null; if(T.src==='jam'){ jmDone(meta); return; }
  if(T.src==='drill'?lsDrillOn()&&meta.skill===skillNow().id:gpOn()&&st.gp===g) lsView(meta.id,true); else lsShow();
}
// ---- matching what was heard to what the highway played (pure: the take's record in, a mark for every note out)
function lsMatch(meta,lat){
  const guess=lat==null?lsLatGuess(meta):null; if(guess!=null) lat=guess; // lat null = the input has none: the take's own offset
  const exp=meta.exp.map((x,i)=>({i,t:x[0],q:x[1],s:x[2],f:x[3],m:x[4],ch:x[5],d:x[6],fl:x[7],bt:x[8],p:x[9],u:x[10]})), off=(lat||0)+LS_BP_OFF;
  const gate=meta.lvl==null?-1e9:meta.lvl-LS_GATE, C=(meta.cand||[]).filter(c=>c[4]==null||c[4]>=gate).map((c,j)=>({j,m:c[0],t:c[1]-off,s:c[2]/100,k:c[3],used:false}));
