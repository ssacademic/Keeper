# keeper — v9 (proactive PWA)

One companion, four files. Static hosting only — no server, no cost.

## Deploy on GitHub Pages (~3 minutes)
1. Create a new **public** repo (e.g. `keeper`).
2. Upload these five files to the repo **root**: `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`.
3. Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → Save.
4. Wait ~1 minute, then open `https://<your-username>.github.io/keeper/` on your phone.

(Netlify Drop or Vercel also work — drag the folder in. Anything that serves these files over HTTPS is fine.)

## Install + let it reach you
- **Android / Chrome:** open the URL → menu → *Install app* (or the install prompt). Open the installed app → the keeper will ask to reach you, or use ⚙ → *Let me reach you*.
- **iOS / Safari:** Share → *Add to Home Screen* → open from the icon → allow notifications when asked.

## What "reaching you" honestly does (platform truth)
| Situation | Android/Chrome (installed) | iOS (installed) | Desktop |
|---|---|---|---|
| App open | in-surface moment (no notification needed) | same | same |
| App backgrounded / phone locked | notification fires at moment time | notification fires while backgrounded | fires while browser runs |
| App fully closed | opportunistic via Periodic Background Sync (Chrome wakes the worker periodically — timing approximate, not guaranteed to the minute) | **not yet** — iOS only wakes for server-sent push | not yet |

Closing that last gap is **v9b**: a free Cloudflare Worker (cron trigger + Web Push/VAPID, $0 tier) that sends true pushes at your moment times. The service worker in this build already contains the `push` handler — v9b needs zero changes to the app itself.

## Notes
- Notifications are only scheduled for moments still unanswered — answer the morning, and midday is the next you'll hear.
- All data stays in your browser (localStorage + IndexedDB). The optional Gemini key is only ever sent to Google's API.
- Don't publish a fork with your key saved in it.
