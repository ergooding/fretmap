// A pinned page for deterministic checks: the built index.html in jsdom with a hand-driven clock (Date, performance,
// the audio clock), seeded Math.random, empty storage, its own IndexedDB, no network (fetch answers only what a check
// sets in w.__net), a fixed window shape and a stub audio graph. page.in(expr) evaluates inside the app's wrapper, so
// a check can reach any component the inventory lists, live, without adding it to window.__fretDebug.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { IDBFactory, IDBKeyRange } = require('fake-indexeddb');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const T0 = Date.UTC(2026, 0, 5, 9, 0, 0); // a Monday, 09:00 UTC
const END = '})();\n</script>';
if (HTML.split(END).length !== 2) throw new Error('env.js: the script wrapper end was not found once');
const TEST_HTML = HTML.replace(END, 'window.__fretIn=s=>eval(s);\n' + END); // the only change: one line inside the wrapper

let pages = 0;
function seeded(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// canvas: a 2D context that takes every call (and canvases 900 by 260), so drawing code runs; input: an audio input that opens
function page({ wide = true, store, raw, seed = 1, url = 'https://fretmap.test/', idb, canvas, input, fsa } = {}) { // fsa: File System Access pickers that write to w.__files // idb: another page's IndexedDB, as a second visit in the same browser
  const errs = [], net = [];
  // a trace (TRACE=1) gives each page its own copy of the script (one comment differs), so V8 doesn't share compiled
  // functions between pages and its binary coverage reports each function the first time it runs in this page
  const dom = new JSDOM(process.env.TRACE ? TEST_HTML.replace(END, '/*page ' + (++pages) + '*/' + END) : TEST_HTML, {
    runScripts: 'dangerously', pretendToBeVisual: true, url, beforeParse(w) {
      w.__ms = 0; // milliseconds since T0, moved only by the check
      const RealDate = w.Date;
      class PinnedDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(T0 + w.__ms); } static now() { return T0 + w.__ms; } }
      w.Date = PinnedDate;
      Object.defineProperty(w, 'performance', { value: { now: () => w.__ms, mark() {}, measure() {} }, configurable: true });
      w.Math.random = seeded(seed);
      w.matchMedia = q => ({ matches: wide && !/max-height/.test(q), addEventListener() {}, removeEventListener() {} });
      const node = () => ({ type: '', connect() {}, disconnect() {}, start() {}, stop() {}, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }, gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }, Q: { value: 0 } });
      w.AudioContext = function () { return { ...(input ? { audioWorklet: { addModule: async () => {} }, createMediaStreamSource: () => ({ connect() {}, disconnect() {} }) } : {}), get currentTime() { return w.__ms / 1000; }, state: 'running', destination: {}, createOscillator: node, createGain: node, createBiquadFilter: node, createBufferSource: node, sampleRate: 100, createBuffer: () => ({ getChannelData: () => new Float32Array(100) }), createDynamicsCompressor: () => ({ ...node(), threshold: { value: 0 }, ratio: { value: 0 } }), resume() {}, close() {} }; };
      if (fsa) {
        w.__files = {};
        class H { constructor(n) { this.name = n; this.kind = 'file'; }
          async getFile() { const t = w.__files[this.name] || ''; return { name: this.name, size: t.length, lastModified: 0, text: async () => t }; }
          async createWritable(o) { const name = this.name; let buf = o && o.keepExistingData ? (w.__files[name] || '') : '', at = buf.length;
            return { async seek(p) { at = p; }, async write(x) { const s = typeof x === 'string' ? x : x && x.data != null ? String(x.data) : String(x); buf = buf.slice(0, at) + s; at = buf.length; }, async truncate(n) { buf = buf.slice(0, n); }, async close() { w.__files[name] = buf; } }; }
          async queryPermission() { return 'granted'; } async requestPermission() { return 'granted'; } }
        w.showSaveFilePicker = async o => new H(o && o.suggestedName || 'file.json'); w.showOpenFilePicker = async () => [new H('file.json')];
      }
      if (input) { // two inputs, a stereo one and a mono one; the worklet tap posts nothing on its own (a check may post through w.__taps)
        w.__taps = [];
        w.AudioWorkletNode = function () { const n = { port: { onmessage: null, postMessage() {} }, connect() {}, disconnect() {} }; w.__taps.push(n); return n; };
        const devs = [{ kind: 'audioinput', deviceId: 'd1', label: 'Interface 1-2', groupId: 'g' }, { kind: 'audioinput', deviceId: 'd2', label: 'Interface 3', groupId: 'g' }];
        Object.defineProperty(w.navigator, 'mediaDevices', { configurable: true, value: { addEventListener() {}, enumerateDevices: async () => devs, getUserMedia: async c => {
          const id = c.audio && c.audio.deviceId && c.audio.deviceId.exact || 'd1', d = devs.find(x => x.deviceId === id) || devs[0];
          const tr = { label: d.label, kind: 'audio', getSettings: () => ({ deviceId: d.deviceId, channelCount: d.deviceId === 'd2' ? 1 : 2 }), addEventListener() {}, removeEventListener() {}, stop() {} };
          return { getAudioTracks: () => [tr], getTracks: () => [tr] }; } } });
      }
      w.scrollTo = () => {}; w.Element.prototype.scrollTo = function () {}; w.Element.prototype.scrollIntoView = function () {};
      w.indexedDB = idb || new IDBFactory(); w.IDBKeyRange = IDBKeyRange;
      if (canvas) {
        const any = () => new Proxy({}, { get(t, k) { if (k in t || typeof k !== 'string') return t[k];
          if (k === 'measureText') return s => ({ width: String(s).length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
          if (/^create(Linear|Radial|Conic)Gradient$|^createPattern$/.test(k)) return () => ({ addColorStop() {} });
          if (k === 'getImageData') return (x, y, a, b) => ({ data: new Uint8ClampedArray(4 * (a || 1) * (b || 1)) });
          if (k === 'getLineDash') return () => [];
          return function () {}; }, set(t, k, v) { t[k] = v; return true; } });
        w.HTMLCanvasElement.prototype.getContext = function () { return this.__ctx || (this.__ctx = any()); };
        w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
        w.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, width: 900, height: 260, right: 900, bottom: 260 });
        w.Path2D = function () { return any(); };
      }
      w.__net = null; // a check may set (url, init) => Response-like
      w.fetch = async (u, init) => { net.push({ url: String(u), init }); if (w.__net) return w.__net(String(u), init); throw new Error('no network in checks: ' + u); };
      if (store) w.localStorage.setItem('fret-iv-v1', JSON.stringify(store));
      if (raw) for (const k in raw) w.localStorage.setItem(k, raw[k]);
      w.addEventListener('error', e => errs.push(e.message));
    }
  });
  const w = dom.window;
  return {
    dom, w, d: w.document, errs, net,
    in: s => w.__fretIn(s),
    X: w.__fretDebug,
    tick(ms) { w.__ms += ms; },
    click(el) { if (!el) throw new Error('nothing to click'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); },
    close() { w.close(); },
  };
}

// ---- reached: which of the app's top-level components ran inside a passing check. V8's precise coverage (function
// granularity, call counts reset at each take) over the page scripts; each function that ran is credited to the top-level
// component whose source holds it (an inner function or callback counts for the component it sits in). Ranges come from
// tools/inventory.js, which parses the same src/js text the build puts in the page's <script>.
function reacher({ binary } = {}) { // binary: V8's cheaper did-it-run mode (a function is reported once, the first time it runs), for a process that traces one check
  const inspector = require('inspector');
  const { extract } = require('../tools/inventory.js');
  const s = new inspector.Session(); s.connect();
  const post = (m, p) => new Promise((res, rej) => s.post(m, p || {}, (err, r) => err ? rej(err) : res(r)));
  const at = TEST_HTML.indexOf('<script>') + '<script>'.length, script = TEST_HTML.slice(at, TEST_HTML.indexOf('</script>', at));
  const x = extract();
  // inventory's offsets count in src/js joined; in the page each file follows the line naming it (tools/build.js MARK)
  const { files, MARK } = require('../tools/build.js'), segs = []; let j = 0, from = 0;
  for (const f of files().filter(f => f.endsWith('.js'))) {
    const t = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\r\n/g, '\n'), at = script.indexOf(MARK(f) + t.slice(0, 40), from); // not more: the test page adds a line before the wrapper's end
    if (at < 0) throw new Error('env.js: the page script does not hold src/' + f);
    segs.push([j, at + MARK(f).length - j, at, f]); j += t.length; from = at + 1;
  }
  const fileAt = o => { let k = -1; for (let i = 0; i < segs.length && segs[i][2] <= o; i++) k = i; return k < 0 ? null : 'src/' + segs[k][3]; }; // the src file a page offset is in
  const off = p => { let k = 0; while (k + 1 < segs.length && segs[k + 1][0] <= p) k++; return p + segs[k][1]; };
  const spans = Object.values(x.comps).filter(c => (c.kind === 'fn' || c.kind === 'class') && c.node).map(c => [off(c.node.start), off(c.node.end), c.name]).sort((a, b) => a[0] - b[0]);
  const find = (a, b) => { let lo = 0, hi = spans.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (spans[m][0] <= a) { k = m; lo = m + 1; } else hi = m - 1; } return k >= 0 && b <= spans[k][1] ? spans[k][2] : null; };
  return {
    async start() { await post('Profiler.enable'); await post('Profiler.startPreciseCoverage', { callCount: !binary, detailed: false }); },
    async take() { // the components that ran since the last take (and ran.files: the src files they are in)
      const { result } = await post('Profiler.takePreciseCoverage'), ran = new Set(); ran.files = new Set();
      for (const sc of result) { if (!/^https?:\/\//.test(sc.url)) continue; for (const f of sc.functions) { const r = f.ranges[0]; if (r.count > 0 && r.startOffset > 0) { const n = find(r.startOffset, r.endOffset); if (n) ran.add(n); const fl = fileAt(r.startOffset); if (fl) ran.files.add(fl); } } }
      return ran;
    },
  };
}

// A check registry: each check names the catalog entries it covers (c:component, a:attr:value, s:saved key, k:storage key, p:table, t:tool, r:row kind, tab:name)
function suite(name) {
  const checks = [];
  let bad = 0, n = 0;
  const api = {
    // opt.reach: the check only shows its entries run without error (a sweep), so they count as reached, not proved
    // opt.needs(title): the checks that must run first, in order, because this one reads what they leave (a CHECKS run adds
    // them; tools/tags.js traces them in order with it, or seeds it). The line of the S.check call is kept for tools/keys.js.
    check(title, covers, fn, opt = {}) { const fr = (new Error().stack.split('\n').slice(2).find(l => !l.includes(__filename)) || '').match(/:(\d+):\d+\)?$/); checks.push({ title, covers, fn, reach: !!opt.reach, needs: opt.needs, line: fr ? +fr[1] : 0 }); },
    titles: () => checks.map(c => c.title),
    list: () => checks.map(c => ({ title: c.title, line: c.line, needs: c.needs ? checks.filter(d => d !== c && c.needs(d.title)).map(d => d.title) : [] })),
    // reach: also collect the components each passing check ran. trace (TRACE=1 with CHECKS; tools/tags.js): the cheap binary
    // coverage, and each check's tags are what ran from its start to its end, beyond start-up. Checks that read what earlier
    // ones leave are traced in order in one process, or alone from a seed (features.js SEED), so needs are not added here.
    async run({ reach, trace } = {}) {
      const covered = new Set(), reached = new Set(), R = reach || trace ? reacher({ binary: !!trace }) : null, tags = {}, results = {}; // tags: each check's title → the components it ran beyond start-up
      const pick = process.env.CHECKS ? new Set(JSON.parse(fs.readFileSync(process.env.CHECKS, 'utf8'))) : null; // CHECKS=file.json: only these titles (npm run test:changed), with what they need (not in a trace)
      if (trace && !pick) throw new Error('env.js: a trace names its checks in CHECKS');
      if (pick && !trace) { const need = new Set(); for (const c of checks) if (pick.has(c.title) && c.needs) checks.filter(d => d !== c && c.needs(d.title)).forEach(d => need.add(d.title)); need.forEach(t => pick.add(t)); }
      let boot = new Set(); if (R) { await R.start(); const B = page(); await new Promise(r => setTimeout(r, 300)); boot = await R.take(); B.close(); } // boot: what any page runs at start-up
      for (const c of checks) {
        if (process.env.ONLY && !c.title.includes(process.env.ONLY)) continue; // ONLY=words: run just the checks whose title has them
        if (pick && !pick.has(c.title)) continue;
        if (R) await R.take(); // drop what ran before this check
        const fails = [], t0 = Date.now();
        const ok = (cond, what, detail) => { n++; if (!cond) fails.push(what + (detail === undefined ? '' : ': ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)))); };
        try { await c.fn(ok); } catch (e) { fails.push('threw ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
        if (fails.length) { bad += fails.length; console.log('FAIL ' + c.title + '\n  ' + fails.slice(0, +(process.env.SHOW||8)).join('\n  ') + (fails.length > 8 ? '\n  … and ' + (fails.length - 8) + ' more' : '')); }
        else c.covers.forEach(x => (c.reach ? reached : covered).add(x));
        results[c.title] = { ok: !fails.length, covers: [...new Set(c.covers)].sort(), reach: c.reach, ms: Date.now() - t0 };
        if (R) { const ran = await R.take(); tags[c.title] = [...ran].filter(k => !boot.has(k)).sort(); if (!fails.length) for (const k of ran) reached.add('c:' + k); }
      }
      return { bad, n, covered, reached, tags, results, boot: [...boot].sort() };
    },
  };
  return api;
}

module.exports = { page, suite, T0 };
