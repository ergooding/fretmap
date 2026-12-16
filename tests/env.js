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

function seeded(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function page({ wide = true, store, raw, seed = 1, url = 'https://fretmap.test/', idb } = {}) { // idb: another page's IndexedDB, as a second visit in the same browser
  const errs = [], net = [];
  const dom = new JSDOM(TEST_HTML, {
    runScripts: 'dangerously', pretendToBeVisual: true, url, beforeParse(w) {
      w.__ms = 0; // milliseconds since T0, moved only by the check
      const RealDate = w.Date;
      class PinnedDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(T0 + w.__ms); } static now() { return T0 + w.__ms; } }
      w.Date = PinnedDate;
      Object.defineProperty(w, 'performance', { value: { now: () => w.__ms, mark() {}, measure() {} }, configurable: true });
      w.Math.random = seeded(seed);
      w.matchMedia = q => ({ matches: wide && !/max-height/.test(q), addEventListener() {}, removeEventListener() {} });
      const node = () => ({ type: '', connect() {}, disconnect() {}, start() {}, stop() {}, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }, gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }, Q: { value: 0 } });
      w.AudioContext = function () { return { get currentTime() { return w.__ms / 1000; }, state: 'running', destination: {}, createOscillator: node, createGain: node, createBiquadFilter: node, createBufferSource: node, sampleRate: 100, createBuffer: () => ({ getChannelData: () => new Float32Array(100) }), createDynamicsCompressor: () => ({ ...node(), threshold: { value: 0 }, ratio: { value: 0 } }), resume() {}, close() {} }; };
      w.scrollTo = () => {}; w.Element.prototype.scrollTo = function () {}; w.Element.prototype.scrollIntoView = function () {};
      w.indexedDB = idb || new IDBFactory(); w.IDBKeyRange = IDBKeyRange;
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

// A check registry: each check names the catalog entries it covers (c:component, a:attr:value, s:saved key, k:storage key, p:table, t:tool, r:row kind, tab:name)
function suite(name) {
  const checks = [];
  let bad = 0, n = 0;
  const api = {
    check(title, covers, fn) { checks.push({ title, covers, fn }); },
    async run() {
      const covered = new Set();
      for (const c of checks) {
        const fails = [];
        const ok = (cond, what, detail) => { n++; if (!cond) fails.push(what + (detail === undefined ? '' : ': ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)))); };
        try { await c.fn(ok); } catch (e) { fails.push('threw ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
        if (fails.length) { bad += fails.length; console.log('FAIL ' + c.title + '\n  ' + fails.slice(0, +(process.env.SHOW||8)).join('\n  ') + (fails.length > 8 ? '\n  … and ' + (fails.length - 8) + ' more' : '')); }
        else c.covers.forEach(x => covered.add(x));
      }
      return { bad, n, covered };
    },
  };
  return api;
}

module.exports = { page, suite, T0 };
