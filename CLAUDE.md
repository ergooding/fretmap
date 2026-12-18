# Fretmap: notes for Claude

## What this is

Fretmap is Evan's single-page guitar fretboard trainer: intervals, scales and modes, positions (CAGED boxes),
chord-aware drills, progressions with a metronome, exercises and practice sessions, songs, and a Guitar Pro note
highway. `README.md` describes every feature from the player's side; keep it in step with the app.

- Repo: github.com/ergooding/fretmap, branch `main`. Local copy on Evan's Windows machine: `C:\code\fretmap`.
- Hosting: GitHub Pages serves the repo as-is (`.nojekyll`). Live at https://ergooding.github.io/fretmap/.
  A push to `main` redeploys in about a minute.
- The browser gets one self-contained `index.html` (about 1.1 MB, about 12,000 lines, some very long): inline CSS and
  JS, no framework. The only outside resource is the Sora font from Google Fonts. Keep it that way.
- **index.html is built from `src/`** (Evan, 2026-12-16, plan https://claude.ai/artifact/GzjYZqjfEbzfmF71mvNdr9).
  Edit the files in `src/`, run `npm run build`, and commit `src/` and `index.html` together. **Never hand-edit
  index.html**: `npm test` starts with `node tools/build.js --check`, which fails with "index.html is out of date, run npm
  run build" or "index.html was edited by hand". `tools/build.js` (Node, no packages) reads `src/page.html` and puts the
  CSS files in place of its `/*@build:css@*/` line and the script files in place of its `//@build:js@` line, joined in
  the order `src/files.txt` lists them. The build is byte for byte: moving code between src files must leave
  `git diff --stat index.html` empty. **Auto-rebuild** (Evan, 2026-12-18, `tools/watch.js`): serve.js (so `npm start`,
  fretmap.vbs and the log-on server) builds once when it starts and again ~300 ms after any save in `src/`; `npm run watch` does
  the same without serving. A failed build keeps the last good index.html, prints the error and shows it in a red bar
  (`#fretmapBuildError`) on the served page; nothing is written while git is busy (index.lock, merge, rebase) or when the
  build is unchanged. `FRETMAP_WATCH=off` turns it off (tests/hosted.js does, then tries it in a temp copy). It writes
  index.html in the working tree, so a thread editing src/ with the server running sees index.html change: still commit
  both together. Tests and git hooks never build; `npm test` only checks. `node tools/where.js "text"` prints which src file and
  line hold some text (`--line N` maps an index.html line number back). In index.html each file starts with a comment line
  naming it (`/* src/js/gp/reader.js */`, the build's `MARK`), so a browser error's line leads to its file. `.gitattributes`
  keeps both LF.
- Map of `src/` (split 2026-12-16 along the section headers; one file per `// ----` section or sub-section, named after it).
  `page.html` (head, body markup, the two markers), `files.txt` (join order, which is the old single file's order:
  keep it; order matters for start-up code). All the script files are one script inside one `(function(){` … `})();`
  wrapper (`js/start.js` opens it, `js/boot.js` closes it), so every top-level name is shared across files and private
  to the page: a function can live in any file. The tests load the built `index.html`.
  - `css/`: base, phone-portrait, wide, tab-loop, strum-grid, practice, phone-landscape, drill, songs, drill-sheet,
    exercises, builder, chord-tile, chord-builder, progression-popup, phone, highway, listen, highway-desktop, tutor,
    settings, jam.
  - `js/start.js` (the wrapper's start, tuning tables), `js/core/` (typed-chords, spelling, song-strums, persistence,
    scales, triads, audio), `js/neck/` (build-neck, layout, focus, quiz), `js/drill/` (generate, metronome, strums,
    on-highway), `js/log/` (log, results, merge, gist-sync, totals), `js/render.js`.
  - `js/exercises/` (exercises, sessions, start, builder, exercises-tab, customize), `js/explore/` (lock, song),
    `js/songs/` (songs-tab, songs-page, gp-songs, drill-this-part), `js/practice/` (song-loop, tab-exercise),
    `js/events.js` (the click and change handlers).
  - `js/ui/` (glossary, history, tooltips, tab-loop), `js/chords/` (chord-builder, chord-box, small-neck, builder-steps,
    explore-builder, progressions, progression-popup).
  - `js/gp/` (reader: the gpread block; highway, song-key, fingers, chord-lane, arpeggios, accompaniment, playback,
    play-along, practice-log, others, fretboard-view, drawing, notation, arpeggio-shape, chord-shape, builder-panel, select).
  - `js/listen/` (listen, model, analyzer, model-cache, input, ogg, store, record, drill-takes, match, timing, latency,
    review, panel), `js/jam/` (jam, read, record, panel), `js/tutor/` (27 files, tutor.js to pills.js),
    `js/settings/` (page, audio-input, sound, sync, display), `js/boot.js` (`window.__fretDebug`, start-up, the wrapper's end).
  - A new section gets its own file, listed in `files.txt` where it runs; `node tools/where.js` finds anything.
    `node tools/inventory.js` (in `npm test`) fails if a file doesn't parse on its own, so a file never starts or ends inside
    a function or block.
- `features.json` is the feature inventory, extracted from `src/` by `tools/inventory.js` (acorn, a dev dependency):
  layer 1 every top-level component with its part (the section header it sits under), calls, reads, assignments, effects
  and callers; layer 2 every plain literal table (keys, scales, tunings, patterns…); layer 3 the surfaces: tabs, `data-*`
  actions (where each is emitted and handled), `saved.*` settings, storage keys, folds, keyboard handlers, listeners,
  start-up statements, builder row kinds, tutor tools. `npm test` runs `node tools/inventory.js`, which fails when the
  code has a component, action, setting, storage key, tab, row kind or tutor tool the catalog lacks, or the other way
  round. After adding or removing one, run `npm run inventory` (it keeps the hand-written `name`, `summary`, `note` and
  `check` fields) and commit features.json with the change. `node tools/inventory.js --report` lists parts and their
  cohesion, actions nobody handles, unreached components; `--who name` shows one component.
- `package.json` is for the tests (dev dependency: jsdom) and `npm start`, which runs `serve.js`: a dependency-free static
  server for this folder on 127.0.0.1 (port 8000, or `npm start -- 8080`; refuses `.git`, `node_modules` and `library.json`),
  plus the store below. `node_modules/` is ignored by git.
- `fretmap.vbs` (Windows launcher, Evan 2026-12-15; Chrome since 2026-12-17): if http://localhost:8000/ doesn't answer it runs
  `node serve.js` hidden from its own folder, waits up to 5 s, then opens `chrome --app=http://localhost:8000/` (window title is
  the page's `<title>`). The server keeps running after the window closes. Keep the port in step with serve.js.
  `npm run autostart` (`tools/autostart.js`) writes `fretmap-server.vbs` into the Windows Startup folder (no admin) so serve.js
  starts hidden at every log-on, and starts it now; `-- off` removes it. Evan runs it himself (it writes into %APPDATA%).
- **The store on this computer** (Evan, 2026-12-17; plan https://claude.ai/artifact/PvLpc6fUegEAp31xFcRiGc). Evan uses
  fretmap at http://localhost:8000/ in Chrome (installed as an app), no longer as file://. serve.js keeps a data folder
  (`FRETMAP_DATA`, default `~/Documents/fretmap-data`; `off` turns the store off) outside the repo: localStorage values as files
  (`settings.json` = `fret-iv-v1`, `log.json`, `tutor-history.json`, `tutor-log.json`, `secrets.json` = API key and gist token,
  `kv/<name>.txt` the rest), IndexedDB records as `idb/<db>/<store>/<sha1>.rec` with `index.json`, `backups/<date>/` (the four
  JSON files before each day's first change, 14 days), and `library.json` (read before the repo's). `/api/kv` (GET all, PUT/DELETE
  one), `/api/idb/<db>/<store>[/<key JSON>]` (list, GET/PUT/DELETE a record, DELETE = clear); Host must be localhost/127.0.0.1 on
  its port and any Origin the page's own (403 otherwise); writes are temp file + rename. The page side is `src/js/core/store.js`
  (runs right after start.js, before persistence reads anything): at an http localhost address whose `/api/kv` answers, one
  synchronous request fills localStorage (keys starting `fret`) from the folder, then `Storage.prototype.setItem/removeItem`
  and `IDBObjectStore.prototype.put/add/delete/clear` are wrapped so writes to `fret*` keys and to `STO_DBS` (fretmap-gp,
  -takes, -tutor-notes, -tutor-pdfs, -tutor-vec; not fretmap-files, whose handles can't leave the browser) also go to the folder,
  one at a time (`stoQ`). A record is `stoPack`ed ("FMR1", header JSON, binary parts; ArrayBuffers, typed arrays, Blobs, Dates,
  Maps, Sets survive). `stoSync` (1.2 s after start) uploads records only the browser has and downloads those only the folder
  has, then reloads once. Writes the folder missed are kept in localStorage `_fretmap-dirty` and win at the next start. Nothing
  runs on GitHub Pages, file:// or in jsdom (unless `__fretStoreTest`). Settings › Sync and storage › "Everything fretmap keeps"
  (`stoCardHTML`, `data-sa` stoback/stosec/storest): where it's kept, **Back up everything** (`stoSave` →
  `stoDump`: one `.fretmap` file, the key and token only when ticked) and **Restore** (`stoPick` makes a fresh file box each
  time, because the card re-renders right after the click and a box inside it lost the pick: Evan's restore did nothing,
  2026-12-18; `stoLoad` → `stoRestore(file,prog)`: `stoBackupHead` checks the whole file first (a bad or cut-short file
  changes nothing), then replaces localStorage and every STO_DBS store, reading the File a record at a time (`stoBytes`, never
  the whole file in memory) and waiting for the folder after each record, so `stoLoadMsg` shows real progress (what, MB of MB,
  item n of N); `stoDoneMsg` sums it up from `stoCounts`; a failure after replacing began says "stopped partway"; then reloads). `tests/store.js` (in `npm test`, about 5 s) runs a real serve.js with
  a temp data folder; tests/hosted.js runs serve.js with `FRETMAP_DATA=off`. Never point a test at the real data folder.
- Sharing (Evan, 2026-12-14): `.claude/skills/setup-fretmap/SKILL.md` is the `/setup-fretmap` skill a new player runs after
  cloning (Node check, `npm start`, Claude API key in its own Console workspace with a spend limit, pasted only into the
  Settings › Tutor, never into chat or a file, a short tour). The README's "Set it up" points to it. Every feature, Guitar Pro
  and the tutor included, works on GitHub Pages too (Evan chose to keep them there): nothing needs a server, and files,
  progress and the key stay in each visitor's browser, per address. Keep the skill's tour and steps in step with the
  app, and never add a feature that needs a server or a key on disk without updating it.

## Working rules (Evan's)

- Commit finished, tested changes in the local folder without asking. **Never push**: Evan pushes.
- Build only what was asked. No unrequested features, controls or UI.
- When folding one feature into another, keep its function visible: nothing a player could do before may go missing.
- Music theory must be correct, and the fretboard display and its text must agree (degrees, note names, chord
  names, numerals, fingerings, what the tooltip or explainer says). Check the theory on every change.
- One fretboard and diagram visual language across all tabs. The latest Drill neck style is the standard. A single
  chord is drawn as an upright chord diagram.
- Evan mostly uses the desktop layout, so mockups show the desktop layout. Still test phone sizes.
- Explanation and settings sections are collapsible and remember their state (see `fold(` below).
- Scale drills start and end on a root.
- The path or position a drill uses follows the Position picked in the top bar (the focus bar). Whole neck means the
  five CAGED positions plus a connecting run, boxes low to high starting from the open strings.
- Before a long step (for example the regression suite), say what is running and roughly how long it takes.
- Make targeted edits to the files in `src/`, then `npm run build`; do not rewrite them, and never hand-edit `index.html`.

## Tests

Run `npm install` once. The tests load `index.html` in jsdom and drive it through `window.__fretDebug`.

| Command | What | Time | When |
| --- | --- | --- | --- |
| `npm test` (same as `npm run test:smoke`) | `tests/smoke.js`, `tests/tuning.js`, `tests/key.js` (the song's key from synthetic note lists: F♯ minor riff with no signature, C major, A minor, a modulating chorus; the Key picker's override and Detected, the Songs editor, Explore's key change), `tests/listen.js` (Listen's matcher, recorder and take store; see Listen below), `tests/voice.js` (talking to the tutor, see Voice in the Tutor section), then `tests/hosted.js` (the app at a github.io and a localhost address: every tab, a Guitar Pro read, the tutor opening and sending nothing without a key; `serve.js` serving index.html and refusing `.git`). tuning.js: drop D, DADGAD, open G, half step down, standard (names, positions, GP track tuning, pickers). smoke.js: boots from saved Drill setups, every tab renders in both layouts with no errors or missing text, core actions work (scale line, progression, strum step edit, Explore click, quiz answer), and the Guitar Pro reader and highway against the fixtures | about 3 s | before every commit |
| `npm run test:regression` | `boot`, `tips`, `rhythm`, `log`, `audit`, `listen-model`, `features` in turn | about 15 min | after a deploy |
| `npm run test:features` | `tests/features.js`: the deterministic feature checks (see below) | about 3 min | with any change to what they cover |
| `npm run test:reach` | the same with coverage, writing each entry's mark into features.json | about 15 min | rarely: `npm run test:tags` writes the marks too |
| `npm run test:tags` | traces what is out of date in `tests/tags.json` (below) and nothing else | seconds to minutes (a one-function change: about 35 s); a rebuild from nothing about 30 min on 4 cores | when `npm test` says the map is out of date (test:changed does it for you) |

**Which tests to run** (Evan, 2026-12-16: the fewest tests for the most confidence). Three tiers:

- **Smoke**, `npm test` (under a minute): always, before every commit. Build check, inventory, tags check (a few seconds:
  it compares keys, it runs nothing; an out-of-date map is a warning here) and the quick files npm test lists (tools/tags.js
  reads that list from package.json, so a new one there is traced too).
- **Affected**, `npm run test:changed` (smoke plus what the change reaches, usually a few minutes): after a change, before
  committing it. `tools/changed.js` reads `git diff` (`--base main` for commits too, `--dry` to see the plan), works out
  which components the changed lines are in (a changed table counts as the components that use it), and runs the feature
  checks that ran one of them and the regression files that ran a changed file. Wider: a component every page runs at
  start-up, lines outside any component, features.js itself, or a shared file (`page.html`, `files.txt`, `start.js`,
  `boot.js`, `tools/build.js`, `tests/env.js`, package.json) runs every feature check; a shared file also says to run the
  full suite before pushing. CSS changes run smoke and need a browser look. It also re-traces every map entry whose key
  no longer matches (below), which runs those checks, so after it passes the map is fresh and `npm test` passes;
  `--no-tags` runs them plainly instead.
- **Full**, `npm run test:regression` (about 15 min) plus `npm test`: after a deploy, after a wide refactor, or when
  test:changed names nearly everything anyway.

`tests/tags.json` (the coverage map) comes from coverage, not guesses, and is kept up to date one entry at a time
(2026-12-17; it used to be one 75-minute run after any change to a check):
- **Each entry has a key** (`tools/keys.js`): a hash of everything its trace depends on. For a feature check: its own test
  code (the top-level statement of features.js that defines it, the top-level declarations that names, followed through,
  the statements that change those such as `SCREENS.push`, and `main`), the source of every component it ran (start-up's
  `boot` and its own tags) and of every table or value those read (the inventory's callers), the CSS when one of them
  calls `getComputedStyle`, the order those components come in the page, the fixtures its code names, and the harness
  (`package.json`'s dependencies, `tests/env.js`, `tests/cover.js`, `tools/build.js`, `src/page.html`, src/js statements
  outside any component; a new src file or a new script in package.json doesn't count). A regression or
  smoke file: its text, the components it ran, the harness. Comments don't count. If none of that changed, a trace would
  run the same code, so the entry stands; if any did, it is out of date.
- **`npm test` checks the keys** (`node tools/tags.js`, about 3 s). It fails when a check or test file has no entry, a
  tag names something gone, or a src script is reached by nothing. Entries that are only out of date by key print a
  WARNING with the count and the time to retrace, and npm test still passes, because a retrace can take a while (all of it
  after a start-up change, about 30 min) and threads working on Evan's PC can't run that long. `npm run test:changed`
  retraces them as it tests a change; `npm run test:regression` ends with `node tools/tags.js --strict`, which fails on
  them, so a stale map can't pass a deploy run. Run `npm run test:tags` when the warning shows, whenever there is time.
- **`npm run test:tags` re-traces only what is out of date**, several at once (`TAGS_JOBS`, default one per CPU but one).
  `--dry` says what it would trace and about how long; `node tools/tags.js --write all` rebuilds everything, `--write
  checks`, `--write tests`, `--write tests/log.js` force those. It saves after each entry, so a failed or stopped run
  keeps what it finished; only what is still out of date runs next time. Then it writes features.json's proved/reached
  marks from the whole map.
- **How a check is traced**: in its own process (`TRACE=1 CHECKS=… node tests/features.js --tags=out.json`), with V8's
  binary coverage (did it run; about 1.15× the plain run, where the old call counts were about 3.5×) and each page given
  its own copy of the script so functions are reported per page. Alone, a check's tags don't depend on which checks ran
  before it (the old single run's did: run alone, as test:changed runs them, many sweeps ran twice the code their tags
  listed). Test files run under `tests/cover.js` (binary too, by function name).
- **The chain**: the sweeps (`every action on …`) skip actions an earlier sweep already reached (`REACHED`), and the
  saved-settings check reads the settings they leave (`HARVEST`, declared with `opt.needs`). So these are traced in order
  in one process when the map has no entries for them yet (the first build, about 30 min), and otherwise each alone from a
  seed made from the entries before it (`SEED`: their `covers` and `leaves`), in parallel. A sweep's key holds its seed,
  so if a retraced sweep reaches or leaves something else, the ones after it are traced again in the next round, in order
  from the first out-of-date one (also the first round when over a quarter of the chain is out of date, as after a
  start-up change), so it settles in two or three rounds instead of seeds shifting round after round.
- About 16 sweeps are not deterministic: the same check, code and seed can trace differently from run to run (a Guitar
  Pro file's load racing a click in the Songs screens, timer callbacks such as `updTimer`, `draw`, `click`, `gpFrame`,
  `lsShowBar`). Keys don't change because of it (npm test never fails from it), but when one of those is re-traced its
  `covers` can change, which makes the sweeps after it out of date by seed, so a re-trace there can take another round.
  Making those sweeps wait for what they click on would remove it. Leave a core free (the default): under heavy load more
  of them wander.
- Memory: the in-order chain grows to about 5 GB and `tests/audit.js` to about 7 GB under coverage; a trace killed for
  memory beside the others is tried again alone at the end of the round.
- Measured 2026-12-17 on a 4-core, 15 GB copy (the old way took 118 min there, 75 min on Evan's PC): rebuild from nothing
  30 min (the in-order chain is the long pole), `--write all` over an existing map about 20 min, a one-function change
  plus a new check 35 s (4 checks and 2 test files re-traced), a start-up change (every entry) 29 min in one round,
  `npm test`'s key check about 3 s.
- After adding or changing a feature check: `npm run test:changed` (or `npm run test:tags`) traces just it, and the
  checks whose code it shares. Another thread's new checks only trace themselves.

The regression parts also run alone: `npm run test:boot`, `test:tips`, `test:rhythm`, `test:log`, `test:audit`.

- `tests/boot.js`: start-up with saved Drill settings, including an unsaved sketch and a deleted custom progression.
- `tests/tips.js`: every button and menu has a tooltip with no missing text, in both layouts.
- `tests/rhythm.js`: progressions across keys, modes and boxes: chords follow the scale degrees, voicings sit in the
  box with the root in the bass, strum and arpeggio timing on a hand-driven clock.
- `tests/log.js`: practice log, sessions, clean marks, merge and import, and gist sync against a fake GitHub API.
- `tests/audit.js`: exhaustive settings audit (every scale, mode, key, position, chord, pattern, subdivision),
  voicings, quiz questions, Explore dots, text in both layouts, a timed playback run.
- `tests/features.js` and `tests/env.js`: deterministic feature checks for the split (plan above). `env.js` makes a pinned
  page: the built index.html plus one line inside the wrapper (`window.__fretIn=s=>eval(s)`, so a check can reach any
  catalogued component live without adding it to `__fretDebug`), a hand-driven clock (`Date`, `performance`, the audio
  clock), seeded `Math.random`, its own IndexedDB, and no network (`w.__net` answers what a check allows). Each check
  names the catalog entries it covers (`c:` component, `a:attr:value`, `s:` saved key, `k:` storage key, `tab:`,
  `p:` table) and proves its rules over the whole parameter space against theory written out in the test, not read from
  the app. The run prints two numbers: entries **proved** (a check states their rules against independent theory) and
  entries at least **reached** (a passing check ran them; with `--reach`, `--mark` or `--gaps`, V8 coverage maps every function
  that ran back to its component through the file-name lines, about 4× slower, 11-15 min). `npm run test:reach` (`--mark`)
  writes `check: proved|reached` into features.json; `--gaps` lists entries nothing reaches, `--gaps=proved` those not
  proved; `ONLY=words` runs only checks whose title has them, `NOREACH=1` skips coverage. Sweep checks (`{reach:true}`)
  click every action on a list of screens (`SCREENS`), with canvases, a fake audio input (`input`) and fake file pickers
  (`fsa`) from env.js; a new screen is the way to reach a new action.
- `tests/fixtures/`: tiny self-made Guitar Pro files (`test-riff*.gp3/.gp4/.gp5`, `highway-demo.gp5`; `test-riff.gpx`,
  `test-riff.gp` and `gpif-extras.gp` made by `make-gpif.js`) for the reader
  checks. See its `README.md`. No one else's music goes here.

A new function a test needs must be added to the `window.__fretDebug={...}` object near the end of the script.

jsdom does not catch layout bugs. Anything visual needs a real-browser check at desktop and phone sizes.

`.github/` cannot be written by remote Claude tools, so Evan adds workflow files himself. The README says the
regression suite runs on GitHub Actions from `.github/workflows/regression.yml`; that file is not in the local
checkout as of this writing, so confirm it exists before relying on it.

## Finding things in index.html

The code lives in `src/` (see the map above); grep there and edit there. Do not read whole files. Line numbers drift;
grep instead. Built layout: `<style>` (about the first 1,440 lines, from `src/css/`), a short `<body>` (`src/page.html`) (header, focus bar `#goal`, tab bar `#modes`, side column, `#neck`, `#panel`, hidden `#gpFile`
input), then one `<script>` (from `src/js/`).

Section headers in the script look like `// ---------- name ----------` (sub-sections use `// ---- name`). List
them with:

```
grep -rn -E '^// -{4,}' src/js
```

Main sections, in file order: typed chords · spelling · strum patterns for a song · persistence · scale logic ·
triads · audio · build neck · layout detection · focus controls · quiz · drill generation · metronome · strum
patterns · practice log (merging, gist sync, totals) · render · exercises and practice sessions · Explore, locked ·
the builder · the Exercises tab · Customize · songs tab · explore a song · events · glossary · browser history ·
tooltips · loop a section of the tab · the chord builder (upright chord box, small sideways neck) · your own
progressions · the progression builder pop-up · gpread · Guitar Pro files: a note highway (playback, drawing,
builder rows and panel).

### Tabs

The tab bar is `<nav id="modes">` with `data-mode` values `explore`, `quiz`, `drill`, `practice` (labelled
Exercises) and `songs`. Quiz has two kinds, Name it and Find it (`data-act=quiz`, `data-v=name|find`).

### Key names to grep

| Looking for | Grep |
| --- | --- |
| Data tables | `const FAMS=` (scale families and modes), `const SHAPES=` (chord shapes), `const PROGS=` (progressions), `CAGED=` and `CAGED_T=` |
| Positions and boxes | `function positions(`, `function boxNotes(`, `function climbNotes(` (the whole-neck run), `function setWhere(`, `function cycleShapes(` |
| Chords and voicings | `function buildChords(`, `function findVoicing(`, `function chordBox(` |
| Drill lines | `function genSeq(` (wraps `genLine`, hands progressions to `genProg`), `function genLine(`, `function genRaw(`, `function genProg(`, `function regen(` |
| Playback | `function schedule(` and `function pschedule(` (metronome section) |
| Drawing | `function render(`, `renderBoard`, `renderPrompt`, `renderHowto`, `renderVoice`, `renderTab`, `renderSheet`, `renderPanel`, `renderEx`, `renderGloss`; neck sizing in `layoutNeck` and `setZoom` |
| Builder rows (Drill and exercises) | `// ---- the builder`; a row is `{k:'prog',name:'Over'}`, `{k:'where',name:'Where'}` and so on |
| Exercise library | `EXS`, `function exStart(`, `function exGo(` |
| Chord diagrams | `function cbBox(` (upright chord box), `function cbNeckSVG(` (small sideways neck) |
| Shared helpers (use them, don't copy them) | `cbNamePcs(` (pitch classes → chord name), `cbNameIt(` (frets → name), `cbChordIn(` (frets → chord in the focus key), `voicingsUp(` (a chord's shapes up the neck), `idbDo(` (a one-store IndexedDB database), `tabMount(` (a tab-shaped song on the highway) |
| Tooltips and glossary | `function tipFor(`, `TIP_SEL`, `const GLOSS=`; `data-tip-brief` on an element makes its tip short-lived (2.5 s, hidden on click or typing, shown on focus once a visit), used by the tutor box's Enter hint |
| Folds | `fold(` and `data-fold=` |
| Guitar Pro | functions prefixed `gp` (`gpRead`, `gpOpenFile`, `gpBuild`, `gpPlay`, `gpHighway`, `gpNeck`, `gpBuilderHTML`, `gpPanelHTML`, `gpAct`) |

### State and persistence

Everything is kept in the browser's `localStorage` and IndexedDB, and, when served by serve.js, mirrored to the data folder
on this computer (see "The store on this computer" above).

- `fret-iv-v1` (`const KEY`): settings, as the `saved` object. `F=saved.focus` (key, scale family, mode, position),
  `D=saved.drill` (defaults in `DRILL_DEF`), `R=saved.rhythm`, plus score, tempo, labels, `saved.layout` and
  `saved.fold`. Write with `save()`.
- `fret-log-v1` (`LOG_KEY`): the practice log `LOG` (practice sessions and `skills`, which include your songs; your own progressions are saved here too, so they sync).
  Write with `storeLog()` / `saveLog()`. `mergeLogs` joins two copies without dropping anything; `exportLog` and
  `importLog` are the file backup.
- `fret-claude-key` (`TU_KEY`): the tutor's Claude API key, and `fret-claude-usage` (`TU_USE`) this month's message count and cost. Never synced, exported or put in the repo.
- `fret-tutor-history-v1` (`TU_HKEY`): the tutor's history (`TUH`: what the player said, proposals and their outcome),
  local only, never in `LOG`, so never synced or exported (Evan's choice). Optionally mirrored to a JSON file the player
  picks (File System Access, `tuF`; the handle is kept in IndexedDB `fretmap-files`). The context sends the last 12
  entries from before this conversation plus proposals with their progress since (`tuHLine`).
  Kinds: `said` (`c` conversation id, `x` the message, `about` from `tuAbout`, `a` the answer's gist, `note`), `prop`
  (with `c`, `rid`), `res` (a song loop or tab step reached). `TUH.links` maps practice entry ids to conversation ids,
  so `LOG` itself is never touched. Up to `TU_HMAX` (1,500) items. See "Memory" in the Tutor section.
- `fret-tutor-log-v1` (`TU_LKEY`): the tutor's developer log when kept in the browser (`saved.tuLog==='mem'`); with
  `saved.tuLog==='file'` it's appended to a .jsonl file the player picked (`tuL`, handle in IndexedDB). Local only; it holds
  the player's messages. One line per call (`kind:'call'`: conv, turn, call, retry, model, prompt {v,hash,chars}, sent,
  state, ms, stop, usage, reply, tools, proposal, shapes, error) and per answer (`kind:'player'`). Bump `TU_PROMPT_V`
  whenever `tuSystem` or `TU_TOOL` changes.
- `fret-gist-token` (`TOKEN_KEY`): the GitHub token for gist sync. Sync (`// ---- gist sync`, `syncNow`,
  `syncSoon`) stores the log in a private gist as `fretmap-log.json` through `api.github.com`. With the tutor's key
  set, the tutor also calls `api.anthropic.com` (see below); those are the app's only network calls (besides Chrome's own online speech
  service when the tutor's Voice uses it). The UI is in Settings › Sync and storage (`syncHTML`); the Exercises tab keeps a one-line status with a Settings › link. Never put a token in the repo.
- `st` holds the page's unsaved state for this visit (open exercise, sketch, open Guitar Pro file, which `gpKeepPlace` also keeps); `cur` holds what
  is derived from the focus (key, positions, chord, voicing) and is rebuilt by `refresh()`.
- Collapsible sections: build them with `fold(key, summary, body)`. A `toggle` listener writes `saved.fold[key]`,
  so the state is remembered. New explanation or settings sections must use this.

### Layouts

Phone or desktop is picked from the window shape (`// ---------- layout detection ----------`); the header's
layout button overrides it and the choice is kept in `saved.layout`. The tests fake `matchMedia` to run both.

Folding panels (Evan, 2026-12-17; desktop only, `src/js/ui/panels.js`, `src/css/panels.css`): everything around the neck,
highway and notation folds to an edge. Fixed handles in page.html: `#pfSide` (left column folds left to a rail labelled Exercise /
What to play), `#pfTop` (focus bar or song bar plus the session strip fold up to one summary line, `pfSum`), `#pfBot` (the pinned
play bar folds down to a "Play controls · Space plays" bar), `#pfTu` (the tutor folds right to a rail; the header's tutor button opens
it). States in `saved.fold` (`pside`, `ptop`, `pbot`, `ptu`), applied as classes `pf-side|pf-top|pf-bot` on `.app` and `pf-tu` on
`<html>`. `gpSheet` measures the second notation line's room to `#pfBot` when the play bar is folded.

## Guitar Pro note highway

- Local only. In Drill, the **Play** dropdown ends with a **From a file** group holding **Guitar Pro file…**
  (action `gpopen` runs `gpPickFile`, which clicks the hidden `<input type="file" id="gpFile" accept=".gp3,.gp4,.gp5,.gpx,.gp">`).
  The highway's rows keep the Play row: another Play choice swaps back to Drill (`gpSwap(false)`, `st.gp.off`), and
  Guitar Pro file swaps back to the open file (`gpSwap(true)`). The file stays open until ✕ (`gpClose`).
- The Songs tab adds files with **+ Add Guitar Pro files…** (see Songs tab UI below); a song's Play along opens its file here.
- The file is read in the browser with `FileReader` and parsed by the app's own built-in reader, `gpRead`
  (the `gpread` block, no dependencies). Guitar Pro 3, 4 and 5 are binary; Guitar Pro 6 (`.gpx`) and 7/8 (`.gp`) are one XML
  score (GPIF, `score.gpif`) in two containers (Evan, 2026-12-14): `gpRead` sees the header and hands them to `gpReadContainer`.
  A `.gpx` is BCFZ (`gpBcfz`, Guitar Pro's own LZ compression) around BCFS (`gpBcfs`, a file table of 4 KB sectors); a `.gp`
  is a zip (`gpUnzip`, with the app's own synchronous raw-deflate `gpInflate`, so reading stays one call; no
  `DecompressionStream`). `gpXml` is a small XML reader and `gpReadGpif` makes the same song object a .gp5 gives: strings
  renumbered (GPIF counts from the lowest), tuning high first, repeats (`count` = times played, so `close` = count − 1),
  endings as a mask, tempo automations (the value's unit 1-5 = 8th, quarter, dotted quarter, half, dotted half, kept in
  quarters), grace beats taking no time (their fret goes on the next note as `grace`), beats and notes shared by id
  cloned per use, a track's bars found by staff (a Guitar Pro 7 piano lists two). Directions (segno, coda, D.S.) are
  ignored, as for .gp5. `gpOrder` plays an ending that comes after a repeat has played out (as Guitar Pro does).
  `tests/fixtures/make-gpif.js` writes the GPIF fixtures; the sample they were checked against (alphaTab, beat for beat) is
  Evan's own and stays out of the repo.
- Lyrics (Evan, 2026-12-17): `gpRead` reads them when the file has them (none in GP3). GP4/5: one track, five lines, each from a bar;
  GPIF: a syllable on each beat (`<Beat><Lyrics><Line>`), else a track's `<Lyrics><Line><Text>` with `<Offset>` (bar, from 0). `gpLyrSplit`
  splits at spaces, line breaks and hyphens (kept on the syllable), drops `[comments]`, `+` joins two words; `gpLyrApply` gives one syllable
  per non-rest beat of voice 1 in written order (as alphaTab does): `beat.lyr` (one entry per line), `song.lyrics={ti}`. `src/js/gp/lyrics.js`:
  `gpLyrics` (in gpBuild) puts them in playing order as `g.lyrics.list` `{q,text}` (a repeat's 2nd pass takes line 2 where present);
  `gpSheetModel` passes the page's syllables as `M.lyr`, drawn under the count (the one sung now in `T.now`), the page taller only when
  the song has lyrics; About this file says which track; `tuContext0` sends `song.lyrics` per bar in context (`gpLyrBar`). Tests in smoke.js.
- Nothing is uploaded. Files are kept in this browser only, in IndexedDB `fretmap-gp` (store `files`:
  `{id, name, size, added, bytes}`, id = `gpHash` of the bytes, so a file is stored once): `gpDb*` helpers. Never in
  the practice log, Gist sync, a backup or the repo. The open file's place (file id, track, loop, spot, swapped out,
  key to go back to) is localStorage `fret-gp-place-v1`, written by `gpKeepPlace` (on render, pagehide, hidden), read
  back by async `gpRestore` at load (which also moves a file the first version kept in `fret-gp-file-v1` into
  IndexedDB). ✕ (`gpForget`) drops the place, and the file unless a song keeps it. `saved.gpSpeed` and `saved.gplab`
  are saved with the other settings.
- Guitar Pro files as songs (Evan, 2026-12-13): `gpImport(files)` takes many files, one result each (added, linked
  to a typed song of the same title and artist, dup, clash, fail), and never stops on a failure. `gpSongInfo` works
  out everything in code: title, artist, album, key (`gpKeyGuess`), tempo, capo, tuning, meters, tracks, sections
  from markers, and parts in playing order whose chords come from the chord track (`gpChordTrack`, named by the
  tutor's `tuBarChordList` plus power chords, spelled in the song's key by `gpInKey`, squeezed by `gpSqueeze`). The
  song keeps a small summary in `sk.gp` (synced; no bytes). A file with no title or artist inside it gets them from an
  "Artist - Title" file name (`gpNameFromFile`; Evan chose this over a Claude Haiku step, 2026-12-13). Linking a typed song fills only empty fields.
  `gpOpenSong(id)` opens a song's file on the highway.
  A part's practice control (Evan, 2026-12-14; `partGoHTML`): with `sk.gp`, a **Practice this part ▾** menu (`spmenu`, `st.spm`) of
  Song and Drill; without a file, a plain **Drill this part**. Both are `songplay` with `data-part` and `data-how`, and set `saved.spart`.
  Drill = the part's chords, plan strum, `R.pat='quarters'` (not written to the song). Song (block `// ---- Drill this part`), when the
  song's file is in this browser (`songPartFile`), opens it looped on the part's bars (`gpOpenSongPart`): `gpPartBars` gives the file's
  parts as `gpSongParts` makes them, with unrolled bars; `songPartBars` takes part k when the song's part names still match the
  file's, else the nth part of the same name; no match = the part's chords in Drill with a note. ▶ Practice keeps the part picked last.
- Songs tab UI: `songsPage` is a one-line-per-song table (`songRows`, search `st.songQ`) beside the pane: the song editor
  (with its file row: Play along, Replace file, Remove file), the import results (`st.songPane='imp'`, `gpRunImport`,
  `gpImpHTML`) or the stored files (`'files'`, `gpFilesHTML`, `st.gpFiles` from `gpFilesLoad`). `#gpFiles` takes many
  files; dropping files on the Songs tab imports them. A file opened from Drill's Play dropdown is added as a song too.
- No songs are hosted. The only Guitar Pro files in the repo are the self-made test fixtures in `tests/fixtures/`.
- The highway is the `<canvas id="hw">`, with the notation and tab under it in the neck's place. Opening a file sets the focus key from the file
- The song's key (Evan relayed the ask, 2026-12-16: an empty key signature had been read as C major/A minor; block `// ---- the song's key`).
  `keyRank(D,ks)` (pure): a duration-weighted pitch-class count (beat 1 ×1.6, on the beat ×1.2, a beat's lowest note ×1.3, below
  MIDI 48 ×1.2) correlated with the Krumhansl-Kessler profiles for all 24 keys, plus 0.8 × the share of chord-bars that fit the key
  (`keyFits`: in the scale; in minor the V and vii° may take the raised 7th; a key no chord fits takes −1), plus home-note points
  (first downbeat's bass, last chord's root and quality, the chord held longest, the note most returned to), plus 0.08 for the
  file's signature when non-zero. Gap to the runner-up: `KEY_SURE` .3 sure, `KEY_FAIR` .12 fairly sure, else not sure; `alts` the
  next two. `gpKeyData(s,a,b)` builds D from file bars (every non-drum track, sounding pitch with capo; chords from `gpChordTrack`
  through `gpBarChordList` with the file's names ignored, so capo and shapes don't mislead). `gpKeyGuess` = {key, minor, conf,
  alts, secs, ks, maj, min}. `gpKeySecs`: per marker section (else 8-bar stretches, joined when alike) a key whose relative pair
  differs from the song's and beats it by `KEY_SEC_GAP` .25 there. Names: `keyText` (`KEY_MAJ_N`/`KEY_MIN_N`, fewest accidentals),
  `keySay` ("F♯ minor, fairly sure; A major also possible").
  The open file: `g.det` = detection, `g.guess` = `gpKeyOf(g)`: the song's own key when `sk.keyBy==='you'`, else detection (`by`,
  `det`, `sid`). `gpSetKey` updates a song that follows detection (key, minor, `sk.gp.kd`). `#gpKey` lists "X (detected)" (value
  `det`), the alternatives, then all keys; `gpKeyPick` saves a pick on the song (`keyBy:'you'`), `det` clears it; `#gpKd` beside it
  says how sure or "Your choice". The song keeps `sk.gp.kd` (`gpKdOf`, read back with `kdK`: key, minor, conf, alts, secs as
  [name,a,b,key,minor]); `gpSongInfo` makes it on import; linking a typed song whose key differs sets `keyBy:'you'`; the editor's
  Key/Major-minor fields set `keyBy` when the song has a file, and `songKeyLine` shows the detection with Use detected
  (`songkeydet`). Key changes: `gpSecKey(K,bi)` in the bar line (`gpMarkBars`), About this file, `tuSongFacts`, `tuTheory` (bars
  inside one use its key); Explore's song view (`exSong`: `p.k` per part matched by name, `kOf(n)` = that key only when every use of
  the chord is in it, `E.k0` the song's key for the summary, `E.kname`, `E.inSec`). Highway colors stay in the song's key.
  `tests/key.js` (in `npm test`).
  (`gpKeyGuess`, `gpSetKey`); closing it (`gpClose`) puts the old key back. It shows 6-string tracks only.
- Layout while the highway shows (Evan approved the redesign mockup, 2026-12-13): `gpHead` swaps the focus bar for a
  song header (`#gphead`: title, artist, a Key picker `#gpKey`, Dots show = `saved.gplab`, Frets by default; no scale
  or position). Left panel (`gpBuilderHTML`): Play row, File (Open…, ✕), Track, the About this file fold (`gpkey`).
  In the neck box: the whole-song strip `<canvas id="ov">` (`gpOv`: sections from markers, notes per bar `g.dens`,
  the loop, a white frame for what the highway shows, the now line; click jumps, drag the frame scrubs, drag across
  bars loops, a section name loops it via `gpLoopPart`), then `#hwh` (where: bar, beat, section; zoom buttons).
  Zoom is `saved.gpZoom` bars (1, 2, 4, 8, 16) of the song's usual bar length `g.barQ`; `gpGeom(W)` gives the now
  line, px per quarter and the quarters in view, and the highway, scrubbing, the strip's frame and `tuScreen` all use
  it. Wheel scrolls, Ctrl+wheel zooms, ← → move a bar (`gpBarStep`), + − zoom. The panel is the play bar with the
  loop chip (✕ = `gpwhole`). The Part picker, bar strip and loop caption are gone.
- Notation and tab under the highway (Evan, 2026-12-14; mockup https://claude.ai/artifact/JLxvSh15piTxu8Xp4u5Y74; he dropped the
  neck view here, no switch back): `<canvas id="gpsheet">` replaces the neck while the highway shows (`.neck-box.gp .neck-wrap`
  hidden; `gpNeck` is gone). Block `// ---- notation and tab under the highway`. `gpSheetModel(u0,N)` works out a page of N bars
  (`gpSheetN`: width/480, 1 to 4; pages from the loop's first bar, `gpSheetU0`), cached in `st.gp.sheet` by `gpSheetGet`;
  `gpSheet()` draws it on canvas each frame (called at the end of `gpHighway`). A second line (`#gpsheet2`, Evan 2026-12-14) shows the incoming bars (`gpSheetNext`: the next N bars, the loop's start once the
  line reaches the loop's end, none past the song's end) when the desktop layout has room above the play bar; the desktop top is kept tight for it (Evan, 2026-12-14: highway `clamp(170px,21vh,260px)`, #ov 50px, slimmer strip and bar line paddings) so two lines fit on a ~1200px+ tall window, tutor open or not; cached in `st.gp.sheet2`. Written pitch = the track's sounding MIDI with capo
  + 12, spelled by `gpSig()` (the header key's speller and key signature) through `gpWritten` (pos: staff steps, E4 = 0). Values
  come from gpRead's `v`/`dot`/`tup`; tracks without them (accompaniment, tab exercises) use `gpVal`/`gpPieces` (tied pieces).
  Accidentals last the bar; beams per `gpBeatQ` beat or tuplet; two voices = stems up/down; 8va above 4 ledger lines; glyphs are
  drawn paths (`GP_GL`, `gpAcc`, `gpRest`), no music font. Counts from `tuCount`. Click = `gpSheetQAt` → `gpSeek`. The tutor's
  screen gets `highway.notation` (`gpSheetText`) instead of the neck. smoke.js checks the model on highway-demo and an E minor tab
  (beams, triplet, dotted 8th, 16ths, ties, 6/8, accidentals, whole-bar rest); tuning.js checks drop D and whole step down.
- Paper look for the notation (Evan, 2026-12-17: the dark wood and pale text were hard on his eyes; he asked for black on white like a
  printed Guitar Pro tab, keeping every counting aid). `saved.gpSheet` 'paper' (default) | 'dark'; `gpSheetLook()` returns a palette from
  `GP_LOOKS` that `gpSheetDraw` uses for every color (so the tutor's staff images follow it too). Paper: white page, black ink, grey
  staff lines, white behind tab frets, red now line, orange count/lyric now, bands = chord color tint with a darker edge (`gpShade`) and a
  colored chip with black text, heads and finger-colored frets darkened by `T.hi`, open-string finger color = ink. Toggle: **Tab**
  Paper/Dark in the song header (`gpsheetlook`, `gpHeadHTML`) and Settings › Display. The highway canvas (#hw) keeps the dark look.
- Select (Evan, 2026-12-14: click and drag on the highway to isolate smaller loops and to tell the tutor which part he means; block
  `// ---- Select`). The **Select** switch in `#hwh` (`gpSelHTML`, action `gpselon`, `st.gpSelOn`, this visit only; canvases get class
  `sel`). While on, a drag on `#hw` or either notation line (`gpSheetQx`: x → place, unsnapped) picks whole beats (`gpCell`, beats of
  `gpBeatQ`) into `st.gp.sel {a,b}` (quarters, unrolled); a click is one beat. Drawn blue on the highway, the notation (`gpSheetEdge`)
  and the strip. Off, the scrub, the notation's click-to-jump and the band click work as before (they check `st.gpSelOn`). The chip
  (`#gpSelChip`, named by `gpSelText`): Loop this (`gpSelLoop`), Ask the tutor (`gpSelAsk`), ✕ (`gpselx`). Beat loops: `g.loopQ
  {a,b,of}` beside `g.loop`, valid only while `g.loop` is the same array (`gpLoopBeats`); `gpLQ()` gives the loop's quarters and
  `gpStart`/`gpEnd`, the highway, the strip, the notation's fade and edges, the loop chip, `tuScreen` and `gpLoopKey` use it; the place
  keeps it as `lq`; `gpPlay` starts a beat loop on its first beat. Anything that sets `g.loop` must assign a new array.
- Timer on the highway (Evan, 2026-12-14): Drill's `timerHTML()` sits in `gpPanelHTML`'s play bar and uses Drill's `met.tlen`,
  `met.endAt`, `met.ending`, `st.tLeft`, `st.timeUp`. `gpPlay` starts it at Go; `gpFrame` at time up sets `g.stopAt` (the loop's
  pass end, else the bar's end), `gpSchedule` queues nothing past it; `gpPause` keeps what's left. A tab or song loop item keeps
  its own `timer` in its set (written on change, read by `exStartNow`).
- Highway practice log (Evan, 2026-12-14; block `// ---- the highway's practice log`): every run is a `LOG` entry like a Drill
  run (`gpLogBegin` at Play, Start together and Tap; `gpLogEnd` from `gpPause`/`gpStop`): `skill` `gp:<fid>:<track>:<a-b|all>` or
  `tab:<slug>:…` (kind `gp`, `gpSkill`), `secs` (paused time not counted), `passes`, `pct`/`bpm` [first, last], `bars`, `song`,
  `acc`, `grade`, `clean`/`cleanPct`. A pass counts when a lap ran from the loop's start to its end (`g.passOk`; `gpSeek` and a
  mid-loop Play make it partial, speed changes don't); time-up at a pass end counts it. Same loop again within `GP_RESUME` (2 min)
  carries on the entry (a stretch). Evan marks a whole stretch, not passes (he picked three answers, 2026-12-14; mockup
  https://claude.ai/artifact/EpDGKtjNVpjZyQPAQ8VdHG): `gpPassHTML` in the play bar (`.pbar.gp` wraps on a desktop) shows passes and
  time and Clean / Mostly / Not yet (`gpGrade`, action `gpgrade`, C key = Clean). Clean on a song loop or tab item sets `g.pend`,
  applied by `gpSchedule` at the next lap; `gpLogPass` then starts a new stretch (`g.noMerge`). `gpRunNow` = the stretch so far.
  Run details (Evan relayed the tutor's ask, 2026-12-15): a highway run is logged from `GP_MIN_SECS` (3 s), not Drill's 15, so a
  short loop (bars 1–3) counts; runs of the same loop within `GP_RESUME` still join one entry, so there are no near-duplicates.
  `gpRunOf` makes one run record per Play-to-stop: `{t0,t1,secs,from,to,passes,part,pct,tempos?}` (file bar numbers via `gpBarNo`;
  `part` = laps begun part way in plus a stop mid-lap; `tempos` = `[[bar,bpm],…]` of the file's tempo changes inside what was played).
  The entry keeps `end`, `part`, `runs` (last `GP_RUNS`, 20), `tempos` (`gpTempoJoin`) and `note`.
- Finger colors (Evan, 2026-12-14): **Finger colors** Off/On in the song header (`saved.gpFing`, action `gpfing`, legend
  `gpFingLegend` beside it while on). `gpFingers(g,srcOf)` (run by `gpBuild`) sets `n.fg` (0 open, 1-4, null dead) on every
  `g.ev` note: a shortest path over hand positions (index at fret p, one finger a fret, a stretch one past either end costs 2, a
  shift 1 + 0.08 a fret, a small pull toward the index on the lowest note); a beat of 3+ fretted notes takes `fingering()`'s
  chord-diagram fingers; ties keep their finger. `g.fgOf` maps the track's own notes (by pass `u`) for the notation's tab
  (`gpFgOf`). While on, heads and ring bars use `GP_FC` in place of degree colors, and the root and out-of-key rings are off.
- Chord lane (Evan, 2026-12-13): `gpChords` (run by `gpBuild`) fills `g.chords` `{q, name, src: 'file'|'notes', arp}` (and
  `{q, none}` where a bar has no chord) from `gpChordTrack`'s beats, falling back to the track on the highway in bars where
  the chord guitar is silent; `gpBarChordList` names a bar (file chord names, else `tuChordName` of the sounding pitches put
  on the neck's current strings by `gpChordFr`, so tuning and capo name right; power chords by `tuPowerName`, the same
  namer song_info and the shape lines use; a bar of single notes = arp). The bass is the lowest note *sounding* (each string's
  real pitch goes in as `m`, so an open A under a fretted low string, or a drop-D track, names right), and a chord tone in the
  bass is spelled from the root (A/C♯ in any key): `cbChordIn` and the tutor's check agree on every name (smoke sweeps it).
  Drawn in a 22px lane at the top of `#hw` (derived names slanted), explained in About this file, sent in `tuScreen`.
- Arpeggio bands (Evan picked the Band look, 2026-12-13; mockup https://claude.ai/artifact/Qp854JdJfPD81q5nuzDRib):
  `gpArpFind(ev, chords, end, midiOf)` → `g.arps` `{name, root, a, b, s0, s1, n, notes}`; conservative rule in its comment and in
  About this file. Drawn behind the notes in the chord root's color; `tuScreen` lists `arpeggiosInView`. Clicking a band on the
  highway (`g.arpHits`, a click not a drag) or its name over the notation (`g.shArpHits`) opens `#gparp` (Evan, 2026-12-14):
  `gpArpShape(A)` = the band's own notes as frets on the open track (from the capo; shapes for tuned-down tracks) in `uprightSVG`
  with fingers and each note's degree in the band's chord (`chordIv`); a second note on a string is an extra dot (`o.more`).
  `gpArpOpen`/`gpArpShow`/`gpArpClose` (✕ or Esc); `gpBuild` and leaving the highway close it.
- Chord name diagrams (Evan, 2026-12-14): hovering (tapping on touch) a chord name over the highway (`g.chHits`) or the notation
  (`g.shChHits`, per canvas `c._ch`) shows it in `#gparp` (`arpPop.C`, `hover` closes on leaving). `gpChordShape(C)`: the frets of
  the beat the name was read from (`C.fr`, kept by `gpBarChordList` as `pl`, on track `C.tri`), else the notes under the name
  (tab names); degrees in the named chord, so a slash bass shows as its degree.
- Other tracks, heard not shown (Evan, 2026-12-14; block `// ---- the other tracks`). The **Others** row under Track
  (`gpBackHTML`, action `gpback`, slider `#gpBackVol`): `saved.gpBack` (off by default) and `saved.gpBackVol` (0-100, default 60). Spotlight row (`#gpSpot`, `saved.gpSpot` 0-100, default 35;
  Evan 2026-12-14): `gpSpotGain` = volume × (1 − 0.65·spot), `gpSpotHz` = low-pass 18 kHz to 700 Hz (exponential); `gpBackApply` updates a playing bus.
  `gpBackBuild` makes `g.bev` (every track but `g.ti`, in `g.bars` playing order, ties merged, kind `d` drum / `b` bass (lowest
  string below MIDI 36) / `g` other; drum notes are GM numbers: GPIF keeps them as `f` with no tuning) and rebuilds itself when
  `g.bars` or `g.ti` changes. `gpQueue` calls `gpBackQueue` (binary search for the stretch), so it uses `gpTimeOf` like the
  track: speed, loops, tempo changes and Play along's nudges hold. Sound: `gpBackTone` (pluck, round bass), `gpDrum` (a noise and
  sine kit). One bus per run (`g.bus`: gain then a compressor); `gpBackHush` fades it on pause, stop, seek and Others off. With
  Simplify on, the others are still every track but `g.ti`. Not with a tab exercise. File instruments, volumes and mutes aren't read.
- Simplified accompaniment (Evan, 2026-12-13: a part to play along with the song on Spotify). The **Simplify** row under
  Track (`gpAccHTML`, action `gpacc`; `GP_ACC`: As written, Roots, Power chords, Strummed chords) sets `st.gp.acc`;
  `gpBuild` makes `g.accTr` with `gpAccTrack(kind)` and `gpTr()` returns it in the track's place, so the highway, playback,
  loops and the tutor all use it. It's built per bar from the chord guitar (`gpChordTrack` + `gpBarChordList`, the chord
  lane's names; the picked track where the chord guitar is silent; a bar that plays on without a new chord holds the last),
  one strike a beat (`gpBeatQ`) and on each change, in the file's bars, repeats and tempo changes. `gpAccVoice(M,P,kind,near)`
  picks frets on open strings `M` (sounding MIDI with the capo, so frets count from the capo): roots = the bass note (slash
  bass) on the three low strings; power = root and 5th (♭5/♯5 kept) plus octave within 3 frets; strum = every tone with the
  bass lowest (perfect 5th optional in 4+ note chords), 3+ strings, at most one muted inside, span 3, 4 fingers (`cbFing`),
  near the last shape; each chord keeps its first shape. Not found → rests, listed in the hint. `gpChords` reads the real
  track (`g.song.tracks[g.ti]`), never the accompaniment. Songs tab: **Simplified accompaniment** (`gpplayacc`) opens the
  file with the last kind (`saved.gpAcc`, default strum); the place keeps `acc`. Sync controls with Spotify (manual: start
  together, tap to align, nudges): see Play along below.
- Play along with a recording (Evan approved the mockup https://claude.ai/artifact/9PWTAfEbNKMJCZo95uWKkw, asking for typed
  nudges too, 2026-12-13; block `// ---------- playing along with a recording`). Manual: fretmap can't hear or control
  Spotify. **Play along** in the play bar (`gpsync`) sets `st.gp.sync` (`gpSyncOn()`): `gpRate` holds 100%, and
  `gpSyncHTML` shows in the left panel under Simplify. Start together (`gpSyncStart`): a bar's count-in to Go (`g.count.t0`),
  the song at Go + the whole-song offset. Tap to align (`gpTap`, T key): four taps on beat 1 of bars from the now line set
  the lap (`t0` = mean of tap − expected time) and it joins on the next bar. Nudges in ms (−10000..10000, typed in
  `.gpms` inputs or −/+ by 10, [ ] keys for the whole song): `saved.gpSync[fid] = {off, from:{u: ms}}`. `off` moves the lap
  live; `from` nudges (keyed by unrolled bar `u`, the now line's section start or bar) are cumulative from that bar on.
  `gpTimeOf`/`gpQAt` wrap `gpTimeOf0`/`gpQAt0` and add them (`gpNudgeAt`); a positive one waits at its bar.

## Evan's rig

Boss GT-1000 into a Focusrite Scarlett 8i6 on Windows. The amp-modelled guitar is on Analog 1 (a browser's left channel).
For Listen, Evan (2026-12-14) runs a clean Send from before any effects into the 8i6's front input 2, which a browser
sees as the RIGHT channel: that is what Listen should analyse, not the GT-1000's USB "DRY" input. Later the same day he said
the clean signal is the 8i6's "Analogue 2" input, which Windows lists as a mono input of its own. The input and channel are
picked in Settings › Audio input; the channel is remembered per input (`saved.lsChs`), and a mono input has none.
Settings text must stay generic, never about this rig (Evan).

## Listen (record takes, check them with Basic Pitch)

Plan Evan approved 2026-12-14: https://claude.ai/artifact/LZBijT7QRk1m1JfP4guZDB. Phases 1+2 are built (record a take of a
Guitar Pro loop, analyse it after it stops, marks on the highway, a suggested result). Phase 3 (feed take summaries to the
tutor) and live marks are NOT built yet; drills got takes 2026-12-16 (see "Views and Drill's takes"). Block `// ---------- Listen` (just before the GP-files-as-songs block), all `ls*`.

- Panel: `lsPanelHTML` in `gpBuilderHTML`, `tabBuilderHTML` (a tab exercise; Evan 2026-12-17: every exercise can switch Listen) and after Drill's rows (fold `listen`): **Record takes** switch (`saved.lsRec`), one line with the input,
  channel and latency and a **Settings ›** chip (action `gplsset`), the level meter (`lsMeter`, dB −54..0; one bar for a mono
  input), and the takes of this loop (`lsTakesHere`: view, play, star, delete with two clicks). The input picker, channel,
  monitor, **Check latency** and the note reader's state are in Settings › Audio input (see "Settings page").
- Inputs: `lsDevices` lists every `audioinput` (labels need mic permission; `devicechange` refreshes). `lsCh()` = the channel
  for this input (`saved.lsChs[lsInKey()]`, falling back to `saved.lsCh`), always `L` for a mono input (`lsMono`: the open
  track's `channelCount`, or `saved.lsChN[key]` from the last open: with discrete 2-channel input a mono device's channel 2 is
  silent). `lsOpen` records the count and posts the channel index to the worklet.
- Latency per input in `saved.lsLat[key]`: `{ms, sd, n, offs, at}` from **Check latency** (`lsLatCheck`: 4 count-in + 16 clicks
  at 80 bpm, muted strums, `lsOnsets` + median, `lsLatFrom` also returns the kept offsets), plus `set` when set by hand
  (`lsLatSet`; equal to `ms` clears it). `lsLat()` = `lsLatOf(lsInKey())` = `set` ?? `ms`. A take keeps `lat` and `inp`;
  changing an input's latency re-marks its takes (`lsRemark`: `m.lat`, `m.sum`, written back with `lsPut(m,null)`; Evan's
  choice was asked, the recommended re-mark was built).
- Audio in: `lsOpen` = getUserMedia channelCount 2, echoCancellation/noiseSuppression/autoGainControl off, on the app's own
  AudioContext; an AudioWorklet `fretmap-tap` (`LS_WORKLET`) posts blocks stamped with `currentFrame`, so a take lines up with
  the click and the highway with no guessing. Every 16 render quanta it also posts `{lvl:[L,R] peaks, wv}` (`wv`: the picked
  channel's peak per 128-sample quantum) for the meters and Settings' waveform (`setMonTap`).
- Input gain per input: `saved.lsGain[lsInKey()]` in dB (0 to `LS_GMAX` 40, missing = 0), `lsGain()`, `lsGainText()` ("+12 dB").
  `lsOpen` puts a GainNode (`LS.rec.gain`, discrete channels) between the source and the tap, so the meters, the clip lights,
  the waveform, recorded takes, the latency check and Basic Pitch all get the boosted signal; `lsGainSet` moves it live
  (`setTargetAtTime`), no reopening. The Listen panel's Input line shows it beside the channel and latency (no slider there).
  The one `getUserMedia` (in `lsOpen`) already had echoCancellation, noiseSuppression and autoGainControl off.
- A take: `lsBegin` (hooked before every `gpSchedule` start: Play, Start together, Tap) → `lsExpect` (from `gpQueue`, the notes
  each lap/pass will play, with dead/ghost/legato/bend flags) → `lsEnd` (from gpPause/gpStop) saves it. Store: IndexedDB
  `fretmap-takes` (`meta`, `audio`); Opus VBR via WebCodecs `AudioEncoder` in our own Ogg muxer (`lsOgg`, `lsCrc`), WAV
  if the browser has no Opus encoder. `lsTidy`: newest `LS_KEEP` (20) per loop plus starred, `LS_CAP_MB` (1 GB) total.
  Takes (audio) never leave the browser: not in LOG, Gist, backups or the tutor. Since 2026-12-15 the tutor gets a take's check
  (counts from `m.sum` and the bars not clean per pass, `tuListenOf`/`tuListenBars`) inside the text of the result it belongs to.
  Since 2026-12-16 it also gets the take's timing (Evan: the tutor must see how early/late he was): `lsTiming(R)` (pure: hits only,
  a chord once at its first string, ms after latency, + = late) gives avg, spread, early/late counts, per pass, per bar, drift
  (first vs last third, ms per minute) and the furthest-off notes; `tuTiming(m)` words it with bar and beat (`tuCount`) when the
  take's file is open. `lsRFor(m)` caches the marks. TU_PROMPT_V 22 says how to read it.
- Model: Spotify Basic Pitch (Apache-2.0) graph model + TensorFlow.js 4.22.0 (core, converter, wasm backend), pinned on
  jsDelivr (`LS_CDN`, `LS_FILES` with SHA-256 each), fetched lazily the first time, kept in Cache Storage `fretmap-listen-v1`,
  run in a blob Worker (`lsWorker`, `lsWorkerMain`: `lsResampler` to 22050 Hz, `lsAnalyzer` windows of 43844 samples,
  hop 36164, per-window times so frames don't drift). To bump a version, change `LS_FILES` paths and hashes together.
- Matching (`lsMatch`, pure, tested): per pitch, one heard onset per expected note in ±`LS_WIN` ms (narrowed by half the gap
  to neighbours), chords get `LS_STRUM` extra and are timed by their first string; latency (`lsLat`) and `LS_BP_OFF` are
  taken off first. Results per note: ok / early / late (`LS_OK` ms) / missed / wrong (a neighbour semitone heard, own pitch
  not) / unsure (hammer-ons, pull-offs, ghost and dead notes, octave-doubled chord notes). Extras ignore overtones, ringing
  notes and quiet hiss (`LS_GATE` dB under the take's loud level; Basic Pitch invents notes in hiss). `lsSum`/`lsSumText`
  give the bars' grades and the one-line summary; `lsSug` outlines the suggested Clean/Mostly/Not yet (class `.rg.sug`)
  in `resultHTML`, never picks it.
- Latency guess and why notes were missed (Evan, 2026-12-16: many notes missed with a fine-looking level; the input gain does
  reach the recorder and the model, and Basic Pitch is level-blind, so the gain wasn't it). `lsMatch(meta, lat)` with `lat` null
  (callers pass `m.lat||lsLat()||null`: the input's latency was never checked) uses `lsLatGuess`: per written note the strongest
  onset of its pitch in -60..400 ms, the busiest 10 ms bin, the median near it (needs 6 notes and a third of the take); an
  explicit 0 stays 0. `R.guess`/`c.guess` → the summary says "latency N ms, guessed from this take". Each missed note gets
  `why` (`off` heard but outside the window, `oct` an octave off, `weak` under `LS_ON`, `quiet` under the hiss gate, `none`);
  `lsSum` counts them in `c.why`, `lsWhyText` adds "(…)" after "N missed". The take bar's ⤓ (`gplssave`, `lsSaveTake`) downloads
  one JSON file (meta with expected notes and candidates, audio base64) so a real take can be run through the model offline;
  its tooltip shows the playing level the reader saw (`m.lvl`, `m.peak`).
- Showing a take: `lsView` sets `LS.R`; `lsMarks` (in `gpHighway`) rings notes and labels ms, `lsTabMark` (in `gpSheetDraw`)
  colours tab frets; `lsBarHTML` (in `gpPanelHTML`) has the summary, the pass stepper and Play take (`lsPlayTake`, which drives
  the highway from the take's clock). Exercise history rows get ▶ (`gplsopen`) when `LS.byE` has a take for that entry.
- Tests: `tests/listen.js` (in `npm test`, about 2 s): matcher cases, Ogg/CRC, latency onsets, resampler, a recorded loop
  in jsdom, store/view/star/tidy/delete, mic refusal. `tests/listen-model.js` (regression, about 80 s): synthesizes a take
  of the highway-demo loop with planted mistakes and runs the real model on TensorFlow.js CPU in Node (dev dependencies
  pinned to 4.22.0; model files cached in `node_modules/.cache/fretmap-listen`).
- Real-browser check: Playwright + Chrome with a fake getUserMedia (a MediaStreamDestination fed by a synth); routes
  jsDelivr to local node_modules files. Not yet checked: Evan's real input, his latency, distorted patches, CPU load.

## Views and Drill's takes (Evan, 2026-12-16)

Evan: non-tab drills get the automatic takes, and any drill can be toggled between the highway and the fretboard with the
surroundings at parity. Rule kept: the toggle swaps only the centre display; each context keeps its own surroundings (Drill's rows,
tab, loop, ramp, timer, results; a file's header, strip, Track/Others/Simplify, Listen).

- Drill's takes (block `// ---- Drill's takes`, `ls*D`): `lsBeginD` from `startMet`, `lsEndD` from `stopMet`/`pauseMet`; `lsExpD(t,k)`
  is called where `schedule`/`pschedule` queue each step. A take has `src:'drill'`, `skill` = `skillNow().id`, `eidsD` (every run logged
  during it, pushed in `logStop`), pass = `T.pass` (+1 in `passEnd` and in `regen` while playing). exp rows gain a 12th field, the step k;
  q = `lsQD(k)` (quarters from the line's start), u = its bar, strings 1 = high e. Strums: the strings `rstrum` sounds (up = top four),
  chucks flagged dead (unsure). `lsBeginT` is the shared begin. `lsHere`, `lsTakesHere`, `lsPanelHTML`, `lsBarHTML`, `lsShow` and
  `lsShowBar` branch on `lsDrillOn()`; Drill's Listen fold is appended to `builderHTML()` in `renderEx`; marks on Drill's tab:
  `lsTabMarksD` (classes `lsk ok|early|late|miss|wrong` on the fret `<b>`); suggestion `lsSugD` on `cleanChip` (id `runres`).
  `tuEntryText` adds `tuListenOf` for Drill runs; `tuListenBars`/`tuTiming` say "bar N of the line". Live tally `dTally` (#dtally);
  Drill keys: C = Clean (`canClean`), + − zoom when `dhOn()`.
- Drill on the highway (block `// ---- Drill on the highway`, `dh*`): `saved.dView==='hw'`, `viewSeg()` (action `dview`) in the desktop
  toolbar and the phone ⚙ sheet. `dhSong` makes a tab-shaped song from `st.seq` (`dhNotes`; two passes when `dhSameNext()`), `dhGet`
  builds it with `gpBuild` into `st.dh` (`drill:true, tab:true, off:true`, so `gpView()` stays false), `dhDraw` points `st.gp` at it and
  calls `gpHighway` (labels via a temporary `saved.gplab`: notes, `fing` = finger numbers, else key degrees). The place is `dhCur()`
  from `st.dhAt` (set in `draw()` per step and count). `gpHighway` and `gpMarkBars` defer to it while `dhOn()`; a capture listener on
  `.neck-box` swallows pointer/wheel on the highway canvases (they'd move a file) except Ctrl+wheel zoom. `#hwh` = `dhHwhHTML`.
- A file or tab exercise on the fretboard (`gv*`): `saved.gView==='neck'`, seg `gpview` in `gpHwhHTML`. `gvNeck()`; class `gpn` on
  `.neck-box` (with `gp`) shows the neck in the highway's place (CSS `order`); `gvDraw` (called by `gpHighway`) lights the notes at
  `g.cur` and fades the next beat's (`faint`), redrawing only when `g.gvKey` changes. Neck clicks do nothing then.
- Tests: tests/listen.js "drill …", "view: …" and "file view: …" checks.

## Jam (free play, Evan 2026-12-16)
Plan: https://claude.ai/artifact/DL1y8eVkub94pg8eW6PwFu. One `// ---------- Jam` block (after Listen, before Guitar Pro files).
- **Record**: `#jamBtn` in the header opens `#jamPop` (Record / Stop, earlier jams). `jmStart` makes a Listen take with `src:'jam'`,
  `skill:'jam:'+id` (each jam its own tidy group), `tune`, `capo`, `hint` (Position at the top). It ends only with `lsEnd('jam')`:
  the highway's gpStop/gpPause calls to `lsEnd()` leave it recording. Audio stays local, like every take.
- **Notes**: `lsAnalyzer` also tracks whole notes (`nStep`, onset ≥0.5, frame ≥0.3, 11 quiet frames allowed, ≥8 frames) →
  `r.notes` `[midi, ms, len ms, loudness]` → `meta.notes` in `lsEnd`. `lsEnd` skips matching for jams and hands them to `jmDone`.
- **Reading** (pure, tested in tests/jam.js; numbers from Evan's five test takes are in its header): `jmClean` (drop 12/19/24
  semitones over a louder note within 40 ms, loudness <50, under E2 = hum), `jmEvents` (40 ms), `jmFrets` (Viterbi over the first
  finger's fret), `jmTempo` (best grid unit 110–1000 ms, least squares; 8ths/16ths/quarters, or a shuffle when the triplet grid's
  middle step is nearly empty; swing; drift), `jmAnalyse` → `meta.jn` (events on a 16th grid, key via `keyRank` plus a
  blues/Mixolydian check and the "G♯ may be a bent G" caveat, chords per bar, phrases, summary lines, `map` for playback).
- **Showing**: `jmOpen` works like `tabOpen`: `st.gp` gets `tab:true, jam:id`, the song from `jmSong` (4/4, standard lengths with
  ties; a shuffle is written as straight 8ths). `gpView` shows a jam with no exercise open; the builder is `jmBuilderHTML`;
  `lsHere`/`lsView`/`lsBarHTML` treat `src:'jam'` (▶ Take plays the recording, no marks). `gpLogBegin` and `lsBegin` skip jams.
  ✕ = `exEnd()` → `tabPutBack`. Key at the top follows the jam (Mixolydian for blues).
- **Keep**: `jmKeep` turns the loop (or bars 1–8, ≤16) into a `tab` item in a new session (`from:'jam'`), checked by `tabParse`.
- **Tutor**: only jams sent with Send to tutor (`st.tu.jam`): `c.jam` (summary), pill `jam`, tool `take_info` (bars, ≤16).
  TU_PROMPT_V 24.
- Not yet tried by Evan on a live recording.

## Settings page

Evan, 2026-12-14 (mockup https://claude.ai/artifact/1KTEJzwTboCk2YzToowm9L, his comments: show one section at a time in place,
list every input, generic text, plain label/control rows with help in tooltips). Block `// ---------- the Settings page`
(just before `window.__fretDebug`), names `set*`, `SM`.

- Entry: `#setBtn` (gear, `ICONS.gear`) at the right of the header. `st.setOn` (this visit only); `setOpen(sec)` stops Drill
  and pauses the highway, `setClose(quiet)`. `render()` calls `setShow()`, which toggles `.app.m-set` (every child of `.app`
  but the header, `.modes` and `#setpage` hidden; wide grid area `set`), clears the tab buttons' pressed state and redraws
  with `setRender()` unless a text box, select or number box in the page has focus. A tab button closes it (`setMode`), as do
  Back (`data-sa=close`) and Esc. History: `navNow().set`; closing steps back like the sheet and glossary; `st.navSelf` makes
  the popstate of our own step back harmless if something reopened meanwhile. `typingIn` is true while Settings shows, so the
  global shortcuts (space, arrows, 1-5) stay off.
- Sections (`SET_SECS`, `saved.setSec`): links on the left show one section at a time in the same place (no scrolling).
  Rows are `setRow(label, control, tag)`; `setTag` is the "Also …" pill for controls that also live elsewhere. Actions are
  `data-sa` on `#setpage` (its own click/change/input listeners); `onClick`/`onChange` and `tuClick` are attached to it too,
  for `syncHTML`'s `lg*` buttons and the tutor's `data-tu` form.
  - Audio input: `setInHTML` (device select `#setIn` → `lsInPick`, ↻ `lsDevices`, channel seg → `lsChSet` with small meters
    `setChLv0/1`, or "Mono"; Input gain (Evan, 2026-12-15: a quiet input): range `#setGainR` + number `#setGainN` 0 to `LS_GMAX` (40) dB,
    `input` → `lsGainSet(v,true)` live, `change` saves; **Auto** (`setGainAuto`) puts the loudest peak of the last 4 s before gain
    (`SM.rbuf`) at about −12 dB; `#setGainW` (`setGainWarn`, each monitor frame) says "Clipping, lower the gain" when the picked
    channel reached 0.99 after gain in the last 2 s (`SM.gT`), or that the input clips before fretmap when it did before gain
    (`SM.rT`, the level over `lsGainNow()`); a click clears it; Record takes → `lsRecSet`; note reader `lsStatus`), the monitor `setMonHTML` (meters −54..0 dB
    with the −18..−6 zone, peak held 1.5 s, clip lights latched at ≥0.999 until clicked, `#smWave` = the last 4 s of `SM.buf`,
    a status line), latency card (`setLatSync`: value, source, range `#setLatR` + number `#setLatN` → `lsLatSet` on change,
    Check latency, Use measured, 16 bars). The monitor opens the input with `lsOpen` (Start, or automatically when Record takes
    is on); `SM.mine` means Settings opened it, and `setMonDone` closes it on leaving unless Record takes, a take or a check
    needs it. `lsShow` also refreshes these parts. `setMonFrame` runs on rAF only while the section shows.
  - Sound and backing: Sound, Click and Play the notes (`D.click`, `D.notes`), Others (`saved.gpBack`, `#setBackVol`),
    Spotlight (`#setSpot`), Play along nudges per file in `saved.gpSync` (name via `gpSongOf`, Clear).
  - Tutor: `tuSetHTML()` (the only place the form shows now; rows with the same ids, `data-tu` actions). The tutor's ⚙
    (`data-tu=set`) opens it; without a key the tutor column shows one line and an Open Settings button. `tuRender` and
    `tuVShow` refresh the section.
  - Sync and storage: `syncHTML()`, the Guitar Pro files kept (`st.gpFiles`, Manage in Songs opens `st.songPane='files'`) and
    the takes' share of the cap (`LS.used`, `saved.lsCap || LS_CAP_MB`; read-only, no control).
  - Display: layout (`saved.layout`, `applyLayout`), highway dots (`saved.gplab`), finger colors (`saved.gpFing`).
- Tests: `tests/listen.js` "gain:" checks (processing off, the GainNode in the chain and live, kept per input, meters after gain,
  the two clip warnings, Auto, Listen's line) and "settings:" checks (Listen's Settings › opens Audio input, channel per input, mono, latency by hand
  and back, peaks and clip latch, every section on its own, sync moved, Back); smoke.js reaches the tutor form through it.
- The worklet loads from a blob: URL, falling back to a data: URL: opened as a file (origin null) a blob: worklet fails. Before the microphone is allowed the browser lists one unnamed input (shown as Default); the list is read again when access is granted (getUserMedia, permissions onchange, devicechange).

## Exercise results (one place for every exercise type)

Evan, 2026-12-14: one result UI and one progress text for every exercise, so a fix lands everywhere. In the practice log section,
`// ---- how a run went`:

- `RESULTS` (Clean, Mostly, Not yet), `gradeOf(e)` (old entries have only `clean`), `gradeEntry(e, v, bpm, pct)` (sets or takes back
  `e.grade`, and `e.clean` = the bpm it was clean at, which every ✓, `bestOf` and goal check read).
- `resultHTML({grade, passes, secs, act, id, off, tip, note, nk})`: the tally (passes · m:ss, class `.rtime`), the three `.rg` buttons
  and, with `nk`, the comment box `.rnote` (`data-note` `gp` → `gpNote`, `run` → `runNote`; up to `RUN_NOTE_MAX` 200 chars, kept as
  `e.note` on input, saved on change; Evan, 2026-12-15). `noteFocus`/`noteRefocus` keep its focus and caret through `render()` and
  `renderGpPass`. Session history rows (`runRowHTML`) show the comment.
  Drill's play bar uses it after a run (`cleanChip`, action `grade` → `gradeRun`, on `lg.last`); the highway uses it for a stretch
  (`gpPassHTML`, action `gpgrade` → `gpGrade`, which adds the session loop's speed-up). Never build another Clean button.
- `stepProgress(E, s)` → `{done, frac, text}`: one step's own progress, used by the exercise header (`builderHTML` passes the live
  setup, `{...captureBuild(), goal}`), the quiz header, the session list (`exItemHTML`) and the tutor's session history. A Drill
  step = runs of its setup in any key and box (`setupRun`): best clean bpm against the goal, else the last result. A loop = its
  speed against the top. `exProgress` (n of m chips ✓) is only the library's breadth (Your songs, the tutor's overview).
- Choice names: `rowLabel` names your own progression or a song's chords by name (`choiceProg`), never `mine-…`.

Exercises tab layout (Evan approved layout A, 2026-12-14; mockup https://claude.ai/artifact/8LT9VpMCuauqQ8Ha6ok7vj), block
`// ---- the Exercises tab`: left = `.expick` (the started, unfinished session last played; action `expick`), `#exFind` (`st.exQ`, redraws
`#exGroups` only), `exGroupsHTML` (sessions by `routineSong(r)`, `foldAt('exg:<song|none|done>')`, which start shut unless they are
the open session's song); `.exmain` = the session (steps in a grid of cards that fills the width, each with its `.exkind` from
`tip.kind`, Focus / Move on when in `exItemHTML`, How to use in fold `exhow`, Open the song = `exsong`), then `.exlib`: `sessRuns(r)`
(entries tagged `rid`/`uid` by `exTag()` in `logStop`, `gpLogBegin`, quiz entries; older ones matched by `stepRun`) and Sync and
backup. The library is `exQuickAdd(r)`: a + right before Edit (and before Done in Edit) that opens dropdown `st.pmenu='exqa'`
(`.exqa-m`: Starting points, Yours, Ear, each with Try / + Add / ✕ for yours, then + Build an exercise); an add closes it, Esc too,
an `exudel` keeps it open to confirm (Evan, 2026-12-17: the old folded library at the page foot opened into empty space). On a desktop the panel doesn't scroll (Evan, 2026-12-14: the page scrolling with a long
list hid the session): the list and `.exmain` each scroll on their own; check with 24+ sessions at 1440 and 2560 wide. `routineSong`: `r.song` if
set (`''` = none, from Edit's `#exSong`; `tuAccept` saves `tuAbout().song`), else a song loop's file, a song's chords, or a song named in
the session or its progression. `itemLabel` names a step by its own progression, `Song loop, bars a–b` or `Tab: name`.

Tidy up (Evan, 2026-12-17; mockup https://claude.ai/artifact/NmgeKjEDQFEFZbAiofGisn, `src/js/exercises/tidy.js`): **Tidy up…** under
+ New session sets `st.tidy`, and `.exmain` shows `tidyHTML()` in place of the session and library. `tdItems()` lists sessions (`r:`),
your exercises (`u:`), your progressions (`p:`) and jams (`j:`, from `jmList`) with maker (`from:'tutor'`), last played (log entries'
`rid`/`uid`, a progression's id inside the skill id) and sessions using it. Search `st.tdQ` (`#tdFind`, every word in the row; typing redraws only `#tdBody` = `tdBodyHTML()`, so the box keeps focus), filters `st.tdF` (kind, by, when), picks `st.tdSel` (Select all `.tdsel` picks every row shown, or unpicks them when all are; aria-pressed true/mixed/false), actions
`td*` (`tdAct`, called from `onClick`). `tdDelete` does what the single deletes do (session `gone` + items cleared, exercise `gone` and its
steps taken out, `mineDelete`, `lsDel` for a jam) and keeps copies in `st.tdUndo` (a jam's audio bytes too) for **Undo** this visit.
tests/jam.js "tidy:" checks.

Single deletes on the session page (Evan, 2026-12-18): a red trashcan `.extrash` (`exrm`) in the session header asks first
(`st.exConfirm`, the same `.exconfirm` as Edit's Delete session); `exrmyes` keeps a copy in `st.exRmUndo`, and the top of the page
shows "Deleted X. Undo" (`exrmundo` puts it back, not gone, and opens it). Every step card has a ✕ (`exdel`) outside Edit too,
with the same `st.exUndo` / `exundo` line under the list. smoke.js "outside Edit" checks.

To add an exercise type: give it an entry in `EXS` (or an `exOf` case like `GPLOOP_EX`/`TAB_EX`), log its runs as `LOG` entries with
`bpm` (or `pct`), `secs` and `passes`, show `resultHTML` in its play bar with its own action calling `gradeEntry`, and add a
branch to `stepProgress` only if "best clean tempo against the goal" doesn't fit it.

## Commits

- Run `npm run build`, then `npm test` first. Stage only the files you changed (the src/ files and the rebuilt index.html).
- Message style: a short subject naming the area and the change (for example `Drill: loop a section of the tab`),
  then a body in plain words saying what the player now sees.
- Do not push.

## Tutor (Claude)

- Added 2026-12-13 at Evan's request. Section `// ---------- the tutor` (functions prefixed `tu`), just before `window.__fretDebug`.
  The header's speech-bubble button (`#tutorBtn`) shows `<aside id="tutor">`: a fixed column on the right on a desktop
  (`html.tu-on` pads `.app`), the whole screen on a phone. `saved.tutor`, `saved.tuModel`, `saved.tuScope`, `saved.tuAbout`.
- The browser calls `https://api.anthropic.com/v1/messages` with `fetch` (`tuPost`), headers `x-api-key`,
  `anthropic-version`, `anthropic-dangerous-direct-browser-access: true`, plus the server-side fallback beta (dropped
  automatically if the account refuses it). No SDK. Default model `claude-opus-5-5`, effort medium; the system prompt
  (`tuSystem`, built from the builder's own lists, plus a walkthrough of what the player sees and `TU_EXAMPLES`, whose
  rejected items smoke.js checks against `tuCheck`; update the walkthrough when the behavior it describes changes) must stay byte-stable (no times, no state): it carries a 1h
  `cache_control` breakpoint (tools + system, ~2.7k tokens, above the 512 minimum), and a top-level 1h `cache_control`
  caches the conversation as it grows. The volatile context goes in user messages, only when it changed (`ctxSent`), and then only its changed parts (`tuCtxDiff`: top-level keys and `song.*` one by one, against `st.tu.ctxParts`; whole for a first context, another song file, or when most of it changed), so a speed or loop change doesn't resend the bars.
  `tuAddUsage` prices cache reads (0.05x input) and 1h/5m writes (2x/1.25x); totals in `fret-claude-usage`, the last
  reply in `st.tu.last`, shown in Settings › Tutor and on the model pill's tip. With no key nothing is sent.
- Hangs and failures (Evan, 2026-12-18, after a request that never answered): each message gets an AbortController
  (`st.tu.ctl`); the Send button is Stop while busy (`data-tu=stop`). A call with no reply in `TU_STALL` (150 s; the longest
  logged call was 28 s) is aborted; a local tool gets `TU_TOOL_MS` (60 s, then an error result) via `tuAbortable`; after
  `TU_ROUNDS` (12) lookup rounds tools answer with an error and past `TU_ROUNDS_MAX` (16) the message ends (retries carry
  `rounds` on). `tuPost` turns every failure into `tuErr(kind)`: key (none/401), perm 403, credit (402 or "credit balance"),
  model 404, long (413/"prompt is too long"), rate 429 (retry-after), busy 5xx/529/garbled, net (offline/fetch failed),
  plus stall, loop, stop. A failed message is rolled back whole (api, msgs, context), its text goes back in the box
  (`st.tu.refill`) and the error shows `tuErrActs`: Retry (`data-tu=retry`), Settings › Tutor, platform.claude.com, or New
  conversation. The key is read on every call, so a key changed in Settings is used at once; a removed key keeps the
  conversation and the message. `#tuBusy` (`tuBusyText`, ticked each second) says what it's doing ("Waiting for Claude's
  reply", "Lookup round n of 12: fretmap is running …"), the time, and this conversation's cost (`st.tu.conv`, also on the
  model pill, reset by ↺). smoke.js "tutor hang" fakes each case.
- One song, one sitting (log 2026-12-17: a 4-hour, two-song conversation resent ~88K tokens a call once the cache lapsed):
  `tuFreshWhy` starts a new conversation (`tuFresh`, keeps the screen's messages, adds a note, logs `kind:'fresh'`) when a
  different song file is open than the conversation's `st.tu.song` (`tuSongNow`) or after `TU_IDLE` (30 min); the first
  message then carries one line to the tutor with the last thing said and answered.
- Replies: the system prompt asks for a one-sentence answer, short "- " lines, **bold** bars and a last "Offer: " line;
  `tuParas` renders those (the offer becomes a "Set it up" button on the latest reply). The column's width is `saved.tuW`
  (CSS `--tuw`), set by dragging `.tu-grip` on its left edge.
- Learning a song's chords: the context's `chordsToLearn` (`tuChordPlan`: chords in song order with repeats collapsed as
  ×n, the hardest changes ranked by `tuChangeCost` from `fingering()`: fingers that stay, fingers that move, hand shift,
  barre; `tuFeel`: the chord track's strums on a 16th grid and the closest `RPAT` patterns). The default session is each
  chord once (newProgression may not repeat a chord three times in a row), the hardest changes back and forth, the real
  order, then the song loop. A prog/tones item's `chords` picks newProgression bars (2-16, any order); Accept saves each
  distinct pick as its own progression. Any of the 21 strum patterns may be pinned.
- Chord names (`tuChordErr`): a name must spell exactly its frets' notes (only the perfect 5th may be missing; a bass
  other than the root needs the slash). A refusal lists fretmap's own names for the frets (`tuChordNames`, over `TU_SUFS`)
  so the tutor's one automatic retry can pick one. `CHORD_SUF` reads madd11, m7add11, m11, 11, 6sus2, 7sus2, maj7sus2,
  maj7add11 too.
  `tuChordErr.slashFix`: a claim or newProgression bar named by its root over another bass (D for x-x-x-2-3-2) is renamed
  (D/A) and said in the checks, not refused (log 2026-12-13/17); wrong notes are still refused. `parseChord` reads 6/9.
- Shapes: a reply line "Shape: <frets> | bar <n> | <caption>" is drawn by `tuShape` with `uprightSVG` and `fingering()`, only if
  it's within four frets and four fingers and, with a bar, every fretted note is played in that bar on the open track;
  otherwise a quiet "Shape not drawn: why" note shows, the rest of the line stays as text, and the tutor is asked once
  (as fretmap, not the player) for the corrected Shape lines. `tuFindFrets` finds the six frets anywhere in the line
  (dashed, spaced or compact; two-digit frets need separators) and refuses none, two, more than six values or all x.
- Keys: `typingIn(target)` (text inputs, textareas, selects, contenteditable, anything in `#tutor`) stops the global
  shortcuts (space = Play, arrows, 1-5); use it in any new global key handler. `tuRender` restores `#tuIn`'s focus,
  caret and draft (`st.tu.typing` follows focus in and out of the box). The offline artifact copy
  can't reach the API.
- Tab exercises (`TAB_EX`, id `tab`, the `// ---------- a tab exercise` block): a tab `{name, tempo, time, tuning, capo, bars}` whose
  bars are text beats `<length>:<notes>` (`8:6/0+5/2`, string 1 the highest; h, s, b1, ~, pm, =, x). `tabParse` checks it
  (bar sums, one note a string, a hold-able span, h/s need a next note); `tabSong` makes a gpRead-shaped song, `tabOpen` puts
  it on the highway as `st.gp` with `tab:true`, keeping the open song file in `st.gp.keep`; `tabPutBack` (from `exEnd`, the
  next exercise, ✕ or opening a file) restores the file, key and tuning. `gpLoopS`/`gpLoopApply`/`gpGrade` serve both
  song loops and tabs. The tutor: item `ex:'tab'` (title, tempo, time, bars, from, to, step; `tuSetOf` adds the neck's
  tuning and the track's capo), `song_info` what `tab` (`tabFromSong`: the open track's bars as tab, `simplify` beats,
  first_note, top_note, bass_note, no_effects done in code), `tabAscii` draws it on the card and in the builder. Tools and
  `tuContext` read the song file (`st.gp.keep`) while a tab plays, and so do `tuCheck` and `tuItems` for a song loop (`tuSongGp`). Evan asked for this to build up to hard songs step by step.
- Session commentary and kinds (Evan: say how to use a session; keep chords and single-note lead apart, and build up leads
  over their chords): `propose_session` takes `how_to_use`, each item `focus` and `move_on` (`TU_TALK`, allowed on every
  item; edit_draft can set them). `tuGuideErrs` asks for them once in `tuCall` (not in `tuCheck`); a second proposal
  without them still shows. `tuKind` labels each item chords, lead, bridge (Lead over the chords: tones, prog plan
  line/tones/mix) or song (`TU_KIND`); `tuCheck` refuses a session that switches between chords and lead more than once,
  and checks the commentary like the reply (notes, strums, bpm, %). The card groups items by kind under headers and shows
  How to use it, Focus and Move on when; `tuAccept` saves `tip:{kind,why,focus,moveOn}` per item and `how` on the routine,
  and `exTipHTML` shows them in Drill's exercise header (and the song loop's / tab's). `song_info` what `lead_over_chords`
  (`tuLeadOver`, `tuChordsUnder`): each note of the open track with its role in the chord sounding under it (degree, or
  passing), and the share of chord tones. A tab can carry `chord_names` (per bar, `Am F@3`), checked in `tabParse`,
  drawn over the tab by `tabAscii`, and named over the highway (`song.tabChords`, `gpChords` with `chordSrc.from:'tab'`);
  `tabFromSong` fills them from the chord track.
- Tools besides `propose_session` (`TU_TOOLS_MORE`, run in `tuRunTool`; `tuCall` loops, up to 12 rounds a message): `song_info`
  (`tuSongInfo`: chords from `tuChordTrack` = `gpChordTrack`, the chord lane's guitar, falling back to the open track in bars where it plays none, said in `fromYourTrack`; chords each once and the song order, hardest changes, strum feel with each pattern's steps), `exercise_options`
  (`tuOptions`), `edit_draft` (`tuDraftOps` on `st.tu.draft`: name, progression_from_song, progression, add, set, unset,
  remove, move, clear; a change that makes its item invalid is refused, and every answer shows the draft as the card
  will, from `tuDraftView`). `propose_session` with `use_draft:true` proposes the draft. Evan wants generic tools plus
  recipes in the prompt (chord tour, change pairs, song order, song loop), not fixed templates.
- One function, `tuSetOf`, turns a tutor item into builder settings for the check, the card and the saved session, so
  they can't disagree (`rpat:'boom'` becomes `sbg:'boom'`; boom-chuck is not an `RPAT`). `tuCheck` requires `rpat` when
  the plan strums and refuses `rpat`, `pick` or `pattern` where the plan ignores them; it also refuses a reply that
  names a strum or a bpm/% the session doesn't use. `tuStrumText` spells a strum's steps for the card and the tools.
- Screen (`tuScreen`, `tuScreenText`): sent with every player message, after the cached prefix: what the screen shows
  now (tab, the focus bar, Drill's state, tempo, bar and beat, tab loop, the count, the builder rows, chord tiles and the lit
  one, the session item, Explore's clicked note or chord, the quiz, the highway's file, bar, zoom, bars in view, loop and speed (with the song header in place of the focus bar),
  the neck's frets in view and every drawn dot read from the neck's cells with its label and look, the tutor's open
  proposal and drawn diagrams, any `role=alert` notices), with a timestamp and "Changed since your last message"
  (`st.tu.scrWas`). Capped at `TU_SMAX` (faded dots dropped first). Shown in "What the tutor is sent"; the log keeps
  only its size and hash (`state.screen`). Each part is read inside `safe()`, so one broken reader can't stop a send.
  smoke.js checks it against the page (tempo, item, lit tile, dot count). Add new on-screen state here.
- Results as the tutor reads them (2026-12-15): `tuEntryText(e)` gives exact local start and stop times (`tuSpan`), length in seconds,
  start and stop bars, whole and partial passes, speed, the file's tempo changes, the mark, the comment, each run, and Listen's check
  or "no take recorded". `practice_history` recent lists them with their entry `id`; the context's `song.yourRecentResults` has the
  open track's last 5, and each take's timing line (`tuTiming`). The prompt's run rules line says what's logged (TU_PROMPT_V 22).
- Context (`tuContext`): the focus, the loop's bars as a beat grid (`tuBarGrid`: each note and rest with its count, "2 &",
  "3 e", "1 trip", and its written value; gpRead keeps each beat's `v`, `dot`, `tup` for it) as `{string,fret}` (string 1 = high e) on the open track, the other
  guitar track's chords per bar (`tuBarChords`: named with Explore's `cbNameIt`, changes inside a bar with their count,
  arpeggios, any tuning), the song's facts (`tuSongFacts`: key signature, fretmap's key with how sure and any key changes, or the player's key, tuning, capo, tempo
  changes, meters, sections from markers, play order with repeats), Drill's setup without a file, and clean counts per exercise. The conversation (`st.tu`)
  lasts for the visit.
- Output: the tool `propose_session` (`TU_TOOL`). `tuCheck` validates it (fields per exercise in `TU_FIELDS`, values
  from the builder's lists, positions from `positions(cur.key)`, `tuChordErr` for chord names against frets, claims
  `inScale`/`inPosition`/`interval`/`chord` recomputed); a failure goes back once as an error `tool_result`, then is
  refused. Notes in text are drawn by `tuNoteHTML`, never named by the model. `tuAccept` writes `LOG.routines` (and
  `LOG.progs` for a new progression) and starts the session. Items carry `key`, `fam` and `mode` so they play in the
  key they were made in (`applyBuild` reads `fam`/`mode`).
- Song loop: session item `ex:'gploop'` (`GPLOOP_EX`, not in the library): `set` = file name, track, `a`/`b` (bar
  numbers), `from`/`to`/`step` (% of the file's tempo), `now`. `gpView` shows the highway for it; `gpLoopApply` sets the
  track, loop and speed; `gpGrade` (Clean) steps the speed and marks the item done at the top; without the file,
  `gpLoopNeedHTML` asks for it and `gpOpenFile` hands back to `gpLoopOpened`.
- Memory (Evan, 2026-12-13: leverage the conversations, not just the exercise history, with an easy way to correlate the
  two; block `// ---- the tutor's memory`). `tuAbout()` tags each message with what was open (song id and name, file, the loop's
  or view's bars, the chords in them, Drill's skill id, the session item, `after` = a result played in the last 20 minutes).
  `tuSend` passes the reply to `tuHReply`, which keeps its gist (`a`) and the reply's `Note: ` line (`note`); `tuParas` shows
  that line as "Remembered: …". Results link back: `logStop` calls `tuLinkEntry` (the conversation whose proposal the running
  session came from, otherwise one within `GAP` before it) and `gpGrade` calls `tuLinkLoop`. Tools `practice_history`
  (`tuPractice`: recent, tempo_trend, stale, hardest_changes, each worked out from `LOG` plus the notes) and `recall`
  (`tuRecall`: BM25 over said, answer, note and tags, other conversations only, each with `tuConvResults`). The context's
  `notesAboutWhatIsOpen` (`tuNotesHere`) carries earlier notes about the open song or drill. Keep all of it local: never
  in `LOG`, Gist or the repo.
- Search by meaning (Evan chose an in-browser model, 2026-12-13; block `// ---- search by meaning`). Off until "Turn on" in
  the tutor's settings (`saved.tuVec`, `tuVecHTML`). Then `tuVEmbedFn` imports transformers.js from jsDelivr (`TU_VLIB`,
  pinned 4.3.2) and `Xenova/all-MiniLM-L6-v2` q8 (~23 MB) from Hugging Face, once (browser cache after); this is the
  app's only outside resource besides the font, and only when turned on. `tuVBackfill` embeds every `said` item
  (`tuDocText`) into IndexedDB `fretmap-tutor-vec` (`tuV.vec` in memory); `tuEmbedSoon` re-embeds after a reply.
  The recall tool runs `tuRecallRun`: the query's vector, cosine against each message, added to the BM25 score scaled to
  0-1; a message with no matching word needs cosine ≥ `TU_VMIN`. Tests set `window.__fretEmbed` (texts → unit vectors)
  in place of the model; jsdom can't fetch it, so the real model is checked only in a browser.
  Model loading (2026-12-18, Evan: the model never downloaded): TU_VWORKER sets `self.onmessage` before it awaits anything and
  imports transformers.js with a dynamic `import()`. With the old static import at the top, the page's first message arrived while
  the library was still loading and Chrome dropped it, so nothing was fetched and Settings said "Downloading… 0%" for ever. The worker
  says `hello` when it runs; a watchdog fails a request after `tuV.stallMs` (60 s) of silence. Settings › Tutor › Search by meaning shows
  "Starting the model…", then % and MB (`tuV.mb`), and on failure the error with Retry (`data-tu=vretry`, `tuVRetry`). smoke.js
  "meaning: a stalled download", "the first message is answered".
- Page links (Evan, 2026-12-14: the tutor can set any set of controls in bulk and give clickable links; block
  `// ---- page links`). A reply line `View: {json} | caption` (`tuParas` → `tuPgHTML`). Fields (`TU_PG_F`): tab (`TU_PG_TAB`),
  key, scale, mode, position, labels, Explore's show/degrees/note/chord, drill (one session item, checked by `tuCheck`, built by
  `tuItems`, opened with `exStart`, not saved), song (zoom, simplify). `tuPg(spec)` checks it on the real state in a sandbox
  (`tuPgSnap`/`tuPgPut` put everything back), writes the button's label from what the page will show, and refuses a caption that
  names another key or mode, a degree the scale lacks, or {string,fret} notes. Bad lines get one retry in `tuCall` (with Shape
  lines). `tuPgGo` applies it (keeping `st.tu.back`, the player's setup before the first link) and `tuPgBack` restores it ("Back
  to where you were", `.tu-back`). Never the tuning. The screen sends `linksInYourLastReply` and `linkOpened`. smoke.js "page links".
- Tempo (Evan, 2026-12-16: the tutor must be able to change the active tempo on a drill or tab; block `// ---- the tempo`). Tool
  `set_tempo` {bpm, percent, ramp, why}, run first in `tuRunTool` (before the song file is swapped in for a tab). `tuTempoNow()`: with
  `gpView()` the file's or tab's speed (`saved.gpSpeed`, 30-150% of `gpBpm` at the bar it's on; bpm is turned into that percent;
  refused while playing along with a recording; no ramp), otherwise Drill's `saved.bpm` (30-260) and `D.ramp` (`RAMPS`). `tuTempoPut`
  applies it like the play bar's − and + (live while playing). The column gets a note and a `.tu-back` bar with Undo (`st.tu.tempo`,
  `tuTempoUndo`) while the same thing is open. TU_PROMPT_V 23. smoke.js "the tutor sets the tempo".
- Every exercise the tutor creates has a tempo, chosen from the source song (Evan, 2026-12-18; end of check.js). box, tech, tones and
  prog items need `bpm` (the tempo it starts at, `set.bpm`; `exStartNow` sets `saved.bpm` to it) and `goal`, every item needs `tempo_why`
  (in `TU_TALK`, saved as `tip.tempoWhy`); no default is filled in. `tuCheck(P,opt)` refuses a missing or non-numeric bpm, bpm above goal,
  and, against `tuSongTempoOf(sid,a,b)` (the open file's tempo and tempo changes over those bars, else the saved song's `tempo`): a goal
  over `TU_OVER` (115%) of the song's tempo, a bpm faster than the song, a gploop `to` over 115%, a tab whose tempo or top speed is past
  115%. sid is `opt.sid` (edit_session passes the session's song) or `tuPropSong(P)`; `opt.link` (page links' drills) skips all of it.
  edit_draft and edit_session can't unset them (an op that adds an error is refused). The card and edit_draft's answer show
  `tuItemTempo` ("Starts at 50 bpm, goal 75 bpm · the song is at 84 bpm · tempo_why"). TU_PROMPT_V 38. smoke.js "tempo:".
- Tuning what the player has (Evan, 2026-12-17: the tutor made a new session for every idea; he wants it to change his drills and
  sessions; `src/js/tutor/session-edit.js`, loaded before tools.js). Tool `edit_session` {session, ops, why}, run first in `tuRunTool`
  like `set_tempo`. `session` = a saved session's name or id (`tuSeFind`), left out for the one open now; no ops answers with its items
  as the card shows them (`tuSeView`/`tuSeLine`), or the saved sessions and Drill's setup (`tuSeList`). Ops are edit_draft's (set with
  field/value or fields, unset, add, remove, move, name, how_to_use; set's item left out = the open item; `now` for a loop's or tab's
  next speed) run by `tuSeOps` on a copy: `tuSeItem` turns a saved item into propose_session's fields (only those its plan uses), `tuSeErrs`
  checks it with `tuCheck` in the item's own key and scale (`tuSeIn`, a `tuPgSnap` sandbox; gploop by hand, other exercises goal and
  words only; the player's own progressions pass) and an op is kept only if it adds no error; `tuSeSet` writes it back with `tuSetOf`,
  keeping key, where, timer and the rest. No new progressions (prog new, chords) in a saved session. Saved at once (`touch`); the open
  item plays it live (`tuSeLive`: as a builder chip, still playing; a loop or tab restarts) and keeps its place in the run. With no
  session open, set/unset change Drill's own setup (`tuSeDrill`, a prog item from `captureBuild`), not saved. Undo: `st.tu.sedit`
  (the session's JSON, or the page snapshot for Drill; several edits of the same thing undo together), bar `data-tu=sundo`,
  `tuSessUndo`; cleared by a new conversation. TU_PROMPT_V 26. smoke.js "edit session".
- New or update (2026-12-17, `tuScopeGate` in session-edit.js): with saved sessions that fit, a proposal goes back unshown until the
  player picks "A new session" or "Update <name>" (`Choice:` lines → buttons, `tuScopeWords`); `tuScopeList` offers the open session and
  the open song's (and song-less) sessions, never another song's.
- Which song a session is for (Evan, 2026-12-17: Box Elder exercises were filed under Transport Is Arranged; end of session-edit.js).
  The song always comes from fretmap's data: `tuPropSong` (the open song when an item is a song loop; else the one saved song the
  session's name, tab titles, progression name or items' chords name; else the one the player's request names, `tuAskText`, the message
  before "Set it up" for an offer; else the open song; 2026-12-18 after Evan's log showed a Box Elder session made with Transport Is
  Arranged open) is kept on the proposal (`tuPropBuild`: `st.tu.prop.song`, `.songKey`), shown on the card ("For <song>, in <key> (not
  <open song>, the song open)", `.tu-for`) and used by `tuAccept`, not whatever is open when Accept is pressed. For a song other than
  the open one, `tuSongKeySet` (its `key`/`minor`: major or Aeolian) and `tuSeIn` build and check the items (`tuPropCheck`) and its new
  progression in that song's key, with a line saying so. `tuPropSongErrs` (added to `tuCheck`'s errors in `tuCall`, so one retry, then refused): a
  session name, tab title or new progression name naming another saved song (`tuSongsNamed`, whole words), or an item playing another
  song's chords. edit_session (`tuSeOps` gets `routineSong(r)`): `tuSeSongErr` refuses a song loop or tab added to a session for
  another song than the one open (or a loop from a different file than the session's loops), another song's chords, and
  `tuSongNameErrs` a name or tab title naming another song; the column's note names the session's song. TU_PROMPT_V 35. smoke.js "song guard".
- A song session's key (Evan's log, 2026-12-18: Box Elder's A, E, D drilled in A minor and E Mixolydian, scale lines on E). `tuSongKeyOf`
  = the open file's `gpKeyOf` (player's pick, else detected), else the song's saved `key`/`minor`. `tuKeyFits`: same tonic and same 3rd
  (`tuKeyIvs`), so a mode or scale on the song's own root is kept (E Mixolydian on an E major song). `tuSongKeySet` (now also for the
  open song) gives the song's key (major or Aeolian) when the top bar doesn't fit; proposals (`tuPropCheck`/`tuPropBuild`) and
  edit_session's added items are built and checked in it. `tuOutKey` warns (check line ⚠, card `.tu-warn`, `p.warn`) when a new
  progression's chords have notes outside the session's key. `tuRekeyAll` (boot.js, once per session) moves items of a song session
  whose key doesn't fit (not gploop/tab) to the song's key, pos to the nearest position; `r.rekey` {state new|ok|undone, from, to, was}
  shows in Exercises (`tuRekeyHTML`, the page's "Moved to their song's key" line) with OK (`exrekeyok`) and Undo (`exrekeyundo`,
  `tuRekeyUndo`); an undone session is left alone. smoke.js "song key".
- Gear (Evan, 2026-12-17: advise on his Boss GT-1000 and on signal chains; `src/js/tutor/gear.js`). `TU_GEAR` holds 12 topics
  (`gt1000`, `-io`, `-send-return`, `-drive`, `-eq`, `-time`, `-fx`, `-routing`, `-control`, `-utility`, `-presets`, and
  `signal-chain`), each a list of self-contained lines, read on demand by the tool `gear_info` {topic | search} (`tuGear`: a whole
  topic, or the 12 best-matching lines tagged with their topic, or the topic list), so the cached prompt only gains the tool and one
  "Gear and tone" line (TU_PROMPT_V 25). The gt1000 topics are condensed from Boss's GT-1000 Owner's Manual, Parameter Guide (v13),
  Sound List and BOSS TONE STUDIO guide, with page numbers; names, ranges and menu paths exactly as printed, so correct them only
  from the manuals (Evan has the PDFs). `signal-chain` is general practice and says so. Nothing about Evan's own rig is in the code
  (the repo is public): players say what they play through in About you. smoke.js "gear:" spot-checks ranges against the manuals.
- Study notes (Evan, 2026-12-17: the tutor should consult his books and courses whenever it designs exercises or advises how to
  approach learning; `src/js/tutor/study.js`). Notes files (format `fretmap-notes-1`: `source` {id, title, author, kind, about} and
  `topics` [{id, title, tags, lines}], each line self-contained, in fretmap's own words, with page or lesson) are loaded by the player in
  Settings › Tutor › Study notes (`tuSNPick`) into IndexedDB `fretmap-tutor-notes` (store `n`, one record per source, with its MiniLM
  vectors when Search by meaning is on: `tuSNEmbed`). Never synced, backed up or committed: the books are copyrighted and the repo is
  public, so no notes text lives in the code (Evan keeps his files outside the repo). The tool `study_notes` {source | topic | search}
  (`tuStudy`) returns the list, a source's topics, a whole topic, or the 12 best lines by keyword score plus meaning (cos >= TU_VMIN).
  The prompt's "own books and courses come first" line makes the tutor call it before proposing or changing an exercise, routine or
  learning advice, cite source and page, and say when nothing matches (TU_PROMPT_V 28; 27 added the tool). smoke.js "study notes".
  The books themselves (Evan, 2026-12-17): `source.pdf` names a source's PDF ({file, offset}, or a list of {doc, title, file, offset};
  offset = PDF page minus printed page). Settings › Study notes › Add PDFs… (`tuPdfPick`) copies the files the notes name into IndexedDB
  `fretmap-tutor-pdfs` (store `p`, key = lowercased file name; local only like the notes). study_notes {source, doc, page, as}
  (`tuStudyPage`, at most 3 printed pages) opens them with pdf.js from jsDelivr (`TU_PDFLIB`; the cross-origin worker starts from a
  blob that imports it): the text, or a JPEG of the page (longest side 1568 px) when the page has no text (a scan) or as is "image".
  Pictures come back as `_images`, which the tool loop in dev-log.js turns into image blocks in the tool_result; the dev log keeps only
  their size. Tests use `window.__fretPdf`. The GT-1000 reference is the built-in source `gt1000` (`TU_SN_GT`, from `TU_GEAR`, with
  its five manuals' file names; gear_info still reads TU_GEAR directly), so it's searched by meaning (vectors kept under its id with
  a hash of its lines) and its manual pages open the same way. TU_PROMPT_V 29. smoke.js "pdf:".
  The library (Evan, 2026-12-17: the books must be usable "at all times regardless of any notes ... as reference material"): any PDF
  can be added; one no notes name is a source of its own (`tuLib`: `pdf-<file name>`, pages are the PDF's own numbers). Each PDF is
  read once in the background (`tuPdfQueue`/`tuPdfWork`, saved every 10 pages and resumed after a reload) into page texts: pdf.js text,
  or Tesseract OCR (`TU_OCRLIB`, jsDelivr) for pages with no text, keeping lines Tesseract is 60%+ sure of that are mostly letters
  (`tuOcrClean`; notation and tab are noise). Texts are cut into ~700-character passages (`tuPdfChunks`) that study_notes searches with
  the notes: words weighted by rarity, repeats and phrase, contents pages down-weighted, built-in source a little below the player's,
  plus meaning (vectors in the PDF's record, with a hash of its passages). `tuLibCtx` puts the library's titles in the context
  (`library`) so the tutor always knows what it can read; the prompt's library line has it consult them first. TU_PROMPT_V 31.
  smoke.js "library:".
  Workers on file:// (how Evan opens fretmap): Chrome refuses workers from blob: URLs there (blob:null), so pdf.js, Tesseract and the
  meaning model start from data: URLs on file:// (tuWorkerURL in search.js) and from blobs elsewhere. Headless tests must not pass
  --allow-file-access-from-files (even =false), which hides this. Opening a PDF and starting OCR time out (tuSoon) into an error that
  study_notes reports as "not readable: …" and Settings shows with Read again. smoke.js "unreadable PDF".
  Off the main thread (Evan, 2026-12-17: book and notes loading must not block it; measured: indexing a book stalled the page 14 s):
  the meaning model runs in a module Worker started from a blob (TU_VWORKER in search.js; on the page only if no worker starts),
  vectors are Float32Arrays, OCR pictures are encoded with toBlob, saved PDFs load one record at a time and library loops yield
  (tuYield). Keep new library work in workers or small slices. smoke.js "runs in a worker".
  Library folders picked in Settings (Add a folder…, File System Access; Evan opens fretmap as file:///C:/code/fretmap/index.html in
  Chrome, where serve.js isn't there): handles in IndexedDB 'fretmap-files' key 'libdirs'; tuLibSync scans them (PDFs and notes files,
  4 levels down) at start and when fretmap is back in view after 5 minutes. Without the browser's OK (queryPermission) the copies stay
  and the tutor shows Check folders (tuLibSync(true) asks). smoke.js "folders:".
  Library folders from serve.js (Evan, 2026-12-17: the books there every time, not picked by hand): serve.js reads `library.json` ({"folders":[...]},
  gitignored, the player's own) or FRETMAP_LIBRARY (folders split by ;) and serves `/library/` (the PDFs and fretmap-notes-1 .json files
  in them, 3 levels deep, with size and mtime) and `/library/file/<name>` (only those files). At start `tuLibSync` copies new or changed
  ones in (notes first), drops ones gone, and records what came from the folders under localStorage `fretmap-library-sync`; it also
  asks for persistent storage. On GitHub Pages /library/ 404s and nothing happens. smoke.js "folders:", hosted.js "serve lists".
- Staff in a reply (Evan, 2026-12-14; block `// ---- notation and tab in a reply`). A reply line `Staff: {json} | caption`
  (`TU_ST_F`: time, tempo, bars, chord_names, key, notes, degrees, capo) is checked by `tuStaff`: bars as tab exercise beats through
  `tabParse` (1-8 bars), `key` through `tuStaffSig` (else the page's `gpSig`), and the `notes`/`degrees` claims against what is written
  (`tuStaffDeg` spells degrees by letter). It builds a song with `tabSong` in a swapped-in `st.gp` (put back after), runs `gpBuild`
  and `gpSheetModel(u0,N,S)`, and `tuStaffImgs` draws rows with `gpSheetDraw` (split out of `gpSheet`) to cached PNGs at the
  column's width; no layout (jsdom) falls back to `tabAscii`. Bad lines join the one retry in `tuCall`. smoke.js "staff".
- Context pills (Evan approved the mockup https://claude.ai/artifact/L5EwxuhW7B98siTRV4eyNU, 2026-12-14; block
  `// ---- what goes to the tutor: pills`). `tuPills(c)` makes groups from the context: File (song) › Track › Bars, Chords;
  Key (focus) › Position; loose Screen and Your practice. ✕/↺ keep `id:sig` in `st.tu.off` (a pill is known by what it shows,
  so another file or loop comes back in); a parent takes its children. The pin (`st.tu.pins.song|focus`) keeps a copy of
  that part as it was. `tuCtxSend()` is the one place that applies them: what `tuSend` sends (the context, and the screen
  only if kept), the "What the tutor is sent" text, the token count and the log; `notSent` tells the tutor what was left out.
  New conversation (clear) resets both. smoke.js "the pills".
- Selection pill (Evan, 2026-12-14): Ask the tutor on the highway's selection sets `st.tu.sel {name, ti, a, b, label}` (a new one
  replaces it). `tuContext` adds `selection` (`tuSelCtx`: `where`, `about`, `notes` per bar with `tuBarGrid(beats,h,tuFx,[from,to])`
  for part of a bar, `chordsOverIt` from the chord lane) while that file is on the highway; `tuPills` shows it as a loose
  **Selection** pill (sig = file, track, where), ✕/↺ as the others, `tuCtxSend` drops it when off. smoke.js "Select on the highway".
- Theory questions (Evan, 2026-12-14: "what's the theory behind why this song works" should build understanding from first
  principles, not hand back exercises). Cause of the old behavior: the prompt let the tutor state theory facts only inside
  propose_session's claims, so any theory answer came with a session. Now: the prompt's "Questions about why and how" section
  (look up what the player knows first, then key → its chords → what the song uses → how they move → what the song does,
  stopping where the player is; up to ~250 words; end with a check question or next step; a session only as an Offer line).
  Facts come from `song_info` what `theory` (`tuTheory` → `tuTheoryOf(K,seq,a,b)`: key from `gpKeyGuess`, scale, the key's
  triads and 7ths with `chordIn` numerals and textbook roles `TU_ROLE`, each song chord's numeral/notes/outside notes with
  `TU_COLOR` and a reading: secondary dominant, harmonic-minor V, borrowed from the parallel key; one root with added notes;
  changes with `TU_MOVE` root motion and shared notes; song order in numerals) and `check_theory` (the claims checker, now
  `tuClaims`, shared with propose_session). `practice_history` what `known` lists everything ever practiced, progressions
  played and the Notes. In code, `tuJustAsking(text)` (why/theory/explain/how does…, with no practice word) makes `tuCall`
  send a proposal back unshown once (`st.tu.gated`), then refuse it; "Set it up" sends a message with "session", so an
  offer still works. smoke.js "a question about why a song works".
- The song's own grips (Evan, 2026-12-17: the tutor reconstructs the shape the guitarist holds from the tab, so exercises change
  between the song's real voicings; `src/js/tutor/grips.js`). `tuBarChordList` names each chord as before (plus power chords,
  `tuPowerName`), then `tuGripPut` gives it the grip held while it lasts (`tuGripOf`): every note of its span per string (a boom-chuck's
  lone bass, partial strums, arpeggios); a string with several frets keeps the chord tone held longest with other strings, the rest
  are passing notes; a name worked out from the notes may change its bass to the whole grip's (G/D chuck + G bass = G). Kept only if
  `tuGripPlayErr` (4 frets, 4 fingers by `fingering()`), `tuGripNameErr` (pitches on the track's strings, frets from the capo as shapes;
  a power chord may be 2 strings, `tuChordErr` too) and `tuGripInTab` pass; else the fullest single strum, else a stock shape
  (`lkFingList`'s first, `from:'stock'`, said so). `c.grip` = {from tab|strum|stock, kind full|partial|power, std (the open/CAGED shape it is
  or is part of, only when the neck has the track's tuning), passing, say}. `tuGripSame` treats a partial grip that agrees with a fuller one
  of the same chord as that grip, and lists, change pairs (`tuChordPlan`), `progression_from_song` and song_info key chords by name+frets.
  song_info what `grips` (`tuGripsInfo`: frets, fingers `x/o/1-4`, kind, bars, a View line). About this file › "Chord grips from the tab"
  (`tuGripsHTML`, `tuSongGrips` cached on st.gp) shows them as chord tiles, stock ones in red. Shape lines accept the chord track's notes
  and say when a shape is the song's grip. Page links take `grip` (one of `tuSongGrips`' frets): Explore, Click a note › Change the chord
  holding it (`saved.fcFr`), Fingers on, whole neck if it's outside the position; Back restores fcFr. TU_PROMPT_V 34. smoke.js "grips".
- Voice (Evan, 2026-12-18: talk to the tutor through a USB microphone and hear it answer, as quickly as possible; `src/js/tutor/voice.js`,
  names `tv*`, state `TV`). Speech to text is the browser's `SpeechRecognition` (Chrome/Edge; Firefox has none, so the mic button is
  disabled with a tip): interim results show live in `#tuIn` after what was typed (`TV.base`), `continuous`, ended by a pause of
  `saved.tuVEnd` s with no new words (default 0.8), by letting go when the button is held over 350 ms (`tvDown`, push to talk), or a second
  click. It's fed the picked microphone: `tvOpen` opens `saved.tuMic` {id,label} (echo cancelling and noise suppression on, unlike the
  guitar input) and passes the track to `start(track)`; a browser that refuses it falls back to `start()` (default microphone, `TV.noTrack`).
  The stream stays open 60 s after use (3 min with Listen again) so the next press starts at once. `processLocally` is set when
  `saved.tuVLocal` is 'local', or 'auto' (Quickest available) and `SpeechRecognition.available()` says Chrome's model is on this computer
  (Settings offers Download via `install()`); 'cloud' sends audio to Google. `phrases` (contextual biasing, boost 1) get the saved songs and artists,
  the open file's title, its grips' chord names as said (`tvSpoken`) and `TV_WORDS`; 'phrases-not-supported' retries without them. Errors
  (`TV_ERR`) say what to do; nothing is sent unless `saved.tuVSend` (Send when I stop talking). Text to speech is `speechSynthesis`:
  `tuPost(body,sig,onText)` streams the reply (`stream:true`, `tuSSE` puts the server-sent events back into the same message a plain
  request returns, tool input JSON included) only while something will be spoken (`tvStreamTo`), and `tvFeedRun` speaks the whole
  answer (Evan, 2026-12-18: bullets were left out) sentence by sentence as it arrives: list lines without their dash, headings without #,
  Shape/View/Staff/Note/Choice lines, tables and code skipped (`TV_MARK`; a line still arriving waits until it can't be one), an Offer asked
  at the end ("Want me to set up …?"), and past `TV_CAP` (1,400 characters, about a minute and a half) it stops at a sentence and says the
  rest is on screen; the retry calls (shapeTry, tries) aren't spoken. `tvSpoken` says chord symbols and degrees as words (E/G♯ "E over G
  sharp", F#m7b5, ♭3), ranges and units (2–4 "2 to 4", ms, s, bpm, ×, ~) and drops links. `saved.tuSpeak` (the speaker button `data-tv=spk` in the tutor's top bar, and Settings),
  `saved.tuVoice` (default: the browser's own default local English voice), `saved.tuVRate` (1.1). Nothing is spoken while fretmap plays
  (`tvPlaying`), playing stops it, and the microphone is off while it speaks; the mic button, ■ Stop (`data-tv=hush`) or switching it off
  cut it off. `saved.tuVAgain` opens the microphone again after a spoken reply to a spoken message (closes after 8 s of quiet).
  `saved.tuVModel` is the model for spoken messages (`st.tu.vModel`, priced right in `tuAddUsage`). Each answer has a 🔊 (`data-tv=say`).
  `tvBegin`/`tvDone` wrap `tuCall` in `tuSend`; timings (`TV.vt`: pause heard, Claude's first words, voice start, in all) show in
  `#tuVMsg` under the box and in Settings, and go to the developer log as `kind:'voice'`. Settings › Tutor › Voice is `tvSetHTML`
  (fold `tuvoice`; Test listens with a level meter `#tvLv` and shows the words without touching the box). Tests: `tests/voice.js`
  (in npm test) fakes the microphone, recognizer, voices and a streamed reply. The browser can't pick where speechSynthesis plays.
  More fluid (Evan, 2026-12-18, chose all three): a spoken message with Speak replies on gets a note before its text (`tvNote`, in the
  message only, so the cached prompt is unchanged) asking for a spoken-style answer (one to three sentences, no lists or markup lines).
  `saved.tuVPhones` (I use headphones): the microphone opens as the voice starts (how 'barge', no silence timeout), the first words heard
  stop the voice (`tvHush`) and become the next turn; if the voice ends first it carries on as Listen again (or closes). Words heard
  while the last answer still arrives are sent once it's in (`TV.waitSend`). `tvEndWait`: the pause that ends a turn is `saved.tuVEnd`,
  at least 1.5 s (up to 3 s) after a word that leads on (`TV_ON`: and, the, to, um…). It used to be 0.6× after a result the recognizer
  marked final, which cut Evan off mid-sentence (2026-12-18), so that's gone.
  Made-up words (Evan's log, 2026-12-18): from near-silence with headphones on, Chrome returned "Dorian palm mute ×19 boom-chuck" (its
  own hint phrases in list order), which barged in and was sent. Hint phrases now get boost 1 (was 5), and `tvClean` (in `onresult`)
  drops a word or phrase said 3+ times running and empties what's left if it's only `TV_WORDS`, so it never barges in, fills the box or sends.
- Quick checks (Evan, 2026-12-18: the tutor once asked him a question to see if he understood, and the challenge helped; "formalize
  that ... a quiz tool that takes an explicit answer"; `src/js/tutor/quiz.js`, loaded before tools.js). Tool `quiz` (`TU_QZ_TOOL`, in
  `TU_TOOLS_MORE`) {question, format choice|type|neck, answer_type note|chord|interval|number|count|text|place, choices, answers, cells,
  spelling exact|pitch, check, explanation, topic, bars}. Like propose_session it ends the reply (`tuCall`: `tuQzCall`; refused alongside
  another tool or a proposal). `tuQzMake` checks it: for note, chord and interval answers `check` is required and `tuQzDerive` works the
  answer out (note_at, root+interval spelled by letter, from/to letters or cells, frets via `tuChordErr`, notes), `tuQzFits` refuses a
  stated answer or a choice that disagrees (or a second right choice), `check.claims` go through `tuClaims`; one retry, then refused.
  One question per player message and none in the reply to an answer (`st.tu.quizTurn`). The card (`tuQzHTML`, message `who:'quiz'`,
  `st.tu.quiz`) shows choices as buttons (`data-tu=qz`), a box (`#tuQzIn`, `qzgo`, Enter; its draft and focus survive re-renders) or
  "Click your answer on the fretboard" (`tuQzNeck`, first thing in the neck's click handler), and Show me (`qzshow`). Neck spots in the
  question are written "string 5, fret 3" (`tuQzQText`), never with the note's name. `tuQzGrade` grades in code (`tuQzSame`: notes and
  chords by pitch and, with spelling exact, letter, with a "right pitch, spelled F♯ here" note counted as a miss; intervals by number and
  semitones, a bare distance accepted with its name; counts with &/and/+; words without case or punctuation). `tuQzAnswer` shows right
  or not, the answer and the explanation, saves `k:'quiz'` in the history (`tuHLine` says it; topic, out right|missed|shown|not answered,
  what they said) and sends the result as the tool result with `tuSend(text,{quiz:true})` (no bubble of the player's; a failed send
  keeps the result pending). Writing instead sets the question aside (`tuQzSkip`). practice_history what `quizzes` (`tuQzHistory`: by
  topic, last missed first, the last ten). The screen's `tutor.questionOnScreen`. Prompt section "Checking understanding (the quiz
  tool)"; TU_PROMPT_V 37. The Quiz tab is separate and unchanged. smoke.js "the tutor's quiz".
- Tests fake `fetch` (`tests/smoke.js`, "the tutor"): request headers and body, what's sent, a good proposal checked,
  edited, accepted and started, the song loop, a bad proposal retried then refused, an API error. Nothing calls Claude.

## Tuning

- Added 2026-12-13 (Evan: drop D files were read as standard). `OPEN` (pitch classes) and `MIDI` (open strings, low to high)
  hold the guitar's tuning and are changed in place by `setTuning(midi)`; never treat them as constants or write
  `[40,45,50,55,59,64]` anywhere else (`STD_MIDI`). `saved.tune` keeps it; `tuneTo(m)` sets it, saves and refreshes.
  `TUNINGS` is the named list; `tunLabel()` ("drop D (D A D G B E)"), `tunLH()` ("low D to high E, ..."), `STR_NAME`
  and `STR_LET` follow the tuning: use them for any text naming strings or the order frets are written in.
- CAGED (`tunKind()`): 'std' and 'shift' (every string moved alike) use the shapes as they are; 'drop' reads them on
  the standard-intervals neck `REF_OPEN` (`pcRef`, `refToAct`, `actToRef`) and adds the low string only where the root
  stays lowest; 'other' (DADGAD, open tunings) has no shape names: `positions()` gives five-fret windows and
  `findVoicing` skips `SHAPES` and searches. `tunKeyNote()` puts a line in every "What the neck shows" when not standard.
- Tuned-down files (Evan chose shape names, 2026-12-13): `gpShapeTune(song)` (run on every `gpRead` result in `gpOpenFile`,
  `gpRestore`, `gpImport`) reads a track tuned evenly from standard (half or whole step down…) as standard: `t.tuning` =
  `GP_STD`, `t.shift` (−2 for a whole step down), `t.realTuning`. So a G shape is named G, and the key, degrees and chord lane
  follow the shapes; `gpTone` adds `shift` so the sound matches the recording; `gpTuneName` and the header's `.gpsound` say how
  it is tuned and the key it really sounds in. Drop and open tunings stay sounding.
- Guitar Pro: `gpSetTune()` sets the neck to the open track's tuning on open and track change; `st.gp.prev.tune` is put
  back by `gpClose`. A track's frets are shown as played; to name a chord from another track, map each pitch onto
  `MIDI` (as `tuStdFr` and `gpChordFr` do). Pickers: `#selTune` (focus grid, `fillSelects`) and `#gpTune` (`gpTuneOpts`).
- The tutor's context (`focus.tuning`) and screen (`tuning`) name it; its prompt numbers strings 6 to 1 instead of
  naming them.
