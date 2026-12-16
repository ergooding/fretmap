// ---------- persistence ----------
function idbDo(db,store,key,mode,f,none){ // one transaction on the one store of a small IndexedDB database (made on first use): f gets the store and
  // returns a request, whose result is what's resolved, or a value; the database is closed after. Guitar Pro files, the tutor's file handles and its vectors use it.
  return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error(none||'no IndexedDB'));
    const q=indexedDB.open(db,1); q.onupgradeneeded=()=>q.result.createObjectStore(store,key?{keyPath:key}:undefined); q.onerror=()=>rej(q.error);
    q.onsuccess=()=>{const d=q.result, tx=d.transaction(store,mode); let r; try{r=f(tx.objectStore(store));}catch(e){d.close(); return rej(e);}
      tx.oncomplete=()=>{d.close(); res(r&&typeof r==='object'&&'readyState' in r?r.result:r);}; tx.onerror=tx.onabort=()=>{d.close(); rej(tx.error||new Error('the browser’s store failed'));};};});
}
const KEY='fret-iv-v1';
const DRILL_DEF={pattern:'updown',guide:'full',ref:'key',sev:true,sub:2,ramp:0,click:true,notes:true,pad:false,chord:0,resolve:'key',line:'scale',prog:'one',plan:'line',sbg:'',pick:'arp',tech:'any',over:'through',where:'focus',b2:1};
let saved={hits:0,total:0,streak:0,best:0,weights:Array(12).fill(1),sound:true,labels:'iv',bpm:80,
  focus:{key:0,fam:'major',mode:0,pos:-1},drill:{...DRILL_DEF}};
const RHY_DEF={pat:'faithful',custom:{res:8,steps:'x.xx.xxx'},swing:false};
try{const raw=localStorage.getItem(KEY); if(raw){const o=JSON.parse(raw); saved=Object.assign(saved,o);
  if(!o.focus) saved.focus={key:0,fam:'major',mode:0,pos:-1}; saved.drill=Object.assign({...DRILL_DEF,b2:0},o.drill||{}); if(!saved.bpm) saved.bpm=80;}}catch(e){}
if(!tunOK(saved.tune)) saved.tune=STD_MIDI.slice(); setTuning(saved.tune); // the guitar's tuning, low to high, kept with the settings
saved.rhythm=Object.assign({...RHY_DEF},saved.rhythm||{});
saved.fold=saved.fold||{}; // explanation blocks you collapsed
['bshut','vdots','vbuilt','qall','exhow'].forEach(k=>{if(saved.fold[k]===undefined) saved.fold[k]=true;}); // the phone builder and the chord card's explainers start folded
const fold=(k,sum,body)=>`<details class="fold" data-fold="${k}"${saved.fold[k]?'':' open'}><summary>${sum}</summary>${body}</details>`;
if(!FAMS[saved.focus.fam]) saved.focus={key:0,fam:'major',mode:0,pos:-1};
function save(){try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(e){}}
const F=saved.focus, D=saved.drill, R=saved.rhythm;
if(D.prog==='mine-sketch') D.prog='pop'; // a sketch isn't saved, so a reload can't come back to it
// one Add 7ths switch: Explore's chords and Drill's share D.sev
delete saved.lkSev; Object.defineProperty(saved,'lkSev',{get(){return !!D.sev;},set(v){D.sev=!!v;},enumerable:false,configurable:true});
// One builder: what you play over (one chord, a progression or a song), how you play each chord (strummed, picked,
// strummed then picked, a scale line or chord tones), the strum and the pick, the technique, and where on the neck. A scale line or chord tones over
// one chord runs on the scale-line engine; everything else runs on the progression player.
const LINE_PATS=['updown','thirds','g3','g4','strings'], TONE_PATS=['arp','enclose','walk'];
const isLinePlan=p=>p==='line'||p==='tones';
if(!D.b2){ // settings from before the builder: Scale lines become a scale line or chord tones over one chord
  if(D.line==='scale'){D.prog='one'; D.plan=TONE_PATS.includes(D.pattern)?'tones':'line';}
  if(D.pattern==='altpick'||D.pattern==='slurs'){D.tech=D.pattern; D.pattern='updown';}
  D.b2=1;
}
// Strumming can be a strum pattern or boom-chuck, and picking an arpeggio, crosspicking or Travis picking, so Strum,
// then pick pairs any of them. Before Strum and Pick had rows of their own, the bluegrass styles were ways to play each chord.
const PICK_CH=[['arp','Arpeggio'],['roll','Crosspick'],['thumb','Travis']];
const PLAN_OLD={boom:['strum','boom','arp'],roll:['arp','','roll'],thumb:['arp','','thumb']};
function planFix(x){ // an old setup or Drill's own settings, brought up to date in place
  const o=PLAN_OLD[x.plan]; if(o){x.plan=o[0]; x.sbg=o[1]; x.pick=o[2];}
  if(x.sbg!=='boom') x.sbg=''; if(!PICK_CH.some(p=>p[0]===x.pick)) x.pick='arp';
  return x;
}
// triads: which three strings, which inversion, and how each triad is played
const TSTR=[['gbe','G B e',[3,4,5]],['dgb','D G B',[2,3,4]],['adg','A D G',[1,2,3]],['ead','E A D',[0,1,2]]];
const TINV=[['root','Root'],['1st','1st'],['2nd','2nd'],['turn','All in turn'],['close','Closest']];
const TPLAY=[['once','Strum once'],['pattern','Strum pattern'],['pick','Pick']];
planFix(D);
if(!TSTR.some(x=>x[0]===D.tstr)) D.tstr='gbe'; if(!TINV.some(x=>x[0]===D.tinv)) D.tinv='close'; if(!TPLAY.some(x=>x[0]===D.tplay)) D.tplay='once';
const strums=x=>x.plan==='strum'||x.plan==='both'||x.plan==='mix', picks=x=>x.plan==='arp'||x.plan==='both';
const isBG=x=>strums(x)&&x.sbg==='boom'||picks(x)&&x.pick!=='arp'; // a bluegrass style is playing, so the open position
function fixLine(){ // the engine follows the builder; a pattern always fits the way you play
  if(D.plan==='line'&&!LINE_PATS.includes(D.pattern)) D.pattern=LINE_PATS.includes(D.lpat)?D.lpat:'updown';
  if(D.plan==='tones'&&!TONE_PATS.includes(D.pattern)) D.pattern=TONE_PATS.includes(D.tpat)?D.tpat:'arp';
  if(D.plan==='line') D.lpat=D.pattern; if(D.plan==='tones') D.tpat=D.pattern;
  D.line=isLinePlan(D.plan)&&D.prog==='one'?'scale':'prog';
}

