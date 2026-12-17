#!/usr/bin/env node
// The feature inventory, extracted from the code (plan: https://claude.ai/artifact/GzjYZqjfEbzfmF71mvNdr9).
//   node tools/inventory.js            check: fails if the code has a component, action, saved setting, storage key,
//                                      tab, builder row kind or tutor tool that features.json lacks, or the other way
//   node tools/inventory.js --write    refresh features.json from the code, keeping every hand-written field
//   node tools/inventory.js --report   parts and how they call each other, actions nobody handles, and so on
//   node tools/inventory.js --who name the component's part, what it calls, reads and writes, and who calls it
// Layer 1, components: every top-level function and value in src/js, with what it calls, reads, assigns, its
// effects (dom, storage, net, audio, clock, random) and its callers. Part = the section header it sits under.
// Layer 2, parameters: every top-level constant whose value is a plain literal table, with its keys or ids.
// Layer 3, surfaces: data-* actions (emitted in markup and handled in code), saved.* settings, storage keys,
// keyboard handlers, event listeners, start-up statements, tabs, builder row kinds, tutor tools.
'use strict';
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const { files } = require('./build.js');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const CAT = path.join(ROOT, 'features.json');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n');

// data-* attributes whose values are actions a player can trigger (the others carry data: data-i, data-v, data-tip...)
const ACTION_ATTRS = ['act', 'sa', 'tu', 'mode', 'fm', 'jm', 'set', 'sf', 'cp', 'cb', 'gl', 'lp', 'sg', 'how'];
// data-tm and data-fold are markers handled by their presence; folds are catalogued apart (surfaces.folds)

// ---- walking the tree
function walk(node, fn, parent) {
  if (!node || typeof node.type !== 'string') return;
  if (fn(node, parent) === false) return;
  for (const k in node) {
    if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue;
    const v = node[k];
    if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, fn, node));
    else if (v && typeof v.type === 'string') walk(v, fn, node);
  }
}
const isFn = n => n && /^(FunctionExpression|ArrowFunctionExpression|FunctionDeclaration)$/.test(n.type);
function patNames(p, out) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => patNames(q.type === 'RestElement' ? q.argument : q.value, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach(q => patNames(q, out));
  else if (p.type === 'RestElement') patNames(p.argument, out);
  else if (p.type === 'AssignmentPattern') patNames(p.left, out);
  return out;
}
// Names declared anywhere inside a function (params, var/let/const, inner functions, catch params): treated as local.
function locals(fnNode) {
  const s = new Set();
  walk(fnNode, n => {
    if (isFn(n)) { n.params.forEach(p => patNames(p, []).forEach(x => s.add(x))); if (n !== fnNode && n.id) s.add(n.id.name); }
    else if (n.type === 'VariableDeclarator') patNames(n.id, []).forEach(x => s.add(x));
    else if (n.type === 'CatchClause' && n.param) patNames(n.param, []).forEach(x => s.add(x));
    else if (n.type === 'ClassDeclaration' && n.id) s.add(n.id.name);
  });
  return s;
}
// Static value of a literal expression, or undefined.
function lit(n) {
  if (!n) return undefined;
  switch (n.type) {
    case 'Literal': return n.regex ? undefined : n.value;
    case 'TemplateLiteral': return n.expressions.length ? undefined : n.quasis[0].value.cooked;
    case 'UnaryExpression': { const v = lit(n.argument); return n.operator === '-' && typeof v === 'number' ? -v : undefined; }
    case 'ArrayExpression': { const a = []; for (const e of n.elements) { const v = lit(e); if (v === undefined) return undefined; a.push(v); } return a; }
    case 'ObjectExpression': {
      const o = {};
      for (const p of n.properties) {
        if (p.type !== 'Property' || p.computed) return undefined;
        const k = p.key.type === 'Identifier' ? p.key.name : p.key.value; const v = lit(p.value);
        if (v === undefined) return undefined; o[k] = v;
      }
      return o;
    }
  }
  return undefined;
}
const strOf = n => n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : undefined;

// ---- extraction
function extract() {
  const js = files().filter(f => f.endsWith('.js'));
  const page = read('page.html');
  const srcText = js.map(read).join('');
  const comments = [];
  const ast = acorn.parse(srcText, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, onComment: comments });
  // the wrapper: (function(){ ... })();
  const top = ast.body.length === 1 && ast.body[0].type === 'ExpressionStatement' && ast.body[0].expression.callee;
  if (!top || !isFn(top)) throw new Error('src/js no longer has its one (function(){ ... })() wrapper');
  // a self-contained library inside the wrapper, (function(root){ ... root.x=x; })(window) (the Guitar Pro reader): its
  // functions are components like the rest (the outer code calls them through window)
  const lib = st => st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' && isFn(st.expression.callee) && st.expression.callee.params.length && st.expression.callee.body.type === 'BlockStatement';
  const body = top.body.body.flatMap(st => lib(st) ? st.expression.callee.body.body : [st]);

  // sections: "// ---------- name ----------" (major) and "// ---- name" (sub)
  const heads = comments.filter(c => c.type === 'Line' && /^ -{4,} /.test(c.value)).map(c => {
    const major = /^ -{10}/.test(c.value);
    // the header's own words, without its dates, mockup links and notes in brackets or after a colon
    const name = c.value.replace(/^ -+ /, '').replace(/ -+\s*$/, '').replace(/ \(.*$/, '').replace(/[:.] .*$/, '').replace(/[,:.]$/, '').trim();
    return { at: c.start, major, name };
  });
  let maj = '(start)';
  heads.forEach(h => { if (h.major) maj = h.name; h.part = h.major ? h.name : maj + ' › ' + h.name; });
  const partAt = pos => { let p = '(start)'; for (const h of heads) { if (h.at > pos) break; p = h.part; } return p; };

  // components
  const comps = {}, startup = [], listeners = [], keyboard = [];
  const topNames = new Set();
  for (const s of body) {
    if (s.type === 'FunctionDeclaration') topNames.add(s.id.name);
    else if (s.type === 'VariableDeclaration') s.declarations.forEach(d => patNames(d.id, []).forEach(x => topNames.add(x)));
    else if (s.type === 'ClassDeclaration') topNames.add(s.id.name);
  }
  const addComp = (name, kind, node, pos, decl) => {
    comps[name] = { name, kind, part: partAt(pos), node, decl };
  };
  for (const s of body) {
    if (s.type === 'FunctionDeclaration') addComp(s.id.name, 'fn', s, s.start);
    else if (s.type === 'ClassDeclaration') addComp(s.id.name, 'class', s, s.start);
    else if (s.type === 'VariableDeclaration') {
      for (const d of s.declarations) {
        const names = patNames(d.id, []);
        const kind = isFn(d.init) ? 'fn' : s.kind === 'const' ? 'const' : 'state';
        names.forEach(n => addComp(n, kind, d.init || d, d.start, s.kind));
      }
    } else startup.push(s);
  }
  const fnNames = new Set(Object.keys(comps).filter(n => comps[n].kind === 'fn' || comps[n].kind === 'class'));
  const FX = { document: 'dom', window: 'dom', localStorage: 'storage', sessionStorage: 'storage', indexedDB: 'storage', caches: 'storage',
    fetch: 'net', XMLHttpRequest: 'net', AudioContext: 'audio', webkitAudioContext: 'audio', AudioWorkletNode: 'audio', OfflineAudioContext: 'audio',
    setTimeout: 'clock', setInterval: 'clock', requestAnimationFrame: 'clock', performance: 'clock', navigator: 'device', Worker: 'worker' };

  // refs of any node, as seen from inside a component (locals excluded)
  function refsOf(node, own) {
    const loc = node && (isFn(node) ? locals(node) : new Set());
    const calls = new Set(), reads = new Set(), writes = new Set(), fx = new Set();
    walk(node, (n, p) => {
      if (n.type === 'Identifier') {
        if (p && p.type === 'MemberExpression' && p.property === n && !p.computed) return;
        if (p && p.type === 'Property' && p.key === n && !p.computed && !p.shorthand) return;
        if (p && (p.type === 'LabeledStatement' || p.type === 'BreakStatement' || p.type === 'ContinueStatement')) return;
        if (loc.has(n.name)) return;
        if (topNames.has(n.name)) { if (n.name !== own) (fnNames.has(n.name) ? calls : reads).add(n.name); }
        else if (FX[n.name]) fx.add(FX[n.name]);
        else if (n.name === 'Date' && p && p.type === 'MemberExpression' && p.property.name === 'now') fx.add('clock');
        return;
      }
      if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === 'Math' && n.property.name === 'random') fx.add('random');
      if (n.type === 'NewExpression' && n.callee.type === 'Identifier' && n.callee.name === 'Date' && !n.arguments.length) fx.add('clock');
      if (n.type === 'AssignmentExpression' || n.type === 'UpdateExpression') {
        let t = n.type === 'AssignmentExpression' ? n.left : n.argument, prop = null;
        while (t.type === 'MemberExpression') { prop = !t.computed ? t.property.name : (strOf(t.property) ?? '[]'); if (t.object.type !== 'MemberExpression') { t = t.object; break; } t = t.object; }
        if (t.type === 'Identifier' && topNames.has(t.name) && !loc.has(t.name)) writes.add(prop && comps[t.name] && comps[t.name].kind !== 'fn' && t !== (n.left || n.argument) ? t.name + '.' + prop : t.name);
        if (t.type === 'MemberExpression' || (t.type === 'Identifier' && t.name === 'document')) fx.add('dom');
      }
    });
    return { calls, reads, writes, fx };
  }
  for (const c of Object.values(comps)) {
    const r = refsOf(c.node, c.name);
    c.calls = [...r.calls].sort(); c.reads = [...r.reads].sort(); c.writes = [...r.writes].sort(); c.fx = [...r.fx].sort();
  }
  // writes made from inside functions to top-level objects: count them for the target too (who changes this state)
  for (const c of Object.values(comps)) c.callers = [];
  for (const c of Object.values(comps)) for (const t of [...c.calls, ...c.reads]) if (comps[t]) comps[t].callers.push(c.name);
  // start-up statements: their refs count as callers named "(start-up)"
  const startRefs = [];
  for (const s of startup) {
    const r = refsOf(s, null);
    for (const t of [...r.calls, ...r.reads]) if (comps[t] && !comps[t].callers.includes('(start-up)')) comps[t].callers.push('(start-up)');
    startRefs.push({ s, r });
  }

  // the component a position sits in
  const compSpans = Object.values(comps).map(c => [c.node.start, c.node.end, c.name]).sort((a, b) => a[0] - b[0]);
  const ownerAt = pos => { let o = '(start-up)'; for (const [a, b, n] of compSpans) { if (a > pos) break; if (pos < b) o = n; } return o; };

  // ---- surfaces
  const attrs = {};   // attr -> value -> {emit:Set, handle:Set, select:Set}
  const slot = (a, v) => ((attrs[a] = attrs[a] || {})[v] = attrs[a][v] || { emit: new Set(), handle: new Set(), select: new Set() });
  const scanMarkup = (text, who) => {
    for (const m of text.matchAll(/data-([a-z][a-z0-9-]*)=(["'])([^"'$<>]*)(\$\{)?/g)) {
      if (m[4]) slot(m[1], '(built at run time)').emit.add(who + (m[3] ? ': ' + m[3] + '…' : ''));
      else slot(m[1], m[3]).emit.add(who);
    }
    for (const m of text.matchAll(/\[data-([a-z][a-z0-9-]*)=["']?([^"'\]$]+)["']?\]/g)) slot(m[1], m[2]).select.add(who);
  };
  scanMarkup(page, '(page.html)');
  walk(ast, n => {
    if (n.type === 'Literal' && typeof n.value === 'string') scanMarkup(n.value, ownerAt(n.start));
    else if (n.type === 'TemplateLiteral') scanMarkup(n.quasis.map(q => q.value.raw).join('${'), ownerAt(n.start));
  });
  // dataset.x = 'v' and setAttribute('data-x','v') emit too
  walk(ast, n => {
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'MemberExpression' && n.left.object.property.name === 'dataset' && strOf(n.right) !== undefined)
      slot(n.left.property.name, strOf(n.right)).emit.add(ownerAt(n.start));
  });
  // handled: comparisons with el.dataset.x, or with a name bound to it (const act=b.dataset.act; gpAct(b.dataset.act) binds gpAct's 1st param)
  const dsAttr = n => n && n.type === 'MemberExpression' && !n.computed && n.object.type === 'MemberExpression' && !n.object.computed && n.object.property.name === 'dataset' ? n.property.name : null;
  const paramBind = {}; // fn name -> {param index: attr}
  const unwrap = n => n && (n.type === 'LogicalExpression' ? unwrap(n.right) : n.type === 'ConditionalExpression' ? unwrap(n.consequent) || unwrap(n.alternate) : n);
  // one pass over a component or start-up statement: bind names, record comparisons, pass bindings on to callees
  function scanHandlers(node, who, fnNode, rec) {
    const bound = {};
    if (fnNode && paramBind[who]) for (const [i, at] of Object.entries(paramBind[who])) { const p = fnNode.params[i]; if (p && p.type === 'Identifier') bound[p.name] = at; }
    walk(node, n => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') { const at = dsAttr(unwrap(n.init)); if (at) bound[n.id.name] = at; } });
    const attrOf = n => dsAttr(n) || (n && n.type === 'Identifier' && bound[n.name]) || null;
    let grew = false;
    walk(node, n => {
      if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && fnNames.has(n.callee.name))
        n.arguments.forEach((a, i) => { const at = attrOf(a); if (at) { const pb = paramBind[n.callee.name] = paramBind[n.callee.name] || {}; if (pb[i] !== at) { pb[i] = at; grew = true; } } });
      if (!rec) return;
      if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator)) {
        const at = attrOf(n.left) || attrOf(n.right); const v = strOf(n.left) ?? strOf(n.right);
        if (at && v !== undefined) slot(at, v).handle.add(who);
      } else if (n.type === 'SwitchStatement') {
        const at = attrOf(n.discriminant);
        if (at) n.cases.forEach(k => { const v = strOf(k.test); if (v !== undefined) slot(at, v).handle.add(who); });
      } else if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.property.name === 'includes' && n.callee.object.type === 'ArrayExpression') {
        const at = attrOf(n.arguments[0]);
        if (at) n.callee.object.elements.forEach(e => { const v = strOf(e); if (v !== undefined) slot(at, v).handle.add(who); });
      }
    });
    return grew;
  }
  const units = [...Object.values(comps).filter(c => c.node).map(c => [c.node, c.name, isFn(c.node) ? c.node : null]), ...startRefs.map(({ s }) => [s, '(start-up)', null])];
  for (let i = 0; i < 8; i++) if (!units.map(u => scanHandlers(u[0], u[1], u[2], false)).some(Boolean)) break;
  units.forEach(u => scanHandlers(u[0], u[1], u[2], true));
  // a handled value written nowhere as markup may be passed in as data (resultHTML({act:'grade'})): note where it appears
  const seenLit = {};
  walk(ast, (n, p) => { if (n.type === 'Literal' && typeof n.value === 'string' && /^[a-z][a-z0-9]{1,20}$/.test(n.value) && !(p && (p.type === 'BinaryExpression' || p.type === 'SwitchCase'))) (seenLit[n.value] = seenLit[n.value] || new Set()).add(ownerAt(n.start)); });
  for (const a of Object.keys(attrs)) for (const [v, e] of Object.entries(attrs[a])) if (!e.emit.size && e.handle.size && seenLit[v]) seenLit[v].forEach(w => e.emit.add('(as data) ' + w));

  // saved.* settings
  const savedKeys = {};
  walk(ast, (n, p) => {
    if (n.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'saved') {
      const k = n.computed ? strOf(n.property) : n.property.name;
      if (k === undefined) return;
      const who = ownerAt(n.start);
      const w = p && ((p.type === 'AssignmentExpression' && p.left === n) || (p.type === 'UpdateExpression') || (p.type === 'UnaryExpression' && p.operator === 'delete'));
      const e = savedKeys[k] = savedKeys[k] || { read: new Set(), write: new Set() };
      (w ? e.write : e.read).add(who);
    }
  });
  // storage: string constants named like fret-..., and the names indexedDB.open / caches.open get (and idbDo, which opens one)
  const storage = {};
  const constStr = {};
  for (const c of Object.values(comps)) if (c.kind === 'const' && c.node && strOf(c.node) !== undefined) constStr[c.name] = strOf(c.node);
  const argStr = a => strOf(a) ?? (a && a.type === 'Identifier' ? constStr[a.name] : undefined);
  walk(ast, n => {
    if (n.type !== 'CallExpression') return;
    if (n.callee.type === 'Identifier' && n.callee.name === 'idbDo') n = { ...n, callee: { type: 'MemberExpression', object: { type: 'Identifier', name: 'indexedDB' }, property: { name: 'open' } } };
    else if (n.callee.type !== 'MemberExpression') return;
    else if (ownerAt(n.start) === 'idbDo') return; // its own open() takes the name its callers give
    const o = n.callee.object, m = n.callee.property.name;
    const on = o.type === 'Identifier' ? o.name : null;
    let kind = null;
    if ((on === 'localStorage' || on === 'sessionStorage') && /^(get|set|remove)Item$/.test(m)) kind = on;
    else if (on === 'indexedDB' && m === 'open') kind = 'indexedDB';
    else if (on === 'caches' && (m === 'open' || m === 'delete')) kind = 'cache';
    if (!kind) return;
    const v = argStr(n.arguments[0]);
    const k = v === undefined ? '(computed)' : v;
    const e = storage[k] = storage[k] || { kind, const: null, users: new Set() };
    if (n.arguments[0] && n.arguments[0].type === 'Identifier') e.const = n.arguments[0].name;
    e.users.add(ownerAt(n.start));
  });
  // keyboard and other listeners
  const srcOf = n => srcText.slice(n.start, n.end);
  walk(ast, n => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.property.name !== 'addEventListener') return;
    const ev = strOf(n.arguments[0]); if (ev === undefined) return;
    const target = srcOf(n.callee.object).replace(/\s+/g, ' ').slice(0, 60);
    const where = ownerAt(n.start);
    listeners.push({ target, event: ev, where, part: partAt(n.start) });
    if (/^key/.test(ev) && n.arguments[1]) {
      const keys = new Set();
      walk(n.arguments[1], k => {
        if (k.type === 'BinaryExpression' && /^[!=]==?$/.test(k.operator)) {
          const side = [k.left, k.right].find(x => x.type === 'MemberExpression' && !x.computed && /^(key|code)$/.test(x.property.name));
          const v = strOf(k.left) ?? strOf(k.right);
          if (side && v !== undefined) keys.add(v);
        }
        if (k.type === 'CallExpression' && k.callee.type === 'MemberExpression' && k.callee.property.name === 'test' && k.callee.object.regex) {
          const a = k.arguments[0];
          if (a && a.type === 'MemberExpression' && !a.computed && /^(key|code)$/.test(a.property.name)) keys.add('/' + k.callee.object.regex.pattern + '/');
        }
      });
      keyboard.push({ target, event: ev, where, part: partAt(n.start), keys: [...keys].sort() });
    }
  });
  // start-up: top-level statements that are not declarations, in order (listeners are listed apart)
  const startList = startRefs.map(({ s }) => {
    let t = srcOf(s).replace(/\s+/g, ' ');
    if (/^[\w.$\[\]'"()#-]*\.addEventListener\(/.test(t) || /addEventListener\('/.test(t.slice(0, 120))) return null;
    t = t.length > 90 ? t.slice(0, 87) + '…' : t;
    return { part: partAt(s.start), does: t };
  }).filter(Boolean);
  // tutor tools: objects with a name and an input_schema
  const tools = new Set();
  walk(ast, n => {
    if (n.type !== 'ObjectExpression') return;
    const keys = n.properties.filter(p => p.type === 'Property' && !p.computed).map(p => [p.key.name || p.key.value, p.value]);
    const nm = keys.find(k => k[0] === 'name'), sc = keys.find(k => k[0] === 'input_schema');
    if (nm && sc && strOf(nm[1])) tools.add(strOf(nm[1]));
  });
  // folds: the keys of collapsible sections (fold('key', ...), foldAt('key'), data-fold="key"), remembered in saved.fold
  const folds = {};
  walk(ast, n => {
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && /^fold(At)?$/.test(n.callee.name)) {
      const a = n.arguments[0], v = strOf(a) ?? (a && a.type === 'TemplateLiteral' ? a.quasis[0].value.cooked + '…' : '(computed)');
      (folds[v] = folds[v] || new Set()).add(ownerAt(n.start));
    }
  });
  for (const [v, e] of Object.entries(attrs.fold || {})) e.emit.forEach(w => (folds[v] = folds[v] || new Set()).add(w));
  // builder rows: objects {k:'...', name:'...'}
  const rows = {};
  walk(ast, n => {
    if (n.type !== 'ObjectExpression') return;
    const g = k => { const p = n.properties.find(p => p.type === 'Property' && !p.computed && (p.key.name || p.key.value) === k); return p && strOf(p.value); };
    const k = g('k'), nm = g('name');
    if (k !== undefined && nm !== undefined && /^[a-z]+$/.test(k)) (rows[k] = rows[k] || new Set()).add(nm);
  });
  // layer 2: plain literal tables
  const params = {};
  for (const c of Object.values(comps)) {
    if (c.kind !== 'const' || !c.node || c.node.type === 'Literal') continue;
    const v = lit(c.node);
    if (v === undefined || typeof v !== 'object') continue;
    let values;
    if (Array.isArray(v)) {
      if (v.length < 2) continue;
      values = v.map(e => Array.isArray(e) ? e[0] : e && typeof e === 'object' ? (e.id ?? e.k ?? e.name ?? null) : e);
      if (values.some(x => x === null || typeof x === 'object')) values = null;
    } else { values = Object.keys(v); if (values.length < 2) continue; }
    params[c.name] = { part: c.part, size: Array.isArray(v) ? v.length : Object.keys(v).length, values: values ? values.map(x => typeof x === 'string' ? x : JSON.stringify(x)) : null };
  }
  const foldList = {}; for (const k of Object.keys(folds).sort()) foldList[k] = [...folds[k]].sort();
  return { comps, heads, attrs, savedKeys, storage, listeners, keyboard, startList, tools: [...tools].sort(), rows, params, page, folds: foldList, src: srcText, comments }; // src, comments: tools/keys.js
}

// ---- the catalog's shape
function derive(x) {
  const parts = {};
  for (const h of x.heads) if (!parts[h.part]) parts[h.part] = { components: 0, fns: 0, internal: 0, external: 0, uses: {} };
  parts['(start)'] = parts['(start)'] || { components: 0, fns: 0, internal: 0, external: 0, uses: {} };
  const components = {};
  for (const c of Object.values(x.comps).sort((a, b) => a.name.localeCompare(b.name))) {
    components[c.name] = { part: c.part, kind: c.kind, calls: c.calls, reads: c.reads, writes: c.writes, fx: c.fx, callers: [...new Set(c.callers)].sort() };
    const P = parts[c.part]; P.components++; if (c.kind === 'fn') P.fns++;
    for (const t of [...c.calls, ...c.reads]) {
      const tp = x.comps[t].part;
      if (tp === c.part) P.internal++; else { P.external++; P.uses[tp] = (P.uses[tp] || 0) + 1; }
    }
  }
  const actions = {};
  for (const a of Object.keys(x.attrs).sort()) {
    if (!ACTION_ATTRS.includes(a)) continue;
    const vals = {};
    for (const v of Object.keys(x.attrs[a]).sort()) {
      const e = x.attrs[a][v];
      vals[v] = { emit: [...e.emit].sort(), handle: [...e.handle].sort(), select: [...e.select].sort() };
    }
    actions[a] = vals;
  }
  const saved = {};
  for (const k of Object.keys(x.savedKeys).sort()) saved[k] = { read: [...x.savedKeys[k].read].sort(), write: [...x.savedKeys[k].write].sort() };
  const storage = {};
  for (const k of Object.keys(x.storage).sort()) storage[k] = { kind: x.storage[k].kind, const: x.storage[k].const, users: [...x.storage[k].users].sort() };
  const tabs = [...x.page.matchAll(/data-mode="([a-z]+)"/g)].map(m => m[1]);
  const rows = {};
  for (const k of Object.keys(x.rows).sort()) rows[k] = [...x.rows[k]].sort();
  return {
    parts, components, parameters: x.params,
    surfaces: { tabs, actions, saved, storage, folds: x.folds, keyboard: x.keyboard, listeners: x.listeners, startup: x.startList, rows, tools: x.tools },
  };
}

// ---- reading and writing features.json, keeping the hand-written fields
const HAND = { part: ['name', 'summary'], component: ['note', 'check'], action: ['note', 'check'], saved: ['note', 'check'], storage: ['note', 'check'], tool: ['note', 'check'] };
function merge(old, d) {
  const out = { about: old.about || 'The feature inventory. Derived fields come from node tools/inventory.js --write; name, summary, note and check are written by hand and kept. See tools/inventory.js.' };
  const keep = (o, n, fields) => { if (o) for (const f of fields) if (o[f] !== undefined) n[f] = o[f]; return n; };
  out.parts = {};
  for (const [k, v] of Object.entries(d.parts)) out.parts[k] = keep(old.parts && old.parts[k], { ...v }, HAND.part);
  out.components = {};
  for (const [k, v] of Object.entries(d.components)) out.components[k] = keep(old.components && old.components[k], { ...v }, HAND.component);
  out.parameters = {};
  for (const [k, v] of Object.entries(d.parameters)) out.parameters[k] = keep(old.parameters && old.parameters[k], { ...v }, ['note', 'check']);
  const os = old.surfaces || {};
  out.surfaces = { tabs: d.surfaces.tabs, actions: {}, saved: {}, storage: {}, folds: d.surfaces.folds, keyboard: d.surfaces.keyboard, listeners: d.surfaces.listeners, startup: d.surfaces.startup, rows: d.surfaces.rows, tools: {} };
  for (const [a, vals] of Object.entries(d.surfaces.actions)) {
    out.surfaces.actions[a] = {};
    for (const [v, e] of Object.entries(vals)) out.surfaces.actions[a][v] = keep(os.actions && os.actions[a] && os.actions[a][v], { ...e }, HAND.action);
  }
  for (const [k, e] of Object.entries(d.surfaces.saved)) out.surfaces.saved[k] = keep(os.saved && os.saved[k], { ...e }, HAND.saved);
  for (const [k, e] of Object.entries(d.surfaces.storage)) out.surfaces.storage[k] = keep(os.storage && os.storage[k], { ...e }, HAND.storage);
  for (const t of d.surfaces.tools) out.surfaces.tools[t] = keep(os.tools && os.tools[t], {}, HAND.tool);
  if (old.features) out.features = old.features;
  if (old.mismatches) out.mismatches = old.mismatches;
  return out;
}
// One entry a line inside the big maps, so a diff shows which entry changed.
function stringify(cat) {
  const line = v => JSON.stringify(v);
  const map = (o, ind) => '{\n' + Object.entries(o).map(([k, v]) => ind + '  ' + JSON.stringify(k) + ': ' + line(v)).join(',\n') + '\n' + ind + '}';
  const parts = [];
  for (const [k, v] of Object.entries(cat)) {
    let s;
    if (['parts', 'components', 'parameters'].includes(k)) s = map(v, '  ');
    else if (k === 'surfaces') {
      s = '{\n' + Object.entries(v).map(([sk, sv]) => {
        let t;
        if (sk === 'actions') t = '{\n' + Object.entries(sv).map(([a, vals]) => '      ' + JSON.stringify(a) + ': ' + map(vals, '      ')).join(',\n') + '\n    }';
        else if (Array.isArray(sv)) t = '[\n' + sv.map(e => '      ' + line(e)).join(',\n') + '\n    ]';
        else t = map(sv, '    ');
        return '    ' + JSON.stringify(sk) + ': ' + t;
      }).join(',\n') + '\n  }';
    } else s = JSON.stringify(v, null, 2).replace(/\n/g, '\n  ');
    parts.push('  ' + JSON.stringify(k) + ': ' + s);
  }
  return '{\n' + parts.join(',\n') + '\n}\n';
}

// ---- the check npm test runs
function check(cat, d) {
  const bad = [];
  const cmp = (what, inCode, inCat) => {
    const a = new Set(inCode), b = new Set(inCat);
    const missing = [...a].filter(k => !b.has(k)), extra = [...b].filter(k => !a.has(k));
    if (missing.length) bad.push(what + ' in the code but not in features.json: ' + missing.slice(0, 12).join(', ') + (missing.length > 12 ? ' and ' + (missing.length - 12) + ' more' : ''));
    if (extra.length) bad.push(what + ' in features.json but no longer in the code: ' + extra.slice(0, 12).join(', ') + (extra.length > 12 ? ' and ' + (extra.length - 12) + ' more' : ''));
  };
  const s = cat.surfaces || {};
  cmp('components', Object.keys(d.components), Object.keys(cat.components || {}));
  for (const a of new Set([...Object.keys(d.surfaces.actions), ...Object.keys(s.actions || {})]))
    cmp('data-' + a + ' actions', Object.keys(d.surfaces.actions[a] || {}), Object.keys((s.actions || {})[a] || {}));
  cmp('saved settings', Object.keys(d.surfaces.saved), Object.keys(s.saved || {}));
  cmp('storage keys', Object.keys(d.surfaces.storage), Object.keys(s.storage || {}));
  cmp('tabs', d.surfaces.tabs, s.tabs || []);
  cmp('builder row kinds', Object.keys(d.surfaces.rows), Object.keys(s.rows || {}));
  cmp('tutor tools', d.surfaces.tools, Object.keys(s.tools || {}));
  return bad;
}

function main() {
  const arg = process.argv[2];
  const x = extract();
  const d = derive(x);
  const old = fs.existsSync(CAT) ? JSON.parse(fs.readFileSync(CAT, 'utf8')) : {};
  if (arg === '--write') {
    const cat = merge(old, d);
    fs.writeFileSync(CAT, stringify(cat));
    console.log('inventory: wrote features.json: ' + Object.keys(cat.components).length + ' components in ' + Object.keys(cat.parts).length + ' parts, ' +
      Object.values(cat.surfaces.actions).reduce((n, v) => n + Object.keys(v).length, 0) + ' actions, ' + Object.keys(cat.surfaces.saved).length + ' settings, ' +
      Object.keys(cat.surfaces.storage).length + ' storage keys, ' + Object.keys(cat.parameters).length + ' parameter tables');
    return;
  }
  if (arg === '--who') {
    const n = process.argv[3], c = d.components[n];
    if (!c) { console.error('no component ' + n); process.exit(1); }
    console.log(JSON.stringify({ name: n, ...c }, null, 1)); return;
  }
  if (arg === '--report') { report(d); return; }
  // every script file is whole: it parses alone inside a function (start.js opens the wrapper, boot.js closes it)
  const torn = files().filter(f => f.endsWith('.js') && f !== 'js/start.js' && f !== 'js/boot.js').filter(f => {
    try { acorn.parse('(function(){' + read(f) + '\n})', { ecmaVersion: 'latest', sourceType: 'script' }); return false; } catch (e) { return true; }
  });
  if (torn.length) { console.error('inventory: these src files do not parse on their own (a cut inside a function or a block?): ' + torn.join(', ')); process.exit(1); }
  const bad = check(old, d);
  if (bad.length) {
    console.error('inventory: features.json and the code disagree (catalog a new part, or drop one that is gone, then node tools/inventory.js --write):');
    bad.forEach(b => console.error('  ' + b)); process.exit(1);
  }
  // derived details (calls, callers...) drift with every edit: refresh them, but never fail on them
  const fresh = stringify(merge(old, d)) === fs.readFileSync(CAT, 'utf8').replace(/\r\n/g, '\n');
  console.log('inventory: features.json lists every component, action, setting and storage key' + (fresh ? '' : ' (call details are stale: node tools/inventory.js --write)'));
}

function report(d) {
  const P = d.parts;
  console.log('# Parts: components, functions, calls inside / to other parts, cohesion');
  for (const [k, v] of Object.entries(P)) {
    const tot = v.internal + v.external, top = Object.entries(v.uses).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, n]) => p + ' ' + n).join('; ');
    console.log([k, v.components, v.fns, v.internal + '/' + v.external, tot ? Math.round(100 * v.internal / tot) + '%' : '-', top].join(' | '));
  }
  console.log('\n# Components that call another part more than their own (candidates to move)');
  const C = d.components;
  for (const [n, c] of Object.entries(C)) {
    if (c.kind !== 'fn') continue;
    const cnt = {}; for (const t of [...c.calls, ...c.reads, ...c.callers]) { const p = C[t] ? C[t].part : t; cnt[p] = (cnt[p] || 0) + 1; }
    const own = cnt[c.part] || 0, best = Object.entries(cnt).filter(([p]) => p !== c.part && p !== '(start-up)').sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] > own + 2) console.log(n + ' (' + c.part + ') → ' + best[0] + ' ' + best[1] + ' vs ' + own);
  }
  console.log('\n# Actions emitted but not handled, and handled but never emitted');
  for (const [a, vals] of Object.entries(d.surfaces.actions)) for (const [v, e] of Object.entries(vals)) {
    if (v.startsWith('(')) continue;
    if (e.emit.length && !e.handle.length && !e.select.length) console.log('data-' + a + '=' + v + ' emitted by ' + e.emit.join(', ') + ', no handler found');
    if (!e.emit.length && e.handle.length) console.log('data-' + a + '=' + v + ' handled in ' + e.handle.join(', ') + ', never emitted as written');
  }
  console.log('\n# Components nothing reaches');
  for (const [n, c] of Object.entries(C)) if (!c.callers.length && n !== '__fretDebug') console.log(n + ' (' + c.part + ')');
  console.log('\n# Saved settings only written or only read');
  for (const [k, e] of Object.entries(d.surfaces.saved)) { if (!e.read.length) console.log('saved.' + k + ' written, never read'); if (!e.write.length) console.log('saved.' + k + ' read, never written'); }
}

if (require.main === module) main();
module.exports = { extract, derive, stringify };
