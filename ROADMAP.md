# ROADMAP: build queue and current state
## Now
- USER: turn on GitHub Pages (steps under For the user).
- The app works on the PC and as a website. The Android app is next.
## Rules
- After each step: run the self-test, look at the result, update this file and CHANGELOG.md.
- The queue holds unfinished items only. Numbers never change.
## Queue
8. **Android app**: the same app in an APK, with today's calendar on the lock screen. Check on a real phone whether the old wallpaper can be read back; if not, ask for the old picture when the setting is turned on. Done when it works on the user's phone.
9. **Sync between phone and PC** with Google Drive: later, only when the user asks.
11. **Editor extras**: drag blocks to reorder, select across several blocks. Done when both work with mouse and touch.
12. **Backup of website notes**: save all notes to a file and load them again, because clearing the browser deletes them. Done when a phone can move its notes to the PC.
## Done
- 1 Understand the original: ring, ray and curve sizes measured from its PDF (2026-12-30).
- 2 Edited PDF, 20 fonts, launcher with icon, preview page (2026-12-30).
- 3 Look frozen with Looking Glass, PDF rebuilt (2026-12-30).
- 4 App shell: a small local server instead of Electron, so nothing had to be downloaded and the same code can go on the web and the phone (2026-12-30).
- 5 Calendar view: zoom, star cursor, touch effect, marking days, auto-hiding top bar (2026-12-30).
- 6 Week notes: 3-second hold, 2.5D flight, editor, one file per year (2026-12-30).
- 7 Settings: title, first day, month names, descriptions, moving sky. The lock-screen toggle is shown but waits for item 8 (2026-12-30).
- 10 GitHub repository, README, licence, website that installs and opens offline (2026-12-30).
## For the user
- **Turn on GitHub Pages.** Repository → Settings → Pages → Source "Deploy from a branch" → Branch `main`, folder `/ (root)` → Save. The site is up after a minute or two.
- **Phone**: say which phone you have.
