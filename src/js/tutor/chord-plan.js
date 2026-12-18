// ---- what a chord-learning session needs, worked out here: the chords in song order with repeats collapsed, the hardest
// changes by how far the hand moves (fretmap's own fingering), and the strum patterns closest to the song's rhythm
function tuChangeCost(a,b){
  const fa=fingering(a.fr), fb=fingering(b.fr), on=fr=>fr.map((f,s)=>f>0?s:-1).filter(s=>s>=0);
  const anchors=on(b.fr).filter(s=>a.fr[s]===b.fr[s]&&fa&&fb&&fa.fing[s]===fb.fing[s]).length, moved=on(b.fr).length-anchors;
  const mean=fr=>{const z=fr.filter(f=>f>0); return z.length?z.reduce((x,y)=>x+y,0)/z.length:0;}, dist=Math.abs(mean(a.fr)-mean(b.fr));
  const barre=!!(fa&&fa.barre)!==!!(fb&&fb.barre)?2:0;
  return {score:moved*2+dist*1.5+barre-anchors*2,anchors,moved,dist:Math.round(dist),barre:!!barre};
}
function tuChordPlan(tr,bis,bars,own){ // own: the track to name a bar from when tr plays no chord in it
  const seq=[]; for(const bi of bis){ let L=tuBarChordList(tr,tr.beats.filter(b=>b.bar===bi),bars[bi]);
    if(!L.length&&own&&own!==tr) L=tuBarChordList(own,own.beats.filter(b=>b.bar===bi),bars[bi]);
    for(const c of L) seq.push({...c,bar:bi+1}); }
  if(seq.length<2) return null;
  const same=tuGripSame(seq), runs=[]; for(const x of seq){const c=same(x), L=runs[runs.length-1]; if(L&&tuGripKey(L.c)===tuGripKey(c)) L.n++; else runs.push({c,n:1});} // each chord as the song's own grip (grips.js)
  const lab=c=>`${c.name} (${tuFretTxt(c.as)})`, seen=new Map();
  for(const r of runs) if(!seen.has(tuGripKey(r.c))) seen.set(tuGripKey(r.c),r.c);
  const pairs=new Map(); for(let i=1;i<runs.length;i++){const a=runs[i-1].c, b=runs[i].c, k=[tuGripKey(a),tuGripKey(b)].sort().join('|'); if(!pairs.has(k)) pairs.set(k,{a,b,...tuChangeCost(a,b)});}
  const hard=[...pairs.values()].sort((x,y)=>y.score-x.score).slice(0,4).map(p=>`${lab(p.a)} → ${lab(p.b)}: ${p.anchors?`${p.anchors} finger${p.anchors>1?'s':''} stay${p.anchors>1?'':'s'}`:'no finger stays'}, ${p.moved} move${p.moved===1?'s':''}${p.dist?`, the hand shifts about ${p.dist} fret${p.dist>1?'s':''}`:''}${p.barre?', a barre comes or goes':''}`);
  return {inSongOrder:runs.map(r=>`${lab(r.c)}${r.n>1?` ×${r.n}`:''}`).join(' → '),distinct:[...seen.values()].map(c=>`${lab(c)}${c.grip?`: ${c.grip.say}; ${TU_GRIP_LEG.split(':')[0]} ${tuFingTxt(c.as)}`:''}`),hardestChanges:hard};
}
function tuFeel(tr,bis,bars){ // the song's strum rhythm on a 16th grid (4/4 bars), and the closest of fretmap's strum patterns
  const hits=new Array(16).fill(0); let n=0, swing=false;
  for(const bi of bis){ const h=bars[bi]; if(h.num!==4||h.den!==4) continue; if(h.feel) swing=true;
    const on=new Set(tr.beats.filter(b=>b.bar===bi&&!b.voice&&!b.rest&&b.notes.some(x=>!x.tie)).map(b=>Math.round((b.t-h.start)/240)).filter(x=>x>=0&&x<16));
    if(!on.size) continue; n++; on.forEach(x=>hits[x]++); }
  if(!n) return null;
  const pat=new Set(hits.map((c,i)=>c/n>=0.5?i:-1).filter(i=>i>=0)), at=i=>tuCount(i*240,960);
  const cand=Object.values(RPAT).filter(P=>P.swing===swing).map(P=>{const H=new Set([...P.steps].map((c,i)=>c!=='.'?i*(16/P.res):-1).filter(i=>i>=0));
    const inter=[...H].filter(i=>pat.has(i)).length, uni=new Set([...H,...pat]).size; return {id:P.id,name:P.name,sim:uni?inter/uni:0};}).sort((a,b)=>b.sim-a.sim).slice(0,3);
  return {strums:[...pat].sort((a,b)=>a-b).map(at).join(', '),feel:swing?'swung (shuffle)':'straight',closestStrumPatterns:cand.map(c=>`${c.id} (${c.name}), ${Math.round(c.sim*100)}% alike`)};
}
function tuSongFacts(g,tr){
  const s=g.song, B=s.bars, K=g.guess||gpKeyGuess(s), barAt=t=>{let i=0; while(i+1<B.length&&B[i+1].start<=t) i++; return i+1;};
  const sig=K.ks===0?'no sharps or flats':`${Math.abs(K.ks)} ${K.ks>0?'sharp':'flat'}${Math.abs(K.ks)>1?'s':''}`;
  const meters=[]; B.forEach((h,i)=>{const m=`${h.num}/${h.den}`; if(!i||m!==`${B[i-1].num}/${B[i-1].den}`) meters.push(`${m} from bar ${i+1}`);});
  const tempos=(s.tempos||[]).filter((x,i,a)=>x.bpm>0&&(!i||x.bpm!==a[i-1].bpm)).map(x=>`${x.bpm} bpm at bar ${barAt(x.t)}`);
  const mk=B.map((h,i)=>({n:h.marker,i})).filter(x=>x.n), sections=mk.map((x,j)=>`${x.n}: bars ${x.i+1}–${j+1<mk.length?mk[j+1].i:B.length}`);
  const order=[]; let r=null; for(const b of g.bars){ if(r&&b.bi===r[1]+1) r[1]=b.bi; else {r=[b.bi,b.bi]; order.push(r);} }
  const times=order.length>1?order.map(([a,b])=>a===b?`${a+1}`:`${a+1}–${b+1}`).join(', '):'';
  const KD=K.det||K, kc=(KD.secs||[]).filter(x=>x.key!==K.key||x.minor!==K.minor);
  return {key:`${K.by==='you'?`The player set the song's key to ${keyText(K.key,K.minor)}; fretmap worked out ${keySay(KD)}.`:`Fretmap works the key out from the notes and chords: ${keySay(KD)}.`} The file's key signature has ${sig}${K.ks?'':' (often just left empty)'}.${kc.length?` Key changes: ${kc.map(x=>`${x.name} (bars ${x.a+1}–${x.b+1}) in ${keyText(x.key,x.minor)}`).join('; ')}.`:''} The key at the top (focus) is what every drill plays in, whatever the song is in.`,
    tuning:gpTuneName(tr)+(tr.capo?`, capo on fret ${tr.capo}: frets here count from the capo, and it sounds ${tr.capo} half step${tr.capo>1?'s':''} higher than the shapes`:', no capo'),
    tempo:`${s.tempo} bpm${tempos.length>1?`; changes: ${tempos.slice(1).join(', ')}`:''}`, meter:meters.join(', '),
    sections:sections.length?sections:'The file has no section markers, so fretmap doesn’t know where a verse or chorus is. Ask the player which bars they mean before building on a section; don’t guess.',
    playOrder:times?`bars ${times} (repeats as written; D.S. and coda jumps are not followed)`:`bars 1–${B.length} straight through`};
}
