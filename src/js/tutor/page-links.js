// ---- page links (Evan, 2026-12-14): a reply line "View: {json} | caption" becomes a button that sets fretmap's controls in
// bulk to show what the tutor means: the tab, key, scale and mode, position, dot labels, Explore's degrees, clicked note and
// chord, one Drill exercise (opened, not saved) and the open song's zoom and Simplify. tuPg checks it in a sandbox (the page
// is put back as it was), writes the button's label itself from what the page will then show, and refuses a caption whose
// key, mode or degrees disagree with it. tuPgGo applies it; the first link keeps the player's setup for "Back to where you were".
const TU_PG_TAB={explore:'explore',quiz_name:'name',quiz_find:'find',drill:'drill',exercises:'practice',songs:'songs'};
const TU_PG_TABN={explore:'Explore',name:'Quiz: Name it',find:'Quiz: Find it',drill:'Drill',practice:'Exercises',songs:'Songs'};
const TU_PG_WORDY=['Chromatic','Suspended','Altered']; // common words: they name a mode only when capitalized
const TU_PG_F=['tab','key','scale','mode','position','labels','show','degrees','note','chord','grip','drill','song'];
const tuPgAcc=s=>String(s).replace(/#/g,'♯').replace(/(?<=[A-G])b/g,'♭'); // C# → C♯, Bb → B♭
const tuPgDeg=s=>{const m=/^([♭♯♮b#]*)(\d{1,2})$/.exec(String(s).trim().replace(/^R$/,'1')); if(!m) return null; let n=+m[2]; if(n>7&&n<=13) n-=7; // 9 → 2, 11 → 4, 13 → 6
  return n<1||n>7?null:m[1].replace(/b/g,'♭').replace(/#/g,'♯').replace(/♮/g,'')+n;};
const tuPgLab=iv=>{const l=lab(iv)[0]; return l==='R'?'1':l;};
function tuPgPc(s){const m=/^([A-G])([♯#]|[♭b])?$/.exec(String(s).trim()); if(!m) return null; return ({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]?/[♯#]/.test(m[2])?1:-1:0)+12)%12;}
function tuPgSnap(){ return {mode:st.mode,F:{...F},D:{...D},R:{...R},labels:saved.labels,lkLock:saved.lkLock,lkChg:saved.lkChg,lkFing:saved.lkFing,lkFlab:saved.lkFlab,fcFr:Array.isArray(saved.fcFr)?saved.fcFr.slice():saved.fcFr,
  fmode:saved.fmode,vis:[...st.visible],lkSel:st.lkSel,lkAt:st.lkAt,lkPin:st.lkPin,cbx:!!(st.cbx&&st.cbx.on),gpOff:gpOn()?!!st.gp.off:null,zoom:saved.gpZoom,acc:gpOn()?st.gp.acc||'':null,ex:st.ex}; }
function tuPgPut(b){ // the page's own state back, as tuPgSnap kept it (no rendering)
  Object.assign(F,b.F); Object.assign(D,b.D); Object.assign(R,b.R);
  Object.assign(saved,{labels:b.labels,lkLock:b.lkLock,lkChg:b.lkChg,lkFing:b.lkFing,lkFlab:b.lkFlab,fcFr:b.fcFr,fmode:b.fmode});
  st.visible=new Set(b.vis); st.lkSel=b.lkSel; st.lkAt=b.lkAt; st.lkPin=b.lkPin; if(st.cbx) st.cbx.on=b.cbx; st.mode=b.mode; refresh();
}
function tuPgParse(spec){ // "{json} | caption"
  const s=String(spec||'').trim(); if(s[0]!=='{') return {errs:['it must start with a JSON object of controls, like {"tab":"explore","key":"D","mode":"Dorian"}']};
  let depth=0, end=-1, q=false; for(let i=0;i<s.length;i++){const c=s[i]; if(q){if(c==='\\') i++; else if(c==='"') q=false; continue;} if(c==='"') q=true; else if(c==='{') depth++; else if(c==='}'&&!--depth){end=i; break;}}
  if(end<0) return {errs:['its JSON object isn’t closed']};
  let o; try{o=JSON.parse(s.slice(0,end+1));}catch(e){return {errs:[`its JSON doesn’t parse (${e.message})`]};}
  return {o,cap:s.slice(end+1).replace(/^\s*\|\s*/,'').trim()};
}
function tuPg(spec){ // → {v (what to apply), label, cap, errs}
  const P=tuPgParse(spec); if(P.errs) return P;
  const o=P.o, cap=P.cap, errs=[], v={};
  if(!o||typeof o!=='object'||Array.isArray(o)) return {errs:['it must be a JSON object']};
  Object.keys(o).filter(k=>!TU_PG_F.includes(k)).forEach(k=>errs.push(`${k} isn’t a control a link can set (${TU_PG_F.join(', ')})`));
  if(!Object.keys(o).some(k=>TU_PG_F.includes(k))) errs.push('it sets nothing');
  if(o.tab!=null){ if(!TU_PG_TAB[o.tab]) errs.push(`tab must be one of ${Object.keys(TU_PG_TAB).join(', ')}`); else v.tab=TU_PG_TAB[o.tab]; }
  if(o.key!=null){ const p=tuPgPc(o.key); if(p===null) errs.push(`key "${o.key}" isn’t a note name like D, F♯ or B♭`); else v.key=p; }
  // the scale and mode, by id or name; a mode alone is looked for in every scale
  const nm=x=>String(x).toLowerCase().trim(), fams=Object.keys(FAMS);
  if(o.scale!=null){ const f=fams.find(k=>k===o.scale||nm(FAMS[k].name)===nm(o.scale)||nm(FAMS[k].name).split(' (')[0]===nm(o.scale)); if(!f) errs.push(`scale "${o.scale}" isn’t one of ${fams.join(', ')}`); else v.fam=f; }
  if(o.mode!=null){ const mm=(f)=>FAMS[f].modes.findIndex(m=>{const n=nm(m[0]), alt=(/\(([^)]+)\)/.exec(n)||[])[1]; return n===nm(o.mode)||n.split(' (')[0]===nm(o.mode)||alt===nm(o.mode);});
    const hits=(v.fam?[v.fam]:fams).map(f=>[f,mm(f)]).filter(x=>x[1]>=0);
    if(!hits.length) errs.push(`mode "${o.mode}" isn’t a mode of ${v.fam?FAMS[v.fam].name:'any of fretmap’s scales'}${v.fam?` (${FAMS[v.fam].modes.map(m=>m[0]).join(', ')})`:''}`);
    else if(hits.length>1&&!v.fam) errs.push(`mode "${o.mode}" is in more than one scale; give scale too`);
    else {v.fam=hits[0][0]; v.mode=hits[0][1];} }
  else if(v.fam) v.mode=v.fam===F.fam?F.mode:0;
  if(o.labels!=null){ if(!['degrees','notes'].includes(o.labels)) errs.push('labels must be degrees or notes'); else v.labels=o.labels; }
  const tab=v.tab||st.mode, xp=['show','degrees','note','chord','grip'].filter(k=>o[k]!=null);
  if(xp.length&&tab!=='explore') errs.push(`${xp.join(', ')} ${xp.length>1?'are':'is'} only on Explore; add "tab":"explore"`);
  if(o.show!=null&&!['scale','chord_tones'].includes(o.show)) errs.push('show must be scale or chord_tones');
  if(o.show!=null&&o.degrees!=null) errs.push('give show or degrees, not both');
  if(o.grip!=null){ // one of the open song's grips (grips.js) held on Explore's neck with Change the chord, fingers on its dots
    if(o.note!=null||o.chord!=null||o.show!=null||o.degrees!=null) errs.push('grip shows the chord itself, so leave out note, chord, show and degrees');
    else if(!gpOn()||!tuSongGp()) errs.push('grip needs a Guitar Pro file open, and none is');
    else { const fr=parseFrets(String(o.grip)), G=tuSongGrips(), hit=fr&&G.find(x=>x.c.as.every((f,i)=>f===fr[i]));
      if(!fr) errs.push(`grip "${o.grip}" isn’t six frets, string 6 to string 1`);
      else if(!hit) errs.push(`grip ${o.grip} isn’t one of the song’s grips (${G.slice(0,12).map(x=>`${x.c.name} ${tuFretTxt(x.c.as)}`).join(', ')||'none'}); song_info what "grips" lists them`);
      else v.grip={fr:hit.c.fr.slice(),name:hit.c.name,as:tuFretTxt(hit.c.as),stock:!!(hit.c.grip&&hit.c.grip.from==='stock')}; } }
  if(o.drill!=null&&o.tab!=null&&v.tab!=='drill') errs.push('drill opens Drill, so tab must be drill or left out');
  if(o.drill!=null&&xp.length) errs.push('drill and Explore’s controls don’t go together');
  if(o.song!=null){ if(!gpOn()) errs.push('song needs a Guitar Pro file open, and none is');
    else if(typeof o.song!=='object') errs.push('song must be an object with zoom and/or simplify');
    else { const z=o.song.zoom, a=o.song.simplify;
      if(z!=null&&![1,2,4,8,16].includes(z)) errs.push('song.zoom must be 1, 2, 4, 8 or 16 bars'); 
      if(a!=null&&!GP_ACC.some(x=>x[0]===a)) errs.push(`song.simplify must be one of ${GP_ACC.map(x=>`"${x[0]}"`).join(', ')}`);
      Object.keys(o.song).filter(k=>k!=='zoom'&&k!=='simplify').forEach(k=>errs.push(`song.${k} isn’t a song control (zoom, simplify)`));
      if(!errs.length) v.song={...(z!=null?{zoom:z}:{}),...(a!=null?{simplify:a}:{})}; }
    if(o.tab!=null&&v.tab!=='drill') errs.push('song shows on the highway, in Drill'); }
  if(errs.length) return {errs,cap};
  // the rest needs the page as the link would set it: work it out on the real state, then put everything back
  const was=tuPgSnap(), lk=lkCache; let label=[], deg=[];
  try{
    if(v.key!=null||v.fam||xp.length) saved.fmode='key';
    if(v.key!=null) F.key=v.key; if(v.fam){F.fam=v.fam; F.mode=v.mode;} if(F.key<0&&(xp.length||o.position!=null)) F.key=cur.key;
    st.mode=tab; refresh();
    if(o.position!=null){ const P=cur.pos, s=nm(o.position);
      const p=s==='whole'||s==='whole neck'||o.position===-1?{lo:-1}:Number.isInteger(o.position)?P.find(p=>p.lo===o.position):P.find(p=>p.shape&&(nm(p.shape+' shape')===s||nm(p.shape)===s)||nm(p.label)===s);
      if(!p) errs.push(`position "${o.position}" isn’t one of ${keyName()} ${modeName()}’s: "whole", ${P.map(p=>`${p.lo}${p.shape?` (${p.shape} shape)`:''}`).join(', ')}`);
      else {v.pos=p.lo; F.pos=p.lo; refresh();} }
    else if(v.key!=null||v.fam){ if(F.pos>=0&&!cur.pos.some(p=>p.lo===F.pos)){v.pos=-1; F.pos=-1; refresh();} } // a box of the old key isn't one of this one's
    const labs=cur.allowed.map(i=>[i,tuPgLab(i)]);
    if(o.degrees!=null){ if(!Array.isArray(o.degrees)||!o.degrees.length) errs.push('degrees must be a list like ["♭3","6"]');
      else { const ivs=[]; o.degrees.forEach(d=>{const n=tuPgDeg(d); if(n==='1') return; const h=n&&labs.find(x=>x[1]===n); if(!h) errs.push(`degree "${d}" isn’t in ${keyName()} ${modeName()}, whose degrees are R ${labs.map(x=>lab(x[0])[0]).join(' ')}`); else ivs.push(h[0]);});
        v.vis=ivs; st.visible=new Set(ivs); } }
    if(o.show==='chord_tones'){ if(F.fam==='chrom') errs.push('All notes has no chord tones'); else {v.vis=chordTones(); st.visible=new Set(v.vis);} }
    if(o.show==='scale') v.vis=cur.allowed.slice();
    if(o.note!=null||o.chord!=null){ saved.lkLock=true; saved.lkChg=false; v.lock=true; }
    if(v.grip&&o.position==null&&!cur.whole){ const fz=v.grip.fr.filter(f=>f>0); if(fz.some(f=>f<cur.lo||f>cur.hi)){v.pos=-1; F.pos=-1; refresh();} } // a grip outside the position: the whole neck
    if(o.note!=null){ const n=o.note;
      if(!tuNoteOk(n)) errs.push('note must be [string, fret], string 1 the highest');
      else { const s=6-n[0], q=pc(s,n[1]), iv=(q-cur.key+12)%12;
        if(!cur.set.has(iv)) errs.push(`{${n[0]},${n[1]}} is ${noteName(q)}, not in ${keyName()} ${modeName()}`);
        else if(!cur.whole&&n[1]>0&&(n[1]<cur.lo||n[1]>cur.hi)) errs.push(`{${n[0]},${n[1]}} is outside ${cur.posLabel}`);
        else {v.note={s,f:n[1],q}; st.lkSel=q; st.lkAt={s,f:n[1]}; st.lkPin=null;} } }
    if(o.chord!=null&&!errs.length){ const L=lkChords(), x=L.find(c=>c.ch.name===String(o.chord).replace(/#/g,'♯').replace(/(?<=^[A-G])b/,'♭'));
      if(!x) errs.push(`chord "${o.chord}" isn’t one of ${keyName()} ${modeName()}’s chords${v.note?' that use that note':''} (${L.map(c=>c.ch.name).join(', ')||'none'})`); else {v.chord=x.ch.name; st.lkPin=x.ch.name;} }
    if(o.drill!=null){ const it=o.drill;
      if(!it||typeof it!=='object'||Array.isArray(it)) errs.push('drill must be one exercise item, as in propose_session');
      else if(it.ex==='tab') errs.push('a tab goes in a session (propose_session), not a link');
      else { const item={...it,why:'link'}; ['focus','move_on'].forEach(k=>delete item[k]); if(item.pos==null&&v.pos!=null&&item.ex!=='gploop') item.pos=v.pos;
        const k=tuCheck({name:'link',items:[item],claims:[],reply:''},{link:true});
        k.errs.forEach(e=>errs.push('drill: '+e.replace(/^Item 1(?: \([a-z]+\))?: /,'')));
        if(!k.errs.length){ const I=tuItems({items:[item]})[0]; v.drill={ex:I.ex,set:I.set}; } } }
    if(errs.length) return {errs,cap};
    // the button's words: what the page will show, in fretmap's own names
    const E=v.drill&&exOf(v.drill.ex);
    label.push(TU_PG_TABN[v.drill?'drill':tab]||tab);
    if(v.drill) label.push(E?E.name:v.drill.ex);
    if(!(v.drill&&v.drill.ex==='gploop')&&tab!=='songs'&&tab!=='practice'&&!(v.song&&!v.key&&!v.fam)) label.push(F.fam==='chrom'?`${keyName()}, all notes`:`${keyName()} ${modeName()}`,cur.whole?'whole neck':cur.posLabel.split(',')[0]);
    if(v.drill) label.push(...tuChips({ex:v.drill.ex,set:v.drill.set},null).filter(c=>v.drill.ex==='gploop'||!/^Key of |^Whole neck$|, frets \d|^Frets \d/.test(c)&&!(/^One chord/.test(c)&&(v.drill.ex==='box'||v.drill.ex==='tech')))); // the key and position are said once
    if(v.labels) label.push(v.labels==='notes'?'note names':'degrees');
    if(o.show==='chord_tones') label.push('chord tones');
    if(v.vis&&o.degrees!=null) label.push(`R ${v.vis.map(i=>lab(i)[0]).join(' ')}`);
    if(v.note) label.push(`${noteName(v.note.q)} (${lab((v.note.q-cur.key+12)%12)[0]}) explained`);
    if(v.chord) label.push(v.chord);
    if(v.grip) label.push(`${v.grip.name} as the song plays it (${v.grip.as})${v.grip.stock?', a stock shape':''}, with fingers`);
    if(v.song){ if(v.song.zoom) label.push(`${v.song.zoom} bar${v.song.zoom>1?'s':''} in view`); if(v.song.simplify!=null) label.push(GP_ACC.find(x=>x[0]===v.song.simplify)[1]); }
    deg=labs.map(x=>x[1]); const K=keyName(), M=modeName();
    // the caption must agree with the page: its key, its mode and any degree it names
    if(/\{\s*\d\s*,\s*\d{1,2}\s*\}/.test(cap)) errs.push('the caption names notes as {string,fret}; the button’s page shows them, so leave them out of it');
    const modes=fams.flatMap(f=>FAMS[f].modes.map((m,i)=>({f,i,n:m[0]}))).flatMap(x=>{const a=[x.n,x.n.split(' (')[0]]; return [...new Set(a)].map(n=>({...x,n}));}).filter(x=>!/^(major|minor)$/i.test(x.n)).sort((a,b)=>b.n.length-a.n.length);
    let rest=cap; const said=[];
    for(const x of modes){ const re=new RegExp(`(?<![A-Za-z])${x.n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?![A-Za-z])`,TU_PG_WORDY.includes(x.n)?'g':'gi'); if(re.test(rest)){said.push(x); rest=rest.replace(re,' ');} }
    said.filter(x=>!(x.f===F.fam&&x.i===F.mode)&&!(F.fam!=='chrom'&&FAMS[F.fam].name.split(' (')[0].toLowerCase()===x.n.toLowerCase())).forEach(x=>errs.push(`the caption says ${x.n}, but the link shows ${K} ${M}`));
    const sw=[...new Set(modes.map(x=>x.n.split(' ')[0].toLowerCase())),'major','minor','pentatonic','blues','scale','mode','harmonic','melodic','natural'].join('|');
    for(const m of cap.matchAll(new RegExp(`(?<![A-Za-z0-9])([A-G])([♯#♭b]?)(?=\\s+(?:${sw})(?![a-z]))`,'gi'))){ if(!/[A-G]/.test(m[1])) continue;
      const w=tuPgAcc(m[1]+m[2]); if(tuPgPc(w)!==cur.key) errs.push(`the caption says ${w}, but the link shows ${K} ${M}`); else if(w!==K) errs.push(`the caption spells the key ${w}; fretmap spells it ${K} in ${M}`); }
    for(const m of cap.matchAll(/(?<![\w♭♯♮#])([♭♯♮b#])(\d{1,2})(?!\d)/g)){ const n=tuPgDeg(m[1]+m[2]); if(n&&!deg.includes(n)) errs.push(`the caption names ${m[0]}, which isn’t in ${K} ${M} (R ${labs.map(x=>lab(x[0])[0]).join(' ')})`); }
  } finally { tuPgPut(was); lkCache=lk; }
  return errs.length?{errs,cap}:{v,label:label.filter(Boolean).join(' · '),cap};
}
function tuPgHTML(spec,live){
  const k=tuPg(spec);
  if(k.errs) return `${k.cap?`<p>${tuInl(k.cap)}</p>`:''}<p class="tu-shx">Link not shown: ${esc(k.errs.join('; '))}.</p>`;
  return `<div class="tu-link"><button class="chip" data-tu="view" data-j="${esc(spec)}" data-tip="Set fretmap up like this. “Back to where you were” in the tutor puts your own setup back."${live===false?' disabled':''}>▸ ${esc(k.label)}</button>${k.cap?`<span>${tuInl(k.cap)}</span>`:''}</div>`;
}
function tuPgGo(spec){
  const T=st.tu, k=tuPg(spec);
  if(k.errs){T.msgs.push({who:'err',t:`That link can’t be opened now: ${k.errs.join('; ')}.`}); tuRender(); return false;}
  if(!T.back) T.back=tuPgSnap();
  const v=k.v, tab=v.drill?'drill':v.tab||st.mode;
  stopMet(); st.paused=false;
  if(st.ex&&!v.drill&&!v.song) exEnd();
  if(gpOn()){ if(tab==='drill'&&!v.song&&!(v.drill&&v.drill.ex==='gploop')&&!st.gp.off&&(v.key!=null||v.fam||v.drill)) gpSwap(false); // Drill's own setup in place of the highway
    else if(v.song&&st.gp.off) gpSwap(true); }
  if(v.key!=null||v.fam||tab==='explore'&&focusSong()) saved.fmode='key';
  if(v.key!=null) F.key=v.key; if(v.fam){F.fam=v.fam; F.mode=v.mode; D.chord=0;} if(v.pos!=null) F.pos=v.pos;
  if(v.pos!=null||v.key!=null||v.fam){st.picking=false; refresh(); focusPosChanged();}
  refresh(); st.visible=new Set(v.vis||cur.allowed);
  if(v.labels){ fingOff(); saved.labels=v.labels==='notes'?'notes':'iv'; if(v.labels==='degrees'&&tab==='drill') D.ref='key'; }
  if(tab==='explore'){ if(st.cbx) st.cbx.on=false; if(v.lock){saved.lkLock=true; saved.lkChg=false;}
    st.lkSel=v.note?v.note.q:null; st.lkAt=v.note?{s:v.note.s,f:v.note.f}:null; st.lkPin=v.chord||null; st.lkHov=null; st.lkFv=null; st.lkFh=null;
    if(v.grip){ saved.lkLock=true; saved.lkChg=true; saved.fcFr=v.grip.fr.slice(); saved.lkFing=saved.lkFlab=true; } } // Click a note › Change the chord, holding the grip
  fillSelects(); save();
  if(v.drill){ exStart({ex:v.drill.ex,set:v.drill.set}); }
  else if(st.mode!==tab) setMode(tab);
  else if(tab==='drill') regen(); else if(tab==='name'||tab==='find') newQuestion(); else render();
  if(tab==='explore') render(); // the note and chord, drawn
  if(v.song&&gpOn()){ if(v.song.zoom) saved.gpZoom=v.song.zoom; if(v.song.simplify!=null&&(st.gp.acc||'')!==v.song.simplify) gpAct('gpacc',{dataset:{v:v.song.simplify}}); save(); render(); }
  T.pgNow=k.label; tuLog({kind:'player',action:'opened a link',link:k.label}); tuRender();
  if(!wide) tuShow(false); // on a phone the tutor covers the page: show it
  return true;
}
function tuPgBack(){ // the player's own setup, as it was before the first link
  const T=st.tu, b=T.back; if(!b) return; T.back=null; T.pgNow=null; stopMet(); st.paused=false;
  if(b.ex){ if(st.ex!==b.ex) exStart({rid:b.ex.rid,uid:b.ex.uid,ex:b.ex.ex,set:b.ex.base}); } else if(st.ex) exEnd();
  if(gpOn()&&b.gpOff!=null&&!!st.gp.off!==b.gpOff) gpSwap(!b.gpOff);
  if(gpOn()&&b.acc!=null&&(st.gp.acc||'')!==b.acc) gpAct('gpacc',{dataset:{v:b.acc}});
  saved.gpZoom=b.zoom;
  const m=b.mode; tuPgPut({...b,mode:st.mode}); fillSelects(); save();
  if(st.mode!==m) setMode(m); else if(m==='drill') regen(); else if(m==='name'||m==='find') newQuestion(); else render();
  tuRender();
}

