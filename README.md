# Habit-Tracker (XP Life)
For leveling up your skills.

A gamified habit tracker. It's a Progressive Web App (PWA), so one codebase runs in the browser and installs on iPhone, iPad and Android.

## Features
- **Daily habits and skills, separately.** **Today's habits** on Home is a checklist of small daily habits (vitamins, meditating, a morning stretch): each runs every day or on the weekdays you pick (the Days chip), shows only on its days, and a tick gives +5 XP and +1 🪙 and grows a 🔥 streak (days off don't break it; missing a day only resets the streak, no gold lost). Tick the last one of the day for an ALL DONE celebration. Tap a habit to rename it, change its icon or days, or delete it. **Habit log:** under each habit, seven squares show the last 7 days (filled = done, red outline = missed, small dot = day off). Tap them, or the habit on Progress, for the full log: a month calendar of done and missed days, the current and best streak, the 30-day rate and a list of missed days. Forgot to tick? Tap a day from the past week in the log to tick it (or untick it); on a computer the log and its month arrows work with the keyboard too. **Skills** (their own page: in the ☰ menu on phones, the sidebar on computers) are what you're learning: they track hours and rank, and ▶ starts the focus timer on that skill and takes you to it on Home.
- **XP and levels.** Every habit tick, focus session and quest earns XP and gold. Your level and XP bar sit under the timer on Home.
- **Skill ranks and Ascension quests.** Every skill climbs 34 ranks by the total hours you log on it: Rookie, Amateur, Skilled, Veteran, Elite, Specialist, Pro, Expert, Master, Senior and Prodigy (each with ranks 1–3), then Legend at 10,000 hours. Each rank takes a little longer than the one before, and every rank earns +6% XP (×1.00 at Rookie 1 up to ×2.98 at Legend). At every "3" rank you hit a gate: to move up to the next tier you must also complete that tier's **Ascension quest**, a big goal you write yourself (for example "Perform a song live"). You can plan all eleven quests ahead in the skill's details. Completing one pays bonus XP and gold (6 XP and 0.5 🪙 per hour of the gate). Your hours keep counting while you're at a gate, so you catch up straight away once the quest is done.
- **Timers, first on Home.** Under the dial, two chips set the timer: its length (focus, break and long break, or the countdown) and the habit it earns XP for; they hide while the timer runs. The app opens on Home with the focus timer at the top (there's no separate Focus tab). Pomodoro (focus, short break, and a long break every 4 rounds), Stopwatch and Countdown. Link a timer to a skill to log the time and earn XP and gold — or link it to a quest to time that quest instead (the chip then reads "Quest: …" with its linked skill, and the quest's name shows while it runs, in the pop-out and on the phone's lock screen). Change the focus, break and long-break lengths right on the Focus screen with the − / + buttons or the quick chips. Tap a number to type an exact value. When a timer finishes, a big **Time's up** window shows what was logged (or that your break started) with buttons for what's next. Tap **⧉ Pop out** to keep the timer on screen while you use other apps: on a computer (Chrome or Edge) it opens a small always-on-top window with the dial and Pause/Stop; on phones and tablets it uses the floating picture-in-picture player (on iPhone/iPad this depends on your iOS version).
- **Skill tree.** Set a main goal and build a branching tree of skills under it. The goal list looks like the Skills page: each goal card has a progress bar, its chain count and a ✓ check-in (+15 XP). Tap a card to open its tree; the arrow at the bottom expands a 12-week activity heatmap. The tree's **Details** button opens stats, a 30-day chain grid, "Work on" skills, manual time logging and a focus timer. Each tree skill links to a habit you track and needs a number of hours; hours you log on that habit count toward it. Completing a skill pays 50 XP and 10 gold per hour and unlocks the skills below it, and finishing the whole tree achieves the goal for a bonus. On the tree board, every **+** opens the add box (see below); type `20h` in the name to set the hours, or tap the chips for the linked habit, hours or icon. Tap a skill to open its menu (progress, log time, Edit, + Sub-skill, Start focus); **Edit** and **+ Sub-skill** open the edit box on top of that menu and bring you back to it, updated, when you save or press Esc. **−** removes a skill (and its sub-skills) straight away, with an **Undo** button; Tidy up and Delete goal can be undone the same way. **Tidy up** (and every import) lays the tree out to grow downward instead of sideways: a skill's plain sub-skills wrap into rows of 3, and topics sit side by side only as far as the screen allows (one per row on a phone). Lines to a wrapped row run down the side so they never cross the cards above. Importing into an existing goal adds the new branch below the tree. Drag a skill (on a phone or tablet, press and hold it first) and its sub-skills move with it. The board works like Milanote: no scrollbars, you move around inside it. On a computer the mouse wheel scrolls up and down (Shift + wheel sideways), Ctrl + wheel zooms, and holding Space gives a hand tool for dragging the view (the middle mouse button works too). On a phone or tablet, drag empty space to move around and pinch to zoom. The zoom control in the corner has −, the zoom level (tap for 100%), + and Fit. To work on several skills at once, drag a box around them on an empty part of the board (on a phone or tablet, tap **☐ Select** first), or Shift-click them. Then drag any selected skill to move them all, or press **Delete** (or the Delete key) to remove them together, with one Undo. The arrangement syncs to your other devices.
- **Topics in the skill tree.** Tap **+ Topic** in a tree's header to add a titled shape (box, pill, circle or diamond, in any colour) that groups the skills connected under it, like "Chords" or "Theory". A topic has no hours of its own: it shows how many of its skills are done, and skills under it unlock just as they would under its parent. Tap the small ✎ on any topic or skill to rename it or change its shape, colour, hours or link.
- **Rewiring lines.** Every skill and topic has a small dot at the top, where its line arrives.
  - **Drag the dot:** onto another skill or topic to connect it there; onto the goal to hang it off the goal again; onto empty space to disconnect it. Its own branch shows red and can't be chosen.
  - **Tap a line or a dot:** a menu with **Disconnect** and **Connect to…**, a list of the goal and every other item.
  - **"Not connected" items** have no line at all. They still count toward the goal, but they and everything under them stay locked until you connect them. **+ Topic** starts topics this way, so they don't have to come from the main goal.
  - **Every change has Undo.**
- **Locked like a video game.** A skill unlocks only when the skill above it has its hours. Topics pass straight through: everything under a topic that hangs off the goal starts open. Example: goal "Draw" → topic Foundation → Anatomy (20h) and Perspective are open; Character design under Anatomy opens once Anatomy has 20h; Background design under it opens after Character design's 40h.
  - Locked skills are greyed with 🔒 and say what they wait for ("Needs Anatomy · 12h left", or "Not connected"). Open ones glow; unlocking shows "🔓 … unlocked!" and a pulse.
  - Moving a skill under one that isn't finished, or disconnecting it, locks it again with its whole branch. Hours it had are kept and it carries on from there when it opens again (locked skills don't gain hours). Finished skills stay finished.
  - **The edit box's "Where it goes"** now also works for items that already exist, including **Not connected**.
- **Import a tree from a file.** **⇪ Import** (in the Goals list, or a tree's **⋯** menu) reads a `.md`, `.txt`, Word `.docx` or `.pdf` file: headings become topics and bullet points become skills (indented bullets become sub-skills). Write `20h` or `1.5 hours` in a line to set that skill's hours (5h by default). A preview shows the result first; pick which skill the hours link to and whether to add to this goal or make a new one. PDFs use their text sizes and bookmarks to find headings (a scanned PDF with no text can’t be read). One tap undoes it.
- **Quests.** A to-do list with subtasks nested to any depth, plus optional descriptions, due dates and repeats. Dates are coloured like Todoist: green today, orange tomorrow, purple this week, red overdue. A repeating quest pays out when you complete it, then moves to its next date (its subtasks reset), with an Undo. Difficulty sets the reward: Easy +10 XP / 5 gold, Medium +25 / 12, Hard +50 / 25, Tiring +100 / 50. Quests and their subtasks always sort Easy → Medium → Hard → Tiring, top to bottom, and the difficulty colours run green → red. Tap ▶ on a quest to time it with the focus timer — time logged accumulates on the quest and earns XP and gold for its linked skill (if it has one). Tap ■ to stop.
- **Adding and editing, like Todoist.** Quests, habits, skills, goals and tree skills share one add box: a name, a description, detail chips and a footer. Press Enter to add; the box stays open for the next one. Typed shortcuts are highlighted and set the details:
  - dates: `today`, `tomorrow`, `fri`, `next week`, `in 3 days`, `dec 5`
  - repeats: `every day`, `every mon, wed`, `every weekday`, `every 2 weeks`, `monthly`
  - difficulty: `!easy`, `!medium`, `!hard` or `!tiring`, or `p1` (Tiring) to `p4` (Easy)
  - where it goes: `#` and the name of a quest (or tree skill)
  - hours for a tree skill: `20h`
  - a time for a quest or calendar block: `3pm`, `at 9am for 45m`, `9-10:30am`

  The Date chip has quick picks, a calendar and Repeat; the menu grows to fit the screen instead of scrolling. Repeat's **Custom…** picks any weekdays (say Mon–Fri and Sat) and every 1–4 weeks. A quest's **Time** chip gives it a time and length: it shows on the quest, sits in the calendar's day and week grid as a block (tap it to complete or edit), and sends a reminder at that time when reminders are on. Esc keeps an unfinished item as a draft. Editing opens the same box with Save (on Home, tap ✎ next to a habit's name to rename it); Delete is in its ⋯ menu, with an Undo. On a phone, a floating **+** opens the box docked above the keyboard. On a tablet or computer it opens in place from the "+ Add …" row at the end of each list, and the **Q** key opens it from anywhere.
- **First sign-in.** Pick a colour theme, then add 3 habits to start with (type them or tap ideas like "Drink water"; **Skip** is fine), then a 5-step tour points at Home, Quests, Calendar, Goals and the menu (Skills, Progress, Shop), one line each. **Skip** or Esc ends it, and it never comes back.
- **Focus pet.** The pet is always there, from a fresh start on (and after **Reset all**): the pet card on Home, **Pet** in the menu and the Pet shop. With no pet, Home shows "A mystery egg is waiting": take it on the Pet page and it hatches after a focus round of 5 minutes or more. (Before v71 it stayed hidden until you'd logged 15 minutes of focus time.)
  - **Pets are Honkai: Star Rail critters** (for the owner's personal use), shown as clean 32×32 pixel art (flat colours, dark outlines) made from the game's own pictures of them (`tools/pets-art.py` → `pets-art.js`). The app draws every eye itself, in each critter's eye colour, so blinking, sleeping (a thick closed curve, like the game's stickers), smiling, tears and the other moods sit in the face. Chimeras stand on four legs in the three-quarter side view the game shows them in (as in the Chrysos Awoo Championship): their official four-legged picture where one exists, otherwise General Doe-Eyes's official four-legged picture recoloured to that character's fur and ruff colours, with its own headgear (Dux Beast's crown, Gurgling Fish's antlers, Nanus's horn and eyepatch…). They jiggle like jelly the way the cat cakes do in the game: 28 **cat cakes** (Coconut Snow Cap, Rice Dumpling, Red Bean Milk, Diviner Mochi, Troublemaker, Wisteria Cake, Flower-Viewing Dango, Dozing Meow, AstraLatte, Shader Cat, Trash Cake, Pure Sugar Child, Fluffy Firefly, Mint Tiramisu, Lucky Snack, Sesame Cake, Lambda's Friend, Ice Cake, Honey Dice, GraviCrisp, Butterfly Pea Mousse, White Peach Pudding, Sundae Angelica, White Jade Green Dumpling, Gateau Gamer, Blueberry Jar, Charmony Kitty, Akivimeow) and 17 **chimeras** (Master Cat-Thief, Fig Stew, Krenabis, Gummy Roll, Butterfly Cake, Oatmeal, Cyrup, Dux Beast, Gurgling Fish, Vigethos, Candied Apple, Nanus, Toasty Dragon, Lostmera, Kafkanon, Sugarcrystal Camera, Sesame Paste), each showing the character it stands for.
  - **Hatch:** **Take the egg** (name it now, or leave the name empty and it takes its own name). It's a mystery egg: it hatches into one you haven't raised yet (any of them once you have all 45), revealed when it hatches ("It's Honey Dice! (Aventurine)"). Pets from before v65 (Blob, Kit, Moth, Pup, Bun, Lily, Hoot, Waddle, Lotl, Ember) stay until they're gone, and stay in the Album. It hatches after your first focus round of 5 minutes or more; while a round runs it sits in the timer dial and the egg cracks.
  - **Grows while you focus:** 1 pet XP per focus minute. Baby → Child (Lv 5) → Teen (Lv 12) → Adult (Lv 20). Few care mistakes by Adult gives a Bright form, many a Scruffy one.
  - **Looks:** 32×32 pixel art with shading, animated frame by frame: it jiggles and blinks in place (it doesn't walk around the room), hops when happy, chews when eating, shivers when sick and droops when sad.
  - **Care, just the basics:** Hunger, Joy and Health are game-style bars that drain smoothly and flash red when low. Feed a **Meal** (fills hunger by 2, refused when full) or a **Snack** (+1 joy, adds weight), play *Catch the stars* (10 s, up to 5 rewarded games a day), clean up poop (tap a poop to pick it up, or 🧹 Clean for all of it; left 8 h it gets sick: give **Medicine**) and turn the light off at night. **Status** shows age, weight and care mistakes.
  - **Petting:** tap the pet (or **Pet**) and hearts float up. It gives +1 joy at most once every 30 minutes; asleep, it just stirs.
  - **How it feels shows on the pet, one feeling at a time** (most urgent first): sick wears an ice bag on its head with a thermometer in its mouth, hungry has a speech bubble with a drumstick, and low joy makes it angry, with a throbbing anger mark.
  - **Giving up:** stopping a Pomodoro or countdown early makes it sad (a broken star). **Settings → Pet → Focus mode:** Gentle (only stopping counts) or Strict (leaving the app for more than 10 s fails the round).
  - **Missed days:** a day without a 5-minute focus round costs health and joy. After the number of missed days in a row you choose (3, 5, 7, 10, 14 or Never) it passes away; Home warns you 2 days before. **Pause pet** freezes everything for trips.
  - **Album:** every pet you've raised, your focus rounds as stars by day, week, month and year, and the **Collection**: all 45 critters (Cat cakes / Chimeras tabs), the ones you've raised in colour with their character, the rest as silhouettes, with a count like 7/45. Tap any card to see that critter in colour (looking doesn't collect it).
  - **Pet shop** (Shop → Pet shop, or the **🛍️ Pet shop** button under the pet's actions, which shows your gold): Meal 12, Snack 8 and Medicine 20 gold. Hats, rooms, the toy ball, praise and the phoenix feather were removed in v42; anything you'd bought was refunded in gold once. **Pet needs** reminders say when it's hungry, needs cleaning, or is close to passing away.
- **Gold and shop.** **Personal rewards**: create your own rewards with any name, icon and price, then redeem them with gold.
- **Icon picker.** Habits, skills, goals, tree skills, attributes and rewards get their icon from a picker with 1,800+ emoji: categories, a "Popular for habits" set, search (try "gym", "guitar", "study") with **Best matches** first and category tabs showing how many matches each has, and your recently used icons. Windows has no flag emoji (Chrome and Edge show letters like "US"), so there the app loads a small flag font and flags show as pictures.
- **Calendar.** Plan your time in blocks, like Google Calendar, in **Day**, **Week**, **Month** or **Year** view (phones open on Day, computers on Week; the app remembers your choice). On a computer, drag down an empty part of the day to draw a block, or click to plan an hour there; on a phone, tap an empty slot (or the **+**). Name it in the add box: type a time such as `7-8pm`, `9:30am-11` or `at 9am for 45m`, and a date or repeat such as `tomorrow` or `every mon, wed`, or use the Date, Time, Habit and Colour chips. Link a block to a habit and it takes that habit's colour and gets a **▶ Start focus** button that starts the timer on it (XP still comes only from time you log). Drag a block to move it (to another day in Week view; on a phone press and hold it first) and drag its bottom edge to change its length, each with Undo. A repeating block is one series: moving, editing or deleting it changes every repeat. Quests with a due date appear in the all-day row and on the Month and Year views, where you can complete them. Month shows up to three items a day (+N more opens the day); Year tints the days you've planned. Wide screens get a mini month and a "Plan time for" list of your habits beside the calendar. **Day log** (in Day view) lists what you actually did that day and the habits you missed. Tap ✎ on a focus session to change its skill, date, time or minutes, or delete it; check-ins and completed quests can be deleted (hours, XP and gold are corrected, with Undo). Unticking a habit, daily habit, goal check-in or repeating quest now also offers Undo and runs the same chain, rank and quest checks as deleting in the day log; deleting a repeating quest restores its due date and child checklist. Removing a session re-charges a missed-day penalty it had refunded (older entries, before this change, fall back to best-effort reversal). **+ Add a session** logs time you forgot to record, and each skill's details show its recent **History** with the same ✎ and **+ Add past session**. Each missed day costs gold (5 by default; you can change this in Settings).
- **Blocks over several days.** A block can last several days, like a trip (Dec 22–26) or a weekend retreat (Fri 6pm → Sun 2pm). In the block's 📅 menu, switch between **Starts** and **Ends** and tap a day (an end before the start moves the start there), or type it in the name: `dec 22-26`, `dec 30 - jan 2`, `fri to sun`, `fri 6pm to sun 2pm`, `for 3 days`. A typed range with no time is all day. A range that's under way stays this year (typing `dec 22-26` on Dec 23 means this week, not next year); one that's already over means next year. Week and Day views show it as one bar in the all-day row; Month view draws one bar per week row (with ‹ › where it continues); Year view marks every day it covers. Drag a bar (on a computer) to move the whole block; repeats cover the same number of days each time, and the reminder comes once, at the start.
- **Colour themes.** A new account picks one in a "Choose your theme" popup the first time it signs in (tap to preview, **Next** to keep it); change it any time in Settings → **Theme**: XP Life (the purple default) plus 19 themes from the Odysseus AI workspace (original, light, midnight, cyberpunk, retrowave, forest, starfield, ume, terminal, organs, GPT, claude, cute, eclipse, porcelain, arcade, blueprint, monolith, yoyo), using their colours the same way: background, panels, lines, text and one accent. Text always reads at 4.5:1 or better. Light themes have no stars. The choice syncs to your devices.
- **Fits the screen.** Pages end inside the window, so there's no scroll bar unless there's really more to see. The open skill tree and the calendar are exactly one screen tall: only the board or the calendar's hours move.
- **Progress.** One page with two tabs. **Overview**: pick Today, Week, Month or All time to see quests done, habit days and focus time (with ▲▼ against the same stretch before), plus a 30-day quest chart (tap a bar for that day), each habit's chain over the last 14 days, and this week's focus time per skill. **Radar**: see below.
- **Don't break the chain.** Each skill keeps a 🔗 chain of days with time logged on it (Progress shows the last 14 days; its details show 30). A skill day with no time logged costs gold (5 by default; set it to 0 in Settings to turn this off). Habits have their own 🔥 streaks and 30-day completion on Progress.
- **Radar** (Progress › Radar). A radar chart of your skills, or of RPG attributes (Strength, Intelligence, Creativity, Discipline, Charisma, or your own) that grow with the hours of the skills tagged with them. On the Attributes view, tap **Pop out** for a floating, draggable mini attribute radar that stays on screen on every page.
- **Decide.** With 2 or more open quests, a **Can't pick one?** strip with a big die sits under the quest list: tap **Roll**. Roll a die with one side per unfinished quest, counting main quests only, not their subtasks (3 to 20 sides), or flip a coin between two quests. Both are animated and finish in under 3 seconds.
- **Navigation.** Eight pages: Home, Quests, Calendar, Goals (skill trees), Decide, Skills, Progress and Shop (plus Pet once it turns up). Phones and tablets: Home, Quests, Calendar, Goals, Decide and Settings in the bottom bar. **☰** at the top left opens a menu with all pages plus Settings. A **back button** appears in the header whenever you've navigated away from Home, and your scroll position is remembered when you switch between pages. Inside a goal tree, a breadcrumb shows `Home · Goals · <goal name>` so you always know where you are. Tapping **XP Life** at the top goes straight to Home. The **+** floating button changes its label per page and shows a tooltip. iPad and desktop: every page in the sidebar. Explanations (how ranks work, how goals work, the radar) sit behind ⓘ buttons instead of on the page.
- **Account and cloud sync.** Sign in with your email and password (Firebase). Progress syncs automatically to every device you sign in on. The app works offline and syncs when you reconnect. Sync doesn't depend on the devices' clocks agreeing: every upload gets a version id, and an upload only goes through if the account hasn't changed since that device last synced. If two devices both changed things, the app merges them automatically. New and edited quests, habits, skills, goals and logged time from both are kept, something deleted on one device stays deleted, and XP and gold changes add up. This device's copy from before the merge is saved as a backup you can restore from Settings. Coming back to the app (for example, reopening it on a phone) checks the account for changes, and Settings shows when it last synced. Accounts are created in the Firebase console (Authentication → Users); the app has no public sign-up. The code that talks to Firebase is in `cloud.js`.
- **Backup.** Export and import your data in Settings. Data is stored on the device.

- **Pixel-art look.** A purple gradient sky with tiny twinkling stars, an arcade font for titles and numbers, a pixel font for text, icons redrawn as little pixel sprites, a focus dial made of pixel blocks, block progress bars and stepped-corner buttons.

## Run it locally
```bash
cd Habit-Tracker
```
```bash
python3 -m http.server 8080
```
Then open http://localhost:8080.

## Put it online (free): Firebase Hosting
XP Life lives at **https://xplife-81f80.web.app**, on Firebase Hosting in the same Firebase project as sign-in and sync. Every push to `main` deploys automatically through the GitHub Action in `.github/workflows/firebase-hosting.yml` (settings: `firebase.json`, `.firebaserc`). It used to be on Cloudflare (`xplife.jasminetknowles.workers.dev`); some networks block `workers.dev` addresses, so that address now only shows a "new address" notice.

One-time setup (about 10 minutes):
1. [Firebase console](https://console.firebase.google.com) → project **xplife-81f80** → **Build → Hosting → Get started**. Click through; you can skip the command-line steps it shows.
2. [Google Cloud console](https://console.cloud.google.com) (same project) → **IAM & Admin → Service Accounts → Create service account**, named `github-deploy`, with the roles **Firebase Hosting Admin**, **Firebase Authentication Admin**, **API Keys Viewer** and **Cloud Run Viewer**. Then open it → **Keys → Add key → Create new key → JSON**. A key file downloads.
3. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**: name `FIREBASE_SERVICE_ACCOUNT`, value = the whole text of the key file. Delete the downloaded file afterwards, and never paste the key into a chat or the code.
4. GitHub repo → **Actions → Deploy to Firebase Hosting → Run workflow**. About a minute later the site is live. (Until the secret exists, the workflow just skips with a note.)

If `web.app` is ever blocked too, Hosting → **Add custom domain** puts the app on your own domain for free (you pay only for the domain). Any other static HTTPS host works as well.

## Reminders (notifications on any device)
XP Life can remind you even when it's closed: a habit's ⏰ time (only if it isn't ticked yet), calendar blocks (at the start or 10 minutes before), a morning note of quests due today, and when the timer finishes. Turn them on per device in **Settings → Reminders → Turn on**, and pick the options there. Works in Chrome, Edge and Firefox on computers, Chrome on Android, and on iPhone/iPad (iOS 16.4+) when XP Life is added to the Home Screen.

How it works: the app keeps the next 7 days of reminders in your Firebase data (`users/<you>/push/schedule`), next to each device's push address. A small sender in `reminders/` (a Cloudflare Worker on the free plan) checks every minute and pushes what's due through Firebase Cloud Messaging. Your devices never open the sender's address; they only talk to Firebase and Apple/Google, so a network that blocks `workers.dev` doesn't matter.

One-time setup:
1. [Firebase console](https://console.firebase.google.com) → ⚙ **Project settings → Cloud Messaging → Web Push certificates → Generate key pair**. Copy the **public** key (it starts with "B") into `FCM_VAPID` in `index.html`. It's safe to share; the private half stays with Google. **Done:** the key is in the app.
2. [Google Cloud console](https://console.cloud.google.com) → **IAM & Admin → IAM** → edit the `github-deploy` service account → add the roles **Cloud Datastore User** and **Firebase Cloud Messaging API Admin**. (If "Firebase Cloud Messaging API (V1)" isn't enabled under **APIs & Services**, enable it.)
3. Cloudflare dashboard → **Workers & Pages → Create → Import a repository** → this repo (leave **Root directory** empty). The Worker must be named `habit-tracker`; its settings come from `wrangler.jsonc` at the top of the repo (code in `reminders/src/index.js`, a schedule that runs every minute). Then in that Worker: **Settings → Variables and Secrets → Add → Type: Secret**, name `FIREBASE_SERVICE_ACCOUNT`, value = the whole service-account JSON key (the same key as the GitHub secret, or a new key for that account). Every push redeploys it; the build log should end with `Deployed habit-tracker triggers` / `schedule: * * * * *`, and the **Logs** tab (not the build log) shows each run: `reminders {"users":…,"sent":…}`.
4. On each device: **Settings → Reminders → Turn on → Allow**, then **Send a test**. It arrives within a minute, even with the app closed.

## Install on PC, phones and tablets
XP Life installs like a normal app (its own icon and window, works offline) straight from its web address. No app store is needed. There are also real apps to download; see **Apps** below.
- **PC or Mac (Chrome or Edge):** open https://xplife-81f80.web.app, then click the install icon at the right of the address bar (or ⋮ menu → **Install XP Life**). It gets a desktop/Start menu icon and its own window.
- **iPhone / iPad:** open the site in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the site in Chrome, open the ⋮ menu, then tap **Install app**.

## Inviting testers
The app has no public sign-up, so only people you add can use it. In the [Firebase console](https://console.firebase.google.com), open your project → **Authentication** → **Users** → **Add user**, and enter the tester's email and a temporary password. Send them https://xplife-81f80.web.app (or a short [Bitly](https://bitly.com) link such as `bit.ly/xplife` that forwards to it) and the install steps above; they can change the password with **Forgot password?** on the sign-in screen. Each account has its own separate progress. To remove someone, disable or delete their user there.

## Updates
Every change pushed to `main` is deployed to Firebase Hosting by the GitHub Action (see the **Actions** tab) and is live about a minute later on every installed copy. An app that's already open shows **XP Life was updated · Reload**; it never reloads on its own, so nothing you're typing or timing is cut off. When you change app files, bump the version in `version.js`: open apps (including iPhone/iPad home-screen apps) check it whenever they come back on screen and offer **Reload**, and the offline copy refreshes.

## Apps (Android, iPhone/iPad, Windows, Linux)
XP Life also comes as real apps, built from the same files as the website, so every feature lands everywhere. Sign in with the same account and your progress comes with you.

**Get them:** https://xplife-81f80.web.app/download.html shows the right file for each device first, with install steps. Share that link with friends.

### Make a new build
1. Bump `version.js` as usual (`xplife-v31` becomes app version 1.31.0, build 31) and push.
2. GitHub → **Actions** → **Build apps** → **Run workflow**. Tick the platforms you want, then run. It takes about 15–25 minutes.
3. The files go to a release `app-v31` in this repo and in the public downloads repo, and the download page and the apps pick them up. Apps that are already installed then say **XP Life 1.31.0 is ready**:
   - Windows and the Linux AppImage offer **Update**: they install it and restart themselves.
   - Phones and the .deb/.rpm offer **Download**.

Builds only run when you ask. Private repos get about 2,000 free GitHub minutes a month, and Mac minutes count 10×, so a full build uses about 140 (roughly 14 full builds a month). Untick iPhone when you don't need it.

### Downloads repo (do this once)
Firebase's free plan refuses app files (.apk, .exe), so the built apps go to a second, **public** GitHub repo that holds nothing but them. Your code stays private.
1. Create a new repository named `xplife-downloads`. Make it **Public** and tick **Add a README file**, because releases need at least one commit.
2. Create a token: GitHub → your photo → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
   - Name: `XP Life downloads`.
   - Expiration: the longest you're comfortable with.
   - **Repository access:** Only select repositories → `xplife-downloads`.
   - **Permissions:** Repository permissions → **Contents: Read and write**.
3. Generate it and copy it. In **this** repo (Habit-Tracker): **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, name it `DOWNLOADS_TOKEN`, paste and add.
4. Run **Build apps**. The page https://xplife-81f80.web.app/download.html then links to `github.com/<you>/xplife-downloads/releases`.

A different repo name works too: set a repository **variable** (not a secret) `DOWNLOADS_REPO` to `owner/name`. When the token expires, builds still work but stop publishing (the run shows a warning); make a new token and replace the secret.

### Signing keys (do this once)
The keys let updates install over the old app (Android) and let Windows update itself.
1. **Actions** → **Make app signing keys** → **Run workflow**.
2. Open the finished run, download **app-keys** under Artifacts, and unzip it.
3. Open `app-keys.txt` and copy all of its text. Then go to **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, name it `APP_KEYS`, paste and add.
4. Delete the downloaded file, but keep a copy somewhere safe, like a password manager. Don't run it again: new keys mean everyone reinstalls once.

Without `APP_KEYS` the apps still build, but each build has a different key: Android needs an uninstall before an update (sign in again afterwards), and Windows and Linux can't update themselves.

### iPhone and iPad without a Mac (free)
GitHub's Mac machines build an unsigned `.ipa`, and **AltStore** installs it with your own free Apple ID. Each build also publishes an AltStore **source**, https://xplife-81f80.web.app/download/altstore.json. The download page's **Copy AltStore source** button copies it; add it in AltStore → **Sources** → **+**.

From then on:
- XP Life installs with **Get**.
- New versions show as **Update** in AltStore → My Apps.
- AltServer on your PC renews the app over Wi-Fi every week, with **Launch at Login** in its tray menu. You don't do anything.

The limits:
- A free Apple ID holds 3 apps like this, and AltStore counts as one.
- **Developer Mode** must be on.
- The PC must be on and on the same Wi-Fi at least once a week.

Sideloadly also works, but then you renew it yourself every 7 days. The App Store needs an Apple Developer account ($99 a year).

### What's different in the apps
- **Reminders** are scheduled on the device itself. They need no server, work offline, and work even when signed out. Turn them on in **Settings** → **Reminders**.
  - **Phones** keep the next ~60 reminders, so open the app at least once a week.
  - **Computers** show reminders while XP Life runs. Closing the window keeps it in the tray; **Quit** is in the tray icon's menu. **Settings** → **Start-up** opens it at sign-in.
- **The running timer outside the app:**
  - iPhone and iPad (iOS 16.2+): a **Live Activity** on the Lock Screen and in the Dynamic Island.
  - Android: an ongoing notification.
  - Both show the skill, the phase and a countdown that keeps going while XP Life is closed; "Time's up!" shows when it runs out.
  - Pausing or stopping updates it the next time the app is open.
  - On iPhone it can be turned off in Settings → XP Life → Live Activities.
  - With a free Apple ID, its widget extension uses one extra App ID (the limit is 10 a week).
  - The code is in `native/ios/App/LiveTimer/` and `LiveTimerPlugin` (iOS and Android). `native/ios/add-live-timer.rb` adds the extension to the Xcode project.
- **Pop out** works differently on each device:
  - Windows and Linux: a small always-on-top window.
  - Phones and tablets (apps and website): not shown; the Lock Screen timer covers it.
- **Export backup** opens the share sheet on phones and a Save dialog on computers.
- **Linux** comes as an AppImage (any distribution, updates itself, ~80 MB) and as `.deb` / `.rpm` packages (~4 MB). Sounds play through the app's own player (the Linux web view's live audio stops after one sound): the page renders each sound to a small WAV and the app plays it through ALSA, PulseAudio or PipeWire. Dropdowns and date pickers are drawn by the app in the current theme, so they look the same as everywhere else (the Linux web view would otherwise draw light system boxes).

### Working on the apps
Everything lives in `native/`:

| Path | What it is |
|---|---|
| `native/build.mjs` | Copies the website files into `native/www`. It bundles Firebase in from npm, so the apps start offline, and adds `native.js` and `pop.html` |
| `native/src/native.js` | The bridge (`window.Native`) for notifications, haptics, saving files, updates, the tray window and the back button. `index.html` uses it only when it exists |
| `native/android`, `native/ios` | The Capacitor phone projects |
| `native/src-tauri` | The Tauri desktop app (Rust): tray, reminder clock, single window, start-up and self-update |
| `native/assets`, `native/make-icons.mjs` | Icon and splash sources, made from `icon.svg` |

Commands, run from `native/` after `npm install`:
- `npm run build`: refreshes `native/www` after you change app files. The workflow does this itself.
- `npm run android` / `npm run ios`: build, then copy into the phone projects (`npx cap open android` opens Android Studio).
- `npm run desktop:dev`: opens the desktop app with Rust installed (on Linux it also needs `libwebkit2gtk-4.1-dev`).
- New icons: `node make-icons.mjs`, then `npx @capacitor/assets generate --android --ios`, then `npx tauri icon assets/app-icon.png`.

## Rank table
Total hours logged on a skill when it reaches each rank. Moving from a 3 rank to the next tier also needs that tier's Ascension quest.

| Tier | 1 | 2 | 3 | Next tier at |
|---|---|---|---|---|
| Rookie | 0h | 8h | 18h | 29h |
| Amateur | 29h | 41h | 55h | 71h |
| Skilled | 71h | 89h | 109h | 131h |
| Veteran | 131h | 157h | 186h | 219h |
| Elite | 219h | 256h | 298h | 346h |
| Specialist | 346h | 400h | 461h | 531h |
| Pro | 531h | 613h | 710h | 827h |
| Expert | 827h | 975h | 1,169h | 1,419h |
| Master | 1,419h | 1,740h | 2,148h | 2,658h |
| Senior | 2,658h | 3,306h | 4,117h | 5,137h |
| Prodigy | 5,137h | 6,438h | 8,055h | Legend at 10,000h |

## Files
| File | What it is |
|---|---|
| `index.html` | The page and all the app logic (JavaScript) |
| `styles.css` | All the styling, in numbered sections (contents list at the top) |
| `cloud.js` | Sign-in and the cloud storage calls (Firebase) |
| `sync.js` | Keeping devices in sync: one sync at a time, version ids instead of clocks, merging when two devices both changed things |
| `sound.js` | Sound effects and timer alarms, made on the fly (the Linux app plays them through its own player) |
| `pets-art.js` | The Honkai: Star Rail critters as 32×32 pixel art with the eyes taken out, plus each one's eyes (place, size, colour, style) and mouth. Made by `tools/pets-art.py` from the wiki's official pictures |
| `pets.js` | Draws the pets: decodes those pictures, draws every eye (open, shut, smiling and the other moods), the growth stages, the jelly jiggle, the mystery egg and the resting stone |
| `import.js` | Reading .md, .docx and .pdf outlines for "Import a file" in the skill tree |
| `emoji.json` | Data for the icon picker, built by `tools/build-emoji.mjs` |
| `fonts/` | The arcade and pixel fonts, and the flag emoji font loaded only on devices without flag emoji (Windows), with their licences |
| `version.js` | The app version. Bump it whenever you change any file (open apps then offer Reload) |
| `sw.js` | Offline cache, named after the version in `version.js` |
| `reminders/`, `wrangler.jsonc` | The reminders sender: the Cloudflare Worker `habit-tracker`, which pushes due reminders every minute (see Reminders) |
| `firebase.json`, `.firebaserc`, `.github/workflows/firebase-hosting.yml` | Firebase Hosting settings and the GitHub Action that deploys every push to `main` |
| `manifest.json`, `icon*` | App name, colours and home-screen icons |
| `download.html` | The app download page. It reads `download/version.json`, which "Build apps" puts on the site, and links to the files in the public downloads repo |
| `native/` | The phone and desktop apps (see **Apps**) |
| `.github/workflows/apps.yml`, `app-keys.yml`, `.github/app-release.mjs` | "Build apps", "Make app signing keys", and the release step that writes `version.json` and `latest.json` |

## Tuning
The game rules are constants near the top of the `<script>` in `index.html`:
- `TIERS`, `RANK_T`: rank names, colours and the total hours for each rank; `ASC_XP_PER_H`, `ASC_GOLD_PER_H`: Ascension quest rewards
- `DIFF`: rewards for each quest difficulty
- `XP_PER_MIN`, `HABIT_XP`, `HABIT_GOLD`, `MIN_PER_GOLD`
- `xpForLevel`: the level curve
- `TREE_XP`, `TREE_GOLD`: skill tree rewards per hour; `MILESTONES`: chain celebration days

The colours are in section 1 of `styles.css` (`--bg1`, `--bg2`, `--bg3`, `--accent`, `--grad`).

## Credits
Emoji names and search keywords come from [emojibase-data](https://emojibase.dev) (MIT licence).

Titles and numbers use ArcadeClassic by Jakob Fischer ([pizzadude.dk](https://www.pizzadude.dk)), supplied by the app's owner for personal use under its licence. The pixel fonts are [DotGothic16](https://github.com/fontworks-fonts/DotGothic16) and [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans), both under the SIL Open Font License (copies in `fonts/`).

Flags on Windows use the Twemoji Country Flags font from [country-flag-emoji-polyfill](https://github.com/talkjs/country-flag-emoji-polyfill) (MIT licence). The flag artwork is [Twemoji](https://github.com/twitter/twemoji) by Twitter, used under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/).
