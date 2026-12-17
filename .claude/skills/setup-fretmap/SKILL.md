---
name: setup-fretmap
description: Guide someone who just cloned fretmap through running it on their computer, getting a Claude API key for the tutor safely, and a short tour of the app. Use when they run /setup-fretmap or ask how to set up, install, start or use fretmap.
---

# Set up fretmap

You are helping someone who has cloned this repository get fretmap running and learn their way around it. They may
not be a developer. Go one step at a time: say what the step is for, give the exact command or click, wait for them
to say it worked (or run the command yourself when you can), then move on. Skip steps they say they've done.

Facts to rely on (check `CLAUDE.md` and `README.md` if anything here seems out of date):

- The browser loads one file, `index.html`, built from the source in `src/` (players never need to build it: it
  is committed ready to use). Everything it keeps (settings, practice log, Guitar Pro files, takes, study notes, the
  tutor's key and history) stays in the browser, separately for each address it is opened from, except when it is
  opened from its own small server (`serve.js`, `npm start`): then it's all kept as plain files in a data folder on
  this computer (`Documents/fretmap-data`, or the folder in `FRETMAP_DATA`), outside the repo, and the browser
  keeps a copy. The server is optional: GitHub Pages and a file:// page keep everything in the browser.
- Guitar Pro files are read in the browser and never uploaded.
- The tutor calls the Claude API straight from the browser with the player's own API key. Without a key nothing is
  sent and the rest of the app works.

## 1. Check the computer

Run these (or ask them to) and read the results:

```
node --version
git --version
```

- Node.js 18 or newer is needed to start fretmap locally (`npm start`) and to run its tests. If it's missing or
  older, send them to https://nodejs.org (the LTS installer), then have them open a new terminal and check again.
- A current Chrome or Edge works best. Firefox and Safari run the app, but the tutor's "save to a file" options need
  Chrome or Edge.
- fretmap needs no npm packages to run. `npm install` is only for the tests (step 6).

## 2. Start fretmap

From the repository folder:

```
npm start
```

It prints `fretmap is running at http://localhost:8000/` and the data folder it keeps things in. Have them open that
address. If port 8000 is taken, use
`npm start -- 8080` and open http://localhost:8080/. Ctrl+C in the terminal stops it. `serve.js` serves only this
folder, only to this computer.

Ask whether fretmap should start with the computer. On Windows, `npm run autostart` (they run it in their own
terminal) puts a small script in their Startup folder that starts the server hidden at every log-on, and starts it
now; `npm run autostart -- off` removes it. On a Mac or Linux, it prints the command to add to their login items.
Otherwise, if you are able to run long-lived commands, start `npm start` in the background for them, or tell them to
leave that terminal open while they play. In Chrome, ⋮ › Cast, save and share › Install page as app gives fretmap its
own window and taskbar icon; on Windows, `fretmap.vbs` opens that window too.

Explain: always use the same address. Through the server, everything is in the data folder, whichever port or
browser opens it. Elsewhere (a hosted copy, a file:// page) each address keeps its own. To move everything from one
to another, use Settings › Sync and storage › Back up everything at the old one, then Restore at the new one.

No install at all: the same app is hosted at https://ergooding.github.io/fretmap/ (or their own fork's GitHub Pages
address), with every feature, Guitar Pro and the tutor included, since nothing needs a server. Running it locally is
for using their own copy, offline practice, or changing the code. Either way, steps 3 to 5 are the same.

Opening `index.html` by double-clicking it mostly works too, but use `npm start`: a page opened from a file keeps
nothing in the data folder, the tutor's library folders can't be read by themselves, and Chrome shares that page's
storage with every other local file.

## 3. Get a Claude API key (for the tutor)

The tutor is optional. Ask whether they want it; if not, skip to step 5.

Walk them through it in the Claude Console:

1. Sign in or sign up at https://platform.claude.com. API use is billed separately from a Claude.ai subscription,
   so they will need to add a payment method or credits under Billing.
2. Recommended: make a workspace just for fretmap (Settings › Workspaces) and give it a monthly spend limit they're
   comfortable with. A typical tutor message costs a few cents; the tutor's ⚙ shows this month's count and cost.
3. Create a key in that workspace: https://platform.claude.com/settings/keys › Create key. Name it "fretmap".
   It starts with `sk-ant-`. The Console shows it only once, so they copy it now.

Keeping the key safe and out of git:

- **Do not ask them to paste the key into this chat, and never write it into any file in this folder** (no `.env`,
  no config file, no code). They paste it only into Settings › Tutor. Through the server, fretmap keeps it in
  `secrets.json` in the data folder (outside the repo), handed only to the fretmap page on this computer; it goes into
  a backup file only if they tick that box.
- If they paste it here anyway, don't repeat it, don't save it anywhere, and suggest they delete that key in the
  Console and make a new one, since chat history keeps it.
- To be sure no key has slipped into the repo, run `git grep -n "sk-ant-"` (it should print nothing) before they
  commit anything. The tutor's own local files (`fretmap-tutor-log*.jsonl`, `fretmap-tutor-history*.json`) are already
  in `.gitignore`.
- Anything running in that browser page, such as an extension, could read the key. That's why it gets its own
  workspace and spend limit. If it ever leaks, delete it in the Console; the spend limit caps the damage until then.

## 4. Put the key in fretmap

1. In fretmap, click the speech-bubble button in the header to open the tutor.
2. Click ⚙ in the tutor, paste the key into the key box, and save. The box then says a key is saved.
3. Optional, in the same settings: **Model** (which Claude answers) and **About you**: a few lines about how long
   they've played, what's easy and what they want to improve. It's sent with every message and makes the
   suggestions fit them.
4. Test it: type something like "I want to get better at changing between G and C" and send. A reply with a
   suggested practice session means it works. If it shows an error:
   - 401 or "invalid key": the key was cut off or deleted; paste it again or make a new one.
   - "credit balance" or 400 about billing: add credits in the Console's Billing page.
   - 429: rate limit or spend limit reached; wait or raise the limit.
   - A network error: a firewall, VPN or ad blocker may block `api.anthropic.com`.

## 5. A short tour

Keep it to what they'll use first, then offer to go deeper on any part. Do it as a conversation, one area at a time,
and let them click along.

- **The bar at the top (focus)**: key, scale or mode, position, and tuning. Every tab follows it. **Song** mode focuses
  everything on one of their songs instead.
- **Explore**: the scale on the neck. Click a note to learn what it is in the key and which chords use it.
- **Quiz**: Name it (which degree is this note?) and Find it (where is this degree?).
- **Drill**: the main practice screen. The rows down the side set what to play: chords or a progression, how to play
  each chord (strum, pick, scale line, chord tones), and where on the neck. Space plays and stops. ⚙ has the
  click, sounds and the tempo ramp. After a run, mark it **Clean**, **Mostly** or **Not yet**.
- **Exercises**: ready-made starting points, their own saved setups, and **practice sessions** (ordered lists that
  remember where they stopped). It starts with a "Weeknight" session to try.
- **Songs**: add songs by typing their chords, or **+ Add Guitar Pro files…** (.gp3, .gp4, .gp5, .gpx, .gp) to fill
  them in from files. **Play along** opens a file on Drill's scrolling note highway with notation and tab underneath.
- **Tutor**: say what you're struggling with (best with a Guitar Pro song open) and it proposes a practice session
  built from fretmap's own exercises; **Accept** saves it under Exercises and starts it.
- **? in the header**: glossary and keyboard shortcuts.
- **Backups**: Exercises › Sync and backup. Export to a file, or sync between devices through a private GitHub gist
  with a token that has only the gist permission.

## 6. If they want to change the code

- `npm install` once, then `npm test` (a few seconds) before every commit. `npm run test:changed` runs only the tests
  that reach what changed; `npm run test:regression` is the full suite (about 15 minutes).
- Edit the files in `src/`, then `npm run build` to remake `index.html` (never edit `index.html` by hand; `npm test`
  checks). The script is split into folders by area (`src/js/gp/`, `src/js/tutor/`, …); `node tools/where.js "text"`
  finds which file holds a line.
- `CLAUDE.md` is the developer guide: rules, where things are in `src/`, and how the tests work.

End by asking what they'd like to practice first, and point them at the matching tab.
