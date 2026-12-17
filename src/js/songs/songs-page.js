function songsPage(){
  const list=songSteps();
  if(st.song&&!(LOG.skills[st.song]&&!LOG.skills[st.song].gone)) st.song=null;
  if(!st.song&&!st.newSong&&list.length) st.song=list[0].id;
  if(st.gpFiles===undefined) gpFilesLoad();
  const pane=st.songPane==='imp'&&st.imp?gpImpHTML():st.songPane==='files'?gpFilesHTML():st.newSong||!st.song?newSongHTML():songEditor(st.song);
  const nf=(st.gpFiles||[]).length;
  return `<div class="songs${st.gpDrop?' drop-on':''}"><nav class="songlist sl2" aria-label="Your songs">
    <input type="search" class="sl-find" id="slFind" placeholder="Find a song (${list.length})" value="${esc(st.songQ||'')}" aria-label="Find a song" autocomplete="off">
    <div class="sl-wrap"><table class="sl-t"><thead><tr><th>Song</th><th class="c-a">Artist</th><th>Key</th><th class="c-b n">bpm</th><th>File</th></tr></thead><tbody id="slRows">${songRows(list)}</tbody></table></div>
    <div class="sl-acts"><button class="chip" data-act="songform" aria-pressed="${!!(st.newSong&&!st.songPane||!list.length)}">+ Add a song</button><button class="chip" data-act="gpadd" data-tip="Pick one or many Guitar Pro files (.gp3, .gp4, .gp5, .gpx or .gp). Each becomes a song, filled in from the file; the files are kept in this browser, never uploaded."><b>+ Add Guitar Pro files…</b></button>${nf?`<button class="chip" data-act="gpfiles" aria-pressed="${st.songPane==='files'}">Files (${nf})</button>`:''}</div>
    <p class="hint">or drop Guitar Pro files on this tab</p></nav>
    <div class="song-ed">${pane}</div></div>`;
}
function songRows(list){ // a line per song, by title; the search matches title or artist
  const q=(st.songQ||'').trim().toLowerCase(), short=sk=>songKey(sk).replace(' major','').replace(' minor','m');
  const rows=list.slice().sort((a,b)=>a.s.name.localeCompare(b.s.name)).filter(({s})=>!q||`${s.name} ${s.artist||''}`.toLowerCase().includes(q));
  return rows.map(({id,s})=>`<tr class="${id===st.song&&!st.newSong&&!st.songPane?'on':''}${st.gpNew&&st.gpNew.has(id)?' new':''}"><td><button class="sl-b" data-act="songopen" data-id="${esc(id)}" title="${esc(s.name)}">${esc(s.name)}</button></td><td class="c-a m">${esc(s.artist||'')}</td><td${s.gp&&s.gp.kd&&s.keyBy!=='you'?` data-tip="${esc('Worked out from the file: '+keySay(kdK(s.gp.kd)))}"`:''}>${esc(short(s))}${s.gp&&s.gp.kd&&s.keyBy!=='you'&&s.gp.kd.conf==='not sure'?' ?':''}</td><td class="c-b n">${s.tempo||''}</td><td>${s.gp?'<span class="gpb" data-tip="Has a Guitar Pro file">GP</span>':''}</td></tr>`).join('')
    ||`<tr><td colspan="5" class="m">${list.length?'No song matches.':'No songs yet.'}</td></tr>`;
}
function syncHTML(){
  const backup=`<p class="st-lab">Backup</p>
    <div class="actions"><button class="btn" data-act="lgexport">Export file</button><button class="btn" data-act="lgimport">Import file</button></div>
    <input type="file" id="lgFile" accept="application/json,.json" hidden>
    ${st.importMsg?`<p class="hint">${st.importMsg}</p>`:''}`;
  if(!token()) return `<p class="lg-sum">Your log lives in this browser. To share it between your PC and your phone, Fretmap can keep a copy in a private gist on your GitHub account.</p>
    <ol class="lg-steps"><li><a href="https://github.com/settings/tokens/new?scopes=gist&amp;description=Fretmap%20practice%20log" target="_blank" rel="noopener" data-tip="Opens GitHub's new token page with only the gist permission ticked.">Create a GitHub token</a> with only <b>gist</b> ticked, and pick how long it lasts.</li>
      <li>Paste it below and save. Do the same once on each device.</li></ol>
    <div class="drow"><input id="lgToken" type="password" placeholder="Paste the token" aria-label="GitHub token" autocomplete="off"><button class="btn primary" data-act="lgtoken">Save and sync</button></div>
    <p class="hint">The token stays in this browser and only goes to GitHub.</p>${backup}`;
  const state={working:'Syncing…',ok:`Synced at ${hhmm(sync.at)}.`,err:`<span style="color:var(--bad)">${esc(sync.msg)}</span>`}[sync.state]||'Not synced yet on this visit.';
  return `<p class="lg-sum">${state}${LOG.gist?` Your log is in <a href="https://gist.github.com/${esc(LOG.gist.id)}" target="_blank" rel="noopener" data-tip="Your private gist on GitHub">this private gist</a>.`:''}</p>
    <p class="hint">Fretmap syncs when it opens, a few seconds after each run, and when you switch away from it.</p>
    <div class="actions"><button class="btn primary" data-act="lgsync"${sync.busy?' disabled':''}>Sync now</button><button class="btn" data-act="lgforget">Forget token</button></div>${backup}`;
}
const dTally=()=>{const e=lg.cur; if(!e) return ''; const n=e.passes||0; return `<b>${n} pass${n===1?'':'es'}</b> · <span class="rtime">${minSec(Math.max(0,(now()-e.t0)/1000))}</span>`;}; // Drill's run so far, while it plays (the highway shows its stretch the same way)
const cleanChip=()=>canClean()?resultHTML({grade:gradeOf(lg.last),passes:lg.last.passes,secs:lg.last.secs,act:'grade',id:'runres',sug:lsSugD(),note:lg.last.note,nk:'run',tip:v=>v==='clean'?`That run was ${term('clean','clean')}: logged clean at ${lg.last.bpm[1]} bpm. An exercise’s chip gets a ✓ when a run of it is clean at the goal tempo. Shortcut: C.`:v==='mostly'?'Nearly clean: a slip or two. Logged, not counted as clean.':'Not clean yet. Logged, not counted as clean.'}):'';
const RAMPS=[[0,'Off'],[2,'+2 bpm a pass'],[4,'+4 bpm a pass'],[8,'+8 bpm a pass']];
function renderSheet(){
  // what you play: the chord chips for scale lines, or one tile per bar for a progression or song
  const el=sheetEl, show=st.mode==='drill'&&!picking()&&!gpView();
  el.hidden=!show; if(!show){el.innerHTML=''; return;}
  // the builder above picks the chords, how to play each and the pattern; this says what's playing
  if(D.line!=='prog'){
    if(wide){const sn=songNote(); el.hidden=!sn; el.innerHTML=sn; return;} // the chord card below says the rest
    el.innerHTML=`${songNote()}
      <div class="sh-head"><b class="sh-name">${cur.chord.name}</b><span>${cur.chord.roman?cur.chord.roman+' in ':'Over '}${keyName()} ${F.fam==='chrom'?'':esc(modeName())}</span></div>
      ${dotsFold()}`;
    return;
  }
  if(!cur.prog){el.innerHTML=`<p class="hint">Progressions are built from the chords of a 7-note scale. Pick a mode of Major, Harmonic minor, or Melodic minor in the focus settings.</p>`; return;}
  const S=songProg(D.prog), sk=S&&LOG.skills[D.prog], n=cur.nbars;
  const sub=S?`${sk.artist?esc(sk.artist)+' · ':''}${S.part?esc(S.part)+' · ':''}${n} bar${n>1?'s':''}`:`${progRomans(D.prog).join(' ')} · ${n} bar${n>1?'s':''}`;
  const part=p=>p.to-p.from<1?` <span class="bt">${beatsText(p.to-p.from)}</span>`:'';
  const tri=D.plan==='triads', tnm=p=>tri&&p.voicing&&p.voicing.tri?triName(p.ch):p.ch.name;
  const tx=p=>tri&&p.voicing&&p.voicing.tri?`<small class="ct-inv">${INV_NAME[p.voicing.tri.inv]}${p.voicing.tri.shape?`<br>in ${esc(triName(p.ch))}’s ${p.voicing.tri.shape} shape`:''}</small>`:'';
  const tiles=cur.prog.map((p,i)=>`<button class="bar${p.voicing&&p.voicing.own?' own':''}${p.to-p.from<1?' split'+(p.from>0?' cont':''):''}${wide?' ctile':''}" data-pci="${i}" aria-pressed="${i===cur.pci}">${wide
    ?ctileHTML(p.ch,tnm(p),p.voicing?p.voicing.frets:null,p.ch.roman+part(p),p.voicing?tx(p):'<small class="ct-out">Picked: no shape fits here</small>')+(p.from===0?`<span class="bar-ed" data-cpedit="${p.bar}" role="button" aria-label="Edit bar ${p.bar+1}">Edit</span>`:'')
    :`<span class="nm">${esc(tnm(p))}</span><span class="rn">${p.ch.roman}${part(p)}</span><span class="fr${p.voicing&&p.voicing.frets.some(x=>x>9)?' long':''}">${p.voicing?fretText(p.voicing.frets):'picked'}</span>`}</button>`).join('');
  const missing=[...new Set(cur.prog.filter(p=>!p.voicing).map(p=>p.ch.name))];
  const and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'', nm=l=>and(l.map(iv=>noteName((cur.key+iv)%12)));
  const B=cur.borrow, fo=`${keyName()} ${esc(modeName()).replace(/^[A-Z](?=[a-z]+ (pentatonic|blues))/,c=>c.toLowerCase())}`;
  const borrow=[B?`Borrowed from ${B.name}: ${B.out.length?`these chords use ${nm(B.out)}${B.was.length?` where ${fo} has ${nm(B.was)}`:`, which ${fo} doesn’t have`}, so `:''}the neck shows ${B.name}'s notes.`:'',
    cur.cnote,B||cur.cnote?'Dashed dots are outside your focus.':''].filter(Boolean).join(' ');
  const notes=[borrow,missing.length&&D.plan!=='arp'&&!isLinePlan(D.plan)?`No voicing of ${missing.map(esc).join(', ')} fits this box, so ${missing.length===1?'it is':'they are'} picked instead.`:'',
    cur.chords.length!==7&&!S&&!mineProg(D.prog)&&!PROG_FIX[D.prog]?`${esc(modeName())} has too few notes to build these chords, so they come from ${keyName()} ${FAMS.major.modes[TO_DIATONIC[F.fam][F.mode]||0][0]}, the nearest 7-note mode${F.fam==='blues'?' (the blue note sits outside it)':''}.`:''].filter(Boolean).join(' ');
  const title=`<b class="sh-title sh-static">${S?esc(S.name):D.prog==='one'?`${esc(cur.prog[0].ch.name)}, one chord`:esc(progName(D.prog))}</b>`;
  if(S&&wide){el.innerHTML=`${songNote()}${songChartHTML(S)}${notes?`<p class="hint">${notes}</p>`:''}<div id="fkey">${fingOn()?fingKey():''}</div>`; scFit(); return;}
  el.innerHTML=`${songNote()}${tri?triCardsHTML():''}
    <div class="sh-top">${title}<span class="sh-sub">${sub}</span><span class="sh-no" id="barNo">bar ${cur.prog[cur.pci].bar+1} of ${n}</span></div>
    <div class="sh-bars" role="group" aria-label="Bars, one chord each">${tiles}</div>
    ${mineProg(D.prog)?mineEditBar(D.prog,'drill'):`<div class="sh-edit"><button class="chip" data-act="cpedit" data-tip="Change any bar's chord and where it sits on the neck, in a pop-up. Use it to save it as your own.">✎ Edit progression</button><span class="hint">Editing makes it your own, starting from ${S?esc(S.name):D.prog==='one'?esc(cur.prog[0].ch.name):esc(progName(D.prog))}.</span></div>`}
    ${notes?`<p class="hint">${notes}</p>`:''}
    <div id="fkey">${fingOn()?fingKey():''}</div>`;
}
function triNowHTML(){ // triads: the one playing and the one next, with its inversion and frets
  const now=cur.prog[cur.pci], nx=nextProg();
  const card=(lab,p,cls)=>p&&p.voicing&&p.voicing.tri?`<div class="sc-card${cls}"><small>${lab}</small><b>${esc(triName(p.ch))}<i>${esc(bareRoman(p.ch.roman))}</i></b><span>${INV_NAME[p.voicing.tri.inv]}</span><code>${fretText(p.voicing.frets)}</code></div>`:'';
  return card('Now',now,' now')+card('Next',nx,'');
}
function triCardsHTML(){
  // triads: what each inversion choice means, the triad now and next, and whether one box holds them all
  const T=cur.prog.filter(p=>p.voicing&&p.voicing.tri), all=!cur.whole&&T.length===cur.prog.length&&T.every(p=>triadInBox(p.voicing,cur.lo,cur.hi));
  const rows=TINV.map(([v,l])=>`<dt${v===D.tinv?' class="on"':''}>${l}</dt><dd${v===D.tinv?' class="on"':''}>${{root:'R on the lowest string','1st':'3 on the lowest string','2nd':'5 on the lowest string',turn:'Root, 1st, 2nd, up the neck',close:'Nearest triad to the last chord'}[v]}</dd>`).join('');
  return `<div class="tri-inv"><span class="seglab">Inversion choices</span><dl>${rows}</dl></div>
    ${wide?`<div class="sc-now tri-now" id="triNow">${triNowHTML()}</div>`:''}
    ${all?`<p class="hint">All ${T.length===1?'of it fits':`${T.length} fit`} inside the ${esc(cur.posLabel.replace(/, frets.*$/,''))} box.</p>`:''}`;
}
function songChartHTML(S){
  // a song on a desktop: a compact chart, four bars a line, with the chord now and the one next
  const n=cur.nbars, now=cur.prog[cur.pci], partName=S.part||(()=>{const sk=LOG.skills[S.id], P=songParts(sk); return now.part>=0&&P[now.part]?P[now.part].name:'';})();
  const bars=[]; for(let b=0;b<n;b++) bars.push(cur.prog.map((p,i)=>({p,i})).filter(x=>x.p.bar===b));
  // each chord takes the share of the bar it lasts; scFit picks 4, 2 or 1 bars a line so every name shows in full
  const cells=bars.map((L,b)=>`<button class="sc-bar${b===now.bar?' on':''}" data-pci="${L[0].i}" aria-pressed="${b===now.bar}" aria-label="Bar ${b+1}: ${L.map(x=>esc(x.p.ch.name)).join(', ')}"><small aria-hidden="true">${b+1}</small><span class="sc-slots">${L.map(x=>`<span class="sc-s${x.i===cur.pci?' now':''}" data-i="${x.i}" style="flex:${Math.round(((x.p.to??1)-(x.p.from??0))*1000)/1000} 1 0"><b>${esc(x.p.ch.name)}</b><i>${esc(x.p.ch.roman)}</i></span>`).join('')}</span></button>`).join('');
  const nx=nextProg(), card=(lab,p,cls)=>p?`<div class="sc-card${cls}"><small>${lab}</small><b>${esc(p.ch.name)}<i>${esc(p.ch.roman)}</i></b><code>${p.voicing?fretText(p.voicing.frets):'picked'}</code></div>`:'';
  return `<div class="sh-top"><b class="sh-title sh-static">${esc(S.name)}</b>${partName?`<span class="sh-sub">· ${esc(partName)}</span>`:''}<span class="sh-no" id="barNo">bar ${now.bar+1} of ${n}</span></div>
    <div class="sc-chart c4" role="group" aria-label="Bars">${cells}</div>
    <div class="sc-now">${card('Now',now,' now')}${card('Next',nx,'')}</div>
    <div class="sh-edit"><button class="chip" data-act="songedit" data-tip="Change the chords, bars and voicings in a pop-up. They save to the song.">✎ Edit song chords</button><button class="chip" data-act="songexplore" data-id="${esc(S.id)}" data-tip="See what each chord does in the key, and what to play over it, in Explore.">Explain in Explore</button></div>`;
}
function scFit(){ // the song chart: the most bars a line (4, 2 or 1) that shows every bar's chord names in full; at 1, a bar too wide wraps
  const c=document.querySelector('.sc-chart'); if(!c) return;
  c.classList.add('fit'); let n=4;
  for(n of [4,2,1]){ c.style.setProperty('--scc',n); c.classList.remove('c4','c2','c1'); c.classList.add('c'+n);
    if([...c.querySelectorAll('.sc-slots')].every(e=>{const L=e.lastElementChild; return !L||L.getBoundingClientRect().right<=e.getBoundingClientRect().right+.5;})) break; }
  c.classList.remove('fit'); if(scRO&&!c._ro){c._ro=1; scRO.observe(c);}
}
var scRO=window.ResizeObserver?new ResizeObserver(E=>E.forEach(e=>{const c=e.target, w=Math.round(e.contentRect.width); if(c._w!==w){c._w=w; scFit();}})):null; // refit when the column's width changes
function strumOwnerHTML(){
  // where the live pattern is saved: the song, or the part being practiced; a part can take its own pattern here
  const id=songNow(); if(!id) return '';
  const S=songProg(id), k=songPart(id), sk=LOG.skills[id], key=strumKey();
  const own=k>=0?`<button class="chip tog" data-act="spown" aria-pressed="${key!==id}">Own pattern for ${esc(S.part)}</button>`:'';
  const others=k<0&&sk.parts?sk.parts.filter(p=>p.strum).map(p=>esc(p.name)):[];
  return `${own}<span class="saved-with" data-tip="Changes to the strum pattern are kept here, and used whenever you practice it.">Saved with ${key!==id?esc(S.part):esc(S.name)}${others.length?`. ${others.join(' and ')} ${others.length>1?'have their':'has its'} own`:''}</span>`;
}
function beatsText(f){const b=Math.round(f*4*1000)/1000; return Number.isInteger(b)?`${b} beat${b===1?'':'s'}`:`${b} beats`;}
const BG_HOW={
  boom:`<b>Boom-chuck.</b> Pick the chord's root on beat 1 and its 5th on beat 3 (the 3rd when the shape can't reach a 5th on a bass string), and strum just the treble strings on 2 and 4, all with downstrokes. In the bar before a new chord, the bass walks to that chord's root on beats 3 and 4.`,
  roll:`<b>Crosspicking.</b> Roll across the top three strings of each shape, low to high, in 8ths: two rolls of three and one of two fill the bar. Keep the pick strict: down on every beat, up on every and.`,
  thumb:`<b>Travis picking.</b> The thumb (p) alternates the root and the 5th on every beat (the 3rd when the shape can't reach a 5th on a bass string). The index finger (i) picks the G string and the middle finger (m) the B string, on the ands.`};
const stepCardLeft=()=>wide&&st.mode==='drill'&&D.line==='prog'&&!!cur.prog&&(D.plan==='triads'?D.tplay==='pattern':strums(D)&&D.sbg!=='boom')&&!st.edit&&!songNow(); // a song's chart takes the column, so its steps stay under the neck
function strumCard(){
  const pk=picks(D)&&D.pick!=='arp'?BG_HOW[D.pick]:'', boom=strums(D)&&D.sbg==='boom';
  const how=list=>`<div class="strum-card"><p class="hint">${list.filter(Boolean).join(' ')} The tab shows the ${D.pick==='thumb'&&pk?'finger':'pick stroke'} for each ${D.plan==='mix'?'boom-chuck ':''}note.</p></div>`;
  const run=D.plan==='mix'?'<b>Then a scale run.</b> The next bar steps through the scale from the chord’s root to a note of the next chord, so the run leads into the change.':'';
  const bm=D.plan==='both'?BG_HOW.boom.replace(/ In the bar before.*$/,' The bass doesn’t walk here, since the next bar picks the same chord.')
    :D.plan==='mix'?BG_HOW.boom.replace(/ In the bar before.*$/,' The bass doesn’t walk here, since a scale run leads into the next chord instead.'):BG_HOW.boom;
  if(boom||D.plan==='arp'&&pk) return how([boom?bm:'',D.plan==='both'?(pk||`<b>Then pick.</b> The next bar ${term('arpeggio','picks')} the same shape one string at a time.`):D.plan==='mix'?run:pk]);
  if(D.plan==='triads'&&D.tplay!=='pattern') return `<div class="strum-card"><p class="hint">${D.tplay==='pick'?'Each triad is picked one string at a time, low to high and back.':'Each triad is strummed once, on beat 1, and rings for the bar.'} Change it with Each triad in the practice bar.</p></div>`;
  if(D.plan==='arp') return `<div class="strum-card"><p class="hint">Each chord is ${term('arpeggio','picked')} one string at a time, so there is no strum pattern. Pick <b>Strum</b> in the Play row to strum.</p></div>`;
  if(isLinePlan(D.plan)){const S=songProg(D.prog), what=S?esc(S.name)+'’s chords':`${cur.prog.map(p=>esc(p.ch.name)).join(' ')}`;
    return `<div class="strum-card"><p class="hint">${D.plan==='tones'?`${{arp:'Each bar plays the notes of its chord one at a time',enclose:'Each bar circles the notes of its chord, stepping in from the scale note above and the one below',walk:'Each bar makes up a line that lands on a note of its chord on every beat'}[D.pattern]||'Each bar plays the notes of its chord'}, over ${what}. After the first bar, each chord starts on its note closest to where you are. Solid dots are the chord playing now.`
      :D.over==='restart'?`Each chord starts ${patLabel(D.pattern).toLowerCase()} again from its own root, over ${what}. The last bar steps home to ${keyName()}.`
      :`One pass of ${patLabel(D.pattern).toLowerCase()}, ${keyName()} to ${keyName()}, while ${what} go round underneath. Each pass picks the chords up where the last one stopped.`}${TECH[D.tech]?` The tab shows ${D.tech==='altpick'?'each pick stroke':'each hammer-on (h) and pull-off (p)'}.`:''}</p></div>`;}
  // the pattern is picked in the Strum row; the card shows its steps, and clicking a step makes it your own
  const P=curPat();
  return `<div class="strum-card"><div class="row sc-top"><span class="seglab">Strum</span><b class="scname" id="scname">${R.pat==='custom'?'Your pattern':esc(P.name)}</b>${R.pat==='custom'?seg('Grid','rres',[['8','8ths'],['16','16ths']],String(P.res)):''}${strumOwnerHTML()}</div>
    <div class="rgrid r${P.res}" id="rgrid" style="--n:${P.res}">${rgridHTML(P)}</div><p class="hint">Click a step to change it, or the small arrow under it to make it a downstroke or an upstroke.${pk||run?' '+(pk||run):''}</p></div>`;
}
const subUsed=()=>!(D.line==='prog'&&cur.prog)||isLinePlan(D.plan)||D.plan==='mix'||picks(D)&&D.pick==='arp'||D.plan==='triads'&&D.tplay==='pick'; // notes a beat matters: a line, a run or a picked chord
const SUB_FACE={1:'Quarters',2:'8ths',3:'Triplets',4:'16ths'};
function pbarHTML(){
  // everything you touch while practicing, in one bar; on a desktop it also holds the feel and the notes a beat, pinned under the column
  const xtra=wide?`${seg('Feel','feel',[['straight','Straight'],['shuffle','Shuffle']],R.swing?'shuffle':'straight')}
    ${D.plan==='triads'&&D.line==='prog'?`<label class="segw"><span class="seglab">Each triad</span><select data-set="tplay" aria-label="Each triad">${TPLAY.map(([k,l])=>`<option value="${k}"${k===D.tplay?' selected':''}>${l}</option>`).join('')}</select></label>`:''}
    ${subUsed()?`<label class="segw"><span class="seglab">Notes a beat</span><select data-set="sub" aria-label="Notes a beat">${SUBS.map(([k])=>`<option value="${k}"${k===D.sub?' selected':''}>${SUB_FACE[k]}</option>`).join('')}</select></label>`:''}`:'';
  return `<div class="pbar${wide?' pin':''}" id="pbar">${transportHTML()}
    <button class="btn primary play" data-act="play">${st.playing?'❚❚ Pause':st.paused?'▶ Resume':'▶ Play'}</button>
    ${st.paused?'<button class="icon" data-act="restart" aria-label="Restart from the top">⏮</button>':''}
    ${xtra}<span class="pcount" id="pcount"></span>${st.playing&&lg.cur?`<span class="result"><span class="rtally" id="dtally">${dTally()}</span></span>`:''}${cleanChip()}${lsBarHTML()}${wide?'<span class="sp"></span>':''}${timerHTML()}
    ${wide?'':'<button class="icon gear" data-act="sheet" aria-label="Drill settings" aria-haspopup="dialog">⚙</button>'}</div>`;
}
function updateLive(){
  // the count in the practice bar: the count-in, the strum count with the current step lit, or what to pick
  const el=document.getElementById('pcount'); if(!el) return;
  if(st.mode==='drill'&&gpView()) return gpMarkBars();
  const n=st.playing&&st.idx>=0?st.seq[st.idx]:null;
  if(st.playing&&st.count){el.innerHTML=`Count-in <b class="on">${st.count}</b>`; return;}
  if(D.line!=='prog'||!cur.prog){el.innerHTML=''; return;}
  if(wide&&songNow()&&n&&n.bar!=null){const b=n.bar-(st.seq[0].bar||0), per=n.n/4; el.innerHTML=`<span class="pc2">Bar ${b+1} of ${cur.nbars}<br>beat <b class="on">${Math.floor(n.k/per)+1}</b></span>`; return;}
  const bg=n?!!n.bg||D.plan==='triads'&&D.tplay==='once':D.plan==='triads'?D.tplay==='once':strums(D)?D.sbg==='boom':D.plan==='arp'&&D.pick!=='arp'; // a bluegrass bar, or a triad strummed once, counts its beats
  if(bg){const L=countLabels(n?n.n:4); el.innerHTML=L.map((l,k)=>n&&k===n.k?`<b class="on">${l}</b>`:l).join(' '); return;}
  if(n&&!n.chord){el.innerHTML=`${isLinePlan(D.plan)?'Over':n.run?'Scale over':'Pick'} <b>${esc(D.plan==='triads'?triName(cur.chord):cur.chord.name)}</b>`; return;}
  if(D.plan==='arp'||isLinePlan(D.plan)||D.plan==='triads'&&D.tplay==='pick'){el.innerHTML=''; return;}
  const P=curPat(), L=countLabels(P.res);
  el.innerHTML=P.steps.split('').map((c,k)=>n&&k===n.k?`<b class="on">${L[k]}</b>`:c==='.'?`<span class="gh">(${L[k]})</span>`:k%(P.res/4)===0?`<b>${L[k]}</b>`:L[k]).join(' ');
}
const lblSeg=label=>seg(label,'lbl',[['key','Key'],['chord','Chord'],['notes','Notes']].concat(chordPlay()?[['fing','Fingers']]:[]),chordPlay()&&saved.fing!==false?'fing':saved.labels==='notes'?'notes':D.ref);
function setsHTML(){
  // Drill settings, grouped by what they change
  if(!st.sheet) return '';
  const prog=D.line==='prog'&&cur.prog;
  const line=(label,ctl)=>`<div class="set"><span>${label}</span>${ctl}</div>`;
  const sw=(act,k,on,label)=>line(label,`<button class="sw" data-act="${act}" data-k="${k}" aria-pressed="${on}" aria-label="${label}"></button>`);
  if(st.mode==='drill'&&gpView()) return `<div class="sets-wrap"><div class="sets" role="dialog" aria-modal="true" aria-label="Drill settings"><div class="sets-top"><b>Drill settings</b><button class="icon" data-act="sheetclose" aria-label="Close settings">✕</button></div><section><h4>What you hear</h4>${sw('tog','click',D.click,'Click')}${sw('tog','notes',D.notes,'Play the notes')}</section></div></div>`;
  const subRow=wide?'':line(prog&&picks(D)?'Picked notes per beat':'Notes per beat',`<select data-set="sub" aria-label="${prog&&picks(D)?'Picked notes per beat':'Notes per beat'}">${opts(SUBS,D.sub)}</select>`); // on a desktop it's on the practice bar
  const play=prog?[ // Add 7ths sits on the Over row
      !wide&&D.plan==='triads'?line('Each triad',`<select data-set="tplay" aria-label="Each triad">${opts(TPLAY,D.tplay)}</select>`):'', // on a desktop it's on the practice bar
      subUsed()?subRow:'']
    :[subRow,sw('tog','pad',D.pad,'Strum the chord each bar'),line('Start and end on',seg('','resolve',[['key','Key root'],['chord','Chord root']],D.resolve))];
  const hear=[sw('tog','click',D.click,'Click'),sw('tog','notes',D.notes,'Play the notes'),prog&&!wide?sw('rtog','swing',R.swing,'Shuffle feel'):''];
  const neck=[wide?'':line('Dot labels',lblSeg('')), wide?'':line('View',viewSeg('')), // on a desktop, Labels and View sit in the toolbar under the neck
    line('While playing',`<select data-set="guide" aria-label="While playing">${opts(GUIDES,D.guide)}</select>`)];
  const fast=[line('Tempo ramp',`<select data-set="ramp" aria-label="Tempo ramp">${opts(RAMPS,D.ramp)}</select>`)];
  const grp=(h,list)=>list.some(Boolean)?`<section><h4>${h}</h4>${list.join('')}</section>`:''; // a group with nothing in it has no heading
  return `<div class="sets-wrap"><div class="sets" role="dialog" aria-modal="true" aria-label="Drill settings">
    <div class="sets-top"><b>Drill settings</b><button class="icon" data-act="sheetclose" aria-label="Close settings">✕</button></div>
    ${grp('What you play',play)}${grp('What you hear',hear)}${grp('What the neck shows',neck)}${grp('Getting faster',fast)}</div></div>`;
}
function renderPanel(){
  const q=st.q;
  if(st.mode==='practice'){panel.innerHTML=exPageHTML(); return;}
  if(st.mode==='songs'){panel.innerHTML=songsPage(); return;}
  if(st.mode==='drill'){
    if(gpView()){panel.innerHTML=gpPanelHTML(); gpMarkBars(); return;} // a Guitar Pro file: its bars and the play bar
    if(picking()){
      panel.innerHTML=`<p class="hint">Scale notes for ${keyName()} ${F.fam==='chrom'?'':modeName()} are shown faintly. Pick a spot near the root to start.</p>
        ${!cur.whole?'<div class="actions"><button class="btn" data-act="keepbox">Keep '+cur.posLabel.split(',')[0]+'</button></div>':''}`;
      return;
    }
    if(wide){ // on a desktop the toolbar sits under the neck: dot labels and settings on the left, tempo and Play on the right
      const tb=`<div class="toolbar"><div class="tl">${lblSeg('Labels')}</div><div class="tr">${viewSeg()}</div></div>`, card=D.line==='prog'&&cur.prog&&!stepCardLeft()?strumCard():'';
      panel.innerHTML=`${tb}${card}${D.line==='prog'&&!cur.prog?'':'<div class="tab" id="tab"></div>'}${pbarHTML()}${setsHTML()}`;
      renderTab(); if(D.line==='prog'&&cur.prog) updateRGrid(); return;
    }
    if(D.line==='prog'&&cur.prog){panel.innerHTML=`${strumCard()}<div class="tab" id="tab"></div>${pbarHTML()}${setsHTML()}`; renderTab(); updateRGrid(); return;}
    panel.innerHTML=`${D.line==='prog'?'':'<div class="tab" id="tab"></div>'}${pbarHTML()}${setsHTML()}`;
    renderTab();
    return;
  }
  if(st.mode==='explore'&&exSong()){panel.innerHTML=exploreSongHTML(exSong()); return;}
  if(st.mode==='explore'){
    // one toolbar under the neck: how the neck looks on the left, what a click does on the right; then the degrees shown
    panel.innerHTML=`<div class="toolbar xtool"><div class="tl">${seg('Show','show',[['all','Whole scale'],['chord','Chord tones']],showChord()?'chord':'all')}
      <span class="swl">Only heard notes<button class="sw sm" data-act="xheard" aria-pressed="${!!saved.xHeard}" aria-label="Only heard notes" data-tip="<b>Only heard notes</b>: while a chord is on the neck, show just the notes its shape plays (and the × on muted strings). The chord's other notes and the rest of the scale hide. No chord on the neck: the scale shows as usual."></button></span>
      ${seg('Labels','labels',[['iv','Degrees'],['notes','Notes'],['fing','Fingers']],saved.lkFing&&saved.lkFlab?'fing':saved.labels==='notes'?'notes':'iv')}</div>
      <div class="tr">${seg('Click a note','lock',[['on','Explain it'],['off','Make it the key'],['chord','Change the chord']],saved.lkChg?'chord':saved.lkLock===false?'off':'on')}</div></div>
      <div class="row degrow">${degRowHTML()}</div>${wide?'':`<div class="xkey">${fcOn()?fcCardHTML():lkSel()!==null?lkNoteHTML(lkSel()):(()=>{const PX=st.lkPin&&lkPinned(); return PX?lkChordCardHTML(PX):keyCardHTML()+exploreKey();})()}</div>`}${xTabsHTML()}`;
  }else if(st.mode==='name'){
    const n=cur.allowed.length+1, cols=Math.min(n,n>8?6:n);
    const btns=cur.allowed.map(i=>{let cls='ans';
      if(q.answered) cls+=i===q.iv?' right':i===q.picked?' wrong':' dim';
      return `<button class="${cls}" style="--c:${COL[i]}" data-act="answer" data-i="${i}" ${q.answered?'disabled':''} aria-label="${lab(i)[1]}">${q.answered&&i===q.iv?'✓ ':''}${lab(i)[0]}</button>`;}).join('');
    const hear=`<button class="ans hear" data-act="hear" aria-label="Hear it again">${ICONS.sound}<span>Hear it</span></button>`;
    panel.innerHTML=wide?`${quizBar()}<div class="answers" style="--n:${n-1}">${btns}${hear}${quizNext()}</div>`
      :`${quizBar()}<div class="answers" style="grid-template-columns:repeat(${cols},1fr)">${btns}${hear}</div>
      <div class="actions">${quizNext()}</div><div class="howto">${quizKey()}${howtoHTML()}</div>`;
  }else{
    panel.innerHTML=`${quizBar()}<div class="qfind"><p class="hint">${tapWord()} the fretboard. Any octave counts${cur.whole?'':', as long as it’s inside the lit frets'}.</p>${quizNext()}</div>${wide?'':`<div class="howto">${quizKey()}${howtoHTML()}</div>`}`;
  }
}

