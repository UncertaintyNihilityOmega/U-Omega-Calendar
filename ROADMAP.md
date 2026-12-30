# ROADMAP: build queue and current state
## Now
- Next: the user looks at Nature, Higanbana and Mosaic on the real phone, after the app has updated itself.
- USER: look at the lock screen after midnight (under For the user). Then item 8 is finished.
- Google Drive sync and home Wi-Fi sync both work between the real PC and phone.
## Rules
- After each step: run the self-test, look at the result, update this file and CHANGELOG.md.
- The queue holds unfinished items only. Numbers never change.
## Queue
8. **Android app, on a real phone**: works on a TECNO KM8n with Android 15, with the lock screen in the middle and the marked days on it. Done when the lock screen has moved to the next day by itself, and the old picture has come back after turning it off.
11. **Editor extras**: select across several blocks. Done when it works with mouse and touch.
12. **Backup of website notes**: save all notes to a file and load them again, because clearing the browser deletes them. Done when a browser can move its notes to the PC or the Android app.
17. **Nature theme**: lotus flowers over watercolour leaves. Built and tested on the PC. Done when the user likes it and it runs on the real phone.
19. **Higanbana theme**: built with five backgrounds and tested on the PC. Done when it runs well on the real phone.
20. **Mosaic theme**: built with four crystals and tested on the PC. Done when it runs well on the real phone.
## Done
- 1 Understand the original: ring, ray and curve sizes measured from its PDF (2026-12-30).
- 2 Edited PDF, 20 fonts, launcher with icon, preview page (2026-12-30).
- 3 Look frozen with Looking Glass, PDF rebuilt (2026-12-30).
- 4 App shell: a small local server instead of Electron, so nothing had to be downloaded and the same code can go on the web and the phone (2026-12-30).
- 5 Calendar view: zoom, star cursor, touch effect, marking days, auto-hiding top bar (2026-12-30).
- 6 Week notes: 3-second hold, 2.5D flight, editor, one file per year (2026-12-30).
- 7 Settings: title, first day, month names, descriptions, moving sky. The lock-screen toggle is shown but waits for item 8 (2026-12-30).
- 10 GitHub repository, README, licence, website that installs and opens offline, live at https://uncertaintynihilityomega.github.io/U-Omega-Calendar/app/ (2026-12-30).
- 11 (part) Drag blocks to reorder (2026-12-30).
- 13 Home Wi-Fi sync, optional: tested with the real phone, about 5 seconds each way (2026-12-30).
- 14 START-HERE for the PC download, privacy page, setup guide for beginners (2026-12-30).
- 9 Google Drive sync with the real Google, confirmed by the user; made faster (2026-12-30).
- 15 Lock screen: centered, year setting, circle switch (2026-12-30).
- 16 Steampunk theme with the background Pinhole Planetarium, loved by the user, runs on the real phone (2026-12-30).
- 18 Automatic updates: the real phone moved to a published version by itself (2026-12-30).
## For the user
- **Lock screen**: tomorrow, look whether the mark has moved to the new day without opening the app. It shows only when the lock screen shows the current year.
- **Signing key**: keep a private copy of `android/signing.jks`, for example on a USB stick.
