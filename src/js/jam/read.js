// ---- reading a jam: a grid, a key, chords, phrases; the transcript as a song the highway plays
const JM_STD=[3840,2880,1920,1440,960,720,480,360,240,180,120], JM_TOK={3840:'1',2880:'2.',1920:'2',1440:'4.',960:'4',720:'8.',480:'8',360:'16.',240:'16',180:'32.',120:'32'};
const JM_SCALES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],mixo:[0,2,4,5,7,9,10]};
function jmChordName(ms,sp){ // pitches struck together (low first) → a chord name, the way Explore names them (lowest note the root when it can be), or null
  const pcs=[...new Set(ms.map(m=>m%12))], bass=ms[0]%12; if(pcs.length<2) return null; let best=null;
  for(const r of pcs){ const rel=pcs.map(p=>(p-r+12)%12).sort((a,b)=>a-b), j=rel.join();
    CB_NAMING.forEach(([suf,iv],i)=>{ const no5=iv.includes(7)&&iv.length>3&&!rel.includes(7)&&rel.concat(7).sort((a,b)=>a-b).join()===iv.join();
      if(j!==iv.join()&&!no5) return; const sc=(no5?1:0)+(r!==bass?2:0)+i*0.01; if(!best||sc<best.sc) best={sc,root:r,suf}; }); }
  return best&&{root:best.root,suf:best.suf,name:sp(best.root)+best.suf+(best.root!==bass&&best.suf!=='5'?'/'+sp(bass):'')};
}
function jmSplit(pos,len){ // a length in ticks from pos (ticks into a 4/4 bar) as written values: halves and wholes on their beats, nothing across a beat off it
  const out=[]; while(len>=120){ let v=JM_STD.find(x=>x<=len&&(x>=1920?pos%1920===0&&(x<3840||pos===0):x>=960?pos%960===0:x<=960-pos%960));
    if(!v) v=120; out.push(v); pos+=v; len-=v; }
  return out;
}
const jmCount=(i,per)=>{ const n=2*per, b=Math.floor(i/n)+1, r=i%n, f=r/n; return `${b}${f===0?'':f===.25?'e':f===.5?'&':f===.75?'a':`+${r}/${n}`}`; };
const jmOct=m=>Math.floor(m/12)-1, jmOrd=n=>{const v=n%100; return n+(['th','st','nd','rd'][(v-20)%10]||['th','st','nd','rd'][v]||'th');};
function jmHint(){ try{ if(!(F.pos>=0)) return null; const p=(cur.pos||[]).find(p=>p.lo===F.pos); return p?{lo:p.lo,hi:p.hi}:{lo:F.pos,hi:F.pos+4}; }catch(e){ return null; } }
function jmAnalyse(meta){ // what fretmap keeps of a jam (meta.jn): the grid, the events on it with their frets, the key, chords per bar, phrases, and the summary
  const capo=meta.capo||0, tune=(meta.tune||MIDI).map(m=>m+capo), ev=jmEvents(jmClean(meta.notes||[]));
  if(ev.length<4) return {err:'fretmap heard fewer than 4 notes. Check the input and its level in Settings › Audio input, then try again.'};
  jmFrets(ev,tune,meta.hint||null);
  const tp=jmTempo(ev)||{u:375,unit:'8ths',per:2,a:ev[0].t,bpm:80,beat:750,sd:null,max:null,drift:null,swing:null,none:true};
  // the grid in steps of a 16th (8ths: 2 steps a unit; 16ths: 32nds; quarters: 8ths). A shuffle is written as straight 8ths, as swing
  // is: the first of each three triplets on the beat, the last on the "&" (the middle one, rare, on the "e")
  const per=tp.per, beatMs=tp.beat, sub=beatMs/(2*per), BAR=8*per, E=[];
  const stepOf=t=>{ if(!tp.shuf) return Math.round((t-tp.a)/sub); const k=Math.round((t-tp.a)/tp.u)-tp.rot, b=Math.floor(k/3), r=((k%3)+3)%3; return b*4+r; };
  const j00=stepOf(ev[0].t), j0=tp.shuf?Math.floor(j00/4)*4:j00; // a shuffle keeps its beats where they are; otherwise the first note is beat 1
  for(const e of ev){ let j=stepOf(e.t)-j0; const l=E[E.length-1]; const fr=(e.fr||[]).map(x=>[x.s,x.f]);
    if(l&&j<=l.j){ if(e.t-l.t<70){ fr.forEach(x=>{ if(!l.fr.some(y=>y[0]===x[0])) l.fr.push(x); }); l.d=Math.max(l.d,e.d); continue; } j=l.j+1; }
    E.push({j,t:Math.round(e.t),d:Math.round(e.d),a:e.a,fr,h:e.h}); }
  E.forEach((e,i)=>{ const nx=E[i+1]; e.len=Math.max(1,Math.min(nx?nx.j-e.j:1e9,Math.round(e.d/sub))); e.fr.sort((a,b)=>b[0]-a[0]); });
  const o0=tp.shuf?tp.a+(tp.rot+3*j0/4)*tp.u:tp.a+j0*sub, last=E[E.length-1], nb=Math.max(1,Math.ceil((last.j+last.len)/BAR)), midi=x=>tune[6-x[0]]+x[1];
  // the key: the notes by how long they ring (more on the beat), the chords per bar; then a blues or Mixolydian check, which a
  // major/minor ranking can't see (the E blues test take ranked as E major: its bent G reads as G♯)
  const sp0=spellIn(0,JM_SCALES.major), bars=[];
  for(let b=0;b<nb;b++){ const C={}; E.filter(e=>Math.floor(e.j/BAR)===b).forEach(e=>{ const ms=e.fr.map(midi).sort((x,y)=>x-y); if(ms.length<2) return; const c=jmChordName(ms,sp0); if(c&&(new Set(ms.map(m=>m%12)).size>=3||c.suf==='5')){ const k=c.root+'|'+c.suf; (C[k]=C[k]||{c,n:0}).n++; } });
    const top=Object.values(C).sort((x,y)=>y.n-x.n)[0]; bars.push(top?{root:top.c.root,suf:top.c.suf,ms:top.c,n:top.n}:null); }
  const W=Array(12).fill(0), D={notes:[],chords:[],first:midi(E[0].fr[E[0].fr.length-1]||[6,0])%12,last:null};
  E.forEach(e=>e.fr.forEach(x=>{ const w=Math.min(e.d,2000)/1000+0.05, pc=midi(x)%12; W[pc]+=w; D.notes.push({pc,w,down:e.j%(2*per)===0}); }));
  bars.forEach(c=>{ if(c){ const iv=(CB_NAMING.find(t=>t[0]===c.suf)||['',[0,7]])[1]; D.chords.push({root:c.root,pcs:iv.map(i=>(i+c.root)%12),minor:/^m(?!aj)/.test(c.suf),w:1}); D.last={root:c.root,minor:/^m(?!aj)/.test(c.suf)}; } });
  let K=null; try{ K=keyRank(D); }catch(e){ K=null; }
  const tot=W.reduce((a,b)=>a+b,0)||1; let root=K?K.key:W.indexOf(Math.max(...W)), minor=K?!!K.minor:false;
  const s=i=>W[(root+i)%12]/tot; let kind=minor?'minor':'major';
  if(!minor&&s(10)>=0.04&&s(10)>2*s(11)) kind=s(3)>=0.03||s(6)>=0.03?'blues':'mixo';
  if(minor&&s(4)>=0.06&&s(10)>=0.04){ kind=s(4)>s(3)?'mixo':'blues'; } // a dominant sound with both 3rds: still the blues
  const A=kind==='minor'?JM_SCALES.minor:kind==='major'?JM_SCALES.major:JM_SCALES.mixo, sp=spellIn(root,A), rn=sp(root);
  const kname=kind==='blues'?`${rn} blues`:kind==='mixo'?`${rn} Mixolydian`:keyText(root,minor);
  const deg=[...Array(12).keys()].map(i=>({i,v:s(i)})).filter(x=>x.v>=0.01).sort((a,b)=>b.v-a.v);
  const share=S=>Math.round(S.reduce((a,i)=>a+s(i),0)*100);
  const sh={scale:share(A),minPent:share([0,3,5,7,10]),majPent:share([0,2,4,7,9]),blues:share([0,3,5,6,7,10])};
  const bend=(kind==='blues'||kind==='mixo')&&s(4)>=0.02&&(s(3)>=0.01||kind==='blues')?`${sp(root+4)} may be a bent ${sp(root+3)}: a quick bend reads as the note it reaches`:'';
  const chords=bars.map(c=>c?sp(c.root)+c.suf:null);
  // phrases: a gap of two beats or 0.7 s between notes starts a new one
  const gap=Math.max(2*beatMs,700), ph=[]; E.forEach((e,i)=>{ if(!i||e.t-(E[i-1].t)>=gap) ph.push({i,j:e.j,n:0}); ph[ph.length-1].n++; });
  const onOne=ph.filter(p=>p.j%BAR===0).length, starts=ph.map(p=>jmCount(p.j%BAR,per));
  const pos={}; E.forEach(e=>{ const open=e.fr.some(x=>x[1]===0), k=e.h==null?'?':open&&e.h<=3?'open':String(e.h); pos[k]=(pos[k]||0)+1; });
  const posL=Object.entries(pos).filter(([k])=>k!=='?').sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>`${k==='open'?'open position':`${jmOrd(+k)} position`} ${Math.round(n/E.length*100)}%`);
  const all=E.flatMap(e=>e.fr.map(midi)), lo=Math.min(...all), hi=Math.max(...all), nm=m=>sp(m%12)+jmOct(m);
  const onB=E.filter(e=>e.j%(2*per)===0).length, off8=E.filter(e=>e.j%(2*per)===per).length, fast=E.filter((e,i)=>i&&e.t-E[i-1].t<sub*1.2).length;
  const secs=meta.secs||0, sw=tp.swing;
  const sum=[
    `${minSec(secs)} of playing, ${E.length} notes or chords, ${nb} bar${nb>1?'s':''} of 4/4 as fretmap counts it.`,
    tp.none?'Too few notes to find a beat: shown at 80 bpm.':`Tempo about ${Math.round(tp.bpm)} bpm, from your playing (${tp.unit} fit best). Timing against that grid: spread ${tp.sd} ms, furthest ${tp.max} ms${tp.drift!=null&&Math.abs(tp.drift)>=2?`; it ${tp.drift>0?'sped up':'slowed down'} by about ${Math.abs(tp.drift)} bpm from the first half to the second`:''}.`,
    tp.shuf?`A shuffle: swung 8ths, long-short about ${Math.round((sw||0.67)*100)}:${100-Math.round((sw||0.67)*100)} (written as straight 8ths).`:per===2&&sw!=null?(sw>=0.56?`Swung 8ths: long-short about ${Math.round(sw*100)}:${100-Math.round(sw*100)}.`:`Straight 8ths (off-beats at ${Math.round(sw*100)}% of the beat).`):'',
    `Key: ${kname}${K?`, ${K.conf}`:''}. Notes by degree: ${deg.slice(0,7).map(x=>`${IV[x.i][0]} ${sp(root+x.i)} ${Math.round(x.v*100)}%`).join(', ')}.`,
    `In ${rn} minor pentatonic: ${sh.minPent}%; major pentatonic: ${sh.majPent}%; blues scale: ${sh.blues}%${kind==='blues'?'':`; ${kname}: ${sh.scale}%`}.`,
    bend?`${bend[0].toUpperCase()+bend.slice(1)}.`:'',
    chords.some(Boolean)?`Chords fretmap heard (bar: chord): ${chords.map((c,i)=>c&&`${i+1} ${c}`).filter(Boolean).join(', ')}; the other bars are single notes.`:'No chords: single notes throughout.',
    `${ph.length} phrase${ph.length>1?'s':''}; ${ph.length?Math.round(onOne/ph.length*100):0}% start on beat 1. Starts: ${starts.slice(0,12).join(', ')}${starts.length>12?'…':''}.`,
    `Rhythm: ${Math.round(onB/E.length*100)}% of notes on the beat, ${Math.round(off8/E.length*100)}% on the “&”, the rest in between; ${fast} quick pairs (hammer-ons, pull-offs or fast picking).`,
    `Range ${nm(lo)} to ${nm(hi)}. Hands: ${posL.join(', ')||'unclear'}.`].filter(Boolean);
  return {v:1,bpm:Math.round(tp.bpm*10)/10,unit:tp.unit,per,shuf:!!tp.shuf,o0:Math.round(o0),sub:Math.round(sub*100)/100,sd:tp.sd,max:tp.max,drift:tp.drift,swing:sw,none:!!tp.none,
    key:{root,minor,kind,name:kname,mode:kind==='minor'?5:kind==='mixo'||kind==='blues'?4:0,conf:K?K.conf:'unsure'},bend,share:sh,chords,phrases:ph.length,
    ev:E.map(e=>[e.j,e.len,e.t,e.d,e.a,e.fr]),bars:nb,sum,
    map:[[0,0,1],[Math.round(o0),0,1],[Math.round(o0+nb*BAR*sub),nb*4,1]]};
}
function jmSong(m){ // the jam as a song the highway plays: 4/4 bars on its own grid, notes held to the next note (or as long as they rang)
  const J=m.jn, per=J.per, BAR=8*per, TPS=960/(2*per), beats=[], capo=m.capo||0;
  for(let b=0;b<J.bars;b++){ let c=0; const put=(s0,s1,fr)=>{ let first=true, pos=s0*TPS; for(const d of jmSplit(s0*TPS,(s1-s0)*TPS)){
        beats.push({bar:b,t:b*3840+pos,d,voice:0,notes:fr?fr.map(([s,f])=>({s,f,...(first?{}:{tie:true})})):[],...(fr?{}:{rest:true})}); pos+=d; first=false; } };
    for(const [j,len,,,,fr] of J.ev.filter(x=>Math.floor(x[0]/BAR)===b)){ const s0=j-b*BAR, s1=Math.min(BAR,s0+len); if(s0>c) put(c,s0,null); put(s0,s1,fr); c=s1; }
    if(c<BAR) put(c,BAR,null); }
  const sp=spellIn(J.key.root,J.key.kind==='minor'?JM_SCALES.minor:J.key.kind==='major'?JM_SCALES.major:JM_SCALES.mixo);
  return {format:'tab',title:m.file,artist:'',tempo:Math.max(30,Math.min(260,Math.round(J.bpm))),tempos:[],bars:[...Array(J.bars).keys()].map(b=>({num:4,den:4,start:b*3840,len:3840})),
    tracks:[{name:'Jam',perc:false,beats,tuning:(m.tune||MIDI).slice().reverse(),frets:24,capo}],
    tabChords:J.chords.map((c,b)=>c&&{bar:b,t:b*3840,name:c}).filter(Boolean)};
}
