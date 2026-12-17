// ---------- build neck ----------
const neck=document.getElementById('neck');
const cells=[], fnums=[], frets=[], inlays=[];
let zoom=[0,NF], wide=false, land=false, horiz=false, woodEl, strsEl, barreEl, lineEl=null, laneEl, spotEl;
const strLabs=[]; // the string letters at the nut (wide neck)
(function build(){
  laneEl=document.createElement('div'); laneEl.className='olane'; neck.appendChild(laneEl); // the open strings' lane, left of the nut
  woodEl=document.createElement('div'); woodEl.className='wood'; neck.appendChild(woodEl);
  spotEl=document.createElement('div'); spotEl.className='spot'; spotEl.hidden=true; neck.appendChild(spotEl);
  for(let s=0;s<6;s++){const l=document.createElement('div'); l.className='strlab'; l.setAttribute('aria-hidden','true'); neck.appendChild(l); strLabs[s]=l;}
  barreEl=document.createElement('div'); barreEl.className='barre'; barreEl.style.display='none'; barreEl.innerHTML='<i></i>'; neck.appendChild(barreEl);
  for(let f=0;f<=NF;f++){
    const n=document.createElement('div');
    n.className='fnum'+([3,5,7,9,12,15].includes(f)?' mark':'');
    n.textContent=f===0?'open':f; if(f===0) n.style.fontSize='.58rem';
    neck.appendChild(n); fnums[f]=n;
    const fr=document.createElement('div'); fr.className='fret'+(f===0?' nut':''); neck.appendChild(fr); frets[f]=fr;
  }
  const inl=(f,a,b)=>{const d=document.createElement('div');d.className='inlay';neck.appendChild(d);inlays.push({el:d,f,a,b});};
  [3,5,7,9,15].forEach(f=>inl(f,2,3)); inl(12,1,2); inl(12,3,4);
  strsEl=document.createElement('div'); strsEl.className='strings';
  STR_W.forEach(w=>{const sp=document.createElement('span');sp.style.setProperty('--w',w+'px');strsEl.appendChild(sp);});
  neck.appendChild(strsEl);
  for(let s=0;s<6;s++){cells[s]=[];
    for(let f=0;f<=NF;f++){
      const b=document.createElement('button');
      b.className='cell'+(f===0?' open':''); b.dataset.s=s; b.dataset.f=f;
      b.setAttribute('aria-label',STR_NAME[s]+' string, '+(f?'fret '+f:'open')+', '+NOTES[pc(s,f)]);
      neck.appendChild(b); cells[s][f]=b;
    }}
  if(window.ResizeObserver) new ResizeObserver(sizeDots).observe(neck); else addEventListener('resize',sizeDots);
  neckBuilt=true;
})();
let labelKey=''; // the spelling the cells' names were written in
function relabelNeck(){ // each cell's spoken name: its string, fret and note, spelled in the key as the dots are (G♭ in D♭ major, not F♯)
  const nm=p=>cur.A7?noteName(p):NOTES[p]; labelKey=NOTES.map((_,p)=>nm(p)).join()+STR_NAME.join();
  strLabs.forEach((l,s)=>{const n=STR_NAME[s].replace(/^(low|high) /,''); l.textContent=s===5?n.toLowerCase():n;});
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) cells[s][f].setAttribute('aria-label',STR_NAME[s]+' string, '+(f?'fret '+f:'open')+', '+nm(pc(s,f)));}
function place(el,col,row){el.style.gridColumn=col; el.style.gridRow=row;}
function layoutNeck(){
  neck.classList.toggle('h',horiz);
  neck.style.gridTemplateRows=''; neck.style.gridTemplateColumns='';
  if(!horiz){
    neck.style.gridTemplateColumns='26px repeat(6,minmax(0,1fr))';
    place(woodEl,'2/8',`2/${NF+2}`); place(strsEl,'2/8',`1/${NF+2}`); place(laneEl,'2/8','1');
    strLabs.forEach(l=>place(l,'',''));
    for(let f=0;f<=NF;f++){place(fnums[f],'1',String(f+1)); place(frets[f],'2/8',String(f+1));}
    inlays.forEach(i=>place(i.el,`${i.a+2}/${i.b+3}`,String(i.f+1)));
    for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) place(cells[s][f],String(s+2),String(f+1));
  }else{
    neck.style.gridTemplateRows='repeat(6,minmax(0,1fr)) 26px'+(neck.classList.contains('map')?` 6px repeat(${cmapN},22px)`:'');
    place(woodEl,`2/${NF+2}`,'1/7'); place(strsEl,`1/${NF+2}`,'1/7'); place(laneEl,'1','1/7');
    strLabs.forEach((l,s)=>place(l,'1',`${6-s}/${7-s}`));
    for(let f=0;f<=NF;f++){place(fnums[f],String(f+1),'7'); place(frets[f],String(f+1),'1/7');}
    inlays.forEach(i=>place(i.el,String(i.f+1),`${6-i.b}/${7-i.a}`));
    for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) place(cells[s][f],String(f+1),String(6-s));
  }
  setZoom(zoom[0],zoom[1],true);
}
function sizeDots(){
  const r=neck.getBoundingClientRect(), n=zoom[1]-zoom[0]+1;
  const mh=neck.classList.contains('map')?6+22*cmapN:0; neck.classList.toggle('narrow',r.width/n<56);
  const d=horiz?Math.min(r.width/n,(r.height-26-mh)/6)*(!wide&&!land?0.84:0.72):Math.min((r.width-26)/6,r.height/n)*0.8;
  neck.style.setProperty('--dot',Math.max(16,Math.min(horiz?64:38,d))+'px');
  if(lineEl) requestAnimationFrame(()=>lkLines());
}
function setZoom(a,b,force){
  if(!force&&zoom[0]===a&&zoom[1]===b) return;
  zoom=[a,b];
  const tpl=Array.from({length:NF+1},(_,f)=>f<a||f>b?'0px':(horiz&&f===0?'minmax(0,.7fr)':'minmax(0,1fr)')).join(' ');
  if(horiz) neck.style.gridTemplateColumns=tpl; else neck.style.gridTemplateRows=tpl;
  const hide=(el,f)=>el.classList.toggle('hid',f<a||f>b);
  for(let f=0;f<=NF;f++){hide(fnums[f],f);hide(frets[f],f);for(let s=0;s<6;s++)hide(cells[s][f],f);}
  inlays.forEach(i=>hide(i.el,i.f)); hide(laneEl,0);
  sizeDots();
}
let cmapK='', cmapN=2;
function drawCmap(){ // the CAGED map under the neck in Explore: a button for each shape's box, lined up with its frets, in two lanes so overlaps show
  // in Drill it shows while triads play; a gold dot marks each box that holds a triad of the chord (Drill's chord now, Explore's triad view)
  const dr=st.mode==='drill'&&D.line==='prog'&&D.plan==='triads'&&!!cur.prog&&!picking()&&!gpView();
  const on=(st.mode==='explore'&&!exSong()||dr)&&cur.pos.some(p=>p.shape);
  const tch=!on?null:dr?{ch:cur.prog[cur.pci].ch,str:D.tstr}:(()=>{const X=lkShown(); return X&&X.tri?{ch:X.ch,str:saved.lkTstr}:null;})();
  const TL=tch?triadList(tch.ch,tch.str):[], has=p=>TL.some(v=>triadInBox(v,p.lo,p.hi));
  const XS=on&&st.mode==='explore'?xShownChord():null, holds=p=>!!XS&&XS.fr.every(f=>f==null||(f>=p.lo&&f<=p.hi)); // the boxes the chord on the neck fits in
  const k=on?cur.pos.map(p=>p.lo+p.shape+(has(p)?'*':'')+(holds(p)?'#':'')).join()+'|'+F.pos:'';
  const n=on?Math.min(2,cur.pos.length):2; // two lanes: the boxes take turns, so each one's neighbours sit just above or below it
  if(neck.classList.contains('map')!==on||n!==cmapN){cmapN=n; neck.classList.toggle('map',on); const nb=neck.closest('.neck-box'); nb.classList.toggle('map',on);
    [neck,nb].forEach(e=>e.style.setProperty('--maph',(6+22*n)+'px')); layoutNeck(); sizeDots();}
  if(k===cmapK) return; cmapK=k;
  neck.querySelectorAll('.cmapb,.cmov').forEach(b=>b.remove());
  if(!on) return;
  // one bar per shape at its true frets, in two lanes that take turns in neck order (Evan's option C, 2026-12-17): each shape has its own
  // see-through color, so frets two boxes share show as mixed color, and dashed lines mark where each overlap starts and ends
  cur.pos.forEach((p,i)=>{
    const act=F.pos===p.lo, b=document.createElement('button'), L=p.shape.replace(/m$/,''), hd=holds(p);
    b.className='cmapb'+(hd?' hold':''); b.dataset.lo=p.lo; b.setAttribute('aria-pressed',String(act)); b.style.setProperty('--sc',SHAPE_COL[L]||'#8d9a93');
    b.innerHTML=`${has(p)||hd?'<i class="cm-t" aria-label="'+(hd?'holds the chord on the neck':'holds a triad')+'"></i>':''}<b>${esc(L)}<span class="cm-w"> shape</span></b><span class="cm-f">${p.lo}–${p.hi}</span>`;
    b.dataset.tip=(act?`<b>${esc(p.shape)} shape</b>, frets ${p.lo}–${p.hi}. Click again for the whole neck.`:`Show the <b>${esc(p.shape)} shape</b> box, frets ${p.lo}–${p.hi}.`)+(has(p)?` The gold dot: a ${esc(triName(tch.ch))} triad on ${tSetName(tch.str)} fits in it.`:'')+(hd?` ${esc(XS.ch.name)}, the chord on the neck, fits in it.`:'');
    place(b,`${p.lo+1}/${p.hi+2}`,String(9+i%2));
    b.onclick=()=>{F.pos=act?-1:p.lo; st.picking=false; focusPosChanged(); focusChanged();};
    neck.appendChild(b);
  });
  cur.pos.forEach((p,i)=>{const q=cur.pos[i+1]; if(!q) return; const a=Math.max(p.lo,q.lo), z=Math.min(p.hi,q.hi); if(a>z) return; // where two neighbours overlap
    const m=document.createElement('div'); m.className='cmov'; m.setAttribute('aria-hidden','true');
    m.style.setProperty('--ca',SHAPE_COL[q.shape.replace(/m$/,'')]||'#8d9a93'); m.style.setProperty('--cb',SHAPE_COL[p.shape.replace(/m$/,'')]||'#8d9a93');
    place(m,`${a+1}/${z+2}`,'9/11'); neck.appendChild(m);});
}
const SHAPE_COL={C:'#4F8FD6',A:'#5BAF5E',G:'#E58A2E',E:'#C2549B',D:'#8B6FD1'}; // one color per CAGED shape in the map under the neck
function rollNeck(){
  // more frets than fit at a readable size scroll sideways instead of shrinking: always on an upright phone, and in a
  // whole neck in Drill, Explore or the quiz on any screen, which shows about 7 frets (one hand position's reach); Drill follows the line along, the quiz centers its question
  // while a drill plays the whole neck, it zooms to about 7 frets that follow the line; stopped, every fret fits the width,
  // and frets never get narrower than 48px: a narrow window scrolls the neck sideways instead
  const n=zoom[1]-zoom[0]+1, port=!wide&&!land, w=neck.parentElement;
  // a single position picked in Drill, Explore or the quiz shows its frets full size (the box and a fret either side, at least 7)
  // and the rest of the neck scrolls; keepInView brings the box into view and, while a drill plays, follows the line
  if(st.mode==='drill'&&gpView()){w.classList.remove('roll'); if(neck.style.minWidth){neck.style.minWidth=''; sizeDots();} w.scrollLeft=0; return;} // the highway's neck is its own ~7-fret window that follows the music: it fits the width, never scrolls
  const run=st.mode==='drill'&&cur.whole&&!picking()&&(st.playing||st.paused), fit=!port&&!run&&w.clientWidth>0&&n*48>w.clientWidth;
  const bn=Math.max(7,cur.hi-cur.lo+3), box=!port&&!run&&!cur.whole&&!picking()&&['drill','explore','name','find'].includes(st.mode)&&w.clientWidth>0&&n>bn;
  const mw=port&&n>7?n*58+'px':run&&n>7?n*Math.max(64,Math.round(w.clientWidth/7))+'px':box?n*Math.max(64,Math.round(w.clientWidth/bn))+'px':fit?n*48+'px':'';
  w.classList.toggle('roll',!!mw);
  if(mw!==neck.style.minWidth){neck.style.minWidth=mw; sizeDots();}
}
