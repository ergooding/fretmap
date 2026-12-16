  return t+(q-x)/gpRate(x);
}
function gpQAt0(L,t){ // where in the song an audio time falls, within a lap
  const T=st.gp.tempos; let tt=L.t0, x=L.q0;
  for(const c of T){ if(c.q<=x) continue; const tc=tt+(c.q-x)/gpRate(x); if(tc>t) break; tt=tc; x=c.q; }
  return x+(t-tt)*gpRate(x);
}
// ---------- playing along with a recording (Evan, 2026-12-13; mockup https://claude.ai/artifact/9PWTAfEbNKMJCZo95uWKkw) ----------
// Fretmap can't hear or control Spotify, so the player starts both. Start together counts in a bar and lands "Go" when the
// player presses play in the other app; fretmap's bar starts at Go plus the song's offset (the recording's lead-in and the
// app's delay). Tap to align: with the recording already playing, tap beat 1 of four bars in a row; the taps' average sets
// where the song is, and fretmap joins on the next bar. A nudge from a bar on (a section's start, or the bar when the song
