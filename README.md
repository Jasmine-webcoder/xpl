# Habit-Tracker (Questly)
For leveling up your skills.

A gamified habit tracker. It's a Progressive Web App (PWA), so one codebase runs in the browser and installs on iPhone, iPad and Android.

## Features
- **XP and levels.** A liquid "magic jar" fills as you earn XP. It sloshes, bubbles and sparkles, then empties and refills each time you level up.
- **Skill ranks.** Ranks are based on the hours logged on a skill: Bronze (0h), Silver (10h), Gold (30h), Platinum (75h), Diamond (150h), Titanium (300h). A higher rank earns more XP per minute (×1 up to ×2.5).
- **Timers.** Pomodoro (focus, short break, and a long break every 4 rounds), Stopwatch and Countdown. Link a timer to a skill to log the time and earn XP and gold.
- **Quests.** A to-do list with subtasks nested to any depth. Difficulty sets the reward: Easy +10 XP / 5 gold, Medium +25 / 12, Hard +50 / 25, Epic +100 / 50.
- **Gold and shop.** Create your own rewards with any name, emoji and price, then redeem them with gold.
- **Calendar.** See what you did each day and which habit days you missed. Each missed day costs gold (5 by default; you can change this in Settings).
- **Backup.** Export and import your data in Settings. Data is stored on the device.

## Run it locally
```bash
cd questly
```
```bash
python3 -m http.server 8080
```
Then open http://localhost:8080.

## Put it online (free)
Upload the folder to any static host: Netlify Drop (drag and drop the folder), GitHub Pages, Vercel or Cloudflare Pages. It must be served over HTTPS for install and offline mode to work.

## Install on phones and tablets
- **iPhone / iPad:** open the site in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the site in Chrome, open the ⋮ menu, then tap **Install app**.

## Publish to the App Store and Google Play (optional)
Wrap the app with [Capacitor](https://capacitorjs.com):
```bash
npm init -y && npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
```
```bash
mkdir www && cp index.html manifest.json sw.js icon* www/
```
```bash
npx cap init Questly com.yourname.questly --web-dir=www
```
```bash
npx cap add ios && npx cap add android
```
```bash
npx cap open ios
```
Building for iOS needs a Mac with Xcode and an Apple Developer account. Building for Android needs Android Studio.

## Tuning
The game rules are constants near the top of the `<script>` in `index.html`:
- `RANKS`: hour thresholds and XP multipliers
- `DIFF`: rewards for each quest difficulty
- `XP_PER_MIN`, `HABIT_XP`, `HABIT_GOLD`, `MIN_PER_GOLD`
- `xpForLevel`: the level curve
