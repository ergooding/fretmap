function cbXShown(){ // the built chord as Explore's neck shows it
  const x=cbX(); if(!cbXOn()||!x.on||!x.b.fr||x.ui.step===1) return null;
  return {ch:cbCh(x.b.root,x.b.suf),v:{frets:x.b.fr},cb:true};
}
function cbXRing(s,f){const x=cbX(); return cbXOn()&&x.on&&x.ui.step===1&&s<=2&&f<=12&&pc(s,f)===x.b.root;}
function cbXAct(el){
  const x=cbX();
  if(el.dataset.cb==='clear'){x.b.spot=null; x.b.fr=null; x.ui.step=1; x.rootSet=false;}
  else if(!cbAct(el,x.b,x.ui,{id:'explore'})&&x.on) return;
  x.on=true;
  st.lkPin=null; st.lkHov=null; st.lkFv=null; st.lkFh=null;
  cbRedraw(panel,()=>{renderPanel(); renderBoard();});
}
function cbXRoot(v){const x=cbX(); x.b.root=+v; x.rootSet=true; x.on=true; x.b.spot=null; x.b.fr=null; x.ui.step=1; st.lkPin=null; cbRedraw(panel,()=>{renderPanel(); renderBoard();});}
panel.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cb]'); if(el&&el.closest('#cbX')) cbXAct(el);});
panel.addEventListener('change',e=>{if(e.target.classList.contains('cb-rootsel')&&e.target.closest('#cbX')) cbXRoot(e.target.value);});

// ---------- your own progressions: saved in the log, so they sync; each keeps the key it was built in and moves with the focus key ----------
const mineList=()=>!logReady()?[]:Object.values(LOG.progs||{}).filter(p=>p&&!p.gone).sort((a,b)=>a.created-b.created);
function mineProg(id){if(id==='mine-sketch'){try{return st.sketch||null;}catch(e){return null;}} /* before start-up finishes there's no sketch yet */ if(!/^mine-/.test(id||'')||!logReady()) return null; const p=LOG.progs&&LOG.progs[id]; return p&&!p.gone?p:null;}
function mineBars(p,key=cur.key){ // its chords in a key, one per bar or two in a split bar: each chord's root and shape move by the same distance
  let d=((key-p.key)%12+12)%12; if(d>6) d-=12;
