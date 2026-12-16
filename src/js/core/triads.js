// ---------- triads: the chord's three notes, one on each of three neighbouring strings ----------
const INV_NAME=['Root position','1st inversion','2nd inversion'];
const tStrings=k=>(TSTR.find(x=>x[0]===k)||TSTR[0])[2];
const tSetName=k=>(TSTR.find(x=>x[0]===k)||TSTR[0])[1];
// each CAGED shape as frets from its root, low E to high e (x: not played): a triad lives inside the shape that has all three of its notes
const CAGED_T={maj:[['C',[null,0,-1,-3,-2,-3]],['A',[null,0,2,2,2,0]],['G',[0,-1,-3,-3,-3,0]],['E',[0,2,2,1,0,0]],['D',[null,null,0,2,3,2]]],
  min:[['Cm',[null,0,-2,-3,-2,0]],['Am',[null,0,2,2,1,0]],['Gm',[0,-2,-3,-3,0,0]],['Em',[0,2,2,0,0,0]],['Dm',[null,null,0,2,3,1]]]};
function triadShape(ch,fr){ // the chord's CAGED shape that holds this triad (C's A shape), or ''
  const r=ch.rel, fam=r[1]===4&&r[2]===7?'maj':r[1]===3&&r[2]===7?'min':null; if(!fam||!tunCaged()) return '';
  fr=actToRef(fr); const pc=pcRef; // the CAGED shapes are read on the standard-intervals neck
  // C and D shapes share their top-string triads an octave apart: the shape whose root sits lower on the neck names it
  let best=null;
  for(const [nm,off] of CAGED_T[fam]){const rs=off.findIndex(o=>o!==null);
    for(let rf=0;rf<=NF;rf++){ if(pc(rs,rf)!==ch.root) continue;
      if(off.some(o=>o!==null&&rf+o<0)) continue;
      if(fr.every((f,s)=>f===null||off[s]!==null&&rf+off[s]===f)&&(!best||rf<best.rf)) best={nm:nm.replace(/m$/,''),rf};}}
  return best?best.nm:'';
}
function triadList(ch,key){
  // every close triad of the chord on these strings, up to fret 15, low to high: one chord note per string, within 4 frets
  const S=tStrings(key), r=ch.rel; if(!r||r.length<3) return [];
  const T=[0,1,2].map(i=>(ch.root+r[i])%12), out=[], seen=new Set();
  const at=(s,p)=>{const L=[]; for(let f=0;f<=NF;f++) if(pc(s,f)===p) L.push(f); return L;};
  for(const perm of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]])
    for(const a of at(S[0],T[perm[0]])) for(const b of at(S[1],T[perm[1]])) for(const c of at(S[2],T[perm[2]])){
      const f3=[a,b,c], fz=f3.filter(f=>f>0); if(fz.length&&Math.max(...fz)-Math.min(...fz)>4) continue;
      if(f3.some(f=>f===0)&&fz.some(f=>f>4)) continue;
      const fr=[null,null,null,null,null,null]; S.forEach((s,i)=>fr[s]=f3[i]);
      const id=fr.join(); if(seen.has(id)||!fingering(fr)) continue; seen.add(id);
      out.push({frets:fr,inv:perm[0],degs:perm,lo:Math.min(...f3),hi:Math.max(...f3),shape:triadShape(ch,fr)});
    }
  return out.sort((x,y)=>x.lo-y.lo||x.hi-y.hi);
}
function triadInBox(v,lo,hi){return v.frets.every(f=>f===null||(f>0?f>=lo&&f<=hi:lo<=1));}
function triadPick(ch,prev,o={}){
  // the triad to play: in the box when one fits, of the inversion asked for; Closest moves the least from the last chord,
  // All in turn goes root, 1st, 2nd up the neck, one a pass
  const key=o.str||D.tstr, inv=o.inv||D.tinv, L=triadList(ch,key); if(!L.length) return null;
  const lo=o.lo??cur.lo, hi=o.hi??cur.hi, whole=o.whole??cur.whole, mid=whole?5:(lo+hi)/2;
  const avg=v=>v.frets.filter(f=>f!==null).reduce((a,f)=>a+f,0)/3, far=v=>Math.abs(avg(v)-mid);
  const box=whole?L:L.filter(v=>triadInBox(v,lo,hi)), P=box.length?box:L, near=A=>A.slice().sort((x,y)=>far(x)-far(y))[0];
  const I={root:0,'1st':1,'2nd':2}[inv];
  if(I!==undefined){const A=P.filter(v=>v.inv===I); return near(A.length?A:L.filter(v=>v.inv===I))||near(P);}
  if(inv==='turn'){
    const r0=L.indexOf(near(P.filter(v=>v.inv===0).length?P.filter(v=>v.inv===0):L.filter(v=>v.inv===0))||near(P)), k=(o.turn??st.tturn??0)%3;
    let i=r0+k; if(i>=L.length) i=Math.max(0,i-3); return L[i];
  }
  if(!prev) return near(P.filter(v=>v.inv===0).length?P.filter(v=>v.inv===0):P);
  const d=v=>v.frets.reduce((a,f,s)=>a+(f===null?0:Math.abs(f-(prev.frets[s]??f))),0);
  return P.slice().sort((x,y)=>d(x)-d(y)||far(x)-far(y))[0];
}
const triName=ch=>{const r=ch.rel, q=r&&r.length>=3?QUAL[`${r[1]},${r[2]}`]:null; return (ch.name.match(/^[A-G][♭♯#b]*/)||[''])[0]+(q??'');}; // G7's triad is G
const triadVoicing=v=>v&&{name:`${INV_NAME[v.inv]} on ${tSetName(D.tstr)}`,frets:v.frets,tri:v};
function qname(q,rel){return q!==null?q:'('+rel.slice(1).map(x=>IV[x][0]).join(' ')+')';}
function buildChords(){
  const key=cur.key, A=[...cur.set].sort((a,b)=>a-b);
  if(A.length===7){
    return A.map((d,i)=>{
      const tones=[0,2,4].concat(D.sev?[6]:[]).map(k=>A[(i+k)%7]);
      const rel=tones.map(t=>(t-d+12)%12);
      const q=QUAL[rel.slice(1).join(',')]??null;
      let rn=ROMAN[i]; if(rel[1]===3) rn=rn.toLowerCase();
      const a=d-MAJ[i], acc=a<0?'♭'.repeat(-a):'♯'.repeat(a);
      return {root:(key+d)%12,tones,rel,name:noteName((key+d)%12)+qname(q,rel),roman:acc+rn+(q===null?'*':(RN_SUF[q]??''))};
    });
  }
  let list=FIXED.filter(([q,r])=>r.every(x=>cur.set.has(x)));
  if(!list.length){ // no standard chord fits: stack every other scale tone from the root
    const r=[A[0],A[2],A[4]].filter(x=>x!==undefined);
    list=[[QUAL[r.slice(1).join(',')]??null,r]];
  }
  return list.map(([q,r])=>({root:key,tones:r,rel:r,name:keyName(key)+qname(q,r),roman:(r[1]===3?'i':'I')+(q===null?'*':(RN_SUF[q]??''))}));
}
function parentChords(){ // a smaller scale borrows the chords of the 7-note mode it sits in, for progressions
  const m=TO_DIATONIC[F.fam]; if(!m) return null;
  const fam=FAMS.major, rot=fam.modes[m[F.mode]||0][1], own=cur.set;
  cur.set=new Set(fam.steps.map((_,i)=>(fam.steps[(i+rot)%7]-fam.steps[rot]+12)%12));
  const out=buildChords(); cur.set=own; return out;
}
let cur={};
function refresh(){
  fixLine();
  if(typeof syncStrum==='function') syncStrum();
  cur.set=scaleSet();
  cur.key=F.key>=0?F.key:(cur.lastKey??0);
  {const fk=followKey(); cur.A7=steps7(fk.fam,fk.mode);} // the 7-note scale that spells every note name
  cur.pos=positions(F.key);
  if(cur.pos.length&&D.where==='open') F.pos=cur.pos[0].lo; // open position and each shape in turn follow the key's boxes
  if(cur.pos.length&&D.where==='cycle'&&!cur.pos.some(p=>p.lo===F.pos)) F.pos=cur.pos[0].lo;
  let p=cur.pos.find(p=>p.lo===F.pos);
  if(!p&&F.pos>=0){const lo=Math.min(NF-4,F.pos); p={lo,hi:lo+4,label:`Frets ${lo}–${lo+4}`,custom:true};}
  cur.custom=p&&p.custom?p:null;
  cur.lo=p?p.lo:0; cur.hi=p?p.hi:NF; cur.whole=!p; cur.posLabel=p?p.label:'Whole neck';
  cur.allowed=[...cur.set].filter(x=>x).sort((a,b)=>a-b);
  cur.chords=buildChords();
  cur.bshape=boxShape(p);
  cur.pchords=cur.chords.length===7?cur.chords:parentChords();
  if(D.chord>=overList().length) D.chord=0;
  cur.chord=cur.chords[D.chord]||cur.chords[0];
  cur.chordPcs=new Set(cur.chord.tones.map(t=>(cur.key+t)%12));
  cur.voicing=cur.whole?neckVoicing():findVoicing();
  cur.prog=null;
  if(/^mine-/.test(D.prog)&&logReady()&&!mineProg(D.prog)) D.prog='pop'; // your progression was deleted
  const song=D.line==='prog'&&songProg(D.prog), mine=D.line==='prog'&&!song&&mineProg(D.prog);
  if(D.line==='prog'&&(cur.pchords||song||mine)){
    // each chord of the progression, voiced inside the box (frets 0–4 gives open chords); a song brings its own chords
    // a bar split between chords gives each chord its own entry, with the part of the bar it covers (from and to, 0 to 1)
    const stl=song&&LOG.skills[song.id]?letterOf(songSpell(LOG.skills[song.id])(cur.key)):undefined; // the song's chords count up from its key as the song spells it
    const ktl=letterOf(spellIn(cur.key,cur.A7)(cur.key));
    const items=mine?mineBars(mine).map(x=>({ch:chordIn(x.name,cur.key,ktl),bar:x.bar,from:x.from,to:x.to,part:-1,own:x.frets})) // your own: each bar keeps the shape you built
      :song?song.bars.flatMap((b,bar)=>b.segs.map(x=>({ch:chordIn(x.name,cur.key,stl),bar,from:x.from,to:x.to,part:b.part})))
      :D.prog==='one'?[{ch:overList()[D.chord],bar:0,from:0,to:1,part:-1}] // one chord: the one picked in the Over row
      :PROG_FIX[D.prog]?progChords(D.prog,followKey(),D.sev).map((ch,bar)=>({ch,bar,from:0,to:1,part:-1}))
      :(PROG_BY[D.prog]||PROG_BY.pop).degs.map((d,bar)=>({ch:cur.pchords[d],bar,from:0,to:1,part:-1}));
    let tprev=null; // triads: each chord's triad, the closest one to the chord before it
    cur.prog=items.map((it,d)=>{
      const ch=it.ch; cur.chord=ch; cur.chordPcs=new Set(ch.tones.map(t=>(cur.key+t)%12));
      if(D.plan==='triads'){const t=triadPick(ch,tprev); if(t){tprev=t; const {own:_o,...rest}=it; return {...rest,d,pcs:cur.chordPcs,voicing:triadVoicing(t)};}}
      const own=song?parseFrets(song.voicings[ch.name]):it.own; // the song's own voicing wins, wherever it sits on the neck; so does each bar of yours
      const {own:_o,...rest}=it;
      return {...rest,d,pcs:cur.chordPcs,voicing:own?{name:`Your voicing for ${song?song.name:mine.name}`,frets:own,own:true}:cur.whole?neckVoicing():findVoicing()};
    });
    cur.nbars=items.length?items[items.length-1].bar+1:0;
    setProgChord(0);
  }
  cur.pset=null; cur.borrow=null; cur.cnote=''; cur.oname=null;
  if(cur.prog&&!song&&PROG_FIX[D.prog]&&F.fam!=='chrom'){
    // a progression named for its own chords can borrow from another mode; while it plays, the neck and the lines use
    // that mode's notes (Minor epic in A major: A minor), and the notes outside your focus are marked. A scale with fewer
    // than 7 notes borrows the whole mode. While a chord with a note of its own sounds, that note takes the place of the
    // scale's note of the same degree: E in A minor takes G♯ (A harmonic minor), and in a blues each 7th chord takes its own Mixolydian
    const fk=followKey(), A=steps7(fk.fam,fk.mode), [H,hn,v]=progHome(D.prog,A), tl=homeLetter(cur.key,A,H,D.prog), hsp=spellAt(cur.key,H,tl), kn=hsp(cur.key);
    const inF=x=>cur.set.has(x), small=cur.set.size!==7, tones=new Set(); cur.prog.forEach(p=>p.ch.tones.forEach(t=>tones.add(t)));
    const isDom=p=>D.prog==='blues'&&v==='maj'&&p.ch.rel.includes(4)&&p.ch.rel.includes(10), allDom=cur.prog.every(isDom); // a blues of 7th chords: each takes its own scale
    const out=[...tones].filter(t=>!inF(t)).sort((a,b)=>a-b), whole=out.length>0&&(small||!allDom&&H.some(x=>!inF(x)));
    const base=whole?H:small?null:[...cur.set].sort((a,b)=>a-b);
    if(base){
      const bs=new Set(base), names=new Map(), harm=[], mix=[], own=[], and=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'';
      const modeOf=St=>{const j=St.join(); for(const f of ['major','harm','mel']) for(let m=0;m<7;m++) if(steps7(f,m).join()===j)
        return `${kn} ${f==='major'&&m===0?'major':f==='major'&&m===5?'minor':m===0?FAMS[f].name.toLowerCase():FAMS[f].modes[m][0].replace(/ \(.*\)/,'')}`; return '';};
      cur.prog.forEach(p=>{
        const T=p.ch.tones, r=(p.ch.root-cur.key+12)%12, dom=isDom(p);
        let S=new Set(bs);
        if(dom) S=new Set([0,2,4,5,7,9,10].map(x=>(r+x)%12));
        else T.forEach(t=>{if(S.has(t)) return; const o=base[+/\d/.exec(labIn(t,bs)[0])[0]-1]; if(o!==undefined&&!T.includes(o)&&[1,11].includes((t-o+12)%12)) S.delete(o); S.add(t);});
        const St=[...S].sort((a,b)=>a-b), sp=S.size===7?spellAt(cur.key,St,tl):hsp, adds=St.filter(x=>!bs.has(x)), an=adds.map(x=>sp((cur.key+x)%12));
        T.concat(adds).forEach(t=>{if(!inF(t)&&!names.has((cur.key+t)%12)) names.set((cur.key+t)%12,sp((cur.key+t)%12));});
        if(adds.length){
          p.pset=S; p.src=dom?`${sp(p.ch.root)} Mixolydian`:modeOf(St);
          const list=dom?mix:St.join()==='0,2,3,5,7,8,11'&&adds.join()==='11'?harm:own, said=`${an.join()}|${p.ch.name}`;
          if(!list.some(x=>x.said===said)) list.push({said,name:p.ch.name,an});
        }else if(whole&&T.some(t=>!inF(t))) p.src=`${kn} ${hn}`;
      });
      cur.oname=names;
      const lt=harm.length?harm[0].an[0]:'';
      cur.cnote=[harm.length?`Over ${and(harm.map(x=>x.name))} the neck takes ${lt}, the raised 7th of ${kn} harmonic minor.`:'',
        mix.length?`Each 7th chord takes its own Mixolydian: the neck takes ${and(mix.map(x=>`${and(x.an)} over ${x.name}`))}.`:'',
        ...own.map(x=>`Over ${x.name} the neck takes ${and(x.an)}, from the chord itself.`)].filter(Boolean).join(' ');
      if(whole){
        cur.pset=bs;
        const near=x=>out.some(t=>bs.has(t)&&[1,11].includes((t-x+12)%12));
        cur.borrow={name:`${kn} ${hn}`,out:out.filter(t=>bs.has(t)),was:[...cur.set].sort((a,b)=>a-b).filter(x=>!bs.has(x)&&!tones.has(x)&&near(x))};
      }
    }
  }
}
function dset(){const p=!dset.flat&&cur.prog&&cur.prog[cur.pci]; return p&&p.pset||cur.pset||cur.set;} // the notes Drill draws and plays: the focus scale, the mode a progression borrows from, or the chord's own while it sounds
function chordSrc(){const p=cur.prog&&cur.prog[cur.pci]; return p&&p.src||'';} // the scale the sounding chord takes its notes from outside your focus
function vFrets(v){ // where a voicing sits: its box, or with the whole neck, the frets it actually uses
  if(!cur.whole) return `${cur.lo}–${cur.hi}`;
  const fr=v.frets.filter(f=>f!==null); return `${Math.min(...fr)}–${Math.max(...fr)}`;
}
function neckVoicing(){ // whole neck: the usual shape closest to the nut, open chords first, then each position up the neck
  const keep={lo:cur.lo,hi:cur.hi}; let v=null;
  for(const w of [{lo:0,hi:4},...cur.pos]){Object.assign(cur,{lo:w.lo,hi:w.hi}); v=findVoicing(); if(v) break;}
  Object.assign(cur,keep); return v;
}
function overList(){return D.line==='scale'?cur.chords:cur.pchords||cur.chords;} // the chords One chord can sit on
function setProgChord(i){const p=cur.prog[i]; cur.pci=i; cur.chord=p.ch; cur.chordPcs=p.pcs; cur.voicing=p.voicing;}
refresh();
const st={mode:'explore',visible:new Set(cur.allowed),q:null,timer:null,picking:false,playing:false,idx:-1,count:0,seq:[]};

