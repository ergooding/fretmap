// ---- one place that turns a tutor item into the settings fretmap builds, so the check, the card and the session agree
function tuSetOf(it,key=cur.key,fam=F.fam,mode=F.mode){
  if(it.ex==='tab'){ const g=st.gp&&st.gp.tab?st.gp.keep:st.gp; // a tab is in the tuning the neck is in now (a song's track sets it), with that track's capo
    return {key,fam,mode,tab:{name:String(it.title||'Tab').slice(0,60),tempo:it.tempo,time:it.time||'4/4',bars:Array.isArray(it.bars)?it.bars.map(String):[],...(Array.isArray(it.chord_names)&&it.chord_names.length?{chords:it.chord_names.map(x=>String(x==null?'':x))}:{}),tuning:(st.gp&&st.gp.tab&&st.gp.prev?st.gp.prev.tune:MIDI).slice(),capo:g&&g.song?(g.song.tracks[g.ti]||{}).capo||0:0},from:it.from,to:it.to,step:it.step,now:it.from}; }
  const set={key,fam,mode}; TU_FIELDS[it.ex].forEach(k=>{if(it[k]!=null) set[k]=it[k];});
  if(it.ex==='tech'&&!set.pattern) set.pattern='updown';
  if(it.ex==='prog'&&(set.plan==='line'||set.plan==='tones')&&!set.pattern) set.pattern=set.plan==='tones'?'arp':'updown';
  if(it.ex==='prog'){ if(set.rpat==='boom'){set.sbg='boom'; delete set.rpat;} else if(set.rpat!=null) set.sbg=''; } // boom-chuck is Drill's bluegrass strum, not a pattern
  return set;
}
function tuStrumText(s){ // what a strummed item's hand does, from the pattern fretmap will play
  if(!strums(s)) return '';
  if(s.sbg==='boom') return 'Boom-chuck: the bass note on 1 and 3, a strum on 2 and 4';
  const P=RPAT[s.rpat]; if(!P) return '';
  const per=P.res/4, suf={1:[''],2:['','&'],3:['','trip','let'],4:['','e','&','a']}[per]||[''];
  const hits=[...P.steps].map((c,k)=>c==='.'?null:`${Math.floor(k/per)+1}${suf[k%per]||''} ${c==='m'?'chuck':k%2?'up':'down'}${c==='>'?' (accent)':''}`).filter(Boolean);
  return `${rowName(P.name)}${P.swing?', swung':''}: ${hits.join(' · ')}`;
}
