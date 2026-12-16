// ---- tabs from the song, for the tutor to simplify into stepping stones: the open track's bars as tab text, and transforms
// done in code (on the beat, one note at a time, no bends or slides) so a simplified version is always a true one
const TAB_PIECES=[[3840,'1'],[2880,'2.'],[1920,'2'],[1440,'4.'],[1280,'2t'],[960,'4'],[720,'8.'],[640,'4t'],[480,'8'],[360,'16.'],[320,'8t'],[240,'16'],[180,'32.'],[160,'16t'],[120,'32']];
function tabLen(d){ // ticks as lengths that add up to it, greedy, or null
  const out=[]; let r=Math.round(d), guard=0; while(r>0&&guard++<20){const p=TAB_PIECES.find(([v])=>v<=r+1&&(r-v===0||r-v>=120||Math.abs(r-v)<=1)); if(!p) return null; out.push(p[1]); r-=p[0]; if(Math.abs(r)<=1) r=0;} return r===0?out:null;
}
function tabNoteText(n){ const b=n.bend?Math.round(Math.max(...n.bend.map(p=>p.val))*2)/2:0;
  return `${n.s}/${n.dead?'x':n.f}${n.hammer?'h':''}${n.slide?'s':''}${b>=0.5?`b${b}`:''}${n.vib?'~':''}${n.pm?'pm':''}${n.tie?'=':''}`; }
function tabFromSong(a,b,simplify){
  const g=st.gp, s=g.song, tr=gpTr(), B=s.bars.length, S=new Set(Array.isArray(simplify)?simplify:[]), errs=[];
  a=Math.max(1,Math.min(B,a||1)); b=Math.max(a,Math.min(B,b||a)); if(b-a>15) b=a+15;
  const bars=[];
  for(let bi=a-1;bi<b;bi++){ const h=s.bars[bi];
    let L=tr.beats.filter(x=>x.bar===bi&&!x.voice).sort((x,y)=>x.t-y.t).map(x=>({t:x.t-h.start,d:x.d,rest:!!x.rest||!x.notes.length,notes:x.rest?[]:x.notes.filter(n=>n.s>=1&&n.s<=6).map(n=>({s:n.s,f:n.f,...(n.dead?{dead:1}:{}),...(n.tie?{tie:1}:{}),...(n.hammer?{hammer:1}:{}),...(n.slide==='legato'||n.slide==='shift'?{slide:1}:{}),...(n.bend?{bend:n.bend}:{}),...(n.vib?{vib:1}:{}),...(n.pm?{pm:1}:{})}))}));
    if(!L.length) L=[{t:0,d:h.len,rest:true,notes:[]}];
    if(S.has('no_effects')) L.forEach(x=>x.notes.forEach(n=>{delete n.hammer; delete n.slide; delete n.bend; delete n.vib; delete n.pm;}));
    if(S.has('top_note')||S.has('bass_note')) L.forEach(x=>{if(x.notes.length>1){const k=S.has('top_note')?Math.min(...x.notes.map(n=>n.s)):Math.max(...x.notes.map(n=>n.s)); x.notes=x.notes.filter(n=>n.s===k);}});
    const per=h.den===8&&h.num%3===0?1440:3840/h.den;
    const hold=keep=>{const K=L.filter(keep); if(!K.length||K[0].t>0) K.unshift({t:0,d:0,rest:true,notes:[]}); K.forEach((x,i)=>{x.d=(K[i+1]?K[i+1].t:h.len)-x.t; x.notes.forEach(n=>{delete n.tie; delete n.hammer; delete n.slide;});}); return K;};
    if(S.has('first_note')) L=hold(x=>x===L.find(y=>!y.rest));
    else if(S.has('beats')) L=hold(x=>x.t%per===0&&!x.rest);
    const toks=[];
    for(const x of L){ const P=tabLen(x.d); if(!P){errs.push(`bar ${bi+1} has a rhythm a tab can't write (a 5-, 6- or 7-tuplet); it's left out.`); toks.length=0; break;}
      P.forEach((p,i)=>toks.push(`${p}:${x.rest||!x.notes.length?'r':x.notes.map(n=>tabNoteText(i?{...n,tie:1,hammer:0,slide:0,bend:0}:n)).join('+')}`)); }
    if(toks.length) bars.push((bi>a-1&&(h.num!==s.bars[bi-1].num||h.den!==s.bars[bi-1].den)?`${h.num}/${h.den} `:'')+toks.join(' '));
  }
  // a slide or hammer-on with no next note in these bars loses its mark, so the tab checks out
  const T={name:'x',tempo:Math.max(30,Math.min(260,Math.round(s.tempo))),time:`${s.bars[a-1].num}/${s.bars[a-1].den}`,bars};
  for(let k=0;k<3;k++){ const e=tabParse(T).errs.filter(x=>/has [hs], but no next note/.test(x)); if(!e.length) break;
    for(const m of e){ const r=/^Bar (\d+): string (\d) fret (\d+) has ([hs])/.exec(m); if(!r) continue; const i=+r[1]-1;
      T.bars[i]=T.bars[i].replace(new RegExp(`(^|[ :+])${r[2]}/${r[3]}([^ +]*?)${r[4]}`),(z,p1,p2)=>`${p1}${r[2]}/${r[3]}${p2}`); } }
  const ct=tuChordTrack(), names=[]; { const U=tuChordsUnder(ct,a-1,b-1); // the chord guitar's names, the open track's own when it plays the chords
    for(let bi=a-1;bi<b;bi++){const h=s.bars[bi], per=h.den===8&&h.num%3===0?1440:3840/h.den; names.push((U[bi]||[]).map(c=>{const k=Math.round((c.t-h.start)/per*2)/2; return k>0?`${c.name}@${k+1}`:c.name;}).join(' '));} }
  const cn=names.some(Boolean)?names:null;
  return {from:`bars ${a}–${b} of ${tr.name||'the open track'}`,tempo:T.tempo,time:T.time,...(cn?{chord_names:cn,chords_from:ct.name||'the chord track'}:{}),tuning:gpTuneName(tr)+(tr.capo?`, capo ${tr.capo}`:''),bars:T.bars,...(errs.length?{left_out:errs}:{}),
    tab:tabAscii({...T,...(cn?{chords:cn}:{}),tuning:MIDI})};
}
