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
      ${setRow('Restore',`<button class="btn" data-sa="storest" data-tip="Replaces everything this address keeps with a backup file’s.">${st.stoAsk?'Pick the file: this replaces everything here':'From a file…'}</button><input type="file" id="stoFile" accept=".fretmap" hidden>`)}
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
async function stoLoad(f){ // Restore: everything this address keeps becomes the file's, then fretmap starts again with it
  st.stoMsg='Restoring…'; setRender();
  try{ const buf=f.arrayBuffer?await f.arrayBuffer():await new Response(f).arrayBuffer(), r=await stoRestore(buf);
    st.stoMsg=`Restored ${r.keys} settings and ${r.recs} stored items from ${new Date(r.at).toLocaleString()}. Starting again…`; setRender();
    setTimeout(()=>(window.__fretStoreReload||(()=>location.reload()))(),600); }
  catch(e){ st.stoMsg=`Couldn’t restore: ${esc(e.message)}`; setRender(); }
}
