// ---- lyrics (Evan, 2026-12-17): the file's own words, when it has them, under the notation and in the tutor's context.
// gpRead puts each syllable on its beat (beat.lyr, one entry per lyrics line; song.lyrics.ti names the track). Here they go to
// their places in the playing order: a repeat's second time through takes the second line where that beat has one.
function gpLyrics(){
  const g=st.gp, s=g.song; g.lyrics=null; if(g.tab||!s.lyrics) return;
  const tr=s.tracks[s.lyrics.ti]; if(!tr) return;
  const by={}; for(const b of tr.beats) if(b.lyr) (by[b.bar]=by[b.bar]||[]).push(b);
  const list=[];
  g.bars.forEach(B=>{ const h=s.bars[B.bi];
    for(const b of (by[B.bi]||[]).sort((a,c)=>a.t-c.t)){ const t=b.lyr[B.pass-1]||b.lyr.find(Boolean); if(t) list.push({q:B.q0+(b.t-h.start)/GP_TPQ,text:t}); } });
  if(list.length) g.lyrics={list,ti:s.lyrics.ti,track:tr.name||`Track ${s.lyrics.ti+1}`};
}
function gpLyrWords(syls){ // syllables as words: one ending in a hyphen joins the next
  let out=''; for(const x of syls) out+=x.endsWith('-')?x.slice(0,-1):x+' ';
  return out.trim();
}
function gpLyrBar(s,bi){ // the words a written bar holds, each lyrics line on its own ('' when none)
  const tr=s.lyrics&&s.tracks[s.lyrics.ti]; if(!tr) return '';
  const bs=tr.beats.filter(b=>b.bar===bi&&b.lyr).sort((a,c)=>a.t-c.t), n=Math.max(0,...bs.map(b=>b.lyr.length)), lines=[];
  for(let i=0;i<n;i++){ const w=gpLyrWords(bs.map(b=>b.lyr[i]).filter(Boolean)); if(w) lines.push(w); }
  return lines.join(' / ');
}
