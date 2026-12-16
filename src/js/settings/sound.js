// ---- Sound and backing
function setSoundHTML(){
  const nud=Object.entries(saved.gpSync||{}).filter(([,S])=>S&&((+S.off||0)||Object.values(S.from||{}).some(v=>+v)));
  const nm=k=>{const sid=gpSongOf(k), sk=sid&&LOG.skills[sid]; return sk?sk.name:k;};
  const ms=v=>`${v>0?'+':''}${v} ms`;
  return `<div class="scard">
    ${setRow('Sound',setSw('sound',saved.sound,'Sound'),setTag('Also the speaker in the top bar'))}
    ${setRow('Click',setSw('dtog',D.click,'Click','click'),setTag('Also in Drill ⚙'))}
    ${setRow('Play the notes',setSw('dtog',D.notes,'Play the notes','notes'),setTag('Also in Drill ⚙'))}
    ${setRow('Others',`${setSw('back',saved.gpBack,'Others: the file’s other tracks')}<input type="range" id="setBackVol" min="0" max="100" step="5" value="${gpBackVol()}" aria-label="Others’ volume" data-tip="How loud the file’s other tracks are.">`,setTag('Also on the highway'))}
    ${setRow('Spotlight',`<input type="range" id="setSpot" min="0" max="100" step="5" value="${gpSpot()}" aria-label="Spotlight on your track" data-tip="To the right, the other tracks get softer and duller.">`,setTag('Also on the highway'))}
    ${setRow('Play along nudges',nud.length?`<ul class="slist">${nud.map(([k,S])=>{const n=Object.values(S.from||{}).filter(v=>+v).length; return `<li><b>${esc(nm(k))}</b><span class="hint">${[S.off?`whole song ${ms(S.off)}`:'',n?`${n} section nudge${n>1?'s':''}`:''].filter(Boolean).join(' · ')}</span><button class="btn sm" data-sa="nudx" data-v="${esc(k)}" data-tip="Clear this file’s nudges.">Clear</button></li>`;}).join('')}</ul>`:'<span class="hint">None. Set them in Play along on the highway.</span>')}
    <p class="hint">Drill ⚙ keeps the rest: notes per beat, strumming each bar, start and end on, while playing, tempo ramp.</p></div>`;
}
// ---- Tutor: the tutor's own settings form, handled by its own click handler (tuClick)
function setTutorHTML(){ return `<div class="scard stutor">${tuSetHTML()}</div>`; }
