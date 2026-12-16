// ---------- songs tab ----------
// A list of your songs, and the open song: its details, its chords split into parts, a voicing for each chord, and its strum pattern.
function songParts(sk){ return sk.parts&&sk.parts.length?sk.parts:[{name:'Verse',text:sk.chordText||''}]; }
