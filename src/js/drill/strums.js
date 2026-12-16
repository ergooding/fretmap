// ---------- strum patterns ----------
// Strum patterns on a grid of 8ths or 16ths. The strumming hand moves in constant motion: even steps are downstrokes, odd steps upstrokes.
// x strum, > accented strum, m muted strum (chuck), . the hand moves past without touching the strings (ghost).
// X, A and M are a strum, accent and chuck the other way: a downstroke on an & in 8ths, say, or an upstroke on a beat.
const RPATS=[
 ['Quarters and 8ths',[
  ['quarters','Quarter notes',8,'x.x.x.x.'],
  ['eighths','Straight 8ths',8,'xxxxxxxx'],
  ['backbeat','8ths, accents on 2 and 4',8,'xx>xxx>x'],
  ['chuck8','8ths, chucks on 2 and 4',8,'xxmxxxmx']]],
 ['Ghost strums',[
  ['faithful','Down, down-up, up-down-up',8,'x.xx.xxx'],
  ['dddu','Down, down-up, down, down-up',8,'x.xxx.xx'],
  ['push','Down, down-up, up-down',8,'x.xx.xx.'],
  ['oneand','Down on 1, then the ands of 2, 3 and 4',8,'x..x.x.x'],
  ['skank','Upstrokes on the ands only',8,'.x.x.x.x']]],
 ['16ths',[
  ['sixteenths','Straight 16ths',16,'xxxxxxxxxxxxxxxx'],
  ['gallop','8th and two 16ths (1 & a)',16,'x.xxx.xxx.xxx.xx'],
  ['revgallop','Two 16ths and an 8th (1 e &)',16,'xxx.xxx.xxx.xxx.'],
  ['funkchuck','1 & a, chucks on 2 and 4',16,'x.xxm.xxx.xxm.xx']]],
 ['Syncopated',[
  ['tresillo','3-3-2 (tresillo)',16,'x.....x.....x...'],
  ['anticip','Push into beat 3',16,'x.x....x..x.x.x.'],
  ['funkstab','Funk stabs',16,'x..x..x...x..x..'],
  ['offbeat16','16th offbeats (e and a)',16,'.x.x.x.x.x.x.x.x']]],
 ['Shuffle',[
  ['shuffle','Shuffle 8ths',8,'xxxxxxxx',true],
  ['shufflefaith','Shuffle: down, down-up, up-down-up',8,'x.xx.xxx',true],
  ['shufflechuck','Shuffle, chucks on 2 and 4',8,'xxmxxxmx',true]]]
];
const RPAT={}; RPATS.forEach(([g,list])=>list.forEach(([id,name,res,steps,swing])=>RPAT[id]={id,name,res,steps,swing:!!swing,group:g}));
if(R.pat!=='custom'&&!RPAT[R.pat]) R.pat='faithful';
const STEP_NAME={x:'strum','>':'accented strum',m:'muted strum (chuck)','.':'ghost, the hand moves past the strings'};
const FLIP_OF={x:'X','>':'A',m:'M',X:'x',A:'>',M:'m'}, stepKind=c=>({X:'x',A:'>',M:'m'}[c]||c); // a step's kind, whichever way it goes
const stepDown=(c,k)=>(k%2===0)!==/[XAM]/.test(c); // which way the hand strums on step k
const stepArrow=(c,k)=>stepKind(c)==='m'?'×':stepDown(c,k)?'↓':'↑';
const nextStep=c=>({'.':'x',x:'>','>':'m',m:'.',X:'A',A:'M',M:'.'}[c]||'x'); // click: strum, accent, chuck, ghost; a flipped step stays flipped
// 8ths to 16ths and back: every step keeps its count and its stroke, so an up on the & in 8ths stays an up in 16ths
function reGrid(steps,res){
  const keep=(c,from,to)=>{const kd=stepKind(c); return kd==='.'||stepDown(c,from)===stepDown(kd,to)?kd:FLIP_OF[kd];};
  if(res===16) return steps.split('').map((c,j)=>keep(c,j,2*j)+'.').join('');
  return steps.split('').filter((c,j)=>j%2===0).map((c,i)=>keep(c,2*i,i)).join('');
}
// while Drill plays a song's chords, its strum pattern is the song's own and is kept with the song
const songNow=()=>D.line==='prog'&&songProg(D.prog)?D.prog:null;
function keepSongStrum(){const key=strumKey(); if(key) writeStrum(key,{pat:R.pat,swing:!!R.swing,custom:{...R.custom}});}
function syncStrum(force){
  // Drill has one live strum pattern. While a song plays, it's the song's own (its "Your pattern" included);
  // the general pattern is set aside and comes back when you switch to anything else.
  try{LOG;}catch(e){return;}
  const id=strumKey(); if(!force&&(R.owner||null)===id) return;
  if(!R.owner) saved.rfree={pat:R.pat,custom:{...R.custom},swing:!!R.swing};
  if(id){const sp=strumAt(id)||{}, pat=sp.pat==='custom'||RPAT[sp.pat]?sp.pat:'faithful', P=RPAT[pat]||RPAT.faithful;
    R.pat=pat==='custom'&&!sp.custom?'faithful':pat; R.custom=sp.custom?{...sp.custom}:{res:P.res,steps:P.steps}; R.swing=sp.pat?!!sp.swing:!!P.swing; R.owner=id;}
  else{const f=saved.rfree; if(f){R.pat=f.pat; R.custom={...f.custom}; R.swing=!!f.swing;} delete R.owner;}
}
function curPat(){return R.pat==='custom'?{id:'custom',name:'Your pattern',res:R.custom.res,steps:R.custom.steps}:RPAT[R.pat];}
function countLabels(res){const sub={4:[],8:['&'],12:['trip','let'],16:['e','&','a']}[res]||['&']; return [1,2,3,4].flatMap(b=>[String(b),...sub]);}
function counting(P){const L=countLabels(P.res); return P.steps.split('').map((c,k)=>c==='.'?`(${L[k]})`:L[k]).join(' ');}
function rstrum(t,ch,down,c,dur){
  c=stepKind(c); if(c==='m'){click(t,150,0.32); click(t+0.004,2600,0.05); return;}
  const vol=c==='>'?0.2:0.12, len=Math.min(1.2,dur*2+0.15), gap=Math.min(0.012,dur/10);
  let j=0; (down?[0,1,2,3,4,5]:[5,4,3,2]).forEach(s=>{const f=ch.frets[s]; if(f!==null) toneAt(MIDI[s]+capo()+f,t+(j++)*gap,down?vol:vol*0.8,len);});
}
