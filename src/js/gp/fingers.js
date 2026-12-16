// ---- finger colors (Evan, 2026-12-14: a toggle that colors each note by the finger to fret it with, a legend in the song header).
// Guitar Pro files carry no fingering, so fretmap works one out. The hand sits in a position: the index finger at fret p, one finger a
// fret, so fret p is 1 (index), p+1 is 2, p+2 is 3, p+3 is 4 (pinky). A note one fret past the pinky or one below the index is a
// stretch. Through the whole track the hand takes the positions that need the fewest and shortest shifts (a shortest path over every
// beat), preferring the index on the lowest note it plays. A beat of three or more fretted notes is a chord: it takes the fingers
// Explore's chord diagrams give it (fingering(), barres included), so the two agree. Open strings take no finger; dead notes none.
// Frets count from the capo. A tied note keeps the finger it started with.
const GP_FC=['#EFE7D6','#4C9AF0','#46C277','#B585F0','#F0707E'], GP_FN=['open string','1 index','2 middle','3 ring','4 pinky'];
const gpFingOn=()=>!!saved.gpFing;
function gpFingers(g,srcOf){
  const ev=g.ev, P=Math.max(5,...ev.flatMap(e=>e.notes.map(n=>n.f||0)))+1, INF=1e9, back=[], pins=[];
  let dp=new Float64Array(P+1).fill(0); dp[0]=INF;
  for(const e of ev){
    const fr=e.notes.filter(n=>!n.tie&&!n.dead&&n.f>0);
    if(!fr.length){back.push(null); pins.push(null); continue;}
    const mn=Math.min(...fr.map(n=>n.f)), mx=Math.max(...fr.map(n=>n.f)), loc=new Float64Array(P+1).fill(INF); let pin=null;
    if(fr.length>=3){ const frets=[null,null,null,null,null,null]; // a chord: the chord diagram's fingers
      for(const n of e.notes) if(!n.dead&&!n.tie&&n.s>=1&&n.s<=6) frets[6-n.s]=n.f;
      const F=e.notes.length<=6&&fingering(frets);
      if(F&&fr.every(n=>F.fing[6-n.s]>=1)){ pin={}; for(const n of fr) pin[n.s]=F.fing[6-n.s];
        const lo=fr.find(n=>n.f===mn), p=Math.max(1,Math.min(P,mn-pin[lo.s]+1)); loc[p]=0; } }
    if(!pin) for(let p=1;p<=P;p++){ let c=(mn-p)*.03, ok=true; // one finger a fret, a stretch past either end costs more than a short shift
      for(const n of fr){const d=n.f-p; if(d>=0&&d<=3) continue; if(d===4||d===-1) c+=2; else {ok=false; break;}}
      if(ok) loc[p]=c; }
    if(!pin&&loc.every(v=>v>=INF)) loc[Math.max(1,Math.min(P,mn))]=5; // wider than a hand: index on the lowest note, the rest held as near as it goes
    const nd=new Float64Array(P+1).fill(INF), bk=new Int16Array(P+1);
    for(let q=1;q<=P;q++){ if(loc[q]>=INF) continue; let best=dp[q], bp=q;
      for(let p=1;p<=P;p++){const v=dp[p]+1+.08*Math.abs(p-q); if(v<best){best=v; bp=p;}}
      nd[q]=best+loc[q]; bk[q]=bp; }
    dp=nd; back.push(bk); pins.push(pin);
  }
  let q=1; for(let p=1;p<=P;p++) if(dp[p]<dp[q]) q=p;
  const pos=new Array(ev.length);
  for(let i=ev.length-1;i>=0;i--){pos[i]=q; if(back[i]) q=back[i][q];}
  const lastOn={}; g.fgOf=new Map();
  ev.forEach((e,i)=>{ for(const n of e.notes){
    if(n.tie&&lastOn[n.s]) n.fg=lastOn[n.s].fg;
    else n.fg=n.dead?null:!(n.f>0)?0:pins[i]?pins[i][n.s]:Math.max(1,Math.min(4,n.f-pos[i]+1));
    lastOn[n.s]=n; const o=srcOf&&srcOf.get(n); if(o){let m=g.fgOf.get(o); if(!m) g.fgOf.set(o,m={}); m[e.u]=n.fg;} } });
}
const gpFgOf=(n,u)=>{const m=st.gp.fgOf&&st.gp.fgOf.get(n); return m?m[u]:null;};
const gpFgCol=n=>n.dead||n.fg==null?'#8d877a':GP_FC[n.fg];
function gpFingLegend(){return `<span class="gpfl" role="note" aria-label="Finger colors">${[1,2,3,4,0].map(i=>`<span><i style="--c:${GP_FC[i]}"${i?'':' class="o"'}></i>${GP_FN[i]}</span>`).join('')}</span>`;}
