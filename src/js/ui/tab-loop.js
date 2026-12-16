const tabCols=()=>{const el=document.getElementById('tab'); return el?[...el.querySelectorAll('.tcol')]:[];};
function colEdges(){ // the left edge of each column, and of the end of the tab, measured inside .tabin; edges sit midway in the gaps
  const C=tabCols(); if(!C.length) return [];
  const L=C.map(c=>c.offsetLeft), R=C.map(c=>c.offsetLeft+c.offsetWidth), E=[L[0]-3];
  for(let j=1;j<C.length;j++) E.push((R[j-1]+L[j])/2);
  E.push(R[C.length-1]+3); return E;
}
const loopX=j=>{const E=colEdges(); return E[j]||0;};
function lpWhere(j){ // bar and beat of note j, counted from 1
  const n=st.seq[j]; if(!n) return '';
  if(D.line==='prog'&&n.bar!=null) return `bar ${n.bar-(st.seq[0].bar||0)+1}, beat ${Math.floor(n.k/(n.n/4))+1}`;
  const per=4*D.sub; return `bar ${Math.floor(j/per)+1}, beat ${Math.floor((j%per)/D.sub)+1}`;
}
function loopText(){
  if(!loopOn()) return `<span>Drag the gold edges of the tab to loop part of it.</span>`;
  const {a,b}=st.loop, cnt=st.seq.slice(a,b+1).filter(n=>!n.rest).length, all=st.seq.filter(n=>!n.rest).length;
  return `<span>Looping <b>${lpWhere(a)}</b> to <b>${lpWhere(b)}</b> · ${cnt} of ${all} ${st.seq.some(n=>n.chord)?'steps':'notes'}</span><button class="chip" data-lp="clear">Whole tab</button>`;
}
function drawLoop(){
  const el=document.getElementById('tab'); if(!el) return;
  const tin=el.querySelector('.tabin'); if(!tin||!st.seq.length) return;
  const E=colEdges(), on=loopOn(), a=on?st.loop.a:0, b=on?st.loop.b:st.seq.length-1, x0=E[a], x1=E[b+1], W=tin.scrollWidth;
  let lp=tin.querySelector('.lp');
  if(!lp){lp=document.createElement('div'); lp.className='lp';
    lp.innerHTML=`<div class="lp-shade l"></div><div class="lp-shade r"></div><div class="lp-band"></div>
      <div class="lp-h" data-h="a" tabindex="0" role="slider" aria-label="Loop start"></div><div class="lp-h" data-h="b" tabindex="0" role="slider" aria-label="Loop end"></div>`;
    tin.appendChild(lp);}
  lp.classList.toggle('off',!on); lp.style.width=W+'px';
  const q=s=>lp.querySelector(s);
  Object.assign(q('.lp-shade.l').style,{left:'0px',width:(on?x0:0)+'px'});
  Object.assign(q('.lp-shade.r').style,{left:x1+'px',width:(on?Math.max(0,W-x1):0)+'px'});
  Object.assign(q('.lp-band').style,{left:x0+'px',width:(x1-x0)+'px'});
  q('[data-h="a"]').style.left=x0+'px'; q('[data-h="b"]').style.left=x1+'px';
  q('[data-h="a"]').setAttribute('aria-valuetext',lpWhere(a)); q('[data-h="b"]').setAttribute('aria-valuetext',lpWhere(b));
  let note=el.nextElementSibling;
  if(!note||!note.classList.contains('lp-note')){note=document.createElement('p'); note.className='lp-note'; el.after(note);}
  note.innerHTML=loopText();
}
function setLoop(a,b){
  const N=st.seq.length; a=Math.max(0,Math.min(a,N-1)); b=Math.max(a,Math.min(b,N-1));
  st.loop=a===0&&b===N-1?null:{a,b,seq:st.seq};
  if(st.paused&&loopOn()&&(st.resumeK<a||st.resumeK>b)) st.resumeK=a; // a paused drill resumes inside the loop
  drawLoop();
}
document.addEventListener('pointerdown',e=>{
  const h=e.target.closest('.lp-h'); if(!h) return;
  e.preventDefault(); h.setPointerCapture(e.pointerId);
  const el=document.getElementById('tab'), side=h.dataset.h;
  st.lpDrag={side,x:e.clientX}; h.classList.add('drag'); el.classList.add('lpdrag');
  const cur0=()=>loopOn()?st.loop:{a:0,b:st.seq.length-1};
  const pick=()=>{ // snap the edge to the gap nearest the pointer
    const tin=el.querySelector('.tabin'), x=st.lpDrag.x-tin.getBoundingClientRect().left, E=colEdges(), {a,b}=cur0();
    let best=0,bd=1e9; E.forEach((v,i)=>{const d=Math.abs(v-x); if(d<bd){bd=d;best=i;}});
    if(side==='a') setLoop(Math.min(best,b),b); else setLoop(a,Math.max(best-1,a));
  };
  const roll=()=>{ // near an edge of the strip, the tab scrolls so the loop can reach notes out of view
    if(!st.lpDrag) return; const R=el.getBoundingClientRect(), x=st.lpDrag.x;
    const v=x<R.left+40?-Math.ceil((R.left+40-x)/4):x>R.right-40?Math.ceil((x-R.right+40)/4):0;
    if(v){el.scrollLeft+=v; pick();}
    st.lpRaf=requestAnimationFrame(roll);
  };
  const move=ev=>{st.lpDrag.x=ev.clientX; pick();};
  const up=()=>{h.removeEventListener('pointermove',move); h.removeEventListener('pointerup',up); h.removeEventListener('pointercancel',up);
    cancelAnimationFrame(st.lpRaf); st.lpDrag=null; h.classList.remove('drag'); el.classList.remove('lpdrag'); drawLoop();};
  h.addEventListener('pointermove',move); h.addEventListener('pointerup',up); h.addEventListener('pointercancel',up);
  roll();
});
document.addEventListener('keydown',e=>{ // arrow keys move a focused edge one note
  const h=e.target.closest&&e.target.closest('.lp-h'); if(!h||!/^Arrow(Left|Right)$/.test(e.key)) return;
  e.preventDefault(); const d=e.key==='ArrowLeft'?-1:1, {a,b}=loopOn()?st.loop:{a:0,b:st.seq.length-1};
  if(h.dataset.h==='a') setLoop(Math.min(a+d,b),b); else setLoop(a,Math.max(b+d,a));
  const n=document.querySelector(`.lp-h[data-h="${h.dataset.h}"]`); if(n) n.focus();
});
document.addEventListener('click',e=>{if(e.target.closest('[data-lp="clear"]')){st.loop=null; drawLoop(); const el=document.getElementById('tab'); if(el&&!st.playing) el.scrollLeft=0;}});
window.addEventListener('resize',()=>drawLoop());
function logReady(){try{return !!LOG;}catch(e){return false;}}
// ---------- the chord builder: where the root sits, then a chord on that root, then a voicing in that spot ----------
// Explore keeps one on the page, with step 1 on the big neck. Drill's progression builder opens one in a pop-up, a bar at a time.
const CB_TYPES=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['sus2',[0,2,7]],['sus4',[0,5,7]],['add9',[0,2,4,7]],
 ['6',[0,4,7,9]],['m6',[0,3,7,9]],['9',[0,2,4,7,10]],['7sus4',[0,5,7,10]],['m7♭5',[0,3,6,10]],['°7',[0,3,6,9]],['°',[0,3,6]],['+',[0,4,8]],['5',[0,7]]];
// the names a shape is checked against, so a shape is only offered when it reads as the chord picked (a G6 that is really Em7/G isn't)
