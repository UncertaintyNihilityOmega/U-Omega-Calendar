# ROADMAP: build queue and current state
## Now
- USER: connect the PC and the phone to Google Drive, and try the lock screen (under For the user). Then items 8 and 9 can be finished.
- Google is set up and published. The real phone signed in without trouble. Home Wi-Fi sync works between the real PC and phone.
## Rules
- After each step: run the self-test, look at the result, update this file and CHANGELOG.md.
- The queue holds unfinished items only. Numbers never change.
## Queue
8. **Android app, on a real phone**: opens, keeps notes and signs in on a TECNO KM8n with Android 15. Done when the lock screen turns on, moves to the next day and turns off on the user's phone.
9. **Google Drive sync, with the real Google**: sign-in works on the real phone. Done when the PC and the phone share notes through the user's Drive.
11. **Editor extras**: select across several blocks. Done when it works with mouse and touch.
12. **Backup of website notes**: save all notes to a file and load them again, because clearing the browser deletes them. Done when a browser can move its notes to the PC or the Android app.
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
## For the user
- **Google Drive**: Part 2 of `docs/google-drive-setup.md`, on the PC and on the phone, with the same sync password.
- **Lock screen**: on the phone, Settings, "Calendar on lock screen". Choose your present picture when it asks, so that it can come back. Tomorrow, look whether the mark has moved.
- **Signing key**: keep a private copy of `android/signing.jks`, for example on a USB stick.
