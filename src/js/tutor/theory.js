// ---- the theory behind a song's chords, worked out here (Evan, 2026-12-14: a "why does this song work" question gets an
// explanation from first principles, so the tutor needs the facts: the key, its chords, what the song takes from it and how it moves)
const TU_NATMIN=[0,2,3,5,7,8,10], TU_TRI={'4,7':'','3,7':'m','3,6':'dim','4,8':'aug'}, TU_SEV={'4,7,11':'maj7','4,7,10':'7','3,7,10':'m7','3,6,10':'m7♭5','3,6,9':'dim7'};
const TU_ROLE={maj:['home (tonic)','away (predominant)','close to home (tonic family: two notes shared with I)','away (predominant)','tension (dominant: pulls to I)','close to home (tonic family: two notes shared with I)','tension (dominant: pulls to I)'],
  min:['home (tonic)','away (predominant)','close to home (tonic family: two notes shared with i)','away (predominant)','tension (dominant; the minor v pulls less than a major V)','away (predominant)','tension (subtonic: leads back to i in rock and folk)']};
const TU_COLOR={maj:{1:'♭2, the note of Phrygian',3:'♭3, borrowed from the parallel minor',6:'♯4, the note that makes Lydian',8:'♭6, borrowed from the parallel minor',10:'♭7, the note that makes Mixolydian'},
  min:{1:'♭2, the note that makes Phrygian',4:'3, borrowed from the parallel major',6:'♯4 (or ♭5)',9:'6, the note that makes Dorian',11:'7, the raised 7th of harmonic minor'}};
const TU_MOVE=['stays put','moves up a half step','moves up a whole step','moves up a minor 3rd','moves up a major 3rd','moves up a 4th (or down a 5th)','moves a tritone','moves down a 4th (or up a 5th)','moves down a major 3rd','moves down a minor 3rd','moves down a whole step','moves down a half step'];
function tuTheory(a0,b0){ const g=st.gp, q=tuSongSeq(a0,b0), K=g.guess||gpKeyGuess(g.song), S=(K.secs||[]).find(x=>q.a-1>=x.a&&q.b-1<=x.b&&(x.key!==K.key||x.minor!==K.minor)); return tuTheoryOf(S||K,q.seq,q.a,q.b); } // bars inside a key change are read in its key
function tuTheoryOf(K,seq,a,b){ // K: {key, minor}; seq: [{name, bar}] in song order
  const key=K.key, minor=!!K.minor, A=minor?TU_NATMIN:MAJ, tl=tonicLetter(key,A), sp=spellIn(key,A);
  const inKey=new Set(A.map(i=>(key+i)%12)), par=new Set((minor?MAJ:TU_NATMIN).map(i=>(key+i)%12)), kn=`${sp(key)} ${minor?'minor':'major'}`, R=TU_ROLE[minor?'min':'maj'];
  const chordAt=(i,n)=>{const r=(key+A[i])%12, iv=[2,4,6].slice(0,n).map(k=>(A[(i+k)%7]-A[i]+12)%12).join(','); return sp(r)+((n===2?TU_TRI:TU_SEV)[iv]??'');};
  const keyChords=A.map((x,i)=>{const t=chordAt(i,2), s7=chordAt(i,3); return `${chordIn(t,key,tl).roman}: ${t} (with its 7th: ${s7}, ${chordIn(s7,key,tl).roman}), ${R[i]}`;});
  if(!seq.length) return {bars:`${a}–${b}`,key:kn,error:`fretmap finds no chords in bars ${a}–${b}. Try another range, or the whole song.`};
  const runs=[]; for(const c of seq){const L=runs[runs.length-1]; if(L&&L.c.name===c.name){L.n++;} else runs.push({c,n:1});}
  const P=n=>{const c=parseChord(n); return c?{c,pcs:[...new Set([...c.rel.map(r=>(c.root+r)%12),...(c.bass!=null?[c.bass]:[])])]}:null;};
  const spC=(c,p)=>spellIn(c.root,c.rel.includes(3)&&!c.rel.includes(4)?TU_NATMIN:MAJ)(p); // a note as its chord spells it
  const bars={}; seq.forEach(c=>{(bars[c.name]=bars[c.name]||new Set()).add(c.bar);});
  const names=[...new Set(runs.map(r=>r.c.name))].filter(n=>P(n)), rn=n=>{try{return chordIn(n,key,tl).roman;}catch(e){return '?';}};
  const chords=names.map(n=>{ const {c,pcs}=P(n), out=pcs.filter(p=>!inKey.has(p)), di=A.indexOf((c.root-key+12)%12), o={chord:n,numeral:rn(n),notes:pcs.map(p=>spC(c,p)).join(' '),bars:`${bars[n].size} of the ${b-a+1} bars`};
    if(!out.length){ o.inKey=true; if(di>=0) o.role=R[di]; return o; }
    o.inKey=false; o.outsideTheKey=out.map(p=>`${spC(c,p)} (${TU_COLOR[minor?'min':'maj'][(p-key+12)%12]||DEG12[(p-key+12)%12]+' of '+kn})`).join(', ');
    const dom=c.rel.includes(4)&&c.rel.includes(7)&&!c.rel.includes(3)&&c.rel.every(r=>[0,4,7,10].includes(r)), t=(c.root+5)%12, ti=A.indexOf((t-key+12)%12);
    if(dom&&minor&&t===key) o.reading=`V with the raised 7th (${spC(c,(c.root+4)%12)}), from harmonic minor: its 3rd is a half step below ${sp(key)}, so it pulls hard to i`;
    else if(dom&&ti>0&&ti!==6){const tn=chordAt(ti,2); o.reading=`V of ${tn} (${rn(tn)}), a secondary dominant: its 3rd, ${spC(c,(c.root+4)%12)}, is a half step below ${sp(t)}, so it leans toward ${tn}`;}
    else if(pcs.every(p=>par.has(p))) o.reading=`borrowed from ${sp(key)} ${minor?'major':'minor'}, the parallel key (same root, other mode)`;
    else o.reading='outside the key; fretmap has no textbook name for it here';
    if(di>=0) o.rootIsDegree=`${DEG12[A[di]]} of ${kn}`;
    return o; });
  const byRoot={}; names.forEach(n=>{const {c}=P(n); (byRoot[c.root]=byRoot[c.root]||[]).push(n);});
  const sameRoot=Object.values(byRoot).filter(L=>L.length>1).map(L=>{ const base=P(L[0]).c, tri=new Set([0,base.rel.includes(3)&&!base.rel.includes(4)?3:4,7].map(r=>(base.root+r)%12));
    return `${L.join(', ')}: all built on ${spC(base,base.root)} (${rn(L[0]).replace(/[^IViv♭♯]+$/,'')}); `+L.map(n=>{const {c,pcs}=P(n), add=pcs.filter(p=>!tri.has(p)); return add.length?`${n} adds ${add.map(p=>`${spC(c,p)} (its ${chordIv(c,(p-c.root+12)%12)[0]})`).join(' and ')}`:`${n} is the plain chord`;}).join('; '); });
  const pairs=[], seen=new Set(); for(let i=1;i<runs.length&&pairs.length<12;i++){ const x=runs[i-1].c.name, y=runs[i].c.name, k=x+'>'+y; if(seen.has(k)) continue; seen.add(k);
    const X=P(x), Y=P(y); if(!X||!Y) continue; const sh=X.pcs.filter(p=>Y.pcs.includes(p));
    pairs.push(`${x} → ${y} (${rn(x)} → ${rn(y)}): the root ${TU_MOVE[(Y.c.root-X.c.root+12)%12]}; ${sh.length?`${sh.length} note${sh.length>1?'s':''} shared (${sh.map(p=>spC(Y.c,p)).join(', ')})`:'no notes shared'}`); }
  const top=Object.entries(bars).sort((p,q)=>q[1].size-p[1].size)[0];
  const atTop=`${keyName()} ${modeName()}`;
  return {bars:`${a}–${b}`,key:`${kn}: fretmap's reading of the key signature and the note the song centers on (a guess; check it against how the song sounds)`,
    ...(atTop.replace(/ \(.*\)$/,'')!==kn&&!new RegExp(`^${sp(key)} (${minor?'Aeolian|minor|natural minor':'Ionian|major'})`).test(atTop)?{keyAtTheTop:`The key at the top of fretmap is ${atTop}, not ${kn}: the neck marks the song's notes against that one.`}:{}),
    scale:A.map(i=>sp((key+i)%12)).join(' '),
    keyChords,
    numerals:'Counted from the key\'s root against its major scale, as fretmap\'s chord tiles do: lower case is a minor chord, ° diminished, ø half-diminished, and ♭ or ♯ marks a root moved from the major scale (so in a minor key the 3rd chord is ♭III).',
    chords, ...(sameRoot.length?{oneChordWithColors:sameRoot}:{}), changes:pairs,
    songOrderInNumerals:runs.slice(0,40).map(r=>`${rn(r.c.name)}${r.n>1?` ×${r.n}`:''}`).join(' → '),
    starts:`${runs[0].c.name} (${rn(runs[0].c.name)})`, ends:`${runs[runs.length-1].c.name} (${rn(runs[runs.length-1].c.name)})`, mostTime:`${top[0]} (${rn(top[0])}), in ${top[1].size} of the ${b-a+1} bars`,
    note:'Worked out from the notes in the file. Roles are the textbook ones; what the writer meant, and style, are your reading.'};
}
// the chord the other guitar plays under each bar of the open track, from bar bi: [{t, name}] in order, carrying the last chord in
function tuChordsUnder(ct,bi0,bi1){ const s=st.gp.song, out={}; let last=null;
  for(let bi=Math.max(0,bi0-8);bi<=bi1;bi++){ const h=s.bars[bi], L=tuBarChordList(ct,ct.beats.filter(x=>x.bar===bi),h).filter(c=>!c.arp&&parseChord(c.name));
    if(bi>=bi0) out[bi]=(L.length&&L[0].t<=h.start+1?[]:last?[{t:h.start,name:last,carried:true}]:[]).concat(L.map(c=>({t:c.t,name:c.name})));
    if(L.length) last=L[L.length-1].name; }
  return out; }
function tuLeadOver(a,b){ // each note of the open track with its role in the chord under it: what a lead line does over the changes
  const g=st.gp, s=g.song, tr=gpTr(), ct=tuChordTrack(true), B=s.bars.length;
  if(ct===tr) return {error:'The open track is the only guitar track in the file, so fretmap has no chords under its notes to compare with.'};
  a=Math.max(1,Math.min(B,a||1)); b=Math.max(a,Math.min(B,b||a)); if(b-a>15) b=a+15;
  const U=tuChordsUnder(ct,a-1,b-1), byBar={}; let n=0, tone=0, nb=0, tb=0;
  for(let bi=a-1;bi<b;bi++){ const h=s.bars[bi], unit=GP_TPQ*4/h.den, C=U[bi]||[], L=[];
    for(const x of tr.beats.filter(x=>x.bar===bi&&!x.voice&&!x.rest&&x.notes.length).sort((p,q)=>p.t-q.t)){
      const c=[...C].reverse().find(c=>c.t<=x.t+1), P=c&&parseChord(c.name), on=(x.t-h.start)%unit===0;
      for(const nt of x.notes.filter(nt=>!nt.tie&&!nt.dead).sort((p,q)=>q.s-p.s)){ if(L.length>=24) break;
        const m=gpMidi(nt)%12; let role='no chord under it';
        if(P){ const r=(m-P.root+12)%12, inC=P.rel.some(v=>v%12===r)||P.bass===m; role=inC?`${chordIv(P,r)[0]} of ${P.name}`:`passing (not in ${P.name})`; n++; if(inC) tone++; if(on){nb++; if(inC) tb++;} }
        L.push(`{${nt.s},${nt.f}} on ${tuCount(x.t-h.start,unit)}: ${role}`); } }
    byBar[`bar ${bi+1}${C.length?` (${C.map(c=>c.name+(c.carried?' carried on':'')).join(' → ')})`:''}`]=L.length?L.join(' · '):'no notes'; }
  return {bars:`${a}–${b}`,lead:tr.name||'the open track',chordsFrom:ct.name||'the chord track',byBar,
    summary:n?`${tone} of ${n} notes are tones of the chord under them; on the beat, ${tb} of ${nb}.`:'No notes over a chord in these bars.',
    use:'A step towards the line: a tab of only its chord tones on the beat, with chord_names, then the line itself.'};
}
function tuOptions(ex){
  if(ex==='tab') return {fields:{title:'a short name, shown on the card',tempo:'the tab\'s full speed in bpm, 30–260 (the song\'s tempo for a copy of it)',time:'time signature, like 4/4 (a bar can start with its own, like "3/4 ")',
    chord_names:'optional, one string per bar: the chords under the notes, like "Am" or "Am F@3" (F from beat 3). fretmap shows them over the tab on the card and over the highway. Keep the ones song_info "tab" gives when you copy a lead from the song.',
    bars:'1–16 bars, each a string of beats "<length>:<notes>" separated by spaces. length 1 2 4 8 16 32, then . for dotted or t for a triplet. notes: r for a rest, or string/fret joined by +, string 1 the high e (6/0+5/2+4/2 is an E5 chord shape); after a fret: h hammer-on or pull-off to the next note on that string, s slide to it, b1 bend a semitone (b2 a whole step, b.5), ~ vibrato, pm palm mute, = tied from before; x for the fret is a dead note. Each bar must add up to its time signature exactly.',
    from:'start speed, 30–100 (% of tempo)',to:'top speed, up to 150 (%)',step:'% added per clean stretch, 1–20'},
    tuning:`frets are in the neck's tuning now: ${tunLabel()}`,example:{title:'Riff, on the beat',tempo:96,time:'4/4',bars:['4:6/0 4:6/3 4:5/0 4:5/2','4:5/3 4:4/0 2:4/2'],from:60,to:100,step:5}};
  if(ex==='gploop') return {fields:{a:'first bar',b:'last bar',from:'start speed, 30–100 (%)',to:'top speed, up to 150 (%)',step:'% added per clean stretch, 1–20'},needs:'a Guitar Pro file open'};
  const f=TU_FIELDS[ex]; if(!f) return {error:'ex must be box, tech, tones, prog, gploop or tab.'};
  const o={};
  for(const k of f){ if(k==='pos'){o.pos=[...positions(cur.key).map(p=>`${p.lo} (${posLabel(p)})`),'-1 (whole neck)']; continue;}
    if(k==='goal'){o.goal='tempo in bpm, 30–260'; continue;} if(k==='chords'){o.chords='bar numbers of the draft\'s progression, 2–16, in the order to play them'; continue;}
    const L=tuAllowed(ex,k,{plan:'tones'}); if(L) o[k]=k==='rpat'?L.map(([v,l])=>`${v}: ${tuStrumText({plan:'strum',rpat:v,sbg:''})||l}`):L.map(([v,l])=>`${v} (${l})`); }
  if(ex==='prog') o.notes='rpat goes with plan strum, both or mix and is needed there; pick with plan arp or both; pattern and tech with plan line or tones. pattern for plan tones: '+tuLabs(tuPats(TONE_PATS));
  return {fields:o};
}
const tuDraftNew=()=>({name:'',items:[],newProgression:null});
function tuDraftP(d){return {name:d.name||'Draft',items:d.items,...(d.newProgression?{newProgression:d.newProgression}:{}),claims:[]};}
function tuDraftView(d){ // the draft as fretmap will build it: the card's own text for each item
  const P=tuDraftP(d), k=tuCheck(P), np=d.newProgression;
  const items=tuItems({items:P.items.filter(it=>it&&TU_FIELDS[it.ex])}).map((it,i)=>{const s=fillSet(it.ex,it.set), E=exOf(it.ex), st_=tuStrumText(s); return `${i+1}. [${TU_KIND[it.kind]||'?'}] ${E?E.name:it.ex}: ${tuChips(it,np).join(' · ')}${st_?` · strum ${st_}`:''}${it.focus?` · focus: ${it.focus}`:''}${it.moveOn?` · move on: ${it.moveOn}`:''}${(()=>{const T=tuItemTempo(it,tuPropSong(P)); return T.song?` · ${T.song}`:'';})()}${it.ex==='tab'?`\n${tabAscii(it.set.tab)}`:''}`;});
  const todo=[...k.errs,...tuGuideErrs(P,true)];
  return {name:d.name||'(none yet)',progression:np?np.bars.map((b,i)=>`${i+1}: ${b.name} (${b.frets})`):'none',items:items.length?items:'none',
    stillToFix:todo.length?todo:'nothing: ready for propose_session with use_draft true (give how_to_use there)'};
}
function tuDraftOps(ops){
  const T=st.tu, d=T.draft=T.draft||tuDraftNew(), res=[];
  const itemErrs=n=>tuCheck(tuDraftP(d)).errs.filter(e=>e.startsWith(`Item ${n} `)||e.startsWith(`Item ${n}:`));
  const guard=(n,fn)=>{const before=itemErrs(n), keep=JSON.stringify(d.items); fn(); const now=itemErrs(n).filter(e=>!before.includes(e));
    if(now.length){d.items=JSON.parse(keep); return {ok:false,errors:now.map(e=>e.replace(/^Item \d+/,'That'))};} return {ok:true};};
  const idx=x=>{const i=+x-1; return Number.isInteger(i)&&i>=0&&i<d.items.length?i:-1;};
  for(const o of (Array.isArray(ops)?ops:[]).slice(0,30)){ let r;
    switch(o&&o.op){
      case 'clear': Object.assign(d,tuDraftNew()); r={ok:true}; break;
      case 'name': d.name=String(o.value||o.name||'').trim().slice(0,60); r=d.name?{ok:true}:{ok:false,errors:['value must be the name.']}; break;
      case 'progression_from_song': {
        if(!gpOn()||st.gp.off){r={ok:false,errors:['No Guitar Pro file is open.']}; break;}
        const {a,b,seq}=tuSongSeq(o.from_bar,o.to_bar), same=tuGripSame(seq), ids=[], bars=[], says=[]; for(const x of seq){const c=same(x), k=tuGripKey(c); if(!ids.includes(k)){ids.push(k); bars.push({name:c.name,frets:tuFretTxt(c.fr)}); says.push(c.grip?c.grip.say:'');}} // the song's own grips (grips.js)
        if(!bars.length){r={ok:false,errors:['No chords on the chord track in those bars.']}; break;}
        if(bars.length>16){r={ok:false,errors:[`Bars ${a}–${b} hold ${bars.length} different chords; a progression holds 16. Use fewer bars.`]}; break;}
        d.newProgression={name:String(o.name||`${st.gp.song.title||'Song'} bars ${a}–${b}`).slice(0,60),bars};
        const order=[]; for(const c of seq){const k=ids.indexOf(tuGripKey(same(c)))+1; if(order[order.length-1]!==k) order.push(k);}
        r={ok:true,progression:bars.map((x,i)=>`${i+1}: ${x.name} (${x.frets})${says[i]?`, ${says[i]}`:''}`),songOrderAsChords:order.slice(0,16),...(order.length>16?{note:`the song order has ${order.length} changes; chords takes 16, so that's the first 16`}:{})}; break;}
      case 'progression': {const np={name:String(o.name||'From the tutor').slice(0,60),bars:Array.isArray(o.bars)?o.bars:[]};
        const e=tuCheck({name:'x',items:[{ex:'prog',prog:'new',why:'x',plan:'arp'}],newProgression:np,claims:[]}).errs.filter(x=>/^newProgression/.test(x));
        r=e.length?{ok:false,errors:e}:(d.newProgression=np,{ok:true}); break;}
      case 'add': { if(d.items.length>=6){r={ok:false,errors:['A session holds 6 items.']}; break;}
        const it={...(o.fields||{}),ex:o.ex||(o.fields||{}).ex}; d.items.push(it); const e=itemErrs(d.items.length);
        if(e.length){d.items.pop(); r={ok:false,errors:e.map(x=>x.replace(/^Item \d+/,'That'))};} else r={ok:true,item:d.items.length}; break;}
      case 'set': case 'unset': { const i=idx(o.item); if(i<0){r={ok:false,errors:[`item must be 1 to ${d.items.length}.`]}; break;}
        if(o.field==='ex'){r={ok:false,errors:['To change ex, remove the item and add another.']}; break;}
        r=guard(i+1,()=>{if(o.op==='unset'||o.value==null) delete d.items[i][o.field]; else d.items[i][o.field]=o.value;});
        if(r.ok&&o.op==='set'&&!TU_TALK.includes(o.field)&&!(TU_FIELDS[d.items[i].ex]||[]).includes(o.field)){delete d.items[i][o.field]; r={ok:false,errors:[`${o.field} isn't one of ${d.items[i].ex}'s fields (${(TU_FIELDS[d.items[i].ex]||[]).join(', ')}).`]};} break;}
      case 'remove': { const i=idx(o.item); r=i<0?{ok:false,errors:[`item must be 1 to ${d.items.length}.`]}:(d.items.splice(i,1),{ok:true}); break;}
      case 'move': { const i=idx(o.item), j=idx(o.to); r=i<0||j<0?{ok:false,errors:['item and to must be item numbers.']}:(d.items.splice(j,0,d.items.splice(i,1)[0]),{ok:true}); break;}
      default: r={ok:false,errors:['op must be one of name, progression_from_song, progression, add, set, unset, remove, move, clear.']};
    }
    res.push({op:o&&o.op,...r}); }
  return {results:res,draft:tuDraftView(st.tu.draft)};
}
