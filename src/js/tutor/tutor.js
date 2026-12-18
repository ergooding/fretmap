// ---------- the tutor: Claude, with your own API key, suggests practice sessions made of fretmap's exercises ----------
// Off until you paste a key (Evan, 2026-12-13). The browser calls api.anthropic.com itself; the key stays in this
// browser's localStorage under its own name and is never synced, exported or written to the repo. What it sends: the
// bars you're looping on one track (or 8 bars around where you are), the other guitar track's chord shapes, the key and
// positions at the top, Drill's setup, the exercise list and how many of each exercise's chips are clean. A proposal is
// data, checked here (every choice is one the builder offers; every note, interval and chord it claims is recomputed)
// before you see it, and nothing is saved until you press Accept.
const TU_KEY='fret-claude-key', TU_USE='fret-claude-usage', TU_URL='https://api.anthropic.com/v1/messages';
const TU_MODELS=[['claude-opus-5-5','Claude Opus 5.5','best answers, about 4–7¢ a message'],['claude-sonnet-5-5','Claude Sonnet 5.5','about 2–4¢ a message']];
const TU_PRICE={'claude-opus-5-5':[4,20,0.2],'claude-sonnet-5-5':[2,10,0.1]}; // $ per million tokens: in, out, cache read. A cache write costs 2× in for an hour's cache, 1.25× for 5 minutes
const tuEl=document.getElementById('tutor');
const tuKey=()=>{try{return localStorage.getItem(TU_KEY)||'';}catch(e){return '';}};
const tuModel=()=>TU_MODELS.some(m=>m[0]===saved.tuModel)?saved.tuModel:TU_MODELS[0][0];
if(saved.fold.tuctx===undefined) saved.fold.tuctx=true; if(saved.fold.tuhist===undefined) saved.fold.tuhist=true; // the explainer starts folded, as the others do
st.tu={cid:rid('c'),turn:0,calls:0,t0:now(),view:'chat',msgs:[],api:[],busy:false,pending:null,prop:null,edit:false,ctxSent:'',ctxParts:null,noFb:false};
function tuUsage(){try{const u=JSON.parse(localStorage.getItem(TU_USE)||'null'), m=dayKey(now()).slice(0,7); return u&&u.month===m?{cr:0,cw:0,inp:0,out:0,...u}:{month:m,n:0,usd:0,cr:0,cw:0,inp:0,out:0};}catch(e){return {month:'',n:0,usd:0,cr:0,cw:0,inp:0,out:0};}}
function tuAddUsage(u){
  // the cached prefix (instructions, the tool, the conversation so far) is read at a twentieth of the input price;
  // what's new this turn is written to the cache for an hour, at twice the input price, so the next message reads it
  const p=TU_PRICE[st.tu.vModel||tuModel()]||TU_PRICE['claude-opus-5-5'], o=tuUsage(), c=u.cache_creation||{};
  const w1=c.ephemeral_1h_input_tokens??(c.ephemeral_5m_input_tokens==null?u.cache_creation_input_tokens||0:0), w5=c.ephemeral_5m_input_tokens||0;
  const L={inp:u.input_tokens||0,out:u.output_tokens||0,cr:u.cache_read_input_tokens||0,cw:u.cache_creation_input_tokens||0};
  L.usd=(L.inp*p[0]+L.out*p[1]+L.cr*p[2]+w1*p[0]*2+w5*p[0]*1.25)/1e6;
  o.n++; o.usd+=L.usd; o.cr+=L.cr; o.cw+=L.cw; o.inp+=L.inp; o.out+=L.out; st.tu.last=L;
  const C=st.tu.conv=st.tu.conv||{n:0,usd:0,inp:0,out:0,cr:0,cw:0}; C.n++; C.usd+=L.usd; C.inp+=L.inp; C.out+=L.out; C.cr+=L.cr; C.cw+=L.cw; // this conversation alone
  try{localStorage.setItem(TU_USE,JSON.stringify(o));}catch(e){}
}
const tuNum=n=>Math.round(n).toLocaleString('en-US');
const tuLastText=L=>`Last reply: ${tuNum(L.cr)} tokens read from the cache, ${tuNum(L.cw)} written to it, ${tuNum(L.inp)} not cached, ${tuNum(L.out)} written by Claude (about ${(L.usd*100).toFixed(1)}¢).`;

const tuCost=usd=>usd<1?`${(usd*100).toFixed(usd<0.1?1:0)}¢`:`$${usd.toFixed(2)}`;
const tuConvText=C=>`This conversation: ${C.n} call${C.n===1?'':'s'} to Claude, about ${tuCost(C.usd)} (${tuNum(C.cr)} tokens read from the cache, ${tuNum(C.cw+C.inp)} sent new, ${tuNum(C.out)} written by Claude).`;
// while a message is out: what it's doing, for how long, and what this conversation has cost so far (updated every second
// in place, so the box and the log aren't re-rendered)
function tuBusyText(){ const T=st.tu, s=Math.max(0,Math.floor((performance.now()-(T.since||performance.now()))/1000)), C=T.conv;
  return `${T.stage||'Working'}… ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}${C&&C.n?` · this conversation about ${tuCost(C.usd)}`:''}`; }
function tuBusyShow(){ const e=document.getElementById('tuBusy'); if(e) e.textContent=tuBusyText(); }
function tuBusyTick(){ clearInterval(st.tu.tick); st.tu.tick=setInterval(()=>{ if(!st.tu.busy){clearInterval(st.tu.tick); return;} tuBusyShow(); },1000); }
