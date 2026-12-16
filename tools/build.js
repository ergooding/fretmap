#!/usr/bin/env node
// Builds index.html from src/. No packages.
//   node tools/build.js          write index.html
//   node tools/build.js --check  build in memory and compare with index.html (npm test runs this first)
// src/page.html is the page with two marker lines: the CSS files go in place of CSS_MARK and the
// script files in place of JS_MARK, each joined in the order src/files.txt lists them. Each file starts with a
// comment line naming it (MARK), so a line in the browser's error or devtools leads back to its src/ file.
// Never edit index.html by hand: edit src/ and run npm run build.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'index.html');
const CSS_MARK = '/*@build:css@*/\n';
const JS_MARK = '//@build:js@\n';
const MARK = f => '/* src/' + f + ' */\n'; // the line each file starts with in index.html (CSS and JS comments alike)

// Git on Windows may check text files out with CRLF; the app is written with LF only.
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

function files() {
  return read(path.join(SRC, 'files.txt')).split('\n')
    .map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
}

function build() {
  const list = files();
  const seen = new Set();
  for (const f of list) {
    if (seen.has(f)) throw new Error('src/files.txt lists ' + f + ' twice');
    seen.add(f);
    if (!/\.(css|js)$/.test(f)) throw new Error('src/files.txt: ' + f + ' is not a .css or .js file');
    if (!fs.existsSync(path.join(SRC, f))) throw new Error('src/files.txt lists ' + f + ', which does not exist');
  }
  const join = ext => list.filter(f => f.endsWith(ext)).map(f => {
    const t = read(path.join(SRC, f));
    if (t && !t.endsWith('\n')) throw new Error('src/' + f + ' must end with a newline');
    return MARK(f) + t;
  }).join('');
  const page = read(path.join(SRC, 'page.html'));
  for (const m of [CSS_MARK, JS_MARK]) {
    const n = page.split(m).length - 1;
    if (n !== 1) throw new Error('src/page.html must hold the line ' + JSON.stringify(m.trim()) + ' once, found ' + n);
  }
  // split/join, not replace: the code holds $ signs a replacement string would read as patterns
  return page.split(CSS_MARK).join(join('.css')).split(JS_MARK).join(join('.js'));
}

function main() {
  let html;
  try { html = build(); } catch (e) { console.error('build: ' + e.message); process.exit(1); }
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(OUT, html);
    console.log('build: wrote index.html (' + Math.round(html.length / 1024) + ' KB)');
    return;
  }
  const now = fs.existsSync(OUT) ? read(OUT) : '';
  if (now === html) { console.log('build: index.html is up to date'); return; }
  // Which side is newer tells the two cases apart.
  const newest = dir => fs.readdirSync(dir, { withFileTypes: true }).reduce((t, d) => {
    const p = path.join(dir, d.name);
    return Math.max(t, d.isDirectory() ? newest(p) : fs.statSync(p).mtimeMs);
  }, 0);
  const handEdited = fs.existsSync(OUT) && fs.statSync(OUT).mtimeMs > newest(SRC);
  console.error(handEdited
    ? 'index.html was edited by hand: make the same edit in src/ (node tools/where.js "text" finds the file), then run npm run build'
    : 'index.html is out of date, run npm run build');
  process.exit(1);
}

if (require.main === module) main();
module.exports = { build, files, MARK };
