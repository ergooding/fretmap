#!/usr/bin/env node
// What each test runs, so a change only runs the tests that reach it (tools/changed.js).
//   node tools/tags.js --write          trace what is out of date and nothing else (npm run test:tags): each feature check
//                                        whose key changed (tools/keys.js) in its own process, several at once, and each
//                                        test file whose key changed; then features.json's proved/reached marks from the map
//   node tools/tags.js --write all       trace everything again (a full rebuild); --write checks: every feature check;
//                                        --write tests: every test file; --write tests/log.js: that file
//   node tools/tags.js --dry             say what --write would trace, and roughly how long it would take
//   node tools/tags.js                  (npm test) check, without running anything: every feature check and test file has
//                                        tags, every src script is reached by one, and no tag names a component or file that
//                                        is gone; keys that no longer match the code (a stale map) are a warning here and
//                                        fail with --strict (the end of npm run test:regression)
// TAGS_JOBS=n sets how many traces run at once (default: one per CPU but one, at most one per 3 GB of memory).
// tests/tags.json, all from V8 coverage of the built page, so it reflects what each test actually runs:
//   boot:   the components every page runs at start-up
//   checks: {"<features.js check title>": {key, tags: [components it ran beyond start-up], covers, reach, ms}}
//           each traced alone (TRACE=1: tests/env.js runs that one check, and the checks it needs, in a fresh process with
//           V8's cheap binary coverage), so a check's tags don't depend on which checks ran before it
//   tests:  {"tests/log.js": {key, files: [src files a function of which ran], comps: [those functions], ms}}  (tests/cover.js)
//   key:    a hash of everything the trace depends on (tools/keys.js); a key that no longer matches means re-trace
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn, spawnSync } = require('child_process');
const { files } = require('./build.js');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'tests', 'tags.json');
// the tiers: SMOKE is npm test and always runs; REGRESSION (with features.js) is npm run test:regression
// the test files npm test and npm run test:regression run, read from package.json so a new one is traced without a change here
const npmFiles = name => [...(require('../package.json').scripts[name] || '').matchAll(/node (?:--\S+ )*(tests\/[\w.-]+\.js)/g)].map(m => m[1]).filter(f => f !== 'tests/features.js');
const SMOKE = npmFiles('test'), REGRESSION = npmFiles('test:regression');
const TESTS = [...SMOKE, ...REGRESSION];
const NODE_ARGS = { 'tests/audit.js': ['--max-old-space-size=8192'] };
const BIG = '--max-old-space-size=8192'; // coverage holds a lot: a long test needs the room
const srcScripts = () => files().filter(f => f.endsWith('.js')).map(f => 'src/' + f);
const read = () => { if (!fs.existsSync(OUT)) return null; const T = JSON.parse(fs.readFileSync(OUT, 'utf8')); return T.version ? T : null; }; // an old-style map (no keys) counts as missing
const jobs = () => +process.env.TAGS_JOBS || Math.max(1, Math.min(os.cpus().length - 1, Math.floor(os.totalmem() / 3e9))); // a core left free: the sweeps wait on real timers and change under heavy load
const secs = ms => ms >= 90000 ? Math.round(ms / 60000) + ' min' : Math.round(ms / 1000) + ' s';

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

// The chain: checks that read what earlier checks leave (features.js: the sweeps share the actions reached so far, and the
// saved-settings check reads the settings they leave; opt.needs says so). Traced in order in one process, or one at a time
// from a seed made from the entries before it: the actions they reached (covers) and the settings they left (leaves).
function chainOf(K) { const need = new Set(); for (const c of K.list) if (c.needs.length) { need.add(c.title); c.needs.forEach(n => need.add(n)); } return K.list.map(c => c.title).filter(t => need.has(t)); }
function seedOf(T, chain, title) { // null when an entry before it is missing
  const i = chain.indexOf(title); if (i < 0) return {}; const reached = new Set(), harvest = {};
  for (const t of chain.slice(0, i)) { const e = T && T.checks[t]; if (!e) return null; if (e.leaves) { e.covers.forEach(c => reached.add(c)); Object.assign(harvest, e.leaves); } }
  return { reached: [...reached].sort(), harvest };
}
const seedKey = seed => seed && (seed.reached || seed.harvest) ? require('crypto').createHash('sha1').update(JSON.stringify(seed)).digest('hex').slice(0, 16) : '';
function keyFor(K, T, chain, t, tags) { const { checkKey } = require('./keys.js'), k = checkKey(K, t, [...(T.boot || []), ...tags]), sd = chain.includes(t) ? seedOf(T, chain, t) : {}; return sd === null ? null : sd.reached ? k + '+' + seedKey(sd) : k; }

// what is out of date: the checks and test files with no entry, or whose key no longer matches
function stale(T, K) {
  const { testKey } = require('./keys.js'), chain = chainOf(K);
  const checks = K.list.map(c => c.title).filter(t => { const e = T && T.checks[t]; return !e || e.key !== keyFor(K, T, chain, t, e.tags); });
  const tests = TESTS.filter(t => { const e = T && T.tests[t]; return !e || e.key !== testKey(K, t, e.comps); });
  return { checks, tests };
}
const guess = (T, s, n, chain = []) => { // wall time of tracing s with n at once: the longest first, each onto the first free slot
  const one = t => T && T.checks[t] ? T.checks[t].ms : 30000, inS = new Set(s.checks), st = chain.filter(t => inS.has(t));
  const from = st.length * 4 > chain.length ? chain.indexOf(st[0]) : -1, run = from < 0 ? [] : chain.slice(from), inRun = new Set(run); // traced in order, one after another
  const ms = [...s.checks.filter(t => !inRun.has(t)).map(one), ...(run.length ? [run.reduce((a, t) => a + one(t), 0)] : []), ...s.tests.map(t => T && T.tests[t] ? T.tests[t].ms : 120000)].sort((a, b) => b - a), slot = Array(n).fill(0);
  for (const m of ms) { slot.sort((a, b) => a - b); slot[0] += m; } return Math.max(0, ...slot);
};

// one trace in its own process; resolves to what it ran
function trace(job, tmp) {
  return new Promise(res => {
    const out = path.join(tmp, 'out-' + job.n + '.json'), t0 = Date.now(); let args, env = { ...process.env };
    if (job.check || job.chain) { const cf = path.join(tmp, 'check-' + job.n + '.json'); fs.writeFileSync(cf, JSON.stringify(job.chain || [job.check])); args = [BIG, 'tests/features.js', '--tags=' + out]; env = { ...env, TRACE: '1', CHECKS: cf };
      if (job.seed && job.seed.reached) { const sf = path.join(tmp, 'seed-' + job.n + '.json'); fs.writeFileSync(sf, JSON.stringify(job.seed)); env.SEED = sf; } }
    else { args = [BIG, '-r', './tests/cover.js', job.test]; env = { ...env, FRETMAP_COVER: out }; }
    const p = spawn(process.execPath, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); let log = '';
    p.stdout.on('data', d => { log = (log + d).slice(-4000); }); p.stderr.on('data', d => { log = (log + d).slice(-4000); });
    p.on('close', code => { let r = null; try { r = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) {} res({ ok: code === 0 && !!r, r, ms: Date.now() - t0, log }); });
  });
}

async function write(what) {
  const K = require('./keys.js').sources({ tests: TESTS }), { checkKey, testKey } = require('./keys.js');
  const old = read(), T = { note: 'Written by node tools/tags.js --write from coverage; read by tools/changed.js and checked by npm test.', version: require('./keys.js').VERSION, boot: old ? old.boot : null, checks: {}, tests: {} };
  const titles = K.list.map(c => c.title);
  for (const t of titles) if (old && old.checks[t]) T.checks[t] = old.checks[t]; // checks that are gone drop out
  for (const t of TESTS) if (old && old.tests[t]) T.tests[t] = old.tests[t];
  const s = what === 'all' ? { checks: titles, tests: TESTS } : what === 'checks' ? { checks: titles, tests: [] } : what === 'tests' ? { checks: [], tests: TESTS }
    : what ? (TESTS.includes(what) ? { checks: [], tests: [what] } : titles.includes(what) ? { checks: [what], tests: [] } : (console.error('tags: no test file or check named ' + what), process.exit(1))) : stale(T.boot ? T : null, K);
  if (what && what !== 'all') { const more = stale(T.boot ? T : null, K); s.checks = [...new Set([...s.checks, ...more.checks])]; s.tests = [...new Set([...s.tests, ...more.tests])]; }
  const n = jobs(); let total = s.checks.length + s.tests.length;
  if (!total) { console.log('tags: tests/tags.json is up to date, nothing to trace'); return true; }
  console.log(`tags: tracing ${s.checks.length} of ${titles.length} feature checks and ${s.tests.length} test files, ${n} at once (about ${secs(guess(old, s, n, chainOf(K)))})`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fretmap-tags-')), t0 = Date.now(), chain = chainOf(K);
  const ms = x => x.chain ? x.chain.reduce((a, t) => a + ((T.checks[t] || {}).ms || 30000), 0) : x.check ? (T.checks[x.check] || {}).ms || 30000 : (T.tests[x.test] || {}).ms || 120000;
  const failed = [], save = () => { const sorted = o => Object.fromEntries(Object.keys(o).sort().map(x => [x, o[x]])); fs.writeFileSync(OUT, JSON.stringify({ ...T, checks: sorted(T.checks), tests: sorted(T.tests) }, null, 1) + '\n'); };
  let k = 0, done = 0, round = 0, todo = s;
  const store = (t, r) => { const res = r.r.results[t] || {}, tags = r.r.checks[t] || [], e = { key: null, tags, covers: res.covers || [], reach: !!res.reach, ms: Object.keys(r.r.checks).length === 1 ? r.ms : res.ms || r.ms };
    if (r.r.leaves && r.r.leaves[t]) e.leaves = r.r.leaves[t]; T.checks[t] = e; };
  while (todo.checks.length + todo.tests.length && round++ < 50) {
    // chain members are traced alone from a seed when every entry before them is there; else the chain runs in order:
    // in order from the first chain entry with nothing yet; or, in a later round or when over a quarter of the chain is out of date,
    // from the first out-of-date one (solo traces from seeds would only change the seeds of those after them, round after round,
    // since some sweeps reach a little more or less on each run)
    const inTodo = new Set(todo.checks.filter(t => chain.includes(t))), whole = round > 1 || inTodo.size * 4 > chain.length;
    const solo = [], seeds = {}, from = chain.findIndex(t => !T.checks[t] || (whole && inTodo.has(t)));
    for (const t of todo.checks) { if (!chain.includes(t)) solo.push(t); else if (from < 0 || chain.indexOf(t) < from) { solo.push(t); seeds[t] = seedOf(T, chain, t); } }
    const run = from < 0 || !todo.checks.some(t => chain.indexOf(t) >= from) ? [] : chain.slice(from), runSet = new Set(run);
    const queue = [...solo.filter(t => !runSet.has(t)).map(c => ({ check: c, seed: seeds[c] })), ...(run.length ? [{ chain: run, seed: seedOf(T, chain, run[0]) }] : []), ...todo.tests.map(t => ({ test: t }))].map(j => ({ ...j, n: k++ })).sort((a, b) => ms(b) - ms(a)); // longest first
    if (round > 1) console.log(`tags: round ${round}: ${queue.length} more (what the chain's entries before them reached or left changed)`);
    const worker = async () => {
      for (let j; (j = queue.shift());) {
        const r = await trace(j, tmp), names = j.chain || [j.check || j.test]; done += names.length;
        const name = j.chain ? `the chain of ${j.chain.length} checks in order (sweeps and what reads them)` : names[0], line = `[${done}/${total}] ${name.length > 90 ? name.slice(0, 89) + '…' : name}: ${secs(r.ms)}`;
        if (!r.ok) {
          if (!j.retry) { j.retry = true; retry.push(j); done -= names.length; console.log(line + ' failed, tried again alone at the end (it may have run out of memory beside the others)'); continue; }
          failed.push(name); console.log(line + ' FAILED\n' + r.log.split('\n').filter(l => l.trim()).slice(-12).map(l => '    ' + l).join('\n')); continue; }
        if (j.test) T.tests[j.test] = { key: testKey(K, j.test, r.r.comps), files: r.r.files, comps: r.r.comps, ms: r.ms };
        else {
          if (!T.boot || T.boot.join() !== r.r.boot.join()) { // start-up runs something else now: every check's tags are measured against it
            if (T.boot) console.log('tags: start-up runs different components now, so every check is traced again');
            T.boot = r.r.boot; for (const t of titles) if (T.checks[t]) T.checks[t].key = null;
          }
          names.forEach(t => { store(t, r); T.checks[t].used = j.chain ? 'in order' : seedKey(j.seed); }); // keys once the round is in
          if (j.chain) chainFrom = { first: j.chain[0], seed: seedKey(j.seed) };
        }
        console.log(line); save();
      }
    };
    const retry = []; let chainFrom = null;
    await Promise.all(Array.from({ length: n }, worker));
    if (retry.length) { queue.push(...retry); await worker(); } // one at a time
    // a chain entry traced from a seed that has since changed (an entry before it reached or left something else) stays out
    // of date for the next round; one traced in order with those before it matches by construction
    const chainOk = !chainFrom || chainFrom.seed === seedKey(seedOf(T, chain, chainFrom.first)); // the chain started from what is there now
    for (const t of titles) { const e = T.checks[t]; if (!e || e.used === undefined) continue;
      e.key = chain.includes(t) && (e.used === 'in order' ? !chainOk : e.used !== seedKey(seedOf(T, chain, t))) ? null : keyFor(K, T, chain, t, e.tags); delete e.used; }
    save();
    if (failed.length) break;
    todo = stale(T, K); total = done + todo.checks.length + todo.tests.length;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`tags: wrote tests/tags.json, ${done} traced in ${secs(Date.now() - t0)}`);
  if (failed.length) { console.error('tags: ' + failed.length + ' failed (fix them and run again; only what is still out of date is traced): ' + failed.slice(0, 5).join('; ')); return false; }
  // the proved/reached marks, from the whole map (every check passed when traced)
  if (titles.every(t => T.checks[t])) {
    const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'features.json'), 'utf8')), covered = new Set(), reached = new Set();
    for (const e of Object.values(T.checks)) { e.covers.forEach(c => (e.reach ? reached : covered).add(c)); [...T.boot, ...e.tags].forEach(c => reached.add('c:' + c)); }
    const { marks } = require('../tests/features.js'), M = marks(cat, covered, reached);
    if (M.unknown.length) { console.error('tags: checks name entries the catalog lacks: ' + M.unknown.slice(0, 8).join(', ')); return false; }
    const before = fs.readFileSync(path.join(ROOT, 'features.json'), 'utf8'); M.put(); const after = require('./inventory.js').stringify(cat);
    if (after !== before) { fs.writeFileSync(path.join(ROOT, 'features.json'), after); console.log('tags: features.json marks updated'); }
  }
  return true;
}

// npm test: a map that is wrong in shape fails; one that is only out of date by key says so and passes, since retracing can
// take a while (every check after a start-up change) and the device threads that commit can't run that long. --strict
// (the end of npm run test:regression) fails on that too, so a stale map can't go unseen past a deploy.
function check({ dry, strict } = {}) {
  const T = read(); if (!T) { console.error('tags: tests/tags.json is missing or from before keys: npm run test:tags'); process.exit(1); }
  const K = require('./keys.js').sources({ tests: TESTS });
  const bad = [], have = new Set(srcScripts()), all = K.list.map(c => c.title), { comps, byFile } = compIndex();
  for (const t of TESTS) if (!T.tests[t]) bad.push('no tags for ' + t);
  for (const t of all) if (!T.checks[t]) bad.push('no tags for the check "' + t + '"');
  for (const t of Object.keys(T.checks)) if (!all.includes(t)) bad.push('tags for a check that is gone: "' + t + '"');
  const s = stale(T, K), out = s.checks.filter(t => T.checks[t]).length + s.tests.filter(t => T.tests[t]).length;
  if (dry) { console.log(`tags: --write would trace ${s.checks.length} feature checks and ${s.tests.length} test files (about ${secs(guess(T, s, jobs(), chainOf(K)))} with ${jobs()} at once)`); [...s.tests, ...s.checks].slice(0, 30).forEach(x => console.log('  ' + x)); if (s.checks.length + s.tests.length > 30) console.log('  …'); return; }
  const late = [];
  if (out) (strict ? bad : late).push(`${out} entr${out === 1 ? 'y is' : 'ies are'} out of date (code it ran, or its own test code, changed since it was traced): ` + [...s.tests, ...s.checks].filter(t => T.checks[t] || T.tests[t]).slice(0, 3).map(t => '"' + (t.length > 70 ? t.slice(0, 69) + '…' : t) + '"').join(', ') + (out > 3 ? ' …' : ''));
  const tagged = [...T.boot, ...Object.values(T.checks).flatMap(e => e.tags)];
  const gone = new Set(tagged.filter(c => !comps[c]));
  if (gone.size) bad.push('tags name components that are gone: ' + [...gone].slice(0, 8).join(', ') + (gone.size > 8 ? ' …' : ''));
  const used = new Set([...Object.values(T.tests).flatMap(e => e.files), ...tagged.filter(c => comps[c]).map(c => comps[c].file)]);
  for (const f of used) if (!have.has(f)) bad.push('tags name ' + f + ', which is no longer in src/files.txt');
  // a file with no function of its own (only start-up statements and tables) runs on every page
  for (const f of have) if (!used.has(f) && (byFile[f] || []).some(e => /function|=>/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))) (out && !strict ? late : bad).push(f + ' is reached by no tagged test' + (out && !strict ? ' yet' : ''));
  if (bad.length) {
    const n = s.checks.length + s.tests.length;
    console.error(`tags: tests/tags.json is out of step. npm run test:tags traces just what is out of date: ${s.checks.length} feature checks and ${s.tests.length} test files, about ${secs(guess(T, s, jobs(), chainOf(K)))} (npm run test:changed does it too, as it tests the change):`);
    bad.slice(0, 20).forEach(b => console.error('  ' + b)); if (bad.length > 20) console.error('  … and ' + (bad.length - 20) + ' more');
    if (!n) console.error('  (nothing is out of date by key: a src file no test reaches needs a check that runs it)');
    process.exit(1);
  }
  if (late.length) {
    console.log(`tags: WARNING the coverage map is out of date: ${s.checks.length} feature checks and ${s.tests.length} test files to retrace, about ${secs(guess(T, s, jobs(), chainOf(K)))} (npm run test:tags, or npm run test:changed, which tests the change too). It still passes here; npm run test:regression fails on it.`);
    late.slice(0, 5).forEach(b => console.log('  ' + b)); return;
  }
  console.log('tags: every check and test file is tagged and up to date, every src script is reached by one');
}

if (require.main === module) {
  const i = process.argv.indexOf('--write');
  if (i > 0) write(process.argv[i + 1]).then(ok => process.exit(ok ? 0 : 1));
  else check({ dry: process.argv.includes('--dry'), strict: process.argv.includes('--strict') });
}
module.exports = { SMOKE, REGRESSION, TESTS, NODE_ARGS, read, srcScripts, compIndex, stale, write, jobs, guess, secs, chainOf };
