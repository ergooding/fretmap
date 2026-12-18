// ---- the developer log (opt-in): one JSON object per line about every call and every answer to a proposal, appended to a
// .jsonl file picked once (File System Access), or kept in this browser to download where files can't be written. Never in
// Gist sync, a backup or the repo; never the API key, the system prompt's text or the song's notes (a version, hash and size).
const TU_PROMPT_V=38, TU_LKEY='fret-tutor-log-v1', TU_LMAX=4e6;
const tuL={h:null,ok:false,err:'',q:Promise.resolve(),bytes:0};
function tuHash(t){let h=0x811c9dc5; for(let i=0;i<t.length;i++){h^=t.charCodeAt(i); h=Math.imul(h,16777619)>>>0;} return h.toString(16).padStart(8,'0');}
const tuLogOn=()=>!!(tuL.h&&tuL.ok)||saved.tuLog==='mem';
function tuLogMem(){try{return localStorage.getItem(TU_LKEY)||'';}catch(e){return '';}}
function tuLog(rec){
  if(!tuLogOn()) return;
  const line=JSON.stringify({v:1,t:new Date(now()).toISOString(),conv:st.tu.cid,turn:st.tu.turn,...rec})+'\n';
  if(tuL.h&&tuL.ok){ tuL.q=tuL.q.then(async()=>{const f=await tuL.h.getFile(), w=await tuL.h.createWritable({keepExistingData:true}); await w.seek(f.size); await w.write(line); await w.close(); tuL.bytes=f.size+line.length;})
    .catch(e=>{tuL.err=`Couldn’t write ${tuL.h.name}: ${e.message}`; tuRender();}); return; }
  let t=tuLogMem()+line; if(t.length>TU_LMAX) t=t.slice(t.indexOf('\n',t.length-TU_LMAX)+1); try{localStorage.setItem(TU_LKEY,t);}catch(e){}
}
function tuLogCtx(){const c=tuContext(), s=c.song, k=tuCtxSend(), pins=Object.keys(st.tu.pins||{}); return {...(k.c.notSent?{notSent:k.c.notSent}:{}),...(pins.length?{pinned:pins}:{}),key:`${c.focus.key} ${c.focus.scale}`,position:c.focus.positionAtTop,
  ...(s?{file:s.file,track:s.track,bars:s.bars,looping:s.looping,speed:s.yourSpeed}:{drill:tuPlain(buildText(captureBuild()))}),...(st.tu.scrLog?{screen:st.tu.scrLog}:{})};}
async function tuLogUse(h){ tuL.h=h; tuL.ok=true; tuL.err=''; saved.tuLog='file'; save(); try{tuL.bytes=(await h.getFile()).size;}catch(e){} try{await tuIdb('readwrite',x=>x.put(h,'tulog'));}catch(e){} tuRender(); }
async function tuLogPick(){ try{await tuLogUse(await window.showSaveFilePicker({suggestedName:'fretmap-tutor-log.jsonl',types:[{description:'JSON lines',accept:{'application/x-ndjson':['.jsonl']}}]}));}
  catch(e){ if(e&&e.name!=='AbortError'){tuL.err=`Couldn’t use that file: ${e.message}`; tuRender();} } }
async function tuLogAsk(){ if(!tuL.h||tuL.ok||!tuL.h.requestPermission) return; try{ if(await tuL.h.requestPermission({mode:'readwrite'})==='granted') await tuLogUse(tuL.h);}catch(e){} }
async function tuLogLoad(){ if(saved.tuLog!=='file') return; try{const h=await tuIdb('readonly',x=>x.get('tulog')); if(!h) return; tuL.h=h;
  if(h.queryPermission&&await h.queryPermission({mode:'readwrite'})==='granted') await tuLogUse(h); else tuRender();}catch(e){} }
function tuLogStop(){ tuL.h=null; tuL.ok=false; tuL.err=''; delete saved.tuLog; save(); tuIdb('readwrite',x=>x.delete('tulog')).catch(()=>{}); }
function tuLogHTML(){
  const err=tuL.err?`<p class="tu-err" role="alert">${esc(tuL.err)}</p>`:'', warn='It holds your messages and the tutor’s replies in full, kept only on this computer: never in Gist sync, a backup or the repo.';
  const kb=b=>b<1024?`${b} bytes`:b<1048576?`${(b/1024).toFixed(1)} KB`:`${(b/1048576).toFixed(1)} MB`;
  let body;
  if(tuL.h&&tuL.ok) body=`<p class="hint">Writing every call to <b>${esc(tuL.h.name)}</b> (${kb(tuL.bytes)}), one JSON object a line. ${warn}</p>${err}<div class="tu-acts"><button class="btn" data-tu="lstop" data-tip="Stop logging. The file stays where it is.">Stop logging</button></div>`;
  else if(tuL.h) body=`<p class="hint">The browser needs your OK again to keep writing <b>${esc(tuL.h.name)}</b>.</p>${err}<div class="tu-acts"><button class="btn primary" data-tu="lask">Allow writing ${esc(tuL.h.name)}</button><button class="btn" data-tu="lstop">Stop logging</button></div>`;
  else if(saved.tuLog==='mem'){const n=tuLogMem(); body=`<p class="hint">Logging in this browser: ${n.split('\n').filter(Boolean).length} lines, ${kb(n.length)}. ${warn}</p><div class="tu-acts"><button class="btn primary" data-tu="ldl">Download the log</button><button class="btn" data-tu="lclear">Clear it</button><button class="btn" data-tu="lstop">Stop logging</button></div>`;}
  else body=`<p class="hint">For working out a better tutor: a line for every request and reply, with the checks fretmap ran, retries, what you did with proposals, tokens, cache use and time. ${warn}</p>${err}<div class="tu-acts">${tuFCan()?'<button class="btn" data-tu="lpick" data-tip="Pick or create a .jsonl file; each call is added to the end of it.">Log to a file…</button>':'<button class="btn" data-tu="lmem" data-tip="This browser can’t write files: keep the log here and download it when you want it.">Log in this browser</button>'}</div>`;
  return fold('tulog','Developer log <span class="hint">· '+(tuLogOn()?'on':'off')+'</span>',body);
}
async function tuCall(tries,shapeTry=0,rounds=0){
  const T=st.tu; if(rounds>TU_ROUNDS_MAX) throw tuErr('loop',`The tutor kept asking for lookups (${rounds} rounds) without answering, so fretmap stopped it. Retry, or ask something narrower.`);
  T.stage=shapeTry?'Asking Claude to correct its Shape, View or Staff lines':tries?'Asking Claude to fix the session fretmap’s checks refused':rounds?`Waiting for Claude after lookup round ${rounds} of ${TU_ROUNDS}`:'Waiting for Claude’s reply'; tuBusyShow();
  // Prompt caching: the tool and instructions never change during a conversation, so a marker on the system block caches
  // them; the automatic marker at the top level caches the conversation so far, moving forward each turn. An hour's
  // cache, since you play between messages and 5 minutes would often run out.
  const body={model:st.tu.vModel||tuModel(),max_tokens:8000,system:[{type:'text',text:tuSystem(),cache_control:{type:'ephemeral',ttl:'1h'}}],tools:[TU_TOOL,...TU_TOOLS_MORE],tool_choice:{type:'auto'},
    output_config:{effort:'medium'},cache_control:{type:'ephemeral',ttl:'1h'},messages:st.tu.api};
  const t0=performance.now(), lg={kind:'call',call:++st.tu.calls,retry:shapeTry?'shape':tries?'proposal':rounds?'tools':null,model:body.model,prompt:{v:TU_PROMPT_V,hash:tuHash(body.system[0].text+JSON.stringify([TU_TOOL,...TU_TOOLS_MORE])),chars:body.system[0].text.length},
    sent:tuLogSent(st.tu.api[st.tu.api.length-1]),state:tuLogCtx()};
  let j; const tm=setTimeout(()=>{T.why='stall'; if(T.ctl) T.ctl.abort();},T.stallMs||TU_STALL);
  try{j=await tuPost(body,T.ctl&&T.ctl.signal,!shapeTry&&!tries?tvStreamTo():null);}catch(e){clearTimeout(tm); tuLog({...lg,ms:Math.round(performance.now()-t0),error:e.kind==='abort'?(T.why==='stall'?'no reply in time':'stopped by the player'):e.message||String(e)}); throw e;}
  clearTimeout(tm); if(!shapeTry&&!tries) tvFeedCall(); // voice: this call's text is over
  if(j.usage) tuAddUsage(j.usage);
  const u=j.usage||{}; Object.assign(lg,{ms:Math.round(performance.now()-t0),stop:j.stop_reason,usage:{input:u.input_tokens||0,output:u.output_tokens||0,cacheRead:u.cache_read_input_tokens||0,cacheWrite:u.cache_creation_input_tokens||0},
    reply:j.content.filter(b=>b.type==='text').map(b=>b.text).join('\n\n'),tools:j.content.filter(b=>b.type==='tool_use').map(b=>({id:b.id,name:b.name,input:b.input}))});
  const shapes=lg.reply.split('\n').map(l=>/^\s*shape:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>{const k=tuShape(m[1]); return k.errs?{line:m[1],ok:false,errs:k.errs}:{line:m[1],ok:true,name:k.name||null};});
  if(shapes.length) lg.shapes=shapes;
  const views=lg.reply.split('\n').map(l=>/^\s*view:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>{const k=tuPg(m[1]); return k.errs?{line:m[1],ok:false,errs:k.errs}:{line:m[1],ok:true,label:k.label};});
  if(views.length) lg.views=views;
  const staffs=lg.reply.split('\n').map(l=>/^\s*staff:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>{const k=tuStaff(m[1]); return k.errs?{line:m[1],ok:false,errs:k.errs}:{line:m[1],ok:true,label:k.label};});
  if(staffs.length) lg.staffs=staffs;
  st.tu.api.push({role:'assistant',content:j.content}); // thinking blocks go back unchanged
  const helpers=j.content.filter(b=>b.type==='tool_use'&&b.name!=='propose_session'&&b.name!=='quiz');
  if(helpers.length&&j.stop_reason!=='refusal'){ // the tutor's own tools: run them here and hand back what they found, then let it go on
    const said=j.content.filter(b=>b.type==='text').map(b=>b.text).join('\n\n').trim(); if(said) st.tu.msgs.push({who:'ai',t:said});
    T.stage=`Lookup round ${rounds+1} of ${TU_ROUNDS}: fretmap is running ${helpers.map(b=>b.name).join(', ')}`; tuBusyShow();
    const out=await tuAbortable(Promise.all(j.content.filter(b=>b.type==='tool_use').map(async b=>{
      if(b.name==='propose_session') return {type:'tool_result',tool_use_id:b.id,is_error:true,content:'Not shown: call propose_session on its own, once the other tools have answered.'};
      if(b.name==='quiz') return {type:'tool_result',tool_use_id:b.id,is_error:true,content:'Not shown: call quiz on its own, once the other tools have answered.'};
      if(rounds>=TU_ROUNDS) return {type:'tool_result',tool_use_id:b.id,is_error:true,content:'That\'s the most tool calls fretmap runs for one message. Propose what you have with propose_session (use_draft true), or answer the player.'};
      const r=await tuAbortable(Promise.resolve().then(()=>tuRunTool(b)),TU_TOOL_MS,()=>({error:`fretmap's ${b.name} took over ${TU_TOOL_MS/1000} s, so it was given up. Answer without it.`})), im=r&&r._images; if(im) delete r._images; // pages of a PDF as pictures (study_notes) go back as image blocks
      return {type:'tool_result',tool_use_id:b.id,...(r&&r.error?{is_error:true}:{}),content:im?[{type:'text',text:JSON.stringify(r)},...im.map(x=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:x.data}}))]:JSON.stringify(r)};})));
    lg.toolResults=out.map((r,i)=>({name:j.content.filter(b=>b.type==='tool_use')[i].name,error:!!r.is_error,chars:typeof r.content==='string'?r.content.length:r.content[0].text.length,images:typeof r.content==='string'?undefined:r.content.length-1}));
    tuLog(lg); st.tu.api.push({role:'user',content:out}); tuRender();
    return tuCall(tries,shapeTry,rounds+1); }
  if(j.stop_reason==='refusal'){tuLog(lg); st.tu.msgs.push({who:'err',t:'Claude declined to answer that one.'}); return;}
  const text=j.content.filter(b=>b.type==='text').map(b=>b.text).join('\n\n').trim(), tool=j.content.find(b=>b.type==='tool_use'&&b.name==='propose_session'), qz=j.content.find(b=>b.type==='tool_use'&&b.name==='quiz');
  if(tool&&qz){ // both at once: neither is shown, and each gets its answer
    tuLog({...lg,quiz:{id:qz.id,shown:false,next:'with a proposal'}});
    st.tu.api.push({role:'user',content:[tool,qz].map(b=>({type:'tool_result',tool_use_id:b.id,is_error:true,content:`Not shown: propose_session and quiz go in responses of their own, one at a time.`}))}); return tuCall(tries,shapeTry,rounds+1); }
  if(qz){ const r=tuQzCall(qz,tries); // a question to check understanding: checked, then shown as a card the player answers
    tuLog({...lg,quiz:{id:qz.id,shown:!!r.show,...(r.retry||r.refuse?{errs:r.retry||r.refuse}:{}),next:r.show?'shown':r.retry?'retry':'refused'}});
    if(r.retry){st.tu.api.push({role:'user',content:[{type:'tool_result',tool_use_id:qz.id,is_error:true,content:r.retry}]}); return tuCall(tries+1,0,rounds+1);}
    if(text) st.tu.msgs.push({who:'ai',t:text});
    if(r.refuse){st.tu.pending={id:qz.id,out:r.refuse}; return;}
    st.tu.msgs.push(r.show); return; }
  if(j.stop_reason==='max_tokens'&&!tool) st.tu.msgs.push({who:'err',t:'The reply was cut off.'});
  if(!tool){ tuLog(lg); if(text) st.tu.msgs.push({who:'ai',t:text});
    const bad=text.split('\n').map(l=>/^\s*shape:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>[m[1],tuShape(m[1])]).filter(([,k])=>k.errs);
    const badV=text.split('\n').map(l=>/^\s*view:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>[m[1],tuPg(m[1])]).filter(([,k])=>k.errs);
    const badS=text.split('\n').map(l=>/^\s*staff:\s*(.+)$/i.exec(l)).filter(Boolean).map(m=>[m[1],tuStaff(m[1])]).filter(([,k])=>k.errs);
    if((bad.length||badV.length||badS.length)&&!shapeTry&&j.stop_reason==='end_turn'){ // once: tell the tutor exactly why, and ask for the corrected lines only
      const say=[];
      if(bad.length) say.push(`These Shape lines weren't drawn:\n${bad.map(([l,k])=>`- "${l}": ${k.errs.join('; ')}`).join('\n')}\nCorrect each as "Shape: <six frets string 6 to string 1 as played in the context's tuning, like x-0-2-2-1-0> | bar <n> | <caption>", or say in one short line that you'll leave the shape out.`);
      if(badV.length) say.push(`These View lines weren't shown as links:\n${badV.map(([l,k])=>`- "${l}": ${k.errs.join('; ')}`).join('\n')}\nCorrect each as "View: {controls} | <caption>", or say in one short line that you'll leave the link out.`);
      if(badS.length) say.push(`These Staff lines weren't drawn:\n${badS.map(([l,k])=>`- "${l}": ${k.errs.join('; ')}`).join('\n')}\nCorrect each as "Staff: {fields} | <caption>", or say in one short line that you'll leave it out.`);
      st.tu.api.push({role:'user',content:[{type:'text',text:`(From fretmap, not the player.) ${say.join('\n')}\nReply with only the corrected lines.`}]});
      return tuCall(tries,1,rounds+1); }
    return; }
  if(tuJustAsking(st.tu.ask)){ // a question about why or how: the answer is an explanation, a session at most an Offer
    const msg='Not shown: the player asked to understand something, not for practice. Answer the question itself (see "Questions about why and how"). If a session would help afterwards, end with an Offer line; fretmap shows it as a Set it up button.';
    tuLog({...lg,proposal:{id:tool.id,shown:false,next:st.tu.gated?'not shown':'asked to explain'}});
    if(!st.tu.gated){st.tu.gated=true; st.tu.api.push({role:'user',content:[{type:'tool_result',tool_use_id:tool.id,is_error:true,content:msg}]}); return tuCall(tries,shapeTry,rounds+1);}
    if(text) st.tu.msgs.push({who:'ai',t:text}); st.tu.pending={id:tool.id,out:msg}; return; }
  const sg=tuScopeGate(); if(sg){ // a new session or an update to one the player has: they say which first
    tuLog({...lg,proposal:{id:tool.id,shown:false,next:st.tu.scopeHeld?'not shown':'ask new or update'}});
    if(!st.tu.scopeHeld){st.tu.scopeHeld=true; if(st.tu.scope!=='edit') st.tu.scopeAsked=true; st.tu.api.push({role:'user',content:[{type:'tool_result',tool_use_id:tool.id,is_error:true,content:sg}]}); return tuCall(tries,shapeTry,rounds+1);}
    if(text) st.tu.msgs.push({who:'ai',t:text}); st.tu.pending={id:tool.id,out:sg}; return; }
  const P=tool.input&&tool.input.use_draft?{...tuDraftP(st.tu.draft||tuDraftNew()),...(tool.input.name?{name:tool.input.name}:{}),...(tool.input.minutes?{minutes:tool.input.minutes}:{}),...(tool.input.how_to_use?{how_to_use:tool.input.how_to_use}:{}),claims:tool.input.claims||[],reply:text}:{...tool.input,reply:text}, k=tuPropCheck(P); if(tries<1) k.errs.push(...tuGuideErrs(P)); tuLog({...lg,proposal:{id:tool.id,errs:k.errs,checks:k.checks.map(x=>String(x).replace(/<[^>]+>/g,'')),shown:!k.errs.length,next:k.errs.length?(tries<1?'retry':'refused'):'shown'}});
  if(k.errs.length){
    if(tries<1){st.tu.api.push({role:'user',content:[{type:'tool_result',tool_use_id:tool.id,is_error:true,content:'fretmap checked the proposal and found:\n'+k.errs.join('\n')+'\nFix these and call propose_session again. Keep the reply text short.'}]});
      return tuCall(tries+1,0,rounds+1);}
    st.tu.pending={id:tool.id,out:'fretmap couldn’t show that proposal; it failed these checks: '+k.errs.join(' ')};
    if(text) st.tu.msgs.push({who:'ai',t:text});
    st.tu.msgs.push({who:'err',t:'The tutor suggested a session, but it didn’t pass fretmap’s checks twice, so it isn’t shown:',list:k.errs}); return;
  }
  if(text) st.tu.msgs.push({who:'ai',t:text});
  st.tu.pending={id:tool.id,out:'The player hasn’t answered the proposal.'};
  st.tu.prop={P,...tuPropBuild(P),checks:k.checks,id:tool.id}; st.tu.edit=false;
  tuHAdd({id:'p'+tool.id,k:'prop',c:st.tu.cid,name:String(P.name||'').slice(0,60),items:P.items.map(tuHItem),out:'not answered'});
  st.tu.msgs.push({who:'prop'});
}
// a question about why or how something works, with no word of practice in it: the tutor explains, and a session waits for an Offer
function tuJustAsking(t){ const s=String(t||'').toLowerCase();
  const ask=/\bwhy\b|\btheory\b|\bexplain|\bunderstand|\bhow (does|do|did|is|are|come)\b(?! i\b)|\bwhat makes\b|\bmake[s]? sense\b|\bfirst principles\b|\bwhat('s| is) (going on|happening|the idea|the logic)\b|\bwhat (key|chords?|scale|mode)\b/;
  const prac=/session|practi[cs]|drill|exercis|\bwork on\b|\bset (it|that|this|one|something) up\b|\broutine\b|warm[- ]?up|\bhelp me (play|get|nail|learn to play)\b|\bi (can't|cannot|can’t|struggle|keep)\b|\bhard to play\b|\bsloppy\b/;
  return ask.test(s)&&!prac.test(s); }
// a conversation is about one song and one sitting (log 2026-12-17: Box Elder in the morning and Out of Gas at 2 PM in one
// conversation, the hour's cache gone, ~88K tokens resent on every call): another song, or TU_IDLE without a message,
// starts a new one, with a note on screen and one line to the tutor about what came before. ↺ still clears everything.
const TU_IDLE=30*60000;
function tuSongNow(){ const g=st.gp; if(!g||g.off||!gpOn()) return ''; return (g.tab&&g.keep?g.keep.name:g.name)||''; }
function tuFreshWhy(){ const T=st.tu; if(!T.api.length) return '';
  const s=tuSongNow(); if(s&&T.song&&s!==T.song) return {say:`you moved to another song (${s.replace(/\.[^.]+$/,'')})`,tutor:`the player moved from ${T.song} to ${s}`};
  if(T.lastAt&&now()-T.lastAt>TU_IDLE){ const m=Math.round((now()-T.lastAt)/60000); return {say:`it’s been ${m<120?`${m} minutes`:`${Math.round(m/60)} hours`} since your last message`,tutor:`${m} minutes passed since the player's last message`}; }
  return ''; }
function tuFresh(w){ const T=st.tu, ai=[...T.msgs].reverse().find(m=>m.who==='ai'), said=String(T.lastSaid||'').slice(0,200), ans=ai?String(ai.t).split('\n')[0].slice(0,200):'';
  if(T.quiz) T.quiz.state='skipped'; Object.assign(T,{conv:null,cid:rid('c'),turn:0,calls:0,t0:now(),api:[],pending:null,prop:null,quiz:null,quizTurn:null,edit:false,ctxSent:'',ctxParts:null,scrWas:null,scrLog:null,draft:null,sedit:null,scope:null,scopeAsked:false,song:''});
  T.msgs=T.msgs.filter(m=>m.who!=='prop'); T.msgs.push({who:'note',t:`New conversation, since ${w.say}: the tutor starts fresh, which costs less than sending the old one again, and is told what you last asked.`});
  tuLog({kind:'fresh',why:w.tutor});
  return `(From fretmap, not the player.) This is a new conversation: ${w.tutor}. In the last one the player said "${said}"${ans?` and you answered "${ans}"`:''}.`; }
async function tuSend(text,o={}){
  text=String(text||'').trim(); const T=st.tu; if(!text||T.busy) return;
  if(!tuKey()){if(!o.quiz) T.refill=text; tuRender(); return;} // the key was removed: the message waits in the box until one is added (a quiz answer waits as the pending result)
  const qres=o.quiz&&T.pending?T.pending.out:'', content=[], fresh=tuFreshWhy(); if(fresh) content.push({type:'text',text:tuFresh(fresh)});
  if(qres&&fresh) content.push({type:'text',text:`(From fretmap, not the player.) Before this conversation started, the player answered your last question: ${qres}`}); // the old question's result, now that its tool call is gone
  if(!o.quiz) tuQzSkip(); // writing instead of answering sets the question aside
  if(T.pending){content.push({type:'tool_result',tool_use_id:T.pending.id,content:T.pending.out}); T.pending=null;}
  if(T.prop){T.msgs=T.msgs.filter(m=>m.who!=='prop'); T.prop=null;} // a new message sets an unanswered proposal aside
  const cx=tuCtxSend(), ctx=JSON.stringify(cx.c), hid=o.quiz?null:rid('h'); if(hid) tuHAdd({id:hid,k:'said',c:T.cid,x:text.slice(0,600),about:tuAbout()});
  if(ctx!==T.ctxSent){const D=tuCtxDiff(cx.c,T.ctxParts); content.push({type:'text',text:D.part?`fretmap context (what the player has open now), only the parts that changed since the last context you were sent; every other part of that one still holds:\n${JSON.stringify(D.part)}`:`fretmap context (what the player has open now):\n${ctx}`}); T.ctxSent=ctx; T.ctxParts=D.flat;}
  const scrWas=T.scrWas; if(cx.screen){const scr=tuScreenText(); content.push({type:'text',text:scr.text}); T.scrWas=scr.flat; T.scrLog={chars:scr.text.length,hash:tuHash(scr.text)};} else T.scrLog={off:true};
  const vn=tvNote(); if(vn) content.push({type:'text',text:vn}); // said out loud, heard spoken: answer as you'd talk
  content.push({type:'text',text});
  T.song=tuSongNow()||T.song; T.lastAt=now(); T.lastSaid=text;
  const n0=T.api.length, m0=T.msgs.length+1; T.turn++; if(o.quiz) T.quizTurn=T.turn; T.calls=0; T.ask=text; T.gated=false; const sw=tuScopeWords(text); if(sw) T.scope=sw; else if(T.scopeAsked) T.scope='answered'; T.scopeAsked=false; T.scopeHeld=false;
  T.api.push({role:'user',content}); if(!o.quiz) T.msgs.push({who:'me',t:text}); T.msgs=T.msgs.filter(m=>!m.retry); // an older failure's Retry gives way
  T.busy=true; T.ctl=new AbortController(); T.why=null; T.since=performance.now(); T.stage='Waiting for Claude’s reply'; tuRender(); tuBusyTick();
  tvBegin(); // voice: timings, and the reply spoken as it streams in when Speak replies is on
  try{await tuCall(0); if(hid) tuHReply(hid,T.msgs.slice(m0).filter(m=>m.who==='ai').map(m=>m.t));}
  catch(e){ // that message didn't happen: the conversation is as it was, the message is back in the box and Retry sends it again
    if(e.kind==='abort') e=T.why==='stall'?tuErr('stall',`No answer from Claude after ${Math.round((T.stallMs||TU_STALL)/1000)} s, so fretmap stopped waiting; nothing more is spent on it. Retry, or ask something shorter.`):tuErr('stop','Stopped. Nothing more is spent on it.');
    if(e.kind==='stop') tuLog({kind:'player',action:'stopped',after:Math.round(performance.now()-T.since)});
    T.msgs.length=m0-1; T.api.length=n0; T.ctxSent=''; T.ctxParts=null; T.scrWas=scrWas; const tr=content.find(b=>b.type==='tool_result'); if(tr) T.pending={id:tr.tool_use_id,out:tr.content};
    if(o.quiz) T.msgs.push({who:'err',t:`${e.message||String(e)} Your answer is kept: the tutor gets it with your next message.`,kind:e.kind||'other'});
    else {T.refill=text; T.msgs.push({who:'err',t:`${e.message||String(e)} Your message is back in the box.`,kind:e.kind||'other',retry:text});}}
  T.busy=false; T.ctl=null; T.stage=''; clearInterval(T.tick); tuRender(); tvDone();
}
function tuAccept(){
  const T=st.tu, p=T.prop; if(!p) return;
  const t=now(), id=rid('r'); let pid=null;
  const np=p.P.newProgression;
  if(np&&p.items.some(it=>it.set.prog==='new')){pid='mine-'+rid('t');
    LOG.progs=LOG.progs||{}; LOG.progs[pid]={id:pid,name:String(np.name||'From the tutor').slice(0,60),key:p.songKey?p.songKey.key:cur.key,from:'tutor',created:t,updated:t,gone:false,
      bars:np.bars.map(b=>({name:parseChord(b.name).name,frets:fretText(parseFrets(b.frets))}))};}
  const subs={}, sub=ch=>{const k=ch.join(','); if(!subs[k]){const sid='mine-'+rid('t'), B=LOG.progs[pid].bars, names=[...new Set(ch.map(x=>B[x-1].name))];
      LOG.progs[sid]={...LOG.progs[pid],id:sid,name:`${LOG.progs[pid].name}: ${names.length===2&&ch.length<=4?names.join(' ↔ '):`in song order`}`.slice(0,60),bars:ch.map(x=>({...B[x-1]}))}; subs[k]=sid;} return subs[k];};
  const items=p.items.map((it,i)=>{const {chords,...set}=it.set; return {uid:rid('i')+i,ex:it.ex,set:{...set,...(set.prog==='new'?{prog:pid&&chords?sub(chords):pid}:{})},tip:{kind:it.kind||'',why:String(it.why||'').slice(0,400),focus:String(it.focus||'').slice(0,300),moveOn:String(it.moveOn||'').slice(0,200),...(it.tempoWhy?{tempoWhy:String(it.tempoWhy).slice(0,200)}:{})}};});
  const song=p.song&&isSong(p.song)?p.song:null; // the song the proposal was made for (tuPropSong), not whatever is open as Accept is pressed
  LOG.routines[id]={id,name:String(p.P.name).trim().slice(0,60),created:t,updated:t,items,from:'tutor',...(song?{song}:{}),...(p.P.how_to_use?{how:String(p.P.how_to_use).slice(0,800)}:{})};
  saved.rid=id; save(); tuLog({kind:'player',action:T.edited?'accepted after editing':'accepted',proposal:p.id,session:{name:LOG.routines[id].name,items:items.map(it=>({ex:it.ex,...it.set}))}}); tuHSet('p'+p.id,{out:T.edited?'accepted after editing':'accepted',rid:id}); saveLog();
  T.pending={id:p.id,out:`The player accepted the session${T.edited?' after editing it':''} and started it. It's saved in fretmap's Exercises tab as "${LOG.routines[id].name}"${song?`, under the song "${tuSongName(song)}"`:''}.`};
  T.msgs=T.msgs.filter(m=>m.who!=='prop'); T.prop=null; T.edited=false; T.draft=null; T.scope=null; // the next new session asks again
  T.msgs.push({who:'note',t:`Saved to Exercises${song?` under ${tuSongName(song)}`:''} as “${LOG.routines[id].name}”${pid?`, with your own progression “${LOG.progs[pid].name}”`:''}. Starting the first exercise.`});
  tuRender(); exGo(LOG.routines[id],0);
  if(!wide) tuShow(false); // on a phone the tutor covers the screen: show the exercise
}

