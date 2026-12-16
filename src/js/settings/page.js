// ---------- the Settings page
// Evan, 2026-12-14 (mockup https://claude.ai/artifact/1KTEJzwTboCk2YzToowm9L): one page for the setup you do once. The top bar's ⚙
// (#setBtn) opens it in place of the tab (class m-set on .app); the links on its left show one section at a time, in place
// (saved.setSec), never scrolling. Back, Esc or a tab button closes it. Things you touch while playing stay where they are and
// show here too ("Also …" tags); what moved here left a one-line pointer behind (Listen's input line, Exercises' sync line, the
// tutor's ⚙). Settings text is generic: it must not assume anyone's rig (Evan).
const setEl=document.getElementById('setpage'), setBtn=document.getElementById('setBtn');
const SET_SECS=[['audio','Audio input','Input, channel, monitor, latency'],['sound','Sound and backing','Click, notes, other tracks'],
  ['tutor','Tutor','Key, model, memory, log'],['data','Sync and storage','Gist, backup, files, takes'],['display','Display','Layout, dots, finger colors']];
const setSec=()=>SET_SECS.some(s=>s[0]===saved.setSec)?saved.setSec:'audio';
const MODE_NAME={explore:'Explore',name:'Quiz',find:'Quiz',drill:'Drill',practice:'Exercises',songs:'Songs'};
function setOpen(sec){
  if(sec) {saved.setSec=sec; save();}
  stopMet(); if(st.gp&&st.gp.playing) gpPause(); st.sheet=false;
  st.setOn=true; render(); const a=setEl.querySelector('.setnav a[aria-current="page"]'); if(a) a.focus({preventScroll:true});
}
function setClose(quiet){
  if(!st.setOn) return; st.setOn=false; setMonDone();
  if(!quiet){ render(); setBtn.focus({preventScroll:true}); }
}
function setShow(){ // from render(): the page, or the tab (runs from the first render, so it finds its elements itself)
  const setEl=document.getElementById('setpage'), setBtn=document.getElementById('setBtn');
  appEl.classList.toggle('m-set',!!st.setOn); setEl.hidden=!st.setOn; setBtn.setAttribute('aria-pressed',!!st.setOn);
  if(!st.setOn){ if(setEl.innerHTML) setEl.innerHTML=''; return; }
  document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed','false')); // no tab is on while Settings shows
  const a=document.activeElement; if(a&&setEl.contains(a)&&setTyping(a)) return; // don't redraw under someone typing
  setRender();
}
function setTyping(t){ return !!t&&(t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.tagName==='INPUT'&&!/^(range|button|checkbox|radio)$/i.test(t.type)); }
const setTag=t=>`<span class="settag">${t}</span>`;
const setRow=(lab,ctl,extra='')=>`<div class="srow"><span class="slab">${lab}</span><div class="sctl">${ctl}</div>${extra}</div>`;
const setSw=(sa,on,lab,v)=>`<button class="sw" data-sa="${sa}"${v?` data-v="${v}"`:''} aria-pressed="${!!on}" aria-label="${lab}" data-tip="${on?'On':'Off'}: click to turn ${on?'off':'on'}."></button>`;
const setSeg=(sa,list,v,lab)=>`<div class="seg" role="group" aria-label="${lab}">${list.map(([k,l,t])=>`<button data-sa="${sa}" data-v="${k}" aria-pressed="${k===v}"${t?` data-tip="${esc(t)}"`:''}>${l}</button>`).join('')}</div>`;
function setRender(){
  const sec=setSec();
  const nav=`<nav class="setnav" aria-label="Settings sections"><button class="btn setback" data-sa="close" data-tip="Close Settings and go back to ${MODE_NAME[st.mode]||'the tab'}. Esc does the same.">← Back to ${MODE_NAME[st.mode]||'the tab'}</button>
    ${SET_SECS.map(([k,n,d])=>`<a href="#" data-sa="sec" data-v="${k}"${k===sec?' aria-current="page"':''}><b>${n}</b><small>${d}</small></a>`).join('')}</nav>`;
  const body={audio:setAudioHTML,sound:setSoundHTML,tutor:setTutorHTML,data:setDataHTML,display:setDisplayHTML}[sec]();
  const S=SET_SECS.find(s=>s[0]===sec);
  setEl.innerHTML=`${nav}<div class="setmain" role="region" aria-label="${S[1]}"><h2>${S[1]}</h2>${body}</div>`;
  if(sec==='audio'){ setLatSync(); setMonInit(); }
}
