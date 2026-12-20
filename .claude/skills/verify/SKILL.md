---
name: verify
description: How to run XP Life and drive a change in the real app UI (two devices, sync, tree, sounds, import) for /verify.
---

# Verifying XP Life in the running app

The real Firebase (www.gstatic.com) is usually blocked in cloud sessions, so the app sits on "Connecting…".
Drive the real `index.html` through Playwright with the repo's stand-in cloud instead:

```js
const {chromium}=require('<repo>/tests/node_modules/playwright');const H=require('<repo>/tests/harness');
const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const P=await H.device(b,db,{errs,signedIn:true,w:390,h:844,touch:true,scale:2});   // phone
const L=await H.device(b,db,{errs,signedIn:true,w:1280,h:800,clockMin:-180});       // desktop, clock 3h behind
await P.goto(H.URL);
```
Devices made from the same `db` share one account: watch events, `db.offline.add(page)` (calls fail), `db.pushes`, `db.conflicts`.
Put scripts in the scratchpad, not the repo. Don't run the test suite as "verification".

## Real controls (what a user does)
- Pages: `[data-act=tab][data-v=tasks|tree|home|…] >> visible=true` (phone tabs and desktop sidebar both exist).
- Add a quest: on the Quests page, phone `#fab`; desktop has no `#fab`, press **q**. Type in `.cmp-name`, Enter, then Escape.
- Settings: desktop `.hdr-gear`, phone `#tabs .set-b`. "Sync now" is `.sheet [data-x=syncnow]`; alarm test ▶ is `.sheet [data-play=aw]`.
- Skill tree import: Goals page → `[data-act=tg-import]` → `setInputFiles('.sheet .imp-file', …)` → `.sheet [value=ok]`. Tidy up `[data-act=tg-tidy]`, Undo `#utoast button`.
- Coming back to the app: `lastPull=0; document.dispatchEvent(new Event('visibilitychange'))`.
- Linux app sound path: `addInitScript` a `window.Native={platform:'linux',…,sound:{play,stop}}` stand-in (see tests/linuxsound.js).
- PDFs to import: make them with `page.pdf()` (add `outline:true,tagged:true` for bookmarks).

## Gotchas
- An offline device shows "Sync problem" (error), not "Offline": the stand-in fails calls but `navigator.onLine` stays true.
- Desktop board drags also pan the view; read positions from `S.trees`, not the screenshot.
