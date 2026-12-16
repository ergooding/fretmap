#!/usr/bin/env node
// What each test runs, so a change only runs the tests that reach it (tools/changed.js).
//   node tools/tags.js --write   run every test under coverage and write tests/tags.json, and features.json's proved/reached
//                                marks from the same run (about 75 min; npm run test:tags)
//   node tools/tags.js --write checks          only the feature checks; --write tests: only the test files; --write tests/tips.js: one
//   node tools/tags.js --check   every feature check and test file has tags, every src script is reached by one, and no
//                                tag names a component or file that is gone (npm test runs this; no tests are run)
// tests/tags.json, all from V8 coverage of the built page, so they reflect what each test actually runs:
//   boot:   the components every page runs at start-up
//   checks: {"<features.js check title>": [components it ran beyond start-up]}  (env.js's reacher, one check at a time)
//   tests:  {"tests/log.js": [src files a function of which ran]}             (tests/cover.js, a whole test file)
//   ms:     how long each took under coverage
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { files } = require('./build.js');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'tests', 'tags.json');
// the tiers: SMOKE is npm test and always runs; REGRESSION (with features.js) is npm run test:regression
const SMOKE = ['tests/smoke.js', 'tests/tuning.js', 'tests/key.js', 'tests/listen.js', 'tests/jam.js', 'tests/hosted.js'];
const REGRESSION = ['tests/boot.js', 'tests/tips.js', 'tests/rhythm.js', 'tests/log.js', 'tests/audit.js', 'tests/listen-model.js'];
const NODE_ARGS = { 'tests/audit.js': ['--max-old-space-size=8192'] };
const BIG = '--max-old-space-size=8192'; // coverage holds a lot: a long test needs the room
const srcScripts = () => files().filter(f => f.endsWith('.js')).map(f => 'src/' + f);
const titles = () => { const r = spawnSync(process.execPath, ['tests/features.js', '--list'], { cwd: ROOT, encoding: 'utf8' }); return JSON.parse(r.stdout); };
const read = () => fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;

// every top-level component (from the inventory) with its src file and line range there
function compIndex() {
  const { extract } = require('./inventory.js'), x = extract(), list = files().filter(f => f.endsWith('.js'));
  const segs = []; let at = 0;
  for (const f of list) { const t = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').replace(/\r\n/g, '\n'); segs.push({ f: 'src/' + f, at, t }); at += t.length; }
  const segOf = o => { let k = 0; while (k + 1 < segs.length && segs[k + 1].at <= o) k++; return segs[k]; };
  const lineOf = (S, o) => S.t.slice(0, o - S.at).split('\n').length;
  const comps = {}, byFile = {};
  for (const c of Object.values(x.comps)) {
    if (!c.node) continue; const S = segOf(c.node.start), e = { name: c.name, file: S.f, from: lineOf(S, c.node.start), to: lineOf(S, c.node.end) };
    comps[c.name] = e; (byFile[S.f] = byFile[S.f] || []).push(e);
  }
  return { comps, byFile };
}

function write(only) { // only: 'checks' keeps the test files' tags and reruns the feature checks; a test file's name reruns just it
  const tmp = path.join(require('os').tmpdir(), 'fretmap-tags-' + process.pid + '.json'), old = read() || {}, tests = { ...(old.tests || {}) }, ms = { ...(old.ms || {}) };
  for (const t of [...SMOKE, ...REGRESSION]) {
    if (only && only !== t && only !== 'tests') continue;
    const t0 = Date.now(); process.stdout.write(t + ' … ');
    const r = spawnSync(process.execPath, [BIG, '-r', './tests/cover.js', t], { cwd: ROOT, env: { ...process.env, FRETMAP_COVER: tmp }, stdio: ['ignore', 'ignore', 'ignore'] });
    ms[t] = Date.now() - t0;
    if (r.status !== 0) { console.error('failed (exit ' + r.status + '): fix it before tagging'); process.exit(1); }
    tests[t] = JSON.parse(fs.readFileSync(tmp, 'utf8')).files; console.log(tests[t].length + ' files, ' + Math.round(ms[t] / 1000) + ' s');
  }
  if (only && only !== 'checks') { fs.writeFileSync(OUT, JSON.stringify({ ...old, ms, tests }, null, 1) + '\n'); console.log('tags: wrote tests/tags.json'); return; }
  const t0 = Date.now(); process.stdout.write('tests/features.js, each check … ');
  const r = spawnSync(process.execPath, [BIG, 'tests/features.js', '--tags=' + tmp, '--mark'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'ignore'] });
  ms['tests/features.js'] = Date.now() - t0;
  if (r.status !== 0) { console.error('failed: fix it before tagging'); process.exit(1); }
  const { boot, checks } = JSON.parse(fs.readFileSync(tmp, 'utf8')); fs.unlinkSync(tmp);
  console.log(Object.keys(checks).length + ' checks, ' + Math.round(ms['tests/features.js'] / 1000) + ' s (with coverage)');
  fs.writeFileSync(OUT, JSON.stringify({ note: 'Written by node tools/tags.js --write from coverage; read by tools/changed.js.', ms, boot, tests, checks }, null, 1) + '\n');
  console.log('tags: wrote tests/tags.json');
}

function check() {
  const T = read(); if (!T) { console.error('tags: tests/tags.json is missing: npm run test:tags'); process.exit(1); }
  const bad = [], have = new Set(srcScripts()), all = titles(), { comps, byFile } = compIndex();
  for (const t of [...SMOKE, ...REGRESSION]) if (!T.tests[t]) bad.push('no tags for ' + t);
  for (const t of all) if (!T.checks[t]) bad.push('no tags for the check "' + t + '"');
  for (const t of Object.keys(T.checks)) if (!all.includes(t)) bad.push('tags for a check that is gone: "' + t + '"');
  const gone = new Set([...T.boot, ...Object.values(T.checks).flat()].filter(c => !comps[c]));
  if (gone.size) bad.push('tags name components that are gone: ' + [...gone].slice(0, 8).join(', ') + (gone.size > 8 ? ' …' : ''));
  const used = new Set([...Object.values(T.tests).flat(), ...[...T.boot, ...Object.values(T.checks).flat()].filter(c => comps[c]).map(c => comps[c].file)]);
  for (const f of used) if (!have.has(f)) bad.push('tags name ' + f + ', which is no longer in src/files.txt');
  // a file with no function of its own (only start-up statements and tables) runs on every page
  for (const f of have) if (!used.has(f) && (byFile[f] || []).some(e => /function|=>/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))) bad.push(f + ' is reached by no tagged test');
  if (bad.length) {
    console.error('tags: tests/tags.json is out of step (npm run test:tags rewrites it, about 75 min; or add a new check\'s title with the components it reaches by hand):');
    bad.slice(0, 20).forEach(b => console.error('  ' + b)); if (bad.length > 20) console.error('  … and ' + (bad.length - 20) + ' more'); process.exit(1);
  }
  console.log('tags: every check and test file is tagged, every src script is reached by one');
}

if (require.main === module) { if (process.argv.includes('--write')) write(process.argv[process.argv.indexOf('--write') + 1]); else check(); }
module.exports = { SMOKE, REGRESSION, NODE_ARGS, read, srcScripts, compIndex };
