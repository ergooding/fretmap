  const r=await fetch(TU_URL,{method:'POST',headers:h,body:JSON.stringify(b)});
  let j=null; try{j=await r.json();}catch(e){}
  if(!r.ok){
    const msg=j&&j.error&&j.error.message||`HTTP ${r.status}`;
    if(fb&&r.status===400&&/fallback|beta/i.test(msg)){st.tu.noFb=true; return tuPost(body);} // an account without server-side fallbacks
    throw new Error(r.status===401?'Claude didn’t accept the API key. Check it in ⚙.':r.status===403?`The key isn’t allowed to do that: ${msg}`:r.status===429?`Too many requests, or the account is out of credit: ${msg}`
      :r.status===529||r.status>=500?'Claude is busy right now. Try again in a minute.':msg);
  }
  return j;
}
function tuLogSent(m){ if(!m||m.role!=='user') return null; const c=Array.isArray(m.content)?m.content:[{type:'text',text:String(m.content)}];
  return c.map(b=>b.type==='tool_result'?{toolResult:b.tool_use_id,isError:!!b.is_error,content:b.content}:/^fretmap context \(/.test(b.text||'')?{context:`sent, ${b.text.length} chars`}:/^fretmap screen at /.test(b.text||'')?{screen:`sent, ${b.text.length} chars`}:{text:b.text}); }
// ---- the developer log (opt-in): one JSON object per line about every call and every answer to a proposal, appended to a
// .jsonl file picked once (File System Access), or kept in this browser to download where files can't be written. Never in
// Gist sync, a backup or the repo; never the API key, the system prompt's text or the song's notes (a version, hash and size).
const TU_PROMPT_V=24, TU_LKEY='fret-tutor-log-v1', TU_LMAX=4e6;
const tuL={h:null,ok:false,err:'',q:Promise.resolve(),bytes:0};
