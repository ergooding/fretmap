// ---------- drill generation ----------
function boxNotes(){
  if(cur.whole&&(D.line!=='prog'||isLinePlan(D.plan))&&cur.pos.length) return climbNotes();
  const list=[];
  for(let s=0;s<6;s++)for(let f=cur.lo;f<=cur.hi;f++) if(dset().has(ivOf({s,f},cur.key))) list.push({s,f,m:MIDI[s]+capo()+f});
  list.sort((a,b)=>a.m-b.m||b.s-a.s); // same pitch twice: keep the higher string (less stretching)
  return list.filter((n,i)=>i===0||n.m!==list[i-1].m);
}
function climbNotes(){
  // the whole neck as one run: every scale note from the lowest root of the first shape up to the top of the last,
  // shifting up through the shapes in order, so each shape gets its share of the run (each note keeps its box for fingering)
  const S=F.fam==='chrom'?cur.pos.filter(p=>p.lo%4===0):cur.pos, all=[]; // all 12 notes: three boxes, frets 0–4, 4–8 and 8–12
  for(let s=0;s<6;s++)for(let f=0;f<=NF;f++) if(dset().has(ivOf({s,f},cur.key))) all.push({s,f,m:MIDI[s]+capo()+f});
  const inBox=(n,b)=>n.f>=b.lo-(b.lo?0:1)&&n.f<=b.hi;
  const first=all.filter(n=>inBox(n,S[0])&&pc(n.s,n.f)===cur.key).sort((a,b)=>a.m-b.m)[0];
  const top=Math.max(...all.filter(n=>n.s===5&&inBox(n,S[S.length-1])).map(n=>n.m));
  if(!first||!isFinite(top)) return [];
  const pitches=[...new Set(all.map(n=>n.m))].filter(m=>m>=first.m&&m<=top).sort((a,b)=>a-b), out=[];
  let prev=first;
  pitches.forEach((m,i)=>{
    const b=S[Math.min(S.length-1,Math.floor(i*S.length/pitches.length))];
    const c=i?all.filter(n=>n.m===m&&n.s>=prev.s):[first];
    const run=out.filter(x=>x.s===prev.s).length; // three notes on a string, then cross to the next
    const cost=n=>(n.f<b.lo?b.lo-n.f:n.f>b.hi?n.f-b.hi:0)*3+Math.abs(n.f-prev.f)*0.3+(n.s-prev.s)*0.2+(n.s===prev.s&&run>=3?4:0);
    const n=c.sort((x,y)=>cost(x)-cost(y))[0]; if(!n) return;
    out.push({...n,lo:b.lo}); prev=n;
  });
  return out;
}
function arpNotes(p){
  // the strummed voicing, one string at a time, low to high and back; with no voicing, the chord tones in the box from the lowest root
  if(p.voicing) return upDown(p.voicing.frets.map((f,s)=>f===null?null:{s,f,m:MIDI[s]+capo()+f}).filter(Boolean));
  const T=boxNotes().filter(n=>p.pcs.has(pc(n.s,n.f))), r=T.findIndex(n=>pc(n.s,n.f)===p.ch.root);
  const X=T.slice(Math.max(0,r)); return upDown((X.length>=3?X:T).slice(0,6));
}
// Bluegrass right-hand patterns for each chord of a progression
const TECH={altpick:'alternate picking',slurs:'hammer-ons and pull-offs'};
const nOf=(s,f)=>({s,f,m:MIDI[s]+capo()+f});
function bassOf(v){const s=v.frets.findIndex(f=>f!==null); return nOf(s,v.frets[s]);}
function altOf(p){
  // the alternating bass note: the chord's 5th, or failing that its ♭5, ♯5, 3rd or ♭3, on a bass string (low E, A or D) so the
  // thumb stays below the fingers: on the string below the root when a fretting finger can reach it (C: low E 3rd fret), where
  // the shape already has it (G: open D; G7 323003: B on the A string), on a muted bass string a finger can reach with the
  // shape held (Fmaj7 1x221x: C on the A string 3rd fret), or lower down. Only when none works does the root repeat.
  const v=p.voicing, b=bassOf(v), R=p.ch.root, rel=p.ch.rel.slice(0,p.ch.core||p.ch.rel.length);
  const want=[7,6,8,4,3].filter(i=>rel.includes(i)).map(i=>(R+i)%12).filter(x=>x!==pc(b.s,b.f));
  const top=Math.max(3,...v.frets.filter(f=>f!==null));
  const fits=F=>{const fr=F.filter(x=>x); return !fr.length||Math.max(...fr)-Math.min(...fr)<=3&&!!fingering(F);}; // four frets, four fingers
  const reach=(s,f)=>{if(f===0) return true; const F=v.frets.slice(); F[s]=f; if(fits(F)) return true;
    if(!b.f) return false; F[b.s]=null; return fits(F);}; // the root's finger can move there, as C's does to the low E
  const find=(s,x)=>{for(let f=0;f<=top+2;f++) if(pc(s,f)===x&&reach(s,f)) return nOf(s,f); return null;};
  for(const x of want){
    if(b.s>0){const n=find(b.s-1,x); if(n) return n;}
    for(let s=b.s+1;s<=2;s++) if(v.frets[s]!==null&&pc(s,v.frets[s])===x) return nOf(s,v.frets[s]);
    for(let s=b.s+1;s<=2;s++) if(v.frets[s]===null){const n=find(s,x); if(n) return n;}
    for(let s=b.s-2;s>=0;s--){const n=find(s,x); if(n) return n;}
  }
  for(const x of want) for(let s=b.s+1;s<=Math.min(5,b.s+2);s++) if(v.frets[s]!==null&&pc(s,v.frets[s])===x) return nOf(s,v.frets[s]);
  return b;
}
function walkTo(from,to){
  // a bass run: up to two scale notes stepping from this chord's bass toward the next chord's bass, on the low strings
  if(!to||to.m===from.m) return [];
  const up=to.m>from.m, ms=[];
  for(let m=Math.min(from.m,to.m)+1;m<Math.max(from.m,to.m);m++) if(dset().has(((m-capo()-cur.key)%12+12)%12)) ms.push(m);
  const pick=up?ms.slice(-2):ms.slice(0,2).reverse();
  return pick.map(m=>{let best=null; for(let s=0;s<=2;s++){const f=m-capo()-MIDI[s]; if(f<0||f>5) continue; const c=f+Math.abs(s-from.s)*1.5; if(!best||c<best.c) best={c,n:nOf(s,f)};} return best&&best.n;}).filter(Boolean);
}
function bgBar(style,p,next,bar,ci,head){
  // one bar of a bluegrass pattern over one chord; next is the chord the following bar starts on, when it's a new one
  const v=p.voicing, b=bassOf(v), a=altOf(p), out=[], at=(k,n,x)=>out.push({...x,ci,bar,k,n,bg:style,head:head&&k===0});
  if(style==='boom'){
    // boom-chuck: bass on 1 and 3, the treble strings strummed down on 2 and 4; into a new chord, the bass walks on 3 and 4
    const low=Math.max(b.s,a.s), chuck={frets:v.frets.map((f,s)=>s>low?f:null)};
    const w=next&&next.voicing?walkTo(b,bassOf(next.voicing)):[];
    at(0,4,{...b,pk:'↓'}); at(1,4,{chord:true,strum:'x',v:chuck,down:true});
    if(w.length===2){at(2,4,{...w[0],pk:'↓',walk:true}); at(3,4,{...w[1],pk:'↓',walk:true});}
    else{at(2,4,{...a,pk:'↓'}); if(w.length===1) at(3,4,{...w[0],pk:'↓',walk:true}); else at(3,4,{chord:true,strum:'x',v:chuck,down:true});}
  }else if(style==='roll'){
    // crosspicking: the top three strings of the shape rolled low to high in 8ths (3 + 3 + 2), the pick down on the beat, up on the and
    const S=v.frets.map((f,s)=>f===null?-1:s).filter(s=>s>=0).slice(-3);
    for(let k=0;k<8;k++){const s=S[k%3]??S[S.length-1]; at(k,8,{...nOf(s,v.frets[s]),pk:k%2?'↑':'↓'});}
  }else{
    // Travis picking: the thumb (p) alternates the root and the 5th on the beats, index (i) and middle (m) pick the G and B strings on the ands
    const T=[3,4].map(s=>v.frets[s]!==null?s:null), hi=v.frets.map((f,s)=>f===null||s<=Math.max(b.s,a.s)?-1:s).filter(s=>s>=0);
    const gS=T[0]??hi[0]??5, bS=T[1]??hi[hi.length-1]??5;
    for(let k=0;k<8;k++){
      if(k%2===0) at(k,8,{...(k%4===0?b:a),pk:'p'});
      else{const s=k%4===1?bS:gS; at(k,8,{...nOf(s,v.frets[s]),pk:s===bS?'m':'i'});}
    }
  }
  return out;
}
function barChords(){ // for each bar of the progression: which chord plays at a point in the bar (0 to 1)
  return Array.from({length:cur.nbars},(_,b)=>{const idx=cur.prog.map((p,i)=>p.bar===b?i:-1).filter(i=>i>=0);
    return idx.length?f=>idx.find(i=>f<cur.prog[i].to-1e-9)??idx[idx.length-1]:null;});
}
function withChord(ci,fn){const keep=cur.pci; setProgChord(ci); try{return fn();}finally{setProgChord(keep);}}
function progLine(){
  // a scale line over the changes. Run through: one pass of the pattern, root to root, while the chords go round underneath
  // (each pass picks up the progression where the last one stopped). Restart each chord: the pattern again from each
  // chord's root, one bar (or its share of a split bar) each, and the last bar steps to the key's root
  const L=4*D.sub, B=barChords(), sw=patFor(-1).swing, seq=[];
  if(D.over==='restart'&&D.prog!=='one'){
    const lines={}, lineOf=ci=>lines[ci]||(lines[ci]=withChord(ci,()=>{const r=D.resolve; D.resolve='chord'; try{return genLine();}finally{D.resolve=r;}}));
    for(let b=0;b<cur.nbars;b++){ if(!B[b]) continue; let prev=-1, s0=0;
      for(let k=0;k<L;k++){const ci=B[b](k/L); if(ci!==prev) s0=k; const X=lineOf(ci);
        seq.push(X.length?{...X[(k-s0)%X.length],ci,bar:b,k,n:L,sw,head:ci!==prev}:{rest:true,ci,bar:b,k,n:L,head:ci!==prev}); prev=ci;}}
    return seq.length?withChord(seq[seq.length-1].ci,()=>endOnRoot(seq,L)):seq;
  }
  const r=D.resolve; D.resolve='key'; dset.flat=true; let X; try{X=genLine();}finally{D.resolve=r; dset.flat=false;} // one line in the progression's scale, fitted to each chord below
  const nb=Math.max(1,Math.ceil(X.length/L)), b0=st.pbar||0;
  for(let b=0;b<nb;b++){ const f=B[(b0+b)%cur.nbars]; let prev=-1;
    for(let k=0;k<L;k++){const ci=f?f(k/L):0, j=b*L+k;
      seq.push(j<X.length?{...fitNote(X[j],ci),ci,bar:b,k,n:L,sw,head:ci!==prev}:{rest:true,ci,bar:b,k,n:L,head:ci!==prev}); prev=ci;}}
  return seq;
}
function fitNote(n,ci){
  // a note of the line over a chord that brings a note of its own: the scale's note of that degree moves a half step to it
  // (B♭ to B over G in C minor), on the same string when it can
  const S=cur.prog[ci]&&cur.prog[ci].pset, iv=((n.m-capo()-cur.key)%12+12)%12, B=cur.pset||cur.set;
  if(!S||S.has(iv)) return n;
  const d=[1,-1].find(x=>S.has((iv+x+12)%12)&&!B.has((iv+x+12)%12))??[1,-1].find(x=>S.has((iv+x+12)%12)); if(d===undefined) return n;
  let best=null; for(const s of [n.s,n.s-1,n.s+1]){const f=n.m+d-capo()-MIDI[s]; if(s<0||s>5||f<0||f>Math.max(NF,cur.hi)) continue; const c=Math.abs(f-n.f)+(s===n.s?0:3); if(!best||c<best.c) best={c,s,f};}
  return best?{...n,s:best.s,f:best.f,m:n.m+d}:n;
}
function endOnRoot(seq,L){
  // the loop's last bar: as much of its pattern as fits, then step through the box to the nearest key root
  const P=boxNotes(), at=n=>P.findIndex(p=>p.m===n.m), first=seq.length-L, last=seq.slice(first).filter(n=>!n.rest);
  if(!last.length||pc(last[last.length-1].s,last[last.length-1].f)===cur.key) return seq;
  const roots=P.map((p,i)=>pc(p.s,p.f)===cur.key?i:-1).filter(i=>i>=0); if(!roots.length) return seq;
  for(let t=last.length;t>=1;t--){
    const i=at(last[t-1]); if(i<0) continue;
    const r=roots.reduce((a,b)=>Math.abs(b-i)<Math.abs(a-i)?b:a), dir=Math.sign(r-i), walk=[];
    for(let j=i+dir;dir&&j!==r+dir;j+=dir) walk.push(P[j]);
    if(t+walk.length>L) continue;
    const notes=[...last.slice(0,t),...walk];
    for(let k=0;k<L;k++){const o=seq[first+k], n=notes[k]; seq[first+k]=n?{...n,ci:o.ci,bar:o.bar,k:o.k,n:o.n,sw:o.sw,head:o.head}:{rest:true,ci:o.ci,bar:o.bar,k:o.k,n:o.n,head:o.head};}
    return seq;
  }
  return seq;
}
function chordBox(pcs,P){
  // a chord's own notes in the box, one per pitch, sorted low to high: inside a box, wherever they sit (a tone outside
  // the scale, like G♯ in E over A minor, counts too); on the whole neck, beside the run's notes
  const out=[];
  if(!cur.whole){
    for(let s=0;s<6;s++)for(let f=cur.lo;f<=cur.hi;f++) if(pcs.has(pc(s,f))) out.push({s,f,m:MIDI[s]+capo()+f});
  }else if(P.length){
    for(let m=P[0].m;m<=P[P.length-1].m;m++){ if(!pcs.has(((m-capo())%12+12)%12)) continue;
      const own=P.find(n=>n.m===m); if(own){out.push(own); continue;}
      const nb=P.reduce((a,b)=>Math.abs(b.m-m)<Math.abs(a.m-m)?b:a);
      for(const s of [nb.s,nb.s+1,nb.s-1]){const f=m-capo()-MIDI[s]; if(s>=0&&s<6&&f>=0&&f<=NF){out.push({s,f,m,lo:nb.lo}); break;}}
    }
  }
  out.sort((a,b)=>a.m-b.m||b.s-a.s);
  return out.filter((n,i)=>i===0||n.m!==out[i-1].m);
}
function progTones(){
  // chord tones over the changes: each chord's own notes in the box, bar by bar. The first bar starts on the first
  // chord's lowest root; every later one starts on the tone of its chord closest to the last note, so the line moves
  // smoothly instead of jumping back to each root. Arpeggio runs on through the tones and turns at the box's edges;
  // enclose and the walk pass through the scale's notes on the way.
  const P0=boxNotes(), L=4*D.sub, B=barChords(), sw=patFor(-1).swing, seq=[], PB={}, Pof=ci=>PB[ci]||(PB[ci]=withChord(ci,boxNotes));
  if(P0.length<2) return [];
  let last=null, dir=1;
  const segment=(ci,len)=>{ // one chord's share of a bar, through the scale it takes while it sounds
    const P=Pof(ci), T=chordBox(cur.prog[ci].pcs,P); if(!T.length) return Array(len).fill(null);
    const ti=n=>T.findIndex(t=>t.m===n.m);
    let j;
    if(!last){j=T.findIndex(t=>pc(t.s,t.f)===cur.prog[ci].ch.root); if(j<0) j=0;}
    else{ const C=T.length>1?T.filter(t=>t.m!==last.m):T; // a tone the last chord shares moves on rather than repeating
      const t=C.reduce((a,b)=>{const da=Math.abs(a.m-last.m), db=Math.abs(b.m-last.m); return db<da||(db===da&&Math.sign(b.m-last.m)===dir)?b:a;}); j=ti(t);}
    const step=()=>{let k=j+dir; if(k<0||k>=T.length){dir=-dir; k=j+dir;} j=Math.max(0,Math.min(T.length-1,k)); return T[j];};
    const out=[];
    if(D.pattern==='enclose'){ // the scale note above, the one below, then land on the tone; what doesn't fit a cell carries on through the tones
      let t=T[j];
      while(out.length<len){
        const up=P.find(n=>n.m>t.m), dn=[...P].reverse().find(n=>n.m<t.m), cell=[up,dn].filter(Boolean);
        if(out.length+cell.length+1<=len) out.push(...cell,t); else out.push(t);
        if(out.length<len) t=step();
      }
    }else if(D.pattern==='walk'){ // every beat lands on a tone of the chord; scale notes pass between
      let n=T[j];
      for(let k=0;k<len;k++){
        if(k>0&&k%D.sub===0){const near=T.filter(t=>Math.abs(t.m-n.m)<=5&&t.m!==n.m); n=near.length?near[rnd(near.length)]:T[rnd(T.length)];}
        else if(k>0){const i=P.findIndex(p=>p.m>=n.m), at=i<0?P.length-1:i; n=P[Math.max(0,Math.min(P.length-1,at+[-2,-1,1,2][rnd(4)]))];}
        out.push(n);
      }
    }else{ out.push(T[j]); while(out.length<len) out.push(step()); }
    last=out[out.length-1]; return out;
  };
  for(let b=0;b<cur.nbars;b++){ if(!B[b]) continue;
    const ks=[]; for(let k=0;k<L;k++) ks.push(B[b](k/L));
    for(let k=0;k<L;){const ci=ks[k]; let e=k; while(e<L&&ks[e]===ci) e++;
      segment(ci,e-k).forEach((n,j)=>seq.push(n===null?{rest:true,ci,bar:b,k:k+j,n:L,head:!j}:{...n,ci,bar:b,k:k+j,n:L,sw,head:!j}));
      k=e;}
  }
  return seq;
}
function techMarks(seq,prog){
  // strict alternate picking: down on every beat and every and, up in between; slurs: on each string, notes go in pairs,
  // the first picked and the second hammered on (going up) or pulled off (going down), counted from the low end of the
  // string, so an open string starts a hammer-on and ends a pull-off. Rests and strums break a run.
  if(D.tech==='altpick') return seq.map((n,j)=>n.rest||n.chord?n:{...n,pk:(prog?n.k:j)%2?'↑':'↓'});
  if(D.tech!=='slurs') return seq;
  seq=seq.map(n=>({...n}));
  const note=n=>n&&!n.rest&&!n.chord;
  for(let i=0;i<seq.length;){
    if(!note(seq[i])){i++; continue;}
    const up=i+1<seq.length&&note(seq[i+1])&&seq[i+1].m>seq[i].m; let j=i;
    while(j+1<seq.length&&note(seq[j+1])&&seq[j+1].s===seq[i].s&&(seq[j+1].m>seq[j].m)===up) j++;
    const L=j-i+1;
    for(let k=1;k<L;k++) if(up?k%2===1:(L-1-k)%2===0) seq[i+k].sl=up?'h':'p';
    i=j+1;}
  return seq;
}
function genProg(){
  // every chord gets a bar of the strum pattern, a bar of arpeggio, or both; steps carry their own length (n per bar)
  // a split bar changes chord partway through: each step plays whichever chord covers it (head marks a chord's first step)
  if(!cur.prog) return [];
  if(D.plan==='line') return techMarks(progLine(),true);
  if(D.plan==='tones') return techMarks(progTones(),true);
  const seq=[]; let bar=0;
  // triads: strum each once on the bar's first beat, strum the pattern, or pick its three notes
  const tri=D.plan==='triads', doStrum=tri?D.tplay==='pattern':strums(D), doPick=tri?D.tplay==='pick':picks(D), bgS=!tri&&D.sbg==='boom', bgP=!tri&&D.pick!=='arp';
  for(let b=0;b<cur.nbars;b++){
    const idx=cur.prog.map((p,i)=>p.bar===b?i:-1).filter(i=>i>=0); if(!idx.length) continue;
    const at=f=>idx.find(i=>f<cur.prog[i].to-1e-9)??idx[idx.length-1];
    const P=patFor(cur.prog[idx[0]].part), voiced=idx.every(i=>cur.prog[i].voicing);
    // a bar split between chords falls back to the strum pattern or the arpeggio
    const one=voiced&&idx.length===1, i=idx[0], nx=cur.prog.find(q=>q.bar===(b+1)%cur.nbars), nxt=D.plan==='strum'&&nx&&nx.ch.name!==cur.prog[i].ch.name?nx:null;
    if(tri&&D.tplay==='once'&&voiced){let prev=-1;
      for(let k=0;k<4;k++){const ci=at(k/4); seq.push(ci!==prev?{chord:true,strum:'x',ci,bar,k,n:4,head:true,down:true}:{rest:true,ci,bar,k,n:4}); prev=ci;} bar++; continue;}
    if(doStrum&&bgS&&one){seq.push(...withChord(i,()=>bgBar('boom',cur.prog[i],nxt,bar,i,true))); bar++;} // in Strum, then pick the next bar is the same chord, so no walk
    else if(doStrum&&voiced){ let prev=-1;
      for(let k=0;k<P.res;k++){const ci=at(k/P.res); seq.push({chord:true,strum:stepKind(P.steps[k]),down:stepDown(P.steps[k],k),ci,bar,k,n:P.res,sw:P.swing,live:!!P.live,head:ci!==prev}); prev=ci;} bar++; }
    if(doPick&&bgP&&one){seq.push(...withChord(i,()=>bgBar(D.pick,cur.prog[i],null,bar,i,true))); bar++; continue;}
    if(doPick||!voiced){
      const A={}, L=4*D.sub; idx.forEach(i=>A[i]=withChord(i,()=>arpNotes(cur.prog[i])));
      if(!idx.some(i=>A[i].length)) continue;
      let prev=-1, s0=0;
      for(let k=0;k<L;k++){const ci=at(k/L); if(ci!==prev) s0=k; const a=A[ci];
        seq.push(a.length?{...a[(k-s0)%a.length],ci,bar,k,n:L,sw:P.swing,head:ci!==prev}:{rest:true,ci,bar,k,n:L,head:ci!==prev}); prev=ci;}
      bar++; }
    if(D.plan==='mix'&&voiced){ // then a bar of scale run over the same chord, leading into the next one
      const nci=cur.prog.findIndex(q=>q.bar===(b+1)%cur.nbars), L=4*D.sub, R=withChord(i,()=>runBar(i,nci<0?i:nci,L));
      let prev=-1; for(let k=0;k<L;k++){const ci=at(k/L); seq.push(R[k]?{...R[k],run:true,ci,bar,k,n:L,sw:P.swing,head:ci!==prev}:{rest:true,ci,bar,k,n:L,head:ci!==prev}); prev=ci;}
      bar++; }
  }
  if(D.plan==='mix'&&TECH[D.tech]){ // the technique marks only the scale-run bars
    const m=techMarks(seq.map(n=>n.run?n:{...n,chord:true,keep:1}),true); return m.map((n,j)=>n.keep?seq[j]:n);}
  return seq;
}
function runBar(ci,nci,L){
  // a scale run of L notes, one scale step at a time through the box: it starts on the chord's root (the bass note you
  // just strummed when the box has it) and ends on a note of the next chord, its bass note when the steps allow, so the
  // run leads into the change. Spare steps go away from the target first, or past it and back.
  const P=boxNotes(), n=P.length, here=cur.prog[ci], next=cur.prog[nci];
  if(n<2) return [];
  const iOf=m=>P.findIndex(p=>p.m===m), bassM=v=>{if(!v) return null; const s=v.frets.findIndex(f=>f!==null); return s<0?null:MIDI[s]+capo()+v.frets[s];};
  const roots=P.map((p,i)=>pc(p.s,p.f)===here.ch.root?i:-1).filter(i=>i>=0);
  let a=iOf(bassM(here.voicing));
  if(a<0){const bm=bassM(here.voicing)??P[0].m; a=roots.length?roots.reduce((x,y)=>Math.abs(P[y].m-bm)<Math.abs(P[x].m-bm)?y:x):0;}
  const want=bassM(next.voicing)??P[a].m, tb=iOf(want);
  const tones=P.map((p,i)=>next.pcs.has(pc(p.s,p.f))?i:-1).filter(i=>i>=0);
  const tiers=[tb>=0?[tb]:[],tones.filter(i=>pc(P[i].s,P[i].f)===next.ch.root),tones].map(T=>T.slice().sort((x,y)=>Math.abs(P[x].m-want)-Math.abs(P[y].m-want)));
  const path=t=>{
    const d=Math.abs(t-a), extra=L-1-d; if(extra<0||extra%2) return null;
    const e=extra/2, dir=t>a?1:t<a?-1:(a+e<n?1:-1);
    for(let x=e;x>=0;x--){ // x steps away from the target first, the rest past it and back
      const lo=a-dir*x, over=t+dir*(e-x);
      if(lo<0||lo>=n||over<0||over>=n) continue;
      const out=[]; let i=a; out.push(i);
      for(let k=0;k<x;k++){i-=dir; out.push(i);}
      while(i!==over){i+=dir; out.push(i);}
      while(i!==t){i-=dir; out.push(i);}
      if(out.length===L) return out.map(j=>P[j]);
    }
    return null;
  };
  for(const T of tiers) for(const t of T){const r=path(t); if(r) return r;}
  return [];
}
function genSeq(){
  if(D.line==='prog') return genProg();
  let seq=techMarks(genLine());
  if(!D.pad||!cur.voicing||!seq.length){ // rests after the last root fill out its bar, so every pass starts on beat 1
    while(seq.length%(4*D.sub)) seq.push({rest:true}); return seq;}
  // Chord each bar: every bar opens with the chord on beat 1, and the line fills beats 2 to 4
  const out=[], per=3*D.sub; let i=0;
  while(i<seq.length){
    out.push({chord:true}); for(let r=1;r<D.sub;r++) out.push({rest:true});
    const chunk=seq.slice(i,i+per); i+=per;
    out.push(...chunk); for(let r=chunk.length;r<per;r++) out.push({rest:true});
  }
  return out;
}
function genLine(){
  // every drill starts and ends on a root: it steps in from the nearest root, and from its last note steps through
  // the box's scale notes to the nearest root (the key's root, or the chord's when that's chosen)
  const P=boxNotes(), home=D.resolve==='chord'?cur.chord.root:cur.key;
  const roots=P.map((p,k)=>pc(p.s,p.f)===home?k:-1).filter(k=>k>=0);
  const near=i=>roots.reduce((a,b)=>{const da=Math.abs(a-i),db=Math.abs(b-i);return db<da||(db===da&&b<a)?b:a;});
  let seq=genRaw();
  if(!seq.length||!roots.length) return seq;
  if(['updown','altpick','slurs'].includes(D.pattern)&&P.length>1){ // from the lowest root up to the top, down to the bottom, and back up to the root
    const r=roots[0]; seq=[...P.slice(r),...P.slice(0,-1).reverse(),...P.slice(1,r+1)];
  }else{
    const f=P.findIndex(p=>p.m===seq[0].m);
    if(f>=0){const r=near(f), dir=Math.sign(f-r), lead=[]; for(let i=r;i!==f;i+=dir) lead.push(P[i]); seq=[...lead,...seq];}
  }
  let i=P.findIndex(p=>p.m===seq[seq.length-1].m);
  if(i<0) return seq;
  const best=near(i), dir=Math.sign(best-i);
  while(i!==best){i+=dir; seq.push(P[i]);}
  return seq;
}
function genRaw(){
  const P=boxNotes(), n=P.length, seq=[];
  if(n<2) return P;
  const isC=p=>cur.chordPcs.has(pc(p.s,p.f));
  const upDown=X=>X.length<2?X:[...X,...X.slice(1,-1).reverse()];
  // patterns start on the lowest root (the key's, or the chord's when that's chosen), climb to the top, come down to the
  // bottom and climb back to that root, so a pass starts and ends on it with no lead-in
  const home=D.resolve==='chord'?cur.chord.root:cur.key, isH=p=>pc(p.s,p.f)===home;
  const r=Math.max(0,P.findIndex(isH));
  const fromRoot=(X,h)=>X.length<2||h<0?upDown(X):[...X.slice(h),...X.slice(0,-1).reverse(),...X.slice(1,h+1)];
  const groups=g=>{for(let i=r;i+g<=n;i++)for(let k=0;k<g;k++)seq.push(P[i+k]);
    for(let i=n-1;i-g+1>=0;i--)for(let k=0;k<g;k++)seq.push(P[i-k]);
    for(let i=0;i+g-1<=r;i++)for(let k=0;k<g;k++)seq.push(P[i+k]);};
  switch(D.pattern){
    case 'updown': case 'altpick': case 'slurs': return upDown(P);
    case 'strings':
      for(let a=0;a<5;a++){const X=P.filter(p=>p.s===a||p.s===a+1); if(X.length) (seq.length?upDown(X):fromRoot(X,X.findIndex(isH))).forEach(p=>{if(p!==seq[seq.length-1]) seq.push(p);});} // the first pair starts from its root; no note twice in a row
      return seq;
    case 'thirds':
      for(let i=r;i+2<n;i++) seq.push(P[i],P[i+2]);
      for(let i=n-1;i-2>=0;i--) seq.push(P[i],P[i-2]);
      for(let i=0;i+2<=r;i++) seq.push(P[i],P[i+2]);
      return seq;
    case 'g3': groups(3); return seq;
    case 'g4': groups(4); return seq;
    case 'arp':{const X=P.filter(isC); return fromRoot(X,X.findIndex(isH));}
    case 'enclose':{
      const ks=P.map((p,i)=>isC(p)?i:-1).filter(i=>i>=0);
      const cell=k=>[P[k+1],P[k-1],P[k]].filter(Boolean);
      fromRoot(ks,ks.findIndex(k=>isH(P[k]))).forEach(k=>seq.push(...cell(k)));
      return seq;
    }
    case 'walk':{
      const ks=P.map((p,i)=>isC(p)?i:-1).filter(i=>i>=0);
      const kh=ks.filter(k=>isH(P[k])); let pos=kh.length?kh[rnd(kh.length)]:ks[rnd(ks.length)]; const len=D.sub*8;
      for(let j=0;j<len;j++){
        if(j&&j%D.sub===0){const near=ks.filter(k=>Math.abs(k-pos)<=3&&k!==pos); pos=near.length?near[rnd(near.length)]:ks[rnd(ks.length)];}
        else{const steps=[-2,-1,1,2]; pos=Math.max(0,Math.min(n-1,pos+steps[rnd(4)]));}
        seq.push(P[pos]);
      }
      return seq;
    }
  }
  return P;
}
function regen(){
  st.pbar=0; st.seq=genSeq();
  if(st.playing){met.k=0; met.step=0; logStop(); logStart(); const T=lsDrillTake(); if(T) T.pass++;} // restart the drill on the next step, counted as a fresh downbeat
  st.paused=false; st.resumeK=0;
  render();
}

