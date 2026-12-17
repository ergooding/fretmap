// Preload for tools/tags.js: node -r ./tests/cover.js tests/x.js records which components of src/js (and so which src/
// files) the app's script ran while the test ran. V8's binary coverage (did it run, the cheap mode: a function is reported
// the first time it runs), taken every 250 ms and at exit, so pages a test drops are counted before they're collected.
// A function is known by its name: every top-level function of src/js (tools/tags.js compIndex), so a test that changes the
// page before loading it is still counted. Writes {files:[...], comps:[...]} to the file named by FRETMAP_COVER. Does nothing without it.
'use strict';
const out = process.env.FRETMAP_COVER;
if (out) {
  const fs = require('fs'), inspector = require('inspector');
  const { comps } = require('../tools/tags.js').compIndex();
  const seen = new Set(), s = new inspector.Session(); s.connect();
  const post = (m, p) => { let r; s.post(m, p || {}, (e, v) => { if (!e) r = v; }); return r; }; // an in-process session answers at once
  post('Profiler.enable'); post('Profiler.startPreciseCoverage', { callCount: false, detailed: false });
  const take = () => { const v = post('Profiler.takePreciseCoverage'); if (!v) return;
    for (const sc of v.result) { if (/^(node:|file:)/.test(sc.url)) continue;
      for (const f of sc.functions) if (f.functionName && f.ranges[0].count > 0 && Object.prototype.hasOwnProperty.call(comps, f.functionName)) seen.add(f.functionName); } };
  // Coverage slows a test down, so an async step a test's page started (a store read, then a redraw) can finish after the test
  // closed that page, where jsdom has no document any more. That is a test-run artifact (a browser never takes the document
  // away), so here, and only here, such an error from the page is noted and the run goes on.
  process.on('uncaughtException', e => { if (/reading 'getElementById'|reading 'querySelector'|document is not defined/.test(String(e && e.message)) && /https?:\/\//.test(String(e && e.stack))) { console.error('cover.js: ignored after its page closed: ' + e.message); return; } throw e; });
  setInterval(take, 250).unref();
  process.on('exit', () => { try { take(); } catch (e) {} const c = [...seen].sort(); fs.writeFileSync(out, JSON.stringify({ files: [...new Set(c.map(n => comps[n].file))].sort(), comps: c })); });
}
