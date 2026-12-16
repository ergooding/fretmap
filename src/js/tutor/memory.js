  safe(()=>{ const g=st.gp&&st.gp.tab?st.gp.keep:st.gp; if(!(g&&g.song&&!g.off)) return; const g1=st.gp; st.gp=g; try{ // the song file, even while a tab plays
    a.file=g.name; const sid=gpSongOf(g.fid); if(sid){a.song=sid; a.songName=LOG.skills[sid].name;} else a.songName=g.song.title||g.name;
    let a0, b0; if(g.loop){a0=g.bars[g.loop[0]].bi+1; b0=g.bars[g.loop[1]].bi+1;} else {const bi=g.bars[gpBarAt(Math.max(0,g.cur))].bi; a0=bi+1; b0=Math.min(g.song.bars.length,bi+8);}
    a.bars=[a0,b0]; const ch=[]; for(const c of tuSongSeq(a0,b0).seq) if(!ch.includes(c.name)) ch.push(c.name); if(ch.length) a.chords=ch.slice(0,10);} finally{st.gp=g1;} });
  safe(()=>{ if(st.ex){const r=LOG.routines[st.ex.rid], it=r&&r.items.find(x=>x.uid===st.ex.uid); a.session={rid:st.ex.rid,uid:st.ex.uid,ex:st.ex.ex,name:r?`${r.name}: ${itemLabel(r,it||{ex:st.ex.ex})}`:st.ex.ex};} });
  safe(()=>{ if(!a.file||st.mode==='drill'){const sk=skillNow(); a.skill=sk.id; a.skillName=sk.name;}
    if(!a.chords&&D.line==='prog'&&cur.prog){const ch=[]; cur.prog.forEach(c=>{const n=c.ch&&c.ch.name; if(n&&!ch.includes(n)) ch.push(n);}); if(ch.length) a.chords=ch.slice(0,10);} });
  safe(()=>{ if(lg.last&&now()-(lg.last.t+lg.last.secs*1000)<GAP) a.after=lg.last.id; }); // the result just played, if it's recent
  return a;
}
const tuAboutText=a=>!a?'':[a.songName&&`${a.songName}${a.bars?` bars ${a.bars[0]}–${a.bars[1]}`:''}`,a.chords&&a.chords.join(' '),a.skillName,a.session&&a.session.name].filter(Boolean).join(' · ');
function tuHReply(hid,texts){ // the tutor's answer to one message: its gist and its takeaway go on that exchange
  const full=texts.join('\n'), notes=[...full.matchAll(/^\s*note:\s*(.+)$/gim)].map(m=>m[1].trim()).filter(Boolean);
  const gist=full.split('\n').filter(l=>!/^\s*(note|offer|shape|view|staff):/i.test(l)).join(' ').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
  const p={a:gist.slice(0,400)}; if(notes.length) p.note=notes.join('; ').slice(0,240);
  tuHSet(hid,p); tuEmbedSoon(hid);
}
// a practice result belongs to a conversation when it was played as part of a session the tutor proposed, or within 20 minutes
// of talking to the tutor about it; the link is kept here (TUH.links: entry id → conversation id), so the log itself is unchanged
function tuConvFor(t,rid0){
  const H=tuHist();
  if(rid0){const p=H.slice().reverse().find(h=>h.k==='prop'&&h.rid===rid0&&h.c); if(p) return p.c;}
  const s=H.slice().reverse().find(h=>h.k==='said'&&h.c&&h.t<=t+60e3); return s&&t-s.t<GAP?s.c:null;
}
function tuLinkEntry(e){ try{ const c=tuConvFor(e.t,st.ex&&st.ex.rid); if(!c) return; TUH.links=TUH.links||{}; TUH.links[e.id]=c; tuHSave(); }catch(err){} }
function tuLinkLoop(s,done){ try{ // a song loop or tab step is a result too: the song, bars and speed reached
  const g=st.gp&&st.gp.tab?st.gp.keep:st.gp, t=now(), sid=g&&gpSongOf(g.fid);
  TUH.items.push({id:rid('x'),k:'res',t0:t,t,c:tuConvFor(t,st.ex&&st.ex.rid),what:st.ex.ex==='tab'?`tab “${s.title||'tab'}”`:`song loop bars ${s.a}–${s.b}`,
    songName:sid?LOG.skills[sid].name:g?(g.song.title||g.name):'',pct:s.now,to:s.to,done:!!done}); tuHSave(); }catch(err){} }
// what a result tells the tutor (Evan relayed the tutor's ask, 2026-12-15): exact local times, length in seconds, start and stop bars,
// whole and partial passes, the speed, the file's tempo changes inside it, the mark, the player's comment and Listen's check of a recorded take
const tuClock=t=>{const d=new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;};
const tuWhen=t=>{const d=dayText(t), md=new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'}); return `${d===md?md:`${d} (${md})`} ${tuClock(t)}`;};
const tuSpan=e=>{const t1=e.end||e.t+(e.secs||0)*1000; return `${tuWhen(e.t)} to ${new Date(t1).toDateString()===new Date(e.t).toDateString()?tuClock(t1):tuWhen(t1)}${e.end?'':' (about)'}`;};
const tuSecs=s=>(s=Math.round(s||0))<60?`${s} s`:`${s} s (${minSec(s)})`;
const tuRange=(a,u)=>!a?'':a[0]===a[1]?`${a[1]}${u}`:`${a[0]}–${a[1]}${u}`;
const tuGradeText=e=>e.clean?`marked clean at ${e.cleanPct!=null?e.cleanPct+'%':e.clean+' bpm'}`:e.grade==='mostly'?'marked mostly clean':e.grade==='notyet'?'marked not clean yet':'not marked';
const tuNoteText=e=>e.note&&String(e.note).trim()?`player's comment: “${String(e.note).trim()}”`:'no comment';
const LS_TU=new Map();
function lsRFor(m){ // a take's marks, cached for the tutor's text
  if(!m.cand) return null; const k=m.id+':'+m.lat; let R=LS_TU.get(k); if(!R){ try{R=lsMatch(m,m.lat||lsLat()||null);}catch(err){return null;} if(LS_TU.size>40) LS_TU.clear(); LS_TU.set(k,R); } return R; }
const tuMs=v=>v>0?`+${v}`:v<0?`-${-v}`:'0';
function tuTiming(m){ // how early or late the take was, for the tutor: whole take, per pass, drift, per bar, the furthest-off notes with bar and beat
  const R=lsRFor(m); if(!R) return ''; let T; try{ T=lsTiming(R); }catch(err){ return ''; } if(!T) return '';
  const g0=st.gp&&st.gp.tab?st.gp.keep:st.gp, g=g0&&g0.bars&&g0.fid===m.fid?g0:null, beat=m.bpm>0?Math.round(60000/m.bpm):0;
  const at=z=>{ if(m.src==='drill') return `bar ${z.u+1} of the line, beat ${tuCount(Math.round((z.q-4*z.u)*GP_TPQ),GP_TPQ)}`; const b=g&&g.bars[z.u]; return b?`bar ${b.bi+1} beat ${tuCount(Math.round((z.q-b.q0)*GP_TPQ),GP_TPQ*4/b.den)}`:`${(z.t/1000).toFixed(1)} s in`; };
  const st1=o=>`avg ${tuMs(o.mean)} ms, spread ±${o.sd} (${o.n} note${o.n===1?'':'s'}${o.early?`, ${o.early} early`:''}${o.late?`, ${o.late} late`:''})`;
  const out=[`timing of the heard notes against the click (ms; + = late, - = early; ${m.lat||0} ms input latency already taken off; within ±${LS_OK} counts as in time; a chord is timed by its first string${beat?`; one beat = ${beat} ms here`:''}): whole take avg ${tuMs(T.mean)} ms, spread ±${T.sd} ms (standard deviation), typical distance from the beat ${T.med} ms, ${T.n} notes or chords timed, ${T.early} early, ${T.late} late`];
  if(T.passes.length>1) out.push(`per pass: ${T.passes.slice(0,10).map(o=>`pass ${o.k} ${st1(o)}`).join(', ')}${T.passes.length>10?` (first 10 of ${T.passes.length})`:''}`);
  if(T.drift) out.push(`over the take (${T.drift.secs} s): first third avg ${tuMs(T.drift.first)} ms, last third avg ${tuMs(T.drift.last)} ms, trend ${tuMs(T.drift.perMin)} ms per minute`);
  if(g){ const B=new Map(); T.N.forEach(z=>{ const b=g.bars[z.u]; if(!b) return; const n=b.bi+1; if(!B.has(n)) B.set(n,[]); B.get(n).push(z.dt); });
    let L=[...B].map(([n,a])=>{ const mn=a.reduce((s,v)=>s+v,0)/a.length; return {n,mean:Math.round(mn),sd:Math.round(Math.sqrt(a.reduce((s,v)=>s+(v-mn)*(v-mn),0)/a.length)),c:a.length,e:a.filter(v=>v<-LS_OK).length,l:a.filter(v=>v>LS_OK).length}; });
    const many=L.length>12; if(many) L=L.sort((a,b)=>Math.abs(b.mean)+b.sd-Math.abs(a.mean)-a.sd).slice(0,12); L.sort((a,b)=>a.n-b.n);
    if(L.length) out.push(`per bar${many?' (the 12 furthest off)':''}: ${L.map(o=>`bar ${o.n} avg ${tuMs(o.mean)} ±${o.sd} (${o.c}${o.e?`, ${o.e} early`:''}${o.l?`, ${o.l} late`:''})`).join(', ')}`); }
  if(T.worst.length) out.push(`furthest off: ${T.worst.map(z=>`${at(z)}${T.passes.length>1?` (pass ${z.p})`:''} ${tuMs(Math.round(z.dt))} ms${z.ch?' (chord)':''}`).join(', ')}`);
  return out.join('; ');
}
function tuListenBars(m){ // the bars of a take that weren't clean, per pass, when its file is open (bar numbers come from the open file)
  if(m.src==='drill'){ const R=lsRFor(m); if(!R) return ''; const by={}; Object.values(R.bars).forEach(B=>{ if(!B.grade||B.grade==='clean') return; (by[B.u+1]=by[B.u+1]||[]).push(`pass ${B.p} ${RESULT_WORD[B.grade]}`); });
    return Object.keys(by).sort((a,b)=>a-b).slice(0,12).map(n=>`bar ${n} of the line (${by[n].join(', ')})`).join(', '); }
  const g=st.gp&&st.gp.tab?st.gp.keep:st.gp; if(!g||!g.bars||g.fid!==m.fid||!m.cand) return '';
  const R=lsRFor(m); if(!R) return '';
  const by={}; Object.values(R.bars).forEach(B=>{ if(!B.grade||B.grade==='clean') return; const b=g.bars[B.u]; if(!b) return; (by[b.bi+1]=by[b.bi+1]||[]).push(`pass ${B.p} ${RESULT_WORD[B.grade]}`); });
  return Object.keys(by).sort((a,b)=>a-b).slice(0,12).map(n=>`bar ${n} (${by[n].join(', ')})`).join(', ');
}
function tuListenOf(e){ // Listen's check of the takes recorded on this result: counts only, never the audio
  const M=(LS.metas||[]).filter(m=>(m.eids||[]).includes(e.id)&&m.sum); if(!M.length) return '';
  return M.slice(-3).map(m=>{ const c=m.sum, bad=tuListenBars(m);
    return `Listen's check of the take recorded at ${tuClock(m.at)} (fretmap's note reader; it can be wrong): ${!c.total?'no notes to check':`${c.heard} of ${c.total} notes heard, ${c.ok} in time${c.early?`, ${c.early} early`:''}${c.late?`, ${c.late} late`:''}${c.miss?`, ${c.miss} missed`:''}${c.wrong?`, ${c.wrong} wrong`:''}${c.extra?`, ${c.extra} extra`:''}${c.sug?`; it suggests ${RESULT_WORD[c.sug]}`:''}${bad?`; not clean: ${bad}`:''}`}${c.heard?(t=>t?`; ${t}`:'')(tuTiming(m)):''}`; }).join('; ');
}
function tuEntryText(e){
  const sk=LOG.skills[e.skill], name=sk?sk.name:e.skill;
  if(!e.pct) return [`${tuSpan(e)}, ${tuSecs(e.secs)}: ${name}`,`${tuRange(e.bpm,' bpm')}`,`${e.passes||0} pass${e.passes===1?'':'es'}`,tuGradeText(e),tuNoteText(e),...[tuListenOf(e)].filter(Boolean)].join('; '); // a Drill run's take, when one was recorded
  const R=e.runs||[], f=R[0], l=R[R.length-1], parts=[`${tuSpan(e)}, ${tuSecs(e.secs)} played${R.length>1?` in ${R.length} runs`:''}: ${name}, on the highway`];
  if(f&&f.from) parts.push(`started at bar ${f.from}${l.to?`, stopped at bar ${l.to}`:''}`);
  parts.push(`${e.passes||0} whole pass${e.passes===1?'':'es'} (start to end without a jump)${e.part!=null?`, ${e.part} partial`:''}`);
  parts.push(`speed ${tuRange(e.pct,'%')} (${tuRange(e.bpm,' bpm')})`);
  if(e.tempos){ const p=e.pct&&e.pct[0]===e.pct[1]&&e.pct[1]!==100?e.pct[1]:0;
    parts.push(`the file's tempo inside what was played: ${e.tempos.map(([b,v])=>`${v} bpm from bar ${b}`).join(', ')}${p?` (heard at ${p}%: ${e.tempos.map(x=>Math.round(x[1]*p/100)).join(', ')} bpm)`:''}`); }
  parts.push(tuGradeText(e),tuNoteText(e));
  if(R.length>1) parts.push(`runs: ${R.slice(-6).map(r=>`${tuClock(r.t0)} to ${tuClock(r.t1)}, ${r.secs} s, bar ${r.from} to ${r.to}, ${r.passes} whole, ${r.part} partial`).join(' | ')}${R.length>6?` (last 6 of ${R.length})`:''}`);
  const L=tuListenOf(e); parts.push(L||'no take recorded');
  return parts.join('; ');
}
const tuEntries=()=>LOG.sessions.flatMap(s=>s.entries).filter(e=>e.skill!=='iv'&&Array.isArray(e.bpm));
function tuConvResults(c){ // conversation → the results linked to it
  const L=TUH.links||{}, ids=new Set(Object.keys(L).filter(k=>L[k]===c));
  return [...tuEntries().filter(e=>ids.has(e.id)).map(tuEntryText),...TUH.items.filter(h=>h.k==='res'&&h.c===c).map(h=>`${dayText(h.t0)}: ${h.songName} ${h.what} at ${h.pct}% of ${h.to}%${h.done?', reached':''}`)];
}
function tuNoteLine(h){return `${dayText(h.t0)}${h.about&&tuAboutText(h.about)?` (${tuAboutText(h.about)})`:''}: ${h.note||h.a||h.x}`;}
// ---- recall: past exchanges ranked by BM25 over what was said, answered and noted, and their tags (chord names, bars, song)
const tuToks=s=>String(s||'').toLowerCase().replace(/♭/g,'b').replace(/♯/g,'#').match(/[a-g][#b]?(?:m(?:aj)?|dim|aug|sus)?\d*(?:\/[a-g][#b]?)?(?=$|[^a-z0-9])|[a-z0-9]+/g)||[];
const TU_STOP=new Set('the a an and or of to in on at is it i my me you your for with this that be are was can how what do does not no so but just its im ive dont'.split(' '));
function tuDocText(h){const a=h.about||{}; return [h.x,h.a,h.note,h.note,a.songName,a.chords&&a.chords.join(' '),a.bars&&`bar ${a.bars[0]} bar ${a.bars[1]}`,a.skillName,a.session&&a.session.name].filter(Boolean).join(' ');}
function tuRecall(x,qv){ // qv: the query's vector, when search by meaning is on
