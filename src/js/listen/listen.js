// ---------- listening to your takes (Evan approved the plan https://claude.ai/artifact/LZBijT7QRk1m1JfP4guZDB, 2026-12-14) ----------
// With Record takes on, every Play on the highway records the guitar from the input and channel picked in Listen. The take is
// kept in this browser only (IndexedDB fretmap-takes) as Opus, encoded by the browser's own AudioEncoder in an Ogg file of our
// own making. While it records, Spotify's Basic Pitch (Apache-2.0, 0.9 MB) runs in a worker on 2-second windows; when you stop,
// its onsets are matched to the notes the highway queued (gpQueue → lsExpect, on the audio clock), and each note gets a mark:
// on time, early, late, missed, a wrong note, or not sure. Bars get Clean / Mostly / Not yet by the plan's rules and the stretch
// a suggestion (a dashed outline on the play bar's result button; the player still presses it). Audio never leaves the machine.
// The model and TensorFlow.js come from jsDelivr, pinned, checked by SHA-256 and kept in Cache Storage, only once Record takes
// is turned on. The answers to the plan's questions used here (Evan answered only the input one) are the plan's recommendations:
// model from the CDN, the suggestion only as an outline, Opus (no MP3 export yet), Record takes stays on once turned on,
// 1 GB of takes, take results kept in this browser and out of the practice log and Gist. Each is one constant or setting below.
