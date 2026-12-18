// ---- the column
function tuPropHTML(){
  const p=st.tu.prop, ed=st.tu.edit;
  const items=p.items.map((it,i)=>{const E=exOf(it.ex), s=it.set, lp=it.ex==='gploop'||it.ex==='tab', grp=it.kind&&(!i||p.items[i-1].kind!==it.kind)?`<div class="tu-grp">${esc(TU_KIND[it.kind])}</div>`:'';
    const step=(act,v,tip)=>`<button class="icon sm" data-tu="${act}" data-i="${i}" data-v="${v}" aria-label="${tip}" data-tip="${tip}.">${v<0?'−':'+'}</button>`;
    const adj=!ed?'':lp?`<span class="tu-adj">Start ${step('from',-5,'Start 5% slower')}<b>${s.from}%</b>${step('from',5,'Start 5% faster')} Up to ${step('to',-5,'Stop 5% lower')}<b>${s.to}%</b>${step('to',5,'Go 5% higher')}</span>`
      :`<span class="tu-adj">Goal ${step('goal',-5,'Lower the goal by 5 bpm')}<b>${fillSet(it.ex,s).goal} bpm</b>${step('goal',5,'Raise the goal by 5 bpm')}</span>`;
    return `${grp}<div class="tu-item"><div class="tu-ih"><span class="tu-n">${i+1}</span><b>${esc(E?E.name:it.ex)}</b>${ed?`<button class="icon sm" data-tu="rm" data-i="${i}" aria-label="Remove" data-tip="Remove this exercise from the session.">✕</button>`:''}</div>
      <span class="sumc">${tuChips(it).map(c=>`<span class="chip sm">${esc(c)}</span>`).join('')}</span>${(()=>{const t=lp?'':tuStrumText(fillSet(it.ex,s)); return t?`<p class="hint tu-strum">${esc(t)}</p>`:'';})()}${it.ex==='tab'?`<pre class="tu-tab" aria-label="The tab">${esc(tabAscii(s.tab))}</pre>`:''}${adj}<p class="hint">${tuText(it.why)}</p>${it.focus?`<p class="tu-tip"><b>Focus:</b> ${tuText(it.focus)}</p>`:''}${it.moveOn?`<p class="tu-tip"><b>Move on when:</b> ${tuText(it.moveOn)}</p>`:''}</div>`;}).join('');
  return `<div class="tu-prop"><div class="tu-ph"><b>${esc(p.P.name)}</b><small>${p.items.length} exercise${p.items.length===1?'':'s'}${p.P.minutes?` · about ${+p.P.minutes} min`:''}</small></div>
    <p class="hint tu-for" data-tip="The song this session is filed under in Exercises.">${p.song?`For <b>${esc(tuSongName(p.song))}</b>${p.songKey?`, in ${esc(tuKeyLabel(p.songKey))}`:''}${tuSongOpen()&&tuSongOpen()!==p.song?` <span class="tu-forx">(not ${esc(tuSongName(tuSongOpen()))}, the song open)</span>`:''}`:'Not filed under a song'}</p>${p.warn?`<p class="hint tu-warn">⚠ ${esc(p.warn)}</p>`:''}
    ${p.P.how_to_use?`<p class="tu-how"><b>How to use it:</b> ${tuText(p.P.how_to_use)}</p>`:''}<span class="tu-ok">✓ fretmap checked it: ${p.checks.length} check${p.checks.length===1?'':'s'} pass</span>${items}
    <details class="tu-checks"><summary>What fretmap checked</summary><ul>${p.checks.map(c=>`<li>${c}</li>`).join('')}</ul></details>
    <div class="tu-acts">${ed?'<button class="btn primary" data-tu="edok" data-tip="Done changing the session.">Done</button>'
      :`<button class="btn primary" data-tu="accept" data-tip="Save this as a practice session in Exercises and start its first exercise.">Accept</button><button class="btn" data-tu="edit" data-tip="Remove exercises or change their goals before you accept.">Edit</button><button class="btn" data-tu="no" data-tip="Don’t save it. Nothing changes.">Not now</button>`}</div></div>`;
}
