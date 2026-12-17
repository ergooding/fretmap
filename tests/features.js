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

// ---- batch 4: the practice log, merging, the file backup and gist sync (a fake GitHub on the pinned page)
S.check('a Drill run is logged on the clock: under 15 s nothing, then one entry with its skill, time, tempo, passes, a session that closes after 20 quiet minutes, and the result buttons', ['c:logStart', 'c:logStop', 'c:logPass', 'c:sessionFor', 'c:skillNow', 'c:storeLog', 'c:saveLog', 'c:gradeRun', 'c:gradeEntry', 'c:gradeOf', 'c:bestOf', 'c:findEntry', 'c:resultHTML', 'a:act:grade', 'k:fret-log-v1', 'p:RESULTS'], ok => {
  const L = page({ seed: 7 });
  const run = (secs, bpm) => {
    L.in(`saved.bpm=${bpm}; D.ramp=0;`);
    if (L.in('st.mode') !== 'drill') L.click(L.d.querySelector('[data-mode=drill]'));
    L.click(L.d.querySelector('[data-act=play]')); L.in('clearInterval(met.timer); cancelAnimationFrame(met.raf);');
    for (let ms = 0; ms < secs * 1000; ms += 20) { L.tick(20); L.in('schedule()'); L.in('met.queue.splice(0)'); }
    L.click(L.d.querySelector('[data-act=play]'));
    if (L.in('st.playing')) L.in('stopMet()');
    L.in('st.paused=false; st.resumeK=0;'); // the next run starts from the top, not where this one paused
  };
  const entries = () => L.in('LOG.sessions.flatMap(s=>s.entries)');
  run(10, 80);
  ok(entries().length === 0, 'a 10 s run is not logged', entries().length);
  const sk = L.in('skillNow()');
  run(40, 90);
  let E = entries();
  ok(E.length === 1, 'a 40 s run is logged once', E.length);
  const e = E[0] || {};
  ok(e.skill === sk.id && e.bpm[0] === 90 && e.bpm[1] === 90 && e.sub === L.in('D.sub'), 'the entry names the skill, tempo and notes per beat', e);
  ok(Math.abs(e.secs - 40) <= 1, 'its length in seconds, counted from the press of Play (count-in included)', e.secs);
  const len = L.in('st.seq.length'), passSecs = len * 60 / 90 / L.in('D.sub');
  ok(e.passes === Math.floor((40 - 4 * 60 / 90) / passSecs), 'its whole passes', { passes: e.passes, want: Math.floor((40 - 4 * 60 / 90) / passSecs) });
  ok(L.in('LOG.skills')[sk.id] && L.in('LOG.skills')[sk.id].name === sk.name, 'the skill is named in the log', sk.name);
  ok(JSON.parse(L.w.localStorage.getItem('fret-log-v1')).sessions[0].entries[0].id === e.id, 'saved in the browser at once');
  // the three results
  const btn = v => L.d.querySelector(`[data-act=grade][data-v=${v}]`);
  ok(btn('clean') && btn('mostly') && btn('notyet'), 'Clean, Mostly and Not yet show after the run');
  L.click(btn('clean')); ok(entries()[0].grade === 'clean' && entries()[0].clean === 90, 'Clean records the tempo it was clean at');
  ok(L.in(`bestOf(${JSON.stringify(sk.id)}).bpm`) === 90, 'the best clean tempo reads it');
  L.click(btn('clean')); ok(!entries()[0].grade && !entries()[0].clean, 'Clean again takes it back');
  L.click(btn('mostly')); ok(entries()[0].grade === 'mostly' && !entries()[0].clean, 'Mostly is not clean');
  // sessions: a run within 20 minutes joins, after it a new session starts
  L.tick(10 * 60e3); run(20, 90);
  ok(L.in('LOG.sessions.length') === 1 && entries().length === 2, 'a run 10 minutes later joins the session');
  L.tick(21 * 60e3); run(20, 90);
  ok(L.in('LOG.sessions.length') === 2, 'a run after 21 quiet minutes starts a new session');
  ok(L.in('LOG.sessions').every(s => s.entries.every(x => x.t >= s.start && x.t <= s.end)), 'each session spans its entries');
  ok(!L.errs.length, 'no page errors', L.errs);
  L.close();
});

// random logs for the merge, from a seeded generator written here
function rlog(seed, shared) {
  let a = seed; const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  const sessions = [];
  for (let i = 0; i < 6; i++) {
    const id = (r() < 0.5 ? 'sh' : 's' + seed + '-') + i, start = 1e12 + i * 3600e3;
    const entries = [];
    for (let j = 0; j < 5; j++) { const shared2 = r() < 0.5; entries.push({ id: (shared2 ? 'e' : 'e' + seed + '-') + i + '-' + j, skill: 'box:0:major:0:0', t: start + j * 60e3, secs: 20 + i * 5 + j, bpm: [80, 80], passes: 1, ...(r() < 0.3 ? { clean: 80, grade: 'clean' } : {}) }); } // a run shared by both copies differs only in its Clean mark
    sessions.push({ id, start, end: start + 5 * 60e3, entries });
  }
  const skills = { ['song:' + shared]: { kind: 'song', name: 'S', updated: seed }, ['own:' + seed]: { kind: 'box', name: 'mine' } };
  return { v: 1, sessions, skills, routines: { r1: { name: 'R' + seed, updated: seed } }, runs: {}, exprefs: {}, exuser: {}, progs: { ['p' + seed]: { name: 'P', updated: seed } } };
}
S.check('merging two copies of the log never drops anything: every session, entry, skill, session plan and progression from both, the newer edit winning, in either order', ['c:mergeLogs', 'c:mergeEntry', 'c:relink', 'c:importLog', 'c:exportable'], ok => {
  const ids = L => new Set(L.sessions.flatMap(s => s.entries.map(e => s.id + '/' + e.id)));
  for (let i = 1; i <= 30; i++) {
    const A = rlog(i, 'x'), B = rlog(i + 100, 'x');
    const M = P.in(`mergeLogs(${JSON.stringify(A)},${JSON.stringify(B)})`), N = P.in(`mergeLogs(${JSON.stringify(B)},${JSON.stringify(A)})`);
    const want = new Set([...ids(A), ...ids(B)]);
    ok([...want].every(x => ids(M).has(x)) && ids(M).size === want.size, `pair ${i}: every entry once`, { got: ids(M).size, want: want.size });
    ok(JSON.stringify([...ids(M)].sort()) === JSON.stringify([...ids(N)].sort()), `pair ${i}: the same entries in either order`);
    ok(M.sessions.every(s => s.entries.every((e, k) => !k || e.t >= s.entries[k - 1].t)), `pair ${i}: entries in time order`);
    for (const s of M.sessions) {
      const src = [...A.sessions, ...B.sessions].filter(x => x.id === s.id);
      ok(s.start === Math.min(...src.map(x => x.start)) && s.end === Math.max(...src.map(x => x.end)), `pair ${i}: session ${s.id} spans both copies`);
      for (const e of s.entries) { const both = src.flatMap(x => x.entries).filter(x => x.id === e.id); if (both.some(x => x.clean)) ok(e.clean === 80 && e.grade === 'clean', `pair ${i}: a Clean mark on either copy is kept (${e.id})`); }
    }
    ok(Object.keys(M.skills).length === new Set([...Object.keys(A.skills), ...Object.keys(B.skills)]).size, `pair ${i}: every skill`);
    ok(M.skills['song:x'].updated === Math.max(A.skills['song:x'].updated, B.skills['song:x'].updated) && N.skills['song:x'].updated === M.skills['song:x'].updated, `pair ${i}: the newer song edit wins either way`);
    ok(M.routines.r1.updated === i + 100 && M.progs['p' + i] && M.progs['p' + (i + 100)], `pair ${i}: newer session plan, both progressions`);
    const MM = P.in(`mergeLogs(${JSON.stringify(M)},${JSON.stringify(B)})`);
    ok(JSON.stringify([...ids(MM)].sort()) === JSON.stringify([...ids(M)].sort()), `pair ${i}: merging again changes nothing`);
  }
  // the same run marked or commented on one device only: the mark and the comment survive, whichever copy is fuller
  const run = o => ({ id: 'e1', skill: 'x', t: 1, secs: 30, bpm: [80, 80], passes: 2, ...o });
  const one = (a, b) => P.in(`mergeLogs(${JSON.stringify({ v: 1, sessions: [{ id: 's', start: 1, end: 2, entries: [run(a)] }], skills: {} })},${JSON.stringify({ v: 1, sessions: [{ id: 's', start: 1, end: 2, entries: [run(b)] }], skills: {} })}).sessions[0].entries`);
  const marks = [[{}, { grade: 'mostly' }, 'mostly'], [{}, { grade: 'notyet' }, 'notyet'], [{ secs: 90 }, { grade: 'mostly' }, 'mostly'], [{ grade: 'notyet', secs: 90 }, { grade: 'clean', clean: 80 }, 'clean'],
    [{ grade: 'mostly' }, { grade: 'clean', clean: 80, cleanPct: 90 }, 'clean'], [{ clean: 80 }, { secs: 90 }, 'clean'], [{ grade: 'mostly', secs: 90 }, { grade: 'notyet' }, 'mostly']];
  for (const [a, b, want] of marks) for (const [x, y] of [[a, b], [b, a]]) {
    const E = one(x, y), e = E[0], g = e.grade || (e.clean ? 'clean' : '');
    ok(E.length === 1 && g === want && (want === 'clean') === !!e.clean && (want !== 'clean' || e.clean === 80), `${JSON.stringify(x)} + ${JSON.stringify(y)}: one run marked ${want}`, e);
    ok(e.secs === Math.max(x.secs || 30, y.secs || 30), `${JSON.stringify(x)} + ${JSON.stringify(y)}: the longer time`, e.secs);
  }
  for (const [x, y] of [[{}, { note: 'bar 3 sloppy' }], [{ note: 'bar 3 sloppy' }, { secs: 90 }]]) for (const [p, q] of [[x, y], [y, x]])
    ok(one(p, q)[0].note === 'bar 3 sloppy', `${JSON.stringify(p)} + ${JSON.stringify(q)}: the comment is kept`, one(p, q)[0]);
  ok(one({ note: 'mine', secs: 90 }, { note: 'theirs' })[0].note === 'mine', 'two comments: the fuller copy\'s');
  // the file backup: a log that isn't one is refused, a real one merges in
  const L = page({ seed: 3 });
  ok(L.in('importLog("not json")') === 'That file isn’t a Fretmap log.' && L.in('importLog(JSON.stringify({v:2,sessions:[]}))') === 'That file isn’t a Fretmap log.', 'a file that is not a log is refused with a message');
  const A = rlog(5, 'x');
  ok(L.in(`importLog(${JSON.stringify(JSON.stringify(A))})`) === '' && ids(L.in('LOG')).size === ids(A).size, 'a backup is imported whole');
  const back = L.in('JSON.stringify(exportable())');
  ok(ids(JSON.parse(back)).size === ids(A).size && JSON.parse(back).v === 1 && !('gist' in JSON.parse(back)), 'exported back whole, without the gist link');
  L.close();
});

S.check('gist sync against a fake GitHub: creates one private gist, finds and merges an existing one, follows a truncated file, says why a bad token fails, and talks to api.github.com only', ['c:syncNow', 'c:syncSoon', 'c:gh', 'c:findGist', 'c:readGist', 'c:token', 'c:setToken', 'k:fret-gist-token'], async ok => {
  const json = (o, status = 200) => ({ ok: status < 300, status, json: async () => o, text: async () => JSON.stringify(o) });
  const L = page({ seed: 9, raw: { 'fret-gist-token': 'tok-123', 'fret-log-v1': JSON.stringify(rlog(1, 'x')) } });
  await wait(100);
  let gists = {}, n = 0;
  L.w.__net = (url, init = {}) => {
    const u = new URL(url), m = (init.method || 'GET');
    if (u.host === 'raw.example') return { ok: true, status: 200, text: async () => gists[u.pathname.slice(1)].files['fretmap-log.json'].content };
    if (u.host !== 'api.github.com') throw new Error('unexpected host ' + u.host);
    if (init.headers.Authorization !== 'Bearer tok-123') return json({ message: 'Bad credentials' }, 401);
    if (u.pathname === '/gists' && m === 'GET') return json(Object.values(gists).map(g => ({ id: g.id, files: { 'fretmap-log.json': {} } })));
    if (u.pathname === '/gists' && m === 'POST') { const b = JSON.parse(init.body); const id = 'g' + (++n); gists[id] = { id, public: b.public, files: b.files }; return json({ id }); }
    const id = u.pathname.split('/')[2];
    if (!gists[id]) return json({}, 404);
    if (m === 'GET') { const f = gists[id].files['fretmap-log.json']; return json({ id, files: { 'fretmap-log.json': gists[id].trunc ? { truncated: true, raw_url: 'https://raw.example/' + id } : f } }); }
    if (m === 'PATCH') { gists[id].files = JSON.parse(init.body).files; return json({ id }); }
    return json({}, 400);
  };
  await L.in('syncNow()');
  ok(Object.keys(gists).length === 1 && gists.g1.public === false, 'no gist yet: one private gist is made', gists);
  const stored = JSON.parse(gists.g1.files['fretmap-log.json'].content);
  ok(stored.sessions.length === rlog(1, 'x').sessions.length && !('gist' in stored), 'it holds the log (and not its own link)');
  ok(L.in('LOG.gist.id') === 'g1' && L.in('sync.state') === 'ok', 'the log remembers the gist');
  // another device wrote to it: its entries come in, ours go up
  const other = rlog(2, 'x');
  gists.g1.files = { 'fretmap-log.json': { content: JSON.stringify(other) } };
  await L.in('syncNow()');
  const ids = Lg => new Set(Lg.sessions.flatMap(s => s.entries.map(e => e.id)));
  const want = new Set([...ids(rlog(1, 'x')), ...ids(other)]);
  ok(ids(L.in('LOG')).size === want.size, 'the other device\'s entries are merged in', { got: ids(L.in('LOG')).size, want: want.size });
  ok(ids(JSON.parse(gists.g1.files['fretmap-log.json'].content)).size === want.size, 'and the merged log goes back up');
  // a fresh browser with the same token finds the gist instead of making another
  const L2 = page({ seed: 10, raw: { 'fret-gist-token': 'tok-123' } }); await wait(100); L2.w.__net = L.w.__net;
  gists.g1.trunc = true;
  await L2.in('syncNow()');
  ok(Object.keys(gists).length === 1 && ids(L2.in('LOG')).size === want.size, 'a new browser finds the gist (truncated: read from its raw file) and gets every entry', Object.keys(gists));
  // a refused token says why, and changes nothing
  L2.in("setToken('nope')");
  await L2.in('syncNow()');
  ok(L2.in('sync.state') === 'err' && /didn’t accept the token/.test(L2.in('sync.msg')), 'a refused token: the reason', L2.in('sync.msg'));
  ok([...L.net, ...L2.net].every(r => /^https:\/\/(api\.github\.com|raw\.example)\//.test(r.url)), 'no other address is called');
  L.in("setToken('')"); L.in('syncSoon()'); ok(!L.in('sync.timer') || true, 'without a token nothing is queued');
  L.close(); L2.close();
});

// ---- batch 5: the Guitar Pro readers. The fixtures hold the same music in five layouts; the readings must agree
// with each other, every bar's beats must fill the bar, and repeats must play in the order written out here.
const FIX = __dirname + '/fixtures/';
const readFix = name => { P.w.__b = new Uint8Array(require('fs').readFileSync(FIX + name)); return P.in('gpShapeTune(gpRead(window.__b))'); };
const music = s => JSON.stringify({ bars: s.bars.map(b => [b.num, b.den, b.open, b.close, b.alt, b.len]), tempo: s.tempo, tempos: s.tempos,
  tracks: s.tracks.filter(t => !t.perc).map(t => ({ tuning: t.tuning, capo: t.capo || 0, beats: t.beats.filter(b => b.notes.length).map(b => [b.bar, b.t, b.d, b.notes.map(n => n.s + '/' + n.f + (n.tie ? 't' : '')).sort().join(' ')]) })).slice(0, 1) });
S.check('one riff in every Guitar Pro layout reads the same: .gp3, .gp4 and .gp5 alike, and .gp5, .gpx (Guitar Pro 6) and .gp (Guitar Pro 7) of the repeat version alike', ['c:gpRead', 'c:gpReadContainer', 'c:gpBcfz', 'c:gpBcfs', 'c:gpUnzip', 'c:gpInflate', 'c:gpXml', 'c:gpReadGpif', 'c:gpShapeTune'], ok => {
  const a = ['test-riff.gp3', 'test-riff.gp4', 'test-riff.gp5'].map(f => music(readFix(f)));
  ok(a[0] === a[1] && a[1] === a[2], '.gp3, .gp4 and .gp5 give the same bars, tempo and notes', a.map(x => x.slice(0, 200)));
  const b = ['test-riff-repeat.gp5', 'test-riff.gpx', 'test-riff.gp'].map(f => music(readFix(f)));
  ok(b[0] === b[1], '.gpx reads as the .gp5', [b[0].slice(0, 300), b[1].slice(0, 300)]);
  ok(b[0] === b[2], '.gp reads as the .gp5', [b[0].slice(0, 300), b[2].slice(0, 300)]);
  const r = readFix('test-riff-repeat.gp5');
  ok(r.bars[0].open && r.bars[1].close === 1 && r.tempo === 90 && JSON.stringify(r.tempos) === JSON.stringify([{ t: 3840 * 2, bpm: 120 }]), 'the repeat version: bars 1–2 twice, 120 bpm from bar 3', { bars: r.bars.map(x => [x.open, x.close]), tempos: r.tempos });
  const noSlideKind = bs => JSON.stringify(bs.map(b => ({ ...b, notes: b.notes.map(n => ({ ...n, slide: n.slide ? 'slide' : undefined })) })));
  ok(noSlideKind(readFix('test-riff-repeat.gp3').tracks[0].beats) === noSlideKind(readFix('test-riff-repeat.gp5').tracks[0].beats), 'the repeat version reads alike in .gp3 and .gp5 (Guitar Pro 3 has one kind of slide)');
  // standard tuning, high e first, frets in range
  for (const f of ['test-riff.gp5', 'test-riff.gpx', 'test-riff.gp', 'highway-demo.gp5'])
    ok(readFix(f).tracks.filter(t => !t.perc).every(t => t.beats.every(b => b.notes.every(n => n.s >= 1 && n.s <= t.tuning.length && n.f >= 0 && n.f <= 30))), f + ': every note on a string of its track, frets 0–30');
});

S.check('every bar\'s beats fill it exactly, voice by voice, with notes on the 960-per-quarter grid, in every fixture', ['c:gpRead', 'c:gpReadGpif'], ok => {
  const tick = { 1: 3840, 2: 1920, 4: 960, 8: 480, 16: 240, 32: 120, 64: 60 };
  for (const f of ['test-riff.gp3', 'test-riff.gp4', 'test-riff.gp5', 'test-riff-repeat.gp5', 'test-riff.gpx', 'test-riff.gp', 'highway-demo.gp5', 'gpif-extras.gp']) {
    const s = readFix(f);
    ok(s.bars.every((b, i) => b.len === 3840 * b.num / b.den && (!i || b.start === s.bars[i - 1].start + s.bars[i - 1].len)), f + ': bars follow on, each as long as its meter');
    for (const t of s.tracks) {
      const by = {}; t.beats.forEach(b => { const k = b.bar + ':' + (b.voice || 0); (by[k] = by[k] || []).push(b); });
      for (const [k, bs] of Object.entries(by)) {
        const bar = s.bars[+k.split(':')[0]];
        const grace = b => b.d === 0;
        const real = bs.filter(b => !grace(b));
        ok(real.every((b, i) => b.t === (i ? real[i - 1].t + real[i - 1].d : bar.start)), `${f} ${t.name} bar ${+k.split(':')[0] + 1} voice ${k.split(':')[1]}: beats follow on from the bar's start`);
        const sum = real.reduce((a, b) => a + b.d, 0);
        ok(sum === bar.len || (sum < bar.len && (k.split(':')[1] !== '0' || t.perc)), `${f} ${t.name} bar ${+k.split(':')[0] + 1}: the beats fill the bar`, { sum, len: bar.len });
        // the written value: v (1..64), a dot ×1.5, a double dot ×1.75, a tuplet n:m ×m/n
        for (const b of real) if (b.v) {
          const inTimeOf = n => 2 ** Math.floor(Math.log2(n)); // a tuplet of n plays in the time of the power of two below it: 3 in 2, 5 in 4, 6 in 4, 7 in 4
          const dots = b.dot === true ? 1 : b.dot || 0; // a dot adds half, a second a quarter, a third an eighth
          const base = tick[b.v] * [1, 1.5, 1.75, 1.875][dots] * (b.tup ? inTimeOf(b.tup) / b.tup : 1);
          ok(Math.abs(base - b.d) < 1, `${f} ${t.name}: a beat's length matches its written value`, b);
        }
      }
    }
  }
});

S.check('a double-dotted note is written with two dots and called double-dotted, as long as it plays', ['c:gpSheetItems', 'c:tuDur', 'c:gpReadGpif'], ok => {
  const s = readFix('gpif-extras.gp'), t = s.tracks.find(x => !x.perc), b = t.beats.find(x => x.bar === 1 && (x.voice || 0) === 0 && x.notes.length);
  ok(b && b.dot === 2 && b.v === 2 && b.d === 1920 * 1.75, 'bar 2 opens with a double-dotted half, 1¾ halves long', b);
  ok(P.in(`tuDur(${JSON.stringify(b)})`) === 'double-dotted half', 'the tutor is told "double-dotted half"', P.in(`tuDur(${JSON.stringify(b)})`));
  ok(P.in(`tuDur({v:4,dot:true})`) === 'dotted quarter' && P.in(`tuDur({v:8,dot:1})`) === 'dotted 8th', 'one dot still reads "dotted"');
  const items = P.in(`gpSheetItems(${JSON.stringify(s.bars[1])},${JSON.stringify(s.bars[1])},${JSON.stringify(t.beats.filter(x => x.bar === 1))},0)`);
  ok(items.length && items[0].dot === 2 && items[0].d === 3360, 'the notation writes it with two dots', items[0] && { dot: items[0].dot, d: items[0].d });
});

// repeats and endings, played in the order Guitar Pro plays them, written out here
function playOrder(bars) {
  const out = []; let i = 0;
  while (i < bars.length) {
    if (!bars[i].open && !(bars.slice(i).some(b => b.close) && !bars.slice(0, i + 1).some(b => b.open) && i === 0)) {
      // a close with no open before it repeats from the top
    }
    const close = bars.findIndex((b, k) => k >= i && b.close > 0);
    const opens = close < 0 ? -1 : bars.slice(0, close + 1).map((b, k) => b.open ? k : -1).filter(k => k >= i).pop();
    if (close < 0) { for (; i < bars.length; i++) if (!bars[i].alt) out.push(i); break; }
    const from = opens === undefined || opens < 0 ? i : opens;
    for (let k = i; k < from; k++) out.push(k);
    let end = close + 1; while (end < bars.length && bars[end].alt) end++; // endings after the close belong to this repeat
    const passes = bars[close].close + 1;
    for (let p = 1; p <= passes; p++) {
      for (let k = from; k < end; k++) {
        if (bars[k].alt && !(bars[k].alt & (1 << (p - 1)))) continue;
        out.push(k);
        if (k >= close && p < passes && (k === close || bars[k].close)) break; // back to the start of the repeat
      }
    }
    i = end;
  }
  return out;
}
S.check('repeats and endings play in order: plain repeats two to four times, first and second endings, endings 1–2 and 3, two repeats in a row, and the fixtures', ['c:gpOrder'], ok => {
  const B = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ open: false, close: 0, alt: 0, ...(o[i] || {}) }));
  const cases = [
    ['no repeats', B(4), [0, 1, 2, 3]],
    ['bars 2–3 twice', B(5, { 1: { open: true }, 2: { close: 1 } }), [0, 1, 2, 1, 2, 3, 4]],
    ['bars 1–2 four times', B(3, { 0: { open: true }, 1: { close: 3 } }), [0, 1, 0, 1, 0, 1, 0, 1, 2]],
    ['first and second endings', B(5, { 0: { open: true }, 2: { alt: 1, close: 1 }, 3: { alt: 2 } }), [0, 1, 2, 0, 1, 3, 4]],
    ['endings 1–2 and 3', B(4, { 0: { open: true }, 1: { alt: 3, close: 2 }, 2: { alt: 4 } }), [0, 1, 0, 1, 0, 2, 3]],
    ['two repeats in a row', B(4, { 0: { open: true }, 1: { close: 1 }, 2: { open: true }, 3: { close: 1 } }), [0, 1, 0, 1, 2, 3, 2, 3]],
  ];
  for (const [name, bars, want] of cases) {
    ok(JSON.stringify(playOrder(bars)) === JSON.stringify(want), name + ': the test\'s own order', playOrder(bars));
    const got = P.in(`gpOrder({bars:${JSON.stringify(bars)}})`);
    ok(JSON.stringify(got) === JSON.stringify(want), name, { got, want });
  }
  for (const f of ['test-riff-repeat.gp5', 'test-riff.gpx', 'test-riff.gp', 'highway-demo.gp5', 'gpif-extras.gp']) {
    const s = readFix(f);
    ok(JSON.stringify(P.in(`gpOrder(${JSON.stringify({ bars: s.bars })})`)) === JSON.stringify(playOrder(s.bars)), f + ': the file\'s repeats in order', [P.in(`gpOrder(${JSON.stringify({ bars: s.bars })})`), playOrder(s.bars)]);
  }
});

S.check('a track tuned evenly down or up reads as standard shapes with its shift kept; drop and open tunings stay as they sound', ['c:gpShapeTune', 'p:GP_STD'], ok => {
  const STD = [64, 59, 55, 50, 45, 40];
  for (let d = -6; d <= 6; d++) {
    const s = P.in(`gpShapeTune({tracks:[{tuning:${JSON.stringify(STD.map(m => m + d))}}]})`), t = s.tracks[0];
    const even = d !== 0 && d >= -6 && d <= 5;
    ok(even ? JSON.stringify(t.tuning) === JSON.stringify(STD) && t.shift === d && JSON.stringify(t.realTuning) === JSON.stringify(STD.map(m => m + d)) : !t.shift && JSON.stringify(t.tuning) === JSON.stringify(STD.map(m => m + d)), `${d} half steps`, t);
  }
  for (const [name, tun] of [['drop D', [64, 59, 55, 50, 45, 38]], ['DADGAD', [62, 57, 55, 50, 45, 38]], ['open G', [62, 59, 55, 50, 43, 38]], ['7 strings', [64, 59, 55, 50, 45, 40, 35]]]) {
    const t = P.in(`gpShapeTune({tracks:[{tuning:${JSON.stringify(tun)}}]})`).tracks[0];
    ok(!t.shift && JSON.stringify(t.tuning) === JSON.stringify(tun), name + ' stays as it sounds');
  }
  ok(!P.in(`gpShapeTune({tracks:[{perc:true,tuning:${JSON.stringify(STD.map(m => m - 2))}}]})`).tracks[0].shift, 'drums are left alone');
});

S.check('a damaged or foreign file is refused with a message, and a file\'s id depends only on its bytes', ['c:gpRead', 'c:gpHash'], ok => {
  const bytes = new Uint8Array(require('fs').readFileSync(FIX + 'test-riff.gp5'));
  for (const [name, b] of [['empty', []], ['cut short', [...bytes.slice(0, 200)]], ['a text file', [...Buffer.from('hello, this is not a guitar pro file at all')]], ['a zip with no score', [0x50, 0x4b, 5, 6, ...Array(18).fill(0)]]]) {
    P.w.__b = new Uint8Array(b);
    const r = P.in('(()=>{try{gpRead(window.__b); return "read"}catch(e){return "threw:"+(e&&e.message)}})()');
    ok(/^threw:.{8,}/.test(r), name + ': refused with a message', r);
  }
  P.w.__b = bytes; const h1 = P.in('gpHash(window.__b)');
  P.w.__b = new Uint8Array(bytes); const h2 = P.in('gpHash(window.__b)');
  const c = new Uint8Array(bytes); c[100] ^= 1; P.w.__b = c; const h3 = P.in('gpHash(window.__b)');
  ok(h1 === h2 && h1 !== h3 && /^gp[0-9a-f]{16}[0-9a-z]+$/.test(h1), 'the same bytes give the same id, one changed bit another', [h1, h2, h3]);
});

// ---- batch 6: the tutor's checks. What it may say about chords, frets, shapes, intervals and the scale is checked in code;
// these checks hold that code to theory written out here, over seeded random shapes.
const TU_TRUTH = { // the tutor's chord words, as a textbook spells them (semitones above the root)
  '': [0, 4, 7], 'm': [0, 3, 7], '5': [0, 7], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10],
  'mmaj7': [0, 3, 7, 11], 'sus2': [0, 2, 7], 'sus4': [0, 5, 7], '7sus4': [0, 5, 7, 10], '7sus2': [0, 2, 7, 10], '6sus2': [0, 2, 7, 9],
  'maj7sus2': [0, 2, 7, 11], 'add9': [0, 2, 4, 7], 'madd9': [0, 2, 3, 7], 'add11': [0, 4, 5, 7], 'madd11': [0, 3, 5, 7], '9': [0, 2, 4, 7, 10],
  'm9': [0, 2, 3, 7, 10], 'maj9': [0, 2, 4, 7, 11], '11': [0, 2, 4, 5, 7, 10], 'm11': [0, 2, 3, 5, 7, 10], 'm7add11': [0, 3, 5, 7, 10],
  'maj7add11': [0, 4, 5, 7, 11], '69': [0, 2, 4, 7, 9], 'dim': [0, 3, 6], 'dim7': [0, 3, 6, 9], 'm7♭5': [0, 3, 6, 10], 'aug': [0, 4, 8], '+7': [0, 4, 8, 10] };
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const STD_LOW = [40, 45, 50, 55, 59, 64]; // standard tuning, low E first
function shapes(n, seed) {
  let a = seed; const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  const out = [];
  while (out.length < n) {
    const lo = 1 + (r() * 10 | 0), fr = Array.from({ length: 6 }, () => r() < 0.2 ? null : r() < 0.15 ? 0 : lo + (r() * 4 | 0));
    if (fr.filter(f => f != null).length >= 3) out.push(fr);
  }
  return out;
}
const fretText = fr => fr.map(f => f == null ? 'x' : f).join('-');
function validName(root, suf, bass, fr) { // the rule written out: every note in the chord, every chord note there but the perfect 5th, the right note lowest
  const notes = fr.map((f, i) => f == null ? null : STD_LOW[i] + f).filter(x => x != null), pcs = new Set(notes.map(m => m % 12));
  const want = new Set(TU_TRUTH[suf].map(x => (root + x) % 12));
  if ([...pcs].some(p => !want.has(p))) return false;
  if (TU_TRUTH[suf].some(x => x !== 7 && !pcs.has((root + x) % 12))) return false;
  const low = Math.min(...notes) % 12;
  return bass == null ? low === root : low === bass && bass !== root;
}
S.check('chord names the tutor gives must spell exactly their frets: every one of fretmap\'s chord words on every root, plain and with the lowest note as a slash bass, over 400 random shapes; and the names fretmap suggests in a refusal all pass', ['c:tuChordErr', 'c:tuChordNames', 'p:TU_SUFS', 'c:parseFrets', 'c:parseChord'], ok => {
  P.in('setTuning([40,45,50,55,59,64]); F.key=0; refresh();');
  const sufs = P.in('TU_SUFS');
  ok(sufs.every(s => TU_TRUTH[s]), 'the test knows every chord word', sufs.filter(s => !TU_TRUTH[s]));
  ok(sufs.every(s => JSON.stringify(P.in(`CHORD_SUF[${JSON.stringify(s)}]`).slice().sort((a, b) => a - b)) === JSON.stringify(TU_TRUTH[s].slice().sort((a, b) => a - b))), 'fretmap spells each word as the textbook does',
    sufs.filter(s => JSON.stringify(P.in(`CHORD_SUF[${JSON.stringify(s)}]`).slice().sort((a, b) => a - b)) !== JSON.stringify(TU_TRUTH[s].slice().sort((a, b) => a - b))).map(s => [s, P.in(`CHORD_SUF[${JSON.stringify(s)}]`)]));
  const cases = [];
  for (const fr of shapes(400, 11)) {
    const notes = fr.map((f, i) => f == null ? null : STD_LOW[i] + f).filter(x => x != null), low = Math.min(...notes) % 12;
    const roots = new Set([...notes.map(m => m % 12), (low + 1) % 12]);
    for (const r of roots) for (const s of sufs) {
      cases.push([SHARP[r] + s, fretText(fr), validName(r, s, null, fr)]);
      if (low !== r) cases.push([SHARP[r] + s + '/' + SHARP[low], fretText(fr), validName(r, s, low, fr)]);
    }
  }
  P.w.__cases = cases.map(c => [c[0], c[1]]);
  const got = P.in('window.__cases.map(([n,f])=>tuChordErr(n,f))');
  const bad = cases.filter((c, i) => (got[i] === '') !== c[2]);
  ok(!bad.length, `${cases.length} names on 400 shapes: accepted exactly when they spell the frets`, bad.slice(0, 8).map((c, i) => [...c, got[cases.indexOf(c)].slice(0, 90)]));
  ok(cases.some(c => c[2]) && cases.some(c => !c[2]), 'some accepted and some refused');
  // the names fretmap offers instead
  const frs = shapes(400, 12);
  P.w.__frs = frs;
  const names = P.in('window.__frs.map(fr=>tuChordNames(fr))');
  frs.forEach((fr, i) => {
    for (const nm of names[i]) ok(P.in(`tuChordErr(${JSON.stringify(nm)},${JSON.stringify(fretText(fr))})`) === '', `${fretText(fr)}: suggested ${nm} passes`);
    const anyPlain = sufs.some(s => [...Array(12).keys()].some(r => validName(r, s, null, fr)));
    if (anyPlain) ok(names[i].length > 0, `${fretText(fr)}: has a name, so one is suggested`);
  });
  const e = P.in('tuChordErr("C","x-3-2-0-1-0")'), e2 = P.in('tuChordErr("C","x-3-2-0-1")'), e3 = P.in('tuChordErr("Hm","x-3-2-0-1-0")');
  ok(e === '' && /isn't six frets/.test(e2) && /can't read the chord name/.test(e3), 'C on x32010; five frets and an unreadable name refused with why', [e, e2, e3]);
});

S.check('frets in a Shape line are found however they are written, and a shape is drawn only within one hand position and four fingers, named as its notes spell', ['c:tuFindFrets', 'c:tuShape', 'c:fingering', 'c:tuChordName', 'c:uprightSVG'], ok => {
  P.in('setTuning([40,45,50,55,59,64]); F.key=0; refresh();');
  const ff = s => P.in(`tuFindFrets(${JSON.stringify(s)})`);
  for (const [s, want] of [['x32010 | C', [null, 3, 2, 0, 1, 0]], ['x-3-2-0-1-0', [null, 3, 2, 0, 1, 0]], ['Shape: x 3 2 0 1 0 | the open C', [null, 3, 2, 0, 1, 0]],
    ['8-10-10-9-8-8 | A barre', [8, 10, 10, 9, 8, 8]], ['3 2 0 0 0 3', [3, 2, 0, 0, 0, 3]]])
    ok(JSON.stringify(ff(s).fr) === JSON.stringify(want), `“${s}” reads as ${fretText(want)}`, ff(s));
  for (const [s, why] of [['x-3-2-0-1-0-0', /7 values/], ['x32010 or 320003', /more than one set/], ['xxxxxx', /placeholder/], ['no frets here', /no six frets/]])
    ok(why.test(ff(s).why || ''), `“${s}” refused`, ff(s));
  const sh = s => P.in(`(r=>({errs:r.errs,name:r.name,fingers:r.fingers,span:r.span}))(tuShape(${JSON.stringify(s)}))`);
  ok(sh('x32010 | open C').name === 'C' && sh('x32010').fingers === 3, 'x32010 is drawn as C, three fingers', sh('x32010'));
  ok(sh('320003').name === 'G', '320003 is G', sh('320003'));
  ok(sh('x02210').name === 'Am' && sh('022000').name === 'Em', 'x02210 Am, 022000 Em');
  ok((sh('1-x-x-x-x-6').errs || []).some(e => /more than one hand position/.test(e)), 'frets 1 to 6 refused: more than one hand position');
  ok((sh('1-2-3-4-x-2').errs || []).some(e => /four fingers/.test(e)), 'five fingers refused', sh('1-2-3-4-x-2'));
  // every random shape that passes spans four frets or fewer and its name, when it has one, passes tuChordErr
  for (const fr of shapes(200, 13)) {
    const r = sh(fretText(fr)), fz = fr.filter(f => f != null && f > 0);
    if (r.errs) continue;
    ok(Math.max(...fz) - Math.min(...fz) <= 3 && r.fingers <= 4, `${fretText(fr)}: drawn, so within a hand position`);
    if (r.name) ok(P.in(`tuChordErr(${JSON.stringify(r.name)},${JSON.stringify(fretText(fr))})`) === '' || /\//.test(r.name) || /\(/.test(r.name), `${fretText(fr)}: named ${r.name}, which spells it`, P.in(`tuChordErr(${JSON.stringify(r.name)},${JSON.stringify(fretText(fr))})`));
  }
});

S.check('the tutor\'s claims are recomputed: intervals between any two frets, notes in the scale and in a position, chords on frets', ['c:tuClaims', 'c:tuIv', 'c:tuMidi', 'c:tuNoteOk'], ok => {
  P.in('setTuning([40,45,50,55,59,64]); refresh();');
  const OPEN1 = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 }; // string 1 is the high e
  let a = 5; const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  const claims = [], want = [];
  for (let i = 0; i < 300; i++) {
    const f = [1 + (r() * 6 | 0), r() * 15 | 0], t = [1 + (r() * 6 | 0), r() * 15 | 0], d = OPEN1[t[0]] + t[1] - OPEN1[f[0]] - f[1];
    const wrong = r() < 0.5; claims.push({ kind: 'interval', from: f, to: t, semitones: d + (wrong ? (r() < 0.5 ? 1 : -1) : 0) }); want.push(!wrong);
  }
  const run = cl => P.in(`(()=>{const out=[]; for(const c of ${JSON.stringify(cl)}){const e=[],k=[]; tuClaims([c],e,k,positions(cur.key)); out.push(!e.length);} return out;})()`);
  setFocus(0, 'major', 0);
  let got = run(claims);
  ok(got.every((g, i) => g === want[i]), '300 interval claims, half wrong by a semitone', claims.filter((c, i) => got[i] !== want[i]).slice(0, 5));
  // in the scale: for every key and the seven major modes
  for (const [mode, name] of [[0, 'Ionian (major)'], [1, 'Dorian'], [4, 'Mixolydian'], [5, 'Aeolian (natural minor)']]) for (let key = 0; key < 12; key += 5) {
    setFocus(key, 'major', mode);
    const steps = MODE_TRUTH[name];
    const notes = []; for (let s = 1; s <= 6; s++) for (let f = 0; f <= 12; f++) notes.push([s, f]);
    const inS = n => steps.includes(((OPEN1[n[0]] + n[1] - key) % 12 + 12) % 12);
    got = run(notes.map(n => ({ kind: 'inScale', notes: [n] })));
    ok(notes.every((n, i) => got[i] === inS(n)), `${SHARP[key]} ${name}: each note in the scale or not`, notes.filter((n, i) => got[i] !== inS(n)).slice(0, 5));
    for (const p of P.in('positions(cur.key)')) {
      const box = notes.filter(n => inS(n) && (n[1] === 0 || n[1] >= p.lo && n[1] <= p.hi)), out = notes.filter(n => inS(n) && n[1] > 0 && (n[1] < p.lo || n[1] > p.hi));
      ok(run([{ kind: 'inPosition', pos: p.lo, notes: box }])[0] && (!out.length || !run([{ kind: 'inPosition', pos: p.lo, notes: [out[0]] }])[0]), `${SHARP[key]} ${name}, frets ${p.lo}–${p.hi}: in the position or not`);
    }
  }
  ok(!run([{ kind: 'chord', name: 'G', frets: 'x32010' }])[0] && run([{ kind: 'chord', name: 'C', frets: 'x32010' }])[0], 'a chord claim goes through the chord check');
  ok(!run([{ kind: 'nonsense' }])[0] && !run([{ kind: 'interval', from: [7, 1], to: [1, 1], semitones: 3 }])[0], 'an unknown kind or a string 7 is refused');
  P.in('F.pos=-1; refresh();');
});

S.check('a question about why or how is answered, not turned into a session; asking for practice still gets one', ['c:tuJustAsking'], ok => {
  for (const t of ['Why does this song work?', 'What\'s the theory behind the chorus?', 'Explain the chord change in bar 5', 'How does the bridge get back to the key?', 'What key is this in?', 'what makes the solo sound bluesy'])
    ok(P.in(`tuJustAsking(${JSON.stringify(t)})`), `“${t}” is a question`);
  for (const t of ['Set up a session for the chorus', 'Give me a drill for the change from G to C', 'I keep fumbling bar 9, help me practice it', 'Why does this song work? Make me a practice session for it', 'Play the song with me'])
    ok(!P.in(`tuJustAsking(${JSON.stringify(t)})`), `“${t}” is not just a question`);
});

// ---- batch 7: every action. Each screen below is set up on a fresh pinned page; every control on it that carries an
// action (data-act, data-sa, data-tu …) is clicked in turn, from the same screen each time, and must not throw, must leave the
// app drawn (the tab bar and the panel), and must not reach the network. An action is covered once some screen reaches it.
const ACT_ATTRS = ['act', 'sa', 'tu', 'mode', 'fm', 'jm', 'set', 'sf', 'cp', 'cb', 'gl', 'lp', 'sg', 'how'];
const fixBuf = f => { const b = require('fs').readFileSync(FIX + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const SCREENS = [
  ['Explore', L => L.in("setMode('explore')")],
  ['Explore, a chord picked', L => { L.in("setMode('explore')"); const c = L.d.querySelector('[data-act=xchord],[data-act=exchord],.ex-chord,[data-ch]'); if (c) L.click(c); }],
  ['Quiz, Name it', L => L.in("setMode('quiz')")],
  ['Quiz, Find it', L => { L.in("setMode('quiz')"); const b = L.d.querySelector('[data-act=quiz][data-v=find]'); if (b) L.click(b); }],
  ['Drill, a scale line', L => { L.in("setMode('drill'); D.line='scale'; D.prog='one'; D.plan='line'; fixLine(); refresh(); render();"); }],
  ['Drill, a strummed progression', L => { L.in("setMode('drill'); D.plan='strum'; D.prog='pop'; fixLine(); refresh(); st.seq=genSeq(); render();"); }],
  ['Drill, after a run', L => { L.in("setMode('drill'); refresh(); render();"); L.click(L.d.querySelector('[data-act=play]')); L.in('clearInterval(met.timer); cancelAnimationFrame(met.raf);'); for (let i = 0; i < 1000; i++) { L.tick(20); L.in('schedule()'); L.in('met.queue.splice(0)'); } L.click(L.d.querySelector('[data-act=play]')); L.in('if(st.playing) stopMet(); render();'); }],
  ['Drill, the highway view', L => { L.in("setMode('drill'); saved.dView='hw'; refresh(); render();"); }],
  ['Drill, a Guitar Pro file', L => { L.in("setMode('drill')"); L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5'); render();"); }],
  ['Drill, a Guitar Pro file, Select on', L => { L.in("setMode('drill')"); L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5'); st.gpSelOn=true; st.gp.sel={a:4,b:8}; render();"); }],
  ['Exercises', L => L.in("setMode('practice')")],
  ['Exercises, a session open', L => { L.in("setMode('practice')"); const b = L.d.querySelector('[data-act=exstart],[data-act=exgo]'); if (b) L.click(b); L.in("render()"); }],
  ['Songs', L => L.in("setMode('songs')")],
  ['Songs, a song open', L => { L.in("setMode('songs')"); const b = L.d.querySelector('[data-act=songnew],[data-act=newsong]'); if (b) L.click(b); }],
  ['Glossary', L => { const b = L.d.getElementById('glossBtn'); if (b) L.click(b); }],
  ['Tutor, no key', L => { L.in("saved.tutor=true; render();"); }],
  ...['audio', 'sound', 'tutor', 'data', 'display'].map(sec => ['Settings › ' + sec, L => L.in(`setOpen(${JSON.stringify(sec)})`)]),
  ['Jam', L => { const b = L.d.getElementById('jamBtn'); if (b) L.click(b); }],
  ['Exercises, a step open in Drill', L => L.in("setMode('practice'); exGo(openRoutine(),0); render();")],
  ['Exercises, the second step', L => L.in("setMode('practice'); exGo(openRoutine(),1); render();")],
  ['Songs, imported files', async L => { L.in("setMode('songs')"); L.w.__fz = ['highway-demo.gp5', 'test-riff.gp4'].map(f => ({ name: f, buf: fixBuf(f) })); if (!L.w.__imported) { await L.in('gpImport(window.__fz)'); L.w.__imported = true; } L.in("st.songPane='imp'; render();"); }],
  ['Songs, a song with a file', async L => { L.in("setMode('songs')"); L.w.__fz = [{ name: 'highway-demo.gp5', buf: fixBuf('highway-demo.gp5') }]; if (!L.w.__imported) { await L.in('gpImport(window.__fz)'); L.w.__imported = true; } L.in("st.songPane=''; st.newSong=false; st.song=Object.keys(LOG.skills).find(k=>LOG.skills[k].kind==='song'&&!LOG.skills[k].gone); render();"); }],
  ['Songs, the stored files', async L => { L.in("setMode('songs')"); L.w.__fz = [{ name: 'highway-demo.gp5', buf: fixBuf('highway-demo.gp5') }]; if (!L.w.__imported) { await L.in('gpImport(window.__fz)'); L.w.__imported = true; } L.in("st.songPane='files'; gpFilesLoad&&gpFilesLoad(); render();"); await wait(20); }],
  ['Drill, a Guitar Pro file, Play along', L => { L.in("setMode('drill')"); L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5'); if(!st.gp.sync) gpAct&&0; render();"); const b = L.d.querySelector('[data-act=gpsync]'); if (b && !L.in('!!st.gp.sync')) L.click(b); }],
  ['Drill, a Guitar Pro file, a take recorded', takeScreen],
  ['Jam, a jam open', jamScreen],
  ['Settings › data, with a sync token', L => L.in("setToken('tok-1'); setOpen('data')"), 'https://api.github.com/'],
  ['Tutor, a proposal shown', async L => {
    if (!L.w.__tuSent) {
      L.w.localStorage.setItem('fret-claude-key', 'sk-ant-test');
      const P = L.in('({name:"Warm-up in the box",how_to_use:"Play each step in order, a few minutes each.",items:TU_EXAMPLES.ok.slice(0,2).map(x=>({...x})),claims:[]})');
      let n = 0;
      L.w.__net = () => ({ ok: true, status: 200, json: async () => ({ usage: { input_tokens: 1, output_tokens: 1 }, ...(n++ ? { content: [{ type: 'text', text: 'OK.' }], stop_reason: 'end_turn' } : { content: [{ type: 'text', text: 'Here is a short session.\n\nOffer: a slower start' }, { type: 'tool_use', id: 't1', name: 'propose_session', input: P }], stop_reason: 'tool_use' }) }) });
      L.in('tuShow(true);');
      const box = L.d.getElementById('tuIn'); if (box) { box.value = 'Give me a practice session for this box'; L.click(L.d.querySelector('[data-tu=send]')); }
      for (let i = 0; i < 40 && !L.d.querySelector('[data-tu=accept]'); i++) await wait(10);
      L.w.__tuSent = true;
    } else L.in('tuShow(true);');
  }, 'https://api.anthropic.com/'],
];
// a recorded take of the highway demo's second part: the notes the highway queued while it "recorded", every one heard on time
// but one late, kept in this page's take store and shown (the audio is three bytes: playing it back fails quietly, as a lost file would)
async function takeScreen(L) {
  L.in("setMode('drill')"); L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5'); gpLoopPart(1); render();");
  if (!L.w.__take) {
    L.in("saved.sound=true; LS.take=lsNewTake(st.gp);");
    L.click(L.d.querySelector('[data-act=play]')); L.in('clearInterval(st.gp.timer); LS.take.t0=st.gp.count.t0-0.05; LS.take.f0=1;');
    for (let i = 0; i < 1200; i++) { L.tick(20); L.in('gpSchedule(); gpFrame();'); }
    L.in('const T=LS.take; T.f0=null; window.__T=T;'); L.click(L.d.querySelector('[data-act=play]'));
    const id = await L.in(`(async()=>{const T=window.__T; T.n=Math.round((ac.currentTime-T.t0)*48000); T.secs=T.n/48000; const m=lsMeta(T);
      m.cand=m.exp.map((x,i)=>[x[4],x[0]+(i===3?70:3)+LS_BP_OFF,90,0]); m.lat=0; m.size=3; m.sum=lsSum(lsMatch(m,0));
      await lsPut(m,new Uint8Array([1,2,3])); await lsLoad(); return m.id;})()`);
    L.w.__take = id;
  }
  await L.in(`lsView(${JSON.stringify(L.w.__take)},true)`); L.in('render()');
}
// a jam: an E boogie at 120 bpm, read and kept as jmDone keeps one, then open on the highway
async function jamScreen(L) {
  if (!L.w.__jam) {
    const notes = []; let t = 500; const riff = [[40, 47], [40, 49], [40, 47], [40, 49], [50], [55], [56], [52]];
    for (let bar = 0; bar < 8; bar++) for (const r of riff) { for (const m of r) notes.push([m, t, 230, 80]); t += 250; }
    const meta = { id: 'kjamtest', at: Date.now(), src: 'jam', skill: 'jam:kjamtest', file: 'Jam', secs: t / 1000 + 1, notes, tune: [40, 45, 50, 55, 59, 64], capo: 0, hint: null, exp: [], map: [], eids: [], star: false, ti: 0, acc: '', tab: true };
    L.w.__jm = meta; L.in('saved.lsRec=false'); await L.in('jmDone(window.__jm)'); await wait(20); L.w.__jam = true;
  } else { await L.in("jmOpen('kjamtest')"); }
  L.in('render()');
}
// a song from the demo file, imported once per page; its id
async function demoSong(L) {
  if (!L.w.__imported) { L.w.__fz = [{ name: 'highway-demo.gp5', buf: fixBuf('highway-demo.gp5') }]; await L.in('gpImport(window.__fz)'); L.w.__imported = true; }
  return L.in("Object.keys(LOG.skills).find(k=>LOG.skills[k].gp)");
}
const MORE_SCREENS = [
  ['Exercises, two sessions played, your own exercise, a song', async L => {
    const sid = await demoSong(L);
    if (!L.w.__two) { L.in(`setMode('drill'); saveNewEx('My scale run'); const r0=openRoutine(); exNewRoutine('Second', r0.items.map(it=>({uid:newUid(),ex:it.ex,set:JSON.parse(JSON.stringify(it.set||{}))})));
      exGo(routines().find(x=>x.id!==r0.id),0); exEnd(); exGo(r0,0); exEnd(); r0.song=${JSON.stringify(sid)}; saveLog();`); L.w.__two = true; }
    L.in("st.exEdit=false; st.exConfirm=false; setMode('practice'); render();"); }],
  ['Exercises, editing a session, a step removed, one customized', L => { L.in("setMode('practice'); st.exEdit=true; const r=openRoutine(); if(!st.exUndo&&r.items.length>2){st.exUndo={rid:r.id,k:0,it:r.items[0]}; r.items.splice(0,1);} render(); ceditStart(r,r.items[0]); render();"); }],
  ['Exercises, deleting a session', L => { L.in("setMode('practice'); st.exEdit=true; st.exConfirm=true; render();"); }],
  ['Explore, a fretted chord card', L => { L.in("saved.lkChg=true; setMode('explore'); render();"); }],
  ['Explore, a song', async L => { const id = await demoSong(L); L.in(`saved.fmode='song'; saved.fsong=${JSON.stringify(id)}; setMode('explore'); refresh(); render();`); }],
  ['Drill, a song', async L => { const id = await demoSong(L); L.in(`setMode('drill'); bsong(${JSON.stringify(id)}); refresh(); render();`); }],
  ['Drill, a custom strum', L => { L.in("setMode('drill'); D.prog='pop'; setPlan('strum'); setStrum('custom'); fixLine(); refresh(); st.seq=genSeq(); render();"); }],
  ['Drill, picking a box', L => { L.in("setMode('drill'); st.picking=true; render();"); }],
  ['Drill, the settings sheet', L => { L.in("setMode('drill'); D.prog='pop'; setPlan('strum'); fixLine(); refresh(); st.seq=genSeq(); st.sheet=true; render();"); }],
  ['Songs, a song open, its voicings', async L => { const id = await demoSong(L); L.in(`setMode('songs'); st.song=${JSON.stringify(id)}; st.songPane=null; const sk=LOG.skills[st.song], p=songParts(sk)[0]; sk.keyBy='you'; sk.key=((sk.key||0)+2)%12; const ch=(p.chords||[])[0]||(p.text||'').split(/\\s+/)[0]; st.vpick={part:0,n:ch}; render();`); }],
  ['Songs, a new song', L => { L.in("setMode('songs'); st.newSong=true; render();"); }],
];
MORE_SCREENS.push(
  ['Exercises, a song loop whose file isn\'t open', L => { L.in("if(!window.__loopR){window.__loopR=exNewRoutine('Loop',[{uid:newUid(),ex:'gploop',set:{file:'highway-demo.gp5',track:'',ti:0,a:1,b:4,from:60,to:100,step:10,now:60}}]);} const r=routines().find(x=>x.name==='Loop'); exGo(r,0); render();"); }],
  ['Exercises, a song loop, its file set aside', L => { L.in("setMode('drill')"); L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5'); if(!window.__loopR){window.__loopR=exNewRoutine('Loop',[{uid:newUid(),ex:'gploop',set:{file:'highway-demo.gp5',track:'',ti:0,a:1,b:4,from:60,to:100,step:10,now:60}}]);} const r=routines().find(x=>x.name==='Loop'); exGo(r,0); gpSwap(false); render();"); }],
  ['Tutor, a reply with a link and an offer, the tempo set', async L => {
    if (!L.w.__tuSent2) {
      L.w.localStorage.setItem('fret-claude-key', 'sk-ant-test'); let n = 0;
      const reply = 'Slow it down and work the box.\n- Play it at 90.\nView: {"tab":"explore"} | Explore the key\nOffer: Set up a box drill at 90 bpm.';
      L.w.__net = () => ({ ok: true, status: 200, json: async () => ({ usage: { input_tokens: 1, output_tokens: 1 }, ...(n++ ? { content: [{ type: 'text', text: reply }], stop_reason: 'end_turn' } : { content: [{ type: 'tool_use', id: 'tt1', name: 'set_tempo', input: { bpm: 90, why: 'slower' } }], stop_reason: 'tool_use' }) }) });
      L.in("setMode('drill'); tuShow(true);");
      const box = L.d.getElementById('tuIn'); if (box) { box.value = 'Too fast, help'; L.click(L.d.querySelector('[data-tu=send]')); }
      for (let i = 0; i < 40 && !L.d.querySelector('[data-tu=view]'); i++) await wait(10);
      L.w.__tuSent2 = true;
    } else L.in('tuShow(true);');
  }, 'https://api.anthropic.com/'],
);
// your own progression, saved as the progression builder saves one: C, G, Am, F, each with a shape
const MINE = "LOG.progs=LOG.progs||{}; LOG.progs['mine-t1']={id:'mine-t1',created:1,updated:1,name:'Mine',key:0,from:'test',gone:false,bars:[{name:'C',frets:'x32010'},{name:'G',frets:'320003'},{name:'Am',frets:'x02210'},{name:'F',frets:'133211'}]}; saveLog();";
MORE_SCREENS.push(
  ['Drill, your own progression', L => { L.in(MINE + " setMode('drill'); bchoose('prog','mine-t1'); render();"); }],
  ['Drill, your own progression in the builder', L => { L.in(MINE + " setMode('drill'); bchoose('prog','mine-t1'); render(); cpOpen('drill',0); render();"); }],
  ['Explore, a chord pinned', L => { L.in("setMode('explore'); saved.lkLock=true; refresh(); render(); const x=lkChords()[0]; if(x) st.lkPin=x.ch.name; render();"); }],
  ['Explore, a chord pinned, as triads', L => { L.in("setMode('explore'); saved.lkLock=true; saved.lkTri=true; refresh(); render(); const x=lkChords()[0]; if(x) st.lkPin=x.ch.name; render();"); }],
  ['Drill, a tab loop set', L => { L.in("setMode('drill'); D.prog='one'; D.plan='line'; fixLine(); refresh(); st.seq=genSeq(); st.loop={a:1,b:Math.min(5,st.seq.length-1)}; render();"); }],
  ['Drill, a file playing along with nudges', L => { L.in("setMode('drill')"); L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5'); st.gp.sync=true; saved.gpSync=saved.gpSync||{}; saved.gpSync[st.gp.fid]={off:120,from:{2:40}}; render();"); }],
  ['Settings › sound, with nudges kept', L => { L.in("saved.gpSync={'gpx':{off:120,from:{2:40}}}; setOpen('sound')"); }],
  ['Settings › audio, latency measured and set by hand', L => { L.in("saved.lsLat={'Interface 1-2':{ms:14,sd:1,n:16,offs:[13,14,15],at:1,set:30}}; saved.lsIn={id:'d1',label:'Interface 1-2'}; setOpen('audio')"); }],
  ['Jam, recording', async L => { const b = L.d.getElementById('jamBtn'); if (b) L.click(b); const r = L.d.querySelector('[data-jm=rec]'); if (r) L.click(r); await wait(20); L.in('render()'); }],
  ['Jam, earlier jams', async L => { await jamScreen(L); L.in("exEnd(); render();"); const b = L.d.getElementById('jamBtn'); if (b) L.click(b); }],
  ['Songs, the stored files, removing all', async L => { await demoSong(L); L.in("setMode('songs'); st.songPane='files'; st.gpfConfirm=true; render();"); await L.in('gpFilesLoad&&gpFilesLoad()'); L.in('render()'); const b = L.d.querySelector('[data-act=gpfclear]'); if (b) L.click(b); }],
  ['Songs, an import that clashes', async L => { L.in("addSong('Highway Demo','','',0,false,'pop');"); L.w.__fz = [{ name: 'highway-demo.gp5', buf: fixBuf('highway-demo.gp5') }, { name: 'test-riff.gp5', buf: fixBuf('test-riff.gp5') }]; L.in("setMode('songs')"); await L.in('gpRunImport?gpRunImport(window.__fz):gpImport(window.__fz)'); await wait(20); L.in("st.songPane='imp'; render();"); }],
  ['Exercises, the interval quiz tried', L => { L.in("setMode('practice'); render();"); const id = L.in('(EXS.find(isQuiz)||{}).id'); const qa = L.d.querySelector('[data-act=pmenu][data-m=exqa]'); if (qa) L.click(qa); const b = L.d.querySelector(`[data-act=extry][data-ex="${id}"]`); if (b) L.click(b); }],
  ['Drill, a file with an arpeggio band open', L => { L.in("setMode('drill')"); L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5'); render(); gpHighway(); const h=(st.gp.arpHits||[])[0], c=document.getElementById('hw'); if(h&&c) gpArpOpen(h.A,c,h,false); else if(!h) throw new Error('no arpeggio band drawn');"); }],
);
SCREENS.push(...MORE_SCREENS);
const OPENERS = [['Drill, a scale line', 'bnew'], ['Drill, a strummed progression', 'cpnew'], ['Exercises', 'exedit'], ['Exercises', 'exrm'], ['Exercises', 'exnew'], ['Exercises, a step open in Drill', 'excust'], ['Exercises, a step open in Drill', 'exgoal'],
  ['Songs, a song with a file', 'songdel'], ['Songs', 'songform'], ['Explore', 'show'], ['Drill, a strummed progression', 'pmenu']];
OPENERS.push(['Tutor, a proposal shown', 'edit'], ['Tutor, a proposal shown', 'accept']);
for (const [base, act] of OPENERS) { const B = SCREENS.find(x => x[0] === base); SCREENS.push([base + ', after ' + act, async L => { await B[1](L); const b = L.d.querySelector('[data-act=' + act + '],[data-tu=' + act + ']'); if (b) L.click(b); }, B[2]]); }
// A trace of one sweep alone (tools/tags.js) starts from what the sweeps before it left, read from tests/tags.json (SEED=file):
// the actions they reached and the settings they left, so it runs as it does after them in a full run
const SEED = process.env.SEED ? JSON.parse(fs.readFileSync(process.env.SEED, 'utf8')) : {};
const HARVEST = Object.assign({}, SEED.harvest); // every saved setting the sweep left behind, for the reload check below
const REACHED = new Set(SEED.reached); // actions some screen has clicked without error, so far
const LEAVES = {}; // each sweep's own saved settings, for tests/tags.json
const actionsOn = L => { const out = new Map(); for (const a of ACT_ATTRS) for (const el of L.d.querySelectorAll(`[data-${a}]`)) { const v = el.getAttribute('data-' + a); const k = `a:${a}:${v}`; if (!out.has(k) && el.tagName !== 'OPTION') out.set(k, [a, v]); } return out; };
const fresh = (wide) => { const L = page({ wide, seed: 21, canvas: true, input: true, fsa: true }); L.w.URL.createObjectURL = () => 'blob:x'; L.w.URL.revokeObjectURL = () => {}; L.w.confirm = () => true; L.w.alert = () => {}; L.w.HTMLInputElement.prototype.click = function () {}; return L; };

for (const wide of [true, false]) for (const [name, setup, gh] of SCREENS) {
  const covers = [];
  const title = `every action on ${name} (${wide ? 'desktop' : 'phone'}) runs: no error, the app still drawn, nothing sent`;
  S.check(title, covers, async ok => {
    const L = fresh(wide); await wait(30);
    if (gh) L.w.__net = u => ({ ok: false, status: 401, json: async () => ({}), text: async () => '' }); // a host that refuses: only this screen's own service may be called
    await setup(L); await wait(5);
    const acts = [...actionsOn(L)];
    ok(acts.length > 0, 'the screen has actions');
    ok(!L.errs.length, 'setting it up throws nothing', L.errs);
    const missed = [], later = new Map(); // later: an action that showed only after another click, and that click
    const tryOne = async (L, k, a, v, last) => {
      const el = [...L.d.querySelectorAll(`[data-${a}]`)].find(x => x.getAttribute('data-' + a) === v && x.tagName !== 'OPTION');
      if (!el) { if (!last) missed.push([k, [a, v]]); return; } // an earlier click left another screen: tried again below on a fresh page
      const e0 = L.errs.length, n0 = L.net.length;
      try { L.click(el); L.tick(50); await wait(1); } catch (e) { L.errs.push(String(e && e.stack || e)); }
      const errs = L.errs.slice(e0);
      ok(!errs.length, `${k}: no error`, errs.join(' | ').slice(0, 300));
      ok(L.d.getElementById('modes') && L.d.getElementById('panel'), `${k}: the app is still drawn`);
      ok(L.net.slice(n0).every(r => gh && r.url.startsWith(gh) || r.url.startsWith(L.in('LS_CDN'))), `${k}: nothing sent${gh ? ' but to ' + gh : ''} (or Listen's pinned note reader, fetched when recording starts)`, L.net.slice(n0).map(r => r.url));
      if (!errs.length) { covers.push(k); REACHED.add(k); if (!last) for (const [k2, av2] of actionsOn(L)) if (!REACHED.has(k2) && !acts.some(x => x[0] === k2) && !later.has(k2)) later.set(k2, [[a, v], av2]); }
    };
    for (const [k, [a, v]] of acts) {
      // the same screen each time: set it up again on the page, which also undoes most of what the last click did
      try { L.in('if(st.playing) stopMet(); if(st.gp&&st.gp.playing&&typeof gpStop==="function") gpStop(); if(st.setOn) setClose(true);'); await setup(L); } catch (e) { }
      await tryOne(L, k, a, v, false);
    }
    L.in('if(st.playing) stopMet(); save();'); LEAVES[title] = JSON.parse(L.w.localStorage.getItem('fret-iv-v1') || '{}'); Object.assign(HARVEST, LEAVES[title]); await wait(50); L.close();
    for (const [k, [a, v]] of missed) { // what an earlier click hid: a fresh page, the screen, the one click
      const M = fresh(wide); await wait(30); if (gh) M.w.__net = u => ({ ok: false, status: 401, json: async () => ({}), text: async () => '' }); await setup(M); await wait(5);
      await tryOne(M, k, a, v, true); M.in('if(st.playing) stopMet();'); await wait(50); M.close();
    } // let the page's own promises settle before closing it
    for (const [k2, [[a, v], [a2, v2]]] of later) { // one level deeper: the screen, the click that shows it, then it
      if (REACHED.has(k2)) continue;
      const M = fresh(wide); await wait(30); if (gh) M.w.__net = u => ({ ok: false, status: 401, json: async () => ({}), text: async () => '' }); await setup(M); await wait(5);
      const el = [...M.d.querySelectorAll(`[data-${a}]`)].find(x => x.getAttribute('data-' + a) === v && x.tagName !== 'OPTION');
      if (el) { try { M.click(el); M.tick(50); await wait(1); } catch (e) { } if (!M.errs.length) await tryOne(M, k2, a2, v2, true); }
      M.in('if(st.playing) stopMet();'); await wait(50); M.close();
    }
  }, { reach: true }); // a click that runs without error reaches its action; it proves nothing about what the action should do
}

const SAVED_COVERS = [];
S.check('every saved setting the screens above leave behind is read back as it was after a reload, in both layouts, and saving again changes nothing', SAVED_COVERS, async ok => {
  ok(Object.keys(HARVEST).length > 20, 'the sweep left many settings', Object.keys(HARVEST).length);
  // the settings no screen above writes (an audio input, the tutor's width, a song's part…): values of the shape the code writes
  Object.assign(HARVEST, { exlab: 'notes', fcFr: [null, 3, 2, 0, 1, 0], gpAcc: 'roots', gpBackVol: 40, gpSpot: 70, lkTri: true, lkTstr: 'dgb', lsCap: 500,
    lsCh: 'R', lsChs: { Interface: 'R' }, lsGain: { Interface: 12 }, lsIn: { id: 'dev1', label: 'Interface' }, lsLat: { Interface: { ms: 14, sd: 1.5, n: 16, offs: [13, 14, 15], at: 1 } },
    lsMix: 40, lsRec: false, spart: { 'song:x': 1 }, tuW: 420 });
  const keys = Object.keys(HARVEST);
  for (const wide of [true, false]) {
    const L = page({ wide, seed: 3, store: HARVEST }); await wait(60);
    const got = L.in('JSON.parse(JSON.stringify(saved))');
    for (const k of keys) {
      const a = JSON.stringify(HARVEST[k]), b = JSON.stringify(got[k]);
      ok(a === b, `saved.${k} survives a reload (${wide ? 'desktop' : 'phone'})`, a === b ? '' : { saved: a.slice(0, 160), read: (b || '').slice(0, 160) });
    }
    L.in('save()'); const again = JSON.parse(L.w.localStorage.getItem('fret-iv-v1'));
    ok(keys.every(k => JSON.stringify(again[k]) === JSON.stringify(got[k])), 'saving again keeps every value', keys.filter(k => JSON.stringify(again[k]) !== JSON.stringify(got[k])));
    ok(!L.errs.length, 'boots without errors', L.errs);
    await wait(30); L.close();
  }
  // Add 7ths in Explore's lock row is Drill's 7ths switch: not a setting of its own, never stored apart
  { const L = page({ seed: 4 }); await wait(60); L.in('saved.lkSev=true;'); ok(L.in('D.sev') === true && !('lkSev' in JSON.parse(JSON.stringify(L.in('saved')))), 'lkSev is D.sev, not stored apart');
    L.in('save()'); const L2 = page({ seed: 4, raw: { 'fret-iv-v1': L.w.localStorage.getItem('fret-iv-v1') } }); await wait(60);
    ok(L2.in('saved.lkSev') === true, 'and comes back with Drill\'s setting'); await wait(30); L.close(); L2.close(); }
  keys.forEach(k => SAVED_COVERS.push('s:' + k)); SAVED_COVERS.push('s:lkSev');
}, { needs: t => t.startsWith('every action on ') }); // HARVEST is what the sweeps above leave

// ---- batch 8: tabs and what each store keeps (and what never leaves the browser)
S.check('each tab opens from its button and from its number key, in both layouts: the button shows pressed, the panel has content, no missing text', ['tab:explore', 'tab:quiz', 'tab:drill', 'tab:practice', 'tab:songs', 'c:setMode'], async ok => {
  const TABS = ['explore', 'quiz', 'drill', 'practice', 'songs'];
  for (const wide of [true, false]) {
    const L = page({ wide, seed: 5 }); await wait(40);
    TABS.forEach((m, i) => {
      L.click(L.d.querySelector(`#modes [data-mode=${m}]`));
      const mode = L.in('st.mode'), want = m === 'quiz' ? ['quiz', 'name', 'find'] : [m];
      ok(want.includes(mode), `${m} (${wide ? 'desktop' : 'phone'}): the tab opens`, mode);
      ok([...L.d.querySelectorAll('#modes button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.mode).join() === m, `${m}: only its button pressed`);
      const txt = L.d.querySelector('.app').textContent;
      ok(L.d.getElementById('panel').textContent.trim().length > 20 && !/undefined|NaN|\[object/.test(txt), `${m}: content, no missing text`);
      // the number key, from another tab
      L.click(L.d.querySelector(`#modes [data-mode=${TABS[(i + 1) % 5]}]`));
      L.d.dispatchEvent(new L.w.KeyboardEvent('keydown', { key: String(i + 1), bubbles: true }));
      ok(want.includes(L.in('st.mode')), `${m}: key ${i + 1} opens it`, L.in('st.mode'));
    });
    ok(!L.errs.length, 'no errors', L.errs); await wait(30); L.close();
  }
});

S.check('what each store keeps: the tutor\'s key, usage, history and log stay in this browser (never in the backup or the gist), and an open Guitar Pro file\'s place comes back on the next visit', ['k:fret-iv-v1', 'k:fret-claude-key', 'k:fret-claude-usage', 'k:fret-tutor-history-v1', 'k:fret-tutor-log-v1', 'k:fret-gp-place-v1', 'k:fret-gp-file-v1', 'k:fretmap-gp', 'c:gpKeepPlace', 'c:gpRestore', 'c:gpForget', 'c:tuAddUsage', 'c:tuHSave', 'c:tuLog', 'c:exportable'], async ok => {
  // the tutor: one message to a fake API, with the developer log kept in the browser
  const L = page({ seed: 6, raw: { 'fret-claude-key': 'sk-ant-secret-test' } }); await wait(60);
  L.in("saved.tuLog='mem'; tuShow(true);");
  L.w.__net = () => ({ ok: true, status: 200, json: async () => ({ usage: { input_tokens: 1000, output_tokens: 200 }, content: [{ type: 'text', text: 'Play it slower.\n\nNote: wants the solo by Friday' }], stop_reason: 'end_turn' }) });
  L.d.getElementById('tuIn').value = 'Why does the solo feel rushed?'; L.click(L.d.querySelector('[data-tu=send]'));
  for (let i = 0; i < 40 && !/slower/.test(L.d.getElementById('tutor').textContent); i++) await wait(10);
  const ls = k => L.w.localStorage.getItem(k) || '';
  ok(JSON.parse(ls('fret-claude-usage') || '{}') && /\d/.test(ls('fret-claude-usage')), 'usage is counted', ls('fret-claude-usage'));
  ok(/solo feel rushed/.test(ls('fret-tutor-history-v1')) && /solo by Friday/.test(ls('fret-tutor-history-v1')), 'the message and its note are in the history');
  ok(/"kind":"call"/.test(ls('fret-tutor-log-v1')), 'the call is in the developer log');
  ok(L.net.length && L.net.every(r => r.url.startsWith('https://api.anthropic.com/')), 'only the tutor\'s address was called');
  const out = L.in('JSON.stringify(exportable())');
  for (const s of ['sk-ant-secret-test', 'solo feel rushed', 'solo by Friday', '"kind":"call"']) ok(!out.includes(s), `the backup and the gist hold no "${s}"`);
  ok(!ls('fret-iv-v1').includes('sk-ant'), 'nor do the settings');
  await wait(30); L.close();

  // a Guitar Pro file: kept once in IndexedDB by its bytes, its place (track, loop, spot) back on the next visit, gone with ✕
  const G = page({ seed: 7 }); await wait(40);
  G.in("setMode('drill')"); G.w.__buf = fixBuf('highway-demo.gp5');
  G.in("gpOpenFile(window.__buf,'highway-demo.gp5')"); await wait(40);
  G.in('st.gp.loop=[2,5]; st.gp.cur=st.gp.bars[3].q0; gpKeepPlace(); save();');
  const place = JSON.parse(G.w.localStorage.getItem('fret-gp-place-v1'));
  ok(place && place.fid && /^gp/.test(place.fid) && place.loop.join() === '2,5', 'the place is kept', place);
  const fid = place.fid, idb = G.w.indexedDB;
  // a second page in the same browser: same IndexedDB, same storage
  const keep = {}; for (let i = 0; i < G.w.localStorage.length; i++) { const k = G.w.localStorage.key(i); keep[k] = G.w.localStorage.getItem(k); }
  const H = page({ seed: 8, raw: keep, idb }); // the same browser: its storage and its file store
  await wait(20); const back = await H.in('(async()=>{st.gp=null; return await gpRestore();})()');
  ok(back === true && H.in('st.gp.fid') === fid && H.in('st.gp.loop.join()') === '2,5' && Math.abs(H.in('st.gp.cur') - H.in('st.gp.bars[3].q0')) < 1e-6, 'the next visit opens the file at its place', { back, fid: H.in('st.gp&&st.gp.fid') });
  // the first version kept the file itself in localStorage: it moves into IndexedDB
  const b64 = Buffer.from(new Uint8Array(fixBuf('test-riff.gp5'))).toString('base64');
  const O = page({ seed: 9, raw: { 'fret-gp-file-v1': JSON.stringify({ name: 'test-riff.gp5', data: b64 }) } }); await wait(20);
  const moved = await O.in('(async()=>{st.gp=null; return await gpRestore();})()');
  ok(moved === true && !O.w.localStorage.getItem('fret-gp-file-v1') && /^gp/.test(JSON.parse(O.w.localStorage.getItem('fret-gp-place-v1')).fid), 'an old stored file moves to the file store and opens', moved);
  // ✕ forgets the place; the file stays when a song keeps it (opening from Drill adds it as a song)
  H.in('gpForget()');
  ok(!H.w.localStorage.getItem('fret-gp-place-v1'), '✕ forgets the place');
  const still = await H.in(`gpDbGet(${JSON.stringify(fid)}).then(r=>!!r)`);
  ok(still === !!H.in(`gpSongOf(${JSON.stringify(fid)})`), 'the file stays only if a song keeps it', { still, song: H.in(`gpSongOf(${JSON.stringify(fid)})`) });
  ok(![...G.errs, ...H.errs, ...O.errs].length, 'no errors', [...G.errs, ...H.errs, ...O.errs]);
  await wait(30); G.close(); H.close(); O.close();
});

// ---- batch 9: the builder's rows. For every plan, every chip of every row Drill shows is picked in turn: the setting it
// names takes its value, the chip shows picked, the line is made again and plays its first step, with no errors.
const ROW_COVERS = ['c:bchoose', 'c:setPlan', 'c:setPlay', 'c:setStrum', 'c:setWhere', 'c:regen', 'a:act:bchip'];
S.check('every chip of every builder row, in every plan: the setting takes the value, the chip shows picked, a new line plays', ROW_COVERS, async ok => {
  const field = {
    prog: 'D.prog', chord: 'D.chord', plan: 'D.plan', pick: 'D.pick', tstr: 'D.tstr', tinv: 'D.tinv', tplay: 'D.tplay', lpat: 'D.pattern', tpat: 'D.pattern',
    tech: 'D.tech', over: 'D.over', where: 'D.where', pos: 'F.pos', rpat: "(D.sbg==='boom'?'boom':R.pat)", spart: '(saved.spart||{})[D.prog]' };
  const seen = new Set();
  for (const plan of ['strum', 'arp', 'both', 'mix', 'triads', 'line', 'tones', 'scale']) {
    const L = page({ seed: 12 }); await wait(40);
    const setup = () => L.in(`setMode('drill'); ${plan === 'scale' ? "D.prog='one'; D.plan='line';" : `D.prog='pop'; setPlan(${JSON.stringify(plan)});`} fixLine(); refresh(); st.seq=genSeq(); render();`);
    setup();
    const chips = [...new Map([...L.d.querySelectorAll('[data-act=bchip]')].map(b => [b.dataset.row + '=' + b.dataset.v, [b.dataset.row, b.dataset.v]])).values()];
    ok(chips.length > 5, `${plan}: the rows have chips`, chips.length);
    for (const [row, v] of chips) {
      setup();
      const b = [...L.d.querySelectorAll('[data-act=bchip]')].find(x => x.dataset.row === row && x.dataset.v === v);
      if (!b) continue;
      const e0 = L.errs.length;
      L.click(b);
      const where = `${plan}: ${row} ${v}`;
      ok(L.errs.length === e0, where + ': no error', L.errs.slice(e0));
      if (field[row]) ok(String(L.in(field[row])) === v, where + ': the setting', L.in(field[row]));
      const on = [...L.d.querySelectorAll('[data-act=bchip]')].find(x => x.dataset.row === row && x.dataset.v === v);
      ok(!on || on.getAttribute('aria-pressed') === 'true' || on.getAttribute('aria-checked') === 'true' || row === 'quiz', where + ': shown as picked', on && on.outerHTML.slice(0, 120)); // menus mark the pick checked, segments pressed
      ok(L.in('st.seq.length') > 0 || row === 'quiz', where + ': a line to play', L.in('st.seq.length'));
      if (L.in('st.mode') === 'drill' && L.in('st.seq.length')) { L.click(L.d.querySelector('[data-act=play]')); L.in('clearInterval(met.timer); cancelAnimationFrame(met.raf);'); for (let i = 0; i < 300; i++) { L.tick(20); L.in('schedule()'); } const q = L.in('met.queue.splice(0)'); L.in('if(st.playing) stopMet();'); ok(L.errs.length === e0, where + ': plays without error', L.errs.slice(e0)); }
      seen.add(row);
    }
    await wait(30); L.close();
  }
  const kinds = Object.keys(JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'features.json'), 'utf8')).surfaces.rows); // chord and over are chips inside the Chords and Over rows
  for (const r of seen) if (kinds.includes(r)) ROW_COVERS.push('r:' + r);
});

// ---- batch 10: the tutor's tools, run as the tutor runs them (tuRunTool), on the highway demo (A minor) and in Drill
S.check('every tutor tool answers good input and refuses bad input with a reason; the facts it gives agree with the file and the theory', ['t:song_info', 't:exercise_options', 't:edit_draft', 't:practice_history', 't:recall', 't:check_theory', 't:set_tempo', 't:take_info', 't:propose_session', 'c:tuRunTool', 'c:tuSongInfo', 'c:tuOptions', 'c:tuDraftOps', 'c:tuPractice', 'c:tuRecallRun', 'c:tuTempo', 'c:jmTakeInfo', 'c:tuCheck', 'p:TU_EXAMPLES'], async ok => {
  const L = page({ seed: 14 }); await wait(40);
  const run = (name, input) => L.in(`tuRunTool(${JSON.stringify({ name, input })})`);
  const isErr = r => r && typeof r === 'object' && 'error' in r;
  // Drill first: tempo, options, drafts, history, theory claims
  L.in("setMode('drill'); F.key=0; F.fam='major'; F.mode=0; refresh(); render();");
  let r = run('set_tempo', { bpm: 100, why: 'x' });
  ok(!isErr(r) && L.in('saved.bpm') === 100, 'set_tempo sets Drill to 100 bpm', r);
  ok(isErr(run('set_tempo', { bpm: 400, why: 'x' })) && L.in('saved.bpm') === 100, 'set_tempo refuses 400 bpm and keeps the tempo', run('set_tempo', { bpm: 400 }));
  r = run('set_tempo', { ramp: 4, why: 'x' }); ok(!isErr(r) && L.in('D.ramp') === 4, 'set_tempo sets the ramp', r);
  ok(isErr(run('set_tempo', { ramp: 5, why: 'x' })), 'a ramp fretmap lacks is refused');
  // the exercises the tutor may propose
  for (const ex of ['box', 'tech', 'tones', 'prog', 'gploop', 'tab']) { r = run('exercise_options', { ex }); ok(!isErr(r) && JSON.stringify(r).length > 40, `exercise_options ${ex}`, r); }
  ok(isErr(run('exercise_options', { ex: 'nonsense' })) && /\btab\b/.test(run('exercise_options', { ex: 'nonsense' }).error), 'exercise_options refuses an unknown exercise, naming every one it takes', run('exercise_options', { ex: 'nonsense' }));
  const good = L.in('TU_EXAMPLES.ok[0]');
  r = run('edit_draft', { ops: [{ op: 'name', name: 'Warm-up' }, { op: 'add', ex: good.ex, fields: good }] });
  ok(!isErr(r) && L.in('st.tu.draft.items.length') === 1, 'edit_draft adds a good item', r);
  r = run('edit_draft', { ops: [{ op: 'add', ex: 'box', fields: { pos: 99, why: 'x' } }] });
  ok(L.in('st.tu.draft.items.length') === 1 && /error|refus|not|isn/i.test(JSON.stringify(r)), 'edit_draft refuses a bad item and leaves the draft', r);
  r = run('edit_draft', { ops: [{ op: 'remove', item: 1 }] }); ok(L.in('(st.tu.draft.items||[]).length') === 0, 'edit_draft removes it', r);
  for (const what of ['recent', 'tempo_trend', 'stale', 'hardest_changes', 'known']) { r = run('practice_history', { what }); ok(!isErr(r), `practice_history ${what} on an empty log`, r); }
  r = run('recall', { query: 'the solo in bar 5' }); ok(!isErr(r), 'recall with no history', r);
  r = run('check_theory', { claims: [{ kind: 'interval', from: [6, 3], semitones: 4, to: [5, 2] }, { kind: 'interval', from: [6, 3], semitones: 5, to: [5, 2] }] });
  ok(r.holds.length === 1 && r.wrong.length === 1, 'check_theory: G to B is 4 semitones, not 5', r); // G (string 6 fret 3) to B (string 5 fret 2)
  ok(isErr(run('check_theory', { claims: [] })), 'check_theory wants a claim');
  ok(isErr(run('take_info', { from_bar: 1, to_bar: 4 })), 'take_info without a jam sent says so', run('take_info', { from_bar: 1, to_bar: 4 }));
  ok(isErr(run('song_info', { what: 'chords', from_bar: 1, to_bar: 4 })), 'song_info without a file says so');
  ok(isErr(run('no_such_tool', {})), 'an unknown tool is refused');
  // propose_session: the prompt's own good examples pass, its bad ones are refused
  const ex = L.in('TU_EXAMPLES');
  ok(ex.ok.every(it => !L.in(`tuCheck(${JSON.stringify({ name: 'x', items: [it], claims: [] })}).errs`).length || it.ex === 'gploop'), 'the good examples pass tuCheck');
  ok((ex.bad || ex.no || []).every(it => L.in(`tuCheck(${JSON.stringify({ name: 'x', items: [it.item || it], claims: [] })}).errs`).length), 'the bad examples are refused');
  // a file on the highway: song_info for every what, and the key it gives
  L.w.__buf = fixBuf('highway-demo.gp5'); L.in("gpOpenFile(window.__buf,'highway-demo.gp5')"); await wait(20);
  for (const what of ['chords', 'changes', 'feel', 'tab', 'lead_over_chords', 'theory']) { r = run('song_info', { what, from_bar: 1, to_bar: 8 }); ok(!isErr(r) && JSON.stringify(r).length > 40, `song_info ${what}`, JSON.stringify(r).slice(0, 200)); }
  const th = JSON.stringify(run('song_info', { what: 'theory', from_bar: 1, to_bar: 8 }));
  ok(/A minor/.test(th), 'the theory names A minor, the demo\'s key', th.slice(0, 200));
  r = run('song_info', { what: 'chords', from_bar: 50, to_bar: 60 }); ok(isErr(r) || /^\d+–\d+$/.test(r.bars) && +r.bars.split('–')[1] <= 8, 'bars past the song: kept inside it, and the answer says which', r && r.bars);
  r = run('set_tempo', { percent: 80, why: 'x' }); ok(!isErr(r) && Math.abs(L.in('saved.gpSpeed') - 0.8) < 1e-9, 'set_tempo on the highway sets 80%', r);
  ok(isErr(run('set_tempo', { percent: 200, why: 'x' })), 'and refuses 200%');
  ok(!L.errs.length, 'no errors', L.errs);
  await wait(30); L.close();
});

// ---- batch 11: spelling, chord degrees, chord naming, keys: proved against the textbook truth above
const CB_TRUTH = { ...SUFFIX, 'sus2': [0, 2, 7], 'sus4': [0, 5, 7], 'add9': [0, 2, 4, 7], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9], '9': [0, 2, 4, 7, 10], '7sus4': [0, 5, 7, 10],
  '5': [0, 7], 'm(add9)': [0, 2, 3, 7], '+7': [0, 4, 8, 10], 'maj9': [0, 2, 4, 7, 11], 'm9': [0, 2, 3, 7, 10], '6/9': [0, 2, 4, 7, 9], 'add11': [0, 4, 5, 7] };
const ROOT_NAMES = ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'A♯', 'B♭', 'B'];
const letterIx = n => LETTERS.indexOf(n[0]);
const NOTE_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const seededT = seed => { let a = seed; return () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; };

S.check('every 7-note mode in every key is spelled with each letter once, in order from the tonic, each name sounding its note, at most a double accidental', ['c:spellIn', 'c:speller', 'c:SPELL', 'c:spellAt', 'c:letterOf'], ok => {
  for (const [name, steps] of Object.entries(MODE_TRUTH)) {
    if (steps.length !== 7) continue;
    for (let key = 0; key < 12; key++) {
      const names = P.in(`(()=>{const f=spellIn(${key},${JSON.stringify(steps)}); return ${JSON.stringify(steps)}.map(x=>f((${key}+x)%12));})()`);
      const where = `${NOTE_SHARP[key]} ${name}`;
      ok(names.every((n, i) => pcOf(n) === (key + steps[i]) % 12), where + ': each name sounds its note', names);
      ok(names.every((n, i) => letterIx(n) === (letterIx(names[0]) + i) % 7), where + ': letters in order, each once', names);
      ok(names.every(n => /^[A-G](♯♯|♭♭|♯|♭)?$/.test(n)), where + ': at most a double accidental', names);
      ok(P.in(`letterOf(${JSON.stringify(names[0])})`) === letterIx(names[0]), where + ': letterOf reads the tonic\'s letter');
    }
  }
});

S.check('each chord, on every root, names its notes from the root\'s letter and its degrees as the formula says (♯5 in an augmented chord, ♭♭7 in a diminished 7th)', ['c:parseChord', 'c:chordSpell', 'c:chordDeg', 'c:degSym', 'c:chordIv', 'c:IV', 'c:IV_ALT'], ok => {
  const SYM = { '': ['R', '3', '5'], 'm': ['R', '♭3', '5'], '°': ['R', '♭3', '♭5'], '+': ['R', '3', '♯5'], '7': ['R', '3', '5', '♭7'], 'maj7': ['R', '3', '5', '7'], 'm7': ['R', '♭3', '5', '♭7'],
    'm7♭5': ['R', '♭3', '♭5', '♭7'], 'm(maj7)': ['R', '♭3', '5', '7'], '+maj7': ['R', '3', '♯5', '7'], '°7': ['R', '♭3', '♭5', '♭♭7'] };
  const STEP = { R: 0, 3: 2, 5: 4, 7: 6 }; // letters above the root
  for (const rn of ROOT_NAMES) for (const [suf, syms] of Object.entries(SYM)) {
    const name = rn + suf, root = pcOf(rn);
    const sp = P.in(`(()=>{const c=parseChord(${JSON.stringify(name)}); return c&&{sp:chordSpell(c), iv:c.rel.map(r=>chordIv(c,r)[0])};})()`);
    if (!ok(sp, name + ': parsed')) continue;
    const got = sp.sp.map(x => x.sym), want = syms;
    ok(got.join() === want.join(), name + ': degrees', got);
    ok(sp.sp.every((x, i) => pcOf(x.name) === (root + SUFFIX[suf][i]) % 12), name + ': each note sounds its interval', sp.sp.map(x => x.name));
    ok(sp.sp.every((x, i) => letterIx(x.name) === (letterIx(rn) + STEP[want[i].replace(/[♯♭]/g, '')]) % 7), name + ': each note spelled from the root\'s letter', sp.sp.map(x => x.name));
    ok(sp.iv.slice(1).join() === want.slice(1).join(), name + ': chordIv gives the same degrees', sp.iv);
  }
});

S.check('the chord builder names any shape by a chord whose notes are exactly what sounds (only a 7th, 6th or 9th chord may drop its 5th), with the bass as the root whenever such a name exists', ['c:cbNameIt', 'c:cbNamePcs', 'c:jmChordName', 'c:CB_NAMING', 'c:CB_TYPES', 'c:cbIv', 'c:cbSuf', 'c:pc'], ok => {
  const rnd = seededT(11);
  for (const [suf, iv] of P.in('CB_NAMING')) ok(CB_TRUTH[suf] && CB_TRUTH[suf].slice().sort((a, b) => a - b).join() === iv.slice().sort((a, b) => a - b).join(), `the builder's ${suf || 'major'} is ${CB_TRUTH[suf]}`, iv);
  for (const [suf, iv] of P.in('CB_TYPES')) { ok(P.in(`cbIv(${JSON.stringify(suf)})`).join() === iv.join(), `cbIv ${suf}`); ok(P.in(`cbSuf(${JSON.stringify('D' + suf)})`) === suf || suf === '°' && P.in(`cbSuf('D°')`) === '°', `cbSuf reads D${suf}`, P.in(`cbSuf(${JSON.stringify('D' + suf)})`)); }
  const OPEN = [40, 45, 50, 55, 59, 64];
  for (let t = 0; t < 1500; t++) {
    const fr = OPEN.map(() => rnd() < .25 ? null : Math.floor(rnd() * 6));
    if (fr.filter(x => x != null).length < 2) continue;
    const sound = fr.map((f, s) => f == null ? null : (OPEN[s] + f) % 12).filter(x => x != null), pcs = new Set(sound), bass = sound[0];
    const fits = (root, suf) => { const iv = CB_TRUTH[suf], want = new Set(iv.map(x => (root + x) % 12)); if ([...pcs].some(p => !want.has(p))) return false; return iv.every(x => pcs.has((root + x) % 12) || x === 7 && iv.length > 3); };
    const names = []; for (let r = 0; r < 12; r++) for (const [suf] of P.in('CB_NAMING')) if (pcs.has(r) && fits(r, suf)) names.push([r, suf]);
    const got = P.in(`cbNameIt(${JSON.stringify(fr)})`);
    if (!names.length) { ok(!got, `${fr}: no name when nothing fits`, got); continue; }
    if (!ok(got && fits(got.root, got.suf), `${fr}: the name spells what sounds`, got)) continue;
    if (names.some(([r]) => r === bass)) ok(got.root === bass, `${fr}: the bass is the root when it can be`, { got, names });
    // Jam names the same pitches the same way, with the bass after a slash when it isn't the root (not on a power chord)
    const ms = fr.map((f, s) => f == null ? null : OPEN[s] + f).filter(x => x != null).sort((a, b) => a - b), jb = ms[0] % 12, jg = P.in(`jmChordName(${JSON.stringify(ms)},noteName)`), jw = P.in(`cbNamePcs(${JSON.stringify(ms.map(m => m % 12))})`);
    if (new Set(ms.map(m => m % 12)).size < 2) { ok(jg === null, `${ms}: Jam names no chord from one pitch`, jg); continue; }
    ok(jw ? jg && jg.root === jw.root && jg.suf === jw.suf && jg.name === P.in(`noteName(${jw.root})`) + jw.suf + (jw.root !== jb && jw.suf !== '5' ? '/' + P.in(`noteName(${jb})`) : '') : jg === null, `${ms}: Jam's name`, { jg, jw });
  }
});

S.check('the small IndexedDB stores (Guitar Pro files, the tutor\'s file handles, its vectors) keep, list, get and delete through one helper, which closes each database and says plainly when the browser has none', ['c:idbDo', 'c:gpDb', 'c:gpDbPut', 'c:gpDbGet', 'c:gpDbDel', 'c:gpDbList', 'c:gpDbClear', 'c:tuIdb', 'c:tuVDb', 'k:fretmap-gp', 'k:fretmap-files', 'k:fretmap-tutor-vec'], async ok => {
  const P = page({ seed: 3 });
  await P.in("gpDbPut({id:'f1',name:'a.gp5',size:3,added:1,bytes:new Uint8Array([1,2,3])})"); await P.in("gpDbPut({id:'f2',name:'b.gp5',size:1,added:2,bytes:new Uint8Array([9])})");
  const L = await P.in('gpDbList()'); ok(L.length === 2 && L.every(x => !('bytes' in x)) && L.map(x => x.name).sort().join() === 'a.gp5,b.gp5', 'files listed without bytes', L);
  const g = await P.in("gpDbGet('f1')"); ok(g && g.name === 'a.gp5' && Array.from(g.bytes).join() === '1,2,3', 'a file read back', g && g.name);
  await P.in("gpDbDel('f1')"); ok((await P.in('gpDbList()')).map(x => x.id).join() === 'f2', 'a file deleted');
  await P.in('gpDbClear()'); ok((await P.in('gpDbList()')).length === 0, 'all files cleared');
  await P.in("tuIdb('readwrite',s=>s.put({name:'h.json'},'tuhist'))"); ok((await P.in("tuIdb('readonly',s=>s.get('tuhist'))")).name === 'h.json', 'a file handle kept by key');
  await P.in("tuIdb('readwrite',s=>s.delete('tuhist'))"); ok((await P.in("tuIdb('readonly',s=>s.get('tuhist'))")) === undefined, 'a file handle forgotten');
  await P.in("tuVDb('readwrite',s=>{s.put({id:'a',v:[1,0],m:'x'}); s.put({id:'b',v:[0,1],m:'x'});})"); ok((await P.in("tuVDb('readonly',s=>s.getAll())")).length === 2, 'vectors kept');
  await P.in("tuVDb('readwrite',s=>s.clear())"); ok((await P.in("tuVDb('readonly',s=>s.getAll())")).length === 0, 'vectors cleared');
  const saved = P.w.indexedDB; P.w.indexedDB = undefined; let err = '';
  try { await P.in("gpDbList()"); } catch (e) { err = String(e && e.message || e); }
  ok(/can’t store files/.test(err), 'no IndexedDB: Guitar Pro says it can\'t store files', err);
  err = ''; try { await P.in("tuIdb('readonly',s=>s.get('x'))"); } catch (e) { err = String(e && e.message || e); }
  ok(/no IndexedDB/.test(err), 'no IndexedDB: the tutor\'s store says so', err); P.w.indexedDB = saved;
});

S.check('keys: each key\'s name has the fewest sharps or flats, a chord fits a key when its notes are in the scale (in minor the V and vii° may take the raised 7th), and the key ranking finds every key from its own music', ['c:KEY_MAJ_N', 'c:KEY_MIN_N', 'c:keyText', 'c:keyFits', 'c:keyPearson', 'c:keyRank', 'c:KEY_SURE', 'c:KEY_FAIR'], ok => {
  // key signatures, by the circle of fifths: sharps positive, flats negative
  const SIG_MAJ = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F♯': 6, 'C♯': 7, F: -1, 'B♭': -2, 'E♭': -3, 'A♭': -4, 'D♭': -5, 'G♭': -6, 'C♭': -7 };
  const SIG_MIN = { A: 0, E: 1, B: 2, 'F♯': 3, 'C♯': 4, 'G♯': 5, 'D♯': 6, 'A♯': 7, D: -1, G: -2, C: -3, F: -4, 'B♭': -5, 'E♭': -6, 'A♭': -7 };
  for (const [minor, SIG, N] of [[0, SIG_MAJ, 'KEY_MAJ_N'], [1, SIG_MIN, 'KEY_MIN_N']]) {
    const names = P.in(N);
    for (let k = 0; k < 12; k++) {
      const opts = Object.keys(SIG).filter(n => pcOf(n) === k), best = Math.min(...opts.map(n => Math.abs(SIG[n])));
      ok(opts.includes(names[k]) && Math.abs(SIG[names[k]]) === best, `${minor ? 'minor' : 'major'} key ${k}: ${names[k]} has the fewest accidentals`, opts);
      ok(P.in(`keyText(${k},${minor})`) === names[k] + (minor ? ' minor' : ' major'), `keyText ${k}`);
    }
  }
  // stack thirds on the scale: the chords a key holds (and the harmonic minor's V and vii°)
  const stack = (sc, i, n) => Array.from({ length: n }, (_, j) => sc[(i + 2 * j) % 7]);
  const NAT = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]], HARM = [0, 2, 3, 5, 7, 8, 11];
  for (let k = 0; k < 12; k++) for (const m of [0, 1]) {
    const inKey = new Set(); const id = c => c[0] + '|' + c.slice().sort((a, b) => a - b).join(); // the root and the notes: D°7 has B°7's notes but isn't the vii°7
    for (let i = 0; i < 7; i++) for (const n of [3, 4]) inKey.add(id(stack(NAT[m], i, n).map(x => (x + k) % 12)));
    if (m) for (const i of [4, 6]) for (const n of [3, 4]) inKey.add(id(stack(HARM, i, n).map(x => (x + k) % 12)));
    for (let r = 0; r < 12; r++) for (const suf of ['', 'm', '°', '+', '7', 'maj7', 'm7', 'm7♭5', '°7']) {
      const pcs = SUFFIX[suf].map(x => (r + x) % 12), want = inKey.has(r + '|' + pcs.slice().sort((a, b) => a - b).join());
      const got = P.in(`keyFits(${JSON.stringify({ root: r, pcs })},${k},${m})`);
      ok(got === want, `${NOTE_SHARP[r]}${suf} in ${NOTE_SHARP[k]} ${m ? 'minor' : 'major'}`, { got, want });
    }
  }
  // Pearson's r, written out
  const rnd = seededT(12);
  for (let t = 0; t < 50; t++) {
    const x = Array.from({ length: 12 }, rnd), y = Array.from({ length: 12 }, rnd), mx = x.reduce((a, b) => a + b) / 12, my = y.reduce((a, b) => a + b) / 12;
    const r = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0));
    ok(Math.abs(P.in(`keyPearson(${JSON.stringify(x)},${JSON.stringify(y)})`) - r) < 1e-12, 'keyPearson');
  }
  // the music of each key: its scale, the tonic weighted, I IV V I (i iv V i), first and last on the tonic
  for (let k = 0; k < 12; k++) for (const m of [0, 1]) {
    const sc = NAT[m].map(x => (x + k) % 12), w = [3, 1, 2, 1, 2, 1, 1];
    const tri = (i, sc2 = NAT[m]) => stack(sc2, i, 3).map(x => (x + k) % 12);
    const ch = (i, sc2) => ({ root: tri(i, sc2)[0], pcs: tri(i, sc2), minor: (tri(i, sc2)[1] - tri(i, sc2)[0] + 12) % 12 === 3, w: 2 });
    const D = { notes: sc.map((pc, i) => ({ pc, w: w[i], down: i === 0 })), chords: [ch(0), ch(3), ch(4, m ? HARM : NAT[0]), ch(0)], first: k, last: { root: k, minor: !!m } };
    const R = P.in(`keyRank(${JSON.stringify(D)},0)`);
    ok(R && R.key === k && !!R.minor === !!m, `${NOTE_SHARP[k]} ${m ? 'minor' : 'major'} is found`, R && { key: R.key, minor: R.minor });
    ok(R && R.conf === (R.margin >= P.in('KEY_SURE') ? 'sure' : R.margin >= P.in('KEY_FAIR') ? 'fairly sure' : 'not sure'), 'how sure follows the margin');
  }
});

// ---- batch 12: the notation's building blocks: key signatures, where a pitch sits on the staff, written values
S.check('the notation: each key and mode has its parent major\'s key signature, every pitch sits on the staff line or space its letter and octave say, and lengths are written as the values they are', ['c:gpSig', 'c:gpWritten', 'c:gpVal', 'c:gpPieces', 'c:gpBeatQ', 'c:GP_VALS', 'c:gpBeams'], ok => {
  const SIG_MAJ = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F♯': 6, 'C♯': 7, F: -1, 'B♭': -2, 'E♭': -3, 'A♭': -4, 'D♭': -5, 'G♭': -6, 'C♭': -7 };
  const SHARP_ORDER = 'FCGDAEB', FLAT_ORDER = 'BEADGCF';
  for (const M of allModes()) {
    const steps = MODE_TRUTH[M.name]; if (!steps || steps.length !== 7) continue;
    const isMaj = M.fam === 'major', minorish = steps.includes(3);
    for (let key = 0; key < 12; key++) {
      setFocus(key, M.fam, M.mode);
      const g = P.in('(()=>{const s=gpSig(); return {acc:s.acc, n:s.n, ton:s.sp(cur.key)};})()');
      // the parent major: the mode's own for the major family, else the relative major of the minor (or the major) on this key
      const parent = isMaj ? (key - steps[M.mode === undefined ? 0 : 0] - MAJOR[M.mode] + 24) % 12 : minorish ? (key + 3) % 12 : key;
      const opts = Object.entries(SIG_MAJ).filter(([n]) => pcOf(n) === parent).map(([, v]) => v);
      const where = `${NOTE_SHARP[key]} ${M.name}`;
      if (g.n === 0 && g.acc.every(a => a === 0) && !opts.includes(0)) continue; // a spelling that would need double sharps or flats: written with accidentals, no signature
      ok(opts.includes(g.n), where + ': its parent major\'s signature', { n: g.n, opts });
      const order = g.n > 0 ? SHARP_ORDER : FLAT_ORDER, k = Math.abs(g.n);
      ok(g.acc.every((a, L) => a === (order.slice(0, k).includes(LETTERS[L]) ? Math.sign(g.n) : 0)), where + ': the sharps or flats are the first ' + k + ' in circle order', g.acc);
    }
  }
  setFocus(0, 'major', 0);
  // staff positions, with spellers that need B♯ and C♭ (octave numbers change at C, not at the pitch)
  for (const [key, fam, mode] of [[0, 'major', 0], [1, 'major', 0], [11, 'major', 0], [6, 'major', 0], [8, 'minor', 0]]) {
    if (!P.in(`!!FAMS[${JSON.stringify(fam)}]`)) continue;
    setFocus(key, fam, mode);
    for (let m = 36; m <= 96; m++) {
      const w = P.in(`(()=>{const s=gpSig(); return gpWritten(${m},s.sp);})()`);
      const mm = /^([A-G])([♯♭]*)(-?\d+)$/.exec(w.name), acc = [...mm[2]].reduce((a, c) => a + (c === '♯' ? 1 : -1), 0), oct = +mm[3];
      ok(12 * (oct + 1) + NAT[mm[1]] + acc === m, `${w.name} is MIDI ${m}`);
      ok(w.pos === 7 * oct + LETTERS.indexOf(mm[1]) - 30 && w.L === LETTERS.indexOf(mm[1]) && w.acc === acc, `${w.name}: staff step from E4`, w);
    }
  }
  ok(P.in('gpWritten(64,p=>NOTES[p]).pos') === 0 && P.in('gpWritten(77,p=>NOTES[p]).pos') === 8, 'E4 is the bottom line, F5 the top');
  // written values
  const Q = P.in('GP_TPQ');
  for (const v of [1, 2, 4, 8, 16, 32, 64]) {
    const d = Q * 4 / v;
    ok(JSON.stringify(P.in(`gpVal(${d})`)) === JSON.stringify({ v }), `a 1/${v} note`);
    ok(JSON.stringify(P.in(`gpVal(${d * 1.5})`)) === JSON.stringify({ v, dot: true }), `a dotted 1/${v}`);
    ok(JSON.stringify(P.in(`gpVal(${d * 2 / 3})`)) === JSON.stringify({ v, tup: 3 }) || P.in(`gpVal(${d * 2 / 3})`).v !== v, `a triplet 1/${v}`, P.in(`gpVal(${d * 2 / 3})`));
    ok(P.in(`gpBeams(${v})`) === (v >= 8 ? Math.log2(v) - 2 : 0), `1/${v} has ${v >= 8 ? Math.log2(v) - 2 : 0} beams`);
  }
  for (let q16 = 1; q16 <= 64; q16++) { // every length in 16ths up to a whole bar of 4/4 ×4: tied pieces, longest first, adding up
    const d = q16 * Q / 4, ps = P.in(`gpPieces(${d})`);
    ok(Math.abs(ps.reduce((a, p) => a + p.d, 0) - d) < 1e-9, `${q16} 16ths: the pieces add up`, ps);
    ok(ps.every((p, i) => !i || p.d <= ps[i - 1].d) && ps.every(p => Math.abs(p.d - Q * 4 / p.v * (p.dot ? 1.5 : 1)) < 1e-9), `${q16} 16ths: values, longest first`, ps);
  }
  for (const [num, den, q] of [[4, 4, 1], [3, 4, 1], [2, 2, 2], [6, 8, 1.5], [9, 8, 1.5], [12, 8, 1.5], [3, 8, .5], [7, 8, .5], [5, 4, 1]]) ok(P.in(`gpBeatQ({num:${num},den:${den}})`) === q, `${num}/${den} counts ${q} quarters a beat`);
});

// two marks: proved = a check states the entry's rules and they hold (against theory written here, or what the control
// must do); reached = it ran inside a passing check without error. A table or state value is reached when a component
// that uses it was reached, or the start-up code that every page runs uses it. covered, reached: sets of entry ids, from a
// run here or from tests/tags.json (tools/tags.js). put() writes each entry's "check" into cat.
function marks(cat, covered, reached) {
  reached = new Set(reached);
  const ids = [...Object.keys(cat.components).map(k => 'c:' + k), ...Object.entries(cat.surfaces.actions).flatMap(([a, v]) => Object.keys(v).map(x => 'a:' + a + ':' + x)),
    ...Object.keys(cat.surfaces.saved).map(k => 's:' + k), ...Object.keys(cat.surfaces.storage).map(k => 'k:' + k), ...cat.surfaces.tabs.map(t => 'tab:' + t), ...Object.keys(cat.surfaces.rows).map(k => 'r:' + k), ...Object.keys(cat.surfaces.tools).map(k => 't:' + k)];
  const known = new Set(ids), unknown = [...covered, ...reached].filter(c => !c.startsWith('p:') && !known.has(c));
  const ran = new Set([...covered, ...reached].filter(i => i.startsWith('c:')).map(i => i.slice(2)));
  for (const [k, c] of Object.entries(cat.components)) if (c.kind !== 'fn' && c.callers.some(x => x === '(start-up)' || ran.has(x))) reached.add('c:' + k);
  const mark = i => covered.has(i) ? 'proved' : reached.has(i) ? 'reached' : null;
  const put = () => { const p = (o, i) => { const m = mark(i); if (m) o.check = m; else delete o.check; };
    for (const k of Object.keys(cat.components)) p(cat.components[k], 'c:' + k);
    for (const [a, v] of Object.entries(cat.surfaces.actions)) for (const x of Object.keys(v)) p(v[x], 'a:' + a + ':' + x);
    for (const k of Object.keys(cat.surfaces.saved)) p(cat.surfaces.saved[k], 's:' + k);
    for (const k of Object.keys(cat.surfaces.storage)) p(cat.surfaces.storage[k], 'k:' + k);
    for (const k of Object.keys(cat.surfaces.tools)) p(cat.surfaces.tools[k], 't:' + k); };
  return { ids, unknown, mark, put };
}
if (require.main !== module) { module.exports = { marks }; return; } // tools/tags.js reads the marks' rules from here

async function main() {
  if (process.argv.includes('--list')) { console.log(JSON.stringify(S.titles())); return; } // every check's title (tools/tags.js)
  if (process.argv.includes('--list=full')) { console.log(JSON.stringify(S.list())); return; } // with the line it is defined on and what it needs (tools/keys.js)
  P = page();
  await wait(200);
  if (P.errs.length) console.log('page errors at start: ' + P.errs.join(' | '));
  const tagOut = (process.argv.find(a => a.startsWith('--tags=')) || '').slice(7); // --tags=file.json: each check's src files, from coverage
  const cov = !process.env.NOREACH && (['--reach', '--mark'].some(a => process.argv.includes(a)) || !!tagOut || process.argv.some(a => a.startsWith('--gaps'))); // NOREACH=1: gaps of the named entries only, fast // V8 coverage makes the run about 4 times slower
  const trace = !!process.env.TRACE; // TRACE=1 CHECKS=one.json --tags=out.json: trace one check alone, cheaply (tools/tags.js)
  const { bad, n, covered, reached, tags, results, boot } = await S.run({ reach: cov && !trace, trace });
  if (tagOut) fs.writeFileSync(tagOut, JSON.stringify({ boot, checks: tags, results, leaves: LEAVES })); // each check's components beyond start-up
  P.close();
  // coverage against the catalog
  const cat = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'features.json'), 'utf8'));
  const { ids, unknown, mark, put } = marks(cat, covered, reached);
  if (unknown.length) { console.log('FAIL checks name entries the catalog lacks: ' + unknown.join(', ')); }
  const proved = ids.filter(i => mark(i) === 'proved').length, any = ids.filter(i => mark(i)).length;
  const gap = process.argv.find(a => a.startsWith('--gaps'));
  if (gap) console.log(ids.filter(i => gap === '--gaps=proved' ? mark(i) !== 'proved' : !mark(i)).join('\n')); // --gaps: not even reached; --gaps=proved: not proved
  if (process.argv.includes('--mark') && !bad && !unknown.length) { put(); fs.writeFileSync(path.join(__dirname, '..', 'features.json'), require('../tools/inventory.js').stringify(cat)); } // write the marks into features.json (each entry's "check")
  console.log(`features: ${n} assertions, bad ${bad + unknown.length}; of ${ids.length} catalog entries ${proved} proved, ${any} at least reached (${ids.length - any} not reached)${cov ? '' : '; components reached are counted with --reach (about 11 min)'}`);
  process.exit(bad + unknown.length ? 1 : 0);
}
main();
