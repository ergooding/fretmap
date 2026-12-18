// ---------- the chord builder: where the root sits, then a chord on that root, then a voicing in that spot ----------
// Explore keeps one on the page, with step 1 on the big neck. Drill's progression builder opens one in a pop-up, a bar at a time.
const CB_TYPES=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['sus2',[0,2,7]],['sus4',[0,5,7]],['add9',[0,2,4,7]],
 ['6',[0,4,7,9]],['m6',[0,3,7,9]],['9',[0,2,4,7,10]],['7sus4',[0,5,7,10]],['m7♭5',[0,3,6,10]],['°7',[0,3,6,9]],['°',[0,3,6]],['+',[0,4,8]],['5',[0,7]]];
// the names a shape is checked against, so a shape is only offered when it reads as the chord picked (a G6 that is really Em7/G isn't)
const CB_NAMING=CB_TYPES.concat([['m(add9)',[0,2,3,7]],['m(maj7)',[0,3,7,11]],['+7',[0,4,8,10]],['maj9',[0,2,4,7,11]],['m9',[0,2,3,7,10]],['6/9',[0,2,4,7,9]],['add11',[0,4,5,7]]]);
const CB_SN=['6th','5th','4th','3rd','2nd','1st'];
const cbIv=suf=>(CB_TYPES.find(t=>t[0]===suf)||[0,[0,4,7]])[1];
const cbSp=p=>spellIn(cur.key,cur.A7)(p); // note names as the focus key spells them
const cbName=(root,suf)=>cbSp(root)+suf;
const cbCh=(root,suf)=>chordIn(cbName(root,suf),cur.key,letterOf(cbSp(cur.key)));
const cbSpotName=sp=>`${CB_SN[sp.s]} string, ${sp.f?'fret '+sp.f:'open'}`;
const cbFt=fr=>fr.map(x=>x==null?'x':x).join(fr.some(x=>x>9)?' ':'');
function cbSuf(name){ // a chord name's type, as one of the builder's: Bdim is B°, F♯m7b5 is F♯m7♭5
  const c=parseChord(name); if(!c) return null; const j=c.rel.slice().sort((a,b)=>a-b).join();
  const t=CB_TYPES.find(t=>t[1].join()===j); return t?t[0]:null;
}
function cbNameIt(fr,m){ // the simplest name for what sounds, with the lowest note as the root when it can be (m: each string's sounding pitch, when not the neck's)
  return cbNamePcs(cbChordIn.sounds(fr,m));
}
function cbChordIn(fr,m){ // frets as they sound → {N: pitch classes, lowest sounding first, ch: the chord named in the focus key (the bass after a slash when it
  // isn't the root), or null}. Explore's fretted-chord card and the tutor both name frets here.
  const N=cbChordIn.sounds(fr,m), nm=cbNameIt(fr,m); if(!nm) return {N,ch:null};
  const base=cbSp(nm.root)+nm.suf.replace('6/9','69'), tone=N[0]!==nm.root&&chordSpell(chordIn(base,cur.key,letterOf(cbSp(cur.key)))).find(x=>x.p===N[0]); // a chord tone in the bass is spelled from the chord's root: A/C♯, never A/D♭
  const ch=chordIn(base+(N[0]!==nm.root?'/'+(tone?tone.name:cbSp(N[0])):''),cur.key,letterOf(cbSp(cur.key)));
  if(ch&&ch.name) ch.name=ch.name.replace(/69(?=\/|$)/,'6/9');
  return {N,ch:ch||null};
}
cbChordIn.sounds=(fr,m)=>fr.map((f,s)=>f==null?null:{m:m&&m[s]!=null?m[s]:MIDI[s]+f,p:pc(s,f)}).filter(x=>x).sort((a,b)=>a.m-b.m).map(x=>x.p); // pitch classes, lowest sounding first (an open A under a 12th-fret low E is the bass), as the tutor's check reads the bass
function cbNamePcs(N){ // pitch classes as they sound, lowest first → {root, suf} (Explore's chord builder and Jam both name chords here)
  if(!N.length) return null;
  const pcs=[...new Set(N)], bass=N[0]; let best=null;
  for(const r of pcs){const rel=pcs.map(p=>(p-r+12)%12).sort((a,b)=>a-b), j=rel.join();
    CB_NAMING.forEach(([suf,iv],i)=>{const no5=iv.includes(7)&&iv.length>3&&!rel.includes(7)&&rel.concat(7).sort((a,b)=>a-b).join()===iv.join();
      if(j!==iv.join()&&!no5) return; const sc=(no5?1:0)+(r!==bass?2:0)+i*0.01;
      if(!best||sc<best.sc) best={sc,root:r,suf};});}
  return best;
}
function cbFing(fr){ // fingers 1 to 4, low fret first; a barre only when the notes on the lowest fret need one
  const F=fr.map((f,s)=>({f,s})).filter(x=>x.f>0); if(!F.length) return {n:0,fing:fr.map(()=>null),barre:null};
  const mn=Math.min(...F.map(x=>x.f)), at=F.filter(x=>x.f===mn), lo=at[0].s, hi=at[at.length-1].s;
  const under=fr.some((f,s)=>s>lo&&s<hi&&f!=null&&f<mn); // an open string or a lower note inside the barre would be stopped by it
  const barre=at.length>=2&&!under&&(F.length>4||at.length>=3);
  const fing=fr.map(()=>null); let k=1;
  if(barre){at.forEach(x=>fing[x.s]=1); k=2;}
  F.filter(x=>!(barre&&x.f===mn)).sort((a,b)=>a.f-b.f||a.s-b.s).forEach(x=>{fing[x.s]=k++;});
  return {n:k-1,fing,barre:barre?{f:mn,lo,hi}:null};
}
const cbCache={};
function cbVoicings(root,suf,rs,rf){
  // the root on string rs at fret rf is the bass: lower strings rest, each higher string rests or plays a chord tone near the root.
  // Every chord tone sounds (a 7th, 6th or 9th chord may leave out its 5th), fretted notes span four frets, four fingers at most.
  const key=[root,suf,rs,rf].join('|'); if(cbCache[key]) return cbCache[key];
  const iv=cbIv(suf), tones=iv.map(x=>(root+x)%12), opt5=iv.length>3&&iv.includes(7);
  const lo=Math.max(0,rf-3), hi=Math.min(15,rf+4), out=[];
  const opts=s=>{if(s<rs) return [null]; if(s===rs) return [rf]; const L=[null]; for(let f=lo;f<=hi;f++) if(tones.includes(pc(s,f))) L.push(f); if(lo>0&&rf<=4&&tones.includes(OPEN[s])) L.push(0); return L;};
  const O=[0,1,2,3,4,5].map(opts), fr=[];
  (function rec(s){
    if(s===6){
      const snd=fr.filter(f=>f!=null); if(snd.length<3) return;
      const fz=fr.filter(f=>f>0), span=fz.length?Math.max(...fz)-Math.min(...fz):0; if(span>3) return;
      let top=5; while(fr[top]==null) top--;
      const inner=fr.slice(rs,top+1).filter(f=>f==null).length; if(inner>1) return;
      const have=new Set(fr.map((f,i)=>f==null?null:pc(i,f)).filter(x=>x!=null));
      const miss=tones.filter(t=>!have.has(t)); if(miss.length&&!(opt5&&miss.length===1&&miss[0]===(root+7)%12)) return;
      const fg=cbFing(fr); if(fg.n>4) return;
      const nm=cbNameIt(fr); if(!nm||nm.root!==root||nm.suf!==suf) return;
      out.push({fr:[...fr],fg,miss:miss.length,snd:snd.length,inner,span});
      return;
    }
    for(const f of O[s]){fr[s]=f; rec(s+1);}
  })(0);
  // the most useful first: more strings, no gaps, every tone, a small stretch; open strings far from the nut sound odd; a power chord is best on three strings
  out.forEach(v=>{const mx=Math.max(0,...v.fr.filter(f=>f>0)); v.score=(suf==='5'?-Math.abs(v.snd-3)*3:v.snd*3)-v.inner*4-v.miss*3-v.span-v.fg.n*0.5+(v.fg.barre?0.5:0)-(v.fr.includes(0)&&mx>=5?4:0);});
  out.sort((a,b)=>b.score-a.score);
  const seen=new Set(), keep=[]; for(const v of out){const k=v.fr.join(); if(!seen.has(k)){seen.add(k); keep.push(v);} if(keep.length>=6) break;}
  return cbCache[key]=keep;
}
function cbDescribe(v){
  const p=[v.snd===6?'All 6 strings':`${v.snd} strings`];
  if(v.fg.barre) p.push(`barre at ${v.fg.barre.f}`);
  if(v.fr.includes(0)) p.push('open strings');
  if(v.inner) p.push('one string muted inside');
  if(v.miss) p.push('no 5th');
  return p.join(' · ');
}
function cbSpots(root){const out=[]; for(const s of [0,1,2]) for(let f=0;f<=12;f++) if(pc(s,f)===root) out.push({s,f}); return out;} // 6th string first, then 5th, then 4th, low to high on each
function cbFirst(root,suf,near){ // a spot and voicing for a chord, closest to fret `near` (lowest first without one)
  const L=cbSpots(root).map(sp=>({spot:sp,v:cbVoicings(root,suf,sp.s,sp.f)[0]})).filter(x=>x.v);
  if(!L.length) return null;
  const at=x=>{const fz=x.v.fr.filter(f=>f>0); return fz.length?(Math.min(...fz)+Math.max(...fz))/2:0;};
  L.sort((a,b)=>near==null?a.spot.f-b.spot.f||a.spot.s-b.spot.s:Math.abs(at(a)-near)-Math.abs(at(b)-near)||a.spot.s-b.spot.s);
  return L[0];
}
function cbFrom(name,frets){ // a chord and its frets as a bar of the builder: its root spot when the bass is the root on the 6th, 5th or 4th string
  const c=parseChord(name), suf=cbSuf(name)??(c&&c.rel.includes(3)&&!c.rel.includes(4)?'m':''), root=c?c.root:cur.key;
  if(!frets){const ff=cbFirst(root,suf); return {root,suf,spot:ff&&ff.spot,fr:ff&&ff.v.fr};}
  const s=frets.findIndex(f=>f!==null), spot=s>=0&&s<=2&&pc(s,frets[s])===root&&frets[s]<=12?{s,f:frets[s]}:null;
  return {root,suf,spot,fr:frets.slice()};
}
function cbMove(fr,d){ // a shape moved d frets, kept on the neck
  let x=fr.map(f=>f==null?null:f+d); const fz=x.filter(f=>f!=null);
  if(fz.length&&Math.min(...fz)<0) x=x.map(f=>f==null?null:f+12);
  const gz=x.filter(f=>f!=null); if(gz.length&&Math.max(...gz)>15&&Math.min(...gz)>=12) x=x.map(f=>f==null?null:f-12);
  return x;
}
