    <div class="scard"><h3>Kept in this browser</h3>
      ${setRow('Guitar Pro files',`<span class="sval">${st.gpFiles?F.length?`${F.length} file${F.length===1?'':'s'}, ${mb(F.reduce((a,f)=>a+(f.size||0),0))}`:'None':'…'}</span><button class="btn sm" data-sa="gpfiles" data-tip="Open the stored files on the Songs tab.">Manage in Songs</button>`)}
      ${setRow('Takes',`<span class="sbar"><i style="width:${Math.min(100,LS.used/cap*100).toFixed(1)}%"></i></span><span class="sval">${LS.used?mb(LS.used):'None'} of ${(cap/1073741824).toFixed(cap%1073741824?1:0)} GB</span>`)}
      <p class="hint">Takes, Guitar Pro files and the tutor’s key, history and log stay in this browser: never in Gist sync or a backup.</p></div>`;
}
// ---- Display
function setDisplayHTML(){
  return `<div class="scard">
    ${setRow('Layout',setSeg('layout',[['auto','Automatic','From the window’s shape.'],['wide','Desktop'],['compact','Phone']],saved.layout,'Layout'),setTag('Also the top bar’s layout button'))}
    ${setRow('Highway dots show',setSeg('gplab',[['key','Degrees'],['notes','Notes'],['fret','Frets']],gpLab(),'Highway dots show'),setTag('Also in the song header'))}
