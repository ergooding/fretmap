    if(it.ex==='gploop'){const tr=g?(g.acc&&g.accTr?g.accTr:g.song.tracks[g.ti]):{}; return {uid:'t'+i,ex:'gploop',why:it.why,...talk,set:{file:g?g.name:'',track:tr.name||'',ti:g?g.ti:0,a:it.a,b:it.b,from:it.from,to:it.to,step:it.step,now:it.from}};}
    return {uid:'t'+i,ex:it.ex,why:it.why,...talk,set:tuSetOf(it,key,fam,mode)};
  });
}
function tuChips(it,np0){
  if(it.ex==='tab') return [...gpLoopChips(it.set),`+${it.set.step}% a clean stretch`];
  if(it.ex==='gploop'){const s=it.set; return [`${s.file}${s.track?', '+s.track:''}`,`Bars ${s.a}–${s.b}`,`${s.from}% → ${s.to}%, +${s.step}% a clean stretch`];}
  const E=exOf(it.ex), s=fillSet(it.ex,it.set), np=np0!==undefined?np0:st.tu.prop&&st.tu.prop.P.newProgression;
  const L=sumList(E,{...s,prog:s.prog==='new'?'one':s.prog}); if(s.prog==='new'&&np) L[0]=s.chords&&Array.isArray(np.bars)?s.chords.map(x=>(np.bars[x-1]||{}).name).join(' → '):`${np.name||'New progression'}: ${(np.bars||[]).map(b=>b.name).join(' → ')}`;
  return [...L,`goal ${s.goal} bpm`];
}
// ---- one place that turns a tutor item into the settings fretmap builds, so the check, the card and the session agree
function tuSetOf(it,key=cur.key,fam=F.fam,mode=F.mode){
  if(it.ex==='tab'){ const g=st.gp&&st.gp.tab?st.gp.keep:st.gp; // a tab is in the tuning the neck is in now (a song's track sets it), with that track's capo
    return {key,fam,mode,tab:{name:String(it.title||'Tab').slice(0,60),tempo:it.tempo,time:it.time||'4/4',bars:Array.isArray(it.bars)?it.bars.map(String):[],...(Array.isArray(it.chord_names)&&it.chord_names.length?{chords:it.chord_names.map(x=>String(x==null?'':x))}:{}),tuning:(st.gp&&st.gp.tab&&st.gp.prev?st.gp.prev.tune:MIDI).slice(),capo:g&&g.song?(g.song.tracks[g.ti]||{}).capo||0:0},from:it.from,to:it.to,step:it.step,now:it.from}; }
  const set={key,fam,mode}; TU_FIELDS[it.ex].forEach(k=>{if(it[k]!=null) set[k]=it[k];});
