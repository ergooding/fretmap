// ---- recording one: Jam at the top starts it, Stop ends it (Evan, 2026-12-16: starts on Record, not always armed)
var JM={pop:false,err:'',tick:null,t0:0,del:null,kept:null};
const jmTake=()=>{ try{ return LS.take&&LS.take.src==='jam'?LS.take:null; }catch(e){ return null; } };
const jmBusy=()=>{ try{ return !!(LS.busy&&LS.busy.src==='jam'); }catch(e){ return false; } };
const jmList=()=>LS.metas.filter(m=>m.src==='jam').sort((a,b)=>b.at-a.at);
function jmStart(){
  JM.err=''; if(!lsCan()){ JM.err='This browser can’t record from an input. Chrome or Edge can.'; jmShow(); return; }
  ensureAC(); if(st.gp&&st.gp.playing) gpPause(); if(st.playing) pauseMet(); lsPbStop(); if(LS.take) lsEnd();
  const id=rid('k');
  lsBeginT({id,g:null,src:'jam',at:now(),n:0,peak:0,f0:null,t0:null,exp:[],laps:[],map:[],pend:[],cut:null,enc:null,anOn:true,started:false,lap:null,pass:1,u0:null,
    fid:null,file:'Jam',ti:0,track:'',acc:'',tab:true,skill:'jam:'+id,lk:'jam',loop:null,lq:null,bars:null,pct:100,bpm:0,lat:lsLat(),inp:lsInKey(),tune:MIDI.slice(),capo:capo(),hint:jmHint()});
  JM.t0=Date.now(); clearInterval(JM.tick); JM.tick=setInterval(jmBtn,500); JM.pop=false; jmShow();
}
function jmStop(){ clearInterval(JM.tick); JM.tick=null; if(jmTake()) lsEnd('jam'); jmShow(); }
async function jmDone(meta){ // lsEnd hands a finished jam here: read it, keep what was read, show it
  try{ meta.jn=jmAnalyse(meta); }catch(e){ meta.jn={err:`fretmap couldn’t read this jam: ${e.message||e}`}; }
  if(!meta.notes&&meta.an&&meta.an.none) meta.jn={err:`The note reader didn’t run: ${meta.an.none}`};
  if(!meta.jn.err) meta.file=`Jam ${new Date(meta.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`;
  try{ await lsPut(meta,null); await lsLoad(); }catch(e){}
  if(!saved.lsRec) lsClose(); // the input was opened for the jam only
  if(meta.jn.err){ JM.err=meta.jn.err; JM.pop=true; jmShow(); return; }
  jmOpen(meta.id);
}
function jmOpen(id){ // the jam on the highway, like a tab: the song file that was open waits and comes back on ✕
  const m=LS.metas.find(x=>x.id===id); if(!m||!m.jn||m.jn.err) return false;
  if(st.ex) exEnd();
  const song=jmSong(m), keep=st.gp&&!st.gp.tab?st.gp:st.gp&&st.gp.keep||null;
  gpStop(); stopMet(); st.paused=false;
  const prev=st.gp&&!st.gp.tab?{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()}:st.gp&&st.gp.prev||{key:F.key,fam:F.fam,mode:F.mode,fmode:saved.fmode,tune:MIDI.slice()};
  st.gpErr=''; st.gp={song,name:m.file,ti:0,prev,cur:0,playing:false,loop:null,win:0,lap:null,tab:true,jam:id,keep};
  if(saved.gpSpeed==null) saved.gpSpeed=1;
  gpBuild(); st.gp.det=gpKeyGuess(song); st.gp.guess=gpKeyOf(st.gp); gpSetTune();
  const K=m.jn.key; Object.assign(F,{key:K.root,fam:'major',mode:K.mode}); refresh(); st.visible=new Set(cur.allowed); fillSelects();
  JM.pop=false; JM.kept=null; JM.del=null; if(st.mode!=='drill') setMode('drill'); save(); render(); jmShow(); lsView(id); return true;
}
const jmOn=()=>!!(st.gp&&st.gp.jam);
const jmMeta=()=>jmOn()&&LS.metas.find(x=>x.id===st.gp.jam)||null;
function jmRange(){ // the bars Keep takes: the loop if there is one, else the first 8 (at most 16)
  const g=st.gp, n=g.song.bars.length; if(g.loop){ const a=g.bars[g.loop[0]].bi+1, b=g.bars[g.loop[1]].bi+1; return [a,Math.min(b,a+15)]; } return [1,Math.min(n,8)]; }
function jmKeep(){ // bars of the transcript as a tab exercise in a new session, checked as any tab is
  const m=jmMeta(); if(!m) return; const song=jmSong(m), [a,b]=jmRange(), tr=song.tracks[0], bars=[];
  for(let i=a-1;i<b;i++) bars.push(tr.beats.filter(x=>x.bar===i).map(x=>`${JM_TOK[x.d]}:${x.rest?'r':x.notes.map(n=>`${n.s}/${n.f}${n.tie?'=':''}`).join('+')}`).join(' '));
  const ch=m.jn.chords.slice(a-1,b), tab={name:`${m.file}, bars ${a}–${b}`.slice(0,60),tempo:song.tempo,time:'4/4',bars,...(ch.some(Boolean)?{chords:ch.map(c=>c||'')}:{}),tuning:(m.tune||MIDI).slice(),capo:m.capo||0};
  const P=tabParse(tab); if(P.errs.length){ JM.kept={err:`These bars don’t make a tab fretmap can play: ${P.errs[0]}`}; render(); return; }
  const r=exNewRoutine(tab.name,[{uid:rid('i')+0,ex:'tab',set:{key:F.key,fam:F.fam,mode:F.mode,tab,from:60,to:100,step:5,now:60},tip:{kind:'',why:'Kept from a jam: fretmap’s transcription of what you played, frets guessed.',focus:'',moveOn:''}}]);
  r.from='jam'; saveLog(); JM.kept={rid:r.id,name:r.name}; render();
}
function jmSend(){ // the jam goes to the tutor as a pill; only the ones sent with this button (Evan, 2026-12-16)
  const m=jmMeta(); if(!m) return; st.tu.jam={id:m.id,label:m.file};
  if(st.tu.off) [...st.tu.off].forEach(k=>{if(k.startsWith('jam:')) st.tu.off.delete(k);});
  tuShow(true); tuRender(); setTimeout(()=>{const i=document.getElementById('tuIn'); if(i) i.focus();},0);
}
function jmCtx(){ // in the tutor's context while a jam is sent: its summary; the notes come from take_info
  const J=st.tu&&st.tu.jam, m=J&&LS.metas.find(x=>x.id===J.id); if(!m||!m.jn||m.jn.err) return null;
  return {id:m.id,label:m.file,about:'A jam the player recorded in fretmap on their own (no click, no backing) and chose to send. fretmap transcribed it from the audio: the tempo grid, bars, key, chords and frets are its guesses, and a quick bend reads as the note it reaches. No audio is sent.',
    summary:m.jn.sum,bars:m.jn.bars,tempo:`${m.jn.bpm} bpm`,key:m.jn.key.name,howToGetNotes:'Call take_info with from_bar and to_bar (up to 16 bars a call) for the notes of bars.'};
}
function jmTakeInfo(x){ // the take_info tool: bars of the jam that was sent, note by note
  const J=st.tu&&st.tu.jam, m=J&&LS.metas.find(y=>y.id===J.id); if(!m||!m.jn||m.jn.err) return {error:'No jam was sent. The player sends one with Send to tutor after recording it.'};
  const N=m.jn.bars, a=Math.max(1,+x.from_bar||1), b=Math.min(N,+x.to_bar||a); if(a>N) return {error:`The jam has ${N} bars.`}; if(b<a) return {error:'to_bar comes before from_bar.'};
  if(b-a>15) return {error:'At most 16 bars a call.'};
  const J2=m.jn, per=J2.per, BAR=8*per, tune=(m.tune||MIDI).map(v=>v+(m.capo||0)), sp=spellIn(J2.key.root,J2.key.kind==='minor'?JM_SCALES.minor:J2.key.kind==='major'?JM_SCALES.major:JM_SCALES.mixo);
  const len=n=>{ const q=n/(2*per); return q>=4?'whole':q>=3?'dotted half':q>=2?'half':q>=1.5?'dotted quarter':q>=1?'quarter':q>=.75?'dotted 8th':q>=.5?'8th':q>=.25?'16th':'32nd'; };
  const bars={}; for(let i=a;i<=b;i++){ const E=J2.ev.filter(e=>Math.floor(e[0]/BAR)===i-1);
    bars[`bar ${i}${J2.chords[i-1]?` (${J2.chords[i-1]})`:''}`]=E.length?E.map(([j,l,t,,,fr])=>`${jmCount(j%BAR,per)} = ${fr.map(([s,f])=>`${sp((tune[6-s]+f)%12)}${jmOct(tune[6-s]+f)} {${s},${f}}`).join(' + ')}, ${len(l)} (at ${minSec(t/1000)})`).join('; '):'rest'; }
  return {jam:m.file,bars,noteFormat:'count in the bar (fretmap’s grid) = note {string,fret} (string 1 the highest; + joins notes struck together), how long it’s written, and when in the recording.'};
}
