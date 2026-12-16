// ---- Sync and storage
function setDataHTML(){
  if(st.gpFiles===undefined) gpFilesLoad().then(()=>{ if(st.setOn&&setSec()==='data') setRender(); });
  const F=st.gpFiles||[], mb=x=>x>=1048576?`${(x/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(x/1024))} KB`, cap=(saved.lsCap||LS_CAP_MB)*1048576;
  return `<div class="scard"><h3>Gist sync and backup</h3>${syncHTML()}</div>
    <div class="scard"><h3>Kept in this browser</h3>
      ${setRow('Guitar Pro files',`<span class="sval">${st.gpFiles?F.length?`${F.length} file${F.length===1?'':'s'}, ${mb(F.reduce((a,f)=>a+(f.size||0),0))}`:'None':'…'}</span><button class="btn sm" data-sa="gpfiles" data-tip="Open the stored files on the Songs tab.">Manage in Songs</button>`)}
      ${setRow('Takes',`<span class="sbar"><i style="width:${Math.min(100,LS.used/cap*100).toFixed(1)}%"></i></span><span class="sval">${LS.used?mb(LS.used):'None'} of ${(cap/1073741824).toFixed(cap%1073741824?1:0)} GB</span>`)}
      <p class="hint">Takes, Guitar Pro files and the tutor’s key, history and log stay in this browser: never in Gist sync or a backup.</p></div>`;
}
