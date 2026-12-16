#!/usr/bin/env node
// Which src/ file holds a piece of text?   node tools/where.js "function gpRead("
// Prints file:line and the line for every match (the text is matched as written, not as a pattern).
// Also takes an index.html line number:      node tools/where.js --line 5000
'use strict';
const fs = require('fs');
const path = require('path');
const { files, MARK } = require('./build.js');

const SRC = path.join(__dirname, '..', 'src');
const args = process.argv.slice(2);
if (!args.length) { console.error('usage: node tools/where.js "text"  |  node tools/where.js --line N'); process.exit(2); }

const read = f => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n');
const all = ['page.html', ...files()];

if (args[0] === '--line') {
  // Walk the built page: page.html lines, with each marker line standing for its joined files (each after its own name line).
  const want = +args[1];
  const page = read('page.html').split('\n');
  let n = 0;
  for (let i = 0; i < page.length; i++) {
    const mark = page[i] === '/*@build:css@*/' ? '.css' : page[i] === '//@build:js@' ? '.js' : null;
    if (!mark) { if (++n === want) { console.log('src/page.html:' + (i + 1) + '  ' + page[i].slice(0, 160)); return; } continue; }
    for (const f of files().filter(f => f.endsWith(mark))) {
      if (++n === want) { console.log('src/' + f + ' (the line naming it: ' + MARK(f).trim() + ')'); return; }
      const lines = read(f).split('\n'); lines.pop();
      if (want <= n + lines.length) { const k = want - n; console.log('src/' + f + ':' + k + '  ' + lines[k - 1].slice(0, 160)); return; }
      n += lines.length;
    }
  }
  console.error('index.html has no line ' + want); process.exit(1);
}

const text = args.join(' ');
let hits = 0;
for (const f of all) {
  read(f).split('\n').forEach((l, i) => {
    if (l.includes(text)) { hits++; console.log('src/' + f + ':' + (i + 1) + '  ' + l.trim().slice(0, 160)); }
  });
}
if (!hits) { console.error('not found in src/'); process.exit(1); }
