// ---------- playback: the audio clock leads, the screen follows ----------
// a lap is a stretch of the song played from q0 at audio time t0; a loop starts a new lap each time round
function gpTimeOf0(L,q){ // the audio time a point of the song plays, within a lap
  const T=st.gp.tempos; let t=L.t0, x=L.q0;
  for(const c of T){ if(c.q<=x) continue; if(c.q>=q) break; t+=(c.q-x)/gpRate(x); x=c.q; }
  return t+(q-x)/gpRate(x);
}
function gpQAt0(L,t){ // where in the song an audio time falls, within a lap
  const T=st.gp.tempos; let tt=L.t0, x=L.q0;
  for(const c of T){ if(c.q<=x) continue; const tc=tt+(c.q-x)/gpRate(x); if(tc>t) break; tt=tc; x=c.q; }
  return x+(t-tt)*gpRate(x);
}
