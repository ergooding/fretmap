// ---- gist sync
const sync={state:'',msg:'',timer:null,busy:false,at:0};
function token(){try{return localStorage.getItem(TOKEN_KEY)||'';}catch(e){return '';}}
function setToken(t){try{t?localStorage.setItem(TOKEN_KEY,t):localStorage.removeItem(TOKEN_KEY);}catch(e){}}
async function gh(path,opt={}){
  const r=await fetch('https://api.github.com'+path,{...opt,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token(),...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(!r.ok){const err=new Error(r.status===401?'GitHub didn’t accept the token. It may have expired.':r.status===403||r.status===404&&path==='/gists'?'The token can’t reach your gists. It needs the gist permission.':`GitHub answered with error ${r.status}.`); err.status=r.status; throw err;}
  return r.json();
}
async function findGist(){
  for(let page=1;page<=5;page++){
    const list=await gh(`/gists?per_page=100&page=${page}`);
    const g=list.find(g=>g.files&&g.files[GIST_FILE]); if(g) return g.id;
    if(list.length<100) break;
  }
  return null;
}
async function readGist(id){
  const g=await gh('/gists/'+id), f=g.files&&g.files[GIST_FILE]; if(!f) return null;
  let txt=f.content; if(f.truncated) txt=await (await fetch(f.raw_url)).text();
  try{const o=JSON.parse(txt); return o&&o.v===1?o:null;}catch(e){return null;}
}
async function syncNow(){
  if(!token()||sync.busy) return;
  sync.busy=true; sync.state='working'; renderSyncState();
  try{
    let id=LOG.gist&&LOG.gist.id, remote=null;
    if(!id) id=await findGist();
    if(id){ try{remote=await readGist(id);}catch(e){ if(e.status===404) id=null; else throw e; } }
    if(remote){LOG=mergeLogs(LOG,remote); relink();}
    const content=JSON.stringify(exportable());
    if(id) await gh('/gists/'+id,{method:'PATCH',body:JSON.stringify({files:{[GIST_FILE]:{content}}})});
    else id=(await gh('/gists',{method:'POST',body:JSON.stringify({description:'Fretmap practice log',public:false,files:{[GIST_FILE]:{content}}})})).id;
    LOG.gist={id}; storeLog(); sync.at=now(); sync.state='ok'; sync.msg='';
  }catch(e){sync.state='err'; sync.msg=e.message||'Sync failed.';}
  sync.busy=false; renderSyncState();
}
function syncSoon(){ if(!token()) return; clearTimeout(sync.timer); sync.timer=setTimeout(syncNow,4000); }
function renderSyncState(){ renderStats(); if(st.setOn) setShow(); else if(st.mode==='practice'){renderPrompt(); renderPanel();} }
