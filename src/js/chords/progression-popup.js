  if(id===D.prog&&cur.prog&&D.line==='prog') return cur.prog.map(p=>({...cbFrom(p.ch.name,p.voicing?p.voicing.frets:null),join:p.from>0}));
  const M=mineProg(id); if(M) return mineBars(M).map(x=>({...cbFrom(x.name,x.frets),join:x.from>0}));
  const names=id==='one'?[cur.chord.name]:progNames(followKey(),id); let near=null;
  return names.map(n=>{const c=parseChord(n), suf=cbSuf(n)??'', ff=c&&cbFirst(c.root,suf,near); if(ff){const fz=ff.v.fr.filter(f=>f>0); near=fz.length?Math.min(...fz):near;}
    return {root:c?c.root:cur.key,suf,spot:ff&&ff.spot,fr:ff&&ff.v.fr};});
}
function numToName(tok,key=cur.key){ // a roman numeral typed in the sketch, as a chord name in the key: vi is Am in C, ♭VII is B♭
  const m=/^([♭b#♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(.*)$/.exec(tok); if(!m) return null;
  const R=['I','II','III','IV','V','VI','VII'], i=R.indexOf(m[2].toUpperCase()), acc=/[#♯]/.test(m[1])?1:m[1]?-1:0, low=m[2]!==m[2].toUpperCase();
  const tl=letterOf(spellIn(key,MAJ)(key)), root=(key+MAJ[i]+acc+12)%12, nmR=nm(tl+i,root);
  let x=m[3].replace(/^o/,'°');
  const suf=low?(/^[°ø]/.test(x)?x:x.startsWith('maj')?'m'+x:'m'+x):x;
  return parseChord(nmR+suf)?nmR+suf:null;
}
function cpText(){ // the sketch's chords as you'd type them: one name a bar, [G G7] for a split bar
  return cpGroups().map(g=>g.length>1?`[${g.map(i=>cpSlotName(CP.bars[i])).join(' ')}]`:cpSlotName(CP.bars[g[0]])).join(' ');
}
const cpSlotName=x=>cbName(x.root,x.suf);
function cpGroups(){const G=[]; CP.bars.forEach((x,i)=>{if(x.join&&G.length&&G[G.length-1].length<4) G[G.length-1].push(i); else G.push([i]);}); return G;} // slots grouped into bars
function cpFromText(t){ // the typed chords: each keeps its voicing when the same chord sits in the same place
  const pre=String(t).replace(/[^\s\[\],|]+/g,tok=>parseChord(tok)?tok:numToName(tok)||tok), P=parseChords(pre);
  if(P.bad.length){CP.msg=`Not a chord: ${P.bad.slice(0,3).map(esc).join(', ')}`; return false;}
  if(!P.bars.length){CP.msg='Type at least one chord.'; return false;}
  const old=CP.bars; let near=null, j=0;
  CP.bars=P.bars.flatMap(segs=>segs.map((x,k)=>{const o=old[j++], c=parseChord(x.name), suf=cbSuf(x.name)??(c.rel.includes(3)&&!c.rel.includes(4)?'m':'');
    if(o&&o.root===c.root&&o.suf===suf&&o.fr){const fz=o.fr.filter(f=>f>0); if(fz.length) near=Math.min(...fz); return {...o,join:k>0};}
    const ff=cbFirst(c.root,suf,near); if(ff){const fz=ff.v.fr.filter(f=>f>0); if(fz.length) near=Math.min(...fz);}
    return {root:c.root,suf,spot:ff&&ff.spot,fr:ff&&ff.v.fr,join:k>0};}));
  CP.sel=Math.min(CP.sel,CP.bars.length-1); CP.ui.step=CP.bars[CP.sel].fr?3:1; CP.msg=''; return true;
}
function cpOpen(ctx,at){
  // the sketch pop-up: type or pick the chords, hear them loop, then open them in Drill or save them under Yours
  // ctx: 'drill' (the Over row, Edit, a bar's Edit), 'cedit' (Customize in the Exercises tab) or 'explore'; at: the bar to start on
  if(st.playing) pauseMet();
  st.pmenu=null;
  if(ctx==='song'){ // a song's chords: the part playing, saved back to the song
    const S=songProg(D.prog); if(!S||!cur.prog) return;
    const bar=cur.prog.find(p=>p.bar===(at||0))||cur.prog[0], k=songPart(D.prog)>=0?songPart(D.prog):bar.part, L=cur.prog.filter(p=>k<0||p.part===k);
    const bars=L.map(p=>({...cbFrom(p.ch.name,p.voicing?p.voicing.frets:null),join:p.from>0})), orig={};
    L.forEach(p=>{if(p.voicing&&!(p.ch.name in orig)) orig[p.ch.name]=fretText(p.voicing.frets);});
    const parts=songParts(LOG.skills[S.id]), pn=k>=0&&parts[k]?parts[k].name:'';
    CP={id:null,name:S.name,from:'pop',label:S.name,bars,sel:0,ui:{step:3,mode:'fing'},ctx,msg:'',song:{id:S.id,part:k,pn,orig},naming:false};
    const G=cpGroups(), b0=L.findIndex(p=>p===bar); CP.sel=Math.max(0,b0);
    CP.ui.step=CP.bars[CP.sel].fr?3:1; cpEl.hidden=false; hideTip(); cpRender(); return;}
  const src=ctx==='cedit'&&st.cedit?st.cedit.d.prog:ctx==='explore'?'pop':D.prog, M=src!=='mine-sketch'&&mineProg(src), SK=src==='mine-sketch'&&st.sketch;
  const from=M?M.from:SK?SK.from:src==='one'?'one':PROG_BY[src]?src:songProg(src)?src:'pop';
  const bars=SK?SK.slots.map(x=>({...x,spot:x.spot&&{...x.spot},fr:x.fr&&x.fr.slice()})):cpBarsOf((M||PROG_BY[src]||src==='one'||src===D.prog&&cur.prog)?src:'pop'), S=songProg(src);
  const label=M?M.name:SK?SK.label:src==='one'?cur.chord.name:S?S.name:progName(from);
  CP={id:M?M.id:null,name:M?M.name:S?`My ${S.name}`:`My ${src==='one'?cur.chord.name:progName(from)}`,from:from==='one'||S?'pop':from,label,bars,sel:0,ui:{step:3,mode:'fing'},ctx,msg:'',back:D.prog,naming:false};
  const G=cpGroups(); CP.sel=(G[Math.max(0,Math.min(at||0,G.length-1))]||[0])[0];
  CP.ui.step=CP.bars[CP.sel].fr?3:1;
  cpEl.hidden=false; hideTip(); cpRender();
  const n=document.getElementById('cpText'); if(n) n.focus({preventScroll:true});
}
function cpStop(){if(CP&&CP.play){clearTimeout(CP.play.timer); CP.play=null; cpEl.querySelectorAll('.cpm-bar.now').forEach(e=>e.classList.remove('now')); const b=cpEl.querySelector('[data-cp=play]'); if(b) b.textContent='▶ Play';}}
function cpPlay(){ // loop the sketch in the strum pattern at the tempo, without saving it or touching Drill
  if(CP.play){cpStop(); return;}
  if(!CP.bars.every(x=>x.fr)) return;
  ensureAC(); const G=cpGroups(), P=curPat(), step=60/saved.bpm/(P.res/4), bar=step*P.res;
  CP.play={bar:0,next:ac.currentTime+0.1,timer:0};
  const strumAt=(fr,t,up)=>{const ss=[0,1,2,3,4,5].filter(s=>fr[s]!=null); (up?ss.reverse():ss).forEach((s,j)=>toneAt(MIDI[s]+capo()+fr[s],t+j*0.012,0.2));};
  const tick=()=>{ if(!CP||!CP.play) return;
    while(CP.play.next<ac.currentTime+0.3){
      const g=G[CP.play.bar], t0=CP.play.next, bi=CP.play.bar;
      for(let k=0;k<P.res;k++){const c=P.steps[k]; if(c==='.'||stepKind(c)==='m') continue;
        const slot=CP.bars[g[Math.min(g.length-1,Math.floor(k/P.res*g.length))]], t=t0+k*step+(R.swing&&k%2?step/3:0); strumAt(slot.fr,t,!stepDown(c,k));}
      setTimeout(()=>{if(!CP||!CP.play) return; cpEl.querySelectorAll('.cpm-bar').forEach(e=>e.classList.toggle('now',+e.dataset.bar===bi));},Math.max(0,(t0-ac.currentTime)*1000));
      CP.play.next+=bar; CP.play.bar=(CP.play.bar+1)%G.length;}
    CP.play.timer=setTimeout(tick,80);};
  tick(); const b=cpEl.querySelector('[data-cp=play]'); if(b) b.textContent='■ Stop';
}
function cpTilesHTML(){
  return cpGroups().map((g,bi)=>{const on=g.includes(CP.sel), one=x=>{const ch=x.fr?cbCh(x.root,x.suf):null; return ch||{name:cpSlotName(x),roman:''};};
    const chs=g.map(i=>{const x=CP.bars[i], c=one(x); return `<button class="cpm-ch" data-cpbar="${i}" aria-pressed="${i===CP.sel}" data-tip="${esc(`<b>${esc(c.name)}</b>: pick its voicing below.`)}"><span class="nm">${esc(c.name)}<i>${esc(c.roman)}</i></span><code>${x.fr?cbFt(x.fr):'no voicing'}</code></button>`;}).join('');
    return `<div class="cpm-bar${on?' on':''}" draggable="true" data-bar="${bi}"><span class="grip" aria-hidden="true" data-tip="Drag to move this bar.">⋮⋮</span><span class="no">Bar ${bi+1}</span><div class="cpm-chs">${chs}</div>${cpGroups().length>1?`<button class="x" data-cpx="${bi}" aria-label="Remove bar ${bi+1}" data-tip="Remove bar ${bi+1}.">×</button>`:''}</div>`;}).join('')
    +`<button class="cpm-add" data-cp="add" data-tip="Add a bar at the end, a copy of the last one.">+ Bar</button>`;
}
function cpEdHTML(){
  const b=CP.bars[CP.sel], G=cpGroups(), bi=G.findIndex(g=>g.includes(CP.sel));
  return `<p class="cpm-now"><b>Bar ${bi+1} · ${esc(cpSlotName(b))}</b></p>${cbHTML(b,CP.ui,{id:'modal'})}`;
}
function cpFootHTML(){
  const ok=CP.bars.every(x=>x.fr), P=curPat();
  if(CP.song) return `<button class="btn primary play" data-cp="play"${ok?'':' disabled'} data-tip="Loop the chords at the tempo, in the strum pattern.">${CP.play?'■ Stop':'▶ Play'}</button>
    <div class="cpm-info"><span><b>${saved.bpm} bpm</b> · ${esc(R.pat==='custom'?'Your pattern':P.name)}</span><small role="status">${CP.msg||(ok?'Saves to the song':'Every chord needs a voicing first.')}</small></div><span class="sp"></span>
    <button class="btn" data-cp="close" data-tip="Close without changing the song.">Cancel</button><button class="btn primary" data-cp="use"${ok?'':' disabled'} data-tip="Save these chords and voicings to ${esc(CP.name)}.">Save to song</button>`;
  const save=CP.naming?`<label class="cpm-f cpm-name"><span class="blab">Name</span><input id="cpName" data-tip="The name it goes by in the Over row, under Yours." value="${esc(CP.name)}" autocomplete="off" spellcheck="false"></label><button class="btn primary" data-cp="use"${ok?'':' disabled'} data-tip="Save it under Yours and play it in Drill.">Save</button>`
    :`<button class="btn primary" data-cp="name"${ok?'':' disabled'} data-tip="Keep it under Yours, with a name, to use again.">${CP.id?'Save':'Save to Yours…'}</button>`;
  return `<button class="btn primary play" data-cp="play"${ok?'':' disabled'} data-tip="Loop the chords at the tempo, in the strum pattern. Nothing is saved.">${CP.play?'■ Stop':'▶ Play'}</button>
    <div class="cpm-info"><span><b>${saved.bpm} bpm</b> · ${esc(R.pat==='custom'?'Your pattern':P.name)}</span><small role="status">${CP.msg||(ok?CP.id?'Your progression':'Not saved':'Every chord needs a voicing first.')}</small></div><span class="sp"></span>
    ${CP.id?'<button class="btn" data-cp="del" data-tip="Delete this progression.">Delete</button>':''}<button class="btn" data-cp="close" data-tip="Close without keeping the sketch.">Cancel</button>${CP.ctx==='cedit'?'':`<button class="btn" data-cp="drill"${ok?'':' disabled'} data-tip="Play it in Drill with everything else you set there. It isn't saved.">Open in Drill</button>`}${save}`;
}
function cpRender(){
  if(!CP) return;
  const opts=[['',PROGS.filter(p=>p[0]!=='one').map(p=>[p[0],p[1]])],['Your progressions',mineList().map(p=>[p.id,p.name])]].filter(g=>g[1].length)
    .map(([g,L])=>{const o=L.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join(''); return g?`<optgroup label="${esc(g)}">${o}</optgroup>`:o;}).join('');
  cpEl.innerHTML=`<div class="cpm-panel" role="dialog" aria-modal="true" aria-labelledby="cpmT">
    <div class="cpm-head"><div><h2 id="cpmT">${CP.song?`Edit ${esc(CP.name)}${CP.song.pn?' · '+esc(CP.song.pn):''}`:CP.id?`Edit ${esc(CP.name)}`:'Sketch a progression'}</h2><p class="hint">In ${esc(keyName())} · ${CP.song?'saves to the song':CP.id?'your progression':`from ${esc(CP.label)}`}</p></div><button class="icon" data-cp="close" aria-label="Close" data-tip="Close without keeping the sketch.">✕</button></div>
    <div class="cpm-body">
      <div class="cpm-row"><label class="cpm-f cpm-type"><span class="blab">Chords</span><input id="cpText" value="${esc(cpText())}" autocomplete="off" spellcheck="false" data-tip="Type chord names (C Am F G) or numerals (I vi IV V). [G G7] splits a bar."></label>
        ${CP.song?'':`<label class="cpm-f"><span class="blab">Start from</span><select id="cpFrom" data-tip="<b>Start from</b>: load another progression’s chords. It replaces the bars."><option value="" selected disabled>${esc(CP.label)}</option>${opts}</select></label>`}</div>
      <p class="hint">Names or numerals. [G G7] splits a bar.</p>
      <div class="cpm-bars" id="cpTiles" role="group" aria-label="Bars">${cpTilesHTML()}</div>
      <div class="cpm-main" id="cpEd">${cpEdHTML()}</div></div>
    <div class="cpm-foot" id="cpFoot">${cpFootHTML()}</div></div>`;
}
function cpPart(){ // redraw everything but the text you're typing in
  const t=document.getElementById('cpTiles'), e=document.getElementById('cpEd'), f=document.getElementById('cpFoot'), x=document.getElementById('cpText');
  if(!t){cpRender(); return;}
  t.innerHTML=cpTilesHTML(); cbRedraw(e,()=>{e.innerHTML=cpEdHTML();}); f.innerHTML=cpFootHTML();
  if(x&&document.activeElement!==x) x.value=cpText();
}
function cpSaveSong(){ // the sketch back into the song: the part's chord text, and any voicing you changed
  const {id,part,orig}=CP.song, sk=LOG.skills[id]; if(!sk) return;
  const parts=songParts(sk).map(p=>({...p})), text=cpText();
  if(part>=0&&parts[part]) parts[part].text=text; else parts.splice(0,parts.length,{...(parts[0]||{name:'Verse'}),text});
  saveParts(id,parts);
  const vs={...(sk.voicings||{})};
  CP.bars.forEach(x=>{const n=cbName(x.root,x.suf), t=x.fr?fretText(x.fr):null; if(t&&orig[n]!==t) vs[n]=t;});
  setSong(id,{voicings:vs});
  cpStop(); cpEl.hidden=true; CP=null; refresh(); regen(); render();
}
function cpSave(){
  if(CP.song){cpSaveSong(); return;}
  const nmEl=document.getElementById('cpName'), name=((nmEl&&nmEl.value)||CP.name||'').trim()||'My progression', t=now(), id=CP.id||rid('mine-');
  LOG.progs=LOG.progs||{};
  const o=LOG.progs[id]||{id,created:t}, one=x=>({name:cbName(x.root,x.suf),frets:fretText(x.fr)});
  const bars=cpGroups().map(g=>g.length>1?{...one(CP.bars[g[0]]),segs:g.map(i=>one(CP.bars[i]))}:one(CP.bars[g[0]]));
  LOG.progs[id]={...o,id,name,key:cur.key,from:CP.from,bars,updated:t,gone:false};
  saveLog(); cpStop();
  const ctx=CP.ctx; cpEl.hidden=true; CP=null; st.sketch=null;
  if(ctx==='cedit'&&st.cedit) cchoose('prog',id); else{if(st.mode!=='drill') setMode('drill'); bchoose('prog',id);}
  render();
}
function cpToDrill(){ // play the sketch in Drill without saving it: it shows as Sketch in the Over row until you save or close it
  const G=cpGroups(), one=x=>({name:cbName(x.root,x.suf),frets:fretText(x.fr)});
  st.sketch={id:'mine-sketch',name:'Sketch (not saved)',label:CP.label,key:cur.key,from:CP.from,bars:G.map(g=>g.length>1?{...one(CP.bars[g[0]]),segs:g.map(i=>one(CP.bars[i]))}:one(CP.bars[g[0]])),
    slots:CP.bars.map(x=>({...x}))};
  cpStop(); cpEl.hidden=true; CP=null;
  if(st.mode!=='drill') setMode('drill'); bchoose('prog','mine-sketch'); render();
}
function mineDelete(id){
  // a deleted progression is marked gone (so the delete syncs); whatever used it goes back to the progression it started from
  const p=LOG.progs[id]; if(!p) return; const back=PROG_BY[p.from]?p.from:'pop';
  LOG.progs[id]={...p,gone:true,updated:now()}; saveLog(); st.cpDel=null;
  if(D.prog===id){D.prog=back; refresh(); fillSelects(); save(); regen();}
  if(st.cedit&&st.cedit.d.prog===id) cchoose('prog',back);
  render();
}
function mineEditBar(id,ctx){ // Edit and Delete beside one of your own progressions
  const p=mineProg(id); if(!p) return '';
  if(id==='mine-sketch') return `<div class="sh-edit mine-ed"><button class="chip" data-act="cpedit" data-id="${ctx}" data-tip="Change the sketch, or save it under Yours.">✎ Edit the sketch</button><span class="hint">Not saved yet.</span></div>`;
  const sure=st.cpDel===id, nm=esc(p.name);
  return `<div class="sh-edit mine-ed"><button class="chip" data-act="cpedit" data-id="${ctx}" data-tip="Change ${nm}: its name, bars, chords and where each one sits on the neck.">✎ Edit ${nm}</button><button class="chip${sure?' danger':''}" data-act="cpdel" data-id="${esc(id)}" data-tip="Delete ${nm}. ${tapWord()} twice to be sure; anything using it goes back to ${esc(progName(PROG_BY[p.from]?p.from:'pop'))}.">${sure?`${tapWord()} again to delete`:'Delete'}</button><span class="hint">${sure?`This removes ${nm} for good.`:'One of your progressions.'}</span></div>`;
}
function cpClose(){cpStop(); cpEl.hidden=true; CP=null; render();}
cpEl.addEventListener('click',e=>{
  if(!CP) return;
  if(e.target===cpEl){cpClose(); return;}
  const cbE=e.target.closest('[data-cb]');
  if(cbE){const b=CP.bars[CP.sel]; if(cbAct(cbE,b,CP.ui,{id:'modal'})){cpStop(); cpPart();} return;}
  const x=e.target.closest('[data-cpx]');
  if(x){const g=cpGroups()[+x.dataset.cpx]; cpStop(); CP.bars.splice(g[0],g.length); if(CP.bars[g[0]]) CP.bars[g[0]].join=false; CP.sel=Math.min(CP.sel,CP.bars.length-1); CP.ui.step=CP.bars[CP.sel].fr?3:1; cpPart(); return;}
  const bar=e.target.closest('[data-cpbar]');
  if(bar){CP.sel=+bar.dataset.cpbar; CP.ui.step=CP.bars[CP.sel].fr?3:1; cpPart(); const f=cpEl.querySelector(`[data-cpbar="${CP.sel}"]`); if(f) f.focus({preventScroll:true}); return;}
  const a=e.target.closest('[data-cp]'); if(!a) return;
  const k=a.dataset.cp;
  if(k==='close') cpClose();
  else if(k==='play') cpPlay();
  else if(k==='drill') cpToDrill();
  else if(k==='name'){if(CP.id){cpSave(); return;} CP.naming=true; cpPart(); const n=document.getElementById('cpName'); if(n){n.focus(); n.select();}}
  else if(k==='add'){const G=cpGroups(), g=G[G.length-1]; cpStop(); g.forEach((i,j)=>{const L=CP.bars[i]; CP.bars.push({...L,join:j>0,spot:L.spot&&{...L.spot},fr:L.fr&&L.fr.slice()});}); CP.sel=CP.bars.length-g.length; CP.ui.step=CP.bars[CP.sel].fr?3:1; cpPart();}
  else if(k==='use') cpSave();
  else if(k==='del'){
    if(!CP.msg.startsWith('Delete')){CP.msg=`Delete ${CP.name}? Click Delete again to remove it.`; cpPart(); return;}
    const id=CP.id; cpStop(); cpEl.hidden=true; CP=null; mineDelete(id);
  }
});
cpEl.addEventListener('keydown',e=>{
  if(!CP) return;
  if(e.key==='Escape'){e.stopPropagation(); cpClose(); return;}
  const t=e.target;
  if(e.key==='Enter'&&t.id==='cpName'){e.preventDefault(); cpSave(); return;}
  if((e.key==='Enter'||e.key===' ')&&t.matches&&t.matches('.cb-ring')){e.preventDefault(); t.click();}
});
cpEl.addEventListener('input',e=>{
  if(!CP) return;
  if(e.target.id==='cpName') CP.name=e.target.value;
  if(e.target.id==='cpText'){cpStop(); cpFromText(e.target.value); cpPart();}
});
cpEl.addEventListener('change',e=>{
  if(!CP) return;
  if(e.target.classList.contains('cb-rootsel')){const b=CP.bars[CP.sel]; b.root=+e.target.value; b.spot=null; b.fr=null; CP.ui.step=1; cpPart(); return;}
  if(e.target.id==='cpFrom'){cpStop(); CP.from=e.target.value; CP.label=progName(CP.from); if(!CP.id) CP.name=`My ${progName(CP.from)}`; CP.bars=cpBarsOf(CP.from); CP.sel=0; CP.ui.step=CP.bars[0].fr?3:1; cpRender();}
});
// drag a bar by its grip to move it
cpEl.addEventListener('dragstart',e=>{const b=e.target.closest&&e.target.closest('.cpm-bar'); if(!CP||!b) return; CP.drag=+b.dataset.bar; e.dataTransfer.effectAllowed='move'; try{e.dataTransfer.setData('text/plain',String(CP.drag));}catch(err){}});
cpEl.addEventListener('dragover',e=>{if(CP&&CP.drag!=null&&e.target.closest('.cpm-bar')) e.preventDefault();});
cpEl.addEventListener('drop',e=>{const b=e.target.closest('.cpm-bar'); if(!CP||CP.drag==null||!b) return; e.preventDefault();
  const G=cpGroups(), from=CP.drag, to=+b.dataset.bar; CP.drag=null; if(from===to) return; cpStop();
  const sel=CP.bars[CP.sel], order=G.map(g=>g.map(i=>CP.bars[i])), [m]=order.splice(from,1); order.splice(to,0,m);
  CP.bars=order.flat(); CP.sel=Math.max(0,CP.bars.indexOf(sel)); cpPart();});
cpEl.addEventListener('dragend',()=>{if(CP) CP.drag=null;});

// gpread: a small Guitar Pro reader for the note highway (3, 4 and 5; 6 and 7/8 through gpReadContainer below). No dependencies,
// runs in the browser or Node. Reads only what the highway needs: tracks and tunings, bars and time signatures, repeats, tempo
// changes, and each beat's notes with their techniques. GP3-5 details follow PyGuitarPro (LGPL) and TuxGuitar's readers.
(function(root){
// ---- Guitar Pro 6 (.gpx) and 7/8 (.gp): one XML score (GPIF) in two containers. A .gpx is BCFZ, Guitar Pro's own
