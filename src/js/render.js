// ---------- render ----------
const nextTagEl=document.getElementById('nextTag');
nextTagEl.addEventListener('click',()=>{st.showNext=!st.showNext; renderBoard();});
const promptEl=document.getElementById('prompt'), panel=document.getElementById('panel'), sheetEl=document.getElementById('sheet');
function renderStats(){
  const m=mins(entriesSince(startOfDay(now())));
  document.getElementById('stats').innerHTML=`<b>${m} min</b> today${sync.state==='err'?', <span style="color:var(--bad)">sync failed</span>':''}`;
  const sb=document.getElementById('soundBtn'); sb.innerHTML=saved.sound?ICONS.sound:ICONS.mute; sb.setAttribute('aria-label',saved.sound?'Sound on':'Sound off');
}
function render(){
  document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===st.mode||(b.dataset.mode==='quiz'&&(st.mode==='name'||st.mode==='find'))));
  document.getElementById('goal').hidden=st.mode==='songs'; // a song has its own key, so the focus bar steps aside
  appEl.classList.toggle('m-practice',st.mode==='practice'||st.mode==='songs'); appEl.classList.toggle('m-songs',st.mode==='songs'); appEl.classList.toggle('m-drill',st.mode==='drill');
  if(saved.fmode==='song'&&!focusSong()) saved.fmode='key'; // the song was removed
  if(st.gp) gpKeepPlace();
  const nf=noteFocus();
  fillSongSel(); renderStats(); focusText(); gpHead(); renderBoard(); renderPrompt(); renderPanel(); renderSheet(); renderVoice(); renderHowto(); renderEx(); updateLive(); setShow(); navSync(); padForBar();
  noteRefocus(nf);
}
let pbarSeen=null, pbarRO=null;
function padForBar(){
  // on a phone Drill's play bar is pinned (above the tabs upright, at the foot of the right column sideways), so the page keeps that much room at the bottom
  const pb=!wide?panel.querySelector('.pbar'):null;
  if(pb===pbarSeen) return; pbarSeen=pb;
  if(pbarRO) pbarRO.disconnect();
  const set=()=>appEl.style.setProperty('--pbarh',pb?pb.offsetHeight+'px':'0px'); set();
  if(pb&&window.ResizeObserver){pbarRO=pbarRO||new ResizeObserver(()=>{if(pbarSeen) appEl.style.setProperty('--pbarh',pbarSeen.offsetHeight+'px');}); pbarRO.observe(pb);}
}
const picking=()=>st.mode==='drill'&&st.picking;
function drillLabel(p){
  const ivK=ivOf(p,cur.key), ivC=ivOf(p,cur.chord.root);
  const ref=D.ref==='chord'?ivC:ivK;
  const t=saved.labels==='notes'?noteName(pc(p.s,p.f)):(D.ref==='chord'?chordIv(cur.chord,ivC)[0]:F.fam==='chrom'?IV[ivK][0]:labIn(ivK,dset())[0]);
  return {ref,t};
}
function quizDot(s,f){
  // the quiz's dots: R gold with a pearl ring; the note to name a pearl ? with a gold ring; an answer in its degree's color,
  // ringed green when right and red when wrong; after Find it, the other places that degree sits, faded
  const q=st.q; if(!q) return null;
  if(s===q.root.s&&f===q.root.f) return {t:'R',cls:'root'};
  if(st.mode==='name'){
    if(s!==q.target.s||f!==q.target.f) return null;
    return q.answered?{t:lab(q.iv)[0],c:COL[q.iv],cls:q.picked===q.iv?'right':'wrong'}:{t:'?',cls:'ask'};
  }
  const iv=ivOf({s,f},q.key), out=!cur.whole&&!inWin(f);
  if(q.picked&&q.picked.s===s&&q.picked.f===f) return {t:lab(iv)[0],c:COL[iv],cls:iv===q.iv?'right':'wrong'};
  return q.answered&&iv===q.iv&&!out?{t:lab(iv)[0],c:COL[iv],cls:'faint'}:null;
}
function quizKey(){ // the quiz's key, from the dots it draws
  const q=st.q; if(!q) return '';
  const seen=new Map();
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){const d=quizDot(s,f); if(d&&!seen.has(d.cls)) seen.set(d.cls,d);}
  const g=k=>seen.has(k)?[seen.get(k)]:[], L=lab(q.iv), name=st.mode==='name';
  return fold('vdots','What the neck shows',`${tunKeyNote()}<div class="nkey">
    ${nkRow(g('root'),`${keyName(q.key)}, the root. Count up from here, in any octave.`)}
    ${nkRow(g('ask'),'The note to name: which degree of the scale is it?')}
    ${nkRow(g('right'),name?'Right: the dot shows its degree, ringed green.':`Your ${tapWord(false)}, ringed green: right.`)}
    ${nkRow(g('wrong'),name?'Not quite: the dot shows the degree it is, ringed red.':`Your ${tapWord(false)}, ringed red, labeled with the degree it is.`)}
    ${nkRow(g('faint'),`Faded: the other places the ${L[1]} sits${cur.whole?'':' in the position'}.`)}
    </div>${cur.whole?'':`<p class="hint">Shaded frets sit outside the position, ${esc(cur.posLabel)}.</p>`}`);
}
const showChord=()=>{const ct=chordTones(); return ct.length===st.visible.size&&ct.every(x=>st.visible.has(x));}; // Explore's Show: Chord tones
function exploreDot(s,f){
  // Explore draws the scale like Drill draws a line: the root gold with a pearl ring, each degree in its own color,
  // and with Show: Chord tones the rest of the scale as smaller pearl passing tones; notes outside the position fade
  const iv=ivOf({s,f},cur.key), ghost=(!cur.whole&&!inWin(f))?' ghost':'', t=saved.labels==='notes'?noteName(pc(s,f)):lab(iv)[0];
  if(iv===0) return {t,cls:'root'+ghost};
  if(!cur.set.has(iv)) return null;
  const mc=modeColor(), m=mc&&mc.iv===iv&&!picking()?' mcol':'';
  if(picking()||st.visible.has(iv)) return {t,c:COL[iv],cls:ghost+(picking()?' faint':'')+m};
  return showChord()?{t,cls:'pass'+ghost+m}:null;
}
function lineDot(s,f){
  // how Drill draws a note: a solid dot in its degree's color for a chord tone (the root gold with a pearl ring), a smaller pearl dot
  // for a passing tone, a gold ring on the note each pass starts and ends on (the root's own pearl ring already says it), a dashed edge outside the key
  const {ref,t}=drillLabel({s,f}), p=pc(s,f), isC=cur.chordPcs.has(p), root=isC&&ref===0, home=D.resolve==='chord'?cur.chord.root:cur.key;
  const cls=(isC?(root?'root':''):'pass')+(D.line!=='prog'&&p===home&&!root?' home':'')+(F.fam!=='chrom'&&!cur.set.has(ivOf({s,f},cur.key))?' outk':'');
  return {t,c:COL[ref],cls};
}
function renderBoard(){drawBoard(); keepInView();}
let viewKey='';
function snapFret(w,R,x){ // the nearest fret edge to a scroll position, so the first fret shown is whole
  let best=x, d=1e9;
  for(let f=zoom[0];f<=zoom[1];f++){const L=cells[0][f].getBoundingClientRect().left-R.left+w.scrollLeft; if(Math.abs(L-x)<d){d=Math.abs(L-x); best=L;}}
  return Math.max(0,Math.min(w.scrollWidth-w.clientWidth,best));
}
function keepInView(){
  // when the neck scrolls sideways: keep the hand's reach in view while the drill plays (the note now and the next few),
  // and show the focus box, or the start of a whole-neck run, when the view changes
  const w=neck.parentElement; if(w.scrollWidth<=w.clientWidth+1||st.mode==='drill'&&gpView()) return;
  const R=w.getBoundingClientRect(), key=`${st.mode}:${zoom}:${cur.lo}`;
  const to=x=>{try{w.scrollTo({left:x,behavior:'smooth'});}catch(e){w.scrollLeft=x;}};
  if((st.playing||st.paused)&&st.idx>=0&&st.seq&&st.seq.length){
    const fs=[]; for(let k=-1;k<=6;k++){const n=st.seq[st.idx+k]; if(n&&!n.rest&&!n.chord&&n.f!=null) fs.push(n.f);}
    if(fs.length){const a=cells[0][Math.min(...fs)].getBoundingClientRect(), b=cells[0][Math.max(...fs)].getBoundingClientRect();
      if(a.left<R.left+4||b.right>R.right-4) to(w.scrollLeft+(a.left+b.right)/2-R.left-R.width/2);}
    viewKey=key; return;}
  const FP=st.mode==='explore'&&(fingPickAny()||(cbXShown()||{v:{}}).v.frets);
  if(FP){ // a shape from the Fingerings row: bring the whole shape into view
    const fr=FP.filter(f=>f!==null&&f>0), k3=key+':fp:'+FP.join(); if(k3===viewKey||!fr.length) return; viewKey=k3;
    const a=cells[0][Math.min(...fr)].getBoundingClientRect(), b=cells[0][Math.max(...fr)].getBoundingClientRect();
    if(a.left<R.left+4||b.right>R.right-4) to(w.scrollLeft+(a.left+b.right)/2-R.left-R.width/2); return;}
  const q=(st.mode==='name'||st.mode==='find')&&st.q;
  if(q){ // a quiz question: center the R, and the ? beside it
    const k2=key+`:${q.root.s}/${q.root.f}`; if(k2===viewKey) return; viewKey=k2;
    const fs=[q.root.f].concat(st.mode==='name'?[q.target.f]:[]), a=cells[0][Math.min(...fs)].getBoundingClientRect(), b=cells[0][Math.max(...fs)].getBoundingClientRect();
    to(snapFret(w,R,w.scrollLeft+(a.left+b.right)/2-R.left-R.width/2)); return;}
  if(key===viewKey) return; viewKey=key;
  const c=cells[0][Math.max(zoom[0],cur.whole?0:cur.lo-1)]; if(c) to(w.scrollLeft+c.getBoundingClientRect().left-R.left);
}
function drawBoard(){
  const q=st.q, cp=capo();
  {const v=st.mode==='drill'&&gpView(), dh=dhOn(); gpShow(v||dh); neck.closest('.neck-box').classList.toggle('gpn',gvNeck()); if(st.gp&&!gvNeck()) st.gp.gvKey=null; if(dh){dhDraw(); return;} if(v){gpHighway(); return;}} // a Guitar Pro file, or Drill's line on the highway: the highway, and the notation and tab under it
  fnums[0].textContent=cp?`capo ${cp}`:'open';
  if(st.mode!=='drill') nextTagEl.hidden=true;
  if(st.mode==='practice'||st.mode==='songs') return; // the neck is hidden
  if(NOTES.map((_,p)=>noteName(p)).join()+STR_NAME.join()!==labelKey) relabelNeck();
  const songWin=wide&&st.mode==='drill'&&!picking()&&songNow()&&(st.playing||st.paused)&&cur.voicing; // a song playing: about 7 frets that follow the chord
  if(songWin){const fz=cur.voicing.frets.filter(f=>f>0), lo=fz.length?Math.min(...fz):1, a=cur.voicing.frets.includes(0)||lo<=3?0:Math.min(NF-7,lo-1); setZoom(a,a+7);} // open strings keep the nut in view
  else if(st.mode==='drill'&&!picking()&&!wide) setZoom(Math.max(0,cur.lo-1),Math.min(NF,cur.hi+1)); else setZoom(0,NF);
  {const cap=document.getElementById('neckCap'); if(cap){cap.hidden=!songWin; if(songWin) cap.textContent=`Playing: frets ${zoom[0]}–${zoom[1]} follow the chord`;}}
  drawCmap();
  rollNeck();
  {const mc=modeColor(); neck.style.setProperty('--mc',mc?COL[mc.iv]:'transparent');}
  const nowN=(st.playing||st.paused)&&st.idx>=0?st.seq[st.idx]:null;
  // a single note lights up its whole string, so you can see which string to pick
  const lit=st.mode==='drill'&&nowN&&!nowN.chord&&nowN.s!=null&&nowN.f!=null&&D.guide!=='blind'?nowN.s:-1;
  [...strsEl.children].forEach((sp,s)=>{sp.classList.toggle('play',s===lit); if(s===lit) sp.style.setProperty('--c',COL[drillLabel(nowN).ref]);});
  // a scale line plays each pitch once, so a note it skips (the same pitch on the next string) isn't drawn
  const played=st.mode==='drill'&&D.line!=='prog'?new Set(boxNotes().map(n=>n.s+':'+n.f)):null;
  const nextN=nowN?st.seq[(st.idx+1)%st.seq.length]:null;
  const same=(a,s,f)=>a&&a.s===s&&a.f===f;
  const E=exSong(), EV=E&&E.c?(fingPick(E.c,E.key)||exVoicing(E,E.sel)):null, ERel=E&&E.c?exOverRel(E):null;
  // Fingers: the voicing's dots show which finger frets them, the rest of the chord fades, and the next chord previews as dark dots with pearl rings
  // in Strum, then scale the run bar shows degrees, since a run moves through every finger; the next chord's fingers ring the neck
  const FC=st.mode==='explore'&&!E&&fcOn()?fcNow():null, FCF=FC&&FC.ch?fingering(FC.fr):null; // Change the chord: the frets you hold
  const LKX=st.mode==='explore'&&!FC?lkShown():null, LK=st.mode==='explore'&&(lkSel()!==null||LKX)?{p:lkSel(),X:LKX}:null;
  const nowRun=!!(nowN&&nowN.run), FA=st.mode==='drill'&&fingOn()&&!nowRun?fingering(cur.voicing.frets):null;
  const hideAll=FA&&st.playing&&st.idx>=0&&D.guide==='blind';
  const PV=st.mode==='drill'&&D.guide!=='blind'&&previewNow()?nextProg():null, PF=PV?fingering(PV.voicing.frets):null;
  // with Fingerings on, the shape on the neck in Explore shows its fingers and its barre too
  const XF=st.mode==='explore'&&saved.lkFing?(E?(EV?fingering(EV):null):LKX?fingering(LKX.v.frets):null):null, EF=E&&XF&&saved.lkFlab?XF:null;
  // a box picked in Explore's key view: the home chord's shape inside it, big dots in their degree colors, the rest of the box pearl
  const BS=st.mode==='explore'&&!E&&!LK&&!FC&&!picking()&&cur.bshape&&!cbXShown()&&!fingPickAny()?cur.bshape:null, BSF=BS?fingering(BS.frets):null;
  const BA=FA||XF||BSF||FCF;
  const SP=st.mode==='explore'&&!E?xSpot():null; // Whole neck with a chord shown: light the frets its shape spans, dim the rest a little
  spotEl.hidden=!SP; if(SP){if(horiz) place(spotEl,`${SP[0]+1}/${SP[1]+2}`,'1/7'); else place(spotEl,'2/8',`${SP[0]+1}/${SP[1]+2}`);}
  fnums.forEach((n,f)=>n.classList.toggle('inband',!!SP&&f>=SP[0]&&f<=SP[1]));
  if(st.mode==='explore'&&!E){const dr=document.querySelector('#panel .degrow'), h=degRowHTML(); if(dr&&dr.dataset.h!==h){dr.innerHTML=h; dr.dataset.h=h;}}
  updNextTag(!!PV); barreEl.classList.toggle('fadeprev',!!PV);
  barreEl.style.display=BA&&BA.barre&&!hideAll?'':'none';
  if(BA&&BA.barre){const B=BA.barre; if(horiz) place(barreEl,String(B.f+1),`${6-B.b}/${7-B.a}`); else place(barreEl,`${B.a+2}/${B.b+3}`,String(B.f+1));}
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++){
    const c=cells[s][f];
    c.classList.toggle('sdim',!!SP&&(f<SP[0]||f>SP[1]));
    if(E){ // a song: the chosen chord's notes, the rest of the key, and the shape you play
      c.classList.toggle('out',!cur.whole&&!inWin(f));
      const n=pc(s,f), ghost=(!cur.whole&&!inWin(f))?' ghost':'', kiv=(n-E.key+12)%12, inK=E.scale.includes(kiv);
      if(!E.c){dot(c,inK?{t:kiv===0?'R':lab(kiv)[0],c:COL[kiv],cls:(kiv===0?'root':'')+ghost}:null); continue;}
      const civ=(n-E.c.root+12)%12, inC=E.c.rel.includes(civ), ref=saved.exlab==='key'?kiv:civ, inO=E.over.includes(kiv);
      const t=saved.exlab==='notes'?exNote(E,n):saved.exlab==='key'?labIn(kiv,new Set(E.over))[0]:exDeg(E,n)[0];
      const vc=EV&&EV[s]===f?' vc':'';
      if(EF){ // fingers: the shape's dots show which finger frets them, the rest fades behind
        if(vc){dot(c,f===0?{t:'0',c:COL[ref],cls:'openv'+(inK?'':' outk')}:{t:EF.fing[s],c:COL[ref],cls:(ref===0?'root':'')+(inK?'':' outk')});continue;}
        if(f===0&&EV[s]===null){dot(c,{t:'×',cls:'mute'});continue;}
        dot(c,inC?{t,c:COL[ref],cls:(ref===0?'root':'')+ghost+' under'}:null); continue;
      }
      if(inC) dot(c,{t,c:COL[ref],cls:(ref===0?'root':'')+(inK?'':' outk')+ghost+vc});
      else if(inO) dot(c,{t,cls:'pass'+ghost+vc});
      else dot(c,vc?{t,cls:'pass'+ghost+vc}:null);
      continue;
    }
    if(st.mode==='explore'||picking()){
      c.classList.toggle('out',!cur.whole&&!inWin(f)&&!picking());
      if(FC){ // the notes you hold stand out, in the chord's colors; the rest of the scale fades behind them
        const n=pc(s,f), kiv=(n-cur.key+12)%12, ok=F.fam!=='chrom'&&!cur.set.has(kiv)?' outk':'';
        if(FC.fr[s]===f){
          if(!FC.ch){dot(c,{t:cbSp(n),cls:'fcq'+ok}); continue;} // not a chord: plain dots with their note names
          const civ=(n-FC.ch.root+12)%12, FL=saved.lkFing&&saved.lkFlab, t=saved.labels==='notes'?fcNote(FC.ch,n):chordIv(FC.ch,civ)[0];
          dot(c,f===0?{t:FL?'':t,c:COL[civ],cls:'openv'+ok,tag:FL?chordIv(FC.ch,civ)[0]:''}:{t:FL?(FCF?FCF.fing[s]:''):t,c:COL[civ],cls:'fing'+(civ===0?' root':'')+ok,tag:FL?chordIv(FC.ch,civ)[0]:''}); continue;}
        if(!FC.N.length){dot(c,exploreDot(s,f)); continue;} // nothing fretted: the scale on its own, as Explore always draws it
        if(f===0&&FC.fr[s]==null){dot(c,{t:'×',cls:'mute'}); continue;}
        if(FC.ch&&saved.xHeard){dot(c,null); continue;} // Only heard notes: nothing but what the shape sounds
        if(FC.ch&&(cur.whole||inWin(f))){const ct=xToneDot(s,f,FC.ch); if(ct){dot(c,ct); continue;}} // the chord's notes elsewhere, a step quieter than the ones you hold
        if(!FC.ch){dot(c,exploreDot(s,f)); continue;} // not a chord: the scale stays as it is, the notes you hold sit on top
        dot(c,(cur.whole||inWin(f))&&cur.set.has(kiv)?{t:'',c:COL[kiv],cls:'under'}:null); continue;
      }
      if(!st.lkHov&&cbXRing(s,f)){const x=st.cbx.b, on=x.spot&&x.spot.s===s&&x.spot.f===f; dot(c,{t:saved.labels==='notes'?noteName(pc(s,f)):cbSp(x.root),cls:'rpick'+(on?' root':'')}); continue;} // step 1 of the chord builder: the root's spots on the 6th, 5th and 4th strings
      if(BS&&inWin(f)){const iv=ivOf({s,f},cur.key); if(!cur.set.has(iv)){dot(c,null);continue;}
        const t=saved.labels==='notes'?noteName(pc(s,f)):lab(iv)[0];
        const mc=modeColor(), m=mc&&mc.iv===iv?' mcol':''; dot(c,BS.frets[s]===f?{t,c:COL[iv],cls:(iv===0?'root ':'')+'bshape'+m}:{t,cls:'pass'+m}); continue;}
      dot(c,LK?lkDot(s,f,LK):exploreDot(s,f));
    }else if(st.mode==='drill'){
      const out=!inWin(f); c.classList.toggle('out',out);
      const inV=cur.voicing&&cur.voicing.frets[s]===f;
      if(PV&&PV.voicing.frets[s]===f){ // the next chord's preview sits on top
        dot(c,f>0?{t:fingLab()?(PF?PF.fing[s]:''):chordLab(PV.ch,s,f),c:COL[(pc(s,f)-(D.ref==='chord'?PV.ch.root:cur.key)+12)%12],cls:'nextv'}:inV&&FA?{t:'',c:COL[drillLabel({s,f}).ref],cls:'openv nexto'}:{t:'',cls:'blank nexto'});
        continue;}
      const put=(c,d)=>dot(c,d&&PV?{...d,cls:(d.cls||'')+' fadeprev'}:d);
      const isNow=same(nowN,s,f)||(nowN&&nowN.chord&&inV), isNext=same(nextN,s,f)||(nextN&&nextN.chord&&inV);
      const ivK=ivOf({s,f},cur.key), isC=cur.chordPcs.has(pc(s,f)), inS=dset().has(ivK)||(D.line==='prog'&&isC);
      if(FA){
        if(hideAll){dot(c,null);continue;}
        const {ref,t}=drillLabel({s,f}), ok=F.fam!=='chrom'&&!cur.set.has(ivK)?' outk':'';
        if(inV){ // the chord you hold stands out; Labels only changes what its dots say
          const more=(isNow?' now':'')+(st.flashUntil>Date.now()?' vc':'')+ok, FL=fingLab();
          put(c,f===0?{t:FL?'':t,c:COL[ref],cls:'openv'+more}:{t:FL?FA.fing[s]:t,c:COL[ref],cls:'fing'+(ref===0?' root':'')+more});
          continue;
        }
        if(f===zoom[0]&&cur.voicing.frets[s]===null){put(c,{t:'×',cls:'mute'}); continue;}
        put(c,!out&&inS?{t:'',c:COL[ref],cls:'under'+ok}:null); // the rest of the scale, faded and unlabeled behind the chord
        continue;
      }
      if(!isNow&&!isNext&&(out||!inS||(played&&!(inV&&D.pad)&&!played.has(s+':'+f)))){dot(c,null);continue;}
      const {t,c:col,cls:look}=lineDot(s,f);
      let show=true;
      if(st.playing&&st.idx>=0){
        if(D.guide==='next') show=isNow||isNext;
        if(D.guide==='blind') show=false;
      }
      if(!show){dot(c,null);continue;}
      let cls=look;
      if(isNow) cls+=' now'; else if(isNext&&D.guide!=='full') cls+=' nextup';
      if(st.flashUntil>Date.now()&&cur.voicing&&cur.voicing.frets[s]===f) cls+=' vc';
      put(c,{t,c:col,cls});
    }else{ // the quiz: shade the frets outside the position, as Explore and Drill do
      c.classList.toggle('out',!cur.whole&&!inWin(f));
      dot(c,quizDot(s,f));
    }
  }
  lkLines();
}
function ctx(key){return F.fam==='chrom'?'':` in ${keyName(key)} ${modeName()}`;}
function renderPrompt(){
  const q=st.q;
  promptEl.hidden=false;
  if(st.mode==='drill'&&gpView()){promptEl.hidden=true; return;}
  if(st.mode==='practice'){promptEl.hidden=true; return;}
  if(st.mode==='songs'){promptEl.hidden=true; return;}
  if(st.mode==='drill'){
    if(picking()){promptEl.innerHTML=`<span class="big">☝</span><span>${tapWord()} where your index finger sits. The drill uses the 5 frets from there.</span>`;return;}
    promptEl.hidden=true; updateLive(); return; // the song sheet and the practice bar say what's playing
  }
  const E=exSong();
  if(E&&E.c&&wide){promptEl.hidden=true; return;} // the card beside the neck explains the chord and the note you clicked
  if(E&&E.c){
    const t=st.exTap;
    promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${esc(E.sel)}</span><span>`+(t!=null
      ?`<b>${exNote(E,t)}</b> is the ${exDeg(E,t)[1]} of ${esc(E.sel)}${E.c.rel.includes((t-E.c.root+12)%12)?', one of its notes':''}, and ${E.scale.includes((t-E.key+12)%12)?`the ${labIn((t-E.key+12)%12,new Set(E.scale))[1]} of ${E.kname}`:`outside ${E.kname}`}.`
      :`${esc(E.c.roman)} in ${E.kname}. ${tapWord()} a note to see what it is here.`)+`</span>`;
  }else if(E){
    promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${E.sp(E.key)}</span><span>${esc(E.sk.name)} has no chords yet, so this shows the ${songKey(E.sk)} scale.</span>`;
  }else if(st.mode==='explore'){
    if(wide) promptEl.hidden=true; // the card beside the neck says it
    else if(fcOn()){const X=fcNow(); promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${X.ch?esc(X.ch.name):'?'}</span><span>Tap a fret to change that string’s note.</span>`;}
    else if(lkSel()!==null){const p=lkSel(), iv=(p-cur.key+12)%12, L=lab(iv);
      promptEl.innerHTML=`<span class="big" style="color:${COL[iv]}">${noteName(p)}</span><span>${iv?`The ${L[0]} of ${lkScale()}: a ${L[1]}, ${iv} half step${iv>1?'s':''} above ${keyName()}.`:`The root of ${lkScale()}.`} Tap it again to clear.</span>`;}
    else promptEl.innerHTML=`<span class="big" style="color:var(--gold)">${keyName()}</span><span>${lkLocked()?'Tap any note to see how it fits the key.':'Tap any note to make it the key.'}${cur.whole?'':' Faded notes sit outside the position.'}</span>`;
  }else if(wide){
    promptEl.hidden=true; // the card beside the neck asks the question
  }else if(st.mode==='name'){
    const rn=keyName(q.key), L=lab(q.iv);
    promptEl.innerHTML=q.answered
      ?`<span class="big" style="color:${COL[q.iv]}">${L[0]}</span><span>${q.picked===q.iv?'Right.':'Not quite.'} It's the ${term(IVKEY[q.iv],L[1])}${ctx(q.key)}, ${q.iv} half step${q.iv===1?'':'s'} above the root: ${noteName((q.key+q.iv)%12,q.key)}.</span>`
      :`<span class="big">?</span><span>Which degree is the ?${ctx(q.key)}?<br><span class="sub">Counted up from ${rn}, in any octave.</span></span>`;
  }else{
    const L=lab(q.iv);
    const res=q.answered?(q.picked&&ivOf(q.picked,q.key)===q.iv?'Right. ':'Faded dots show where it was. '):'';
    promptEl.innerHTML=`<span class="big" style="color:${COL[q.iv]}">${L[0]}</span><span>${res}Find the ${term(IVKEY[q.iv],L[1])}${ctx(q.key)}${cur.whole?' anywhere':' in the lit frets'}.</span>`;
  }
}
// How to find it: the shapes that put each degree a few frets from the root, read off standard tuning, where
// neighbouring strings are a 4th apart (5 half steps) except G to B, a major 3rd (4)
function shapeText(k,d){
  const fr=d===0?'same fret':`${Math.abs(d)} fret${Math.abs(d)===1?'':'s'} ${d>0?'up':'down'}`;
  if(!k) return `Same string, ${d<0?`${Math.abs(d)} fret${d===-1?'':'s'} below R`:fr}`;
  return `${Math.abs(k)} string${Math.abs(k)===1?'':'s'} ${k>0?'higher':'lower'}, ${fr}`;
}
function ivShapeList(n){ // the shapes How to find it lists for an interval: [strings higher, frets up], counting every string pair as a 4th
  const out=[], same=n%12; // same string: up to 5 frets above R, or a 7th just below it
  if(same>=1&&same<=5) out.push([0,same]); else if(same>=10) out.push([0,same-12]);
  const more=[];
  for(const k of [1,-1,2,-2]){let d=((n-5*k)%12+12)%12; if(d>5) d-=12; if(Math.abs(d)<=3) more.push([k,d]);}
  more.sort((a,b)=>Math.abs(a[1])-Math.abs(b[1]));
  return [...out,...more].slice(0,3);
}
function ivShapes(n){return ivShapeList(n).map(([k,d])=>shapeText(k,d));}
function shapeFits(n,r,t){ // a listed shape takes you from R to this note, with the G–B shift the guide describes
  return ivShapeList(n).some(([k,d])=>{const gb=k>0&&r.s<=3&&r.s+k>=4?1:k<0&&r.s>=4&&r.s+k<=3?-1:0; return t.s-r.s===k&&t.f===r.f+d+gb;});
}
function howtoHTML(){
  const find=st.mode==='find';
  const rows=[...cur.allowed,12].map(i=>{const L=i===12?['8','Octave']:lab(i), c=COL[i%12];
    return `<div class="hrow"><span class="hdeg" style="--c:${c}">${L[0]}</span><div><b>${L[1][0].toUpperCase()+L[1].slice(1)}</b>${ivShapes(i).map(t=>`<small>${t}</small>`).join('')}</div></div>`;}).join('');
  return fold('howto','How to find it',`<p class="hint">Find R first, then ${find?'pick the shape for the degree you\u2019re asked for':'match the ? to a shape'}. Higher means the next thinner string.</p>${rows}
    <p class="hgb"><b>G and B strings:</b> any shape that crosses between them moves one fret. Going up to the B string, add a fret (1 string higher, 1 fret down becomes the same fret). Coming down from B to G, take one away.</p>`);
}
function quizCardHTML(){
  // Quiz's card beside the neck, in the same shape as Explore's note card: the question, then once it's answered (or, in
  // Find it, as soon as the degree is known) what the degree is and how to find it from R; the shapes for every degree fold away
  const q=st.q, L=lab(q.iv), r=keyName(q.key), n=noteName((q.key+q.iv)%12,q.key), Lc=L[1][0].toUpperCase()+L[1].slice(1);
  const hs=`${q.iv} half step${q.iv===1?'':'s'} above ${r}`, what=lkWhat(q.iv,n,r,q.key);
  const all=fold('qall','All the shapes',`<p class="hint">Find R first, then ${st.mode==='find'?'pick the shape for the degree you\u2019re asked for':'match the ? to a shape'}. Higher means the next thinner string.</p>${[...cur.allowed,12].map(i=>{const M=i===12?['8','Octave']:lab(i);
    return `<div class="hrow"><span class="hdeg" style="--c:${COL[i%12]}">${M[0]}</span><div><b>${M[1][0].toUpperCase()+M[1].slice(1)}</b>${ivShapes(i).map(t=>`<small>${t}</small>`).join('')}</div></div>`;}).join('')}`);
  const tail=`${quizKey()}${all}`;
  if(st.mode==='name'){
    if(!q.answered) return `<div class="xnote"><div class="vc-head"><b>?</b><span class="qh">Which degree is the ?${ctx(q.key)}?</span></div>
      <p class="hint">Counted up from ${r}, in any octave. Find R first, then match the ? to a shape. Higher means the next thinner string.</p>${tail}</div>`;
    const ok=q.picked===q.iv;
    return `<div class="xnote"><div class="vc-head"><b>${n}</b><span class="hdeg" style="--c:${COL[q.iv]}">${L[0]}</span><span class="qh">${ok?'Right':'Not quite'}: it’s the ${term(IVKEY[q.iv],L[1])}</span></div>
      <p>${Lc}: ${hs}${ok?'':`. You picked ${lab(q.picked)[0]}`}.</p>${what?`<p>${what}</p>`:''}${findFromR(q.iv)}${tail}</div>`;
  }
  const res=q.answered?(q.picked&&ivOf(q.picked,q.key)===q.iv?'<p><b>Right.</b></p>':'<p><b>Not quite.</b> Faded dots show where it was.</p>'):'';
  return `<div class="xnote"><div class="vc-head"><b style="color:${COL[q.iv]}">${L[0]}</b><span class="qh">Find the ${term(IVKEY[q.iv],L[1])}${ctx(q.key)}${cur.whole?' anywhere':' in the lit frets'}.</span></div>
    ${res}<p>${Lc}: ${hs}.</p>${what?`<p>${what}</p>`:''}${findFromR(q.iv)}${tail}</div>`;
}
function renderHowto(){
  const el=document.getElementById('howto'), show=wide&&(st.mode==='name'||st.mode==='find')&&!!st.q;
  el.hidden=!show; el.innerHTML=show?quizCardHTML():'';
}
function finger(n){
  // a note of the chord shape you're holding takes that shape's finger, as the Fingers labels on the neck show it
  const v=chordPlay()&&!n.run&&(n.v||cur.voicing);
  if(v&&v.frets[n.s]===n.f){const F=fingering(v.frets); if(F) return n.f===0?'o':String(F.fing[n.s]);}
  const lo=n.lo??cur.lo; // a whole-neck run fingers each note in its own box
  if(lo===0) return n.f===0?'o':String(Math.min(4,n.f));
  const o=n.f-lo; return o<0?'1':o>=4?'4+':String(o+1);
}
function chordTones(){ // the chord on the key, as Drill builds its I chord: stacked scale degrees, or the fullest chord a smaller scale holds
  const A=[...cur.set].sort((a,b)=>a-b);
  if(A.length===7) return [A[2],A[4],A[6]];
  if(F.fam!=='chrom'&&cur.chords&&cur.chords.length){const I=cur.chords[0], up=cur.chords.filter(c=>I.rel.every(x=>c.rel.includes(x))); return up.reduce((a,b)=>b.rel.length>a.rel.length?b:a).rel.slice(1);}
  const pick=o=>o.find(x=>cur.set.has(x));
  return [pick([4,3]),pick([7,6,8]),pick([10,11,9])].filter(x=>x!==undefined);
}
// which finger frets each note of a voicing (1 index to 4 pinky): 1 takes the lowest fret and lies flat as a barre when it
// must hold several strings there; the others follow fret by fret, skipping a finger over a two-fret stretch when one is spare
function fingering(frets){
  const key=frets.map(f=>f===null?'x':f).join('');
  if(FTAB[key]) return {fing:FTAB[key].slice(),barre:null};
  const fing=frets.map(f=>f===null?null:f===0?0:undefined);
  const fr=frets.map((f,s)=>({s,f})).filter(n=>n.f!==null&&n.f>0);
  if(!fr.length) return {fing,barre:null};
  const mn=Math.min(...fr.map(n=>n.f)), atMin=fr.filter(n=>n.f===mn), top=Math.max(...fr.map(n=>n.s));
  let barre=null, rest=fr, next=1;
  if(atMin.length>=2){
    const a=atMin[0].s, b=atMin[atMin.length-1].s;
    const flat=frets.slice(a,b+1).every(f=>f!==null&&f>=mn); // nothing open or muted under the barre
    if(flat&&(fr.length>4||(fr.length===4&&b===top))){barre={f:mn,a,b}; rest=fr.filter(n=>n.f!==mn); atMin.forEach(n=>fing[n.s]=1); next=2;}
  }
  rest=rest.slice().sort((x,y)=>x.f-y.f||x.s-y.s);
  if(rest.length>5-next) return null; // more than four fingers: no fingering to show
  let spare=5-next-rest.length;
  rest.forEach((n,i)=>{
    if(i||barre){const df=n.f-(i?rest[i-1].f:mn); if(df>=2&&spare>0){next++; spare--;}}
    fing[n.s]=next++;
  });
  if(!barre&&atMin.length===2&&fr.length===4&&atMin[1].s===top&&fr.every(n=>n.f===mn||n.s>atMin[0].s&&n.s<atMin[1].s)){
    const a=atMin[0].s, b=atMin[1].s; [fing[a],fing[b]]=[fing[b],fing[a]]; // a drop-3 shape such as 3x443x: the index takes the higher string (2x341x)
  }
  return {fing,barre};
}
// what each finger does going from one voicing to the next
function fingerMoves(v1,v2){
  const A=fingering(v1.frets),B=fingering(v2.frets); if(!A||!B) return null;
  const at=(F,v,k)=>F.fing.map((x,s)=>x===k?{s,f:v.frets[s]}:null).filter(Boolean);
  const keep=[],move=[],lift=[],put=[];
  for(let k=1;k<=4;k++){
    const p=at(A,v1,k), q=at(B,v2,k);
    if(!p.length&&!q.length) continue;
    if(!q.length){lift.push(k);continue;}
    if(!p.length){put.push([k,q]);continue;}
    if(p.length===q.length&&p.every((x,i)=>x.s===q[i].s&&x.f===q[i].f)) keep.push(k); else move.push([k,p,q]);
  }
  return {keep,move,lift,put,A,B};
}
const chordPlay=()=>st.mode==='drill'&&D.line==='prog'&&!!cur.prog&&['strum','arp','both','mix','triads'].includes(D.plan);
const fingOn=()=>chordPlay()&&!!cur.voicing&&!picking(); // a held chord: its shape stands out on the neck, the scale faded behind it, whatever the labels say
const fingLab=()=>fingOn()&&saved.fing!==false; // Labels: Fingers puts finger numbers on the shape's dots
function chordLab(ch,s,f){ // a dot's label for a chord that isn't the one held (the next chord's preview), as the Labels choice reads it
  const p=pc(s,f); if(saved.labels==='notes') return noteName(p);
  if(D.ref==='chord'){const iv=(p-ch.root+12)%12; return chordIv(ch,iv)[0];} return lab((p-cur.key+12)%12)[0];
}
const progSame=(a,b)=>!!a&&!!b&&a.ch.name===b.ch.name&&(a.voicing?a.voicing.frets.join():'')===(b.voicing?b.voicing.frets.join():''); // the same chord in the same shape
const nextProg=()=>{ // the next chord that differs from the one you hold (another bar of the same chord is no change)
  if(!cur.prog||cur.prog.length<2) return null;
  for(let i=1;i<cur.prog.length;i++){const p=cur.prog[(cur.pci+i)%cur.prog.length]; if(!progSame(p,cur.prog[cur.pci])) return p;}
  return null;
};
// the next chord previews on the neck in the last beat before a change (stopped, the Next button holds it): it shows as
// dark dots with its fingers and dark rings on its open strings, while the chord you hold fades back
function previewNow(){
  const nx=nextProg(); if(!nx||!nx.voicing||!fingOn()) return false;
  if(!(st.playing||st.paused)||st.idx<0) return !!st.showNext;
  const n=st.seq[st.idx]; if(!n) return false;
  const k0=st.seq.findIndex(x=>x.bar===n.bar), len=st.seq.filter(x=>x.bar===n.bar).length;
  const after=st.seq.find((x,i)=>i>st.idx&&x.bar!==n.bar)||st.seq[0];
  if(after&&progSame(cur.prog[after.ci],cur.prog[n.ci])) return false; // another bar of this chord comes first
  return st.idx-k0>=len-Math.max(1,Math.round(len/4));
}
function updNextTag(on){
  const nx=st.mode==='drill'&&fingOn()&&D.guide!=='blind'?nextProg():null, stopped=!(st.playing||st.paused)||st.idx<0;
  const show=!!(nx&&nx.voicing)&&(stopped||on);
  nextTagEl.hidden=!show; if(!show) return;
  nextTagEl.textContent=on?`Next: ${nx.ch.name}`:`Show next: ${nx.ch.name}`; nextTagEl.setAttribute('aria-pressed',String(!!on));
  nextTagEl.dataset.tip=on?`<b>${esc(nx.ch.name)}</b> comes next: dark dots show its fingers, dark rings its open strings.${stopped?' Click to hide it.':''}`:`Show where your fingers go for <b>${esc(nx.ch.name)}</b>, the next chord. While you play it shows in the last beat before the change.`;
}
function voiceSVG(v,root=cur.chord.root,ch=cur.chord,lab=null,ring=null,from=null){ // ring: a pitch class to circle, as Explore circles the note you clicked; from: the first fret to draw, so shapes in one position line up // lab(s,f) gives {ref,t} for the degree under each string
  const degs=v.frets.map((f,s)=>{if(f===null) return '×'; if(lab) return lab(s,f).t; const iv=(pc(s,f)-root+12)%12; return ch&&ch.root===root?chordIv(ch,iv)[0]:IV[iv][0];});
  return uprightSVG(v.frets,degs,{ring:ring===null?null:v.frets.map((f,s)=>f!==null&&pc(s,f)===ring),from});
}
// the standard upright chord diagram, as in a chord book: low E on the left, the nut (or the first fret's number) on top,
// fingers 1 to 4 on the dots with the barre as one bar, × and open rings above, and each string's degree below
function uprightSVG(fr,degs,o={}){
  const X=[24,48,72,96,120,144], top=34, FH=28, more=o.more||[], fz=fr.filter(f=>f!==null&&f>0).concat(more.map(m=>m.f).filter(f=>f>0)), mx=fz.length?Math.max(...fz):0, mn=fz.length?Math.min(...fz):1;
  const base=mx<=4?1:mn, rows=Math.max(4,mx-base+1), H=top+rows*FH+30;
  const FG=fingering(fr), B=FG&&FG.barre, y=f=>top+(f-base+0.5)*FH;
  let g=`<svg class="updiag" viewBox="0 0 206 ${H}" role="img" aria-label="Chord diagram, ${esc(fretText(fr))}${base>1?', from fret '+base:''}">`;
  g+=`<rect x="${X[0]}" y="${base===1?top-4:top-1}" width="${X[5]-X[0]}" height="${base===1?6:2}" style="fill:var(--ink)"/>`;
  for(let k=1;k<=rows;k++) g+=`<line x1="${X[0]}" x2="${X[5]}" y1="${top+k*FH}" y2="${top+k*FH}" style="stroke:var(--muted)" opacity=".7"/>`;
  X.forEach(x=>g+=`<line x1="${x}" x2="${x}" y1="${top}" y2="${top+rows*FH}" style="stroke:var(--muted)" opacity=".7"/>`);
  if(base>1) g+=`<text x="${X[5]+16}" y="${top+FH/2+5}" font-size="13" style="fill:var(--muted)">${base}fr</text>`;
  const rg=o.ring||[];
  fr.forEach((f,s)=>{const x=X[s];
    if(f===null){g+=`<text x="${x}" y="${top-12}" font-size="14" text-anchor="middle" style="fill:var(--ink)">×</text>`; return;}
    if(f===0){g+=`<circle cx="${x}" cy="${top-16}" r="6" fill="none" style="stroke:var(${rg[s]?'--gold':'--ink'})" stroke-width="${rg[s]?2.6:1.6}"/>`; return;}
    if(rg[s]) g+=`<circle cx="${x}" cy="${y(f)}" r="14" fill="none" style="stroke:var(--gold)" stroke-width="2.6"/>`;
    if(B&&f===B.f&&s>=B.a&&s<=B.b) return;
    const n=FG?FG.fing[s]:'';
    g+=`<circle cx="${x}" cy="${y(f)}" r="10" style="fill:var(--ink)"/><text x="${x}" y="${y(f)+4.5}" font-size="12" font-weight="700" text-anchor="middle" style="fill:var(--surface)">${n||''}</text>`;
  });
  if(B) g+=`<rect x="${X[B.a]-10}" y="${y(B.f)-10}" width="${X[B.b]-X[B.a]+20}" height="20" rx="10" style="fill:var(--ink)"/><text x="${X[B.a]}" y="${y(B.f)+4.5}" font-size="12" font-weight="700" text-anchor="middle" style="fill:var(--surface)">1</text>`;
  for(const m of more) g+=m.f===0?`<circle cx="${X[m.i]}" cy="${top-16}" r="6" fill="none" style="stroke:var(--ink)" stroke-width="1.6"/>`:`<circle cx="${X[m.i]}" cy="${y(m.f)}" r="10" style="fill:var(--ink)"/>`; // a second note on the string: a dot of its own (its finger is the hand's to pick)
  degs.forEach((d,s)=>g+=`<text x="${X[s]}" y="${H-10}" font-size="12" text-anchor="middle" style="fill:var(--muted)">${esc(String(d))}</text>`);
  return g+'</svg>';
}
function ctileHTML(c,name,frets,roman=c.roman,extra=''){ // a chord tile, the same in Songs, Drill and Explore: diagram, name and numeral, shape
  return `${frets?voiceSVG({frets},c.root,c):'<span class="xnone">No shape</span>'}<span class="ct-h"><b>${esc(name)}${roman?`<span class="rn">${roman}</span>`:''}</b>${frets?`<code>${fretText(frets)}</code>`:''}</span>${extra}`;
}
function chordFormula(v){
  const rel=cur.chord.rel, sym=r=>chordIv(cur.chord,r)[0];
  const played=v?new Set(v.frets.map((f,s)=>f===null?null:(pc(s,f)-cur.chord.root+12)%12)):null;
  const chips=rel.map(r=>{const off=played&&!played.has(r);
    return `<span class="fchip${off?' off':''}" style="--c:${COL[r]}" data-tip="<b>${sym(r)}</b>: ${r?chordIv(cur.chord,r)[1]+', '+(/9$/.test(sym(r))?r+12:r)+' half step'+(r===1?'':'s')+' above the root':'the root'}${off?'. This voicing leaves it out.':''}">${sym(r)}</span>`;}).join('');
  const STEP={1:'m2',2:'M2',3:'m3',4:'M3',5:'P4',6:'TT',7:'P5'};
  const ladder=rel.map((r,i)=>{
    const deg=`<span class="st-deg" style="color:${COL[r]}">${sym(r)}</span>`;
    if(!i) return deg;
    const d=r-rel[i-1], k=STEP[d];
    return `<span class="st-step">${k?term(k,k):d}<small>+${d}</small></span>${deg}`;
  }).join('');
  const omitted=played?rel.filter(r=>!played.has(r)).map(sym):[];
  return `<div class="vc-formula"><p class="st-lab">${term('formula','Formula')} <span>(${term(qualityTerm(cur.chord),GLOSS[qualityTerm(cur.chord)].t)})</span></p><div>${chips}</div>
    <p class="st-lab">${term('stack')}, counted in ${term('half','half steps')}</p><div class="stack">${ladder}</div>
    ${omitted.length?`<p>This ${term('voicing')} leaves out the ${omitted.join(', ')}.</p>`:''}</div>`;
}
function renderVoice(){
  const el=document.getElementById('voiceCard');
  if(st.mode==='drill'&&gpView()){el.hidden=true; el.innerHTML=''; return;} // a file's notes have no chord card
  if(wide&&exSong()&&exSong().c){el.hidden=false; el.innerHTML=exCard(exSong(),true); return;}
  if(wide&&st.mode==='explore'&&!exSong()){ // Explore's card: the key and how to read the neck
    if(fcOn()){el.hidden=false; el.innerHTML=fcCardHTML(); return;}
    const PX=lkSel()===null&&st.lkPin&&lkPinned();
    if(PX){el.hidden=false; el.innerHTML=`${lkChordCardHTML(PX)}${exploreKey()}<div class="kc-under">${keyCardHTML(true)}</div>`; return;}
    el.hidden=false; el.innerHTML=lkSel()!==null?lkNoteHTML(lkSel()):`${keyCardHTML()}${exploreKey()}<p class="hint vc-tap">${lkLocked()?'Click any note to see how it fits the key and the chords that use it.':'Click any note to make it the key.'}</p>`; return;}
  const show=wide&&st.mode==='drill'&&!picking()&&D.line!=='prog';
  el.hidden=!show; if(!show) return;
  const v=cur.voicing;
  const ctxt=`${F.fam==='chrom'?'':' in '+keyName()+' '+modeName()}`;
  const head=`<div class="vc-head"><b>${cur.chord.name}</b><b class="rn term" data-term="roman" tabindex="0">${cur.chord.roman}</b><span>${ctxt.trim()}</span></div>`;
  const built=`How ${cur.chord.name} is built`;
  if(!v){el.innerHTML=`${head}${dotsFold()}${fold('vbuilt',built,chordFormula(null))}<p>No playable voicing with the root in the bass fits ${cur.whole?'anywhere on the neck':`frets ${cur.lo}–${cur.hi}. Try the next position`}.</p>`;return;}
  const tabTxt=v.frets.some(f=>f!==null&&f>9)?v.frets.map(f=>f===null?'x':f).join(' '):v.frets.map(f=>f===null?'x':f).join('');
  el.innerHTML=`${head}${dotsFold()}${fold('vbuilt',built,`<p class="vc-shape">${v.own?esc(v.name):`${v.name.startsWith('Drop')?term('drop3',v.name):v.name.startsWith('Found')?v.name:term('shape',v.name)}, frets ${vFrets(v)}`}</p>
    ${chordFormula(v)}`)}
    <button class="vc-diag" aria-label="Play ${cur.chord.name} and show it on the neck">${voiceSVG(v,undefined,undefined,(s,f)=>drillLabel({s,f}))}</button>
    <p><code>${tabTxt}</code><br>${tapWord()} the diagram to hear it and see it on the neck.</p>`;
}
document.getElementById('voiceCard').addEventListener('click',e=>{
  if(e.target.closest('[data-act]')){onClick(e); return;}
  const rb=e.target.closest('[data-rn]');
  if(rb){D.chord=+rb.dataset.rn; refresh(); save(); regen(); return;}
  const ed=e.target.closest('[data-cpedit]');
  if(ed){cpOpen('drill',+ed.dataset.cpedit); return;}
  const pb=e.target.closest('[data-pci]');
  if(pb){showProgChord(+pb.dataset.pci); return;}
  if(!e.target.closest('.vc-diag')) return;
  ensureAC(); strum(ac.currentTime+0.02,0.2);
  st.flashUntil=Date.now()+1600; renderBoard(); setTimeout(renderBoard,1650);
});
function showProgChord(i){
  // outside play, look at (and hear) any chord of the progression
  if(st.playing||!cur.prog[i]) return;
  setProgChord(i); st.paused=false; st.idx=-1; render();
  if(cur.voicing){try{ensureAC(); strum(ac.currentTime+0.02,0.2);}catch(err){}}
}
function progTab(el){
  const keep=cur.pci, P=curPat();
  el.innerHTML='<div class="tabin">'+st.seq.map((n,j)=>{
    const cls=j===0?'':(n.k===0?' bar':(n.k%(n.n/4)===0?' beat':''));
    setProgChord(n.ci);
    if(n.chord){
      const L=countLabels(n.n), arrow=n.strum==='m'?'×':(n.down??n.k%2===0)?'↓':'↑', ghost=n.strum==='.';
      let rows=''; for(let s=5;s>=0;s--){const f=(n.v||cur.voicing).frets[s]; rows+=`<span class="ln">${n.v?(f!==null?'<b>'+f+'</b>':''):!n.head?'':f!==null?'<b>'+f+'</b>':'<b class="mx">x</b>'}</span>`;}
      return `<div class="tcol strumcol${n.head?' chordcol':''}${ghost?' ghost':''}${n.strum==='>'?' acc':''}${cls}" data-j="${j}">${rows}<span class="dg">${arrow}</span><span class="fg">${n.head?cur.chord.roman:L[n.k]}</span></div>`;
    }
    if(n.rest) return `<div class="tcol${cls}" data-j="${j}">${'<span class="ln"></span>'.repeat(6)}<span class="dg">·</span><span class="fg"></span></div>`;
    const {ref,t}=drillLabel(n);
    let rows=''; for(let s=5;s>=0;s--) rows+=`<span class="ln">${s===n.s?`<b>${n.sl?`<i class="sl">${n.sl}</i>`:''}${n.f}</b>`:''}</span>`;
    const head=n.head&&!(j>0&&st.seq[j-1].ci===n.ci&&st.seq[j-1].chord); // name the chord when no strum bar just did
    return `<div class="tcol${head?' chordcol':''}${cls}" data-j="${j}">${rows}<span class="dg" style="color:${COL[ref]}">${t}</span><span class="fg">${head?cur.chord.roman:n.pk||finger(n)}</span></div>`;
  }).join('')+'</div>';
  setProgChord(keep);
}
function renderTab(){
  const el=document.getElementById('tab'); if(!el) return;
  if(D.line==='prog'){ if(cur.prog) progTab(el); else el.innerHTML=''; drawLoop(); updateTab(); lsTabMarksD(); return; }
  const sub=D.sub;
  el.innerHTML='<div class="tabin">'+st.seq.map((n,j)=>{
    const cls=j===0?'':(j%(sub*4)===0?' bar':(j%sub===0?' beat':''));
    if(n.rest) return `<div class="tcol${cls}" data-j="${j}">${'<span class="ln"></span>'.repeat(6)}<span class="dg" style="color:var(--muted)">·</span><span class="fg"></span></div>`;
    if(n.chord){
      let rows=''; for(let s=5;s>=0;s--){const f=cur.voicing.frets[s]; rows+=`<span class="ln">${f===null?'<b class="mx">x</b>':'<b>'+f+'</b>'}</span>`;}
      return `<div class="tcol chordcol${cls}" data-j="${j}">${rows}<span class="dg" style="color:var(--gold)">${cur.chord.roman}</span><span class="fg">strum</span></div>`;
    }
    const {ref,t}=drillLabel(n);
    let rows=''; for(let s=5;s>=0;s--) rows+=`<span class="ln">${s===n.s?`<b>${n.sl?`<i class="sl">${n.sl}</i>`:''}${n.f}</b>`:''}</span>`;
    return `<div class="tcol${cls}" data-j="${j}">${rows}<span class="dg" style="color:${cur.chordPcs.has(pc(n.s,n.f))?COL[ref]:'var(--muted)'}">${t}</span><span class="fg">${n.pk||''}${finger(n)}</span></div>`;
  }).join('')+'</div>';
  drawLoop(); updateTab(); lsTabMarksD();
}
function updateTab(){
  const el=document.getElementById('tab'); if(!el) return;
  el.querySelectorAll('.tcol.now').forEach(c=>c.classList.remove('now'));
  if((!st.playing&&!st.paused)||st.idx<0){ if(!st.lpDrag) el.scrollLeft=loopOn()?Math.max(0,loopX(st.loop.a)-40):0; return;}
  if(st.lpDrag) return;
  const c=el.querySelector(`[data-j="${st.idx}"]`);
  if(c&&st.lpDrag){c.classList.add('now'); return;} // while an edge is dragged, the tab stays where you hold it
  // follow along: when the note now nears an edge, slide so it sits a third of the way in, with what's next in view
  if(c&&!st.lpDrag){c.classList.add('now'); const R=el.getBoundingClientRect(), r=c.getBoundingClientRect();
    if(r.left<R.left+8||r.right>R.left+R.width*.8){const x=Math.max(0,el.scrollLeft+r.left-R.left-R.width/3); try{el.scrollTo({left:x,behavior:'smooth'});}catch(e){el.scrollLeft=x;}}}
}
// Quiz's toolbar: Name it or Find it on the left, the score and Reset on the right
const quizBar=()=>`<div class="toolbar"><div class="tl">${seg('Quiz','quiz',[['name','Name it'],['find','Find it']],st.mode)}</div>
  <div class="tr"><span class="qscore" id="qscore">${saved.total?`<b>${saved.hits}/${saved.total}</b> right · streak <b>${saved.streak}</b>`:'No answers yet'}</span><button class="chip" data-act="reset">Reset</button></div></div>`;
const quizNext=()=>`<button class="btn qnext${st.q&&st.q.answered?' primary':' quiet'}" data-act="next">${st.q&&st.q.answered?'Next':'Skip'}</button>`;
const tapWord=(cap=true)=>wide?(cap?'Click':'click'):(cap?'Tap':'tap'); // desktop hints say click, phone hints say tap
function seg(label,act,list,v){return `<div class="segw" role="group" aria-label="${label}"><span class="seglab">${label}</span><div class="seg">`+list.map(([k,l])=>`<button data-act="${act}" data-v="${k}" aria-pressed="${k===v}">${l}</button>`).join('')+'</div></div>';}
function opts(list,v){return list.map(([k,l])=>`<option value="${k}"${String(k)===String(v)?' selected':''}>${l}</option>`).join('');}
function rgridHTML(P,act='rstep',extra=''){
  const per=P.res/4, L=countLabels(P.res);
  return P.steps.split('').map((c,k)=>{
    const kd=stepKind(c), dn=stepDown(c,k), cls=(k%per===0?' beat onbeat':'')+({'.':' ghost',m:' mute','>':' acc'}[kd]||'')+(kd!=='.'&&dn!==(k%2===0)?' flip':'');
    const dir=`<button class="rdir" data-act="${act==='rstep'?'rdir':'sgdir'}" data-i="${k}"${extra}${kd==='.'?' disabled':''} aria-label="${L[k]}: make it ${dn?'an upstroke':'a downstroke'}">${kd==='.'?'':dn?'↑':'↓'}</button>`;
    return `<div class="rcell${k%per===0?' beat':''}"><button class="rstep${cls}" data-act="${act}" data-i="${k}"${extra} aria-label="${L[k]}, ${dn?'down':'up'}: ${STEP_NAME[kd]}"><b>${kd==='.'?(k%2?'↑':'↓'):stepArrow(c,k)}</b><small>${L[k]}</small></button>${dir}</div>`;
  }).join('');
}
function markProgChord(){
  document.querySelectorAll('[data-pci]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.pci===cur.pci));
  const fk=document.getElementById('fkey'); if(fk) fk.innerHTML=fingOn()?fingKey():'';
  const no=document.getElementById('barNo'); if(no&&cur.prog) no.textContent=`bar ${cur.prog[cur.pci].bar+1} of ${cur.nbars}`;
  if(wide&&songNow()&&document.querySelector('.sc-chart')){const now=cur.prog[cur.pci]; document.querySelectorAll('.sc-bar').forEach((e,b)=>{e.classList.toggle('on',b===now.bar); e.setAttribute('aria-pressed',String(b===now.bar));}); document.querySelectorAll('.sc-s').forEach(e=>e.classList.toggle('now',+e.dataset.i===cur.pci)); const sn=document.querySelector('.sc-now'); if(sn){const nx=nextProg(), card=(lab,p,cls)=>p?`<div class="sc-card${cls}"><small>${lab}</small><b>${esc(p.ch.name)}<i>${esc(p.ch.roman)}</i></b><code>${p.voicing?fretText(p.voicing.frets):'picked'}</code></div>`:''; sn.innerHTML=card('Now',now,' now')+card('Next',nx,'');}}
  {const tn=document.getElementById('triNow'); if(tn) tn.innerHTML=triNowHTML();}
  const strip=document.querySelector('.sh-bars'), b=strip&&strip.querySelector(`[data-pci="${cur.pci}"]`);
  if(wide&&b&&st.playing&&b.scrollIntoView) b.scrollIntoView({block:'nearest'}); // the bar playing stays in view in the column beside the neck
  if(b&&strip.scrollWidth>strip.clientWidth+2) strip.scrollLeft=b.offsetLeft-strip.clientWidth/2+b.offsetWidth/2;
}
function updateRGrid(){
  const g=document.getElementById('rgrid'); if(!g) return;
  g.querySelectorAll('.rstep.now').forEach(e=>e.classList.remove('now'));
  const n=st.playing&&st.idx>=0?st.seq[st.idx]:null;
  if(n&&n.chord&&n.strum!==undefined&&n.live){const e=g.querySelector(`.rstep[data-i="${n.k}"]`); if(e) e.classList.add('now');}
}
function transportHTML(){
  return `<button class="icon" data-act="slower" aria-label="Slower">−</button>
        <button class="bpm" data-act="tap" aria-label="Tap tempo"><span id="bpmVal">${saved.bpm}</span><small>bpm, tap</small></button>
        <button class="icon" data-act="faster" aria-label="Faster">+</button>`;
}
