// Fingerprints for tests/tags.json (tools/tags.js): what a check's or test file's trace depends on, hashed, so a trace is
// redone only when something it depends on has changed, and npm test can tell a stale map from a fresh one in seconds.
// A trace runs one check alone in a pinned page (tests/env.js), so what it runs is fixed by:
//   global   the harness and the page around the code: package.json's dependencies, tests/env.js, tests/cover.js, tools/build.js,
//            src/page.html, and src/js outside every component (start-up statements, the wrappers),
//            plus the tables start-up code reads. A change here changes every key.
//   app      the source of every component the trace ran (start-up's boot set and the check's own tags), and of every table
//            or value one of them reads (the inventory's callers, followed through tables that read tables). The CSS too,
//            when one of them asks the page for computed styles.
//   test     the check's own code: the top-level statement of tests/features.js that defines it, every top-level
//            declaration it names (followed through what those name), the statements that change one (SCREENS.push…)
//            and main(); for a check that needs others first (opt.needs), theirs too. A regression file: its whole text.
//   fixtures each tests/fixtures file whose name (without extension) appears in that test code.
// Comments are left out everywhere, so rewording one changes nothing. Keys are sha1, cut to 16 hex digits.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const acorn = require('acorn');
const { files } = require('./build.js');
const ROOT = path.join(__dirname, '..');
const VERSION = 2; // bump to re-trace everything after changing how traces are taken
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
const blank = (text, from, to, comments) => { // text[from, to) with its comments taken out
  let out = '', at = from;
  for (const c of comments) { if (c.end <= from || c.start >= to) continue; out += text.slice(at, Math.max(at, c.start)); at = Math.max(at, c.end); }
  return out + text.slice(at, to);
};
function walk(n, fn) { if (!n || typeof n.type !== 'string') return; fn(n); for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => walk(c, fn)); else if (v && typeof v.type === 'string') walk(v, fn); } }
const declNames = st => st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration' ? [st.id.name]
  : st.type === 'VariableDeclaration' ? st.declarations.flatMap(d => { const o = []; walk(d.id, n => { if (n.type === 'Identifier') o.push(n.name); }); return o; }) : [];

// the checks of tests/features.js: title, the line its S.check call is on, the checks it needs first
const listChecks = () => { const r = spawnSync(process.execPath, ['tests/features.js', '--list=full'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error('keys: tests/features.js --list=full failed: ' + r.stderr); return JSON.parse(r.stdout); };

// each check's test code (see above), by title
function checkCode(list) {
  const text = rd('tests/features.js'), comments = [];
  const ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true, locations: true, onComment: comments });
  const top = new Set(), S = ast.body.map(st => {
    const decl = declNames(st), refs = new Set(), muts = new Set(); let check = false;
    const root = e => { while (e && e.type === 'MemberExpression') e = e.object; return e && e.type === 'Identifier' ? e.name : null; };
    walk(st, n => { if (n.type === 'Identifier') refs.add(n.name);
      const m = n.type === 'CallExpression' && n.callee.type === 'MemberExpression' ? root(n.callee.object) : n.type === 'AssignmentExpression' ? root(n.left) : n.type === 'UpdateExpression' ? root(n.argument) : null; if (m) muts.add(m);
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'S' && n.callee.property.name === 'check') check = true; });
    decl.forEach(x => top.add(x));
    return { st, decl, refs, muts, check, text: blank(text, st.start, st.end, comments), main: decl.includes('main') || (st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' && st.expression.callee.name === 'main') };
  });
  const closure = i => {
    const inn = new Set([i, ...S.map((s, j) => s.main ? j : -1).filter(j => j >= 0)]), names = new Set();
    for (let grew = true; grew;) {
      grew = false; for (const j of inn) for (const r of S[j].refs) if (top.has(r)) names.add(r);
      S.forEach((s, j) => { if (inn.has(j)) return;
        if (s.decl.length ? s.decl.some(d => names.has(d)) : !s.check && [...s.muts].some(r => names.has(r))) { inn.add(j); grew = true; } });
    }
    return [...inn].sort((a, b) => a - b).map(j => S[j].text).join('\n');
  };
  const at = line => S.findIndex(s => s.st.loc.start.line <= line && s.st.loc.end.line >= line), memo = {}, out = {};
  for (const c of list) { const i = at(c.line); if (i < 0) throw new Error('keys: no statement of tests/features.js holds line ' + c.line + ' ("' + c.title + '")'); out[c.title] = memo[i] || (memo[i] = closure(i)); }
  return out;
}

// everything a key is made of, read once
function sources({ tests = [] } = {}) {
  const { extract } = require('./inventory.js'), x = extract(), src = x.src, cm = x.comments;
  const comp = {}, uses = {}, cssUsers = new Set(), spans = [], pos = {};
  for (const c of Object.values(x.comps)) {
    if (!c.node) continue; const t = blank(src, c.node.start, c.node.end, cm); comp[c.name] = h(c.kind + ' ' + t); pos[c.name] = c.node.start; spans.push([c.node.start, c.node.end]);
    if (/getComputedStyle/.test(t)) cssUsers.add(c.name);
    if (c.kind !== 'fn' && c.kind !== 'class') for (const u of new Set(c.callers)) (uses[u] = uses[u] || []).push(c.name);
  }
  spans.sort((a, b) => a[0] - b[0]); let loose = '', at = 0;
  for (const [a, b] of spans) { if (a > at) loose += blank(src, at, a, cm); at = Math.max(at, b); } loose += blank(src, at, src.length, cm);
  // a declaration whose every value is a component (hashed as one already) leaves only its name here: new ones don't change every key
  loose = loose.replace(/\b(?:const|let|var)\s+[\w$]+\s*=\s*(?:,\s*[\w$]+\s*=\s*)*;/g, '');
  const startTables = (uses['(start-up)'] || []).sort().map(n => n + ':' + comp[n]).join(',');
  const f = files(), css = h(f.filter(n => n.endsWith('.css')).map(n => rd('src/' + n)).join('\n'));
  const pk = JSON.parse(rd('package.json')), deps = JSON.stringify([pk.dependencies, pk.devDependencies]); // its scripts don't change a trace
  const global = h([VERSION, deps, ...['tests/env.js', 'tests/cover.js', 'tools/build.js', 'src/page.html'].map(n => fs.existsSync(path.join(ROOT, n)) ? rd(n) : ''), loose, startTables].join('\n\u0000'));
  const fixtures = fs.readdirSync(path.join(ROOT, 'tests', 'fixtures')).filter(n => n !== 'README.md').map(n => ({ stem: n.replace(/\.[^.]+$/, ''), name: n, hash: h(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n)).toString('base64')) }));
  const list = listChecks(), code = checkCode(list), checks = {};
  for (const c of list) checks[c.title] = { code: code[c.title], needs: c.needs || [] };
  const testCode = {}; for (const t of tests) testCode[t] = rd(t);
  return { comp, pos, uses, cssUsers, css, global, fixtures, checks, list, testCode };
}

// the components a trace depends on: what it ran, and the tables and values those read
function deps(S, ran) {
  const out = new Set(ran), todo = [...out];
  while (todo.length) for (const k of S.uses[todo.pop()] || []) if (!out.has(k)) { out.add(k); todo.push(k); }
  return [...out].sort();
}
const fixFor = (S, code) => S.fixtures.filter(x => code.includes(x.stem)).map(x => x.name + ':' + x.hash);
// the order those components come in the built page (files.txt's join order), so a reorder that could change what runs first
// counts, while a new file or a move elsewhere in the page does not
const order = (S, d) => d.filter(n => n in S.pos).sort((a, b) => S.pos[a] - S.pos[b]).join(',');
const appPart = (S, ran) => { const d = deps(S, ran); return [d.map(n => n + ':' + (S.comp[n] || 'gone')).join(','), 'order:' + order(S, d), d.some(n => S.cssUsers.has(n)) ? 'css:' + S.css : '']; };

// a check's key, from what its trace ran (boot and its tags); a regression file's, from the components it ran
function checkKey(S, title, ran) {
  const c = S.checks[title]; if (!c) return null;
  const code = [c.code, ...c.needs.map(n => (S.checks[n] || {}).code || 'gone:' + n)].join('\n\u0001');
  return h([S.global, 'check', title, h(code), ...appPart(S, ran), ...fixFor(S, code)].join('\n'));
}
function testKey(S, file, ran) {
  const code = S.testCode[file]; if (code == null) return null;
  return h([S.global, 'test', file, h(code), ...appPart(S, ran), ...fixFor(S, code)].join('\n'));
}

module.exports = { VERSION, sources, checkKey, testKey, deps, listChecks };
