// on time, early, late, missed, a wrong note, or not sure. Bars get Clean / Mostly / Not yet by the plan's rules and the stretch
// a suggestion (a dashed outline on the play bar's result button; the player still presses it). Audio never leaves the machine.
// The model and TensorFlow.js come from jsDelivr, pinned, checked by SHA-256 and kept in Cache Storage, only once Record takes
// is turned on. The answers to the plan's questions used here (Evan answered only the input one) are the plan's recommendations:
// model from the CDN, the suggestion only as an outline, Opus (no MP3 export yet), Record takes stays on once turned on,
// 1 GB of takes, take results kept in this browser and out of the practice log and Gist. Each is one constant or setting below.
// ---- the model's files: pinned versions, checked against these hashes (the npm packages' own bytes, which jsDelivr serves)
const LS_CDN='https://cdn.jsdelivr.net/npm/', LS_CACHE='fretmap-listen-v1';
const LS_FILES={
  core:['@tensorflow/tfjs-core@4.22.0/dist/tf-core.min.js','0924438788ff7da57b14d0f7c45a05d81611a5a4b52653da6d065e86d348757c'],
  conv:['@tensorflow/tfjs-converter@4.22.0/dist/tf-converter.min.js','0cf35a2982b637997e8cae097c991c0123b7d5393b3d45730aa732b907c6cd1b'],
