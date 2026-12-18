// ---- a checked proposal as session items
function tuItems(P){
  const t=now(), key=cur.key, fam=F.fam, mode=F.mode, g=tuSongGp();
  return P.items.map((it,i)=>{
    const talk={kind:tuKind(it),focus:it.focus||'',moveOn:it.move_on||'',tempoWhy:it.tempo_why||''};
    if(it.ex==='gploop'){const tr=g?(g.acc&&g.accTr?g.accTr:g.song.tracks[g.ti]):{}; return {uid:'t'+i,ex:'gploop',why:it.why,...talk,set:{file:g?g.name:'',track:tr.name||'',ti:g?g.ti:0,a:it.a,b:it.b,from:it.from,to:it.to,step:it.step,now:it.from}};}
    return {uid:'t'+i,ex:it.ex,why:it.why,...talk,set:tuSetOf(it,key,fam,mode)};
  });
}
function tuChips(it,np0){
  if(it.ex==='tab') return [...gpLoopChips(it.set),`+${it.set.step}% a clean stretch`];
  if(it.ex==='gploop'){const s=it.set; return [`${s.file}${s.track?', '+s.track:''}`,`Bars ${s.a}–${s.b}`,`${s.from}% → ${s.to}%, +${s.step}% a clean stretch`];}
  const E=exOf(it.ex), s=fillSet(it.ex,it.set), np=np0!==undefined?np0:st.tu.prop&&st.tu.prop.P.newProgression;
  const L=sumList(E,{...s,prog:s.prog==='new'?'one':s.prog}); if(s.prog==='new'&&np) L[0]=s.chords&&Array.isArray(np.bars)?s.chords.map(x=>(np.bars[x-1]||{}).name).join(' → '):`${np.name||'New progression'}: ${(np.bars||[]).map(b=>b.name).join(' → ')}`;
  return [...L,it.set&&it.set.bpm?`${it.set.bpm} → ${s.goal} bpm`:`goal ${s.goal} bpm`];
}
// ---- an item's tempo in words, beside the song's (the card, edit_draft's answer): "Starts at 55 bpm, goal 80 · the song is at 96 bpm in bars 5–8"
function tuItemTempo(it,sid){
  const s=it.set||{}; let a='';
  if(it.ex==='gploop'){ const T=tuSongTempoOf(sid,s.a,s.b), b=T&&T.lo===T.hi?T.lo:null; a=`${s.from}% to ${s.to}% of the file's tempo${b?` (${Math.round(b*s.from/100)} to ${Math.round(b*s.to/100)} bpm)`:''}`; return {a,song:tuTempoSay(T)}; }
  if(it.ex==='tab'){ const t=s.tab&&s.tab.tempo; a=t?`Written at ${t} bpm, played ${s.from}% to ${s.to}% (${Math.round(t*s.from/100)} to ${Math.round(t*s.to/100)} bpm)`:''; return {a,song:tuTempoSay(tuSongTempoOf(sid))}; }
  if(s.bpm) a=`Starts at ${s.bpm} bpm, goal ${s.goal} bpm`; else if(s.goal) a=`Goal ${s.goal} bpm`;
  return {a,song:tuTempoSay(tuSongTempoOf(sid))};
}
