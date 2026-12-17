// ---- collapsible panels (Evan, 2026-12-17): on a desktop everything around the fretboard, highway and notation folds away to an edge
// The left column (exercise / what to play) folds left, the top (focus bar or the song's bar, and the session strip) folds up, the play
// bar folds down, the tutor folds right. Each fold leaves a handle at that edge that opens it again, and saved.fold keeps the state.
// The handles are fixed elements in page.html (#pfSide, #pfTop, #pfBot, #pfTu), so re-rendering the panels never drops them.
const PF={side:['pside','pf-side'],top:['ptop','pf-top'],bot:['pbot','pf-bot'],tu:['ptu','pf-tu']};
function pfApply(){
  Object.entries(PF).forEach(([k,[key,cls]])=>{
    const shut=!!saved.fold[key], el=document.getElementById('pf'+k[0].toUpperCase()+k.slice(1));
    (k==='tu'?document.documentElement:appEl).classList.toggle(cls,shut);
    if(el){el.setAttribute('aria-expanded',!shut); el.querySelector('.pfa').textContent=pfArrow(k,shut);}
  });
  pfSum();
}
const pfArrow=(k,shut)=>({side:'‹›',top:'▴▾',bot:'▾▴',tu:'›‹'})[k][shut?1:0];
function pfSum(){ // the folded top bar says what the focus (or the open song) and the session are, so nothing is out of sight
  const el=window.document&&document.querySelector('#pfTop .pfs'); if(!el) return; // (a closed test window has no document)
  const gh=document.getElementById('gphead'), song=gh&&!gh.hidden&&gh.querySelector('.gpsong');
  const focus=song?song.textContent.trim():[document.getElementById('focusTitle').textContent,document.getElementById('focusSub').textContent].filter(Boolean).join(' · ');
  const sx=document.getElementById('exstrip'), ses=sx&&!sx.hidden&&sx.querySelector('b'), step=ses&&sx.querySelector('[aria-current]');
  el.textContent=[focus,ses?ses.textContent+(step?' › '+step.textContent.replace(/^\s*\d+/,'').trim():''):''].filter(Boolean).join('   ·   ');
}
function pfToggle(k){
  saved.fold[PF[k][0]]=!saved.fold[PF[k][0]]; save(); pfApply(); hideTip();
  requestAnimationFrame(()=>{ dispatchEvent(new Event('resize')); render(); });
}
['side','top','bot','tu'].forEach(k=>document.getElementById('pf'+k[0].toUpperCase()+k.slice(1)).addEventListener('click',()=>pfToggle(k)));
// the header's tutor button opens a folded tutor rather than closing it
document.addEventListener('click',e=>{ if(saved.fold.ptu&&!tuEl.hidden&&wide&&e.target.closest&&e.target.closest('#tutorBtn')){e.stopPropagation(); pfToggle('tu');} },true);
if(window.MutationObserver) new MutationObserver(pfSum).observe(document.getElementById('goal'),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
if(window.MutationObserver) new MutationObserver(pfSum).observe(document.getElementById('exstrip'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-current']});
pfApply();
