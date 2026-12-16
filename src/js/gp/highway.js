function gpOn(){return !!(st.gp&&st.gp.song);}
function gpView(){return gpOn()&&(st.gp.tab?(st.gp.jam?!st.ex:!!st.ex&&st.ex.ex==='tab'&&st.gp.name===tabName(st.ex.base)):!st.ex||st.ex.ex==='gploop'&&st.gp.name===st.ex.base.file)&&!st.gp.off;} // an exercise from a session takes over Drill; the file waits
function gpShow(v){if(!v){const p=document.getElementById('gparp'); if(p) p.hidden=true;} {const o=document.getElementById('gpov'); if(o) o.hidden=!v||dhOn();} const c=document.getElementById('hw'); if(!c||c.hidden===!v) return; c.hidden=!v; document.getElementById('hwh').hidden=!v; document.getElementById('gpsheet').hidden=!v; if(!v) document.getElementById('gpsheet2').hidden=true; c.closest('.neck-box').classList.toggle('gp',v); layoutNeck();}
// ---------- Guitar Pro files: a note highway ----------
// A track tuned evenly down (or up) from standard, every string by the same amount (half step down, whole step down…), is
// read as standard shapes, as tabs for those songs are written (Evan chose this, 2026-12-13): a G shape is named G, the key
// and degrees follow the shapes, and the header says how it really sounds. t.shift (semitones, -2 for a whole step down)
// keeps the real pitch for the sound, so playback still matches the recording; t.realTuning is the file's own.
function gpShapeTune(song){
  for(const t of song.tracks){ if(t.perc||!t.tuning||t.tuning.length!==6) continue;
    const d=t.tuning[0]-GP_STD[0]; if(!d||d<-6||d>5||!t.tuning.every((m,i)=>m-GP_STD[i]===d)) continue;
    t.shift=d; t.realTuning=t.tuning.slice(); t.tuning=GP_STD.slice(); }
  return song;
}
const gpShiftWords=d=>{const a=Math.abs(d), w=a===1?'a half step':a===2?'a whole step':a===3?'a step and a half':`${a} half steps`; return `${w} ${d<0?'lower':'higher'}`;};
// Drill's Play dropdown (From a file) opens a Guitar Pro file (.gp3, .gp4, .gp5, .gpx, .gp) from this computer. The browser reads it here: it is never
// uploaded; a copy stays in this browser's localStorage (its own key, never synced) until ✕ closes it. Its notes scroll along six string lanes toward a gold now
// line, above the neck, which lights what to play now and shows the next notes as dark dots. Colors are degrees in the
// focus key, which opening a file sets from the file (closing it puts your key back).
const GP_TPQ=960, GP_STD=[64,59,55,50,45,40]; // GP_STD: standard tuning, high e first, as Guitar Pro lists strings
const gpTr=()=>st.gp.acc&&st.gp.accTr?st.gp.accTr:st.gp.song.tracks[st.gp.ti]; // the simplified accompaniment, when one is picked, plays in the track's place
const gpSix=t=>!t.perc&&t.tuning.length===6;
