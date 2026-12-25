# 🏋️ IronCoach — Your AI Personal Trainer

A complete gym training app + tracker that feels like having a personal trainer beside you.
Built as a **PWA (Progressive Web App)**: it's a web page AND an installable Android app from the same code.

## ✨ What it does

| Feature | Details |
|---|---|
| 🤖 **AI Coach chat** | Tell it *"chest today, 45 minutes"* → it builds the session. Refuse the plan → it builds another. Ask it anything about training, diet, belly fat, recovery. Optional: plug in a Claude API key (Settings) for full AI conversation. |
| ⏱ **Guided trainer mode** | After you approve a plan the app runs the whole session: GET READY → WORK → REST phases with countdown rings, and a **distinct sound tone for every event** — rising tones = start, falling = stop, low gong = rest, ticks = 3-2-1, arpeggio = session complete. Plus spoken voice cues. |
| 📼 **Animated exercise demos** | 73 exercises, every one with an animated figure showing the full movement, step-by-step instructions, coach tip, and most common mistake. |
| 📊 **Full tracking** | Every session recorded: sets, weights, reps, volume, calories. Weekly volume chart, muscle-split donut, body weight + **waist** tracking. |
| 📈 **Smart progression** | Completed all target reps? Next session the app suggests more weight automatically. It also suggests *which* muscle group to train based on your rotation. |
| 🔥 **Belly-fat mission** | The main goal. Daily hints, calorie + protein targets computed from your body, a core "belly finisher" appended to every plan, HIIT finishers, waist trend tracking. |
| ⚙ **My Gym** | Toggle exactly which machines your gym has — plans only use what's available. Add custom machines and the coach programs them too. |
| 🎯 **Goal modes** | Shred/Dry out · Lose weight · Tone · Gain muscle · Raw strength — each retunes reps, rest timers, cardio and calorie targets. Rest length is further adjustable. |
| 🆕 **Version 2** | Warm-up and cool-down, effort rating that adjusts the next set, exercise swap at any time, resume after an interruption, personal bests, training calendar, daily water/protein/habit checklist, kg/lb conversion. On Android also: training reminders, a rest-over alert in the background, native voice and vibration. |

## ▶ Run it (web)

```
python -m http.server 8123 --directory "D:\88_Claude_Projects\88.74_TRAINING\ironcoach"
```
Then open http://localhost:8123

(Any static file server works — there is no backend. All data stays in your browser's localStorage.)

## 📱 Install on Android (as a real app)

A PWA installs from a URL served over **HTTPS**. Three options:

1. **Easiest — free static hosting:** upload this folder to Netlify Drop (drag & drop), GitHub Pages, or Cloudflare Pages. Open the URL in Chrome on your phone → menu ⋮ → **"Add to Home screen" / "Install app"**. It installs with the IronCoach icon, opens fullscreen, and works offline (service worker).
2. **Same Wi-Fi quick test:** run the server above, open `http://<your-PC-ip>:8123` on the phone (works, but Chrome only offers full install over HTTPS/localhost).
3. **Real APK:** the Android project is in `mobile/`.

```
cd mobile
npm install
npm run sync
cd android
./gradlew assembleRelease
```

The result is `mobile/android/app/build/outputs/apk/release/app-release.apk`. Release signing reads `ironcoach-signing/` next to this
folder (or the file named by `IRONCOACH_SIGNING`). Keep that folder private and backed up: updates must be signed with the same key.

## ✅ Tests

`node tests/logic.test.mjs` checks the engine and coach. `node tests/device.mjs <adb> <serial> <screenshot dir>` drives the debug APK
on a test device. It erases the app's data there first.

## 🗂 Files

```
index.html                 app shell
css/style.css              design system (dark / volt)
js/data.js                 73 exercises, equipment, goals, belly-fat tips, knowledge base
js/anim.js                 skeletal animation engine (46 movement animations)
js/platform.js             web/Android differences (voice, vibration, alerts, files)
js/coach.js                AI coach: intent engine + optional Claude API
js/workout.js              session builder, progression, guided phase machine, tone synth
js/charts.js               SVG charts (volume, body, muscle split)
js/app.js                  state, onboarding, screens, routing
sw.js / manifest.webmanifest / icons/   PWA layer
assets/                    AI-generated imagery (Higgsfield)
```

## 🔒 Privacy

Everything is stored locally in your browser (`localStorage`). Export/import backups from Settings.
The only network call the app can make is the optional Claude API (if you add your own key).
