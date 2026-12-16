// ---- the builder's three steps. b: {root,suf,spot,fr} (the chord being built); ui: {step,mode}; o.id names its folds; o.big: step 1 uses the big neck ----
const cbFolds=id=>(saved.cbFold=saved.cbFold||{})[id]||(saved.cbFold[id]={});
const CB_STEP_TIP=['<b>Root</b>: where the chord’s root sits, on the 6th, 5th or 4th string. It’s the lowest note.','<b>Chord</b>: the chords on this root that fit in this spot.','<b>Voicing</b>: the ways to play the chord with its root in this spot.'];
function cbTip(root,suf,n){const ch=cbCh(root,suf); return `<b>${ch.name}</b> (${ch.roman}): ${formulaText(ch)}. ${n} voicing${n>1?'s':''} here.`;}
function cbHTML(b,ui,o){
  const fold=cbFolds(o.id), rn=(r,s)=>esc(cbCh(r,s).roman), tap=wide?'Click':'Tap', R=esc(cbSp(b.root));
  const isOn=v=>!!b.fr&&v.fr.join()===b.fr.join();
  const steps=[[1,'Root',b.spot?cbSpotName(b.spot):'not picked',!!b.spot],[2,'Chord',b.spot?esc(cbName(b.root,b.suf)):'—',!!b.fr],[3,'Voicing',b.fr?cbFt(b.fr):'—',!!b.fr]]
    .map(([n,l,v,done],i)=>`${i?'<span class="cb-sep" aria-hidden="true">›</span>':''}<button class="cb-step${ui.step===n?' on':''}${done?' done':''}" data-cb="step" data-n="${n}" data-tip="${esc(CB_STEP_TIP[n-1])}" aria-current="${ui.step===n?'step':'false'}"><span class="n">${done?'✓':n}</span><b>${l}</b><small>${v}</small></button>`).join('');
  const roots=Array.from({length:12},(_,i)=>(cur.key+i)%12).sort((x,y)=>x-y).map(p=>`<option value="${p}"${p===b.root?' selected':''}>${esc(cbSp(p))}</option>`).join('');
  const hint1=o.big?(ui.step===1?(o.on?`${tap} a gold ring on the neck above, or pick from the list.`:`Pick from the list, or ${tap.toLowerCase()} Root to ring its spots on the neck.`):'Click Root above to see the root spots on the neck again.'):(ui.step===1?`${tap} a gold ring on the neck, or pick from the list.`:'The shaded frets are where the voicing sits.');
  const p1=`<div class="cb-panel"><div class="cb-ph"><h3>1 · Where the ${R} root sits</h3><label class="cb-root"><span class="blab">Root</span><select class="cb-rootsel" aria-label="Root" data-tip="<b>Root</b>: the note the chord is built on. Its spots on the 6th, 5th and 4th strings are listed below.">${roots}</select></label><span class="hint">${hint1}</span></div>
    ${o.big?'':`<div class="cb-neck">${cbNeckSVG(b,ui.step)}</div>`}
    <div class="cb-rlist" role="group" aria-label="Root spots">${cbSpots(b.root).map(sp=>`<button class="chip" data-cb="spot" data-s="${sp.s}" data-f="${sp.f}" data-tip="${esc(`<b>${cbSpotName(sp)}</b>: build the chord with its root here, as the lowest note.`)}" aria-pressed="${!!(b.spot&&b.spot.s===sp.s&&b.spot.f===sp.f)}">${cbSpotName(sp)}</button>`).join('')}</div></div>`;
  const drawer=(p,head,short,peek,hint,body,on)=>`<div class="cb-panel cb-drawer${fold[p]?' shut':''}${on?'':' off'}"><div class="cb-dh"><button class="cb-fold" data-cb="fold" data-p="${p}" data-tip="Open or close this step. Closed, it shows its choices in one line." aria-expanded="${!fold[p]}"><span class="cb-chev" aria-hidden="true"></span><h3>${head}</h3><h3 class="short">${short}</h3></button><div class="cb-peek" role="group">${peek}</div>${hint}</div><div class="cb-dbody"><div class="cb-dinner">${body}</div></div></div>`;
  let p2, p3;
  if(!b.spot) p2=drawer('p2','2 · Chords on this root','2 · Chord','<p class="cb-none">Pick where the root sits first.</p>','','<p class="cb-none">Pick where the root sits first.</p>',false);
  else{
    const have=CB_TYPES.map(([suf])=>({suf,V:cbVoicings(b.root,suf,b.spot.s,b.spot.f)})).filter(c=>c.V.length);
    const pills=have.map(c=>{const on=c.suf===b.suf&&!!b.fr; return `<button class="chip" data-cb="suf" data-suf="${esc(c.suf)}" data-tip="${esc(cbTip(b.root,c.suf,c.V.length))}" aria-pressed="${on}">${on?'✓ ':''}${esc(cbName(b.root,c.suf))}</button>`;}).join('');
    const cards=have.map(c=>`<button class="cb-cc" data-cb="suf" data-suf="${esc(c.suf)}" data-tip="${esc(cbTip(b.root,c.suf,c.V.length))}" aria-pressed="${c.suf===b.suf&&!!b.fr}"><b>${esc(cbName(b.root,c.suf))}</b><span class="cb-rn">${rn(b.root,c.suf)}</span>${cbBox(c.V[0].fr,b.root,c.suf,ui.mode)}<small>${c.V.length} voicing${c.V.length>1?'s':''}</small></button>`).join('');
    p2=drawer('p2',`2 · ${R} chords with the root on the ${cbSpotName(b.spot)}`,'2 · Chord',pills,`<span class="hint">${have.length} of ${CB_TYPES.length} chord types fit here</span>`,
      `<div class="cb-car"><button class="cb-arr" data-cb="scroll" data-dir="-1" aria-label="Scroll left" data-tip="Back to the first chords.">‹</button><div class="cb-track">${cards}</div><button class="cb-arr" data-cb="scroll" data-dir="1" aria-label="Scroll right" data-tip="More chords on this root.">›</button></div>`,true);
  }
  const labs=`<span class="hint cb-labs">Labels in the dots: <button class="chip" data-cb="mode" data-v="fing" data-tip="Number each dot with the finger that frets it: 1 index to 4 pinky." aria-pressed="${ui.mode!=='deg'}">Fingers</button> <button class="chip" data-cb="mode" data-v="deg" data-tip="Label each dot with its degree in the chord: R, 3, 5 and so on." aria-pressed="${ui.mode==='deg'}">Degrees</button></span>`;
  if(!b.fr){const why=b.spot?`No ${esc(cbName(b.root,b.suf))} shape fits with the root here. Pick another chord.`:'Pick a root spot and a chord first.';
    p3=drawer('p3','3 · Voicings in this spot','3 · Voicing',`<p class="cb-none">${why}</p>`,labs,`<p class="cb-none">${why}</p>`,false);}
  else{
    const V=b.spot?cbVoicings(b.root,b.suf,b.spot.s,b.spot.f):[], mine=!V.some(isOn), ch=cbCh(b.root,b.suf), iv=cbIv(b.suf);
    const own={fr:b.fr,fg:cbFing(b.fr),snd:b.fr.filter(f=>f!=null).length,inner:0,miss:0}, L=mine?[own,...V]:V;
    const pills=L.map((v,i)=>{const on=isOn(v); return `<button class="chip" data-cb="v" data-i="${i}" data-tip="${esc(`<b>${cbFt(v.fr)}</b>: ${v===own?'the voicing you had':cbDescribe(v)}. Frets from ${tunLH()}.`)}" aria-pressed="${on}">${on?'✓ ':''}<code>${cbFt(v.fr)}</code>${on?`<small>${v===own?'the one you had':cbDescribe(v)}</small>`:''}</button>`;}).join('');
    const cards=L.map((v,i)=>`<button class="cb-vc" data-cb="v" data-i="${i}" data-tip="${esc(`<b>${cbFt(v.fr)}</b>: ${v===own?'the voicing you had':cbDescribe(v)}. Frets from ${tunLH()}.`)}" aria-pressed="${isOn(v)}">${cbBox(v.fr,b.root,b.suf,ui.mode)}<code>${cbFt(v.fr)}</code><small>${v===own?'The voicing you had':cbDescribe(v)}</small></button>`).join('');
    const tones=iv.map(x=>{const p=(b.root+x)%12, inV=b.fr.some((f,s)=>f!=null&&pc(s,f)===p), d=chordIv(ch,x); return `<span class="cb-tone" style="--c:${COL[x]}${inV?'':';opacity:.45'}"><b>${esc(cbSp(p))}</b><small>${x?d[0]:'root'}${inV?'':' (left out)'}</small></span>`;}).join('');
    p3=drawer('p3',`3 · ${esc(ch.name)} voicings${b.spot?` with the root on the ${cbSpotName(b.spot)}`:''}`,'3 · Voicing',pills,labs,
      `<div class="cb-vs">${cards}</div><div class="cb-res"><span class="cb-nm">${esc(ch.name)}</span><span class="cb-rn big">${esc(ch.roman)}</span><div class="cb-tones">${tones}</div><button class="btn primary cb-hear" data-cb="hear" data-tip="Hear the chord, strummed low to high.">▶ Hear it</button></div>`,true);
  }
  return `<div class="cb" data-cbid="${o.id}"><div class="cb-steps">${steps}</div>${p1}${p2}${p3}</div>`;
}
function cbAct(el,b,ui,o){ // a click in the builder: returns true when it changed something to redraw
  const k=el.dataset.cb, hear=fr=>{if(fr&&saved.sound) hearFrets(fr);};
  if(k==='step'){ui.step=+el.dataset.n; if(ui.step>1){cbFolds(o.id)['p'+ui.step]=false; save();} return true;}
  if(k==='fold'){const f=cbFolds(o.id); f[el.dataset.p]=!f[el.dataset.p]; save(); return true;}
  if(k==='mode'){ui.mode=el.dataset.v; return true;}
  if(k==='scroll'){const t=el.parentElement.querySelector('.cb-track'); if(t) t.scrollLeft+=+el.dataset.dir*400; return false;}
  if(k==='hear'){if(b.fr) hearFrets(b.fr); return false;}
  if(k==='spot'){b.spot={s:+el.dataset.s,f:+el.dataset.f}; const V=cbVoicings(b.root,b.suf,b.spot.s,b.spot.f); b.fr=V[0]?V[0].fr.slice():null; ui.step=2; hear(b.fr); return true;}
  if(k==='suf'){b.suf=el.dataset.suf; const V=b.spot?cbVoicings(b.root,b.suf,b.spot.s,b.spot.f):[]; b.fr=V[0]?V[0].fr.slice():null; ui.step=3; hear(b.fr); return true;}
  if(k==='v'){const V=b.spot?cbVoicings(b.root,b.suf,b.spot.s,b.spot.f):[], mine=b.fr&&!V.some(v=>v.fr.join()===b.fr.join()), L=mine?[{fr:b.fr},...V]:V, v=L[+el.dataset.i];
    if(v){b.fr=v.fr.slice(); ui.step=3; hear(b.fr);} return true;}
  return false;
}
function cbRedraw(host,draw){ // redraw, keeping the strips where they were scrolled and the focus on the same control
  const box=host.querySelector('.cb'), sc=box?[...box.querySelectorAll('.cb-track,.cb-peek,.cb-neck')].map(x=>x.scrollLeft):[];
  const a=document.activeElement, key=a&&box&&box.contains(a)&&a.dataset&&a.dataset.cb?['cb','n','p','suf','i','s','f','v','dir'].map(k=>a.dataset[k]??'').join('|'):null;
  draw();
  const nb=host.querySelector('.cb'); if(!nb) return;
  [...nb.querySelectorAll('.cb-track,.cb-peek,.cb-neck')].forEach((x,i)=>{if(sc[i]!=null) x.scrollLeft=sc[i];});
  if(key){const m=[...nb.querySelectorAll('[data-cb]')].find(x=>['cb','n','p','suf','i','s','f','v','dir'].map(k=>x.dataset[k]??'').join('|')===key); if(m) m.focus({preventScroll:true});}
}

