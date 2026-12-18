#!/usr/bin/env node
// Rebuilds index.html whenever a file in src/ changes (src/page.html and src/files.txt included). Evan, 2026-12-18.
//   npm run watch      build once, then rebuild on every save, in this window (Ctrl+C stops it)
//   serve.js runs the same watcher, so `npm start`, fretmap.vbs and the log-on server rebuild by themselves too
//   (FRETMAP_WATCH=off turns that off; the tests do, except the one check that tries it in a copy).
// index.html is outside src/, so writing it never wakes the watcher. A failed build leaves index.html as it was (the
// build is made in memory and written whole), prints the error, and serve.js shows it in a red bar on the page until a
// save fixes it. Nothing is written while git is busy in this folder (a commit, merge, rebase or checkout), and nothing
// when the built page is already the same, so a checkout that changes src/ and index.html together leaves both alone.
'use strict';
const fs = require('fs');
const path = require('path');
const { build } = require('./build.js');

const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), OUT = path.join(ROOT, 'index.html');
const GIT = path.join(ROOT, '.git');
const state = { error: null }; // the last build's error message, null when it built

function gitBusy() {
  return ['index.lock', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply']
    .some(f => fs.existsSync(path.join(GIT, f)));
}

// Builds and writes index.html if it changed. Returns 'wrote', 'same', 'failed' or 'busy'.
function rebuild(log = console.log) {
  if (gitBusy()) return 'busy';
  let html;
  try { html = build(); } catch (e) {
    if (state.error !== e.message) console.error('build failed: ' + e.message + '\n  index.html was left as it was; fix src/ and save, and it rebuilds.');
    state.error = e.message;
    return 'failed';
  }
  const fixed = state.error !== null; state.error = null;
  let now = null; try { now = fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'); } catch {}
  if (now === html) { if (fixed) log('build: fixed, index.html is up to date'); return 'same'; }
  const tmp = OUT + '.' + process.pid + '.tmp'; // written whole, then swapped in, so a page load never gets half a file
  fs.writeFileSync(tmp, html);
  try { fs.renameSync(tmp, OUT); } catch { fs.writeFileSync(OUT, html); fs.rmSync(tmp, { force: true }); } // Windows: target open
  log('build: rebuilt index.html (' + Math.round(html.length / 1024) + ' KB) at ' + new Date().toLocaleTimeString());
  return 'wrote';
}

// Watches src/; a burst of saves (an editor, a git checkout) makes one rebuild `delay` ms after the last one.
function watch({ delay = 300, log = console.log } = {}) {
  let timer = null;
  const run = () => { timer = null; if (rebuild(log) === 'busy') kick(); }; // git busy: try again shortly
  const kick = (ev, f) => {
    if (f && /(^|[\\/])\.|~$|\.(swp|tmp)$/.test(String(f))) return; // editors' scratch files
    clearTimeout(timer); timer = setTimeout(run, delay);
  };
  const ws = [];
  try { ws.push(fs.watch(SRC, { recursive: true }, kick)); } catch {
    const walk = d => { ws.push(fs.watch(d, kick)); for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) walk(path.join(d, e.name)); };
    walk(SRC); // no recursive watching here: one watcher per folder as it is now
  }
  ws.forEach(w => w.on('error', e => console.error('watch: ' + e.message)));
  return { close() { clearTimeout(timer); ws.forEach(w => w.close()); } };
}

if (require.main === module) {
  rebuild();
  watch();
  console.log('Watching src/: index.html rebuilds when you save. Ctrl+C stops.');
}
module.exports = { rebuild, watch, state };
