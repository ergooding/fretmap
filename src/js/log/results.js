// ---- how a run went: one result for every exercise (Evan, 2026-12-14). A Drill run and a highway stretch both show resultHTML and
// record it with gradeEntry; e.clean (the bpm it was clean at) stays what every ✓, best tempo and goal reads. stepProgress is
// what a session step shows. See "Exercise results" in CLAUDE.md for adding an exercise type.
const RESULTS=[['clean','Clean'],['mostly','Mostly'],['notyet','Not yet']], RESULT_WORD={clean:'clean',mostly:'mostly clean',notyet:'not clean yet'};
const gradeOf=e=>e?e.grade||(e.clean?'clean':''):''; // entries from before the three answers have only clean
function gradeEntry(e,v,bpm,pct){ // v '' takes the result back
  if(!e) return; if(v) e.grade=v; else delete e.grade;
  if(v==='clean'){e.clean=bpm; if(pct!=null) e.cleanPct=pct;} else {delete e.clean; delete e.cleanPct;}
}
function resultHTML(o){ // the tally (passes · time) and the three buttons. o: grade, passes, secs, act, id, off (why they're off, or ''), tip(v), sug (a result fretmap heard: a dashed outline)
  const n=o.passes||0, tally=o.secs==null?'':`<span class="rtally"><b>${n} pass${n===1?'':'es'}</b> · <span class="rtime">${minSec(o.secs)}</span></span>`;
  return `<span class="result"${o.id?` id="${o.id}"`:''}>${tally}<span class="rgroup" role="group" aria-label="How did it go?">${RESULTS.map(([v,l])=>`<button class="rg${v==='clean'?' ok':''}${o.sug===v?' sug':''}" data-act="${o.act}" data-v="${v}" aria-pressed="${o.grade===v}"${o.off?' disabled':''} data-tip="${esc(o.off||(o.grade===v?'Click again to take it back.':o.tip(v)+(o.sug===v?' Fretmap’s check of your take suggests this one (dashed outline); it’s still your call.':'')))}">${v==='clean'?'✓ ':''}${l}</button>`).join('')}</span>${o.nk?`<input class="rnote" type="text" data-note="${o.nk}" maxlength="${RUN_NOTE_MAX}" value="${esc(o.note||'')}" placeholder="Comment (optional)" aria-label="Your comment on how it went"${o.off?' disabled':''} data-tip="${esc(o.off||'Optional: a few words on how it went, in your own words. Kept with this result; the tutor reads it.')}">`:''}</span>`;
}
const RUN_NOTE_MAX=200;
const noteFocus=()=>{const a=document.activeElement; return a&&a.classList&&a.classList.contains('rnote')?{k:a.dataset.note,v:a.value,s:a.selectionStart,e:a.selectionEnd}:null;};
function noteRefocus(f){ if(!f) return; const x=document.querySelector(`.rnote[data-note="${f.k}"]`); if(!x||x===document.activeElement||x.disabled) return;
  if(x.value!==f.v) x.value=f.v; x.focus(); try{x.setSelectionRange(f.s,f.e);}catch(e){} } // a redraw while typing keeps the box, its text and the caret
function runNote(v,keep){ const e=lg.last; if(!e) return; v=String(v||'').slice(0,RUN_NOTE_MAX); if(keep) v=v.trim(); if(v) e.note=v; else delete e.note; if(keep) saveLog(); } // Drill: the run just played
addEventListener('input',e=>{ const t=e.target; if(t.classList&&t.classList.contains('rnote')) (t.dataset.note==='gp'?gpNote:runNote)(t.value,false); });
addEventListener('change',e=>{ const t=e.target; if(t.classList&&t.classList.contains('rnote')) (t.dataset.note==='gp'?gpNote:runNote)(t.value,true); });
const minSec=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
function gradeRun(v){ const e=lg.last; if(!e) return; gradeEntry(e,gradeOf(e)===v?'':v,e.bpm[1]); saveLog(); render(); } // Drill: the run just played
const canClean=()=>!st.playing&&lg.last&&lg.last.bpm&&now()-(lg.last.t+lg.last.secs*1000)<10*60e3&&lg.last.skill===skillNow().id;
function addSong(name,artist,link,key,minor,prog,chordText,voicings){
  name=(name||'').trim(); if(!name) return false;
  const slug=(name+' '+(artist||'')).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const id=`song:${slug}`, t=now(), o=LOG.skills[id]&&!LOG.skills[id].gone?LOG.skills[id]:{}; // a deleted song comes back fresh
  const ch=parseChords(chordText), first=ch.chords.length?parseChord(ch.chords[0]):null;
  if(+key<0){key=first?first.root:0; if(first) minor=first.rel.includes(3)&&!first.rel.includes(4)?1:0;} // key from the first chord
  LOG.skills[id]={...o,kind:'song',name,artist:(artist||'').trim(),key:+key||0,minor:!!+minor,prog:PROG_BY[prog]?prog:'pop',added:o.added||t,updated:t,gone:false};
  if(ch.chords.length){LOG.skills[id].chords=ch.chords; LOG.skills[id].chordText=String(chordText).trim().slice(0,400);} else {delete LOG.skills[id].chords; delete LOG.skills[id].chordText;}
  const vs={}; Object.entries(voicings||{}).forEach(([n,f])=>{const x=parseFrets(f); if(x&&ch.chords.includes(n)) vs[n]=fretText(x);});
  if(Object.keys(vs).length) LOG.skills[id].voicings=vs; else delete LOG.skills[id].voicings;
  if(/^https:\/\//.test((link||'').trim())) LOG.skills[id].link=link.trim(); else delete LOG.skills[id].link;
  saveLog(); return id;
}
function songDelete(id){ // a marker stays, so a sync doesn't bring the song back; the practice log keeps its entries
  const sk=LOG.skills[id]; st.songDel=null; if(!sk||sk.kind!=='song'||sk.gone) return render();
  const fid=sk.gp&&sk.gp.id;
  LOG.skills[id]={kind:'song',name:sk.name,artist:sk.artist||'',added:sk.added,updated:now(),gone:true}; saveLog();
  if(fid&&!gpSongOf(fid)&&!(st.gp&&st.gp.fid===fid)) gpDbDel(fid).catch(()=>{}).then(()=>{if(st.gpFiles!==undefined) gpFilesLoad();}); // the open highway keeps its file until ✕
  if(st.song===id){st.song=null; st.vpick=null;}
  if(saved.fmode==='song'&&saved.fsong===id){saved.fsong=null; fillSongSel(); setFocusKey(); if(st.mode!=='songs') return;}
  render();
}
function setSong(id,patch){const sk=LOG.skills[id]; if(!sk) return; Object.assign(sk,patch,{updated:now()}); saveLog();}
