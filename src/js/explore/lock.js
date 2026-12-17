// ---------- Explore, locked: a click explains the note against the key's root and lists the chords of the key that use it ----------
function lkLocked(){return st.mode==='explore'&&!exSong()&&saved.lkLock!==false;}
// Click a note › Change the chord: a click sets the note its string plays (or mutes it), and the card names what you fretted
const fcOn=()=>st.mode==='explore'&&!exSong()&&saved.lkChg===true;
const FC_NONE=[null,null,null,null,null,null];
function fcFr(){ // the frets you hold, low E first; it starts as the key's first chord in your position
  if(!Array.isArray(saved.fcFr)||saved.fcFr.length!==6){const x=lkChords().find(c=>c.v); saved.fcFr=x?x.v.frets.slice():FC_NONE.slice();}
  return saved.fcFr;
}
function fcNow(){ // what you fretted, named when the notes make a chord (the lowest note is the root when it can be)
  const fr=fcFr(); return {fr,...cbChordIn(fr)};
}
const fcNote=(ch,n)=>(chordSpell(ch).find(z=>z.p===n)||{name:noteName(n)}).name;
function fcCardHTML(){
  const X=fcNow(), fr=X.fr, tap=wide?'Click':'Tap', FL=!!(saved.lkFing&&saved.lkFlab);
  const starts=lkChords().filter(x=>x.v).map(x=>`<button class="chip" data-act="fcset" data-k="${esc(x.ch.name)}" aria-pressed="${fretText(x.v.frets)===fretText(fr)}">${esc(x.ch.name)}</button>`).join('')
    +`<button class="chip" data-act="fcset" data-k="">Clear</button>`;
  const tail=`<p class="hint">${tap} a fret to move that string’s note there. ${tap} a sounding note to mute its string.</p><div class="fc-from"><p class="xn-lab">Start from</p><div class="row">${starts}</div></div><div class="row fc-done"><button class="chip" data-act="lock" data-v="on" data-tip="Leave Change the chord (Click a note › Explain it). The neck shows just the scale again.">✓ Done, show the scale</button></div>`;
  if(X.ch){
    const outs=[...new Set(X.N)].filter(p=>!cur.set.has((p-cur.key+12)%12)).map(p=>fcNote(X.ch,p));
    return lkChordCardHTML({ch:X.ch,v:{frets:fr}},{sub:outs.length?`outside ${esc(lkScale())}: ${outs.map(esc).join(', ')}`:null,hear:'fchear'})+tail;
  }
  if(!X.N.length) return `<div class="vc-head"><b>–</b><span>every string is muted</span></div><p class="hint">Nothing is fretted, so the neck shows the whole scale.</p>${tail}`;
  const S=fr.map((f,s)=>f==null?null:{s,f}).filter(Boolean);
  const kd=n=>{const iv=(n-cur.key+12)%12; return cur.set.has(iv)?lab(iv)[0]:'–';};
  return `<div class="vc-head"><b>?</b><span>not a chord</span></div>
    <div class="cc-tab" style="--n:${S.length}"><span class="cc-l">String</span>${S.map(n=>`<span>${STR_LET[n.s]}</span>`).join('')}<span class="cc-l">Note</span>${S.map(n=>`<b>${esc(cbSp(pc(n.s,n.f)))}</b>`).join('')}<span class="cc-l">In key</span>${S.map(n=>`<span>${kd(pc(n.s,n.f))}</span>`).join('')}</div>
    <p>Frets <code>${fretText(fr)}</code>. These notes don’t make a chord, so there’s no fingering${FL?' and the dots show note names':''}.</p>
    <div class="row"><button class="chip" data-act="fchear" data-tip="Hear the notes you fretted, low to high.">▶ Hear it</button></div>${tail}`;
}
function lkSel(){ // the note you clicked, while the key is locked and the note is still in the scale
  if(!lkLocked()||st.lkSel==null) return null;
  return cur.set.has((st.lkSel-cur.key+12)%12)?st.lkSel:null;
}
function lkScale(){return F.fam==='chrom'?keyName():`${keyName()} ${modeName()}`;}
function lkWin(){ // where the shapes stay: the position, or on Whole neck the 5 frets around your click
  if(!cur.whole) return {lo:cur.lo,hi:cur.hi};
  const f=st.lkAt?st.lkAt.f:0, lo=Math.max(0,Math.min(8,f-2)); return {lo,hi:lo+4};
}
function lkVoicing(ch,p){ // a shape of the chord inside the window, root in the bass, that plays the note you clicked
  const keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi}, w=lkWin(); let v=null;
  Object.assign(cur,{chord:ch,chordPcs:new Set(ch.tones.map(t=>(cur.key+t)%12)),lo:w.lo,hi:w.hi}); cur.need=p;
  try{v=findVoicing();}catch(e){v=null;} finally{cur.need=null; Object.assign(cur,keep);}
  return v;
}
let lkCache={k:'',v:[]};
function lkChords(){ // the key's chords, triads (and 7ths with Add 7ths), each voiced in the position; once you click a note, only the ones
  // that hold it, root first, then as its 3rd, 5th and 7th
  const p=lkSel(); if(!lkLocked()||F.fam==='chrom') return [];
  const w=lkWin(), k=[cur.key,F.fam,F.mode,w.lo,w.hi,p,!!saved.lkSev].join('|');
  if(lkCache.k===k) return lkCache.v;
  const keep=D.sev, out=[];
  try{ for(const sev of saved.lkSev?[false,true]:[false]){
    D.sev=sev; const list=cur.set.size===7?buildChords():parentChords()||[];
    list.forEach((ch,i)=>{const ci=p===null?null:(p-ch.root+12)%12; if(p===null||ch.rel.includes(ci)) out.push({ch,ci,sev,i});});
  }} finally{D.sev=keep;}
  out.sort((a,b)=>p===null?a.i-b.i||a.sev-b.sev:chordDeg(a.ci,a.ch.rel)-chordDeg(b.ci,b.ch.rel)||a.sev-b.sev);
  out.forEach(x=>x.v=lkVoicing(x.ch,p));
  lkCache={k,v:out}; return out;
}
function lkShown(){ // the chord on the neck: the one under the pointer, else the chord builder's, else the one you clicked
  if(st.lkHov==null){const c=cbXShown(); if(c) return c;}
  const k=st.lkHov??st.lkPin; if(!k) return null;
  const x=lkChords().find(c=>c.ch.name===k); if(!x) return null;
  const fv=k===st.lkPin?fingPick(x.ch,cur.key):null;
  if(lkTriOn()&&k===st.lkPin){ // triads: the one you picked, else the one in your position; the others show as rings
    const L=triadList(x.ch,saved.lkTstr), t=fv?L.find(v=>fretText(v.frets)===fretText(fv)):triadPick(x.ch,null,{str:saved.lkTstr,inv:'close'});
    if(t) return {...x,v:{frets:t.frets},fv:true,tri:t,others:L.filter(v=>v!==t&&fretText(v.frets)!==fretText(t.frets))};}
  if(fv) return {...x,v:{frets:fv},fv:true};
  return x.v?x:null;
}
function lkPinned(){ // the chord you clicked, in the shape on the neck: a shape or triad you picked, else its own
  const x=lkChords().find(c=>c.ch.name===st.lkPin); if(!x) return null;
  const s=st.lkHov==null?lkShown():null; return s&&s.ch===x.ch?s:x;
}
const lkTriOn=()=>!!(saved.lkFing&&saved.lkTri);
const fingPickAny=()=>saved.lkFing?(st.lkFh??st.lkFv):null;
function fingPick(ch,key){ // the shape from the Fingerings row on the neck: the one under the pointer, else the one you clicked, if it's this chord's
  const fv=saved.lkFing?(st.lkFh??st.lkFv):null; if(!fv||!ch) return null;
  const want=new Set(ch.tones.map(t=>(key+t)%12)); return fv.every((f,s)=>f===null||want.has(pc(s,f)))?fv:null;
}
// the open chords everyone learns first; one is used only when its notes and bass match the chord exactly
const OPEN_STD=['x32010','x32000','x32310','x02220','x02210','x02020','x02010','x02120','320003','320001','320002','022100','022000','020100','020000','021100',
  'xx0232','xx0231','xx0212','xx0211','xx0222','xx3210','x21202'].map(parseFrets);
function stdOpen(ch,key){
  const want=new Set(ch.tones.map(t=>(key+t)%12)), bass=ch.bass??ch.root;
  return OPEN_STD.find(fr=>{const ps=fr.map((f,s)=>f===null?null:pc(s,f)).filter(x=>x!==null), got=new Set(ps);
    return ps[0]===bass&&got.size===want.size&&[...want].every(x=>got.has(x));})||null;
}
function lkFingList(ch,key=cur.key){ // the common shapes of a chord up the neck: open, then the named CAGED shapes, low to high, inside frets 0-15
  const out=voicingsUp(ch,key,8).filter(({v,hi,open})=>hi<=NF&&(open||/shape/.test(v.name)))
    .map(({v,low,open})=>({name:open?'Open':v.name.replace(/ shape.*/,' shape'),at:open?'':`fret ${low}`,frets:v.frets,barre:!!(fingering(v.frets)||{}).barre}));
  const so=stdOpen(ch,key);
  if(so){const t=fretText(so), L=out.filter(v=>v.name!=='Open'&&fretText(v.frets)!==t); L.unshift({name:'Open',at:'',frets:so,barre:!!(fingering(so)||{}).barre}); return L;}
  return out;
}
function lkDot(s,f,{p,X}){
  const q=pc(s,f), sel=q===p, ghost=(!cur.whole&&!inWin(f))?' ghost':'';
  if(X){ // a chord shows: its shape in its own colors, counted from its root as Drill does; the scale fades behind it
    const fr=X.v.frets[s];
    if(fr===f){const ci=(q-X.ch.root+12)%12, FN=saved.lkFing&&saved.lkFlab?fingering(X.v.frets):null, t=FN?(f===0?'0':String(FN.fing[s]??'')):saved.labels==='notes'?noteName(q):chordIv(X.ch,ci)[0], ok=F.fam!=='chrom'&&!cur.set.has((q-cur.key+12)%12)?' outk':'';
      const mc=modeColor(), m=mc&&mc.iv===(q-cur.key+12)%12?' mcol':'';
      return {t,c:COL[ci],cls:(f===0?'openv':ci===0?'root':'')+(sel?' pick':'')+ok+m,tag:FN?chordIv(X.ch,ci)[0]:''};}
    if(X.others){const o=X.others.find(v=>v.frets[s]===f); if(o){const ci=(q-X.ch.root+12)%12; return {t:chordIv(X.ch,ci)[0],c:COL[ci],cls:'tring'};}} // the chord's other triads on these strings
    if(f===0&&fr===null&&!X.tri) return {t:'×',cls:'mute'};
    if(saved.xHeard) return null; // Only heard notes: nothing but what the shape sounds
    const ct=xToneDot(s,f,X.ch); if(ct) return {...ct,cls:ct.cls+ghost};
    const iv=ivOf({s,f},cur.key); if(!cur.set.has(iv)) return null; // the rest of the key: small, faded and unlabeled, so the chord stands out
    const mc=modeColor(); return {t:'',cls:'kfade'+ghost+(mc&&mc.iv===iv?' mcol':'')};
  }
  let d=exploreDot(s,f);
  if(!d&&sel){const iv=(q-cur.key+12)%12; d={t:saved.labels==='notes'?noteName(q):lab(iv)[0],c:COL[iv],cls:(iv===0?'root':'')+ghost};} // a hidden degree still shows the note you clicked
  return d?{...d,cls:(d.cls||'')+(sel?' pick':' dim')}:null;
}
function xToneDot(s,f,ch){ // the chord's own notes away from its shape: medium dots in the chord's colours with their degree, between the shape and the rest of the key
  const q=pc(s,f), ci=(q-ch.root+12)%12; if(!ch.rel.includes(ci)) return null;
  const kiv=(q-cur.key+12)%12, mc=modeColor(), ok=F.fam!=='chrom'&&!cur.set.has(kiv)?' outk':'';
  return {t:saved.labels==='notes'?noteName(q):chordIv(ch,ci)[0],c:COL[ci],cls:'ctone'+ok+(mc&&mc.iv===kiv?' mcol':'')};
}
function xShownChord(){ // the chord drawn on Explore's neck, if any: the one you fretted, else the one shown from the chord list
  if(st.mode!=='explore'||exSong()) return null;
  if(fcOn()){const X=fcNow(); return X.ch?{ch:X.ch,fr:X.fr}:null;}
  const L=lkShown(); return L?{ch:L.ch,fr:L.v.frets}:null;
}
function xSpot(){ // the frets the shown chord's shape spans on a whole neck (the nut too when it rings an open string), or null
  const X=cur.whole&&xShownChord(); if(!X) return null;
  const fz=X.fr.filter(f=>f!=null&&f>0); if(!fz.length) return null;
  return [X.fr.includes(0)?0:Math.min(...fz),Math.max(...fz)];
}
function degRowHTML(){ // under the neck: the key's degrees to show or hide, or, while a chord shows, that chord's degrees in the colours its dots use
  const S=xShownChord();
  if(!S){const ivs=cur.allowed.map(i=>`<button class="ivchip" style="--c:${COL[i]}" data-act="iv" data-i="${i}" aria-pressed="${st.visible.has(i)}" aria-label="${lab(i)[1]}">${lab(i)[0]}</button>`).join('');
    return `<span class="seglab">Degrees</span><button class="ivchip" style="--c:${COL[0]}" aria-pressed="true" disabled aria-label="root, always shown" data-tip="R, the root, always shows.">R</button>${ivs}`;}
  const ch=S.ch, mc=modeColor();
  const chips=ch.rel.map(r=>{const y=chordIv(ch,r); return `<span class="ivchip lg" style="--c:${COL[r]}" data-tip="${esc(y[1])} of ${esc(ch.name)}: ${noteName((ch.root+r)%12)}">${y[0]}</span>`;}).join('');
  return `<span class="seglab cn">${esc(ch.name)}</span>${chips}${saved.xHeard?'':`<span class="lgkey" data-tip="The other notes of ${esc(keyName())} ${esc(modeName())}, small and faded behind the chord."><i class="lgsw"></i>rest of ${esc(keyName())} ${esc(modeName())}</span>`}`+
    (mc?`<span class="lgkey" data-tip="The note that gives ${esc(mc.mode)} its sound. It keeps its ring wherever it is on the neck."><i class="lgsw mc" style="--mc:${COL[mc.iv]}"></i>${noteName((cur.key+mc.iv)%12)}, the ${esc(mc.mode)} color note (${mc.sym} of ${esc(keyName())})</span>`:'');
}
function lkPairs(){ // each R in the window joined to each copy of the note that a How to find it shape reaches
  const p=lkSel(); if(p===null||lkShown()) return [];
  const iv=(p-cur.key+12)%12; if(!iv) return [];
  const w=lkWin(), at=[]; for(let s=0;s<6;s++)for(let f=w.lo;f<=w.hi;f++) at.push({s,f});
  const roots=at.filter(x=>pc(x.s,x.f)===cur.key), out=[];
  at.filter(x=>pc(x.s,x.f)===p).forEach(t=>roots.forEach(r=>{if(shapeFits(iv,r,t)) out.push([r,t]);}));
  return out;
}
function lkLines(){
  if(!lineEl){lineEl=document.createElementNS('http://www.w3.org/2000/svg','svg'); lineEl.setAttribute('class','exlines'); lineEl.setAttribute('aria-hidden','true'); neck.appendChild(lineEl);}
  const P=st.mode==='explore'?lkPairs():[];
  if(!P.length){if(lineEl.firstChild) lineEl.innerHTML=''; return;}
  const R=neck.getBoundingClientRect(), r=(parseFloat(getComputedStyle(neck).getPropertyValue('--dot'))||30)/2;
  const ctr=x=>{const b=cells[x.s][x.f].getBoundingClientRect(); return [b.left+b.width/2-R.left,b.top+b.height/2-R.top];};
  let o=''; P.forEach(([a,b])=>{const [x1,y1]=ctr(a),[x2,y2]=ctr(b),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy); if(L<2*r+12) return;
    const ux=dx/L,uy=dy/L,m=r+6; o+=`<line x1="${(x1+ux*m).toFixed(1)}" y1="${(y1+uy*m).toFixed(1)}" x2="${(x2-ux*m).toFixed(1)}" y2="${(y2-uy*m).toFixed(1)}"/>`;});
  lineEl.setAttribute('width',R.width); lineEl.setAttribute('height',R.height); lineEl.innerHTML=o;
}
const lkAnd=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'';
const lkShift=(n,d)=>d>0?(n.endsWith('♭')?n.slice(0,-1):n.endsWith('♯')?n.slice(0,-1)+'𝄪':n+'♯'):(n.endsWith('♯')?n.slice(0,-1):n+'♭'); // a letter raised or lowered a half step
function lkWhat(iv,n,r,key){ // what a degree tends to do in the scale, in a sentence ('' when there's nothing short to say)
  const S=cur.set, H=cur.chords&&cur.chords[0];
  if(!iv) return `${n} is home: lines feel finished when they land on it.`;
  if(F.fam==='chrom') return '';
  if((iv===3||iv===4)&&!S.has(7-iv)) return `The ${iv===3?'minor':'major'} 3rd makes the scale sound ${iv===3?'minor':'major'}. A ${iv===3?'major':'minor'} 3rd, ${lkShift(n,iv===3?1:-1)}, would make it ${iv===3?'major':'minor'}.`;
  if(iv===7&&H&&H.root===key&&H.rel.includes(7)) return `The 5th is the steadiest note after the root, and part of ${H.name}, the chord on ${r}.`;
  if(iv===11) return `A half step below ${r}, it pulls up to it strongly. It’s called the leading tone.`;
  if(iv===10) return `A whole step below ${r}, it leads back up to it, more gently than a major 7th would.`;
  if(iv===1) return `A half step above ${r}, it leans back down to it.`;
  return '';
}
const findFromR=iv=>`<div><p class="xn-lab">Find it from R</p><p class="xn-list">${ivShapeList(iv).map(([k,d])=>`<span>${shapeText(k,d)}</span>`).join('')}</p>
    <p class="hgb"><b>G and B strings:</b> any shape that crosses between them moves one fret. Going up to the B string, add a fret; coming down from B to G, take one away.</p></div>`;
function lkNoteHTML(p){
  // what the note is against the root, what that degree tends to do, its neighbors, whether your pentatonic has it, where it sits, and how to find it from R
  const iv=(p-cur.key+12)%12, L=lab(iv), n=noteName(p), r=keyName(), chrom=F.fam==='chrom', S=cur.set, scale=lkScale();
  const A=[...S].sort((a,b)=>a-b), i=A.indexOf(iv), N=A.length, steps=d=>d===1?'a half step':d===2?'a whole step':`${d} half steps`;
  const what=lkWhat(iv,n,r,cur.key);
  const nb=chrom||N<3?'':`Its neighbors in the scale are ${noteName((cur.key+A[(i-1+N)%N])%12)}, ${steps((iv-A[(i-1+N)%N]+12)%12)} below, and ${noteName((cur.key+A[(i+1)%N])%12)}, ${steps((A[(i+1)%N]-iv+12)%12)} above.`;
  let pent='';
  if(!chrom&&N>5){
    const maj=[0,2,4,7,9], min=[0,3,5,7,10], fits=P=>P.every(x=>S.has(x));
    const P=S.has(4)&&fits(maj)?['major',maj]:S.has(3)&&!S.has(4)&&fits(min)?['minor',min]:null;
    if(P){const pn=`${r} ${P[0]} pentatonic`, add=A.filter(x=>!P[1].includes(x)).map(x=>noteName((cur.key+x)%12));
      pent=P[1].includes(iv)?`Also in ${pn}.`:`Not in ${pn}: ${lkAnd(add)} ${add.length>1?'are the notes':'is the note'} ${scale} adds to it.`;}
  }
  const w=lkWin(), at=[]; for(let s=0;s<6;s++)for(let f=w.lo;f<=w.hi;f++) if(pc(s,f)===p) at.push(`${STR_NAME[s]} ${f?'fret '+f:'open'}`);
  const find=iv?findFromR(iv):'';
  return `<div class="xnote"><div class="vc-head"><b>${n}</b><span class="hdeg" style="--c:${COL[iv]}">${L[0]}</span><span>${iv?`the ${L[0]} of ${esc(scale)}`:`the root of ${esc(scale)}`}</span></div>
    ${iv?`<p>${term(IVKEY[iv],L[1][0].toUpperCase()+L[1].slice(1))}: ${iv} half step${iv>1?'s':''} above ${r}.</p>`:''}
    ${what?`<p>${what}</p>`:''}${nb?`<p>${nb}</p>`:''}${pent?`<p class="xn-pent">${pent}</p>`:''}
    ${at.length?`<div><p class="xn-lab">${cur.whole?'Near where you clicked':'In this position'}</p><p>${at.join(' · ')}</p></div>`:''}
    ${find}<p class="hint">${wide?'Click':'Tap'} ${n} again to clear it.</p>${exploreKey()}</div>`;
}
function xTabsHTML(){return lkChordsHTML();} // the key's chords under the neck (Change the chord, under Click a note, builds chords now)
function lkChordsHTML(tabbed){
  if(!lkLocked()) return '';
  const p=lkSel(), n=p===null?'':noteName(p);
  if(F.fam==='chrom'&&p===null) return '';
  if(F.fam==='chrom') return `<div class="xch"><p class="hint">All notes has no chords of its own. Pick a scale to see the chords that use ${n}.</p></div>`;
  const L=lkChords(), par=cur.set.size!==7, pm=par&&TO_DIATONIC[F.fam]?FAMS.major.modes[TO_DIATONIC[F.fam][F.mode]||0][0]:'';
  const from=par?`${keyName()} ${pm}`:lkScale(), role=x=>chordIv(x.ch,x.ci), w=lkWin();
  if(!L.length&&p!==null) return `<div class="xch"><p class="hint">None of the chords of ${esc(from)}, the scale ${esc(lkScale())} sits in, use ${n}.${F.fam==='blues'?' It’s the note the blues adds, so play it in passing between its neighbors.':''}</p></div>`;
  const tri=p===null?[]:L.filter(x=>!x.sev).map(x=>`${x.ci?'the '+role(x)[1]:'the root'} of ${x.ch.name}`);
  const cards=L.map(x=>{const R_=p===null?null:role(x), on=st.lkPin===x.ch.name;
    return `<button class="shape xshape" data-act="lkch" data-k="${esc(x.ch.name)}" aria-pressed="${on}">${x.v?voiceSVG(x.v,x.ch.root,x.ch,null,p,w.lo):`<span class="xnone">No shape with ${esc(x.ch.name)}’s root in the bass fits frets ${w.lo}–${w.hi}.</span>`}
      <b>${esc(x.ch.name)}<span class="rn">${esc(x.ch.roman)}</span></b>
      ${p===null?`<span class="xrole">${x.ch.rel.map(r=>noteName((x.ch.root+r)%12)).join(' · ')}</span>`:`<span class="xrole"><span class="hdeg" style="--c:${COL[x.ci]}">${R_[0]}</span>${n} is its ${x.ci?R_[1]:'root'}</span>`}${x.v?`<code>${fretText(x.v.frets)}</code>`:''}</button>`;}).join('');
  return `<div class="xch"><div class="xch-top"><div>${tabbed&&p===null?'':`<b>${p===null?`Chords of ${esc(from)}`:`Chords in ${esc(from)} that use ${n}`}</b>`}${p===null?`<p class="hint">${fcOn()?`${wide?'Click':'Tap'} a chord to start from it, then change its notes on the neck.`:`${wide?'Click':'Tap'} a note on the neck to see the ones that use it.`}${tunKind()==='std'?'':` Shapes and frets are in ${esc(tunLabel())} tuning.`}</p>`:''}${tri.length?`<p class="hint">Same note, different job: ${n} is ${lkAnd(tri)}.</p>`:''}</div>
    <span class="xsw"><button class="chip" data-act="cpnew" data-id="explore" data-tip="Type a few chords and hear them loop. Nothing is saved until you ask.">Sketch a progression</button><span class="swl">Add 7ths<button class="sw sm" data-act="lksev" aria-pressed="${!!saved.lkSev}" aria-label="Add 7ths"></button></span></span></div>
    ${par?`<p class="hint">${esc(lkScale())} sits inside ${esc(from)}, so these are its chords.</p>`:''}
    <div class="shapes xshapes">${cards}</div>
    <p class="hint">${wide?'Hover a chord to see it on the neck; click it to hear it and keep it there.':'Tap a chord to hear it and see it on the neck.'} Each shape stays ${cur.whole?(st.lkAt&&p!==null?'near where you clicked':`inside frets ${w.lo}–${w.hi}`):`inside ${esc(cur.posLabel)}`}.</p>${lkFingHTML(L)}</div>`;
}
function lkFingHTML(L){
  if(!saved.lkFing) return '';
  const x=st.lkPin&&L.find(c=>c.ch.name===st.lkPin);
  if(!x) return `<div class="xfing"><p class="hint">${wide?'Click':'Tap'} a chord above to see its common fingerings up the neck.</p></div>`;
  return fingRowHTML(x.ch,x.ch.name,cur.key,lkWin());
}
function triRowHTML(ch,key,w){ // the Fingerings row as triads: the chord on three strings, every inversion up the neck
  const name=triName(ch), L=triadList(ch,saved.lkTstr), X=lkShown(), now=X&&X.tri?fretText(X.tri.frets):null;
  const tiles=L.map(v=>{const t=fretText(v.frets), degs=v.frets.map((f,s)=>f===null?'×':chordIv(ch,(pc(s,f)-ch.root+12)%12)[0]), inPos=w&&triadInBox(v,w.lo,w.hi);
    const fz=v.frets.filter(f=>f!==null), lo=Math.min(...fz), hi=Math.max(...fz);
    return `<button class="cchip ctile fv" data-act="lkfv" data-f="${t}" data-j="${JSON.stringify(v.frets)}" aria-pressed="${t===now}" aria-label="${esc(name)}, ${INV_NAME[v.inv]}, ${t}">${uprightSVG(v.frets,degs)}<span class="fv-h"><b>${esc(name)}</b><span class="ct-inv">${INV_NAME[v.inv]}<br>frets ${lo===hi?lo:lo+'–'+hi}${v.shape?` · ${v.shape} shape`:''}</span>${inPos?'<span class="ftags"><span class="intag">In your position</span></span>':''}</span></button>`;}).join('');
  return tiles?`<div class="cchips ctiles fvrow">${tiles}</div><p class="hint">Rings on the neck: the other ${esc(name)} triads on ${tSetName(saved.lkTstr)}. A gold dot on a shape below the neck means that box holds one.</p>`
    :`<p class="hint">${esc(ch.name)} has no three-note triad to show.</p>`;
}
function fingRowHTML(ch,name,key,w){ // the Fingerings row: a chord's common shapes, low to high, with finger numbers
  const sw=`<span class="sp"></span>${seg('Shapes','lktri',[['full','Full shapes'],['tri','Triads']],saved.lkTri?'tri':'full')}${saved.lkTri?seg('Strings','lktstr',TSTR.map(x=>[x[0],x[1]]),saved.lkTstr||'gbe'):''}`;
  if(saved.lkTri) return `<div class="xfing"><div class="xf-top"><b>${esc(triName(ch))} up the neck</b>${sw}</div>${triRowHTML(ch,key,w)}</div>`;
  const list=lkFingList(ch,key), now=st.lkFv?fretText(st.lkFv):null;
  const fl=v=>{const FA=fingering(v.frets); return (s,f)=>({ref:(pc(s,f)-ch.root+12)%12,t:f===0?'0':String(FA.fing[s]??'')});};
  const tiles=list.map(v=>{const t=fretText(v.frets), fr=v.frets.filter(f=>f), lo=fr.length?Math.min(...fr):0, hi=fr.length?Math.max(...fr):0, inPos=w&&lo>=w.lo&&hi<=w.hi;
    return `<button class="cchip ctile fv" data-act="lkfv" data-f="${t}" data-j="${JSON.stringify(v.frets)}" aria-pressed="${t===now}" aria-label="${esc(name)}, ${esc(v.name)}${v.at?' '+v.at:''}, ${t}">${voiceSVG(v,ch.root,ch,fl(v))}<span class="fv-h"><b>${esc(v.name)}${v.at?`<span class="fat">${v.at}</span>`:''}</b><span class="ftags"><code>${t}</code>${v.barre?'<span class="btag">Barre</span>':''}${inPos?'<span class="intag">In your position</span>':''}</span></span></button>`;}).join('');
  if(!list.length) return `<div class="xfing"><div class="xf-top"><b>${esc(name)} up the neck</b>${sw}</div><p class="hint">No common shape of ${esc(name)} fits below fret 15.</p></div>`;
  return `<div class="xfing"><div class="xf-top"><b>${esc(name)} up the neck</b>${sw}<span class="hint xf-note">${list.length===1?'1 common shape':list.length+' common shapes, low to high'}. Numbers are fingers: 1 index to 4 pinky.</span></div>
    <div class="cchips ctiles fvrow">${tiles}</div>
    <p class="hint">${wide?'Hover a shape to see it on the neck; click it to hear it and keep it there. Click it again to go back.':'Tap a shape to hear it and see it on the neck. Tap it again to go back.'}</p></div>`;
}
function exFingHTML(E){ // the Fingerings row for the song's chosen chord
  if(!saved.lkFing||!E.c) return '';
  return fingRowHTML(E.c,E.sel,E.key,cur.whole?null:{lo:cur.lo,hi:cur.hi});
}
function fingOff(){saved.lkFing=false; saved.lkFlab=false; st.lkFv=null; st.lkFh=null;} // Degrees or Notes: back to the chord's own shape
panel.addEventListener('mouseover',e=>{ if(st.mode!=='explore') return;
  if(wide){const fb=e.target.closest&&e.target.closest('[data-act="lkfv"]'), fv=fb?JSON.parse(fb.dataset.j):null; if(JSON.stringify(fv)!==JSON.stringify(st.lkFh??null)){st.lkFh=fv; renderBoard();} if(fb) return;}
  if(!lkLocked()) return;
  const b=e.target.closest&&e.target.closest('[data-act="lkch"]'), k=b?b.dataset.k:null; if(k!==(st.lkHov??null)){st.lkHov=k; renderBoard();}});
panel.addEventListener('mouseleave',()=>{if(st.lkHov!=null){st.lkHov=null; renderBoard();}});
function exploreKey(){ // Explore's key, from the dots it draws
  const seen=new Map(); let ghost=null;
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){
    const d=exploreDot(s,f); if(!d) continue; const iv=ivOf({s,f},cur.key);
    if(nkHas(d,'ghost')){if(!ghost&&!nkHas(d,'root')&&!nkHas(d,'pass')) ghost=d; continue;}
    if(!seen.has(iv)) seen.set(iv,{...d,iv});
  }
  const all=[...seen.values()].sort((a,b)=>a.iv-b.iv), chord=showChord();
  const root=all.filter(d=>nkHas(d,'root')), tones=all.filter(d=>!nkHas(d,'root')&&!nkHas(d,'pass')), pass=all.filter(d=>nkHas(d,'pass'));
  const scale=F.fam==='chrom'?'the chromatic scale':`${keyName()} ${modeName()}`, rel=[0,...chordTones()], name=keyName()+qname(QUAL[rel.slice(1).join(',')]??null,rel);
  const hid=chord?[]:cur.allowed.filter(i=>!st.visible.has(i)).map(i=>lab(i)[0]), list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${nkRow(root,`${keyName()}, the root of the key.`)}
    ${nkRow(tones,chord?`The ${root.length?'other ':''}${term('chordtone','chord tones')} of ${name}, the chord built on ${keyName()}, each degree in its own color.`:`The ${root.length?'other ':''}notes of ${scale}, each degree in its own color.`)}
    ${nkRow(pass,`${term('passing','Passing tones')}: the rest of ${scale}, in pearl.`)}
    ${nkRow(ghost?[ghost]:[],`Faded: outside the position, ${esc(cur.posLabel)}.`)}
    </div><p class="hint">${saved.labels==='notes'?'The dots show note names.':`The labels count from ${keyName()}, the key.`}${hid.length?` Hidden: ${list(hid)}. ${tapWord()} ${hid.length>1?'their chips':'its chip'} under the neck to show ${hid.length>1?'them':'it'}.`:''}</p>`);
}
const PENT_TXT=['The major scale without its 4th and 7th, so no note clashes with a major chord.',
  'The natural minor scale without its 2nd and ♭6: the rock and blues box.',
  'No 3rd, so it is neither major nor minor. It fits sus chords, and Dorian or Mixolydian tunes.',
  'Minor pentatonic with a ♭6 in place of the 5th: a darker minor sound.',
  'Major pentatonic with a 4th in place of the 3rd: bright, but without the major 3rd.'];
const MODE_TXT={Dorian:'Natural minor with a raised 6th.',Phrygian:'Natural minor with a lowered 2nd.',Lydian:'Major with a raised 4th.',
  Mixolydian:'Major with a lowered 7th.',Aeolian:'The natural minor scale. Its ♭6 is what sets it apart from Dorian.',Locrian:'Phrygian with a lowered 5th.'};
function modeColor(){ // the note that gives the mode in the top bar its sound, as [degree in the key, its label], or null
  if(F.fam!=='major'||F.key<0) return null;
  const m=modeName().replace(/ \(.*\)/,''), c=MODE_COLOR[m]; return c?{iv:c[0],sym:c[1],mode:m}:null;
}
const strName=s=>['6th','5th','4th','3rd','2nd','1st'][s]+' string';
function lkChordCardHTML(x,O={}){ // Explore's card for the chord you clicked: the same card as Drill's, with its notes as a table
  const ch=x.ch, sp=chordSpell(ch), A=new Set(cur.A7), mc=modeColor(), v=x.v;
  const cols=sp.map(n=>`<b style="--c:${COL[(n.p-ch.root+12)%12]}">${esc(n.name)}</b>`).join('');
  const inCh=sp.map(n=>`<span>${n.sym}</span>`).join(''), inKey=sp.map(n=>{const iv=(n.p-cur.key+12)%12; return `<span>${cur.set.has(iv)?lab(iv)[0]:'–'}</span>`;}).join('');
  const holds=mc&&sp.find(n=>(n.p-cur.key+12)%12===mc.iv);
  let o=`<div class="vc-head"><b>${esc(ch.name)}</b><b class="rn">${esc(ch.roman)}</b><span>${O.sub||'in '+esc(lkScale())}</span></div>
    <div class="cc-tab" style="--n:${sp.length}"><span class="cc-l">Note</span>${cols}<span class="cc-l">In ${esc(ch.name)}</span>${inCh}<span class="cc-l">In key</span>${inKey}</div>`;
  if(x.tri){ // a triad: its three strings, low to high, with the note and the degree on each
    const S=x.tri.frets.map((f,s)=>f===null?null:{s,f}).filter(Boolean), nm=n=>{const q=pc(n.s,n.f); return (sp.find(z=>z.p===q)||{name:noteName(q)}).name;};
    const dg=n=>chordIv(ch,(pc(n.s,n.f)-ch.root+12)%12)[0], top=dg(S[2]), bot=dg(S[0]);
    o=`<div class="vc-head"><b>${esc(triName(ch))}</b><b class="rn">${esc(bareRoman(ch.roman))}</b><span>in ${esc(lkScale())} · triad</span></div>
      <div class="cc-tab" style="--n:3"><span class="cc-l">String</span>${S.map(n=>`<span>${STR_LET[n.s]}</span>`).join('')}<span class="cc-l">Note</span>${S.map(n=>`<b style="--c:${COL[(pc(n.s,n.f)-ch.root+12)%12]}">${esc(nm(n))}</b>`).join('')}<span class="cc-l">In ${esc(triName(ch))}</span>${S.map(n=>`<span>${dg(n)}</span>`).join('')}</div>
      <p class="kc-mode">${INV_NAME[x.tri.inv]}: ${bot} on the bottom, ${top} on top.</p>`;}
  else if(holds) o+=`<p class="kc-mode">${esc(holds.name)} is the ${mc.mode} color note.</p>`;
  if(v){const degs=v.frets.map((f,s)=>f===null?'×':chordIv(ch,(pc(s,f)-ch.root+12)%12)[0]);
    o+=fold('vshape',`Chord shape <code>${fretText(v.frets)}</code>`,`<div class="kc-diag">${uprightSVG(v.frets,degs)}<p class="hint">Dots: fingers · below: degrees</p></div>`);
    o+=`<div class="row"><button class="chip" data-act="${O.hear||'lkhear'}" data-tip="Hear ${esc(ch.name)} in this shape.">▶ Hear it</button></div>`;}
  const keep=cur.chord; cur.chord=ch; const built=chordFormula(v||null); cur.chord=keep;
  o+=fold('vbuilt',`How ${esc(ch.name)} is built`,built);
  return o;
}
function keyCardHTML(brief){ // Explore's card for the key: where you are, the chord shape the box is built around, and the mode's color note
  const mn=modeName().replace(/ \(.*\)/,''), short=F.fam==='chrom'?'All notes':mn==='Ionian'?'major':mn==='Aeolian'&&F.fam==='major'?'minor':mn;
  const B=cur.bshape, mc=modeColor();
  let o=`<div class="vc-head"><b>${keyName()}</b><span>${esc(short)}</span></div>`;
  if(brief) return o+(mc?`<p class="kc-mode">${MODE_TXT[mc.mode]} Color note: <b>${noteName((cur.key+mc.iv)%12,cur.key)}</b>, ringed on the neck.</p>`:'');
  o+=`<dl class="kc-rows"><dt>Position</dt><dd>${esc(cur.posLabel)}</dd>${B?`<dt>Root</dt><dd>${strName(B.root.s)}, ${B.root.f?'fret '+B.root.f:'open'}</dd>`:''}</dl>`;
  if(mc) o+=`<p class="kc-mode"><b>${mc.mode}</b>: ${MODE_TXT[mc.mode]} Color note: <b>${noteName((cur.key+mc.iv)%12,cur.key)}</b>, ringed on the neck.</p>`;
  if(B){const degs=B.frets.map((f,s)=>f===null?'×':lab(ivOf({s,f},cur.key))[0]);
    o+=fold('vshape',`Chord shape <code>${fretText(B.frets)}</code>`,`<div class="kc-diag">${uprightSVG(B.frets,degs)}<p class="hint">Dots: fingers · below: degrees</p></div>`);}
  return o;
}
function songNote(){
  // in free Drill, a song you're playing says its goal tempo and how close you are
  if(st.ex) return '';
  const id=skillNow().id, song=songSteps().find(({id:i,s:x})=>setupSkill(songSetup(x,i))===id);
  if(!song) return '';
  const step=songSetup(song.s,song.id), {best:b,done}=stepState(step);
  return `<div class="pathnote" data-tip="${done?'Done: a run is marked clean at the song’s tempo.':`Play a run at the song’s tempo, then ${tapWord(false)} Mark last run clean if it was clean.`}"><span><b>${done?'✓ ':''}${esc(song.s.name)}: play the changes</b> · goal ${step.goal} bpm${b?`, best ${b.bpm}`:''}</span></div>`;
}
const PLAY_CH=[['strum','Strum'],['arp','Pick'],['both','Strum, then pick'],['mix','Strum, then scale'],['triads','Triads'],['line','Scale line'],['tones','Chord tones']];
const WHERE=[['focus','Follow the focus'],['open','Open position'],['cycle','Each shape in turn'],['whole','Whole neck']];
function setWhere(v){
  // where on the neck: the focus position, the open position, a new CAGED shape each pass, or the whole neck;
  // leaving the others for Follow the focus brings back the position you had
  if(D.where==='focus'&&F.pos>=0) D.wpos=F.pos;
  D.where=v;
  if(v==='focus'){ if(D.wpos!==undefined&&D.wpos>=0) F.pos=D.wpos; }
  else if(v==='whole') F.pos=-1;
  else if(v==='open') F.pos=openBox();
  else if(v==='cycle'&&!cycleShapes().includes(F.pos)) F.pos=cycleShapes()[0]??0;
  refresh(); fillSelects();
}
function focusPosChanged(){ // the position picked in the bar at the top: Where follows it, except each shape in turn
  if(D.where==='cycle'&&F.pos>=0) return;
  D.where=F.pos<0?'whole':'focus'; if(F.pos>=0) D.wpos=F.pos;
}
function setPlay(fn){
  // how you play each chord, the strum or the pick; a bluegrass style moves to the open position, and leaving it goes back
  const was=isBG(D); fn(); const now=isBG(D);
  if(now&&!was&&D.where!=='open'){D.bgFrom=D.where; setWhere('open');}
  else if(!now&&was&&D.where==='open'&&D.bgFrom){setWhere(D.bgFrom); delete D.bgFrom;}
  refresh();
}
function setPlan(v){setPlay(()=>{D.plan=v; if(PLAN_OLD[v]) planFix(D);});}
function setStrum(v){setPlay(()=>{if(v==='boom') D.sbg='boom'; else{D.sbg=''; if(RPAT[v]||v==='custom'){R.pat=v; if(RPAT[v]) R.swing=!!RPAT[v].swing;}}});}
const RPAT_LIST=RPATS.flatMap(([g,list])=>list.map(p=>[p[0],p[1]]));
const patLabel=v=>v==='thirds'&&cur.set.size!==7?'Skip a note':(PATTERNS.find(p=>p[0]===v)||[v,v])[1];
const pats=list=>()=>list.map(v=>[v,patLabel(v)]);
const TECH_CH=[['any','Any picking'],['altpick','Strict alternate'],['slurs','Hammer-ons and pull-offs']];
const OVER_CH=[['through','Run through'],['restart','Restart each chord']];
const RPAT_DEF=['eighths','backbeat','chuck8','faithful','tresillo']; // the strum chips the Strum row shows; its All 21 patterns menu has the rest
const strumArrows=P=>P&&P.steps?P.steps.split('').map((c,k)=>c==='.'?' ':stepDown(c,k)?'↓':'↑').join('').replace(/ +/g,'  ').trim():''; // D DU UDU as ↓ ↓↑ ↑↓↑: a gap where the hand misses
const rowName=n=>n.replace(/^8ths, (.)/,(m,c)=>c.toUpperCase()); // in the Strum row, the 8ths patterns go by their accents
const STRUM_ROW=()=>[...RPAT_LIST.filter(([v])=>RPAT_DEF.includes(v)).map(([v,n])=>[v,rowName(n)]),['boom','Boom-chuck']];
// Every exercise is a setup of the one builder. The six starting points keep their names, and each counts its ✓ over the
// chips of its own rows; the setups you save yourself live under Yours.
const BUILD_DEF={tstr:'gbe',tinv:'close',tplay:'once',prog:'one',chord:0,plan:'line',sbg:'',pick:'arp',pattern:'updown',tech:'any',over:'through',where:'focus',sub:2,goal:80};
const EXS=[
  {id:'box',name:'Box patterns',grp:'Starting points',unit:'patterns',
    rows:[{k:'pattern',name:'Line',all:pats(LINE_PATS)}],def:{prog:'one',plan:'line',pattern:'thirds',goal:80}},
  {id:'tones',name:'Chord tones',grp:'Starting points',unit:'patterns',
    rows:[{k:'pattern',name:'Chord tones',all:pats(TONE_PATS)}],def:{prog:'pop',plan:'tones',pattern:'arp',sev:false,goal:70}},
  {id:'tech',name:'Picking technique',grp:'Starting points',unit:'techniques',
    rows:[{k:'tech',name:'Technique',all:()=>TECH_CH.slice(1)}],def:{prog:'one',plan:'line',pattern:'updown',tech:'altpick',goal:100}},
  {id:'home',name:'Home chord',grp:'Starting points',unit:'shapes',
    rows:[{k:'pos',name:'Shapes, one per pass',all:()=>cur.pos.map(p=>[String(p.lo),p.shape?`${p.shape} shape`:`Frets ${p.lo}–${p.hi}`])}],def:{prog:'one',plan:'both',rpat:'quarters',where:'cycle',goal:80}},
  {id:'prog',name:'Progressions',grp:'Starting points',unit:'choices',
    rows:[{k:'prog',name:'Over',all:()=>PROGS.map(p=>[p[0],p[1]])},
      {k:'plan',name:'Play',all:()=>PLAY_CH},
      {k:'rpat',name:'Strum',all:STRUM_ROW},
      {k:'pick',name:'Pick',all:()=>PICK_CH}],
    def:{prog:'pop',plan:'both',rpat:'backbeat',sev:false,goal:80}},
  {id:'songs',name:'Your songs',grp:'Starting points',unit:'songs',
    rows:[{k:'song',name:'Song',all:()=>songSteps().map(({id,s})=>[id,s.name])}],def:{song:'',plan:'both'}},
  {id:'quiz',name:'Interval quiz',grp:'Ear',unit:'quizzes',
    rows:[{k:'quiz',name:'Quiz',all:()=>[['name','Name it'],['find','Find it']]}],def:{quiz:'name',goal:90}}];
const EX_BY=Object.fromEntries(EXS.map(E=>[E.id,E]));
const GPLOOP_EX={id:'gploop',name:'Song loop',grp:'',unit:'loops',rows:[],def:{from:60,to:85,step:5},loop:true}; // bars of a Guitar Pro file, faster after each clean stretch (the tutor makes these)
function userEx(id){ // a setup you saved: an exercise of its own, with one ✓ for the whole setup
  const u=/^u:/.test(id||'')&&LOG.exuser&&LOG.exuser[id.slice(2)]; if(!u||u.gone) return null;
  return {id,name:u.name,grp:'Yours',unit:'setups',rows:[],def:{...u.set},user:u};
}
const exOf=id=>EX_BY[id]||userEx(id)||(id==='gploop'?GPLOOP_EX:id==='tab'?TAB_EX:null);
const userExs=()=>Object.values(LOG.exuser||{}).filter(u=>!u.gone).sort((a,b)=>(a.created||0)-(b.created||0)).map(u=>exOf('u:'+u.id));
const isQuiz=E=>E.id==='quiz', pct=E=>isQuiz(E)?'%':'';
function fillSet(ex,set){ // an exercise's settings: the builder's, the exercise's, your saved defaults for it, then the session's own
  const E=exOf(ex), pref=E.user?{}:(LOG.exprefs[ex]||{}).set||{}, s={...BUILD_DEF,...E.def,key:null,pos:null,...pref,...(set||{})};
  if(TECH[s.pattern]){s.tech=s.pattern; s.pattern='updown';} // picking technique was a pattern before it was its own row
  delete s.chips; // which chips an exercise showed, from before every exercise showed them all
  return planFix(s);
}
const rowAll=r=>r.all().map(([v,l])=>[String(v),l]);
const rowChips=r=>rowAll(r);
const rowLabel=(r,v)=>(rowAll(r).find(x=>x[0]===String(v))||[v,r.k==='prog'?choiceProg(v):String(v)])[1];
const choiceProg=v=>{const M=mineProg(v), S=/^song:/.test(v||'')&&LOG.skills[v]; return M?M.name:S?S.name:String(v);}; // your own progression or a song's chords, by name, never its id
const listLabel=(list,v)=>(list.find(x=>String(x[0])===String(v))||[v,String(v)])[1];
// the choice that's playing now, read from Drill itself, so the ⚙ settings and the focus bar change it too
function exNow(E,k){
  if(k==='pattern') return D.pattern; if(k==='tech') return D.tech;
  if(k==='prog') return D.prog; if(k==='plan') return D.plan; if(k==='rpat') return D.sbg==='boom'?'boom':R.pat; if(k==='pick') return D.pick;
  if(k==='pos') return String(F.pos); if(k==='song') return D.prog;
  if(k==='quiz') return st.mode;
  return '';
}
const entryTech=e=>e.tech||(TECH[e.pattern]?e.pattern:'any'), entryPat=e=>TECH[e.pattern]?'updown':e.pattern;
function chipDone(E,k,v,goal,s){
  const es=LOG.sessions.flatMap(x=>x.entries);
  if(E.id==='quiz') return es.some(e=>e.skill==='iv'&&e.q===v&&e.asked>=20&&e.right*100>=goal*e.asked);
  if(E.id==='songs'){const sk=LOG.skills[v]; return !!sk&&!sk.gone&&stepState(songSetup(sk,v)).done;}
  const cl=es.filter(e=>e.clean>=goal), deep=e=>(e.sub||1)>=(s.sub||2);
  // a line pattern or technique counts in any key and box, over one chord or the changes
  if(k==='pattern') return cl.some(e=>entryPat(e)===v&&deep(e)&&(e.skill.startsWith('box:')||isLinePlan(e.plan)));
  if(k==='tech') return cl.some(e=>entryTech(e)===v&&deep(e));
  const P=e=>e.skill.split(':'); // prog:key:fam:mode:box:progression:plan:strum
  if(k==='pos') return cl.some(e=>{const p=P(e); return p[0]==='prog'&&p[1]===String(cur.key)&&p[2]===F.fam&&p[3]===String(F.mode)&&(p[4]===v||p[4]==='c'&&(e.shapes||[]).map(String).includes(v))&&p[5]==='one';});
  // a progression, a way to play each chord, a strum or a pick counts in any key and box, with any of the other choices
  return cl.some(e=>{const p=P(e); if(p[0]!=='prog'||!PROG_BY[p[5]]) return false; const x=skillPlay(p);
    return k==='prog'?p[5]===v:k==='plan'?x.plan===v:k==='rpat'?x.strum===v:k==='pick'?x.pick===v:false;});
}
function setupRun(s,e){ // is this logged run a run of setup s, in any key and box
    const p=e.skill.split(':');
    if(isLinePlan(s.plan)&&s.prog==='one') return p[0]==='box'&&entryPat(e)===s.pattern&&entryTech(e)===(s.tech||'any')&&(e.sub||1)>=(s.sub||2);
    const pid=s.prog==='one'&&+s.chord?'one-'+s.chord:s.prog;
    if(p[0]!=='prog'||p[5]!==pid) return false; if(isLinePlan(s.plan)) return p[6]===s.plan&&p[7]===lineId(s);
    const x=skillPlay(p); return x.plan===s.plan&&(!strums(s)||x.strum===(s.sbg==='boom'?'boom':s.rpat))&&(!picks(s)||x.pick===s.pick);
}
function stepProgress(E,s){ // where one exercise step stands, for its header and the session list: {done, frac (0-1), text}
  // a Drill step is the setup it plays (any key and box): best clean tempo against the goal, else the last result.
  // A song loop or tab: its speed against the top. The interval quiz: its best score. Your songs: how many are clean.
  if(E.loop) return {done:(s.now||s.from)>=s.to,frac:Math.min(1,(s.now||s.from)/s.to),text:(s.now||s.from)>=s.to?`✓ at ${s.to}%, the top speed`:`at ${s.now||s.from}% of ${s.to}%`};
  if(E.id==='songs'){const p=exProgress(E,s); return {done:p.m>0&&p.n===p.m,frac:p.m?p.n/p.m:0,text:p.m?`${p.n} of ${p.m} songs clean`:'No songs yet'};}
  const es=LOG.sessions.flatMap(x=>x.entries);
  if(isQuiz(E)){const q=es.filter(e=>e.skill==='iv'&&e.q===s.quiz&&e.asked>=20), b=Math.max(0,...q.map(e=>Math.round(e.right*100/e.asked)));
    return {done:b>=s.goal,frac:Math.min(1,b/s.goal),text:!q.length?'Not played yet':b>=s.goal?`✓ ${b}% right`:`best ${b}% of ${s.goal}%`};}
  const mine=es.filter(e=>e.bpm&&setupRun(s,e)).sort((a,b)=>a.t-b.t), best=Math.max(0,...mine.map(e=>e.clean||0)), last=mine[mine.length-1];
  const lastTx=last?`last ${RESULT_WORD[gradeOf(last)]||'run'} at ${last.bpm[1]} bpm`:'';
  return {done:best>=s.goal,frac:Math.min(1,best/s.goal),text:!last?'Not played yet':best>=s.goal?`✓ clean at ${best} bpm`:best?`best clean ${best} of ${s.goal} bpm`:lastTx};
}
function exProgress(E,s){ // how much of a library exercise's chips are ✓ (for Your songs and the tutor's overview); one step's own progress is stepProgress
  let n=0,m=0; E.rows.forEach(r=>rowAll(r).forEach(([v])=>{m++; if(chipDone(E,r.k,v,s.goal,s)) n++;}));
  return {n,m};
}
