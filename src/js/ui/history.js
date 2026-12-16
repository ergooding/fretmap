// ---------- browser history ----------
// The app stays one page, but each tab, the song open in Songs, the settings sheet and the glossary get an entry in the browser's history, so Back returns to the previous screen.
const exKey=()=>st.ex?`${st.ex.rid||''}/${st.ex.uid||st.ex.ex}`:null;
function navNow(){return {mode:st.mode,song:st.mode==='songs'?(st.newSong?'+':st.song||null):null,sheet:!!st.sheet&&st.mode==='drill',gloss:!document.getElementById('gloss').hidden,ex:exKey(),set:!!st.setOn};}
const navKey=s=>s?[s.mode,s.song,s.sheet,s.gloss,s.ex||'',!!s.set].join('|'):'';
function navSync(){
  if(st.navBusy||!window.history||!history.replaceState) return;
  const now=navNow(), hs=history.state, was=hs&&hs.fm;
  if(!was){history.replaceState({fm:now},''); return;} // the entry the page loaded into
  if(navKey(now)===navKey(was)) return;
  // closing the sheet or the glossary steps back over the entry that opening it added
  if(hs.pushed&&(was.sheet||was.gloss||was.set)&&navKey({...was,sheet:now.sheet,gloss:now.gloss,set:now.set})===navKey(now)){st.navSelf=true; history.back(); return;}
  history.pushState({fm:now,pushed:true},'');
}
addEventListener('popstate',e=>{
  const s=e.state&&e.state.fm; if(!s) return;
  if(st.navSelf){ st.navSelf=false; const n=navNow(); if(navKey(n)!==navKey(s)) history.pushState({fm:n,pushed:true},''); return; } // our own step back, after closing something; something opened since keeps its entry
  st.navBusy=true;
  try{
    if(!s.gloss&&!document.getElementById('gloss').hidden) closeGloss();
    if((s.ex||null)!==exKey()){ // back into an exercise, or out of one
      const [r_,u]=(s.ex||'/').split('/'), r=r_&&LOG.routines[r_], k=r?r.items.findIndex(x=>x.uid===u):-1;
      if(k>=0) exGo(r,k); else if(!r_&&exOf(u)) exStart({ex:u}); else st.ex=null;
    }
    if(s.mode!==st.mode) setMode(s.mode);
    if(s.mode==='songs'){
      st.newSong=s.song==='+'; st.vpick=null;
      if(s.song&&s.song!=='+'&&LOG.skills[s.song]){st.song=s.song; if(focusSong()&&saved.fsong!==s.song) setFocusSong(s.song);}
    }
    if(!!s.set!==!!st.setOn){ if(s.set) st.setOn=true; else setClose(true); }
    st.sheet=s.sheet&&st.mode==='drill'; render();
    if(s.gloss&&document.getElementById('gloss').hidden) openGloss();
  }finally{st.navBusy=false;}
  const now=navNow(); if(navKey(now)!==navKey(s)) history.replaceState({...e.state,fm:now},''); // the song it named is gone
});

