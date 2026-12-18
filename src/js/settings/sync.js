// ---- Sync and storage
function setDataHTML(){
  if(st.gpFiles===undefined) gpFilesLoad().then(()=>{ if(st.setOn&&setSec()==='data') setRender(); });
  const F=st.gpFiles||[], mb=x=>x>=1048576?`${(x/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(x/1024))} KB`, cap=(saved.lsCap||LS_CAP_MB)*1048576;
  return `<div class="scard"><h3>Gist sync and backup</h3>${syncHTML()}</div>
    <div class="scard"><h3>${sto.on?'Kept on this computer':'Kept in this browser'}</h3>
      ${setRow('Guitar Pro files',`<span class="sval">${st.gpFiles?F.length?`${F.length} file${F.length===1?'':'s'}, ${mb(F.reduce((a,f)=>a+(f.size||0),0))}`:'None':'…'}</span><button class="btn sm" data-sa="gpfiles" data-tip="Open the stored files on the Songs tab.">Manage in Songs</button>`)}
      ${setRow('Takes',`<span class="sbar"><i style="width:${Math.min(100,LS.used/cap*100).toFixed(1)}%"></i></span><span class="sval">${LS.used?mb(LS.used):'None'} of ${(cap/1073741824).toFixed(cap%1073741824?1:0)} GB</span>`)}
      <p class="hint">Takes, Guitar Pro files and the tutor’s key, history and log stay ${sto.on?'on this computer':'in this browser'}: never in Gist sync or the log’s backup.</p></div>
    ${stoCardHTML()}`;
}
function stoCardHTML(){ // where everything is kept, and one file that carries all of it (src/js/core/store.js)
  const where=sto.on?`In the data folder on this computer, <b style="overflow-wrap:anywhere">${esc(sto.dir)}</b>, kept by fretmap’s server. This browser keeps a copy.`
    :typeof location!=='undefined'&&location.protocol==='file:'?'In this browser, for this file’s address only. Run fretmap’s server (npm start, or npm run autostart once) and open http://localhost:8000/ to keep it in a folder on this computer.'
    :'In this browser, for this address only.';
  return `<div class="scard"><h3>Everything fretmap keeps</h3>
      ${setRow('Kept',`<span class="sval">${where}</span>`)}
      ${sto.err&&sto.on?`<p class="hint" role="alert">The data folder: ${esc(sto.err)}. What it missed is sent the next time fretmap starts.</p>`:''}
      ${setRow('Back up everything',`<button class="btn" data-sa="stoback" data-tip="One file with your settings, practice log, songs, sessions, tutor memory, Guitar Pro files, takes, study notes and books’ texts.">Save a file…</button>
        <label class="sval"><input type="checkbox" data-sa="stosec"${st.stoSec?' checked':''}> with the tutor’s API key and GitHub token</label>`)}
      ${setRow('Restore',`<button class="btn" data-sa="storest"${st.stoBusy?' disabled':''} data-tip="Replaces everything this address keeps with a backup file’s.">${st.stoBusy?'Restoring…':st.stoAsk?'Pick the file: this replaces everything here':'From a file…'}</button>`)}
      ${st.stoMsg?`<p class="hint" role="status">${st.stoMsg}</p>`:''}
      <p class="hint">Move to another address or computer: save a file here, then Restore it there. The key and token are left out unless ticked.</p></div>`;
}
async function stoSave(){ // Back up everything: the file downloads as fretmap-backup-<date>.fretmap
  st.stoMsg='Gathering everything…'; setRender();
  try{ const parts=await stoDump(!!st.stoSec), b=new Blob(parts,{type:'application/octet-stream'}), a=document.createElement('a');
    a.href=URL.createObjectURL(b); a.download=`fretmap-backup-${new Date().toISOString().slice(0,10)}.fretmap`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    st.stoMsg=`Saved ${b.size>=1048576?(b.size/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b.size/1024))+" KB"}${st.stoSec?', with the key and token':''}. Keep it somewhere safe${st.stoSec?': it holds your API key':''}.`; }
  catch(e){ st.stoMsg=`Couldn’t back up: ${esc(e.message)}`; }
  setRender();
}
function stoPick(){ // a fresh file box each time: Settings re-renders right after the click, which would take a box in the page away (and its choice with it)
  const i=document.createElement('input'); i.type='file'; i.accept='.fretmap';
  i.addEventListener('change',()=>{ const f=i.files&&i.files[0]; if(f) stoLoad(f); },{once:true}); i.click();
}
function stoLoadMsg(p){ // "Restoring books… 45.1 MB of 73.9 MB (item 150 of 204)" and a bar
  const pct=p.size?Math.min(100,p.done/p.size*100):0;
  return `Restoring ${esc(p.what)}… ${stoMB(p.done)} of ${stoMB(p.size)} (item ${Math.min(p.i+1,p.n)} of ${p.n}). Keep this page open.<span class="sbar"><i style="width:${pct.toFixed(1)}%"></i></span>`;
}
function stoDoneMsg(r){ const c=r.counts, k=(n,one,many)=>n?`${n} ${n===1?one:many}`:'', parts=[];
  parts.push(k(c['Guitar Pro files']||0,'song file','song files'),k(c.takes||0,'take','takes'),k(c.books||0,'book','books'),k(c['study notes']||0,'study notes file','study notes files'));
  for(let i=parts.length-1;i>=0;i--) if(!parts[i]) parts.splice(i,1);
  if(c.settings) parts.push('your settings, practice log and tutor history');
  return `Restored ${parts.join(', ')}${c.key?', the tutor’s API key':''}${c.token?', the GitHub token':''} (${stoMB(r.size)}, backed up ${new Date(r.at).toLocaleString()}). Starting again…`;
}
async function stoLoad(f){ // Restore: everything this address keeps becomes the file's, then fretmap starts again with it
  if(st.stoBusy) return; st.stoBusy=true; st.stoMsg=`Reading ${esc(f.name||'the file')} (${stoMB(f.size||0)})…`; setRender();
  let last=0;
  try{ const r=await stoRestore(f,p=>{ st.stoMsg=stoLoadMsg(p); const t=Date.now(); if(t-last>150){ last=t; setRender(); } });
    st.stoMsg=stoDoneMsg(r); setRender();
    setTimeout(()=>(window.__fretStoreReload||(()=>location.reload()))(),1500); }
  catch(e){ st.stoBusy=false; st.stoMsg=e.partway?`Restore stopped partway: ${esc(e.message)}. Some of what was here is already replaced, so restore the file again.`
    :`Couldn’t restore: ${esc(e.message)}. Nothing here was changed.`; setRender(); }
}
