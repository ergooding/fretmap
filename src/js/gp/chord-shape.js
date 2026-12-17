// ---- a chord name's shape (Evan, 2026-12-14: hover a chord name to see its chord diagram). The chord as it's played at that spot
// in the file: the frets of the beat the name was read from, on the track it came from (the chord guitar, or the highway's
// track where that is silent; a tab's names use the tab's notes there). Degrees under the strings, in the named chord.
function gpChordShape(C){
  const g=st.gp, tr=C.tri!=null&&!g.tab?g.song.tracks[C.tri]:gpTr(), P=parseChord(C.name); let fr=C.fr&&C.fr.slice();
  if(!fr||fr.every(f=>f==null)){ fr=[null,null,null,null,null,null]; const i=g.chords.indexOf(C), q1=i>=0&&i+1<g.chords.length?g.chords[i+1].q:g.total; // no beat of its own: the notes under the name
    for(const e of g.ev||[]){ if(e.q0<C.q-1e-6) continue; if(e.q0>=q1-1e-6) break; for(const n of e.notes) if(!n.dead&&n.s>=1&&n.s<=6&&fr[6-n.s]==null) fr[6-n.s]=n.f; } }
  const pc=(i,f)=>(tr.tuning[5-i]+tr.capo+f)%12;
  const degs=fr.map((f,i)=>f==null?'×':P?chordIv(P,((pc(i,f)-P.root)%12+12)%12)[0]:noteName(pc(i,f)));
  return {fr,degs,tr,n:fr.filter(f=>f!=null).length};
}
const gpArpHit=(H,x,y)=>(H||[]).find(h=>x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1)||null;
function gpArpOpen(A,el,h,hover){ const nb=el.closest('.neck-box'), R=nb.getBoundingClientRect(), r=el.getBoundingClientRect();
  st.gp.arpPop={A:h.C?null:A,C:h.C||null,hover:!!hover,x:r.left-R.left+(h.x0+h.x1)/2,y:r.top-R.top+h.y1+6}; gpArpShow(); }
function gpChordHover(el,H,e){ // over a chord name: its diagram; off it, a diagram the hover opened closes
  const g=st.gp, r=el.getBoundingClientRect(), h=gpArpHit(H,e.clientX-r.left,e.clientY-r.top), o=g.arpPop;
  if(h){ if(!o||o.C!==h.C) gpArpOpen(null,el,h,true); return true; }
  if(o&&o.hover) gpArpClose(); return false;
}
function gpArpClose(){ if(st.gp) st.gp.arpPop=null; gpArpShow(); }
function gpArpShow(){
  const el=document.getElementById('gparp'), g=st.gp, o=g&&g.arpPop; if(!el) return;
  if(!o||st.mode!=='drill'||!gpView()){el.hidden=true; el.innerHTML=''; return;}
  if(o.C){ const C=o.C, k=gpChordShape(C), tn=gpTuneName(k.tr), bar=g.bars[gpBarAt(C.q)].bi+1, nm=C.name+(C.arp?' (arpeggiated)':''),
      from=C.tri!=null&&!g.tab&&C.tri!==g.ti?` on ${esc(k.tr.name||'the chord guitar')}`:'';
    el.innerHTML=`<div class="gparph"><b>${esc(nm)}</b><span class="hint">bar ${bar}</span><button class="iconbtn" data-act="gparpx" aria-label="Close" data-tip="Close the diagram (Esc)">✕</button></div>${k.n?uprightSVG(k.fr,k.degs):''}<p class="hint">${k.n?`As it’s played here${from}${tn!=='standard'?` (${esc(tn)})`:''}${k.tr.capo?`, counted from the capo at fret ${k.tr.capo}`:''}${k.n<3?`: only ${k.n} note${k.n===1?'':'s'}`:''}. Dots: fingers · under each string: its note’s degree in ${esc(C.name)}.`:'No notes are played under this name to draw.'}</p>`;
    el.hidden=false; const W=el.parentElement.getBoundingClientRect().width, w=el.offsetWidth||236;
    el.style.left=Math.max(4,Math.min(W-w-4,o.x-w/2))+'px'; el.style.top=Math.max(4,o.y)+'px'; return; }
  const A=o.A, k=gpArpShape(A), b1=g.bars[gpBarAt(A.a)].bi+1, b2=g.bars[gpBarAt(A.b)].bi+1, tn=gpTuneName(k.tr);
  el.innerHTML=`<div class="gparph"><b>${esc(A.name)} arpeggio</b><span class="hint">bar ${b1}${b2!==b1?`–${b2}`:''}</span><button class="iconbtn" data-act="gparpx" aria-label="Close" data-tip="Close the diagram (Esc)">✕</button></div>${uprightSVG(k.fr,k.degs,{more:k.more})}<p class="hint">The band’s ${A.n} notes as you fret them${tn!=='standard'?` (${esc(tn)})`:''}${k.tr.capo?`, counted from the capo at fret ${k.tr.capo}`:''}. Dots: fingers · under each string: its note’s degree in ${esc(A.name)}${k.more.length?' · a dot with no number is a second note on that string':''}.</p>`;
  el.hidden=false; const W=el.parentElement.getBoundingClientRect().width, w=el.offsetWidth||236;
  el.style.left=Math.max(4,Math.min(W-w-4,o.x-w/2))+'px'; el.style.top=Math.max(4,o.y)+'px';
}
const gpShiftWord=k=>`${k===-1||k===1?'a half step':k===-2||k===2?'a whole step':Math.abs(k)+' half steps'} ${k<0?'lower':'higher'}`;
function gpSheetText(){ // what the notation shows, for the tutor
  const g=st.gp, c=document.getElementById('gpsheet'), M=gpSheetGet(c&&c.getBoundingClientRect().width||gpHwW()); if(!M||!M.bars.length) return null;
  const a=M.bars[0], b=M.bars[M.bars.length-1], sg=M.sig?`${Math.abs(M.sig)} ${M.sig>0?'sharp':'flat'}${Math.abs(M.sig)>1?'s':''}`:'no sharps or flats';
  const meters=[...new Set(M.bars.map(B=>`${B.num}/${B.den}`))].join(', ');
  const c2=document.getElementById('gpsheet2'), M2=c2&&!c2.hidden&&g.sheet2&&g.sheet2.M, n2=M2&&M2.bars.length?` (and under it the incoming line, bars ${M2.bars[0].bi+1}${M2.bars.length>1?'–'+(M2.bars[M2.bars.length-1].bi+1):''})`:'';
  return `bars ${a.bi+1}${b!==a?'–'+(b.bi+1):''}${n2} written out under the highway as standard notation (treble clef, an octave above how it sounds) with tab below and the count under each note; key signature ${sg} (${M.keyName}), time ${meters}${M.shift?`; written as the shapes, which sound ${gpShiftWord(M.shift)}`:''}${M.capo?`; capo ${M.capo}, written as it sounds`:''}`;
}
const gpPartAt=u=>st.gp.parts.find(p=>u>=p.a&&u<=p.b)||null;
const gpBeatOf=b=>Math.min(Math.round((b.q1-b.q0)/gpBeatQ(b)),Math.floor((Math.max(0,st.gp.cur)-b.q0)/gpBeatQ(b)+1e-6)+1);
function gpMarkBars(){
  const g=st.gp; if(!g||dhOn()) return; const u=gpBarAt(Math.max(0,g.cur)), b=g.bars[u];
  const wh=document.getElementById('gpWhere'); if(wh){const P=gpPartAt(u);
    wh.innerHTML=`Bar <b>${b.bi+1}</b>${b.pass>1?' again':''} of ${g.song.bars.length} · beat <b>${gpBeatOf(b)}</b>${P?`<span class="sec">${esc(P.name)}</span>`:''}${(x=>x?`<span class="sec kc">Key change: ${keyText(x.key,x.minor)}</span>`:'')(!g.tab&&gpSecKey(g.guess,b.bi))}`;}
  const pc=document.getElementById('pcount');
  if(pc){ const C=g.playing&&g.count&&ac&&ac.currentTime<g.count.t0?g.count:null;
    if(C){const k=Math.min(C.n,Math.max(1,C.n-Math.ceil((C.t0-ac.currentTime)/C.spb)+1)); pc.innerHTML=`Count-in <b class="on">${k}</b>`;} else if(pc.textContent) pc.innerHTML=''; }
  const bv=document.getElementById('bpmVal'); if(bv) bv.textContent=Math.round(gpBpm(Math.max(0,g.cur))*(gpSyncOn()?1:saved.gpSpeed));
  const tm=document.querySelector('#gppass .rtime'); if(tm&&g.lg){const x=minSec((gpRunNow()||{secs:0}).secs); if(tm.textContent!==x) tm.textContent=x;}
  gpOv();
}
// the whole song in one strip: sections from the file's markers, how many notes each bar has, the loop in gold,
// a white frame around what the highway shows, and the gold now line
const GP_SC=['#5B8FD0','#E0677A','#8CC56F','#B07CC6','#F08F5E','#3FA7B8','#E9A93A','#98BDF2'];
let gpOvHits=[];
function gpOv(){
  const c=document.getElementById('ov'); if(!c||!gpOn()||c.closest('[hidden]')) return;
  const r=c.getBoundingClientRect(); if(!r.width) return;
  const dpr=window.devicePixelRatio||1, W=r.width, H=r.height;
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);}
  const x=c.getContext('2d'); if(!x) return; x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H);
  const g=st.gp, T=g.total||1, X=q=>q/T*W, sh=20, gy=26, gh=H-gy-4, ink=getComputedStyle(c).color, names=[...new Set(g.parts.map(p=>p.name))], col=n=>GP_SC[names.indexOf(n)%GP_SC.length];
  gpOvHits=[];
  g.parts.forEach((p,i)=>{const x0=X(g.bars[p.a].q0), x1=X(g.bars[p.b].q1), C=col(p.name);
    x.fillStyle=C+'33'; x.fillRect(x0+1,0,Math.max(1,x1-x0-2),sh); x.fillStyle=C; x.fillRect(x0+1,sh-3,Math.max(1,x1-x0-2),3);
    x.fillStyle=ink; x.font='600 12px Sora,system-ui,sans-serif'; x.textAlign='left'; x.textBaseline='alphabetic';
    if(x1-x0>40){x.save(); x.beginPath(); x.rect(x0,0,x1-x0-4,sh); x.clip(); x.fillText(p.name,x0+6,14); x.restore();}
    gpOvHits.push({x0,x1,i});});
  const dmax=Math.max(1,...g.dens);
  g.bars.forEach((b,i)=>{const h=gh*g.dens[i]/dmax, P=gpPartAt(i), x0=X(b.q0), x1=X(b.q1); x.fillStyle=(P?col(P.name):'#8d877a')+'aa'; x.fillRect(x0+.5,gy+gh-h,Math.max(1,x1-x0-1),h);});
  if(g.loop){const [a,b]=gpLQ().map(X); x.fillStyle='rgba(233,169,58,.22)'; x.fillRect(a,0,b-a,H); x.fillStyle='#E9A93A'; x.fillRect(a-1.5,0,3,H); x.fillRect(b-1.5,0,3,H);
    [a,b].forEach(q=>{x.beginPath(); x.moveTo(q-6,H); x.lineTo(q+6,H); x.lineTo(q,H-9); x.fill();});}
  if(g.sel){const a=X(g.sel.a); x.fillStyle='rgba(127,184,255,.45)'; x.fillRect(a,0,Math.max(3,X(g.sel.b)-a),H);}
  const v=gpGeom(gpHwW()), v0=X(Math.max(0,v.q0)), v1=X(Math.min(T,v.q1));
  x.lineWidth=2.5; x.strokeStyle=ink; x.strokeRect(v0,gy-3,Math.max(4,v1-v0),gh+6); x.lineWidth=1.5; x.strokeStyle='#fff'; x.strokeRect(v0+1.5,gy-1.5,Math.max(1,v1-v0-3),gh+3);
  x.fillStyle='#E9A93A'; x.fillRect(X(Math.max(0,g.cur))-1.5,0,3,H);
}
function gpLoopPart(i){const P=st.gp.parts[i]; if(!P) return; st.gp.loop=[P.a,P.b]; gpSeek(gpStart()); render();}
function gpHeadHTML(){ // the top bar while the highway shows: the song, the key that colors it, and what the dots say
  const g=st.gp, s=g.song, K=g.guess, KD=K.det||K, MAJ_N=KEY_MAJ_N, MIN_N=KEY_MIN_N;
  const plain=F.fam==='major'&&(F.mode===0||F.mode===5), here=plain?`${F.key}:${F.mode===5?1:0}`:'cur', detV=`${KD.key}:${KD.minor?1:0}`, sel=plain&&K.by!=='you'&&here===detV?'det':here;
  const opt=(k,m)=>{const v=`${k}:${m}`, nm=v===here?`${keyName()} ${m?'minor':'major'}`:keyText(k,m); return `<option value="${v}"${v===sel?' selected':''}>${nm}</option>`;};
  const alts=(KD.alts||[]).map(a=>[a.key,a.minor?1:0]), first=[[KD.key,KD.minor?1:0],...alts];
  const opts=(plain?'':`<option value="cur" selected>${esc(keyName()+' '+modeName())}</option>`)+`<option value="det"${sel==='det'?' selected':''}>${keyText(KD.key,KD.minor)} (detected)</option>`
    +first.map(([k,m])=>opt(k,m)).join('')+[0,1].flatMap(m=>[...Array(12).keys()].filter(k=>!first.some(x=>x[0]===k&&x[1]===m)).map(k=>opt(k,m))).join('');
  const kh=K.by==='you'?`Your choice · detected ${keyText(KD.key,KD.minor)}`:`${KD.conf[0].toUpperCase()+KD.conf.slice(1)}${KD.conf!=='sure'&&alts.length?` · ${keyText(...alts[0])} also possible`:''}`;
  const kc=(KD.secs||[]).filter(x=>x.key!==K.key||x.minor!==K.minor).map(x=>`${x.name}: ${keyText(x.key,x.minor)}`);
  const ktip=`The key the colors are degrees in. Fretmap works it out from the notes and chords (${esc(keySay(KD))})${KD.ks?'':', since the file has no key signature'}; pick another if that’s wrong, and the song keeps your choice. The one marked (detected) puts back fretmap’s.${kc.length?` Key changes: ${esc(kc.join('; '))}.`:''}`;
  return `<span class="gpsong" title="${esc(s.title||g.name)}">${esc(s.title||g.name)}${s.artist?` <small>· ${esc(s.artist)}</small>`:''}</span><span class="sp"></span>
    <label class="gpk2"><span class="lab">Key </span><select class="bsel" id="gpKey" aria-label="Key" data-tip="${ktip}">${opts}</select></label>${kh||kc.length?`<span class="gpkd" id="gpKd" data-tip="${ktip}">${esc([kh,kc.length?`Key change${kc.length>1?'s':''}: ${kc.join('; ')}`:''].filter(Boolean).join(' · '))}</span>`:''}
    <label class="gpk2"><span class="lab">Tuning </span><select class="bsel" id="gpTune" aria-label="Tuning" data-tip="The tuning the neck is drawn in. Fretmap takes it from the file’s track; change it to your guitar’s if that’s different (the file’s frets stay as written).">${gpTuneOpts()}</select></label>
    ${gpTr().shift?`<span class="gpsound" data-tip="${esc(`The file is tuned ${tunLabel(gpTr().realTuning.slice().reverse())}. Fretmap names its chords, key and degrees by the shapes you fret, as a tab would; tune your guitar to match the recording.`)}">Tuned ${esc(tunLabel(gpTr().realTuning.slice().reverse()))} · sounds in ${esc(`${(F.mode===5?MIN_N:MAJ_N)[((F.key+gpTr().shift)%12+12)%12]} ${F.mode===5?'minor':'major'}`)}</span>`:''}
    ${seg('Dots show','gplab',[['key','Degrees'],['notes','Notes'],['fret','Frets']],gpLab())}
    ${seg('Finger colors','gpfing',[['0','Off'],['1','On']],gpFingOn()?'1':'0')}${gpFingOn()?gpFingLegend():''}
    ${seg('Tab','gpsheetlook',[['paper','Paper'],['dark','Dark']],saved.gpSheet==='dark'?'dark':'paper')}`;
}
function gpHwhHTML(){
  const z=gpZoom(), i=GP_ZS.indexOf(z);
  return `<span class="gpwhere" id="gpWhere" aria-live="off"></span>${gvNeck()?'':gpSelHTML()}<span class="sp"></span>${seg('View','gpview',[['neck','Fretboard'],['hw','Highway']],gvNeck()?'neck':'hw')}
    <span class="gpzoom"><span class="lab">Show</span><button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.min(4,i+1)]}" aria-label="Show more bars" data-tip="Zoom out: more bars on the highway. Shortcut: −, or Ctrl and the wheel.">−</button>
    <div class="seg" role="group" aria-label="Bars shown">${GP_ZS.map(n=>`<button data-act="gpzoom" data-z="${n}" aria-pressed="${n===z}">${n} bar${n>1?'s':''}</button>`).join('')}</div>
    <button class="zb" data-act="gpzoom" data-z="${GP_ZS[Math.max(0,i-1)]}" aria-label="Show fewer bars" data-tip="Zoom in: fewer bars, more room for each note. Shortcut: +, or Ctrl and the wheel.">+</button></span>`;
}
function gpHead(){
  const on=st.mode==='drill'&&gpView(), el=document.getElementById('gphead'), goal=document.getElementById('goal'), hh=document.getElementById('hwh');
  goal.classList.toggle('gpg',on); el.hidden=!on;
  if(!on){if(el.innerHTML) el.innerHTML=''; if(hh&&dhOn()) hh.innerHTML=dhHwhHTML(); return;}
  el.innerHTML=gpHeadHTML(); if(hh) hh.innerHTML=gpHwhHTML();
  ['hw','gpsheet','gpsheet2'].forEach(id=>{const c=document.getElementById(id); if(c) c.classList.toggle('sel',!!st.gpSelOn);});
}

