// ---- talking to Claude
// Every way a request can go wrong ends as a tuErr with a kind, which the tutor shows with what to do (tuErrHTML):
// key (none, or 401), perm (403), credit (no credit left), model (404), long (conversation too long), rate (429),
// busy (5xx/529), net (offline or no answer), stall (no reply in TU_STALL), loop (too many lookup rounds), stop (Stop).
const TU_STALL=150000, TU_TOOL_MS=60000, TU_ROUNDS=12, TU_ROUNDS_MAX=16;
function tuErr(kind,msg,x){ const e=new Error(msg); e.kind=kind; return Object.assign(e,x||{}); }
async function tuPost(body,sig){
  if(typeof navigator!=='undefined'&&navigator.onLine===false) throw tuErr('net','This computer looks offline, so the tutor can’t reach Claude. Retry once you’re back online.');
  const key=tuKey(); if(!key) throw tuErr('key','There’s no API key any more (it was removed in Settings › Tutor). Add one there, then Retry.');
  const fb=!st.tu.noFb, b=fb?{...body,fallbacks:'default'}:body;
  const h={'content-type':'application/json','x-api-key':key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'};
  if(fb) h['anthropic-beta']='server-side-fallback-2026-07-01';
  let r, j=null;
  try{ r=await fetch(TU_URL,{method:'POST',headers:h,body:JSON.stringify(b),...(sig?{signal:sig}:{})}); }
  catch(e){ if(sig&&sig.aborted) throw tuErr('abort','aborted'); throw tuErr('net','Couldn’t reach Claude: the connection failed. Check this computer’s internet, then Retry.'); }
  try{j=await r.json();}catch(e){ if(sig&&sig.aborted) throw tuErr('abort','aborted'); }
  if(!r.ok){
    const s=r.status, msg=j&&j.error&&j.error.message||`HTTP ${s}`, ra=r.headers&&r.headers.get&&+r.headers.get('retry-after');
    if(fb&&s===400&&/fallback|beta/i.test(msg)){st.tu.noFb=true; return tuPost(body,sig);} // an account without server-side fallbacks
    if(s===401) throw tuErr('key','Claude didn’t accept the API key: it may have been changed, revoked or mistyped. Check it in Settings › Tutor, then Retry.');
    if(s===402||/credit balance|billing|purchase credits/i.test(msg)) throw tuErr('credit',`The account behind this key is out of credit (${msg}). Add credit at platform.claude.com, then Retry.`);
    if(s===403) throw tuErr('perm',`The key isn’t allowed to do that: ${msg}. Check the key’s workspace and limits at platform.claude.com.`);
    if(s===404) throw tuErr('model',`Claude doesn’t offer the model ${body.model} to this key (${msg}). Pick another model in Settings › Tutor.`);
    if(s===413||/prompt is too long|too many tokens|request too large/i.test(msg)) throw tuErr('long',`This conversation has grown too long for one request (${msg}). Start a new conversation with ↺.`);
    if(s===429) throw tuErr('rate',`Claude’s rate or spend limit for this key was reached${ra?`; it says to wait about ${Math.ceil(ra)} s`:''} (${msg}). Retry in a little while.`,{wait:ra||0});
    if(s===529||s>=500) throw tuErr('busy',`Claude is ${s===529?'overloaded':'having trouble'} right now (HTTP ${s}). Retry in a minute; status.claude.com shows any outage.`);
    throw tuErr('other',`Claude refused the request: ${msg}`);
  }
  if(!j||!Array.isArray(j.content)) throw tuErr('busy','Claude’s answer came back empty or garbled. Retry in a moment.');
  return j;
}
// a promise that also ends on Stop (rejects 'abort') and, given ms, settles with onTime() when it runs too long
function tuAbortable(p,ms,onTime){ const s=st.tu.ctl&&st.tu.ctl.signal;
  return new Promise((res,rej)=>{ let t=0; const off=()=>{clearTimeout(t); if(s) s.removeEventListener('abort',ab);}, ab=()=>{off(); rej(tuErr('abort','aborted'));};
    if(s){ if(s.aborted) return ab(); s.addEventListener('abort',ab,{once:true}); }
    if(ms) t=setTimeout(()=>{off(); res(onTime());},ms);
    Promise.resolve(p).then(v=>{off(); res(v);},e=>{off(); rej(e);}); }); }
function tuLogSent(m){ if(!m||m.role!=='user') return null; const c=Array.isArray(m.content)?m.content:[{type:'text',text:String(m.content)}];
  return c.map(b=>b.type==='tool_result'?{toolResult:b.tool_use_id,isError:!!b.is_error,content:typeof b.content==='string'?b.content:b.content.map(x=>x.type==='image'?`(picture, ${Math.round(x.source.data.length*0.75/1024)} KB)`:x.text).join('\n')}:/^fretmap context \(/.test(b.text||'')?{context:`sent, ${b.text.length} chars`}:/^fretmap screen at /.test(b.text||'')?{screen:`sent, ${b.text.length} chars`}:{text:b.text}); }
