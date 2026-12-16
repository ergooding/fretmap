// ---- the builder: one set of rows for every exercise and for Drill's own tab. Each row folds to show only what's picked.
const exHeadEl=document.getElementById('exhead'), exStripEl=document.getElementById('exstrip');
const BROW={prog:'prog',plan:'plan',rpat:'rpat',tech:'tech',pos:'pos',lpat:'pattern',tpat:'pattern'};
function exRowFor(E,k){ // the exercise's own row behind a builder row, whose chips it picks and counts
  const r=E&&E.rows.find(r=>r.k===BROW[k]); if(!r) return null;
  if(r.k==='pattern'&&!rowAll(r).some(([v])=>(k==='lpat'?LINE_PATS:TONE_PATS).includes(v))) return null;
  return r;
}
const bareRoman=r=>r.replace(/(\(maj7\)|maj7♭5|maj7|7♭5|7|6|sus4|sus2)$/,''); // the numeral alone; the chord name beside it gives the quality
function liveV(){return {tstr:D.tstr,tinv:D.tinv,tplay:D.tplay,prog:D.prog,chord:D.chord,plan:D.plan,sbg:D.sbg,pick:D.pick,pattern:D.pattern,tech:D.tech,over:D.over,rpat:R.pat,where:D.where,pos:F.pos,sev:D.sev};}
function bRows(V,live){
  // the rows a setup shows: V is Drill itself (live) or a setup being customized in the Exercises tab
  const S=live&&songProg(V.prog), sk=S&&LOG.skills[V.prog];
  const parts=S&&sk.parts?sk.parts.map((p,k)=>[String(k),p.name]).filter(([k])=>parseChords(sk.parts[+k].text).chords.length):[];
  // what you play comes first, then what it goes over: one chord, a progression or a song, all in one dropdown
  const rows=[{k:'plan',name:'Play'}];
  if(V.plan==='line') rows.push({k:'lpat',name:'Line',sub:1});
  if(V.plan==='tones') rows.push({k:'tpat',name:'Chord tones',sub:1});
  if(strums(V)||V.plan==='triads'&&V.tplay==='pattern') rows.push({k:'rpat',name:'Strum',sub:1});
  if(isLinePlan(V.plan)||V.plan==='mix') rows.push({k:'tech',name:'Technique',sub:1});
  if(picks(V)) rows.push({k:'pick',name:'Pick',sub:1});
  if(V.plan==='triads'){rows.push({k:'tstr',name:'Strings',sub:1}); rows.push({k:'tinv',name:'Inversion',sub:1});}
  rows.push({k:'prog',name:'Over'});
  if(parts.length>1) rows.push({k:'spart',name:'Part',sub:1,list:[['-1','Whole song'],...parts]});
  rows.push({k:'where',name:'Where'});
  if(V.where==='cycle') rows.push({k:'pos',name:'Shapes, one per pass',sub:1});
  return rows;
}
const boxesOf=(V,live)=>live?cur.pos:positions(V.key!=null?+V.key:cur.key);
function bList(r,V,live){ // a row's chips, as [value, label]
  switch(r.k){
    case 'prog':{const L=PROGS.map(p=>[p[0],p[1]]), sk=!live&&/^song:/.test(V.prog||'')&&LOG.skills[V.prog]; if(!live) mineList().forEach(p=>L.push([p.id,p.name])); return sk?[[V.prog,sk.name],...L]:L;}
    case 'chord': {const other=!live&&V.key!=null&&+V.key!==cur.key; return overList().map((c,i)=>[String(i),other?bareRoman(c.roman):`${c.name} · ${bareRoman(c.roman)}`]);}
    case 'spart': return r.list;
    case 'plan': return PLAY_CH;
    case 'lpat': return LINE_PATS.map(v=>[v,patLabel(v)]);
    case 'tpat': return TONE_PATS.map(v=>[v,patLabel(v)]);
    case 'tech': return TECH_CH;
    case 'rpat':{ // the common patterns and boom-chuck; one picked from the menu joins them. A song shows its own pattern
      if(live&&songNow()) return [[R.pat,R.pat==='custom'?'Your pattern':RPAT[R.pat].name],['boom','Boom-chuck']];
      const L=STRUM_ROW(), x=RPAT[V.rpat]&&!RPAT_DEF.includes(V.rpat)?[V.rpat,rowName(RPAT[V.rpat].name)]:live&&V.rpat==='custom'?['custom','Your pattern']:null;
      if(x) L.splice(L.length-1,0,x); return L;}
    case 'pick': return PICK_CH;
    case 'tstr': return TSTR.map(x=>[x[0],x[1]]);
    case 'tinv': return TINV;
    case 'where': return WHERE;
    case 'pos': return boxesOf(V,live).map(p=>[String(p.lo),p.shape?`${p.shape} shape`:`Frets ${p.lo}–${p.hi}`]);
    case 'song': return [['','The first song'],...songSteps().map(({id,s})=>[id,s.name])];
    case 'quiz': return EX_BY.quiz.rows[0].all();
  }
  return [];
}
function bNow(k,V,live){
  if(k==='rpat') return V.sbg==='boom'?'boom':String(V.rpat);
  if(k==='spart') return String(songProg(D.prog)?songPart(D.prog):-1);
  return String({tstr:V.tstr||'gbe',tinv:V.tinv||'close',prog:V.prog,chord:V.chord,plan:V.plan,pick:V.pick,lpat:V.pattern,tpat:V.pattern,tech:V.tech,where:V.where,pos:V.pos,song:V.song||'',quiz:V.quiz}[k]);
}
function scaleRun(n){const A=[...cur.set].sort((a,b)=>a-b); return Array.from({length:n},(_,i)=>noteName((cur.key+A[i%A.length])%12));}
const PROG_TIP={one:'Stay on a single chord the whole time, picked in the Over row. The easiest way to learn a box.',
 two:'Two chords back and forth, I and IV in a major key: the simplest change to hear and to play over.',
 '145':'I, IV and V in a major key, the three chords of early rock and roll, folk and country.',
 pop:'The four chords behind hundreds of songs, I V vi IV in a major key.',
 sad:'The pop chords starting on vi, so they sound sadder: vi IV I V in a major key.',
 '50s':'The doo-wop changes of 1950s ballads, I vi IV V in a major key.',
 '251':'ii V I in a major key, ii° V i in a minor one: the most common move in jazz, two chords that lead home.',
 flat7:'I ♭VII IV I, a rock sound: the ♭VII chord comes from the Mixolydian mode.',
 epic:'i ♭VI ♭III ♭VII, a minor-key sound from film scores and power ballads.',
 andalusian:'i ♭VII ♭VI V, four chords stepping down, heard in flamenco and many rock songs.',
 blues:'Twelve bars of I, IV and V (i, iv and V in a minor key): the form behind most blues and early rock and roll.'};
const PLAN_TIP={strum:'Strum each chord, in the pattern picked in the Strum row.',both:'A bar of strumming, then a bar picking the same shape. The Strum and Pick rows choose each one, so any strum pairs with any pick.',
 mix:'A bar of strumming, then a bar running up or down the scale from the chord’s root to a note of the next chord, so the run leads into the change.',
 arp:'Hold the chord shape and pick it, in the style picked in the Pick row.',
 triads:'Each chord as a triad: its root, 3rd and 5th, one on each of three neighbouring strings. The Strings and Inversion rows choose where.'};
const TSTR_TIP={gbe:'The top three strings, where most rhythm fills and lead triads sit.',dgb:'The middle strings: a fuller sound that still cuts through.',adg:'Lower and warmer, good for riffs.',ead:'The three lowest strings: deep, close to power chords.'};
const TINV_TIP={root:'The root on the lowest of the three strings.','1st':'The 3rd on the lowest string.','2nd':'The 5th on the lowest string.',
 turn:'Root position, then 1st inversion, then 2nd, one each time through, moving up the neck.',close:'Each chord takes the triad nearest to the one before it, so your hand moves as little as possible.'};
const PICK_TIP={arp:'Pick the chord’s notes one string at a time, low to high and back down.',roll:'Bluegrass crosspicking. Roll across three strings with strict alternate picking, in groups of 3, 3 and 2, so it sounds like a banjo roll.',
 thumb:'Travis picking. Your thumb swaps between two bass notes on every beat while your fingers pick the high strings in between.'};
const BOOM_TIP='Bluegrass rhythm. A bass note on beats 1 and 3, a short strum of the high strings on 2 and 4, and the bass walks into each new chord.';
const LINE_TIP={updown:'Every note of the scale in this box, from the root to the highest note, down to the lowest, and back to the root.',
 thirds:'Play a note, skip the next one, then step back to the note you skipped and skip again. You hear pairs a 3rd apart, the sound chords are made of.',
 g3:'Three scale notes in a row, then start again one note higher.',g4:'Four scale notes in a row, then start again one note higher.',
 strings:'The notes on two neighbouring strings only, down and back up, then the next pair over. Each part of the box sticks on its own.',
 arp:'Only the chord’s notes, one at a time, up and down the box.',
 enclose:'Sneak up on each chord note: play the scale note just above it, then the one just below, then land on it.',
 walk:'A new made-up line every pass. Any scale note can pass by, but every beat lands on a note of the chord. The closest thing here to improvising.'};
const TECH_TIP={any:'Pick however feels natural.',
 altpick:'Down, up, down, up, with no exceptions, even when you change strings. In 8ths that’s down on the beat, up on the “and”; in 16ths down on 1 and &, up on e and a; in quarter notes down on 1 and 3, up on 2 and 4; in triplets the stroke flips each beat: 1↓ trip↑ let↓, 2↑ trip↓ let↑. It builds speed and even timing, and it’s the core of bluegrass flatpicking.',
 slurs:'Pick only the first of each pair of notes on a string. Going up, hammer a finger down for the next note (h). Coming down, pull it off (p).'};
const WHERE_TIP={focus:'Use the position picked in the bar at the top.',open:'The first few frets, using open strings, where the first chords you learned live.',
 cycle:'One pass in each CAGED shape, moving up the neck. CAGED names the shapes of the C, A, G, E and D chords, which fit together to cover the neck.',
 whole:'One run through every shape, low to high.'};
function bTip(k,v,l,done,goal){
  // what a chip does, in plain words, with the notes it starts on in this key when that helps
  const ex=t=>`<span class="tex">${t}</span>`, key=keyName(), ok=done?` ✓ Clean at ${goal} bpm or better.`:'';
  const first=cur.prog?cur.prog[0].ch:cur.chord, names=c=>chordSpell(c).map(x=>x.name);
  let t='';
  if(k==='prog'&&mineProg(v)){const M=mineProg(v); t=`your own progression${M.from&&PROG_BY[M.from]?`, started from ${esc(PROG_BY[M.from].name)}`:''}. Each bar plays the shape you built, and moves with the key.`+ex(`In ${key}: ${progNames(followKey(),v).map(esc).join(' ')}${M.bars.length<=8?` (${progRomans(v).join(' ')})`:''}`);}
  else if(k==='prog'){const P=PROG_BY[v]; t=`${PROG_TIP[v]||''}`+(v==='one'?'':ex(`In ${key}: ${progNames(followKey(),v).join(' ')}${P.degs.length<=8?` (${progRomans(v).join(' ')})`:''}`));}
  else if(k==='chord'){const ov=overList(), c=ov[+v]; t=`is built from ${formulaText(c)}. Roman numerals count chords up the key: I is built on its 1st note, V on its 5th. Capitals are major chords, small letters minor; ° marks a diminished chord and + an augmented one.`
    +(ov.length===7?ex(`In ${key}: ${[0,1,4].map(i=>`${ov[i].roman.replace(/[^iIvV°+♭♯]/g,'')} is ${ov[i].name}`).join(', ')}`):'')+(+v===D.chord&&!st.playing?' Click again to hear it.':'');}
  else if(k==='spart') t=v==='-1'?'Every part of the song, one after another.':'Only this part, so you can work on it on its own.';
  else if(k==='plan') t=v==='line'?(D.prog==='one'?'Play a scale pattern, chosen in the Line row, over the chord.':'Play a scale pattern, chosen in the Line row, while the chords change underneath.')
    :v==='tones'?(D.prog==='one'?'Play only the notes of the chord, one at a time, in the pattern chosen in the Chord tones row.':'Play only the notes of whichever chord is sounding, so your line changes with each chord.')
    :PLAN_TIP[v];
  else if(k==='lpat'){const N=scaleRun(12), seven=cur.set.size===7;
    t=v==='thirds'&&!seven?PAT_TIP.thirdsX:LINE_TIP[v];
    const e={updown:N.slice(0,10).join(' ')+'…',thirds:[0,1,2,3].map(i=>`${N[i]} ${N[i+2]}`).join(', ')+'…',g3:[0,1,2].map(i=>N.slice(i,i+3).join(' ')).join(', ')+'…',g4:[0,1,2].map(i=>N.slice(i,i+4).join(' ')).join(', ')+'…'}[v];
    if(e) t+=ex(e);}
  else if(k==='tpat'){t=LINE_TIP[v]; const n=names(first);
    if(v==='arp') t+=ex(`Over ${esc(first.name)}: ${n.join(' ')} ${n.join(' ')}…`);
    if(v==='enclose'&&n[1]){const A=[...cur.set].sort((a,b)=>a-b), tp=(first.root+first.rel[1])%12, iv=(tp-cur.key+12)%12,
      up=A.find(x=>x>iv)??A[0]+12, dn=[...A].reverse().find(x=>x<iv)??A[A.length-1]-12;
      t+=ex(`To land on ${n[1]}: ${noteName((cur.key+up)%12)}, ${noteName((cur.key+dn+12)%12)}, ${n[1]}`);}}
  else if(k==='tech') t=TECH_TIP[v];
  else if(k==='over') t=v==='restart'?'Start the pattern again from each new chord’s root. It’s easier to hear each chord change.':'One long pass of the pattern while the chords go round underneath. It sounds the most like a solo.';
  else if(k==='rpat'){
    if(v==='boom') t=BOOM_TIP+ex('Boom, chuck, boom, chuck');
    else{const P=v==='custom'?(R.pat==='custom'?curPat():{...R.custom,id:'custom'}):RPAT[v], sw=v==='custom'||v===R.pat?!!R.swing:!!P.swing; t=`${v==='custom'?'The pattern you make by clicking the steps in the strum card. ':''}${counting(P)}. A number is a strum on the beat${P.res===16?(sw?', e, & and a split the beat, shuffled: the e lands late, two thirds of the way from the beat to the &, and the a two thirds of the way from the & to the next beat':', e, & and a split the beat in four'):(sw?', & is the strum between beats, shuffled: it lands late, two thirds of the way to the next beat':', & is the strum halfway to the next beat')}, and a count in brackets is a miss: the hand keeps moving but skips the strings.${songNow()?' It’s saved with the song.':''}`;}}
  else if(k==='pick') t=PICK_TIP[v];
  else if(k==='tstr') t=TSTR_TIP[v];
  else if(k==='tinv'){t=TINV_TIP[v]; const c=cur.prog?cur.prog[0].ch:cur.chord, x=['root','1st','2nd'].includes(v)?triadPick(c,null,{inv:v}):null;
    if(x) t+=ex(`${esc(c.name)} on ${tSetName(D.tstr)}: ${fretText(x.frets)}`);}
  else if(k==='where') t=WHERE_TIP[v]+(v==='cycle'&&cur.pos.some(p=>p.shape)?ex(`In ${key}: ${cur.pos.map(p=>p.shape+' shape').join(', ')}`):'');
  else if(k==='pos'){const p=cur.pos.find(p=>p.lo===+v); t=`${p?`frets ${p.lo}–${p.hi}`:''}: the pass in this shape.${+v===F.pos?' It’s the one playing now.':' Click to jump to it.'}`;}
  return `<b>${l}</b>${k==='chord'||k==='pos'?'':':'} ${t}${ok}`;
}
function pill(c,m,label,pressed,groups,tip,cols){
  // a dropdown pill and its menu: a long list (every strum pattern, the boxes, the keys) behind one chip that shows the pick
  const id=(c.live?'':'e-')+m, open=st.pmenu===id;
  const menu=open?`<div class="smenu${cols?' cols2':''}" role="menu" aria-label="${esc(label)}">${groups.map(([g,list])=>`<div class="mg">${g?`<small>${g}</small>`:''}${list.map(([v,l,row,on,t])=>`<button class="mi" role="menuitemradio" data-act="${c.act}" data-row="${row}" data-v="${esc(v)}" aria-checked="${!!on}" data-tip="${esc(t)}">${esc(l)}</button>`).join('')}</div>`).join('')}</div>`:'';
  return `<span class="spick"><button class="chip songpick" data-act="pmenu" data-m="${id}" aria-haspopup="menu" aria-expanded="${open}" aria-pressed="${!!pressed}" data-tip="${esc(tip)}">${esc(label)} ▾</button></span>${menu}`;
}
function rowsHTML(c){
  // the builder's rows, one dropdown each. c.V is the setup they show, c.live says it's Drill's own, c.act is what an option does,
  // c.E and c.s give an exercise's ✓, c.edit is Customize, where Follow the focus can pin a box (c.pin)
  const {V,live,act}=c, S=live&&songProg(D.prog);
  return (c.rows||bRows(V,live)).map(r=>{
    const now=bNow(r.k,V,live);
    let list=bList(r,V,live);
    if(r.k==='prog'&&S) list=list.filter(([v])=>v!==D.prog);
    if(r.k==='where'&&c.edit) list=list.filter(([v])=>v!=='focus');
    const seg=r.k==='lpat'&&V.prog!=='one'?`<div class="swrow"><span class="lab">Over the changes</span><div class="seg" role="group" aria-label="Over the changes">${OVER_CH.map(([v,l])=>`<button data-act="${act}" data-row="over" data-v="${v}" aria-pressed="${V.over===v}" data-tip="${esc(bTip('over',v,l))}">${l}</button>`).join('')}</div></div>`:'';
    const sev=r.k==='prog'&&V.plan!=='triads'&&!mineProg(V.prog)&&(!live||cur.set.size===7||D.line==='prog'&&cur.prog)?`<span class="swl">Add 7ths<button class="sw sm" data-act="${live?'sev':act}" data-row="sev" aria-pressed="${!!V.sev}" aria-label="Add 7ths" data-tip="<b>Add 7ths</b>: play 4-note 7th chords, like Am7 and Gmaj7, instead of 3-note triads."></button></span>`:'';
    const {groups,pick}=rowOptions(c,r,now,list), ctl=wide?rowMenu(c,r,groups,pick):rowSelect(r,groups,pick);
    return `<div class="brow drop${r.sub?' sub':''} rel" role="group" aria-label="${r.name}">${ctl}${sev||seg?`<div class="dx">${sev}${seg}</div>`:''}</div>`;
  }).join('');
}
function rowOptions(c,r,now,list){
  // a row's choices, grouped: its own list plus your songs, every strum pattern, or a box to pin. Each keeps its tooltip and ✓
  const {V,live,act,E,s}=c, xr=exRowFor(E,r.k);
  const o=(v,l,on,tip,a=act,row=r.k,id='',cls='')=>({v,l,on,tip,a,row,id,cls});
  const mk=(v,l)=>{const done=!!xr&&!!s&&chipDone(E,xr.k,v,s.goal,s); return o(v,l+(done?' ✓':''),v===now,bTip(r.k,v,esc(l),done,s&&s.goal));};
  let mine=list.map(([v,l])=>mk(v,l));
  let groups=[['',mine]];
  const one=r.k==='prog'?bList({k:'chord'},V,live).map(([v,l])=>({...o(v,l,V.prog==='one'&&String(V.chord)===v,bTip('chord',v,esc(l)),act,'chord'),face:`${l}, one chord`})):null;
  if(one){mine=mine.filter(x=>x.v!=='one'); groups=[['One chord',one],['Progressions',mine]];}
  const yours=r.k==='prog'&&(live||act==='echip')?[...(live&&st.sketch?[o('mine-sketch','Sketch (not saved)',D.prog==='mine-sketch','<b>Your sketch</b>: the chords you sketched, not saved yet. Edit it to save it under Yours.')]:[]),...mineList().map(p=>mk(p.id,p.name)),o('','+ Sketch a progression…',false,'<b>Sketch a progression</b>: type chords or start from any progression, hear them loop, then play them here or save them.','cpnew',r.k,live?'drill':'cedit','add')]:null;
  if(r.k==='prog'&&!live&&yours) groups=[['One chord',one],['Progressions',mine.filter(x=>!mineProg(x.v))],['Your progressions',yours]];
  if(r.k==='prog'&&live) groups=[['One chord',one],['Progressions',mine],['Your progressions',yours],['Your songs',[...songSteps().map(({id,s:k})=>o('',k.name+(k.artist?` · ${k.artist}`:''),id===D.prog,`<b>${esc(k.name)}</b>: play over its chords, in its key.`,'bsongpick',r.k,id)),
    o('','+ Add a song in the Songs tab',false,'Add a song you’re learning, with its chords, in the Songs tab.','songform',r.k,'','add')]]];
  if(r.k==='rpat'){
    groups=[...RPATS.map(([g,L])=>[g,L.map(p=>mk(p[0],p[1]))]),['Bluegrass',[mk('boom','Boom-chuck')]],...(live?[['Your own',[mk('custom','Your pattern')]]]:[])];
    const seen=new Set(groups.flatMap(g=>g[1].map(x=>x.v))), miss=mine.filter(x=>!seen.has(x.v)); if(miss.length) groups.unshift(['',miss]);
    groups.forEach(g=>g[1].forEach(x=>{const P=x.v==='custom'?(live?curPat():null):RPAT[x.v], a=strumArrows(P); if(a){x.face=a; x.arr=a;}}));}
  if(r.k==='where'&&c.edit){const on=x=>V.where==='focus'&&String(c.pin??'')===x;
    groups=[['Follow the focus',[o('','Follow the focus',on(''),'<b>Follow the focus</b>: use whatever box is picked in the bar at the top.',act,'wpos'),
      ...boxesOf(V,live).map(p=>o(String(p.lo),p.label,on(String(p.lo)),`<b>${esc(p.label)}</b>: always start ${esc(E?E.name:'it')} in this box.`,act,'wpos'))]],['Somewhere else',mine]];}
  if(r.k==='plan'&&live){ // a Guitar Pro file plays from here too: open one, or swap back to the one that's open
    const F_=st.gp&&st.gp.song, on=gpView(); if(on) groups.forEach(g=>g[1].forEach(x=>x.on=false));
    groups.push(['From a file',[o('',F_?`Guitar Pro file: ${F_.title||st.gp.name}`:'Guitar Pro file…',on,F_?`<b>Guitar Pro file</b>: back to ${esc(st.gp.name)} on the note highway, where you left it.`:'<b>Guitar Pro file</b>: open a Guitar Pro file (.gp3, .gp4, .gp5, .gpx or .gp) from this computer and play along with its notes on a scrolling highway. It’s read here and never uploaded; this browser keeps it until you close it.','gpopen',r.k,'','add')]]);}
  const every=groups.flatMap(g=>g[1]);
  return {groups,pick:every.find(x=>x.on)||every[0]};
}
function rowSelect(r,groups,pick){ // a phone gets the native dropdown, which is easiest to use by touch
  const opt=x=>`<option data-act="${x.a}" data-row="${x.row}" data-v="${esc(x.v)}"${x.id?` data-id="${esc(x.id)}"`:''}${x===pick?' selected':''}>${esc(x.l)}${x.arr?'  '+esc(x.arr):''}</option>`;
  const opts=groups.map(([g,L])=>g?`<optgroup label="${esc(g)}">${L.map(opt).join('')}</optgroup>`:L.map(opt).join('')).join('');
  return `<label class="dl"><span class="blab">${r.name}</span><select class="bsel" data-row="${r.k}" aria-label="${r.name}" data-tip="${esc(pick?pick.tip:r.name)}">${opts}</select></label>`;
}
function rowMenu(c,r,groups,pick){
  // a desktop dropdown opens a menu of its own, so every choice keeps its tooltip while you look through them
  const id=(c.live?'':'e-')+r.k, open=st.pmenu===id, n=groups.reduce((a,g)=>a+g[1].length,0);
  const item=x=>`<button class="mi${x.cls?' '+x.cls:''}" role="menuitemradio" data-act="${x.a}" data-row="${x.row}" data-v="${esc(x.v)}"${x.id?` data-id="${esc(x.id)}"`:''} aria-checked="${x===pick}" data-tip="${esc(x.tip)}">${esc(x.l)}${x.arr?`<span class="marr">${esc(x.arr)}</span>`:''}</button>`;
  const menu=`<div class="smenu${n>12?' cols2':''}${r.k==='rpat'?' arrw':''}" role="menu" aria-label="${r.name}"${open?'':' hidden'}>${groups.map(([g,L])=>`<div class="mg">${g?`<small>${esc(g)}</small>`:''}${L.map(item).join('')}</div>`).join('')}</div>`;
  return `<div class="dl"><span class="blab">${r.name}</span><button class="dd" data-act="pmenu" data-m="${id}" aria-haspopup="menu" aria-expanded="${open}" aria-label="${r.name}: ${esc(pick?pick.face||pick.l:'')}" data-tip="${esc(pick?pick.tip:r.name)}">${esc(pick?pick.face||pick.l:'')}</button></div>${menu}`;
}
function dropPick(sel){ // a dropdown's option does what its chip would: hand it to the click handler, then keep focus on the dropdown
  const o=sel.selectedOptions[0]; if(!o) return;
  const b=document.createElement('button'), row=sel.dataset.row, inEx=!!sel.closest('#exhead'); Object.assign(b.dataset,o.dataset);
  onClick({target:b});
  const n=(inEx?exHeadEl:document).querySelector(`select.bsel[data-row="${row}"]`); if(n) n.focus({preventScroll:true});
}
function keyLine(c,key){
  const on=x=>String(key??'')===x;
  return `<div class="eline rel"><span class="lab">Key</span>${pill(c,'key',key==null?'Follow the focus':keyName(+key),key!=null,
    [['',[['','Follow the focus','ekey',on(''),'Play in the key picked in the bar at the top.']]],['',KEY_OPTS.map((n,i)=>[String(i),n,'ekey',on(String(i)),`Always play this exercise in ${n}.`])]],
    '<b>Key</b>: follow the key in the bar at the top, or always play this exercise in one key.',true)}</div>`;
}
function goalLine(E,goal,act,save,cancel,saveLabel,saveTip,tm){ // tm: the exercise's timer pick, when it plays on a beat
  const q=isQuiz(E), g=E.id==='songs'?`<span class="hint">Goal: each song’s own tempo</span>`
    :`<span class="gstep"><button data-act="${act}" data-v="-5" aria-label="Lower the goal" data-tip="Lower the goal by 5${q?' percent':' bpm'}.">−</button><b>goal ${goal}${q?'%':' bpm'}</b><button data-act="${act}" data-v="5" aria-label="Raise the goal" data-tip="Raise the goal by 5${q?' percent':' bpm'}.">+</button></span>`;
  return `<div class="eline"><span class="lab">Goal</span>${g}${tm||''}<span class="sp"></span><button class="btn" data-act="${cancel}" data-tip="Put everything back the way it was.">Cancel</button><button class="btn primary" data-act="${save}" data-tip="${esc(saveTip)}">${saveLabel}</button></div>`;
}
function editWhere(E,rid,uid){ // whose settings Customize changes
  const r=rid&&LOG.routines[rid];
  return r?{lab:`for ${esc(r.name)}, exercise ${r.items.findIndex(x=>x.uid===uid)+1}`,save:`Save to ${esc(r.name)}`,tip:`Keep these settings for this exercise in ${esc(r.name)}.`}
    :E.user?{lab:'',save:'Save',tip:`Save ${esc(E.name)}.`}:{lab:'your default',save:'Save as default',tip:`${esc(E.name)} starts this way when you try it, and when you add it to a session.`};
}
function builderHTML(){
  if(gpLoopS()&&!gpView()) return gpLoopNeedHTML(); // a song loop from a session, without its file
  if(gpView()) return gpLoopHeadHTML()+(st.gp.jam?jmBuilderHTML():st.gp.tab?tabBuilderHTML():gpBuilderHTML()); // a Guitar Pro file has rows of its own; a tab shows itself
  const E=st.ex&&exOf(st.ex.ex), s=E?{...st.ex.base,goal:st.ex.goal}:null;
  const ctx={V:liveV(),live:true,act:'bchip',E,s,fold:true,edit:!!st.edit,pin:st.edit&&st.edit.pos};
  const rows=rowsHTML(ctx);
  const gear=wide?`<button class="icon gear" data-act="sheet" aria-haspopup="dialog" aria-label="More settings" data-tip="More settings: the click, what the neck shows while playing, and the tempo ramp.">⚙</button>`:'';
  const steps=stepCardLeft()?strumCard():''; // on a desktop the strum steps sit under the Strum row
  if(E&&st.edit){ // Customize: the same rows set where the exercise starts, and the neck plays what you pick
    const w=editWhere(E,st.ex.rid,st.ex.uid);
    return `<div class="exh-top"><span class="lab">Customize</span><span class="sp"></span>${gear}</div><div class="exh-title"><b>${esc(E.name)}</b><small>${w.lab}</small></div>
      ${E.user?`<input id="edName" class="ename" value="${esc(st.edit.name)}" maxlength="60" aria-label="Name" data-tip="The exercise’s name, under Yours in the Exercises tab.">`:''}
      <p class="hint">${tapWord()} a chip to start ${esc(E.name)} there. The neck plays what you pick.</p>${rows}
      ${E.id==='songs'?'':keyLine(ctx,st.edit.key)}${goalLine(E,st.ex.goal,'exgoal','edsave','edcancel',w.save,w.tip,timerSel(saved.timer,'data-tm="1"',timerTip(esc(E.name),'you start it')))}`;
  }
  const nw=st.bnew?`<div class="bnew"><input id="bName" value="${esc(st.bnew.name)}" maxlength="60" aria-label="Name for the new exercise"><button class="btn primary" data-act="bnewok" data-tip="Save this setup under Yours in the Exercises tab.">Save</button><button class="btn" data-act="bnewno" data-tip="Don’t save it.">Cancel</button></div>`
    :`<button class="chip" data-act="bnew" data-tip="Keep this setup as an exercise of your own, under Yours in the Exercises tab, to start it again or add it to a session.">Save as a new exercise</button>`;
  const msg=st.bmsg?`<span class="bmsg">${st.bmsg}</span>`:'';
  if(!E) return wide?`${rows}${steps}<div class="bfoot">${nw}${msg}${gear}</div>` // on a phone the whole builder folds away above the neck
    :`<details class="bwrap" data-fold="bshut"${saved.fold.bshut?'':' open'}><summary>What to play <span class="hint">· ${buildText(captureBuild())}</span></summary>${rows}<div class="bfoot">${nw}${msg}</div></details>`;
  const pr=stepProgress(E,E.id==='songs'?s:{...captureBuild(),goal:s.goal}), ch=exChange(), r=st.ex.rid&&LOG.routines[st.ex.rid];
  const goal=E.id==='songs'?`<span class="hint">Goal: each song’s own tempo</span>`
    :`<span class="gstep"><button data-act="exgoal" data-v="-5" aria-label="Lower the goal" data-tip="Lower the goal by 5 bpm.">−</button><b>goal ${s.goal}</b><button data-act="exgoal" data-v="5" aria-label="Raise the goal" data-tip="Raise the goal by 5 bpm.">+</button></span>`;
  const saveRow=ch&&r?`<div class="exsave"><button class="chip" data-act="exsave" data-tip="${esc(`Keep these choices for this exercise in ${r.name}, so it starts this way next time.`)}">Save to session</button><span>${ch} Save keeps it for next time.</span></div>`:'';
  const close=st.ex.rid?'':`<button class="icon sm" data-act="exclose" aria-label="Close the exercise" data-tip="Close the exercise. Drill keeps these settings.">✕</button>`;
  return `<div class="exh-top"><span class="lab">Exercise</span><span class="sp"></span><button class="chip" data-act="excust" data-tip="${esc(custTip(E,r))}">Customize</button>${close}</div>
    <div class="exh-title"><b>${esc(E.name)}</b><small>${pr.text}</small></div>${exTipHTML()}${rows}${steps}
    <div class="exh-goal">${goal}</div>${saveRow}<div class="bfoot">${nw}${msg}${gear}</div>`;
}
function exTipHTML(){ // a tutor session's words for this step: what kind of work, what to focus on, when to move on, and how to use the session
  const r=st.ex&&st.ex.rid&&LOG.routines[st.ex.rid], it=r&&r.items.find(x=>x.uid===st.ex.uid), t=it&&it.tip;
  if(!(t&&(t.focus||t.moveOn))&&!(r&&r.how)) return '';
  return `<div class="extip">${t&&t.kind&&TU_KIND[t.kind]?`<span class="chip sm on">${esc(TU_KIND[t.kind])}</span>`:''}${t&&t.focus?`<p><b>Focus:</b> ${tuText(t.focus)}</p>`:''}${t&&t.moveOn?`<p><b>Move on when:</b> ${tuText(t.moveOn)}</p>`:''}${r.how?fold('exhow','How to use this session',`<p class="hint">${tuText(r.how)}</p>`):''}</div>`;
}
const custTip=(E,r)=>E.user?`Rename ${E.name}, or change where it starts and its goal. The rows switch to editing in place.`
  :`Change where ${E.name} starts and its goal${r?`, for this exercise in ${r.name}`:', as your default'}. The rows switch to editing in place.`;
function exHeadHTML(){ // the interval quiz's panel
  const E=exOf(st.ex.ex), s={...st.ex.base,goal:st.ex.goal}, pr=stepProgress(E,{...s,quiz:st.mode});
  const rows=E.rows.map(r=>{
    const now=String(exNow(E,r.k)), chips=rowAll(r);
    const html=chips.map(([v,l])=>{const done=chipDone(E,r.k,v,s.goal,s);
      return `<button class="chip exc${done?' done':''}" data-act="exchip" data-row="${r.k}" data-v="${esc(v)}" aria-pressed="${v===now}" data-tip="${esc(`<b>${esc(l)}</b>: ${v==='name'?'say which degree the ? note is':'click where a degree sits'}.${done?` ✓ At least ${s.goal}% right in a quiz of 20 or more.`:''}`)}">${esc(l)}</button>`;}).join('');
    return `<div class="exrow" role="group" aria-label="${r.name}"><span class="lab">${r.name}</span><div class="row">${html}</div></div>`;
  }).join('');
  const ch=exChange(), r=st.ex.rid&&LOG.routines[st.ex.rid];
  const saveRow=ch&&r?`<div class="exsave"><button class="chip" data-act="exsave" data-tip="${esc(`Keep these choices for this exercise in ${r.name}, so it starts this way next time.`)}">Save to session</button><span>${ch} Save keeps it for next time.</span></div>`:'';
  if(st.edit){const w=editWhere(E,st.ex.rid,st.ex.uid);
    return `<div class="exh-top"><span class="lab">Customize</span></div><div class="exh-title"><b>${E.name}</b><small>${w.lab}</small></div><p class="hint">${tapWord()} a quiz to start ${E.name} there.</p>${rows}${goalLine(E,st.ex.goal,'exgoal','edsave','edcancel',w.save,w.tip)}`;}
  const close=st.ex.rid?'':`<button class="icon sm" data-act="exclose" aria-label="Close the exercise" data-tip="Close the exercise and go back to the Quiz’s own controls.">✕</button>`;
  return `<div class="exh-top"><span class="lab">Exercise</span><span class="sp"></span><button class="chip" data-act="excust" data-tip="${esc(custTip(E,r))}">Customize</button>${close}</div>
    <div class="exh-title"><b>${E.name}</b><small>${pr.text}</small></div>${rows}
    <div class="exh-goal"><span class="gstep"><button data-act="exgoal" data-v="-5" aria-label="Lower the goal" data-tip="Lower the goal by 5 percent.">−</button><b>goal ${s.goal}%</b><button data-act="exgoal" data-v="5" aria-label="Raise the goal" data-tip="Raise the goal by 5 percent.">+</button></span></div>${saveRow}`;
}
function exStripHTML(){
  const r=LOG.routines[st.ex.rid], run=runOf(r), i=r.items.findIndex(x=>x.uid===st.ex.uid);
  const steps=r.items.map((it,k)=>{if(!exOf(it.ex)) return ''; const done=(run.done||[]).includes(it.uid)&&k!==i;
    return `<button class="exstep${done?' done':''}" data-act="exgo" data-i="${k}"${k===i?' aria-current="step"':''} data-tip="${esc(`${esc(itemLabel(r,it))}: ${exSummary(exOf(it.ex),fillSet(it.ex,it.set))}`)}"><i>${done?'✓':k+1}</i>${esc(itemLabel(r,it))}</button>`;}).join('');
  return `<button class="icon sm" data-act="exprev" aria-label="Previous exercise" data-tip="The previous exercise in ${esc(r.name)}."${i<=0?' disabled':''}>‹</button><b>${esc(r.name)}</b>
    <div class="exsteps">${steps}</div>
    <button class="icon sm" data-act="exnext" aria-label="Next exercise" data-tip="The next exercise in ${esc(r.name)}."${i>=r.items.length-1?' disabled':''}>›</button>
    <button class="chip" data-act="exleave" data-tip="Leave ${esc(r.name)}. Your place is kept, so Resume brings you back here.">Leave session</button>`;
}
function renderEx(){
  if(st.ex){ // a session or exercise that went away, or a mode it doesn't belong in
    const r=st.ex.rid&&LOG.routines[st.ex.rid], gone=st.ex.rid&&(!r||r.gone||!r.items.some(x=>x.uid===st.ex.uid));
    const fits=isQuiz(exOf(st.ex.ex))?st.mode==='name'||st.mode==='find':st.mode==='drill';
    if(gone||!fits&&st.mode!=='practice'&&st.mode!=='songs') st.ex=null;
  }
  const quiz=!!st.ex&&(st.mode==='name'||st.mode==='find')&&isQuiz(exOf(st.ex.ex)), show=st.mode==='drill'&&!picking()||quiz;
  const top=exHeadEl.scrollTop;
  exHeadEl.hidden=!show; exHeadEl.innerHTML=show?(quiz?exHeadHTML():builderHTML()+(lsDrillOn()&&!st.edit?lsPanelHTML():'')):'';
  exHeadEl.classList.toggle('free',show&&!st.ex); exHeadEl.setAttribute('aria-label',st.ex?'Exercise':'What to play'); exHeadEl.scrollTop=top;
  const strip=show&&!!st.ex&&!!st.ex.rid;
  exStripEl.hidden=!strip; exStripEl.innerHTML=strip?exStripHTML():'';
  appEl.classList.toggle('has-ex',show); appEl.classList.toggle('has-strip',strip);
}
