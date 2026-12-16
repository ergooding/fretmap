// ---- Explore's builder: always on the page; step 1 rings the root spots on the big neck, and the chord you build shows there ----
// on: the builder is what you're working with, so the neck shows its rings or its chord; a click on a chord card, a shape or a note hands the neck back
st.cbx={b:{root:null,suf:'',spot:null,fr:null},ui:{step:1,mode:'fing'},on:false,rootSet:false};
function cbX(){const x=st.cbx; if(x.b.root==null||(!x.b.spot&&!x.rootSet)) x.b.root=cur.key; return x;} // until you pick, the root is the key's
const cbXOn=()=>st.mode==='explore'&&!exSong();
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

