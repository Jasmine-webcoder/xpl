# XP Life: notes for AI coding agents

XP Life is a game-style habit tracker: a focus timer, daily habits, skills with ranks, quests, goal trees, a calendar planner, a pet, and a shop of personal rewards. The same code runs as the website and as the Android, iPhone, Windows and Linux apps. The README describes every feature; read it before changing one.

## The code
- It's a vanilla JS PWA with no framework and no build step for the website. Almost all the app is in `index.html` (logic and markup) and `styles.css`.
  - `planner.js` is the Calendar page: the day timeline, week, month and year, the slide-up editor, dragging, the inbox, Replan, energy. Its file header describes the data. Planned tasks are `S.events`; ticks go through the `plan` kind in `DayLog`. It loads before the main script, so its top level can't use `S`, `UI` or other globals.
  - `clock.js` guards the time zone: it remembers the device's usual one, asks when the device reports another, and swaps `Date` for a zoned one while a zone is kept or picked. Use plain `Date` everywhere else.
  - `sw.js` is the offline service worker.
  - `cloud.js` talks to the account (Firebase sign-in and storage); `sync.js` keeps this device and the account in step. Read its header before touching saving. Never replace `S` as a whole except through `replaceAll()` (reset, restore, import) or `replaceState()` (from the account): otherwise another device can bring the old progress back.
  - `room.js` draws the pet's room as one pixel picture (our own design): sky in the window by the time of day, the lamp, the theme's colour. Phones show its middle, big windows all of it. The lights go off by themselves at the pet's bedtime.
  - Collecting pets: the Shop sells mystery eggs (100 gold, +25 for each one bought) that hatch into pets you don't have. `S.pet` is the pet with you; `S.pets` are resting ones, whose time stands still. Only `petSwitch()` may swap them, and `sync.js` merges both as one list (`petsJoin`/`petsSplit`). `tests/pets87.js` checks it.
  - Good days, not streaks (the owner's choice, v88): a habit's day is good when it's ticked and bad when it was due and wasn't. `habitScore()` gives good days per bad day over the last 30 days, and `climb()` pays each new step (1, 2, 3, 4, 5, 10 to 1) once, kept in `h.step`. Skills and goals show only hours and progress, and nothing costs gold for a missed day. Don't bring streaks or chains back. `tests/gooddays88.js` checks it.
  - One job each (the owner's choice, v89): a quest is done once, a habit is something you keep doing (and gets the score), a Calendar task is for a set time. Only habits and Calendar tasks repeat, and both can end: `h.until` / `rep.until` is the last day, inclusive. `habitDue()` and `occurrences()` are the only places that check it. A finished habit leaves Home quietly and stays under Progress → Finished; `h.rest` marks the days before it was started again. "every day" typed in a quest makes a habit through `lasting()`, which `settleQuests()` also uses for repeating quests from before v89. Don't bring repeats back to quests. `tests/lasts89.js` checks it.
  - Quests stay where they're put (the owner's choice, v90): `placeQuest()` gives a new quest its Easy to Tiring place, and after that only `moveQuest()` moves it. Don't sort the list again. `questdrag.js` is the dragging (mouse, press and hold, Alt + arrows). `sync.js` merges quests as one flat list (`questsFlat`/`questsTree`), so a quest moved on one device and edited on another stays one quest; a new quest needs `skillId:null,minutes:0` from the start, or the other device sees it as edited. `tests/questdrag90.js` checks it.
  - `spell.js` is the spell check (US English, offline): a red line, tap to fix, never by itself. Give a new box for names or notes `data-sp` (pop-ups made with `sheet()` are scanned) or call `Spell.on()`. Your own words are `S.words`. `words.txt` comes from `tools/words.mjs`; keep `words-licence.txt` beside it. `tests/spell90.js` checks it.
  - Windows from 1400 px wide (`BIG` in `index.html`, matching media queries in `styles.css`) get more: Home adds quests and today's plan, the Pet page shows everything at once. Nobody should have to scroll to feed the pet: food sits on the shelf under the room, and `tests/petroom86.js` checks it.
  - `version.js` holds the version number.
  - Pop-ups go through `sheet()`: Enter presses the button with `value="ok"`, Esc closes the top one, and `<label class="f">` gets tied to its box. Small text in an accent colour uses `--acc-t`; `tests/interface.js` checks contrast in every theme, keyboard use and button names.
- `native/` holds the apps: Capacitor for Android and iPhone, Tauri for Windows and Linux. `node build.mjs` there copies the website into `native/www`.
- `reminders/` is the push reminder sender (a Cloudflare Worker).
- `tools/` holds one-off generators (the emoji list, sounds, the pet pictures).

## Run it
- **Run locally:** `python3 -m http.server 8000` in the repo root, then open http://localhost:8000.

## Rules for every change
1. Bump the number in `version.js` (`xplife-vNN`) whenever any app file changes. The service worker cache and the in-app "Reload" prompt depend on it.
2. Update the README feature list to match.
3. Add or update a test in `tests/` for the change, and run the suite before pushing.
4. Pushing `main` deploys the website straight away (GitHub Action "Deploy to Firebase Hosting"). Only push when the tests pass.
5. Apps: after a push, start **Build apps**:
   ```bash
   gh workflow run apps.yml -R Jasmine-webcoder/xpl --ref main
   ```
   - If the iPhone job gets cancelled because no Mac is free, add `-f ios_mac=macos-15-intel`.
   - To rebuild only one platform, set the others to false (`-f android=false` and so on).
   - **While the repo is private**, GitHub gives only 2,000 free Actions minutes a month, and an app build uses about 50–60 of them (Mac minutes count 10×, Windows 2×). So run Build apps only when the owner asks for an app update, or once after a batch of changes, not after every push. The website deploy runs on every push and costs about a minute. Check with `gh api repos/Jasmine-webcoder/xpl -q .private`. If jobs fail with "recent account payments have failed or your spending limit needs to be increased", the free minutes are used up: nothing is owed. Builds work again when the month resets, or right away if the owner makes the repo public.

## Tests
- **Setup:**
  ```bash
  cd tests
  npm install
  npx playwright install chromium
  ```
- **Run the suite:** `npm test` (that's `runall.js`). It runs every test, three at a time (`JOBS=1 npm test` for one by one), writes one line per test to `tests/reg.txt`, and ends with "ALL TESTS PASSED" or "TESTS FAILED", exiting nonzero when anything fails or crashes.
- **Skipped unless you ask:**
  - `test4` talks to the live Firebase SDK and only runs with `LIVE=1 npm test`.
  - `nativecheck` and `livecheck` need `native/www`, made with `cd native && npm ci && node build.mjs`. Without it they're skipped.
- **Run one test:** `node <name>.js`.
- `harness.js` serves the repo on port 8765 (or `TEST_PORT`) and gives each test a fake signed-in device (`H.device(browser, H.makeDB(), {signedIn, w, h, touch, ...})`). If you start tests yourself side by side, give each its own `TEST_PORT`.

## Working with the owner
- Answer short and in plain language.
- Show screenshots of visual changes. Taking them at phone size (390×844) matters most.
- The pets are the owner's own cat cake pictures (Honkai: Star Rail, personal use, the owner's call); more will come. Each picture shows one cake three times: eyes open, half shut, closed. Add or replace one with `python3 tools/pets-art.py <key> <picture>` (keys are in the `HSR` table in `pets.js`); it writes the frames into `pets-art.js`, adding a happy face made from the closed one (the owner asked for smiling eyes: the same lines, turned up), and the pet, its egg and its Collection card appear by themselves. `.cake` in `styles.css` plays the blink and picks the face for each mood, and `petIdle` is the slow up-and-down idle (it moves the whole picture, feet planted). Keep the art as sent and don't draw new faces. All pets share the owner's chunky pixel style, 84 art pixels to a cake: the tool reads chunky pictures as they are and shrinks finer ones, of any size, to match. Add `--still` for a cake whose three faces are meant to be the same (the sunglasses cat). A cake without a picture is only a name for old album entries. Other art and names in the app are our own designs.
- Never ask for passwords, signing keys or tokens in chat. They live in the GitHub Actions secrets (see README → Apps).
