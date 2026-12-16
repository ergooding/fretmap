// ---------- strum patterns for a song and its parts ----------
// A song has one strum pattern; any part can have its own instead. Drill's live pattern belongs to the song,
// or to the part being practiced when that part has its own.
function partStrum(id,k){const sk=LOG.skills[id]; return sk&&sk.parts&&sk.parts[k]&&sk.parts[k].strum||null;}
function strumKey(){const id=songNow(); if(!id) return null; const k=songPart(id); return k>=0&&partStrum(id,k)?`${id}#${k}`:id;}
function strumAt(key){const [id,k]=key.split('#'), sk=LOG.skills[id]; return (k===undefined?sk.strum:sk.parts[+k].strum)||null;}
function writeStrum(key,strum){
  const [id,k]=key.split('#'), sk=LOG.skills[id]; if(!sk) return;
  if(k===undefined){setSong(id,{strum}); return;}
  const parts=songParts(sk).map((p,j)=>{const q={...p}; if(j===+k){if(strum) q.strum=strum; else delete q.strum;} return q;});
  setSong(id,{parts});
}
function patOf(sp){const P=sp&&sp.pat==='custom'&&sp.custom?{id:'custom',name:'Your pattern',res:sp.custom.res,steps:sp.custom.steps}:RPAT[sp&&RPAT[sp.pat]?sp.pat:'faithful']; return {...P,swing:sp&&sp.pat?!!sp.swing:!!P.swing};}
function patFor(part){ // the pattern a bar plays: the live one, its part's own, or the song's
  const id=songNow(), live={...curPat(),swing:!!R.swing,live:true}; if(!id) return live;
  const key=part>=0&&partStrum(id,part)?`${id}#${part}`:id;
  return key===strumKey()?live:patOf(strumAt(key));
}
function songPart(id){ // the part of a song Drill plays, or -1 for the whole song
  const sk=LOG.skills[id], k=(saved.spart||{})[id];
  return sk&&sk.parts&&k>=0&&k<sk.parts.length&&parseChords(sk.parts[k].text).chords.length?k:-1;
}
function parseFrets(t){ // "000220", "x02220", "x 0 2 2 2 0" or "10-12-12-11-10-x", low E to high E
  t=String(t||'').trim().toLowerCase(); if(!t) return null;
  const parts=/[\s,\-\/]/.test(t)?t.split(/[\s,\-\/]+/).filter(Boolean):t.split('');
  if(parts.length!==6) return null;
  const f=parts.map(x=>x==='x'?null:/^\d{1,2}$/.test(x)&&+x<=NF?+x:undefined);
  return f.includes(undefined)||f.every(x=>x===null)?null:f;
}
function autoVoicing(name,key){ // what Fretmap would play for a typed chord in open position
  const c=chordIn(name,key), keep={chord:cur.chord,chordPcs:cur.chordPcs,lo:cur.lo,hi:cur.hi};
  Object.assign(cur,{chord:c,chordPcs:new Set(c.tones.map(t=>(key+t)%12)),lo:0,hi:4});
  let v=null; try{v=findVoicing();}catch(e){} Object.assign(cur,keep); return v&&v.frets;
}
const fretText=f=>f.map(x=>x===null?'x':x).join(f.some(x=>x>9)?' ':'');
const upDown=X=>X.length<2?X:[...X,...X.slice(1,-1).reverse()];
const GUIDES=[['full','Show whole shape'],['next','Show next note only'],['blind','Hide shape while playing']];
const SUBS=[[1,'Quarters'],[2,'8ths'],[3,'Triplets'],[4,'16ths']];
const pc=(s,f)=>(OPEN[s]+f)%12;
const rnd=n=>Math.floor(Math.random()*n);
const ivOf=(p,key)=>(pc(p.s,p.f)-key+12)%12;

