// ---- a simplified accompaniment (Evan, 2026-12-13): the chords named above the highway, as a part of their own to play
// along with the recording. Roots (the bass note: the root, or the note after a slash), power chords (root and 5th, the
// octave where it fits; a chord with a ♭5 or ♯5 keeps it) or strummed chords (a full shape with the bass note lowest, every
// tone in it; a 7th, 6th or 9th chord may leave out its perfect 5th). One strike on every beat (a dotted quarter in 6/8),
// and on each chord change. The song's bars, repeats and tempo changes are the file's own, so it follows the recording.
// Frets are in the chord guitar's tuning, counted from its capo. The same chord keeps the same shape all through.
const GP_ACC=[['','As written','The track as the file writes it.'],['roots','Roots','One note a beat: each chord’s bass note (its root, or the note after the slash), on the low strings.'],['power','Power chords','Each chord’s root and 5th (and the octave where it fits), a strike a beat.'],['strum','Strummed chords','Each chord as a full shape near the last one, strummed once a beat.']];
function gpAccVoice(M,P,kind,near){ // M: the open strings, low to high, as sounding MIDI with the capo in; frets low to high (null = not played)
  const R=P.root, B=P.bass!=null?P.bass:R, tones=[...new Set([...P.rel.map(r=>(R+r)%12),B])], pcAt=(i,f)=>(M[i]+f)%12, E=()=>[null,null,null,null,null,null];
  const fz=fr=>fr.filter(f=>f!=null&&f>0), mid=fr=>{const z=fz(fr); return z.length?(Math.min(...z)+Math.max(...z))/2:0;}, span=fr=>{const z=fz(fr); return z.length?Math.max(...z)-Math.min(...z):0;};
  const far=fr=>near==null?mid(fr):Math.abs(mid(fr)-near), pow=P.rel.length===2; // a power chord strums best on three strings
  let best=null; const take=(fr,c)=>{if(!best||c<best.c) best={fr:fr.slice(),c};};
  if(kind==='roots'){ for(let i=0;i<3;i++) for(let f=0;f<=9;f++) if(pcAt(i,f)===B){const fr=E(); fr[i]=f; take(fr,far(fr)+i*.6);} return best&&best.fr; }
  if(kind==='power'){ const v=[7,6,8].find(x=>P.rel.includes(x));
    for(let i=0;i<3;i++) for(let f=0;f<=9;f++){ if(pcAt(i,f)!==R) continue; const fr=E(), m=M[i]+f; fr[i]=f;
      if(v!=null){ const f5=m+v-M[i+1]; if(f5<0||f5>NF) continue; fr[i+1]=f5; if(span(fr)>3) continue;
        const f8=m+12-M[i+2]; if(f8>=0&&f8<=NF){fr[i+2]=f8; if(span(fr)>3) fr[i+2]=null;} }
      take(fr,far(fr)+i*.6); }
    return best&&best.fr; }
  const opt5=tones.length>=4&&P.rel.includes(7), fifth=(R+7)%12, fr=E();
  for(let lo=0;lo<=9;lo++){
    const fs=[]; if(lo<=2) fs.push(0); for(let f=Math.max(1,lo);f<=lo+3;f++) fs.push(f);
    const O=M.map((_,i)=>[null,...fs.filter(f=>tones.includes(pcAt(i,f)))]);
    (function rec(i){
      if(i===6){ const idx=fr.map((f,k)=>f==null?-1:k).filter(k=>k>=0); if(idx.length<3||pcAt(idx[0],fr[idx[0]])!==B) return;
        const inner=idx[idx.length-1]-idx[0]+1-idx.length; if(inner>1||span(fr)>3) return;
        const have=new Set(idx.map(k=>pcAt(k,fr[k]))), miss=tones.filter(t=>!have.has(t)); if(miss.length&&!(opt5&&miss.length===1&&miss[0]===fifth)) return;
        const fg=cbFing(fr); if(!fg||fg.n>4) return;
        const top=Math.max(0,...fz(fr)); take(fr,(pow?Math.abs(idx.length-3)*3:-idx.length*3)+inner*4+miss.length*3+span(fr)+fg.n*.5+far(fr)+(fr.includes(0)&&top>=5?4:0)); return; }
      for(const f of O[i]){fr[i]=f; rec(i+1);} fr[i]=null; })(0);
  }
  return best&&best.fr;
}
function gpAccTrack(kind){ // the accompaniment as a track gpBuild plays and the highway draws, or null
  const g=st.gp, s=g.song, ct=gpChordTrack(s), A=GP_ACC.find(x=>x[0]===kind); if(!ct||!A||!kind) return null;
  const tr=ct.t, own=s.tracks[g.ti], M=tr.tuning.slice().reverse().map(m=>m+(tr.capo||0));
  const by=t=>{const o={}; t.beats.forEach(b=>{ if(!b.voice&&!b.rest&&b.notes.length) (o[b.bar]=o[b.bar]||[]).push(b); }); return o;}, byBar=by(tr), byOwn=own&&own!==tr&&gpSix(own)?by(own):null;
  const T={name:`Simplified: ${A[1].toLowerCase()}`,perc:false,tuning:tr.tuning.slice(),...(tr.shift?{shift:tr.shift,realTuning:tr.realTuning.slice()}:{}),capo:tr.capo||0,frets:24,beats:[],acc:kind,from:tr.name||`Track ${ct.i+1}`,fell:false,skipped:[]};
  const shape={}; let last=null, near=null;
  const voice=name=>{ if(name in shape) return shape[name]; const P=parseChord(name), fr=P&&gpAccVoice(M,P,kind,near);
    if(!fr){ if(!T.skipped.includes(name)) T.skipped.push(name); return shape[name]=null; }
    const z=fr.filter(f=>f!=null&&f>0); if(z.length) near=(Math.min(...z)+Math.max(...z))/2; return shape[name]=fr; };
  s.bars.forEach((h,bi)=>{
    const bs=(byBar[bi]||[]).sort((a,b)=>a.t-b.t); let L=gpBarChordList(tr,bs).map(c=>({name:c.name,t:c.t}));
    if(!L.length&&!bs.length&&byOwn){L=gpBarChordList(own,(byOwn[bi]||[]).sort((a,b)=>a.t-b.t)).map(c=>({name:c.name,t:c.t})); if(L.length) T.fell=true;} // the chord guitar is silent: the track you picked
    if(!L.length&&bs.length&&last) L=[{name:last,t:h.start}]; // it plays on without a new chord: the last one holds
    if(L.length&&L[0].t>h.start&&last) L.unshift({name:last,t:h.start});
    const rest=(t,d)=>{ if(d>0) T.beats.push({bar:bi,t,d,voice:0,notes:[],rest:true}); };
    if(!L.length){ last=null; rest(h.start,h.len); return; }
    const bq=Math.max(1,Math.round(gpBeatQ(h)*GP_TPQ)), hits=[];
    L.forEach((c,k)=>{ const a=c.t-h.start, b=k+1<L.length?L[k+1].t-h.start:h.len; for(let x=a;x<b-1;x=(Math.floor(x/bq+1e-9)+1)*bq) hits.push({x,name:c.name}); });
    rest(h.start,hits.length?hits[0].x:h.len);
    hits.forEach((x,k)=>{ const d=(k+1<hits.length?hits[k+1].x:h.len)-x.x, fr=voice(x.name);
      if(!fr){rest(h.start+x.x,d); return;}
      T.beats.push({bar:bi,t:h.start+x.x,d,voice:0,notes:fr.map((f,i)=>f==null?null:{s:6-i,f}).filter(Boolean)}); });
    last=L[L.length-1].name; });
  return T;
}
function gpAccHTML(){ // the Simplify row on the highway, and what the part is made of when one is on
  const g=st.gp, v=g.tab?'':g.acc||'', T=g.acc&&g.accTr, A=GP_ACC.find(x=>x[0]===v);
  if(g.tab) return '';
  const row=`<div class="gprow gpaccr"><span class="blab">Simplify</span><div class="seg gpacc" role="group" aria-label="Simplified accompaniment">${GP_ACC.map(([k,l,t])=>`<button data-act="gpacc" data-v="${k}" aria-pressed="${k===v}" data-tip="${esc(t)}">${l}</button>`).join('')}</div></div>`;
  if(!T) return row+(g.accNone?`<p class="gperr" role="alert">This file has no chords fretmap could find, so there’s nothing to simplify.</p>`:'');
  const tc=g.song.tempos&&g.song.tempos.length;
  return row+`<p class="hint gpacch">${esc(A[2])} Made from the chord names above the highway (${esc(T.from)}${T.fell?', and the track you picked where it’s silent':''}). It plays the file’s bars and repeats at the file’s tempo${tc?', tempo changes included':''}, so it lines up with the recording. Frets as written for ${esc(gpTuneName(T))}${T.capo?`, counted from capo ${T.capo}`:''}.${T.skipped.length?` Left as rests (no shape found): ${esc(T.skipped.join(', '))}.`:''}</p>`;
}
const gpBpm=q=>{const T=st.gp.tempos; let b=T[0].bpm; for(const t of T){if(t.q<=q) b=t.bpm; else break;} return b;};
const gpRate=q=>gpBpm(q)*(gpSyncOn()?1:saved.gpSpeed)/60; // quarter notes a second; playing along with a recording holds 100%
const gpMidi=n=>{const t=gpTr(); return t.tuning[n.s-1]+t.capo+n.f;};
const gpIv=n=>((gpMidi(n)-cur.key)%12+12)%12;
const gpOut=iv=>F.fam!=='chrom'&&!cur.set.has(iv);
const gpLab=()=>saved.gplab||'fret';
function gpLabel(n){const iv=gpIv(n), L=gpLab(); if(L==='fing') return n.dead?'×':n.fg==null?String(n.f):String(n.fg); return L==='fret'?String(n.f):L==='notes'?noteName(gpMidi(n)%12):lab(iv)[0];}
function gpBendTo(n){const top=Math.max(...n.bend.map(p=>p.val)), st_=Math.round(top); return {st:st_,word:st_===1?'½':st_===2?'full':st_===3?'1½':String(Math.round(top*2)/4),to:lab((gpIv(n)+st_)%12)[0]};}
function gpBarAt(q){const B=st.gp.bars; for(let u=0;u<B.length;u++) if(q<B[u].q1) return u; return B.length-1;}
function gpBeatQ(b){return b.den===8&&b.num%3===0&&b.num>3?1.5:4/b.den;} // 6/8 and 12/8 count dotted quarters
// the neck shows about 7 frets, and slides along only when the next notes leave them, as a whole-neck drill does
function gpWinFor(q,win){
  const fr=[]; for(const e of st.gp.ev){ if(e.q0>=q+2) break; if(e.q1>q) e.notes.forEach(n=>{if(!n.dead&&n.f>0) fr.push(n.f);}); }
  if(!fr.length) return win; const lo=Math.min(...fr), hi=Math.max(...fr);
  if(lo>win&&hi<=win+7&&!(win>0&&hi<=7&&lo<=3)) return win;
  let w=lo<=3&&hi<=7?0:lo-1; if(hi>w+7) w=hi-7; return Math.max(0,Math.min(NF-7,w));
}

