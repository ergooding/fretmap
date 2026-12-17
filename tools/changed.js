#!/usr/bin/env node
// Run the fewest tests that cover a change: npm run test:changed
//   node tools/changed.js              what changed since the last commit (staged, unstaged and new files)
//   node tools/changed.js --base main  what changed since main (commits too)
//   node tools/changed.js --dry        say what would run, and why, without running it
// Tiers. Smoke (npm test's quick files) always runs. Affected: the feature checks that ran a changed component (tests/tags.json,
// from coverage; the diff's lines say which components changed) and the regression files that ran a changed file. Wider: a
// change to start-up code (a component every page runs, top-level statements) or to a shared file (WIDE) runs every feature
// check, and says when the full suite is worth running. Full: npm run test:regression.
// Out of date: every check and test file whose key no longer matches (tools/keys.js; the same test npm test makes) is
// traced again (tools/tags.js --write), which runs it, so the map is fresh when this passes. --no-tags: don't trace, run
// those plainly (the map stays out of date and npm test says so).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync, execSync } = require('child_process');
const { SMOKE, REGRESSION, TESTS, NODE_ARGS, read, compIndex, stale, write, jobs, guess, secs, chainOf } = require('./tags.js');
const ROOT = path.join(__dirname, '..');
// shared by everything: the page, the join order, the wrapper's ends, the build and the test page
const WIDE = [/^src\/page\.html$/, /^src\/files\.txt$/, /^src\/js\/(start|boot)\.js$/, /^tools\/build\.js$/, /^tests\/env\.js$/, /^package(-lock)?\.json$/];

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const git = c => execSync('git ' + c, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const lines = c => git(c).split('\n').map(s => s.trim()).filter(Boolean);
const base = arg('--base') || 'HEAD';
const fresh = new Set(lines('ls-files --others --exclude-standard -- src tests tools'));
const changed = [...new Set([...lines('diff --name-only ' + base), ...fresh])].filter(f => f !== 'index.html'); // index.html is built from src/

const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'features.json'), 'utf8'));
const T = read(), why = [], checks = new Set(), files = new Set();
let all = !T, full = false;
if (!T) why.push('tests/tags.json is missing, so every feature check runs (npm run test:tags makes it)');
const K = require('./keys.js').sources({ tests: TESTS }), old = stale(T, K), retag = !process.argv.includes('--no-tags');
const titlesNow = K.list.map(c => c.title), tagsOf = t => T && T.checks[t] ? T.checks[t].tags : [];
const idx = T ? compIndex() : null, boot = new Set(T ? T.boot : []);
const hunks = f => { // the changed line ranges in the file as it is now
  if (fresh.has(f)) return [[1, 1e9]];
  const out = []; for (const m of git('diff -U0 ' + base + ' -- "' + f + '"').matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) { const a = +m[1], n = m[2] == null ? 1 : +m[2]; out.push([a, a + Math.max(n, 1) - 1]); }
  return out;
};
for (const f of changed) {
  if (/^src\/css\//.test(f)) { why.push(f + ': CSS. The tests can\'t see layout: look at it in a browser, desktop and phone'); continue; }
  if (WIDE.some(r => r.test(f))) { all = true; full = true; why.push(f + ': shared by everything, so every feature check runs'); continue; }
  if (/^src\/.*\.js$/.test(f) && T) {
    const E = idx.byFile[f] || [], hit = new Set(); let loose = false;
    for (const [a, b] of hunks(f)) { const in_ = E.filter(e => e.from <= b && e.to >= a); in_.forEach(e => hit.add(e.name)); if (!in_.length) loose = true; }
    for (const c of [...hit]) { const K = CAT.components[c]; if (K && K.kind !== 'fn') (K.callers || []).forEach(x => x === '(start-up)' ? hit.add('(start-up)') : hit.add(x)); } // a table or value: what uses it
    const atStart = [...hit].filter(c => boot.has(c) || c === '(start-up)');
    if (loose) { all = true; why.push(f + ': lines outside any function or table (start-up code), so every feature check runs'); }
    else if (atStart.length) { all = true; why.push(f + ': ' + atStart.slice(0, 4).join(', ') + (atStart.length > 4 ? ' …' : '') + ' run' + (atStart.length === 1 ? 's' : '') + ' at start-up on every page, so every feature check runs'); }
    const reach = Object.entries(T.checks).filter(([, e]) => e.tags.some(c => hit.has(c))).map(([t]) => t);
    reach.forEach(t => checks.add(t));
    const none = [...hit].filter(c => !boot.has(c) && !Object.values(T.checks).some(e => e.tags.includes(c)));
    if (none.length) why.push(f + ': no feature check runs ' + none.slice(0, 4).join(', ') + (none.length > 4 ? ' …' : '') + (all ? '' : ' (smoke and the regression files still do)'));
    if (hit.size && !loose && !atStart.length) why.push(f + ': ' + [...hit].slice(0, 4).join(', ') + (hit.size > 4 ? ' …' : '') + ' → ' + reach.length + ' check' + (reach.length === 1 ? '' : 's'));
    for (const [t, e] of Object.entries(T.tests)) if (REGRESSION.includes(t) && e.files.includes(f)) files.add(t);
  }
  if (/^tests\/[^/]+\.js$/.test(f)) { if (f === 'tests/features.js') { why.push(f + ': its checks whose own code changed are out of date (by key, below)'); continue; } if (REGRESSION.includes(f)) files.add(f); why.push(f + ': the test itself changed'); }
  if (/^tests\/fixtures\//.test(f)) {
    const stem = path.basename(f).replace(/\.[^.]+$/, '');
    for (const t of REGRESSION) if (fs.readFileSync(path.join(ROOT, t), 'utf8').includes(stem)) files.add(t); // features.js: the checks that name it are out of date by key
    why.push(f + ': a fixture, so the tests that read it run');
  }
}
if (!changed.length) why.push('nothing changed since ' + (base === 'HEAD' ? 'the last commit' : base));
if (all) titlesNow.forEach(t => checks.add(t));
// out of date in the map: traced again (which runs them), so they are not run twice
const tr = retag ? old : { checks: [], tests: [] };
if (old.checks.length + old.tests.length) why.push(`out of date in tests/tags.json: ${old.checks.length} feature checks, ${old.tests.length} test files (` + (retag ? 'traced again, which runs them' : 'run plainly, --no-tags') + ')');
if (!retag) { old.checks.forEach(t => checks.add(t)); old.tests.forEach(t => REGRESSION.includes(t) && files.add(t)); }
tr.checks.forEach(t => checks.delete(t)); tr.tests.forEach(t => files.delete(t));
const runChecks = [...checks].filter(t => titlesNow.includes(t)), ms = t => T && T.checks[t] ? T.checks[t].ms : 30000;
const est = guess(T, tr, jobs(), chainOf(K)) + runChecks.reduce((a, t) => a + ms(t), 0) / 1.15 + [...files].reduce((a, t) => a + (T && T.tests[t] ? T.tests[t].ms : 0), 0);
console.log('changed: ' + (changed.length ? changed.join(', ') : 'nothing'));
why.forEach(w => console.log('  ' + w));
console.log('runs: the smoke files (always)' + (tr.checks.length + tr.tests.length ? `, traces ${tr.checks.length} feature checks and ${tr.tests.length} test files` : '') + (runChecks.length ? (runChecks.length === titlesNow.length ? ', every feature check' : `, ${runChecks.length} of ${titlesNow.length} feature checks`) : '') + (files.size ? ', ' + [...files].join(', ') : '') + (est > 30000 ? ` (about ${secs(est)} more)` : ''));
if (full) console.log('  a shared file changed: run npm run test:regression too before pushing');
if (process.argv.includes('--dry')) process.exit(0);

(async () => {
  const run = (args, env) => spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...env } }).status === 0;
  let ok = run(['tools/build.js', '--check']) && run(['tools/inventory.js']);
  for (const t of SMOKE) if (ok && !tr.tests.includes(t)) ok = run([t]);
  if (ok && tr.checks.length + tr.tests.length) ok = await write(null); // traces exactly what is out of date
  if (ok && runChecks.length) {
    let env = {};
    if (runChecks.length < titlesNow.length) { const f = path.join(os.tmpdir(), 'fretmap-checks-' + process.pid + '.json'); fs.writeFileSync(f, JSON.stringify(runChecks)); env = { CHECKS: f }; }
    ok = run(['tests/features.js'], env);
  }
  for (const t of REGRESSION) if (ok && files.has(t)) ok = run([...(NODE_ARGS[t] || []), t]);
  if (ok && retag) ok = run(['tools/tags.js']); // the map is fresh
  console.log(ok ? 'test:changed: passed' : 'test:changed: FAILED');
  process.exit(ok ? 0 : 1);
})();
