// ---- talking to Claude
async function tuPost(body){
  const fb=!st.tu.noFb, b=fb?{...body,fallbacks:'default'}:body;
  const h={'content-type':'application/json','x-api-key':tuKey(),'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'};
  if(fb) h['anthropic-beta']='server-side-fallback-2026-07-01';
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
  return c.map(b=>b.type==='tool_result'?{toolResult:b.tool_use_id,isError:!!b.is_error,content:typeof b.content==='string'?b.content:b.content.map(x=>x.type==='image'?`(picture, ${Math.round(x.source.data.length*0.75/1024)} KB)`:x.text).join('\n')}:/^fretmap context \(/.test(b.text||'')?{context:`sent, ${b.text.length} chars`}:/^fretmap screen at /.test(b.text||'')?{screen:`sent, ${b.text.length} chars`}:{text:b.text}); }
