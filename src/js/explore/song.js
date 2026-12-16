// ---------- explore a song ----------
// In Song mode, Explore explains the song: what key it's in, what each chord does there, and what to play over it.
const MODE_COLOR={Dorian:[9,'6'],Phrygian:[1,'♭2'],Lydian:[6,'♯4'],Mixolydian:[10,'♭7'],Aeolian:[8,'♭6'],Locrian:[6,'♭5']}; // the note that gives each mode its sound
function exSong(){
  if(st.mode!=='explore') return null;
  const fs=focusSong(); if(!fs) return null;
  const sk=fs.sk, parts=songParts(sk).map(p=>({name:p.name,chords:parseChords(p.text).chords}));
  if(!parts.some(p=>p.chords.length)&&sk.chords&&sk.chords.length) parts.splice(0,parts.length,{name:'Chords',chords:sk.chords});
  const seq=parts.flatMap(p=>p.chords), names=[...new Set(seq)];
  // a part in a key of its own (a key change fretmap found in the song's file): its chords are numbered in that key
  const mk=(k,m)=>({key:k,minor:m,sp:songSpell({...sk,key:k,minor:m}),scale:m?[0,2,3,5,7,8,10]:MAJ,kname:songKey({...sk,key:k,minor:m})}), k0=mk(sk.key??0,!!sk.minor);
  const kd=sk.gp&&sk.gp.kd&&kdK(sk.gp.kd); parts.forEach(p=>{const x=kd&&kd.secs.find(y=>y.name===p.name); p.k=x&&(x.key!==k0.key||x.minor!==k0.minor)?mk(x.key,x.minor):null;});
  const kOf=n=>{const ks=parts.filter(p=>p.chords.includes(n)).map(p=>p.k); return ks.length&&ks.every(k=>k&&k.key===ks[0].key&&k.minor===ks[0].minor)?ks[0]:k0;}; // only where every use of the chord is in that key
  const sel=names.includes(st.exName)?st.exName:names[0]||null, K=sel?kOf(sel):k0, key=K.key, minor=K.minor, scale=K.scale;
  const c=sel?chordIn(sel,key,letterOf(K.sp(key))):null;
  // the notes to play over the chosen chord: the key, with each chord note from outside it replacing the key's note
  // of the same letter (E in A minor turns G into G♯; B♭ in C turns B into B♭)
  const sp=K.sp, cs=c?chordSpell(c):null, kl=letterOf(sp(key));
  let over=[...scale]; const swaps=[];
  if(c) cs.forEach(x=>{
    const t=(x.p-key+12)%12; if(over.includes(t)) return;
    const y=scale[(letterOf(x.name)-kl+7)%7];
    if(!c.tones.includes(y)){over=over.filter(z=>z!==y); swaps.push([t,y]);}
    over.push(t);
  });
  return {id:fs.id,sk,key,minor,parts,seq,names,scale,sel,c,cs,sp,over,swaps,k0,kOf,kname:K.kname,inSec:K!==k0?parts.filter(p=>p.k&&p.chords.includes(sel)).map(p=>p.name):null};
}
function labIn(iv,S){ // a degree's name in a scale: in a 7-note scale each note takes the next letter, so sharps where it calls for them
  const h=x=>S.has(x);
  if(S.size===7&&h(iv)){
    const i=[...S].sort((a,b)=>a-b).indexOf(iv), y=degSym(iv,i+1);
    if(Math.abs(((iv-MAJ[i])%12+18)%12-6)<=2) return y===IV[iv][0]?IV[iv]:[y,IV_ALT[y]||IV[iv][1]];
  }
  if(iv===6&&!h(5)&&(h(7)||!h(3))) return ['♯4','augmented 4th'];
  if(iv===8&&!h(7)&&h(9)) return ['♯5','augmented 5th'];
  if(iv===3&&h(4)&&!h(2)) return ['♯2','augmented 2nd'];
  return IV[iv];
}
function exOverRel(E){return new Set(E.over.map(t=>(t+E.key-E.c.root+24)%12));}
function exOverMode(E){ // name the notes over an outside chord as a mode of its root, when they make one
  const R=[...exOverRel(E)].sort((a,b)=>a-b).join();
  for(const f of ['major','harm','mel']) for(let i=0;i<7;i++) if(steps7(f,i).join()===R) return FAMS[f].modes[i][0].replace(/ \(.*\)/,'');
  return null;
}
function exNote(E,p){const x=E.cs&&E.cs.find(y=>y.p===p); return x?x.name:E.sp(p);} // chord notes spelled from the chord, the rest from the key
function exDeg(E,p){ // a note's degree name counted from the chosen chord: from its formula when it's a chord note
  const r=(p-E.c.root+12)%12, x=E.cs.find(y=>y.p===p);
  if(!x) return labIn(r,exOverRel(E));
  return x.sym==='R'?IV[0]:[x.sym,x.sym===IV[r][0]?IV[r][1]:IV_ALT[x.sym]||IV[r][1]];
}
function exVoicing(E,n){const own=E.sk.voicings&&E.sk.voicings[n]; return (own&&parseFrets(own))||autoVoicing(n,E.key);}
function exInKey(E,c){return c.tones.every(t=>E.scale.includes(t));}
function exRole(E,c){ // what the chord does in the song's key
  const d=(c.root-E.key+12)%12, home=E.sp(E.key)+(E.minor?'m':''), hm=c.rel.includes(3)&&!c.rel.includes(4);
  if(exInKey(E,c)){
    const sh=c.tones.filter(t=>[0,E.minor?3:4,7].includes(t)).map(t=>E.sp((E.key+t)%12)); // the notes it has in common with the home chord
    const shares=`it shares ${['no notes','one note','two notes','three notes'][sh.length]} with ${home}${sh.length?` (${sh.length>1?sh.slice(0,-1).join(', ')+' and '+sh[sh.length-1]:sh[0]})`:''}`;
    const M={0:'Home. The song rests here, and lines feel finished when they land on its root.',
      2:'Moves away from home, and usually sets up the V chord.',4:`A soft stand-in for home: ${shares}.`,
      5:'Moves away from home: a lift that wants to come back.',7:`The tension chord. It pulls back home to ${home}.`,
      9:`Home's minor cousin: ${shares}, with a sadder sound.`,11:`Tense and unstable. It pulls hard to ${home}.`};
    const m={0:M[0],2:'Tense and unstable. It usually leads to the v or V chord.',3:`The relative major: brighter, and ${shares}.`,
      5:'Moves away from home, darker.',7:`Leans back toward home, ${home}, more gently than a major V.`,
      8:`A lift away from home, and ${shares}.`,10:`One step below home. It rocks back to ${home}.`};
    return (E.minor?m:M)[d];
  }
  const par=E.minor?MAJ:[0,2,3,5,7,8,10];
  if(E.minor&&d===7&&!hm) return `The major V, borrowed from harmonic minor. Its raised note, ${E.sp((E.key+11)%12)}, pulls hard to ${home}.`;
  if(c.tones.every(t=>par.includes(t))) return `Borrowed from ${E.sp(E.key)} ${E.minor?'major':'minor'}, the key with the same root. A common way to add color.`;
  // a secondary dominant is a major triad or dominant 7th (no major 7th) a 5th above a major or minor chord of the key,
  // spelled a 4th up from its root letter: D7 in C is the V of G, but G♭ (whose target would be C♭) is not
  const core=c.rel.slice(0,c.core??c.rel.length), has=x=>core.includes(x), tgt=(d+5)%12;
  const dom=has(4)&&has(7)&&!has(11)&&(has(10)||core.length===3), tn=nm(letterOf(c.name)+3,(c.root+5)%12);
  if(dom&&tgt!==0&&E.scale.includes(tgt)&&E.scale.includes((tgt+7)%12)&&tn===E.sp((E.key+tgt)%12)) return `A secondary dominant: the V of ${tn}, so it pulls toward that chord.`;
  return 'From outside the key. It adds a color the key on its own doesn\'t have.';
}
function exCard(E,side=false){ // side: the card beside the neck on a desktop, with the head every card has and the note you clicked
  const c=E.c, sel=E.sel, key=E.key, kname=E.kname, cn=rootName(c), N=p=>exNote(E,p);
  const pcs=c.rel.map(r=>(c.root+r)%12), outs=c.tones.filter(t=>!E.scale.includes(t));
  const notes=E.cs.map((x,k)=>`<span class="exn${E.scale.includes(c.tones[k])?'':' outk'}" style="--c:${x.sym==='R'?'var(--gold)':COL[c.rel[k]]}"><b>${x.name}</b><small>${x.sym} of ${esc(cn)} · ${E.scale.includes(c.tones[k])?labIn(c.tones[k],new Set(E.scale))[0]+' in key':'outside the key'}</small></span>`).join('');
  let over;
  if(!outs.length){
    const deg=E.scale.indexOf((c.root-key+12)%12), mode=FAMS.major.modes[((E.minor?5:0)+deg)%7][0].replace(/ \(.*\)/,''), col=MODE_COLOR[mode];
    over=`Over it, play the ${kname} scale as usual. Starting from ${cn} it's ${term('mode',cn+' '+mode)}`
      +(col?`, and its ${col[1]} (${E.sp((c.root+col[0])%12)}) is the note that gives that sound.`:'.')
      +` Land on ${pcs.map(N).join(', ')} when the chord changes.`;
  }else{
    const sw=outs.map(t=>{const p=(key+t)%12, w=E.swaps.find(x=>x[0]===t); return w?`${N(p)} instead of ${E.sp((key+w[1])%12)}`:N(p);}), m=exOverMode(E);
    over=`${outs.length===1?'One of its notes is':'Some of its notes are'} outside ${kname}. While it rings, play ${sw.join(' and ')}, and keep the rest of the key`
      +(m?`. That makes ${term('mode',cn+' '+m)}, shown in pearl on the neck.`:'. The pearl dots on the neck show the result.')
      +` Its own notes, ${pcs.map(N).join(', ')}, are the safest landing spots.`;
  }
  const at=E.seq.indexOf(sel), nx=E.seq.slice(at+1).find(n=>n!==sel)||E.seq.find(n=>n!==sel);
  let next='';
  if(nx){
    const C2=chordIn(nx,key,letterOf(E.sp(key))), ns=chordSpell(C2), npcs=ns.map(x=>x.p), keep=pcs.filter(p=>npcs.includes(p)), N2=p=>ns.find(x=>x.p===p).name;
    const moves=pcs.filter(p=>!npcs.includes(p)).map(p=>{let b=null; npcs.forEach(q=>{const dd=((q-p+18)%12)-6; if(!b||Math.abs(dd)<Math.abs(b.d)) b={q,d:dd};}); return b&&Math.abs(b.d)<=2?`${N(p)} to ${N2(b.q)}`:null;}).filter(Boolean);
    next=`<p>Next comes <b>${esc(nx)}</b> (${esc(C2.roman)}). ${keep.length?`They share ${keep.map(N).join(' and ')}, so ${keep.length>1?'those notes':'that note'} can ring across the change`:'They share no notes'}${moves.length?`, and ${moves.join(', ')} ${moves.length>1?'are':'is'} a step away`:''}.</p>`;
  }
  const f=(st.lkFv&&fingPick(c,key))||exVoicing(E,sel), EF=saved.lkFing&&saved.lkFlab; // a shape clicked in the Fingerings row is the one you play
  const from=saved.exlab==='notes'?'':saved.exlab==='key'?`, counted from ${E.sp(key)}`:`, counted from ${cn}`;
  const legend=`<p class="hint">On the neck: colored dots are its notes and pearl dots are the other notes to play over it${from}.${outs.length?' A dashed edge marks a note from outside the key.':''} ${EF?'The shape you play shows which finger frets each note, 1 index to 4 pinky, with its barre; the rest of the chord fades behind it.':'Gold rings are the shape you play.'}</p>`;
  const t=st.exTap, tapped=t==null?`<p class="hint vc-tap">${tapWord()} a note on the neck to see what it is here.</p>`
    :`<p class="xn-pent"><b>${exNote(E,t)}</b> is the ${exDeg(E,t)[1]} of ${esc(sel)}${c.rel.includes((t-c.root+12)%12)?', one of its notes':''}, and ${E.scale.includes((t-E.key+12)%12)?`the ${labIn((t-E.key+12)%12,new Set(E.scale))[1]} of ${kname}`:`outside ${kname}`}.</p>`;
  if(side) return `<div class="xnote ex-side"><div class="vc-head"><b>${esc(sel)}</b><span class="rn">${esc(c.roman)}</span><span>in ${kname} · ${esc(E.sk.name)}</span></div>
    ${E.inSec?`<p class="hint">Played only in ${esc(E.inSec.join(', '))}, where the song changes key to ${kname}, so its numeral counts from there.</p>`:''}${outs.length?'<p class="ex-tag out">Outside the key</p>':''}<p>${exRole(E,c)}${c.bass!==undefined?` ${N(c.bass)} is its lowest note: ${c.rel.slice(0,c.core).includes((c.bass-c.root+12)%12)?`the chord's own ${exDeg(E,c.bass)[1]}, moved to the bottom`:'an extra note under the chord'}.`:''}</p>
    <div class="exns">${notes}</div><p>${over}</p>${next}
    <div class="row ex-play">${f?`<code>${fretText(f)}</code><button class="chip" data-act="exhear">Hear it</button>`:''}</div>${tapped}${fold('vdots','What the neck shows',legend)}</div>`;
  return `<div class="ex-card"><div class="ex-head"><b class="ex-name">${esc(sel)}</b><span class="rn">${esc(c.roman)}</span><span class="ex-tag${outs.length?' out':''}">${outs.length?'Outside the key':'In the key'}</span></div>
    ${E.inSec?`<p class="hint">Played only in ${esc(E.inSec.join(', '))}, where the song changes key to ${kname}, so its numeral counts from there.</p>`:''}<p>${exRole(E,c)}${c.bass!==undefined?` ${N(c.bass)} is its lowest note: ${c.rel.slice(0,c.core).includes((c.bass-c.root+12)%12)?`the chord's own ${exDeg(E,c.bass)[1]}, moved to the bottom`:'an extra note under the chord'}.`:''}</p><div class="exns">${notes}</div><p>${over}</p>${next}
    <div class="row ex-play">${f?`<code>${fretText(f)}</code><button class="btn" data-act="exhear">Hear it</button>`:''}</div>${legend}</div>`;
}
function exploreSongHTML(E){
  const sk=E.sk, K0=E.k0, key=K0.key, kname=songKey(sk);
  if(!E.names.length) return `<p class="hint">${esc(sk.name)} has no chords yet. Add them in the Songs tab, and Explore will show what each one does in ${kname} and what to play over it.</p><div class="actions"><button class="btn" data-act="songopen" data-id="${esc(E.id)}">Open in Songs</button></div>`;
  const pent=(K0.minor?[0,3,5,7,10]:[0,2,4,7,9]).map(x=>K0.sp((key+x)%12)).join(' '), rel=K0.sp((key+(K0.minor?3:9))%12);
  const homeC=E.names.find(n=>chordIn(n,key,letterOf(K0.sp(key))).roman.replace(/[^IViv♭♯]/g,'')===(K0.minor?'i':'I'));
  const cp=sk.capo?`<p class="ex-sum">Played with a capo on fret ${sk.capo}: everything here is in the shapes you play, in ${kname}. It sounds ${sk.capo} half step${sk.capo>1?'s':''} higher, in ${songKey({key:(key+sk.capo)%12,minor:K0.minor})}.</p>`:'';
  const moves=E.parts.filter(p=>p.k&&p.chords.length).map(p=>`${esc(p.name)} changes key to ${p.k.kname}`);
  const sum=`${cp}<p class="ex-sum"><b>${esc(sk.name)}</b> is in <b>${kname}</b>${homeC?`, so ${esc(homeC)} is home`:''}. Over the whole song, play ${kname} pentatonic (${pent}): the same notes as ${rel} ${K0.minor?'major':'minor'} pentatonic${K0.minor?'':', so your minor pentatonic shapes work with '+rel+' as the root'}.${moves.length?` ${moves.join('; ')}: its chords are numbered in that key.`:''}</p>`;
  const cIn=(n,k)=>chordIn(n,k.key,letterOf(k.sp(k.key))), outOf=(c,k)=>!c.tones.every(t=>k.scale.includes(t)); // a chord in the key it's played in
  const chips=E.names.map(n=>{const k=E.kOf(n), c=cIn(n,k), out=outOf(c,k);
    return wide?`<button class="cchip ex-ch ctile${out?' outk':''}" data-act="exch" data-n="${esc(n)}" aria-pressed="${n===E.sel}">${ctileHTML(c,n,exVoicing(E,n),esc(c.roman),out?'<small class="ct-out">Outside the key</small>':'')}</button>`
      :`<button class="cchip ex-ch${out?' outk':''}" data-act="exch" data-n="${esc(n)}" aria-pressed="${n===E.sel}"><b>${esc(n)}</b><small>${esc(c.roman)}${out?' · outside':''}</small></button>`;}).join('');
  const parts=E.parts.filter(p=>p.chords.length).map(p=>`<div class="ex-part"><span class="seglab">${esc(p.name)}</span>${p.k?`<span class="ex-kc">Key change: ${p.k.kname}</span>`:''}<div class="sh-bars ex-bars">${p.chords.map(n=>`<button class="bar" data-act="exch" data-n="${esc(n)}" aria-pressed="${n===E.sel}"><span class="nm">${esc(n)}</span><span class="rn">${esc(cIn(n,p.k||K0).roman)}</span></button>`).join('')}</div></div>`).join('');
  const fs=saved.lkFing&&E.c;
  return `<div class="toolbar"><div class="tl">${seg('Labels','exlab',[['chord','From the chord'],['key','From the key'],['notes','Notes'],['fing','Fingers']],saved.lkFing&&saved.lkFlab?'fing':saved.exlab||'chord')}</div></div>
    <div class="ex-song">${sum}${wide?`<div class="xch"><div class="xch-top"><b>Chords in ${esc(sk.name)}</b></div><div class="cchips ctiles">${chips}</div><p class="hint">Click a chord to hear it and see what it does; the card beside the neck explains it.</p>${exFingHTML(E)}</div>`
      :`<div class="cchips">${chips}</div>${exFingHTML(E)}${exCard(E)}`}<div class="ex-parts">${parts}</div></div>`;
}
function saveParts(id,parts){
  const sk=LOG.skills[id]; if(!sk) return;
  const chords=parts.flatMap(p=>parseChords(p.text).chords);
  const patch={parts:parts.map(p=>({name:String(p.name||'Part').trim().slice(0,40)||'Part',text:String(p.text||'').trim().slice(0,1200),...(p.strum?{strum:p.strum}:{})}))};
  if(chords.length){
    if(!sk.chords||!sk.chords.length){const f=parseChord(chords[0]); patch.key=f.root; patch.minor=f.rel.includes(3)&&!f.rel.includes(4);} // the key starts from the first chord
    patch.chords=chords; patch.chordText=patch.parts.map(p=>p.text).filter(Boolean).join(' | ').slice(0,400);
  }else{delete sk.chords; delete sk.chordText;}
  setSong(id,patch);
}
function songPat(sk){return patOf(sk.strum);}
function setSongStrum(id,strum,k=-1){
  const key=k>=0?`${id}#${k}`:id; writeStrum(key,strum);
  if(strumKey()===key){R.pat=strum.pat; if(strum.custom) R.custom={...strum.custom}; R.swing=!!strum.swing; save();} // Drill is playing this pattern
}
function setPartOwn(id,k,on){ // give a part its own strum pattern, starting from the song's, or go back to the song's
  writeStrum(`${id}#${k}`,on?{...(LOG.skills[id].strum||{pat:'faithful',swing:false})}:null);
  if(songNow()===id){syncStrum(true); save();}
}
function voicingChoices(name,key){
  // a few playable shapes up the neck, from the same search Drill uses for a box
  const c=chordIn(name,key), keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi}, out=[];
  Object.assign(cur,{chord:c,chordPcs:new Set(c.tones.map(t=>(key+t)%12))});
  for(const lo of [0,1,2,3,4,5,6,7,8,9,10]){
    Object.assign(cur,{lo,hi:lo+4}); let v=null; try{v=findVoicing();}catch(e){}
    if(v&&!out.some(o=>fretText(o.frets)===fretText(v.frets))){
      const fr=v.frets.filter(f=>f), low=fr.length?Math.min(...fr):0, open=v.frets.includes(0)&&low<=4;
      out.push({name:open?'Open position':`${/shape/.test(v.name)?v.name:'Shape'}, fret ${low}`,frets:v.frets});
    }
    if(out.length>=4) break;
  }
  Object.assign(cur,keep); return out;
}
function chordChips(sk,k,text){
  const key=sk.key??0, names=[...new Set(parseChords(text).chords)];
  return names.map(n=>{const own=sk.voicings&&sk.voicings[n], f=own?parseFrets(own):autoVoicing(n,key), on=!!(st.vpick&&st.vpick.n===n&&st.vpick.part===k);
    if(wide){const c=chordIn(n,key); return `<button class="cchip ctile${own?' own':''}" data-act="vpick" data-n="${esc(n)}" data-part="${k}" aria-pressed="${on}">${ctileHTML(c,n,f)}</button>`;}
    return `<button class="cchip${own?' own':''}" data-act="vpick" data-n="${esc(n)}" data-part="${k}" aria-pressed="${on}"><b>${esc(n)}</b><small>${f?fretText(f):'no shape'}</small></button>`;}).join('');
}
function vpickHTML(sk,n){
  const key=sk.key??0, c=chordIn(n,key), own=sk.voicings&&sk.voicings[n], ownF=own&&parseFrets(own), list=voicingChoices(n,key);
  if(ownF&&!list.some(v=>fretText(v.frets)===fretText(ownF))) list.push({name:'Yours',frets:ownF});
  const now_=ownF?fretText(ownF):(list[0]?fretText(list[0].frets):'');
  return `<div class="vpop" role="group" aria-label="Voicing for ${esc(n)}"><div class="vp-top"><b>${esc(n)} in this song</b>${own?`<button class="chip" data-act="vclear" data-n="${esc(n)}">Let Fretmap choose</button>`:''}</div>
    <div class="shapes">${list.map(v=>{const t=fretText(v.frets); return `<button class="shape" data-act="vset" data-n="${esc(n)}" data-f="${t}" aria-pressed="${t===now_}" aria-label="${esc(v.name)}, ${t}">${voiceSVG(v,c.root,c)}<code>${t}</code><span>${esc(t===fretText(ownF||[])?'Yours':v.name)}</span></button>`;}).join('')}</div>
    <div class="vp-type"><label class="seglab" for="vType">Or type</label><input id="vType" value="${own?esc(own):''}" placeholder="${now_||'x02220'}" autocomplete="off" spellcheck="false" aria-label="${esc(n)} voicing, ${esc(tunLH())}"><button class="btn" data-act="vtype" data-n="${esc(n)}">Use it</button><button class="btn" data-act="vhear" data-n="${esc(n)}">Hear it</button></div>
    <p class="hint" id="vMsg" role="status">Frets from ${tunLH()}. x mutes a string.</p></div>`;
}
function partGoHTML(id,sk,p,k){ // a part's practice control: Song (its Guitar Pro file) or Drill (its chords with the metronome); a song without a file has only Drill
  const drillTip=`Drill ${esc(p.name)}’s chords to the metronome, to get used to them: in this order, with its repeats and the shapes shown here, one down strum on each beat (quarter notes). Change the Strum row in Drill to play the song’s pattern.`;
  const drill=`data-act="songplay" data-id="${esc(id)}" data-part="${k}" data-how="drill"`;
  if(!sk.gp) return `<button class="chip sb-drill" ${drill} data-tip="${drillTip}">▶ Drill this part</button>`;
  const has=songPartFile(id), open=st.spm===k;
  const menu=open?`<div class="smenu sbmenu" role="menu" aria-label="Practice ${esc(p.name)}">
      <button class="mi" role="menuitem" data-act="songplay" data-id="${esc(id)}" data-part="${k}" data-how="song"${has?'':' disabled'} data-tip="${has?`Open the song’s Guitar Pro file on the note highway, looped on ${esc(p.name)}’s section. If the file has no section that matches this part, Drill plays its chords instead.`:`${esc(sk.gp.file)} isn’t in this browser. Add it again with Add the file… above.`}">Song</button>
      <button class="mi" role="menuitem" ${drill} data-tip="${drillTip}">Drill</button></div>`:'';
  return `<span class="sbp"><button class="chip sb-drill" data-act="spmenu" data-part="${k}" aria-haspopup="menu" aria-expanded="${open}" data-tip="Practice ${esc(p.name)}: Song plays it on the Guitar Pro file, Drill practices its chords with the metronome.">▶ Practice this part ▾</button>${menu}</span>`;
}
function songKeyLine(id,sk){ // what fretmap worked out from the song's file, and the way back to it once you set the key yourself
  const K=kdK(sk.gp.kd), you=sk.keyBy==='you'&&(sk.key!==K.key||!!sk.minor!==K.minor), kc=K.secs.filter(x=>x.key!==(sk.key??0)||x.minor!==!!sk.minor);
  return `<p class="hint se-kd">${you?`You set the key. Fretmap worked out ${esc(keySay(K))} from the file.`:`Key worked out from the file: ${esc(keySay(K))}.`}${kc.length?` Key change${kc.length>1?'s':''}: ${kc.map(x=>`${esc(x.name)} in ${keyText(x.key,x.minor)}`).join('; ')}.`:''}${you?` <button class="chip" data-act="songkeydet" data-id="${esc(id)}" data-tip="Put back the key fretmap worked out from the file.">Use detected (${keyText(K.key,K.minor)})</button>`:''}</p>`;
}
function songEditor(id){
  const sk=LOG.skills[id], parts=songParts(sk), key=sk.key??0, r=sk.rating||0;
  const rate=[1,2,3,4,5].map(x=>`<button data-act="rate" data-id="${esc(id)}" data-v="${x}" aria-pressed="${r>=x}" aria-label="${x} of 5">★</button>`).join('');
  const head=`<div class="se-head">
      <label class="field">Title<input data-sf="name" value="${esc(sk.name)}" autocomplete="off"></label>
      <label class="field">Artist<input data-sf="artist" value="${esc(sk.artist||'')}" autocomplete="off"></label>
      <label class="field grow">Songsterr link<input data-sf="link" inputmode="url" value="${esc(sk.link||'')}" placeholder="https://www.songsterr.com/…" autocomplete="off"></label>
      <button class="btn primary se-go" data-act="songplay" data-id="${esc(id)}">▶ Practice</button><button class="btn se-go" data-act="songexplore" data-id="${esc(id)}" data-tip="See what each chord does in the key, and what to play over it, in Explore.">Explore</button></div>
    <p class="hint bad" id="sfMsg" role="status"></p>
    <div class="se-meta"><label class="field">Key<select data-sf="key">${KEY_OPTS.map((x,i)=>`<option value="${i}"${i===key?' selected':''}>${x}</option>`).join('')}</select></label>
      <label class="field">Tempo (bpm)<input data-sf="tempo" type="number" inputmode="numeric" min="30" max="260" step="1" value="${sk.tempo||''}" placeholder="80" class="tempo-in"></label>
      <label class="field">Capo<select data-sf="capo">${[0,1,2,3,4,5,6,7,8,9].map(i=>`<option value="${i}"${i===(sk.capo||0)?' selected':''}>${i?'Fret '+i:'None'}</option>`).join('')}</select></label>
      <label class="field">Major or minor<select data-sf="minor"><option value="0">Major</option><option value="1"${sk.minor?' selected':''}>Minor</option></select></label>
      <span class="field">How well you play it<span class="stars" role="group" aria-label="How well you play it">${rate}</span></span>
      ${sk.link?`<a class="se-link" href="${esc(sk.link)}" target="_blank" rel="noopener" data-tip="Open the tab in Songsterr">Open in Songsterr ↗</a>`:''}<button class="chip se-del" data-act="songdel" data-id="${esc(id)}" data-tip="Delete ${esc(sk.name)} from your songs. You’re asked first.">Delete song</button></div>
    ${sk.gp&&sk.gp.kd?songKeyLine(id,sk):''}
    ${st.songDel===id?`<div class="exconfirm" role="alertdialog" aria-label="Delete ${esc(sk.name)}"><span><b>Delete ${esc(sk.name)}?</b> Its chords, parts and strum pattern go${sk.gp?', and its Guitar Pro file is removed from this browser':''}. Your practice history stays.</span><span class="row"><button class="btn" data-act="songdelno" data-tip="Keep the song.">Cancel</button><button class="btn danger" data-act="songdelyes" data-id="${esc(id)}" data-tip="Delete ${esc(sk.name)} on every device that syncs.">Delete</button></span></div>`:''}`;
  const G=sk.gp, has=G&&(st.gpFiles||[]).some(f=>f.id===G.id), kb=G&&Math.max(1,Math.round(G.size/1024));
  const fileRow=!G?'':`<div class="gp-file"><span class="gpb">${esc((G.file.match(/\.(gp\d?)$/i)||[,'GP'])[1].toUpperCase())}</span><b>${esc(G.file)}</b><small>${kb} KB · ${has?'kept in this browser':st.gpFiles?'not in this browser: it was added on another device, or removed':''}</small><span class="sp"></span>
      ${has?`<button class="btn primary" data-act="gpplay" data-id="${esc(id)}" data-tip="Open the file on Drill’s note highway.">▶ Play along</button><button class="chip" data-act="gpplayacc" data-id="${esc(id)}" data-tip="Open the file on the highway as a simplified accompaniment to play along with the recording: roots, power chords or strummed chords (pick under Track), at the file’s tempo.">Simplified accompaniment</button>`:''}<button class="chip" data-act="gprepl" data-id="${esc(id)}">${has?'Replace file…':'Add the file…'}</button>${has?`<button class="chip" data-act="gpfdel" data-id="${esc(G.id)}" data-tip="Remove the file from this browser. The song keeps its chords and parts.">Remove file</button>`:''}</div>
    <p class="hint">${[`Tuning ${esc(G.tuning||'standard')}`,G.meters&&G.meters.length?`Time ${esc(G.meters.join(', '))}`:'',G.tempos&&G.tempos.length>1?`Tempo changes ${esc(G.tempos.join(', '))} bpm`:'',G.tracks?`Tracks ${G.tracks.map(t=>esc(t[0]||'Untitled')).join(', ')}`:'',G.album?`Album ${esc(G.album)}`:''].filter(Boolean).join(' · ')}${G.chordsFrom==='notes'&&G.tracks&&G.tracks[G.chordTrack]?`. The chords were worked out from the notes on the ${esc(G.tracks[G.chordTrack][0]||'guitar')} track, so check them against the recording.`:G.chordsFrom==='file'?'. The chords are the file’s own chord names.':G.chordsFrom==='none'?'. The file has no chords fretmap could find: practice it with Play along.':''}</p>`;
  const partsHTML=parts.map((p,k)=>{
    const pc=parseChords(p.text), n=pc.bars.length;
    return `<section class="sbox"><div class="sb-top"><input class="pname" data-part-name="${k}" value="${esc(p.name)}" aria-label="Part name" autocomplete="off"><small id="pbars${k}">${n?`${n} bar${n>1?'s':''}`:'type its chords'}</small>${n?partGoHTML(id,sk,p,k):''}${parts.length>1?`<button class="chip" data-act="partdel" data-part="${k}">Remove</button>`:''}</div>
      <textarea data-part="${k}" rows="2" placeholder="(A, E6, Dmaj7) x2, A, E6, D, A" aria-label="${esc(p.name)} chords, a bar each" spellcheck="false">${esc(p.text)}</textarea>
      <p class="hint bad" id="pbad${k}">${pc.bad.length?`Fretmap can't read ${pc.bad.slice(0,4).map(x=>`“${esc(x)}”`).join(', ')}. Write chords like A, E6, Dmaj7, F#m, Bb7 or C/G.`:''}</p>
      <div class="cchips" id="cchips${k}" role="group" aria-label="Chords in ${esc(p.name)}, tap one to pick its voicing">${chordChips(sk,k,p.text)}</div>
      ${st.vpick&&st.vpick.part===k&&pc.chords.includes(st.vpick.n)?vpickHTML(sk,st.vpick.n):''}
      <div class="row pstrum"><button class="chip tog" data-act="pown" data-part="${k}" aria-pressed="${!!p.strum}">Own strum pattern</button>${p.strum?'':`<small>Uses the song's strum pattern</small>`}</div>
      ${p.strum?strumEditor(p.strum,k):''}</section>`;
  }).join('');
  const strumBox=`<section class="sbox"><div class="sb-top"><b>Strum pattern</b><small>${parts.some(p=>p.strum)?'used for every part without its own':'used for every part whenever you practice this song'}</small></div>
    ${strumEditor(sk.strum,-1)}</section>`;
  const noChords=!parts.some(p=>parseChords(p.text).chords.length);
  const progPick=noChords?`<label class="field se-prog">Until you type chords, practice<select data-sf="prog">${PROGS.map(([pid,name])=>`<option value="${pid}"${pid===sk.prog?' selected':''}>${name}</option>`).join('')}</select></label>`:'';
  return `${head}${fileRow}${partsHTML}<div class="row"><button class="chip" data-act="partadd">+ Add a part</button></div>
    <p class="hint">Each chord is one bar, so write a chord twice to hold it for two bars. Square brackets share a bar: [C G] gives each chord two beats, and [C . . G] gives C three beats and G one. Round brackets with x2 repeat a phrase. Parts play one after another when you practice.</p>${progPick}${strumBox}`;
}
function strumEditor(sp,k){ // pick and edit a strum pattern: the song's (k = -1) or a part's own
  const P=patOf(sp), x=k>=0?` data-sp="${k}"`:'';
  const groups=RPATS.map(([g,list])=>`<optgroup label="${g}">${list.map(o=>`<option value="${o[0]}"${o[0]===P.id?' selected':''}>${o[1]}</option>`).join('')}</optgroup>`).join('')
    +`<optgroup label="Edit the grid to make your own"><option value="custom"${P.id==='custom'?' selected':''}>Your pattern</option></optgroup>`;
  const sw=seg('Grid','sgres',[['8','8ths'],['16','16ths']],String(P.res)).replace(/data-act="sgres"/g,'data-act="sgres"'+x);
  return `<div class="row"><select data-sg="pat"${x} aria-label="${k>=0?'Part':'Song'} strum pattern">${groups}</select>${P.id==='custom'?sw:''}<button class="chip tog" data-act="sgswing"${x} aria-pressed="${P.swing}">Shuffle feel</button></div>
    <div class="rgrid r${P.res}" style="--n:${P.res}">${rgridHTML(P,'sgstep',x)}</div><p class="hint">Count: ${counting(P)}</p>`;
}
function newSongHTML(){
  const any=songSteps().length, pf=st.newSong&&st.prefill||{};
  return `<div class="lg-add"><p class="st-lab">Add a song</p>
    <input id="sgName" placeholder="Song title" aria-label="Song title" value="${esc(pf.name||'')}"><input id="sgArtist" placeholder="Artist" aria-label="Artist" value="${esc(pf.artist||'')}">
    <input id="sgLink" placeholder="Songsterr link (optional)" aria-label="Songsterr link" inputmode="url" value="${esc(pf.link||'')}">
    ${pf.link?`<p class="hint">Find it on <a href="${esc(pf.link)}" target="_blank" rel="noopener">Songsterr</a>, then paste the song's own link above and type its chords below.</p>`:''}
    <label class="st-lab" for="sgChords">Verse chords, a bar each (optional)</label>
    <textarea id="sgChords" rows="2" placeholder="(A, E6, Dmaj7) x2, A, E6, D, A" spellcheck="false"></textarea>
    <div class="actions">${any?'<button class="btn" data-act="songcancel">Cancel</button>':''}<button class="btn primary" data-act="songadd">Add song</button></div>
    <p class="hint" id="sgMsg" role="status" style="color:var(--bad)"></p></div>`;
}
