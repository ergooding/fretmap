// ---- what goes to the tutor: pills (Evan approved the mockup https://claude.ai/artifact/L5EwxuhW7B98siTRV4eyNU, 2026-12-14).
// The context as groups: the song file (its track and bars, the other track's chords), the key (its position), the screen and
// your practice. ✕ takes a pill out (a parent takes its children with it) and ↺ puts it back; a pin keeps the song's or the
// key's group as it was while you look around. Both last for the conversation. A pill is known by what it shows (another file,
// track or loop is a new pill, so it comes in); the screen and your practice stay out once taken out.
function tuCtxRaw(){ // the context, with the pinned groups in place of the live ones
  const c=tuContext(), P=st.tu.pins||{};
  if(P.song) c.song=JSON.parse(JSON.stringify(P.song.v));
  if(P.focus) c.focus=JSON.parse(JSON.stringify(P.focus.v));
  return c;
}
function tuPills(c){
  const G=[], s=c.song;
  if(s){ const ck=Object.keys(s).find(k=>/^chordsOn_/.test(k)), cf=ck?ck.slice(9):s.chordsToLearn&&s.chordsToLearn.from;
    G.push({id:'song',k:'File',label:s.file,sig:s.file,pin:'song',kids:[
      {id:'track',k:'Track',label:s.track,sig:s.track,kids:s.notes?[{id:'bars',k:'Bars',label:`${s.bars} at ${s.yourSpeed}`,sig:s.bars,tip:'The notes of these bars, each with its count.'}]:[]},
      ...(ck||s.chordsToLearn?[{id:'chords',k:'Chords',label:cf?`from ${cf}`:'to learn',sig:ck||'learn',tip:'The chords per bar, the hardest changes and the strum feel.'}]:[])]}); }
  if(c.focus){ const f=c.focus, tn=String(f.tuning||'').split(':')[0];
    G.push({id:'focus',k:'Key',label:`${f.key} ${f.scale}${tn&&!/^standard/i.test(tn)?` · ${tn}`:''}`,sig:`${f.key} ${f.scale}`,pin:'focus',kids:f.positionAtTop?[{id:'pos',k:'Position',label:f.positionAtTop,sig:f.positionAtTop}]:[]}); }
  if(c.selection) G.push({id:'sel',k:'Selection',label:c.selection.where,sig:`${c.selection.file}|${c.selection.track}|${c.selection.where}`,tip:'The beats you picked on the highway: their notes, tab and the chords over them.'});
  if(c.jam) G.push({id:'jam',k:'Jam',label:c.jam.label,sig:c.jam.id,tip:'The jam you sent: fretmap’s summary of it. The tutor can ask for the notes of any bars. No audio.'});
  G.push({id:'screen',k:'Screen',label:`${TU_TABS[st.mode]||st.mode}, as it is now`,sig:'screen',tip:'What your screen shows when you send: the tab, what’s playing, the dots on the neck, and what changed.'});
  const pr=[c.history&&'history',c.notesAboutWhatIsOpen&&'notes',c.progress&&'progress'].filter(Boolean);
  if(pr.length) G.push({id:'practice',k:'Your practice',label:pr.join(', '),sig:'practice',tip:'What you said before, earlier notes about what’s open, and your clean counts.'});
  return G;
}
function tuPillsOff(G){ // pill id → taken out (by itself or with its parent)
  const off={}, O=st.tu.off||new Set(), walk=(p,up)=>{off[p.id]=up||O.has(`${p.id}:${p.sig}`); (p.kids||[]).forEach(k=>walk(k,off[p.id]));};
  G.forEach(p=>walk(p,false)); return off;
}
function tuCtxDiff(c,was){ // the context's parts (song.* one by one) as text; part: only those changed since was, or null to send it whole
  const flat={}; for(const [k,v] of Object.entries(c)){ if(k==='song'&&v&&typeof v==='object') for(const [k2,v2] of Object.entries(v)) flat['song.'+k2]=JSON.stringify(v2); else flat[k]=JSON.stringify(v); }
  if(!was||was['song.file']!==flat['song.file']) return {flat,part:null}; // a first context, or another song: all of it
  const part={}, gone=Object.keys(was).filter(k=>!(k in flat));
  for(const k of Object.keys(flat)) if(flat[k]!==was[k]){ const [a,b]=k.split('.'); if(b){(part.song=part.song||{})[b]=c.song[b];} else part[a]=c[a]; }
  if(gone.length) part.noLongerSent=gone.map(k=>k.replace(/^song\./,'song: '));
  return JSON.stringify(part).length*2>JSON.stringify(c).length?{flat,part:null}:{flat,part}; // most of it changed: send it whole
}
function tuCtxSend(){ // what this message would send: the context with the pills taken out, and whether the screen goes
  const T=st.tu, c=tuCtxRaw(), G=tuPills(c), off=tuPillsOff(G), gone=[], P=T.pins||{};
  if(c.song){ const s=c.song;
    if(off.song){delete c.song; gone.push('the song file');}
    else{ if(off.track){['track','notes','noteFormat','bars','looping','yourSpeed'].forEach(k=>delete s[k]); gone.push('the track and its bars');}
      else if(off.bars){['notes','noteFormat','bars','looping'].forEach(k=>delete s[k]); gone.push('the bars’ notes');}
      if(off.chords){Object.keys(s).filter(k=>/^chordsOn_|^chordsToLearn$/.test(k)).forEach(k=>delete s[k]); gone.push('the chords');}
      if(P.song) s.pinned=`kept as it was at ${P.song.at} on ${P.song.tab}; the page may show something else now`; } }
  if(c.focus){ if(off.focus){delete c.focus; gone.push('the key, scale and position');}
    else{ if(off.pos){delete c.focus.positions; delete c.focus.positionAtTop; gone.push('the position');}
      if(P.focus) c.focus.pinned=`kept as it was at ${P.focus.at} on ${P.focus.tab}; the page may show another key now`; } }
  if(off.practice){delete c.history; delete c.notesAboutWhatIsOpen; delete c.progress; gone.push('their practice and history');}
  if(c.selection&&off.sel){delete c.selection; gone.push('the selection');}
  if(c.jam&&off.jam){delete c.jam; gone.push('the jam');}
  if(off.screen) gone.push('the screen');
  if(gone.length) c.notSent=`The player chose not to send ${gone.length>1?gone.slice(0,-1).join(', ')+' and '+gone[gone.length-1]:gone[0]}. Don't guess at what isn't here; ask if you need it.`;
  return {c,G,off,screen:!off.screen};
}
const TU_PIN_SVG=on=>`<svg width="12" height="12" viewBox="0 0 24 24" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/></svg>`;
function tuPillHTML(p,off,group,top,upOff){
  const P=st.tu.pins||{}, pinned=!!(group&&P[group]), out=off[p.id], mine=out&&!upOff;
  const bt=(v,lab,icon,cls)=>`<button class="ib${cls?' '+cls:''}" data-tu="cx" data-id="${p.id}" data-sig="${esc(p.sig)}" data-g="${group||''}" data-v="${v}" aria-label="${lab}: ${esc(p.k)} ${esc(p.label)}" data-tip="${lab}.">${icon}</button>`;
  const pinB=group&&!out&&(top||p.id==='track'&&!pinned)?bt(pinned?'unpin':'pin',pinned?'Unpin it: follow the page again':'Pin it: keep it as it is now while you look around',TU_PIN_SVG(pinned),pinned?'on':''):'';
  const xB=mine?bt('on','Send it again','↺'):out||pinned&&!top?'':bt('off',`Don’t send it${p.kids&&p.kids.length?' (or what’s under it)':''}`,'✕');
  return `<span class="tu-seg${top?' top':''}${out?' off':''}${pinned?' pin':''}" data-p="${p.id}"${p.tip?` data-tip="${esc(p.tip)}"`:''}><span class="k">${esc(p.k)}</span>${esc(p.label)}${pinB}${xB}</span>`;
}
function tuPillsHTML(G,off){
  const P=st.tu.pins||{};
  return G.map(p=>{
    if(!p.kids) return null;
    const g=p.pin, kids=p.kids.map(k=>`<div class="tu-row kid">${tuPillHTML(k,off,g,false,off[p.id])}${(k.kids||[]).map(x=>`<span class="sep">›</span>${tuPillHTML(x,off,g,false,off[k.id])}`).join('')}</div>`).join('');
    const pin=g&&P[g]&&!off[p.id]?`<span class="tu-pnote">Pinned on ${esc(P[g].tab)} at ${esc(P[g].at)}. Kept as it was while you look around.</span>`:'';
    return `<div class="tu-grp${g&&P[g]&&!off[p.id]?' pin':''}"><div class="tu-row">${tuPillHTML(p,off,g,true,false)}</div>${kids}${pin}</div>`;
  }).filter(Boolean).join('')+`<div class="tu-row">${G.filter(p=>!p.kids).map(p=>tuPillHTML(p,off,null,false,false)).join('')}</div>`;
}
function tuPillAct(b){ // ✕, ↺, pin and unpin
  const T=st.tu, v=b.dataset.v, key=`${b.dataset.id}:${b.dataset.sig}`, g=b.dataset.g; T.off=T.off||new Set(); T.pins=T.pins||{};
  if(v==='off'){T.off.add(key); if(g&&T.pins[g]&&(b.dataset.id===g)) delete T.pins[g];}
  else if(v==='on') T.off.delete(key);
  else if(v==='pin'&&g){ const c=tuContext(), part=g==='song'?c.song:c.focus; // the group as the page shows it now
    if(part) T.pins[g]={v:JSON.parse(JSON.stringify(part)),at:new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),tab:TU_TABS[st.mode]||st.mode}; }
  else if(v==='unpin') delete T.pins[g];
  tuLog({kind:'player',action:`context ${v}`,part:b.dataset.id});
}
function tuCtxHTML(){
  const k=tuCtxSend(), txt=JSON.stringify(k.c,null,1), scr=k.screen?tuScreenText().text:'', tok=Math.round((txt.length+scr.length)/3.2/100)*100||100;
  return `<div class="tu-ctx" id="tuCtx"><div class="tu-tags">${tuPillsHTML(k.G,k.off)}</div>
    ${fold('tuctx',`What the tutor is sent <span class="hint">· about ${tuNum(tok)} tokens, with your message</span>`,`${k.screen?`<p class="hint">With every message, the screen as it is then (about ${Math.round(scr.length/3.2/10)*10} tokens):</p><pre class="tu-pre">${esc(scr)}</pre>`:'<p class="hint">The screen isn’t sent: you took it out.</p>'}<p class="hint">And when it changes, the song and your practice:</p><pre class="tu-pre">${esc(txt)}</pre>`)}</div>`;
}
function tuFileHTML(){
  const f=tuF, err=f.err?`<p class="tu-err" role="alert">${esc(f.err)}</p>`:'';
  if(!tuFCan()&&!f.h) return `<p class="hint">The history is kept only in this browser, never in Gist sync or a backup. This browser can’t also write it to a file; Chrome and Edge can.</p>`;
  if(f.h&&f.ok) return `<p class="hint">Kept in this browser and written to <b>${esc(f.h.name)}</b> on this computer after each change. Never in Gist sync or a backup.</p>${err}<div class="tu-acts"><button class="btn" data-tu="hstop" data-tip="Stop writing the file. The file stays where it is, and the history stays in this browser.">Stop writing the file</button></div>`;
  if(f.h) return `<p class="hint">The browser needs your OK again to keep writing <b>${esc(f.h.name)}</b>.</p>${err}<div class="tu-acts"><button class="btn primary" data-tu="hask">Allow writing ${esc(f.h.name)}</button><button class="btn" data-tu="hstop">Stop using the file</button></div>`;
  return `<p class="hint">The history is kept only in this browser, never in Gist sync or a backup. You can also keep it in a JSON file on this computer, which you can read and back up.</p>${err}<div class="tu-acts"><button class="btn" data-tu="hfile" data-tip="Pick or create a file. fretmap adds what’s in it, then writes the whole history there after each change.">Also write it to a file…</button></div>`;
}
function tuSetHTML(){ // Settings › Tutor (the tutor's ⚙ opens it)
  const u=tuUsage(), has=!!tuKey();
  return `<div class="tu-set">
    ${setRow('Claude API key',`<input id="tuKeyIn" type="password" autocomplete="off" spellcheck="false" placeholder="${has?'A key is saved. Paste a new one to replace it.':'sk-ant-…'}" data-tip="Your own key from the Claude Console (platform.claude.com). It’s kept only in this browser, never in the repo, Gist sync or a backup, and use is billed to that Console account.">${has?'<button class="btn sm" data-tu="forget" data-tip="Delete the key from this browser.">Remove</button>':''}`)}
    ${st.tu.keyErr?`<p class="tu-err" role="alert">${esc(st.tu.keyErr)}</p>`:''}
    <p class="tu-warn">Anything running on this page, such as a browser extension, can read the key: use one made just for fretmap, with a monthly spend limit (<a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a>).</p>
    ${setRow('Model',`<select id="tuModel" data-tip="Which Claude answers.">${TU_MODELS.map(([v,n,d])=>`<option value="${v}"${v===tuModel()?' selected':''}>${n} (${d})</option>`).join('')}</select>`)}
    ${setRow('From a Guitar Pro file, send',`<select id="tuScope" data-tip="How much of the song the tutor sees.">${[['loop','the bars I’m looping, or 8 bars from where I am'],['track','the whole track']].map(([v,l])=>`<option value="${v}"${(saved.tuScope||'loop')===v?' selected':''}>${l}</option>`).join('')}</select>`)}
    ${setRow('About you',`<textarea id="tuAbout" rows="2" maxlength="600" data-tip="Anything the tutor should know about your playing." placeholder="How long you’ve played, what’s easy, what you want to get better at">${esc(saved.tuAbout||'')}</textarea>`)}
    ${setRow('This month',`<span class="sval" data-tip="The tutor caches its instructions and the conversation for an hour, so each message after the first reads them at a twentieth of the price.">${u.n} message${u.n===1?'':'s'}, about $${u.usd.toFixed(2)}. ${tuNum(u.cr)} tokens came from the cache and ${tuNum(u.cw+u.inp)} didn’t.${st.tu.last?` ${tuLastText(st.tu.last)}`:''}</span>`)}
    <div class="tu-acts"><button class="btn primary" data-tu="setok" data-tip="Save the key, the model and what you wrote about yourself.">Save</button></div>
    ${tvSetHTML()}
    ${(()=>{const H=tuHist(); return fold('tuhist',`History <span class="hint">· ${H.length} entr${H.length===1?'y':'ies'}, the last 12 go with each message</span>`,H.length?`<ul class="tu-hist">${H.slice().reverse().map(h=>`<li>${esc(tuHLine(h))}</li>`).join('')}</ul><div class="tu-acts"><button class="btn" data-tu="hclear" data-tip="Forget what you told the tutor and what it proposed, here and, after the next sync, on your other devices. Your sessions and progress stay.">Clear history</button></div>`:'<p class="hint">Nothing yet. What you tell the tutor, what it proposes and how far you get go here.</p>')+tuFileHTML();})()}
    ${tuSNHTML()}
    ${tuVecHTML()}
    ${tuLogHTML()}</div>`;
}
function tuRender(){
  if(st.setOn&&setSec()==='tutor') setShow(); // Settings › Tutor shows the same state
  if(tuEl.hidden) return;
  const T=st.tu, set=!tuKey();
  const top=`<div class="tu-grip" role="separator" aria-orientation="vertical" aria-label="Tutor width" tabindex="0" data-tip="Drag to make the tutor wider or narrower. Double-click for the usual width."></div><div class="tu-top"><b>Tutor</b><span class="tu-pill"${!set&&T.last?` data-tip="${esc(tuLastText(T.last)+(T.conv?' '+tuConvText(T.conv):''))}"`:''}>${set?'Settings':esc(TU_MODELS.find(m=>m[0]===tuModel())[1])+(T.conv&&T.conv.n?` · ${tuCost(T.conv.usd)}`:'')}</span><span class="sp"></span>
    ${T.msgs.length&&!set&&!T.busy?'<button class="icon sm" data-tu="clear" aria-label="New conversation" data-tip="Start a new conversation. The tutor forgets this one.">↺</button>':''}
    ${tvSpkHTML()}
    <button class="icon sm" data-tu="set" aria-label="Tutor settings" data-tip="Settings › Tutor: your API key, the model, and what the tutor is sent.">⚙</button>
    <button class="icon sm" data-tu="close" aria-label="Close the tutor" data-tip="Hide the tutor. The conversation stays until you leave the page.">✕</button></div>`;
  if(set){tuEl.innerHTML=top+`<div class="tu-set"><p class="hint">${T.msgs.length?'The API key was removed in Settings › Tutor. Add one there to carry on: this conversation'+(T.refill?' and your unsent message':'')+' will still be here.':'Add your own Claude API key in Settings › Tutor to start. Everything else in fretmap works without it.'}</p><div class="tu-acts"><button class="btn primary" data-tu="set" data-tip="Open Settings › Tutor.">Open Settings</button></div></div>`; return;}
  const log=T.msgs.map((m,i)=>m.who==='me'?`<div class="tu-msg me">${esc(m.t)}</div>`:m.who==='ai'?`<div class="tu-msg ai">${tuParas(m.t,m===T.msgs[T.msgs.length-1]&&!T.busy&&!T.prop)}${tvSynth()?`<button class="tu-say" data-tv="say" data-i="${i}" aria-label="Say it" data-tip="Hear this answer.">${ICONS.sound}</button>`:''}</div>`
    :m.who==='prop'?(T.prop?tuPropHTML():''):m.who==='quiz'?tuQzHTML(m):m.who==='note'?`<div class="tu-note">${esc(m.t)}</div>`
    :`<div class="tu-err" role="alert">${esc(m.t)}${m.list?`<ul>${m.list.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${tuErrActs(m)}</div>`).join('');
  const ask='Ask me anything about guitar or what’s on this page. I can see the screen, explain what it shows, and suggest a practice session made of fretmap’s drills.';
  const top0=tuEl.querySelector('#tuLog'), keep=top0&&top0.scrollHeight-top0.scrollTop-top0.clientHeight<40, in0=tuEl.querySelector('#tuIn'), draft=in0&&in0.value.trim()?in0.value:T.refill||(in0?in0.value:''),
    had=in0&&document.activeElement===in0, sel=had?[in0.selectionStart,in0.selectionEnd]:null, qin=tuEl.querySelector('#tuQzIn'), qhad=qin&&document.activeElement===qin;
  if(qin&&T.quiz) T.quiz.draft=qin.value; // a typed answer keeps its text and focus through a re-render
  tuEl.innerHTML=top+tuCtxHTML()+`<div class="tu-log" id="tuLog" aria-live="polite"><div class="tu-msg ai"><p>${ask}</p></div>${log}${T.busy?`<p class="hint tu-busy" id="tuBusy" role="status">${esc(tuBusyText())}</p>`:''}</div>
    ${tuLS.ask?`<div class="tu-back" role="status"><span>New books in your library folders wait for your OK.</span><button class="btn" data-tu="libask" data-tip="The browser wants your OK again to look in your library folders. The books already here stay either way.">Check folders</button></div>`:''}
    ${T.tempo&&tuTempoLive()?`<div class="tu-back" role="status"><span>Tempo set by the tutor: ${esc(T.tempo.say)}</span><button class="btn" data-tu="tundo" data-tip="Put the tempo back to what it was before the tutor changed it.">↩ Undo</button></div>`:''}
    ${T.sedit?`<div class="tu-back" role="status"><span>${T.sedit.rid?`Session “${esc(T.sedit.name)}”`:'Drill'} changed by the tutor: ${esc(T.sedit.say.join('; '))}</span><button class="btn" data-tu="sundo" data-tip="Put ${T.sedit.rid?'the session':'Drill’s setup'} back as it was before the tutor changed it.">↩ Undo</button></div>`:''}
    ${T.back?`<div class="tu-back" role="status"><span>${T.pgNow?`Showing: ${esc(T.pgNow)}`:'You opened a link from the tutor.'}</span><button class="btn" data-tu="vback" data-tip="Put back the tab, key, scale, position and the rest as they were before you opened the tutor’s first link.">↩ Back to where you were</button></div>`:''}
    <div class="tu-in"><textarea id="tuIn" rows="2" aria-label="Message the tutor" placeholder="Ask the tutor…" data-tip="Enter sends. Shift+Enter starts a new line." data-tip-brief>${esc(draft)}</textarea>${tvMicHTML()}${T.busy?'<button class="btn" data-tu="stop" data-tip="Stop waiting for this answer. Nothing more is spent on it, and your message comes back to the box.">Stop</button>':'<button class="btn primary" data-tu="send" data-tip="Send it to the tutor.">Send</button>'}</div><p class="tu-vmsg" id="tuVMsg" role="status">${tvMsgHTML()}</p>`; T.refill=null;
  const L=tuEl.querySelector('#tuLog'); if(L&&(keep||!top0||T.busy||T.msgs.length)) L.scrollTop=L.scrollHeight;
  // the message box keeps its focus, caret and draft through every re-render
  const inp=tuEl.querySelector('#tuIn'), a=document.activeElement;
  const qn=tuEl.querySelector('#tuQzIn'); if(qn&&qhad){qn.focus({preventScroll:true}); qn.setSelectionRange(qn.value.length,qn.value.length); return;}
  if(inp&&(had||T.typing&&(!a||a===document.body||tuEl.contains(a)))){inp.focus({preventScroll:true}); const n=inp.value.length; inp.setSelectionRange(sel?sel[0]:n,sel?sel[1]:n);}
}
function tuShow(on){
  saved.tutor=!!on; save(); tuEl.hidden=!on;
  document.documentElement.classList.toggle('tu-on',!!on); document.getElementById('tutorBtn').setAttribute('aria-pressed',!!on);
  tuRender(); if(gpOn()&&st.mode==='drill') requestAnimationFrame(()=>{gpHighway(); gpOv();});
}
document.getElementById('tutorBtn').addEventListener('click',()=>tuShow(tuEl.hidden));
const tuClick=e=>{
  const b=e.target.closest('[data-tu]'); if(!b) return; const a=b.dataset.tu, T=st.tu, i=+b.dataset.i, p=T.prop;
  switch(a){
    case 'close': tuShow(false); return;
    case 'set': setOpen('tutor'); return;
    case 'setok':{const k=document.getElementById('tuKeyIn').value.trim(); T.keyErr=''; if(k){try{localStorage.setItem(TU_KEY,k);}catch(_){} if(tuKey()!==k) T.keyErr='This browser wouldn’t save the key. Its storage for this page may be full (a large Guitar Pro file is kept there too) or turned off, as in a private window.';}
      saved.tuModel=document.getElementById('tuModel').value; saved.tuScope=document.getElementById('tuScope').value; saved.tuAbout=document.getElementById('tuAbout').value.trim(); save();
      if(tuKey()&&!T.keyErr) T.view='chat'; break;}
    case 'forget': try{localStorage.removeItem(TU_KEY);}catch(_){} break;
    case 'hclear': TUH.items=[]; TUH.links={}; tuHSave(); tuVClear(); break;
    case 'von': saved.tuVec=true; save(); tuVBackfill(); tuSNEmbed(); break;
    case 'vretry': tuVRetry(); break;
    case 'voff': delete saved.tuVec; save(); tuVClear(); tuSNVecClear(); tuV.err=''; break;
    case 'snadd': tuSNPick(); return;
    case 'snrm':{const s=tuSN.src.find(x=>x.id===b.dataset.s&&!x.builtin); if(s){ tuSN.msg=`Removed ${s.title}.`; tuSNRemove(s.id).then(tuVShow); } break;}
    case 'snpdf': tuPdfPick(); return;
    case 'libdir': tuLibDirAdd(); return;
    case 'libdirrm': tuLibDirRemove(b.dataset.s); return;
    case 'libask': tuLibSync(true); return;
    case 'snpdfrm':{const s=tuLib().find(x=>x.id===b.dataset.s); if(s){ tuSN.msg=`Removed the PDFs of ${s.title} from this browser.`; Promise.all((s.pdf||[]).map(d=>tuPdfRemove(d.file))).then(tuVShow); } break;}
    case 'hfile': tuFilePick(); return;
    case 'hask': tuFileAsk(); return;
    case 'hstop': tuFileStop(); break;
    case 'lpick': tuLogPick(); return;
    case 'lask': tuLogAsk(); return;
    case 'lstop': tuLogStop(); break;
    case 'lmem': saved.tuLog='mem'; save(); break;
    case 'lclear': try{localStorage.removeItem(TU_LKEY);}catch(_){} break;
    case 'ldl':{const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([tuLogMem()],{type:'application/x-ndjson'})); a.download='fretmap-tutor-log.jsonl'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); return;}
    case 'clear': if(T.busy) return; Object.assign(T,{conv:null,song:'',lastAt:0,cid:rid('c'),turn:0,calls:0,t0:now(),msgs:[],api:[],pending:null,prop:null,quiz:null,quizTurn:null,edit:false,ctxSent:'',ctxParts:null,scrWas:null,scrLog:null,draft:null,sedit:null,scope:null,scopeAsked:false,off:new Set(),pins:{}}); break; // a new conversation sends everything again
    case 'stop': if(T.busy&&T.ctl){T.why='stop'; T.ctl.abort();} return;
    case 'retry':{const m=T.msgs[i]; if(!m||!m.retry||T.busy) return; const t=document.getElementById('tuIn'); if(t&&t.value.trim()===m.retry) t.value=''; T.msgs.splice(i,1); T.typing=true; tuSend(m.retry); return;}
    case 'send':{const t=document.getElementById('tuIn'), v=t.value; if(T.busy){t.focus(); return;} t.value=''; T.typing=true; t.focus(); tuSend(v); return;}
    case 'edit': T.edit=true; break;
    case 'edok': T.edit=false; break;
    case 'rm': p.items.splice(i,1); T.edited=true; if(!p.items.length){T.pending={id:p.id,out:'The player removed every exercise, so nothing was saved.'}; tuHSet('p'+p.id,{out:'every item removed, nothing saved'}); tuLog({kind:'player',action:'removed every item',proposal:p.id}); T.prop=null; T.edit=false; T.msgs=T.msgs.filter(m=>m.who!=='prop');} break;
    case 'goal':{const s=p.items[i].set; s.goal=Math.max(30,Math.min(260,fillSet(p.items[i].ex,s).goal+(+b.dataset.v))); if(s.bpm>s.goal) s.bpm=s.goal; T.edited=true; break;}
    case 'from': case 'to':{const s=p.items[i].set; s[a]=Math.max(30,Math.min(150,s[a]+(+b.dataset.v))); if(s.from>s.to) a==='from'?s.to=s.from:s.from=s.to; s.now=s.from; T.edited=true; break;}
    case 'accept': tuAccept(); return;
    case 'qz':{const q=tuQzOpen(); if(q) tuQzAnswer(q.choices[i]); return;}
    case 'qzgo':{const t=document.getElementById('tuQzIn'); if(t&&t.value.trim()) tuQzAnswer(t.value); else if(t) t.focus(); return;}
    case 'qzshow': tuQzAnswer(null); return;
    case 'view': tuPgGo(b.dataset.j); return;
    case 'cx': tuPillAct(b); break;
    case 'vback': tuPgBack(); return;
    case 'tundo': tuTempoUndo(); break;
    case 'sundo': tuSessUndo(); break;
    case 'choice': tuLog({kind:'player',action:'picked a choice',choice:b.dataset.v}); T.typing=true; tuSend(b.dataset.v); return;
    case 'offer': tuLog({kind:'player',action:'pressed Set it up'}); T.typing=true; tuSend('Yes, set that up as a session.'); return;
    case 'no': tuLog({kind:'player',action:'not now',proposal:p.id}); T.pending={id:p.id,out:'The player said not now. Nothing was saved.'}; tuHSet('p'+p.id,{out:'not now'}); T.prop=null; T.edit=false; T.msgs=T.msgs.filter(m=>m.who!=='prop'); T.msgs.push({who:'note',t:'Not saved.'}); break;
    default: return;
  }
  tuRender(); if(st.setOn&&setSec()==='tutor') setRender();
};
tuEl.addEventListener('click',tuClick); document.getElementById('setpage').addEventListener('click',tuClick); // Settings › Tutor holds the tutor's settings form
document.addEventListener('focusin',e=>{if(e.target.id==='tuIn') st.tu.typing=true; else if(!tuEl.contains(e.target)) st.tu.typing=false;});
tuEl.addEventListener('keydown',e=>{if(e.target.id==='tuQzIn'&&e.key==='Enter'&&!e.isComposing){e.preventDefault(); if(e.target.value.trim()) tuQzAnswer(e.target.value); return;}});
tuEl.addEventListener('keydown',e=>{if(e.target.id==='tuIn'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault(); if(st.tu.busy) return; const v=e.target.value; e.target.value=''; tuSend(v);}});
// the "what it's sent" box follows the file, the loop and the key
let tuCtxT=0; const tuCtxSoon=()=>{if(tuEl.hidden||st.tu.view==='set'||!tuKey()) return; clearTimeout(tuCtxT); tuCtxT=setTimeout(()=>{if(!st.tu.busy) tuRender();},120);};
['change','pointerup','keyup'].forEach(ev=>document.addEventListener(ev,e=>{if(!tuEl.contains(e.target)) tuCtxSoon();}));

// what to do about a failed message: Retry where trying again can work, Settings where the key or model is the problem
function tuErrActs(m){ if(!m.kind) return ''; const i=st.tu.msgs.indexOf(m), b=[];
  if(m.retry&&m.kind!=='long') b.push(`<button class="btn" data-tu="retry" data-i="${i}" data-tip="Send the same message again.">Retry</button>`);
  if(['key','model','perm'].includes(m.kind)) b.push('<button class="btn" data-tu="set" data-tip="Open Settings › Tutor: the API key and the model.">Settings › Tutor</button>');
  if(['credit','perm','rate'].includes(m.kind)) b.push('<a class="btn" href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener" data-tip="Your Claude account: credit, limits and keys.">platform.claude.com</a>');
  if(m.kind==='long') b.push('<button class="btn" data-tu="clear" data-tip="Start a new conversation. The tutor forgets this one.">New conversation</button>');
  return b.length?`<div class="tu-acts">${b.join('')}</div>`:''; }
