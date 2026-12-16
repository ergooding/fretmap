// ---------- exercises and practice sessions ----------
// Seven exercises, each a family of Drill setups. An exercise's main choices show as chips in Drill's exercise panel,
// so you switch between them without leaving it, and a chip gets a ✓ once a run of it is marked clean at the goal tempo.
// A practice session is a named, ordered list of exercises, each with its own settings, and it remembers where you
// stopped. Sessions live in the practice log, so they sync between devices with it.
// The chords of a scale that has fewer than 7 notes come from the 7-note scale it sits in
// (minor pentatonic and minor blues sit in Aeolian, major pentatonic in Ionian, and so on).
function followKey(){
  const seven=FAMS[F.fam].steps.length===7;
  return {key:cur.key,fam:seven?F.fam:'major',mode:seven?F.mode:(TO_DIATONIC[F.fam]||[0])[F.mode]||0};
}
function progNames(k,prog){const M=mineProg(prog); if(M) return mineBars(M,k.key).map(x=>x.name); return !PROG_FIX[prog]&&cur.pchords?(PROG_BY[prog]||PROG_BY.pop).degs.map(d=>cur.pchords[d].name):progChords(prog,k,D.sev).map(c=>c.name);} // chord names of a progression, as Add 7ths builds them and its numerals read
function setupSkill(s){
  const wh=s.where==='cycle'?'c':s.pos, line=s.line||(isLinePlan(s.plan)&&s.prog==='one'?'scale':'prog');
  return line==='prog'?`prog:${s.key}:${s.fam}:${s.mode}:${wh}:${s.prog==='one'&&+s.chord?'one-'+s.chord:s.prog}:${s.plan}:${isLinePlan(s.plan)?lineId(s):playId(s,s.rpat)}`
    :`box:${s.key}:${s.fam}:${s.mode}:${wh}${TECH[s.tech]?':'+s.tech:TECH[s.pattern]?':'+s.pattern:''}`;
}
function stepState(s){ const id=setupSkill(s); // a song's changes, clean at its goal: any clean run at the goal or faster
  return {best:bestOf(id),done:LOG.sessions.some(x=>x.entries.some(e=>e.skill===id&&e.clean>=s.goal))}; }
function songSteps(){
  return Object.entries(LOG.skills).filter(([id,s])=>s.kind==='song'&&!s.gone).sort((a,b)=>(a[1].added||0)-(b[1].added||0)).map(([id,s])=>({id,s}));
}
function songSetup(s,id){const sp=s.strum, rpat=!sp?'faithful':sp.pat==='custom'&&sp.custom?`custom-${sp.custom.res}-${sp.custom.steps}`:sp.pat; return {strum:sp,key:s.key??0,fam:'major',mode:s.minor?5:0,pos:0,line:'prog',prog:s.chords&&s.chords.length&&id?id:PROG_BY[s.prog]?s.prog:'pop',plan:'both',rpat,sev:false,goal:s.tempo||80,tempo:s.tempo||0};}
function applySetup(s,nav){ // a song's setup: its key, open position, its chords and strum pattern
  F.key=s.key; F.fam=s.fam; F.mode=s.mode; F.pos=s.pos;
  D.line=s.line; D.guide='full'; D.prog=s.prog; D.plan=s.plan;
  if(s.sev!==undefined) D.sev=s.sev;
  refresh(); if(songNow()) syncStrum(true); // a song loads its own strum pattern, as saved with it
  if(!songNow()){R.pat=s.rpat; R.swing=!!(RPAT[s.rpat]&&RPAT[s.rpat].swing);}
  if(s.tempo) saved.bpm=s.tempo; // a song starts at its own tempo
  st.visible=new Set(cur.allowed); fillSelects(); save();
  if(nav!==false) document.querySelector('#modes [data-mode="drill"]').click();
}
// a key to the neck drawn with the neck's own dots: one row per kind of dot
const nkHas=(d,k)=>new RegExp('\\b'+k+'\\b').test(d.cls);
const nkRow=(list,txt)=>list.length?`<div class="nk"><span class="nk-d">${list.map(d=>`<span class="dot ${d.cls}" style="--c:${d.c||'var(--pearl)'}">${d.t}</span>`).join('')}</span><span>${txt}</span></div>`:'';
function dotsFold(){ // the key for a scale line, folded until you open it
  const notes=boxNotes(), per=[0,0,0,0,0,0], seen=new Map(), home=D.resolve==='chord'?cur.chord.root:cur.key;
  notes.forEach(n=>{per[n.s]++; const p=pc(n.s,n.f); if(!seen.has(p)) seen.set(p,{p,...lineDot(n.s,n.f),ord:(p-cur.chord.root+12)%12});});
  const all=[...seen.values()].sort((a,b)=>a.ord-b.ord), has=nkHas, row=nkRow;
  const root=all.filter(d=>has(d,'root')), tones=all.filter(d=>!has(d,'root')&&!has(d,'pass')), pass=all.filter(d=>has(d,'pass'));
  const ring=all.filter(d=>has(d,'home')), out=all.filter(d=>has(d,'outk')), hn=noteName(home);
  const ends=root.some(d=>d.p===home)?`, where each pass starts and ends`:'';
  const scale=F.fam==='chrom'?'the chromatic scale':dset()!==cur.set?'the scale':`${keyName()} ${modeName()}`;
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${row(root,`${noteName(root[0]?root[0].p:home)}, ${D.ref==='chord'?'the root of '+cur.chord.name:'the root of the key'}${ends}.`)}
    ${row(tones,`${root.length?'The other':'The'} ${term('chordtone','chord tones')} of ${cur.chord.name}, each degree in its own color.`)}
    ${row(pass,`${term('passing','Passing tones')}: the rest of ${scale}, in pearl.`)}
    ${row(ring.slice(0,1),`The gold ring marks ${hn}, where each pass starts and ends.`)}
    ${row(out.slice(0,1),`A dashed edge marks a note from outside ${keyName()} ${modeName()}.`)}
    </div><p class="hint">${saved.labels==='notes'?'The dots show note names.':`The labels count from ${D.ref==='chord'?`${rootName(cur.chord)}, the root of ${cur.chord.name}`:`${keyName()}, the key`}.`}${cur.whole?'':` Notes on each string, ${tunLH()}: ${per.join(' ')}.`}${D.pad&&!cur.voicing?' No voicing fits this box, so the chord step is skipped.':''}${wide?'':' Tap the chord in the Over row again to hear it.'}</p>`);
}
function fingKey(){ // the key for a strummed or picked chord with Fingers on, from the dots the neck draws
  const v=cur.voicing, FA=v&&fingering(v.frets); if(!FA) return '';
  const ch=cur.chord, root=[], tones=[], open=[], out=[]; let mute=false;
  v.frets.forEach((f,s)=>{
    if(f===null){mute=true; return;}
    const {ref,t}=drillLabel({s,f}), p=pc(s,f), ok=F.fam!=='chrom'&&!cur.set.has(ivOf({s,f},cur.key))?' outk':'', FL=fingLab();
    const d=f===0?{t:FL?'':t,c:COL[ref],cls:'openv'+ok,p}:{t:FL?FA.fing[s]:t,c:COL[ref],cls:'fing'+(ref===0?' root':'')+ok,p};
    (f===0?open:ref===0?root:tones).push(d); if(ok&&!out.some(x=>x.p===p)) out.push(d);
  });
  const fnum=fingLab()?'The number is the finger that frets it: 1 index, 2 middle, 3 ring, 4 pinky.':'';
  const und=(()=>{for(let s=0;s<6;s++)for(let f=Math.max(1,zoom[0]);f<=zoom[1];f++){if(v.frets[s]===f||!inWin(f)) continue; const iv=ivOf({s,f},cur.key); if(dset().has(iv)){const {ref}=drillLabel({s,f}); return [{t:'',c:COL[ref],cls:'under'}];}} return [];})();
  const first=l=>(l.filter(d=>!/outk/.test(d.cls)).concat(l)).slice(0,1), scale=`${keyName()} ${modeName()}`, B=cur.borrow;
  const rootTxt=D.ref==='chord'?`the root of ${ch.name}`:'the root of the key';
  const nx=nextProg(), nxOn=nx&&nx.voicing&&nx.ch.name!==ch.name&&D.guide!=='blind';
  const nf=nxOn&&fingering(nx.voicing.frets), nfin=nf?nf.fing.find(x=>x>0)||1:1;
  const outNames=[...new Set(out.map(d=>noteName(d.p)))], and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'';
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${nkRow(first(root),`${noteName(root[0]?root[0].p:ch.root)}, ${rootTxt}. ${fnum}`)}
    ${nkRow(first(tones),`The ${root.length?'other ':''}notes of ${ch.name}, each degree in its own color.${root.length?'':' '+fnum}`)}
    ${nkRow(first(open),'An open string: let it ring without fretting it.')}
    ${nkRow(und,`Faded: the rest of ${scale}, behind the chord.`)}
    ${mute?nkRow([{t:'×',cls:'mute'}],'Don’t play this string.'):''}
    ${FA.barre?`<div class="nk"><span class="nk-d"><span class="nk-bar"></span></span><span>A ${term('barre','barre')}: finger 1 lies flat across these strings at fret ${FA.barre.f}.</span></div>`:''}
    ${nkRow(first(out),`A dashed edge marks a note from outside ${scale}: ${and(outNames)}${chordSrc()?`, which ${ch.name} borrows from ${chordSrc()}`:''}.`)}
    ${nxOn?`<div class="nk"><span class="nk-d"><span class="dot nextv" style="--c:var(--pearl)">${nfin}</span><span class="dot blank nexto"></span></span><span>${esc(nx.ch.name)}, the next chord: dark dots show ${fingLab()?'its fingers':'its notes'} and dark rings its open strings. They show in the last beat before the change, while ${ch.name} fades back. Show next in the neck’s corner holds them.</span></div>`:''}
    </div><p class="hint">${D.ref==='chord'?`Colors count from each chord’s root.`:`Colors count from ${keyName()}, the key.`}${D.plan==='mix'&&fingLab()?' In the scale-run bar the dots show degrees instead of fingers.':''}</p>`);
}
