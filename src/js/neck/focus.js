// ---------- focus controls ----------
const selKey=document.getElementById('selKey'),selFam=document.getElementById('selFam'),selMode=document.getElementById('selMode'),selPos=document.getElementById('selPos');
function fillSelects(){
  selKey.innerHTML='<option value="-1">Random</option>'+KEY_OPTS.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
  selKey.value=F.key;
  selFam.innerHTML=Object.entries(FAMS).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');
  selFam.value=F.fam;
  selMode.innerHTML=FAMS[F.fam].modes.map((m,i)=>`<option value="${i}">${m[0]}</option>`).join('');
  selMode.value=F.mode; selMode.disabled=FAMS[F.fam].modes.length<2;
  selPos.innerHTML='<option value="-1">Whole neck</option>'+cur.pos.map(p=>`<option value="${p.lo}">${p.label}</option>`).join('')
    +(cur.custom?`<option value="${cur.custom.lo}">${cur.custom.label}</option>`:'');
  selPos.value=F.pos;
  const sT=document.getElementById('selTune'), tf=tunFind(MIDI), fileT=gpOn()&&gpSix(gpTr())?gpTr().tuning.slice().reverse():null;
  sT.innerHTML=TUNINGS.map(t=>`<option value="${t[0]}">${t[1]}${fileT&&tunSame(fileT,t[2])?' (from the file)':''}</option>`).join('')
    +(tf?'':`<option value="custom">Custom: ${esc(tunNotes())}${fileT&&tunSame(fileT,MIDI)?' (from the file)':''}</option>`)
    +(fileT&&!tunFind(fileT)&&!tunSame(fileT,MIDI)?`<option value="file">Custom: ${esc(tunNotes(fileT))} (from the file)</option>`:'');
  sT.value=tf?tf[0]:'custom';
}
function tuneTo(m){ // the player's guitar is in this tuning now: the neck, positions, chord names and sounds follow it
  if(!tunOK(m)||tunSame(m,MIDI)) return false;
  setTuning(m); saved.tune=MIDI.slice(); refresh();
  if(F.pos>=0&&!cur.pos.some(p=>p.lo===F.pos)){F.pos=-1; refresh();} // that position isn't one in this tuning
  st.visible=new Set(cur.allowed); save(); return true;
}
function focusSong(){ // the song the focus is on, in Song mode
  if(saved.fmode!=='song') return null;
  const sk=LOG.skills[saved.fsong]; return sk&&sk.kind==='song'&&!sk.gone?{id:saved.fsong,sk}:null;
}
function focusText(){
  const fs=focusSong(), tap=document.querySelector('.app').classList.contains('wide')?'':'. Tap to change.';
  document.querySelectorAll('[data-fm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fm===(fs?'song':'key')));
  document.getElementById('goal').classList.toggle('fsong',!!fs);
  if(fs){const sk=fs.sk;
    document.getElementById('focusTitle').textContent=sk.name;
    document.getElementById('focusSub').textContent=[sk.artist,songKey(sk),sk.capo?`capo ${sk.capo}`:'',sk.tempo?sk.tempo+' bpm':'',cur.posLabel.split(',')[0]].filter(Boolean).join(' · ')+tap;
    return;}
  const k=F.key>=0?keyName(F.key):'Random key';
  const scale=F.fam==='chrom'?'all notes':modeName();
  document.getElementById('focusTitle').textContent=`${k} ${scale}`;
  document.getElementById('focusSub').textContent=cur.posLabel+tap;
}
function fillSongSel(){
  const el=document.getElementById('selSong'), list=songSteps();
  el.innerHTML=list.length?list.map(({id,s})=>`<option value="${esc(id)}"${id===saved.fsong?' selected':''}>${esc(s.name)}${s.artist?' · '+esc(s.artist):''}</option>`).join(''):'<option value="">No songs yet</option>';
}
function setFocusSong(id){
  // Song mode: the focus takes the song's key, and Drill plays its chords with its strum pattern and tempo
  const sk=LOG.skills[id]; if(!sk) return;
  if(saved.fmode!=='song') saved.fkey={key:F.key,fam:F.fam,mode:F.mode,pos:F.pos,line:D.line,prog:songProg(D.prog)?'pop':D.prog};
  saved.fmode='song'; saved.fsong=id;
  if(st.mode==='songs'){st.song=id; st.newSong=false; st.vpick=null;}
  stopMet(); st.paused=false; applySetup(songSetup(sk,id),false); fillSongSel();
  if(st.mode==='drill'){st.picking=false; regen();} else render();
}
function setFocusKey(){
  // back to Key mode: the key, scale, mode and position you had before
  if(saved.fmode!=='song') return;
  saved.fmode='key'; const k=saved.fkey;
  if(k){Object.assign(F,{key:k.key,fam:k.fam,mode:k.mode,pos:k.pos}); if(songProg(D.prog)){D.prog=k.prog||'pop'; if(k.line) D.line=k.line;}}
  stopMet(); st.paused=false; focusChanged();
}
document.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>{
  if(b.dataset.fm==='key') return setFocusKey();
  if(focusSong()) return;
  const list=songSteps(), id=(list.find(x=>x.id===saved.fsong)||list[0]||{}).id;
  if(!id){st.newSong=true; setMode('songs'); return;} // no songs yet: add one first
  setFocusSong(id);
});
document.getElementById('selSong').onchange=e=>{ if(e.target.value) setFocusSong(e.target.value); };
function focusChanged(){
  refresh(); st.visible=new Set(cur.allowed); save(); fillSelects();
  if(st.mode==='drill') regen();
  else if(st.mode==='explore'||st.mode==='practice'||st.mode==='songs') render(); else newQuestion();
}
selKey.onchange=()=>{F.key=+selKey.value;focusChanged();};
selFam.onchange=()=>{F.fam=selFam.value;F.mode=0;D.chord=0;focusChanged();};
selMode.onchange=()=>{F.mode=+selMode.value;D.chord=0;focusChanged();};
selPos.onchange=()=>{F.pos=+selPos.value;st.picking=false;focusPosChanged();focusChanged();};
document.getElementById('selTune').onchange=e=>{const v=e.target.value, t=TUNINGS.find(x=>x[0]===v), m=t?t[2]:v==='file'&&gpOn()?gpTr().tuning.slice().reverse():null;
  if(m&&tuneTo(m)){fillSelects(); focusChanged();} else fillSelects();};
document.getElementById('focusBtn').onclick=e=>{
  const g=document.getElementById('focusGrid'); g.hidden=!g.hidden; e.currentTarget.setAttribute('aria-expanded',!g.hidden);
};
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
  const list=cur.pos.map(p=>p.lo); if(st.mode!=='drill') list.unshift(-1);
  let i=list.indexOf(F.pos);
  if(i<0){ // custom or whole: jump to nearest in step direction
    const dir=+b.dataset.step; const c=F.pos<0?(dir>0?-1:99):F.pos;
    const cand=dir>0?list.filter(x=>x>c):list.filter(x=>x<c).reverse();
    F.pos=cand.length?cand[0]:list[dir>0?0:list.length-1];
  } else F.pos=list[(i+ +b.dataset.step+list.length)%list.length];
  st.picking=false; focusPosChanged(); focusChanged();
});

