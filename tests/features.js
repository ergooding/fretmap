// Deterministic feature checks (plan: https://claude.ai/artifact/GzjYZqjfEbzfmF71mvNdr9). Each check proves one part's
// rules over its whole parameter space against an independent calculation written here, or drives the real controls
// on a pinned page (tests/env.js). Each names the catalog entries it covers (features.json); the run prints how many
// entries have a check, and `node tests/features.js --gaps` lists those that don't yet.
const fs = require('fs');
const path = require('path');
const { page, suite } = require('./env.js');
const S = suite('features');
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- independent music theory: written out from textbook definitions, not from the app's tables
const LETTERS = 'CDEFGAB', NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = name => { const m = /^([A-G])([♯♭]*)/.exec(name); return (NAT[m[1]] + [...m[2]].reduce((a, c) => a + (c === '♯' ? 1 : -1), 0) + 24) % 12; };
const MODE_TRUTH = { // semitones above the tonic, by the mode's name
  'Ionian (major)': [0, 2, 4, 5, 7, 9, 11], 'Dorian': [0, 2, 3, 5, 7, 9, 10], 'Phrygian': [0, 1, 3, 5, 7, 8, 10], 'Lydian': [0, 2, 4, 6, 7, 9, 11],
  'Mixolydian': [0, 2, 4, 5, 7, 9, 10], 'Aeolian (natural minor)': [0, 2, 3, 5, 7, 8, 10], 'Locrian': [0, 1, 3, 5, 6, 8, 10],
  'Major pentatonic': [0, 2, 4, 7, 9], 'Minor pentatonic': [0, 3, 5, 7, 10], 'Suspended': [0, 2, 5, 7, 10],
  'Blues minor (Man Gong)': [0, 3, 5, 8, 10], 'Blues major (Ritusen)': [0, 2, 5, 7, 9],
  'Minor blues': [0, 3, 5, 6, 7, 10], 'Major blues': [0, 2, 3, 4, 7, 9],
  'Harmonic minor': [0, 2, 3, 5, 7, 8, 11], 'Locrian ♮6': [0, 1, 3, 5, 6, 9, 10], 'Ionian ♯5': [0, 2, 4, 5, 8, 9, 11], 'Dorian ♯4': [0, 2, 3, 6, 7, 9, 10],
  'Phrygian dominant': [0, 1, 4, 5, 7, 8, 10], 'Lydian ♯2': [0, 3, 4, 6, 7, 9, 11], 'Super Locrian ♭♭7': [0, 1, 3, 4, 6, 8, 9],
  'Melodic minor': [0, 2, 3, 5, 7, 9, 11], 'Dorian ♭2': [0, 1, 3, 5, 7, 9, 10], 'Lydian augmented': [0, 2, 4, 6, 8, 9, 11], 'Lydian dominant': [0, 2, 4, 6, 7, 9, 10],
  'Mixolydian ♭6': [0, 2, 4, 5, 7, 8, 10], 'Locrian ♮2': [0, 2, 3, 5, 6, 8, 10], 'Altered': [0, 1, 3, 4, 6, 8, 10],
  'Chromatic': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const accs = n => n > 0 ? '♯'.repeat(n) : '♭'.repeat(-n);
const degLabel = (steps, i) => i === 0 ? 'R' : accs(((steps[i] - MAJOR[i] + 18) % 12) - 6) + (i + 1);
const TRIAD = { '4,7': 'maj', '3,7': 'min', '3,6': 'dim', '4,8': 'aug' };
// chord symbols as textbooks write them: semitones above the root
const SUFFIX = { '': [0, 4, 7], 'm': [0, 3, 7], '°': [0, 3, 6], '+': [0, 4, 8], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10],
  'm7♭5': [0, 3, 6, 10], 'm(maj7)': [0, 3, 7, 11], '+maj7': [0, 4, 8, 11], '°7': [0, 3, 6, 9] };

// Every family and mode, in the app's own list (the app's table gives the names; the truth above gives the notes)
let P; // one pinned page for the component checks
async function setFocus(key, fam, mode) { P.in(`F.key=${key}; F.fam=${JSON.stringify(fam)}; F.mode=${mode}; refresh();`); }
function allModes() { const out = []; for (const [fam, f] of Object.entries(P.in('FAMS'))) f.modes.forEach((m, i) => out.push({ fam, mode: i, name: m[0], n: f.steps.length })); return out; }

S.check('every scale and mode has the notes its name says, in every key', ['c:scaleSet', 'c:refresh', 'c:modeName', 'c:steps7', 'p:FAMS'], ok => {
  for (const M of allModes()) {
    const truth = MODE_TRUTH[M.name];
    ok(truth, 'an independent truth for ' + M.name);
    if (!truth) continue;
    for (let k = 0; k < 12; k++) {
      setFocus(k, M.fam, M.mode);
      const got = P.in('[...cur.set].sort((a,b)=>a-b).join()');
      ok(got === truth.join(), `${M.name} in key ${k}: scale`, got);
      ok(P.in('modeName()') === M.name, `${M.name}: modeName`);
      if (M.n === 7) ok(P.in(`steps7(${JSON.stringify(M.fam)},${M.mode}).join()`) === truth.join(), `${M.name}: steps7`);
    }
  }
});

S.check('every 7-note mode is spelled with each letter once, in every key', ['c:noteName', 'c:keyName', 'c:speller', 'c:spellIn', 'c:tonicLetter', 'c:nm', 'c:accOf', 'c:parentMinor', 'p:NOTES'], ok => {
  for (const M of allModes().filter(m => m.n === 7)) {
    const truth = MODE_TRUTH[M.name];
    for (let k = 0; k < 12; k++) {
      setFocus(k, M.fam, M.mode);
      const names = truth.map(s => P.in(`noteName(${(k + s) % 12})`));
      const where = `${M.name} on ${P.in('keyName()')}`;
      ok(names.every((n, i) => pcOf(n) === (k + truth[i]) % 12), where + ': names sound right', names.join(' '));
      const L = names.map(n => LETTERS.indexOf(n[0]));
      ok(L.every((l, i) => l === (L[0] + i) % 7), where + ': letters in order, each once', names.join(' '));
      ok(names.every(n => !/[♯♭]{3}/.test(n)), where + ': at most a double sharp or flat', names.join(' '));
      if (M.fam === 'major') ok(!(names.some(n => n.includes('♯')) && names.some(n => n.includes('♭'))), where + ': a church mode never mixes sharps and flats', names.join(' '));
    }
  }
});

S.check('every degree label matches its interval in 7-note modes', ['c:lab', 'c:labIn', 'p:IV'], ok => {
  for (const M of allModes().filter(m => m.n === 7)) {
    const truth = MODE_TRUTH[M.name];
    setFocus(0, M.fam, M.mode);
    truth.forEach((s, i) => { const got = P.in(`lab(${s})[0]`); ok(got === degLabel(truth, i), `${M.name} degree ${i + 1}`, got + ' vs ' + degLabel(truth, i)); });
  }
});

S.check('the diatonic triads and 7th chords of every 7-note mode, in every key: roots, notes, names, numerals', ['c:buildChords', 'c:qname', 'p:QUAL', 'p:ROMAN', 's:drill'], ok => {
  for (const sev of [false, true]) {
    P.in(`D.sev=${sev}`);
    for (const M of allModes().filter(m => m.n === 7)) {
      const t = MODE_TRUTH[M.name];
      for (let k = 0; k < 12; k++) {
        setFocus(k, M.fam, M.mode);
        const ch = P.in('cur.chords');
        ok(ch.length === 7, `${M.name} ${k}: seven chords`);
        ch.forEach((c, i) => {
          const want = [0, 2, 4].concat(sev ? [6] : []).map(j => (k + t[(i + j) % 7]) % 12);
          const where = `${M.name} in ${P.in('keyName()')}, chord ${i + 1} ${c.name} ${c.roman}`;
          ok(c.root === (k + t[i]) % 12, where + ': root');
          ok(c.tones.map(x => (k + x) % 12).join() === want.join(), where + ': notes stacked in thirds');
          // read the name with the table above (the app's parseChord takes one accidental and has no +maj7: see the findings)
          const rm = /^([A-G][♯♭]*)(.*)$/.exec(c.name), rel = SUFFIX[rm[2]];
          ok(rel, where + ': a chord symbol with a textbook reading');
          const pc = rel && rel.map(r => (pcOf(rm[1]) + r) % 12).sort((a, b) => a - b).join();
          ok(pc === [...want].sort((a, b) => a - b).join(), where + ': the name spells these notes', pc);
          ok(pcOf(c.name) === c.root && c.name.startsWith(P.in(`noteName(${c.root})`)), where + ': named from the key\'s spelling');
          const third = (t[(i + 2) % 7] - t[i] + 12) % 12, fifth = (t[(i + 4) % 7] - t[i] + 12) % 12;
          const q = TRIAD[third + ',' + fifth];
          const rn = c.roman.replace(/^[♯♭]+/, '');
          ok(third === 4 ? /^[IV]+/.test(rn) : /^[iv]+/.test(rn), where + ': numeral case follows the 3rd');
          ok(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i] === rn.match(/^[IVX]+/i)[0].toUpperCase(), where + ': numeral degree');
          const a = ((t[i] - MAJOR[i] + 18) % 12) - 6;
          ok(c.roman.startsWith(accs(a)) && !/^[♯♭]/.test(c.roman.slice(accs(a).length)), where + ': numeral accidental');
          if (!sev && q === 'dim') ok(/°/.test(c.roman) && /dim|°/.test(c.name), where + ': diminished marked');
          if (!sev && q === 'aug') ok(/\+/.test(c.roman) && /aug|\+/.test(c.name), where + ': augmented marked');
        });
      }
    }
  }
  P.in('D.sev=true');
});

S.check('every chord suffix on every root spells its notes from the root letter', ['c:chordSpell', 'c:chordDeg', 'c:degSym', 'c:parseChord', 'c:letterOf', 'p:CHORD_SUF', 'p:LETTER'], ok => {
  const sufs = P.in('Object.keys(CHORD_SUF)');
  const roots = ['C', 'C♯', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  for (const r of roots) for (const s of sufs) {
    const name = r + s;
    const sp = P.in(`(()=>{const c=parseChord(${JSON.stringify(name)}); return c?chordSpell(c):null;})()`);
    ok(sp, name + ' parses');
    if (!sp) continue;
    const rel = P.in(`CHORD_SUF[${JSON.stringify(s)}]`);
    ok(sp.map(x => x.p).join() === rel.map(x => (pcOf(r) + x) % 12).join(), name + ': notes', sp.map(x => x.name).join(' '));
    for (const x of sp) {
      ok(pcOf(x.name) === x.p, `${name}: ${x.name} sounds as its pitch`);
      ok(LETTERS.indexOf(x.name[0]) === (LETTERS.indexOf(r[0]) + x.deg - 1) % 7, `${name}: ${x.name} is degree ${x.deg} by letter`);
    }
  }
});

S.check('the five positions of every key and mode hold the scale, low to high, inside the neck', ['c:positions', 'c:boxNotes', 'c:dset', 'c:ivOf', 'c:tunCaged', 'p:CAGED'], ok => {
  P.in("D.where='focus'; D.line='scale'");
  const NF = P.in('NF');
  for (const M of allModes().filter(m => m.fam === 'major' || m.fam === 'pent' || m.fam === 'blues')) {
    const truth = MODE_TRUTH[M.name];
    for (let k = 0; k < 12; k++) {
      setFocus(k, M.fam, M.mode);
      const pos = P.in('cur.pos');
      const where = `${M.name} in ${P.in('keyName()')}`;
      ok(pos.length >= 5, where + ': at least five positions', pos.length);
      ok(pos.every((p, i) => p.lo >= 0 && p.hi <= NF && p.hi - p.lo <= 5 && (!i || p.lo >= pos[i - 1].lo)), where + ': inside the neck, low to high', pos.map(p => p.lo + '-' + p.hi).join(' '));
      for (const p of pos) {
        P.in(`F.pos=${p.lo}; refresh();`);
        const notes = P.in('boxNotes()'), open = P.in('MIDI');
        const pcs = new Set(notes.map(n => (open[n.s] + n.f) % 12));
        ok(notes.every(n => truth.includes(((open[n.s] + n.f) % 12 - k + 12) % 12)), `${where} ${p.label}: only scale notes`);
        ok(truth.every(s => pcs.has((k + s) % 12)), `${where} ${p.label}: every scale note`);
        ok(notes.every((n, i) => !i || n.m > notes[i - 1].m), `${where} ${p.label}: low to high, no pitch twice`);
        ok(notes.every(n => n.f >= p.lo - 1 && n.f <= p.hi + 1), `${where} ${p.label}: inside its frets`);
      }
      P.in('F.pos=-1; refresh();');
    }
  }
});

S.check('Explore: the neck shows every note of the scale and nothing else, each labelled with its degree or name, in every key and mode', ['tab:explore', 'a:mode:explore', 'c:renderBoard', 'c:drawBoard', 'c:relabelNeck', 'c:render', 'c:focusChanged', 's:labels', 's:focus'], ok => {
  const IVN = ['R', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  // the focus bar's pickers, as a player changes them (Explore keeps its own degree choices in step through these)
  const pick = (id, v) => { const el = P.d.getElementById(id); el.value = String(v); el.dispatchEvent(new P.w.Event('change', { bubbles: true })); };
  P.click(P.d.querySelector('[data-mode=explore]'));
  ok(P.in('st.mode') === 'explore', 'the Explore tab opens');
  for (const labels of ['iv', 'notes']) {
    P.in(`saved.labels=${JSON.stringify(labels)}`);
    for (const M of allModes()) {
      const truth = MODE_TRUTH[M.name];
      for (let k = 0; k < 12; k++) {
        pick('selFam', M.fam); pick('selMode', M.mode); pick('selKey', k); P.in('F.pos=-1; refresh(); render();');
        const open = P.in('MIDI'), where = `${M.name} in ${P.in('keyName()')} (${labels})`;
        const cells = [...P.d.querySelectorAll('#neck .cell')];
        let missing = 0, extra = 0, wrong = [];
        for (const c of cells) {
          const s = +c.dataset.s, f = +c.dataset.f, pc = (open[s] + f) % 12, iv = (pc - k + 12) % 12, dot = c.querySelector('.dot');
          const inScale = truth.includes(iv);
          if (inScale && !dot) missing++;
          if (!inScale && dot) extra++;
          if (!dot || !inScale) continue;
          const name = c.getAttribute('aria-label').split(', ').pop();
          if (pcOf(name) !== pc) wrong.push(`${s}/${f} named ${name}`);
          if (name !== P.in(`noteName(${pc})`)) wrong.push(`${s}/${f} spoken as ${name}, shown as ${P.in(`noteName(${pc})`)}`);
          // note names follow the key's spelling (noteName, checked above), on the dot and in the cell's spoken name alike
          const want = labels === 'notes' ? P.in(`noteName(${pc})`) : M.n === 7 ? degLabel(truth, truth.indexOf(iv)) : IVN[iv];
          if (dot.textContent !== want) wrong.push(`${s}/${f} shows ${dot.textContent}, want ${want}`);
        }
        ok(cells.length === 6 * (P.in('NF') + 1), where + ': a cell for every string and fret', cells.length);
        ok(!missing && !extra, where + ': dots on exactly the scale notes', { missing, extra });
        ok(!wrong.length, where + ': names and labels', wrong.slice(0, 4).join('; '));
      }
    }
  }
  P.in("saved.labels='iv'"); pick('selFam', 'major'); pick('selKey', 0);
});

S.check('every chord name the Drill shows reads back (parseChord) as the same notes, double sharps and flats and +maj7 included', ['c:parseChord', 'c:parseChords', 'p:CHORD_SUF', 'p:QUAL'], ok => {
  // more textbook symbols than SUFFIX: the rest of what QUAL can name
  const MORE = { '7♭5': [0, 4, 6, 10], 'maj7♭5': [0, 4, 6, 11], '°(maj7)': [0, 3, 6, 11], '+7': [0, 4, 8, 10], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9] };
  const read = name => { const m = /^([A-G][♯♭]*)(.*)$/.exec(name), rel = SUFFIX[m[2]] || MORE[m[2]]; return rel && { root: pcOf(m[1]), pcs: rel.map(r => (pcOf(m[1]) + r) % 12).sort((a, b) => a - b).join() }; };
  const back = name => P.in(`(()=>{const c=parseChord(${JSON.stringify(name)}); return c&&{root:c.root,name:c.name,pcs:c.rel.map(r=>(c.root+r)%12).sort((a,b)=>a-b).join()};})()`);
  for (const sev of [false, true]) {
    P.in(`D.sev=${sev}`);
    for (const M of allModes().filter(m => m.n === 7)) for (let k = 0; k < 12; k++) {
      setFocus(k, M.fam, M.mode);
      for (const c of P.in('cur.chords')) {
        const want = read(c.name), got = back(c.name), where = `${M.name} in ${P.in('keyName()')}: ${c.name}`;
        ok(want, where + ': a textbook reading');
        ok(got && want && got.root === want.root && got.pcs === want.pcs && got.name === c.name, where + ': reads back', got);
      }
    }
  }
  P.in('D.sev=true');
  // every QUAL name on roots with single and double accidentals, as typed (## and bb too)
  const quals = Object.values(P.in('QUAL'));
  for (const L of 'CDEFGAB') for (const a of ['', '♯', '♭', '♯♯', '♭♭']) for (const q of quals) {
    const name = L + a + q, want = read(name);
    for (const typed of [name, L + a.replace(/♯/g, '#').replace(/♭/g, 'b') + q]) {
      const got = back(typed);
      ok(want && got && got.root === want.root && got.pcs === want.pcs && got.name === name, `${typed} reads as ${name}`, got);
    }
    const slash = back(name + '/' + L + a);
    ok(slash && slash.name === name, `${name}/${L + a}: a bass on the root is the plain chord`, slash);
  }
});

// ---- batch 2: drill lines and voicings
const LINE_P = ['updown', 'thirds', 'g3', 'g4', 'strings'], TONE_P = ['arp', 'enclose', 'walk'];
function drillSet(o) { P.in(Object.entries(o).map(([k, v]) => `D.${k}=${JSON.stringify(v)};`).join('') + 'fixLine(); refresh();'); }
const seqNotes = () => P.in('genSeq()');

S.check('scale and chord-tone drills: every note in the scale (or the chord), starting and ending on the root, inside the position, in every key, mode, pattern and position', ['c:genSeq', 'c:genLine', 'c:genRaw', 'c:fixLine', 'c:climbNotes', 'c:isLinePlan', 'p:LINE_PATS', 'p:TONE_PATS', 'p:DRILL_DEF'], ok => {
  const open = P.in('MIDI');
  for (const M of allModes().filter(m => m.fam !== 'chrom')) {
    const truth = MODE_TRUTH[M.name];
    for (let k = 0; k < 12; k++) {
      setFocus(k, M.fam, M.mode);
      const pos = P.in('cur.pos').map(p => p.lo).concat([-1]);
      for (const plan of ['line', 'tones']) for (const pattern of plan === 'line' ? LINE_P : TONE_P) for (const lo of pos) {
        drillSet({ plan, prog: 'one', pattern, sub: 2, pad: false, resolve: 'key', where: 'focus', chord: 0 });
        P.in(`F.pos=${lo}; refresh();`);
        const seq = seqNotes(), notes = seq.filter(n => !n.rest && !n.chord);
        const where = `${M.name} in ${P.in('keyName()')}, ${pattern}, ${lo < 0 ? 'whole neck' : 'frets ' + lo}`;
        const chordPcs = new Set(P.in('[...cur.chordPcs]'));
        ok(P.in('D.line') === 'scale', where + ': a line, not a progression');
        ok(notes.length > 0, where + ': notes');
        if (!notes.length) continue;
        ok(notes.every(n => n.m === open[n.s] + n.f && truth.includes(((open[n.s] + n.f) % 12 - k + 120) % 12)), where + ': every note in the scale');
        const ends = [notes[0], notes[notes.length - 1]].map(n => (open[n.s] + n.f) % 12);
        ok(ends.every(p => p === k), where + ': starts and ends on the root', ends);
        ok(seq.length % (4 * 2) === 0, where + ': fills whole bars', seq.length);
        if (lo >= 0) { const hi = lo + 4; ok(notes.every(n => n.f >= lo - 1 && n.f <= hi + 1), where + ': inside the position'); }
        if (pattern === 'arp') ok(notes.every(n => chordPcs.has((open[n.s] + n.f) % 12)), where + ': arpeggio = chord tones only');
        if (pattern === 'updown' && lo >= 0) {
          const box = P.in('boxNotes()'), ms = box.map(n => n.m), top = Math.max(...notes.map(n => n.m)), bot = Math.min(...notes.map(n => n.m));
          ok(top === Math.max(...ms) && bot === Math.min(...ms), where + ': runs from the bottom of the box to the top');
          ok(notes.every((n, i) => !i || Math.abs(ms.indexOf(n.m) - ms.indexOf(notes[i - 1].m)) === 1), where + ': one scale step at a time');
        }
        if (pattern === 'thirds' && lo >= 0) {
          const ms = P.in('boxNotes()').map(n => n.m), body = notes.filter((n, i) => i % 1 === 0);
          ok(body.some((n, i) => i && Math.abs(ms.indexOf(n.m) - ms.indexOf(body[i - 1].m)) === 2), where + ': skips a scale note (thirds)');
        }
      }
    }
  }
  drillSet({ plan: 'line', pattern: 'updown' }); P.in('F.pos=-1; refresh();');
});

S.check('drill subdivisions and the chord on beat 1: every bar is whole, and with the chord on each bar opens with it', ['c:genSeq', 'p:SUBS', 's:drill'], ok => {
  setFocus(0, 'major', 0); P.in('F.pos=0; refresh();');
  for (const sub of [1, 2, 3, 4]) for (const pad of [false, true]) for (const pattern of LINE_P) {
    drillSet({ plan: 'line', prog: 'one', pattern, sub, pad });
    const seq = seqNotes(), bar = 4 * sub, where = `${pattern}, ${sub} a beat, chord ${pad}`;
    ok(seq.length && seq.length % bar === 0, where + ': whole bars', seq.length);
    if (pad) for (let b = 0; b < seq.length; b += bar) ok(seq[b].chord && seq.slice(b + 1, b + bar).every(n => !n.chord), where + ': bar ' + (b / bar + 1) + ' opens with the chord, once');
    else ok(seq.every(n => !n.chord), where + ': no chord without the chord row');
  }
  drillSet({ sub: 2, pad: false, pattern: 'updown' }); P.in('F.pos=-1; refresh();');
});

S.check('resolve to the chord: lines over any chord of the key start and end on that chord\'s root', ['c:genLine', 's:drill'], ok => {
  const open = P.in('MIDI');
  for (let k = 0; k < 12; k++) for (let ch = 0; ch < 7; ch++) {
    setFocus(k, 'major', 0); P.in(`F.pos=${P.in('cur.pos')[0].lo};`);
    drillSet({ plan: 'line', prog: 'one', pattern: 'updown', sub: 2, pad: false, resolve: 'chord', chord: ch });
    const root = P.in('cur.chord.root'), notes = seqNotes().filter(n => !n.rest && !n.chord);
    ok(root === (k + MODE_TRUTH['Ionian (major)'][ch]) % 12, `key ${k} chord ${ch + 1}: the chord's root`);
    ok([notes[0], notes[notes.length - 1]].every(n => (open[n.s] + n.f) % 12 === root), `key ${k} chord ${ch + 1}: starts and ends on ${P.in('noteName(cur.chord.root)')}`);
  }
  drillSet({ resolve: 'key', chord: 0 }); P.in('F.pos=-1; refresh();');
});

S.check('voicings: every chord of every key and 7-note mode, in every position, plays exactly its notes with the root in the bass, inside the box, playable', ['c:findVoicing', 'c:neckVoicing', 'c:fingering', 'c:chordBox', 'p:SHAPES'], ok => {
  const open = P.in('MIDI');
  for (const M of allModes().filter(m => m.n === 7)) for (let k = 0; k < 12; k++) {
    setFocus(k, M.fam, M.mode);
    const pos = P.in('cur.pos').map(p => p.lo).concat([-1]);
    for (const sev of [false, true]) for (let ch = 0; ch < 7; ch++) for (const lo of pos) {
      P.in(`D.sev=${sev}; D.chord=${ch}; F.pos=${lo}; refresh();`);
      const v = P.in('cur.voicing'), c = P.in('cur.chord');
      const where = `${M.name} in ${P.in('keyName()')}, ${c.name}${lo < 0 ? ' whole neck' : ' frets ' + lo}`;
      if (!v || !v.frets) { ok(false, where + ': a voicing'); continue; }
      const played = v.frets.map((f, s) => f == null ? null : open[s] + f).filter(x => x != null);
      const pcs = new Set(played.map(m => m % 12)), want = new Set(c.tones.map(t => (k + t) % 12));
      ok([...pcs].every(p => want.has(p)), where + ': only chord notes', v.frets.join(' '));
      const fifth = (c.root + 7) % 12;
      ok([...want].every(p => pcs.has(p) || (p === fifth && want.size > 3)), where + ': every chord note (the 5th may go in a 7th chord)', v.frets.join(' '));
      ok(Math.min(...played) % 12 === c.root, where + ': root in the bass', v.frets.join(' '));
      ok(played.length >= 3, where + ': at least three strings', v.frets.join(' '));
      const fr = v.frets.filter(f => f != null && f > 0);
      ok(!fr.length || Math.max(...fr) - Math.min(...fr) <= 4, where + ': a span the hand can hold', v.frets.join(' '));
      if (lo >= 0) ok(fr.every(f => f >= lo - 1 && f <= lo + 5), where + ': inside the box', v.frets.join(' '));
      const fg = P.in(`fingering(${JSON.stringify(v.frets)})`);
      const fingers = new Set(fg.fing.filter(f => f > 0));
      ok(fg.fing.every((f, s) => (v.frets[s] == null) === (f == null) && (v.frets[s] === 0) === (f === 0)), where + ': a finger for each fretted string', fg.fing.join(' '));
      ok(fingers.size <= 4, where + ': four fingers at most', fg.fing.join(' '));
    }
  }
  P.in('D.sev=true; D.chord=0; F.pos=-1; refresh();');
});

// ---- batch 3: timing on the pinned clock (the audio clock is P.w.__ms / 1000, moved by hand)
// Plays with the real Play button, then drives the scheduler by hand: every queued step and every sounded note is
// recorded (toneAt and click are wrapped), and compared with times worked out here from the tempo and the grid.
function play(secs, setup) {
  P.in(`window.__snd=[]; window.__t0=window.__t0||toneAt; window.__c0=window.__c0||click;
    toneAt=(m,t,v,l)=>window.__snd.push({m,t,v,kind:'tone'}); click=(t,f,v)=>window.__snd.push({t,f,v,kind:'click'});`);
  if (setup) setup();
  P.in('if(st.playing) stopMet();');
  if (P.in('st.mode') !== 'drill') P.click(P.d.querySelector('[data-mode=drill]'));
  const q = [];
  P.click(P.d.querySelector('[data-act=play]'));
  P.in('clearInterval(met.timer); cancelAnimationFrame(met.raf);');
  const t0 = P.w.__ms / 1000;
  q.push(...P.in('met.queue.splice(0)'));
  for (let ms = 0; ms < secs * 1000; ms += 10) { P.tick(10); P.in('schedule()'); q.push(...P.in('met.queue.splice(0)')); }
  const snd = P.in('window.__snd');
  P.in('stopMet(); toneAt=window.__t0; click=window.__c0;');
  return { t0, q, snd };
}
const near = (a, b) => Math.abs(a - b) < 1e-6;

S.check('scale lines keep time: a bar of count-in, then every step on its grid at every subdivision and tempo, the clicks on the beats, and the tempo ramp after each pass', ['a:act:play', 'c:startMet', 'c:stopMet', 'c:schedule', 'c:passEnd', 'c:click', 'c:toneAt', 'c:ensureAC', 's:bpm', 'p:RAMPS', 'p:SUBS'], ok => {
  setFocus(0, 'major', 0); P.in('F.pos=0; refresh();');
  const open = P.in('MIDI');
  for (const sub of [1, 2, 3, 4]) for (const bpm of [40, 96, 200]) {
    drillSet({ plan: 'line', prog: 'one', pattern: 'updown', sub, pad: false, click: true, notes: true, ramp: 0 });
    P.in(`saved.bpm=${bpm}; st.seq=genSeq();`);
    const seq = P.in('st.seq'), step = 60 / bpm / sub, where = `${sub} a beat at ${bpm} bpm`;
    const { q, snd } = play(seq.length * step + 4 * 60 / bpm + 0.5);
    const counts = q.filter(e => 'count' in e), steps = q.filter(e => 'k' in e);
    ok(counts.map(e => e.count).join() === '1,2,3,4', where + ': four counts', counts.map(e => e.count).join());
    ok(counts.every((e, i) => !i || near(e.t - counts[i - 1].t, 60 / bpm)), where + ': counts a beat apart');
    ok(steps.length >= seq.length && near(steps[0].t - counts[0].t, 4 * 60 / bpm), where + ': the line starts on the bar after the count');
    ok(steps.every((e, i) => near(e.t - steps[0].t, i * step)), where + ': every step on the grid');
    ok(steps.slice(0, seq.length).every((e, i) => e.k === i) && steps.length > seq.length && steps[seq.length].k === 0, where + ': the line in order, then again from the top');
    // the notes sound at their steps, with their pitches
    const tones = snd.filter(s => s.kind === 'tone');
    const want = steps.filter(e => { const n = seq[e.k]; return n && !n.rest && !n.chord; }).map(e => [open[seq[e.k].s] + seq[e.k].f, e.t]);
    ok(want.every(([m, t]) => tones.some(x => x.m === m && near(x.t, t))), where + ': each note sounds at its step');
    // clicks: one on every beat, louder on the bar, from the count-in on
    const clicks = snd.filter(s => s.kind === 'click' && s.v >= 0.25);
    ok(clicks.every((c, i) => !i || near(c.t - clicks[i - 1].t, 60 / bpm)), where + ': a click every beat');
    ok(clicks.every((c, i) => (i % 4 === 0) === (c.v === 0.4)), where + ': the accent on beat 1');
  }
  // the ramp: after each pass the tempo goes up by the ramp, never past 260
  for (const [ramp] of P.in('RAMPS')) {
    drillSet({ plan: 'line', prog: 'one', pattern: 'updown', sub: 2, ramp });
    P.in('saved.bpm=250; st.seq=genSeq();');
    const len = P.in('st.seq.length');
    const { q } = play(3 * len * 60 / 250 / 2 + 2.5);
    const bpm = P.in('saved.bpm');
    ok(ramp ? bpm > 250 && bpm <= 260 && (bpm - 250) % ramp === 0 || bpm === 260 : bpm === 250, `ramp ${ramp}: tempo after three passes`, bpm);
    ok(!ramp || q.some(e => e.bpm), `ramp ${ramp}: the new tempo is shown`);
  }
  P.in('D.ramp=0; saved.bpm=80; F.pos=-1; refresh();');
});

S.check('strum patterns: every pattern on every chord of a progression, each stroke on its 8th or 16th (shuffle: two thirds through the beat), down on the beat, up between, ghosts silent, chucks muted, voiced as shown', ['c:pschedule', 'c:rstrum', 'c:genProg', 'c:curPat', 'c:stepKind', 'p:RPATS', 's:rhythm', 'r:rpat'], ok => {
  setFocus(0, 'major', 0); P.in('F.pos=0; refresh();');
  const open = P.in('MIDI'), pats = Object.values(P.in('RPAT'));
  for (const pat of pats) for (const bpm of [60, 140]) {
    drillSet({ plan: 'strum', prog: 'pop', sub: 2, click: true, notes: true, ramp: 0 });
    P.in(`R.pat=${JSON.stringify(pat.id)}; R.swing=${!!pat.swing}; saved.bpm=${bpm}; refresh(); st.seq=genSeq();`); // as picking it in the Strum row does
    const seq = P.in('st.seq'), prog = P.in('cur.prog'), where = `${pat.name} at ${bpm} bpm`;
    const dur = 60 / bpm * 4 / pat.res, bars = prog.length;
    ok(seq.length === bars * pat.res, where + ': one bar of the pattern per chord', seq.length);
    ok(seq.every((n, i) => n.chord && n.k === i % pat.res && n.ci === Math.floor(i / pat.res) && n.strum === pat.steps[n.k]), where + ': the pattern\'s steps, chord by chord');
    ok(seq.every(n => { const c = n.strum; const flip = /[XAM]/.test(c); return n.down === (flip ? n.k % 2 === 1 : n.k % 2 === 0); }), where + ': down on the beat and on the 8th, up between (X, A, M the other way)');
    const { q, snd } = play(bars * 4 * 60 / bpm + 4 * 60 / bpm + 0.3);
    const all = q.filter(e => 'k' in e), steps = all.slice(0, seq.length);
    const start = steps[0].t;
    ok(steps.every((e, i) => near(e.t, start + i * dur + (pat.swing && i % 2 === 1 ? dur / 3 : 0))), where + ': each stroke on its grid' + (pat.swing ? ' (shuffle)' : ''));
    const tones = snd.filter(s => s.kind === 'tone');
    steps.forEach((e, i) => {
      const n = seq[e.k], v = prog[n.ci].voicing.frets, next = i + 1 < all.length ? all[i + 1].t : e.t + dur;
      const at = tones.filter(x => x.t >= e.t - 1e-6 && x.t < next - 1e-6).map(x => x.m);
      const c = n.strum.toLowerCase();
      if (c === '.' || c === 'm') { ok(!at.length, `${where} step ${e.k} (${n.strum}): no notes`); return; }
      const strings = (n.down ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2]).filter(s => v[s] != null);
      ok(at.join() === strings.map(s => open[s] + v[s]).join(), `${where} step ${e.k} (${n.strum} ${n.down ? 'down' : 'up'}) on ${prog[n.ci].ch.name}: the voicing's strings in order`, at.join() + ' vs ' + strings.map(s => open[s] + v[s]).join());
    });
  }
  P.in("R.pat='backbeat'; F.pos=-1; refresh();");
});

async function main() {
  P = page();
  await wait(200);
  if (P.errs.length) console.log('page errors at start: ' + P.errs.join(' | '));
  const { bad, n, covered } = await S.run();
  P.close();
  // coverage against the catalog
  const cat = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'features.json'), 'utf8'));
  const ids = [...Object.keys(cat.components).map(k => 'c:' + k), ...Object.entries(cat.surfaces.actions).flatMap(([a, v]) => Object.keys(v).map(x => 'a:' + a + ':' + x)),
    ...Object.keys(cat.surfaces.saved).map(k => 's:' + k), ...Object.keys(cat.surfaces.storage).map(k => 'k:' + k), ...cat.surfaces.tabs.map(t => 'tab:' + t), ...Object.keys(cat.surfaces.rows).map(k => 'r:' + k), ...Object.keys(cat.surfaces.tools).map(k => 't:' + k)];
  const unknown = [...covered].filter(c => !c.startsWith('p:') && !ids.includes(c));
  if (unknown.length) { console.log('FAIL checks name entries the catalog lacks: ' + unknown.join(', ')); }
  const have = ids.filter(i => covered.has(i)).length;
  if (process.argv.includes('--gaps')) console.log(ids.filter(i => !covered.has(i)).join('\n'));
  console.log(`features: ${n} assertions, bad ${bad + unknown.length}; ${have} of ${ids.length} catalog entries have a check`);
  process.exit(bad + unknown.length ? 1 : 0);
}
main();
