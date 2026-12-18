// ---- talking to the tutor (voice)
// Evan, 2026-12-18: talk to the tutor through a USB microphone and hear it answer, with as little delay as possible. A USB
// microphone needs no cable: the browser lists it as an input like any other, picked in Settings › Tutor › Voice.
// Speech to text: the browser's SpeechRecognition (Chrome, Edge), fed the picked microphone's track (start(track)), words shown
// live in the box as you talk; on this computer when Chrome has its language model (processLocally), else Chrome's online
// service. It ends when you pause (saved.tuVEnd s with no new words), or when you let go of the held button. The text waits in
// the box unless "Send when I stop talking" is on. Text to speech: speechSynthesis, sentence by sentence while the reply streams
// in (tuPost's stream): the whole answer, list lines as sentences, never shapes, links, staffs or notes (tvFeedRun).
// Nothing is spoken while fretmap plays, playing stops the speech, and the microphone is off while it speaks (no echo); the
// mic button or Stop interrupts it. Each spoken turn's timings show under the box and go to the developer log (kind 'voice').
// More fluid (Evan, 2026-12-18): a spoken message heard spoken asks for a spoken-style answer (tvNote); with headphones (saved.tuVPhones) the microphone stays open while it speaks and talking cuts it off
// (how 'barge'); the pause that ends a turn is the set pause, longer after a trailing word (tvEndWait). tvClean drops what the recognizer makes up.
// Names tv*, state TV, settings saved.tuMic {id,label}, tuVLocal ('auto'|'local'|'cloud'), tuVEnd, tuVSend, tuSpeak, tuVoice,
// tuVRate, tuVAgain, tuVModel, tuVPhones.
const TV={on:false,rec:null,stream:null,track:null,an:null,src:null,base:'',heard:'',last:0,t0:0,how:'',err:'',errAct:'',msg:'',errCode:'',
  q:[],speaking:false,feed:null,timer:0,wt:0,closeT:0,test:false,testText:'',vt:null,lastVt:null,turn:null,noTrack:false,noPh:false,local:'',devErr:''};
const TV_MIC=ICO('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>');
const tvSR=()=>window.SpeechRecognition||window.webkitSpeechRecognition||null;
const tvSynth=()=>window.speechSynthesis||null;
const tvLang=()=>(navigator.language||'en-US');
const tvEndMs=()=>Math.round((saved.tuVEnd||0.8)*1000);
const tvPlaying=()=>!!(st.playing||st.gp&&st.gp.playing);
const tvMode=()=>['local','cloud'].includes(saved.tuVLocal)?saved.tuVLocal:'auto';

// the voice microphone, kept open a minute after use so the next press starts at once
async function tvOpen(){
  clearTimeout(TV.closeT);
  if(TV.stream&&TV.track&&TV.track.readyState==='live') return TV.stream;
  const want=saved.tuMic||{}; let id=want.id;
  if(want.label){ await lsDevices(); const D=LS.devs||[], d=D.find(d=>d.deviceId===want.id)||D.find(d=>d.label===want.label); if(d) id=d.deviceId; }
  const cons=x=>({audio:{...(x?{deviceId:{exact:x}}:{}),channelCount:{ideal:1},echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  let s; TV.devErr='';
  try{ s=await navigator.mediaDevices.getUserMedia(cons(id)); }
  catch(e){ if(!id||e.name==='NotAllowedError'||e.name==='SecurityError') throw e; s=await navigator.mediaDevices.getUserMedia(cons(null)); TV.devErr=`${want.label||'The microphone you picked'} wasn’t found, so the default microphone is used.`; }
  TV.stream=s; TV.track=s.getAudioTracks()[0]||null;
  lsDevices().then(()=>{ if(st.setOn&&setSec()==='tutor') setRender(); }); // the names show once the browser allows the microphone
  try{ ensureAC(); const src=ac.createMediaStreamSource(s), an=ac.createAnalyser(); an.fftSize=1024; src.connect(an); TV.src=src; TV.an=an; }catch(e){ TV.an=null; TV.src=null; }
  return s;
}
function tvClose(){ clearTimeout(TV.closeT); try{ if(TV.src) TV.src.disconnect(); }catch(e){} if(TV.stream) TV.stream.getTracks().forEach(t=>t.stop()); TV.stream=TV.track=TV.an=TV.src=null; }
function tvCloseSoon(){ clearTimeout(TV.closeT); TV.closeT=setTimeout(()=>{ if(!TV.on) tvClose(); },saved.tuVAgain&&saved.tuSpeak?180000:60000); }
function tvLevel(){ const an=TV.an; if(!an||!an.getFloatTimeDomainData) return 0; const b=new Float32Array(an.fftSize); an.getFloatTimeDomainData(b);
  let p=0; for(let i=0;i<b.length;i++) p=Math.max(p,Math.abs(b[i])); return p>0?Math.max(0,Math.min(1,(20*Math.log10(p)+54)/54)):0; } // −54..0 dB as 0..1, as Settings' meters

// is Chrome's own speech model on this computer? ('available', 'downloadable', 'downloading', 'unavailable', or '' if it can't say)
async function tvLocalState(){ const R=tvSR(); if(!R||typeof R.available!=='function') return TV.local='';
  try{ TV.local=String(await R.available({langs:[tvLang()],processLocally:true})); }catch(e){ TV.local=''; } return TV.local; }
async function tvInstall(){ const R=tvSR(); if(!R||typeof R.install!=='function') return;
  TV.local='downloading'; tvShow(); let ok=false; try{ ok=await R.install({langs:[tvLang()],processLocally:true}); }catch(e){}
  await tvLocalState(); if(!ok&&TV.local!=='available') TV.err='Chrome couldn’t download its speech model just now. Try again later; meanwhile the online service is used.'; tvShow(); }

// words to listen out for: the songs, the open file, the song's chords as you'd say them, and guitar words
const TV_WORDS=['CAGED','pentatonic','Mixolydian','Dorian','Phrygian','Lydian','Aeolian','Locrian','arpeggio','hammer-on','pull-off','palm mute','barre chord','power chord','triad','capo','DADGAD','drop D','strum pattern','boom-chuck','bpm','fretmap'];
function tvWords(){ const w=new Set(TV_WORDS);
  try{ for(const s of Object.values(LOG.skills||{})) if(s&&s.kind==='song'&&!s.gone){ if(s.name) w.add(s.name); if(s.artist) w.add(s.artist); } }catch(e){}
  try{ const g=st.gp; if(g&&g.song){ if(g.song.title) w.add(g.song.title); if(g.song.artist) w.add(g.song.artist); } }catch(e){}
  try{ for(const x of tuSongGrips()) if(x.c&&x.c.name) w.add(tvSpoken(x.c.name)); }catch(e){}
  return [...w].filter(Boolean).slice(0,120); }
// what the recognizer makes up (Evan's log, 2026-12-18: near-silence came back as "Dorian palm mute ×19 boom-chuck", its own hint
// words in list order, and was sent): a word or phrase said 3+ times running is dropped, and what's left is nothing if it's only hint words
function tvClean(h){ const w=String(h||'').split(/\s+/).filter(Boolean), k=w.map(x=>x.toLowerCase().replace(/[^a-z0-9'-]/g,'')), cut=new Array(w.length).fill(false);
  for(let n=1;n<=3;n++) for(let i=0;i+n<=k.length;i++){ let r=1; while(i+(r+1)*n<=k.length&&k.slice(i+r*n,i+(r+1)*n).join(' ')===k.slice(i,i+n).join(' ')) r++;
    if(r>=3){ for(let j=i;j<i+r*n;j++) cut[j]=true; i+=r*n-1; } }
  const t=w.filter((x,i)=>!cut[i]).join(' ');
  let rest=' '+t.toLowerCase().replace(/[^a-z0-9' -]/g,' ')+' '; for(const x of [...TV_WORDS].sort((a,b)=>b.length-a.length)) rest=rest.split(' '+x.toLowerCase()+' ').join('  ');
  return /[a-z0-9]/.test(rest)?t:''; }
function tvRec(){
  const R=tvSR(), r=new R(); r.lang=tvLang(); r.interimResults=true; r.continuous=true; r.maxAlternatives=1;
  const m=tvMode(); if('processLocally' in r) r.processLocally=m==='local'||m==='auto'&&TV.local==='available';
  if(!TV.noPh&&'phrases' in r&&typeof window.SpeechRecognitionPhrase==='function'){ try{ r.phrases=tvWords().map(x=>new window.SpeechRecognitionPhrase(x,1)); }catch(e){} }
  return r; }

// listen: how = 'click' (ends when you pause, or on a second click), 'hold' (ends when you let go), 'again' (after a spoken reply), 'test'
async function tvListen(how){
  if(TV.on) return; const R=tvSR();
  if(!R){ tvFail('none'); return; }
  if(how!=='barge') tvHush(); // anything being said stops: you're talking now (with headphones it stops once you do)
  Object.assign(TV,{on:true,how,test:how==='test',heard:'',last:0,t0:performance.now(),err:'',errAct:'',msg:'',errCode:'',testText:''});
  const inp=document.getElementById('tuIn'); TV.base=TV.test?'':(inp&&inp.value.trim()?inp.value.replace(/\s+$/,'')+' ':'');
  tvShow();
  if(tvMode()==='auto'&&!TV.local) await tvLocalState();
  try{ await tvOpen(); }catch(e){ TV.on=false; tvFail(e.name==='NotAllowedError'||e.name==='SecurityError'?'not-allowed':e.name==='NotFoundError'||e.name==='OverconstrainedError'?'audio-capture':'mic',e.message); return; }
  if(!TV.on) return; // stopped while the microphone opened
  tvStart();
}
function tvStart(){
  const r=TV.rec=tvRec(); TV.withTrack=false; TV.errCode='';
  r.onresult=e=>{ if(r!==TV.rec) return; let s=''; for(let i=0;i<e.results.length;i++) s+=e.results[i][0].transcript; const h=tvClean(s.replace(/\s+/g,' ').trim()), L=e.results[e.results.length-1];
    TV.fin=!!(L&&L.isFinal); if(h===TV.heard) return; TV.heard=h; TV.last=performance.now();
    if(TV.how==='barge'&&h.replace(/[^a-z]/gi,'').length>=2){ tvHush(); TV.how='click'; } // you started talking: it stops and listens
    tvPut(); };
  r.onerror=e=>{ if(r===TV.rec) TV.errCode=e.error||'other'; };
  r.onend=()=>{ if(r!==TV.rec) return; TV.rec=null; tvEnded(); };
  try{ if(TV.track&&!TV.noTrack){ r.start(TV.track); TV.withTrack=true; } else r.start(); }
  catch(e){ if(TV.withTrack||!TV.noTrack){ try{ TV.noTrack=true; TV.withTrack=false; r.start(); }catch(e2){ TV.rec=null; TV.on=false; tvFail('start',e2.message); return; } } else { TV.rec=null; TV.on=false; tvFail('start',e.message); return; } }
  clearInterval(TV.timer); TV.timer=setInterval(tvTick,60);
}
function tvEnded(){ // the recognizer stopped by itself: an error to retry without phrases or the track, or Chrome ended it
  if(!TV.on) return; const c=TV.errCode;
  if(c==='phrases-not-supported'&&!TV.noPh){ TV.noPh=true; tvStart(); return; }
  if(TV.withTrack&&(c==='audio-capture'||c==='not-allowed'&&TV.track)&&!TV.noTrack){ TV.noTrack=true; tvStart(); return; } // this browser can't listen to a picked track: the default microphone
  if(tvMode()==='auto'&&c==='service-not-allowed'&&TV.local==='available'){ TV.local='unavailable'; tvStart(); return; }
  tvStop('ended');
}
function tvTick(){
  const lv=tvLevel(); document.querySelectorAll('.tu-mic.on,#tvLv').forEach(el=>el.style.setProperty('--lv',lv.toFixed(3)));
  if(!TV.on) return; const t=performance.now();
  if(tvDown&&t-tvDown>350&&!TV.test) TV.how='hold'; // still held down: push to talk, ended by letting go
  if(TV.heard&&TV.how!=='hold'&&TV.how!=='barge'&&!tvDown&&t-TV.last>=tvEndWait()) tvStop('pause');
  else if(!TV.heard&&TV.how!=='barge'&&t-TV.t0>(TV.how==='again'?8000:12000)) tvStop('silence');
}
// the words so far go into the box, after what was there already
function tvPut(){ if(TV.test){ TV.testText=TV.heard; const h=document.getElementById('tvHeard'); if(h) h.textContent=TV.heard?`Heard: ${TV.heard}`:'Listening… say something'; return; }
  const inp=document.getElementById('tuIn'); if(inp){ inp.value=TV.base+TV.heard; inp.scrollTop=inp.scrollHeight; } tvShow(); }
function tvStop(why){
  if(!TV.on) return; TV.on=false; TV.endAt=performance.now(); clearInterval(TV.timer);
  const r=TV.rec; TV.rec=null; if(r){ try{ r.abort(); }catch(e){} }
  tvCloseSoon();
  const text=TV.heard, c=TV.errCode;
  if(TV.test){ TV.testText=text; if(!text&&c&&c!=='aborted'&&c!=='no-speech') tvFail(c); tvShow(); return; }
  if(!text){ if(why==='cancel'||c==='aborted'){ tvShow(); return; }
    if(c&&c!=='no-speech') tvFail(c); else if(TV.how!=='again') tvFail('no-speech'); else tvShow(); return; }
  tvPut();
  if(saved.tuVSend||TV.how==='again') tvSendNow();
  else { const inp=document.getElementById('tuIn'); if(inp){ st.tu.typing=true; inp.focus(); } tvShow(); }
}
function tvSendNow(){
  const inp=document.getElementById('tuIn'); if(!inp) return; if(st.tu.busy){ TV.waitSend={heard:TV.last,end:TV.endAt}; tvShow(); return; } // the last answer is still arriving: sent once it's in
  const v=inp.value; if(!v.trim()) return; inp.value='';
  TV.turn={heard:TV.last,end:TV.endAt}; st.tu.typing=true; tuSend(v);
}
const TV_ERR={
  none:['This browser can’t turn speech into text. Chrome and Edge can.',''],
  'not-allowed':['The microphone is blocked for this page. Click the icon at the left of the address bar, set Microphone to Allow, then press the microphone again.',''],
  'audio-capture':['No microphone was found. Plug it in, then pick it in Settings › Tutor › Voice.','set'],
  mic:['The microphone wouldn’t open. Check it’s plugged in and not in use by another app, then try again.','set'],
  'no-speech':['Didn’t hear anything. Check the microphone in Settings › Tutor › Voice: Test shows its level.','set'],
  network:['Chrome couldn’t reach its online speech service. Check the internet, or set Recognition to “On this computer” in Settings › Tutor › Voice.','set'],
  'service-not-allowed':['Chrome won’t run speech recognition here. Settings › Tutor › Voice: Recognition says whether its model is on this computer.','set'],
  'language-not-supported':['Chrome can’t recognize this language here. Try Recognition set to Chrome’s online service.','set'],
  start:['Speech recognition wouldn’t start. Try again in a moment.',''],
};
function tvFail(code,detail){ const e=TV_ERR[code]||[`Speech recognition stopped (${code}).`,''];
  TV.err=e[0]; TV.errAct=e[1]; TV.errCode=code; tuLog({kind:'voice',error:code,...(detail?{detail:String(detail).slice(0,200)}:{})}); tvShow(); }

// ---- speaking
function tvVoices(){ const S=tvSynth(); let v=[]; try{ v=S?S.getVoices()||[]:[]; }catch(e){} return v; }
function tvVoice(){ const vs=tvVoices(), en=v=>/^en/i.test(v.lang||'');
  return vs.find(v=>v.voiceURI===saved.tuVoice)||vs.find(v=>v.localService&&en(v)&&v.default)||vs.find(v=>v.localService&&en(v))||vs.find(en)||vs[0]||null; }
// how a line is said: chord symbols and degrees as words (E/G♯ "E over G sharp", Am7 "A minor 7", ♭3 "flat 3"), no markdown
const TV_SUF=[['maj','major '],['min','minor '],['dim','diminished '],['aug','augmented '],['sus','sus '],['add','add '],['M','major '],['m','minor '],['°','diminished '],['ø','half-diminished '],['+','augmented ']];
function tvAcc(a){ return a==='#'||a==='♯'?' sharp':a==='b'||a==='♭'?' flat':''; }
function tvChord(root,acc,suf,bass,bacc){
  let s=suf||'', out=root+tvAcc(acc)+' ';
  while(s){ const k=TV_SUF.find(([x])=>s.startsWith(x)); if(k){ out+=k[1]; s=s.slice(k[0].length); continue; }
    const m=/^([#♯b♭]?)(\d+)/.exec(s); if(m){ out+=(m[1]?tvAcc(m[1]).trim()+' ':'')+m[2]+' '; s=s.slice(m[0].length); continue; }
    const p=/^[(),/]/.exec(s); if(p){ s=s.slice(1); continue; } out+=s; break; }
  if(bass) out+='over '+bass+tvAcc(bacc);
  return out.replace(/\s+/g,' ').trim(); }
function tvSpoken(t){
  let s=String(t||'').replace(/\*\*|__|`/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[→⟶]/g,' to ').replace(/↔/g,' and ').replace(/(\d)\s*[–—]\s*(\d)/g,'$1 to $2').replace(/\s*[–—]\s*/g,', ');
  s=s.replace(/(^|[^\w#♯♭])([A-G])([#♯b♭]?)((?:maj|min|dim|aug|sus|add|M|m|°|ø|\+|[#♯b♭]?\d{1,2}|\((?:[#♯b♭]?\d{1,2},?)+\))*)(?:\/([A-G])([#♯b♭]?))?(?![\w#♯♭'’])/g,
    (all,pre,root,acc,suf,bass,bacc)=>(!acc&&!suf&&!bass)?all:pre+tvChord(root,acc,suf,bass,bacc));
  s=s.replace(/https?:\/\/\S+/g,'').replace(/(\d)\s?ms\b/g,'$1 milliseconds').replace(/(\d)\s?bpm\b/gi,'$1 BPM').replace(/(\d)\s?s\b(?![’'])/g,'$1 seconds')
    .replace(/(\d)\s?×/g,'$1 times').replace(/×\s?(\d)/g,'times $1').replace(/~\s?(\d)/g,'about $1').replace(/\s&\s/g,' and ').replace(/\bvs\.?\s/g,'versus ');
  s=s.replace(/(^|[^\w])([#♯b♭])(\d{1,2})\b/g,(a,p,x,n)=>p+tvAcc(x).trim()+' '+n).replace(/♯/g,' sharp').replace(/♭/g,' flat');
  return s.replace(/\s+/g,' ').trim(); }
function tvSay(text){ const S=tvSynth(), say=tvSpoken(text); if(!S||!say) return;
  const u=new window.SpeechSynthesisUtterance(say), v=tvVoice(); if(v){ u.voice=v; u.lang=v.lang; } u.rate=saved.tuVRate||1.1;
  u.onstart=()=>{ if(TV.vt&&!TV.vt.audio){ TV.vt.audio=performance.now(); tvShow(); } TV.speaking=true; tvShow(); if(saved.tuVPhones&&!TV.on&&tvSR()) tvListen('barge'); };
  u.onend=u.onerror=()=>{ TV.q=TV.q.filter(x=>x!==u); if(!TV.q.length){ TV.speaking=false; clearInterval(TV.wt); tvShow(); tvSpoke(); } };
  TV.q.push(u); TV.speaking=true; S.speak(u);
  clearInterval(TV.wt); TV.wt=setInterval(()=>{ if(tvPlaying()) tvHush(); },250); } // fretmap started playing: the music wins
function tvHush(){ const S=tvSynth(), had=TV.q.length; TV.q=[]; TV.speaking=false; clearInterval(TV.wt); if(TV.feed) TV.feed.off=true; if(S&&had) try{ S.cancel(); }catch(e){} if(had) tvShow(); }
function tvSpoke(){ // the queue ran out: listen again if asked, once the reply is done and nothing plays
  if(TV.on&&TV.how==='barge'){ if(st.tu.busy) return; TV.how=saved.tuVAgain&&TV.again?'again':'click'; TV.again=false; TV.t0=performance.now(); if(TV.how==='click'&&!TV.heard){ tvStop('cancel'); } tvShow(); return; } // the barge-in microphone carries on as the next turn
  if(!saved.tuVAgain||!saved.tuSpeak||!TV.again||st.tu.busy||TV.on||tvPlaying()||(st.tu.msgs[st.tu.msgs.length-1]||{}).who!=='ai') return; TV.again=false; setTimeout(()=>{ if(!TV.on&&!st.tu.busy&&!TV.q.length) tvListen('again'); },250); }
// a reply streaming in: the whole answer is spoken (Evan, 2026-12-18), sentence by sentence as each one ends. A list line is said
// without its dash ("New tendency: passes 5 to 7 came in 50 to 75 milliseconds late"); what can't be said is skipped: Shape, View,
// Staff, Note (Remembered), Choice lines, tables and code; an Offer is asked at the end. A line still arriving waits until it can't be
// one of those. Past TV_CAP characters it stops at a sentence and says the rest is on screen.
const TV_MARK=/^\s*(?:shape|view|staff|note|choice|offer|remembered)\s*:|^\s*\|/i, TV_CAP=1400;
function tvFeedText(d){ const f=TV.feed; if(!f||f.off) return; if(TV.vt&&!TV.vt.first) TV.vt.first=performance.now(); f.buf+=d; tvFeedRun(f,false); }
function tvFeedCall(){ const f=TV.feed; if(!f||f.off) return; tvFeedRun(f,true); f.all+=f.buf+'\n\n'; f.buf=''; f.done=0; } // a call's text is over; the next call (after a lookup) starts its own
function tvFeedRun(f,end){
  const all=f.buf.split('\n'), tail=end?null:all.pop(), lines=[]; let code=false;
  for(const l of all){ if(/^\s*```/.test(l)){ code=!code; continue; } if(!code&&!TV_MARK.test(l)) lines.push(l); }
  if(tail!=null&&!code&&!/^\s*(?:[a-z]{0,10}|`{0,3}|\|.*)$/i.test(tail)&&!TV_MARK.test(tail)) lines.push(tail); // past any markup word: it can be said
  const text=lines.map(l=>l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/,'').replace(/^\s*#+\s*/,'')).join('\n');
  let s=text.slice(f.done);
  const say=p=>{ if(f.capped) return; f.said=(f.said||0)+p.length; if(f.said>TV_CAP&&f.said-p.length>0){ f.capped=true; tvSay('That’s the gist. The rest is on screen.'); return; } tvSay(p); };
  for(;;){ const k=/[.!?]["”’)]*\s|\n/.exec(s); if(!k) break; const piece=s.slice(0,k.index+k[0].length); f.done+=piece.length; s=s.slice(piece.length); if(piece.trim()) say(piece.trim()); }
  if(end&&s.trim()){ f.done+=s.length; say(s.trim()); }
  if(end){ const o=/^[ \t]*offer\s*:\s*(.+)$/im.exec(f.buf); if(o&&!f.offer&&!f.capped){ f.offer=true; tvSay(`Want me to set up ${o[1].replace(/[.?!]\s*$/,'')}?`); } }
}
// a spoken message, heard spoken: the tutor is asked to answer the way you'd talk (this message only; the cached prompt is untouched)
function tvNote(){ return TV.turn&&saved.tuSpeak&&tvSynth()?'(From fretmap, not the player.) The player said this out loud and will hear your answer spoken. Answer the way you would talk: one to three short sentences, no lists, headings or bold, and no Shape, View or Staff lines unless they ask to see something. Tools and an Offer line are fine.':''; }
// how long a pause ends what you're saying: the pause set in Settings, longer after a word that leads on (Evan, 2026-12-18: the shorter
// wait after what the recognizer called a finished sentence cut him off mid-thought, so it's gone)
const TV_ON=/\b(?:and|or|but|so|the|a|an|to|of|with|from|for|because|if|when|then|um|uh|er|my|your|than|into)$/i;
function tvEndWait(){ const b=tvEndMs(); return TV_ON.test(TV.heard)?Math.min(3000,Math.max(b*2,1500)):b; }

// tuSend's hooks: before the first call, and once the message is answered
function tvBegin(){ const T=st.tu, v=TV.turn; TV.turn=null; TV.again=!!v;
  TV.vt={...(v||{}),sent:performance.now(),voice:!!v}; T.vModel=v&&TU_MODELS.some(m=>m[0]===saved.tuVModel)?saved.tuVModel:'';
  const say=saved.tuSpeak&&tvSynth()&&!tvPlaying(); if(say) tvHush();
  TV.feed=say?{buf:'',all:'',done:0,off:false,offer:false}:null; }
function tvDone(){ const T=st.tu, f=TV.feed, vt=TV.vt; T.vModel='';
  if(f&&!f.off) tvFeedCall();
  if(vt){ TV.lastVt=vt; const r=x=>x?Math.round(x):undefined;
    if(vt.voice||f) tuLog({kind:'voice',spoken:!!f,model:tuModel(),...(vt.voice?{endpoint:r(vt.end-vt.heard),send:r(vt.sent-vt.end)}:{}),firstWords:vt.first?r(vt.first-vt.sent):null}); }
  TV.feed=null; tvShow();
  if(TV.waitSend){ const w=TV.waitSend; TV.waitSend=null; const inp=document.getElementById('tuIn'); if(inp&&inp.value.trim()){ const v=inp.value; inp.value=''; TV.turn=w; setTimeout(()=>tuSend(v),0); return; } }
  if(!TV.q.length) tvSpoke(); }
// tuPost streams only while something listens: this is what tuCall passes
const tvStreamTo=()=>TV.feed&&!TV.feed.off?tvFeedText:null;

// ---- what shows
function tvTimes(v){ if(!v||!v.sent) return ''; const s=x=>`${(x/1000).toFixed(1)} s`, p=[];
  if(v.voice&&v.end) p.push(`pause heard ${s(v.end-v.heard)}`);
  if(v.first) p.push(`Claude’s first words ${s(v.first-v.sent)}`);
  if(v.audio&&v.first) p.push(`speaking ${s(v.audio-v.first)} later`);
  const t0=v.voice&&v.heard?v.heard:v.sent, t1=v.audio||v.first; if(t1&&p.length>1) p.push(`${s(t1-t0)} in all`);
  return p.join(' · '); }
function tvMicHTML(){ const can=!!tvSR();
  return `<button class="icon tu-mic${TV.on&&!TV.test?' on':''}" data-tv="mic" aria-pressed="${TV.on&&!TV.test}" aria-label="${TV.on?'Stop listening':'Talk'}"${can?'':' disabled'} data-tip="${can?(TV.on?'Listening: stops when you pause. Click to stop now.':'Click and talk: your words go into the box and it stops when you pause. Or hold it while you talk and let go to stop.'):'This browser can’t turn speech into text. Chrome and Edge can.'}">${TV_MIC}</button>`; }
function tvMsgHTML(){
  if(TV.err) return `<span class="tu-err">${esc(TV.err)}</span>${TV.errAct==='set'?' <button class="btn sm" data-tu="set">Settings › Tutor</button>':''} <button class="icon sm" data-tv="errx" aria-label="Dismiss">✕</button>`;
  if(TV.on&&!TV.test) return `<span class="tv-live">● Listening${TV.how==='hold'?' while you hold':''}${TV.devErr?` · ${esc(TV.devErr)}`:''}</span>`;
  if(TV.speaking) return `<span>Speaking…</span> <button class="btn sm" data-tv="hush" data-tip="Stop speaking. The microphone button does too.">■ Stop</button>`;
  const v=TV.vt&&st.tu.busy?TV.vt:TV.lastVt; return v?`<span class="hint">${esc(tvTimes(v))}</span>`:''; }
function tvShow(){
  const b=document.querySelector('#tutor .tu-mic'); if(b) b.outerHTML=tvMicHTML();
  const m=document.getElementById('tuVMsg'); if(m) m.innerHTML=tvMsgHTML();
  const k=document.querySelector('#tutor [data-tv=spk]'); if(k) k.outerHTML=tvSpkHTML();
  const t=document.getElementById('tvTest'); if(t) t.innerHTML=tvTestHTML();
}
const tvSpkHTML=()=>`<button class="icon sm" data-tv="spk" aria-pressed="${!!saved.tuSpeak}" aria-label="${saved.tuSpeak?'Spoken replies on':'Spoken replies off'}" data-tip="${saved.tuSpeak?'The tutor says its answers out loud. Click to stop that.':'Click to hear the tutor’s answers out loud.'}">${saved.tuSpeak?ICONS.sound:ICONS.mute}</button>`;

// Settings › Tutor › Voice
function tvTestHTML(){ return TV.on&&TV.test?`<button class="btn sm" data-tv="test">Stop</button> <span class="tv-meter"><i id="tvLv"></i></span> <span id="tvHeard">${TV.testText?`Heard: ${esc(TV.testText)}`:'Listening… say something'}</span>`
  :`<button class="btn sm" data-tv="test" data-tip="Listen through this microphone: a level meter and the words it hears.">Test</button>${TV.testText?` <span id="tvHeard">Heard: ${esc(TV.testText)}</span>`:''}`; }
function tvSetHTML(){
  const devs=LS.devs||[], pick=saved.tuMic||{}, R=tvSR(), sw=(k,lab,tip)=>`<button class="sw" data-tv="sw" data-v="${k}" aria-pressed="${!!saved[k]}" aria-label="${lab}" data-tip="${tip}"></button>`;
  if(!LS.devs&&navigator.mediaDevices) lsDevices().then(()=>{ if(st.setOn&&setSec()==='tutor') setRender(); });
  if(R&&TV.local===''&&!TV.asked){ TV.asked=true; tvLocalState().then(()=>{ if(st.setOn&&setSec()==='tutor') setRender(); }); }
  const opts=`<option value="">Default (the computer’s)</option>`+devs.map((d,i)=>`<option value="${esc(d.deviceId)}"${d.deviceId===pick.id||!devs.some(x=>x.deviceId===pick.id)&&d.label&&d.label===pick.label?' selected':''}>${esc(d.label||`Input ${i+1}`)}</option>`).join('');
  const loc=TV.local==='available'?'on this computer':TV.local==='downloadable'?'not downloaded':TV.local==='downloading'?'downloading…':TV.local==='unavailable'?'not offered':'';
  const vs=tvVoices(), cv=tvVoice(), vlist=[...vs.filter(v=>v.localService),...vs.filter(v=>!v.localService)];
  const body=!R?'<p class="hint">This browser can’t turn speech into text. Chrome and Edge can.</p>':`
    ${setRow('Microphone',`<select id="tvMic" data-tip="The microphone you talk into. Pick your voice microphone, not the guitar input.">${opts}</select><button class="icon sm" data-tv="devs" aria-label="Look for inputs again" data-tip="Read the list of inputs again.">↻</button>`)}
    ${setRow('Test',`<span id="tvTest">${tvTestHTML()}</span>`)}
    ${setRow('Recognition',`<select id="tvLocal" data-tip="Where speech is turned into text. On this computer keeps your voice here and is usually quickest; Chrome’s online service sends it to Google.">${[['auto','Quickest available'],['local','On this computer'],['cloud','Chrome’s online service']].map(([v,l])=>`<option value="${v}"${tvMode()===v?' selected':''}>${l}</option>`).join('')}</select>${loc?` <span class="hint">Model: ${loc}</span>`:''}${TV.local==='downloadable'?' <button class="btn sm" data-tv="install" data-tip="Download Chrome’s speech model for this language once, so speech is recognized on this computer.">Download</button>':''}`)}
    ${setRow('Ends after a pause of',`<input id="tvEnd" type="range" min="0.4" max="2.5" step="0.1" value="${saved.tuVEnd||0.8}" data-tip="How long a pause ends what you’re saying. Shorter answers sooner; longer lets you think mid-sentence."> <span class="sval" id="tvEndV">${(saved.tuVEnd||0.8).toFixed(1)} s</span>`)}
    ${setRow('Send when I stop talking',sw('tuVSend','Send when I stop talking','Off: your words wait in the box for you to check and send. On: they’re sent as soon as you pause.'))}
    ${setRow('Speak replies',sw('tuSpeak','Speak replies','The tutor reads each answer out loud as it arrives, bullets included. Diagrams, links and notes stay on screen. Also the speaker button in the tutor.'),setTag('Also in the tutor'))}
    ${setRow('Voice',`<select id="tvVoice" data-tip="Voices marked online are spoken by a web service and start a little later.">${vlist.map(v=>`<option value="${esc(v.voiceURI)}"${cv&&v.voiceURI===cv.voiceURI?' selected':''}>${esc(v.name)}${v.localService?'':' (online)'}</option>`).join('')||'<option>None found</option>'}</select><button class="btn sm" data-tv="hear" data-tip="Hear this voice.">Hear it</button>`)}
    ${setRow('Speed',`<input id="tvRate" type="range" min="0.8" max="2" step="0.05" value="${saved.tuVRate||1.1}" data-tip="How fast the tutor talks."> <span class="sval" id="tvRateV">${(saved.tuVRate||1.1).toFixed(2)}×</span>`)}
    ${setRow('I use headphones',sw('tuVPhones','I use headphones','On: the microphone stays open while the tutor speaks, and it stops as soon as you start talking. Leave it off with speakers, or it would hear itself.'))}
    ${setRow('Listen again after a spoken reply',sw('tuVAgain','Listen again after a spoken reply','After the tutor answers what you said out loud, the microphone opens again so you can just keep talking: what you say then is sent when you pause. It closes after 8 s of quiet.'))}
    ${setRow('Model when talking',`<select id="tvModel" data-tip="A faster model answers sooner. Switching model starts its own cache, so the first message after a switch costs more.">${[['','Same as typing'],...TU_MODELS.map(([v,n])=>[v,n])].map(([v,n])=>`<option value="${v}"${(saved.tuVModel||'')===v?' selected':''}>${esc(n)}</option>`).join('')}</select>`)}
    ${TV.lastVt?`<p class="hint">Last reply: ${esc(tvTimes(TV.lastVt))}</p>`:''}`;
  return fold('tuvoice',`Voice <span class="hint">· ${saved.tuSpeak?'talking and spoken replies':'talking'}</span>`,body);
}

// ---- events
let tvDown=0;
function tvPress(e){ const b=e.target.closest('[data-tv=mic]'); if(!b||b.disabled) return; e.preventDefault();
  if(TV.on&&!TV.test){ tvStop('click'); return; } tvDown=performance.now(); tvListen('click'); }
function tvRelease(e){ if(!tvDown) return; const held=performance.now()-tvDown; tvDown=0; if((held>350||TV.how==='hold')&&TV.on&&!TV.test){ TV.how='hold'; tvStop('release'); } }
function tvClick(e){
  const b=e.target.closest('[data-tv]'); if(!b) return; const a=b.dataset.tv;
  switch(a){
    case 'mic': return; // pointer events do it (a click from the keyboard comes with no pointerdown)
    case 'spk': saved.tuSpeak=!saved.tuSpeak; save(); if(!saved.tuSpeak) tvHush(); break;
    case 'hush': tvHush(); break;
    case 'errx': TV.err=''; TV.errAct=''; break;
    case 'say':{ const m=st.tu.msgs[+b.dataset.i]; if(!m) return; tvHush(); const f={buf:String(m.t)+'\n',all:'',done:0,off:false,offer:false}; TV.feed=f; tvFeedRun(f,true); TV.feed=null; return; }
    case 'test': if(TV.on&&TV.test) tvStop('test'); else { if(TV.on) tvStop('cancel'); tvListen('test'); } break;
    case 'devs': lsDevices().then(()=>{ if(st.setOn&&setSec()==='tutor') setRender(); }); return;
    case 'install': tvInstall().then(()=>{ if(st.setOn&&setSec()==='tutor') setRender(); }); return;
    case 'hear': tvHush(); tvSay('Here’s how I sound. Try the E over G sharp to A add 9 change at 60 B P M.'); return;
    case 'sw':{ const k=b.dataset.v; saved[k]=!saved[k]; save(); if(k==='tuSpeak'&&!saved[k]) tvHush(); if(st.setOn&&setSec()==='tutor') setRender(); tvShow(); return; }
    default: return;
  }
  tvShow(); if(st.setOn&&setSec()==='tutor'&&a!=='test') setRender();
}
function tvKey(e){ if(e.key===' '||e.key==='Enter'){ const b=e.target.closest&&e.target.closest('[data-tv=mic]'); if(!b||b.disabled) return; e.preventDefault(); if(TV.on&&!TV.test) tvStop('click'); else tvListen('click'); } }
function tvChange(e){ const t=e.target, id=t.id;
  if(id==='tvMic'){ const d=(LS.devs||[]).find(d=>d.deviceId===t.value); saved.tuMic=t.value?{id:t.value,label:d?d.label:''}:{}; save(); const was=TV.on&&TV.test; if(TV.on) tvStop('cancel'); tvClose(); TV.noTrack=false; if(was) tvListen('test'); }
  else if(id==='tvLocal'){ saved.tuVLocal=t.value; save(); }
  else if(id==='tvEnd'){ saved.tuVEnd=+t.value; const v=document.getElementById('tvEndV'); if(v) v.textContent=`${(+t.value).toFixed(1)} s`; if(e.type==='input') return; save(); return; }
  else if(id==='tvRate'){ saved.tuVRate=+t.value; const v=document.getElementById('tvRateV'); if(v) v.textContent=`${(+t.value).toFixed(2)}×`; if(e.type==='input') return; save(); return; }
  else if(id==='tvVoice'){ saved.tuVoice=t.value; save(); }
  else if(id==='tvModel'){ if(t.value) saved.tuVModel=t.value; else delete saved.tuVModel; save(); }
  else return;
  if(e.type==='change'&&st.setOn&&setSec()==='tutor') setRender(); }
[tuEl,document.getElementById('setpage')].forEach(el=>{ el.addEventListener('click',tvClick); el.addEventListener('pointerdown',tvPress); el.addEventListener('keydown',tvKey); el.addEventListener('change',tvChange); el.addEventListener('input',tvChange); });
document.addEventListener('pointerup',tvRelease); document.addEventListener('pointercancel',tvRelease);
if(tvSynth()) try{ tvSynth().addEventListener('voiceschanged',()=>{ if(st.setOn&&setSec()==='tutor') setRender(); }); }catch(e){}
