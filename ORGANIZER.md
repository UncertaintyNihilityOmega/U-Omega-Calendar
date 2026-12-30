# ORGANIZER: how this project is run
Read this file, then ROADMAP.md, at the start of every session. One area, so one chat plays each role in turn.

## What it is
UΩ Calendar: a calendar and planner for phone and PC, drawn as an infinity chain of weeks. May join an Omega productivity app later.

## User decisions
- Weeks start on Sunday. Monday will be a setting that must never move or lose notes.
- Days before the first full week (1 and 2 Jan 2027) belong to week 1, as lines under it. Their notes are saved with week 1.
- The last week stops on 31 December.
- Odd months have slightly darker borders, even months slightly lighter. Each day part takes the colour of its own month. Week 1 is amethyst, a colour no month uses, because July passes through it.
- Every week holds a four-pointed star. Done days turn star yellow.
- Default theme: Starry Night. Colours live in `THEMES` in `app/js/engine.js`, so a new theme is one more entry.
- Titles and months use font 2, Looking Glass (chosen 2026-12-30), with a border and an interior.
- Opening notes turns the calendar 120 degrees, so the view ends behind the week. The angle is a setting.
- Notes open in a floating squircle window. Days are marked only in the small window of a week, never in the notes.
- The effect of the mouse on the sky is strong but soft, never sudden. A starry tail follows the mouse.
- Holding a week opens its notes after 2.5 seconds; a setting. Double-click does nothing.
- The switch for the descriptions also hides the small arrow at the first week and the hint in the window of a week.
- No marks on weeks that have notes (the user found the dot confusing).
- The bar is at the top. Settings is a gear. Theme and Settings are icons, not words.
- Settings can hide the month names and the descriptions under the calendar.
- Notes stay local on every device for now. If they are synced later, the user prefers Google Drive.
- Notes: one file per year, all weeks of that year inside it.
- Changelog versions are written like `0.1v Part 1`.

## Files
- `Inspiration/`: the user's references. Never on GitHub. `docs/u-omega-calendar.pdf` is the look.
- `fonts/font-sheet.pdf`, `fonts/ttf/`: the 20 fonts. They are drawn by `tools/make-fonts.mjs`, not copied from any font.
- `app/js/engine.js`: dates, ring positions, SVG drawing for any year. `app/js/sky.js`: the moving background.
- `app/js/app.js`: calendar view, top bar, flight to a week, notes view. `editor.js`: the block editor. `store.js`: saving.
- `server.mjs`: runs on this PC only (127.0.0.1), serves `app/` and saves `notes/<year>.json` and `notes/settings.json`. Closes itself a minute after the last window.
- Without that server (a phone or a website) `store.js` saves in the browser instead.
- A week's notes are filed under its Wednesday, which a Sunday week and the Monday week beside it share. That is why changing the first day moves nothing.
- `UΩ Calendar.lnk`: opens the app. Remake it with `tools/make-launcher.ps1` if the folder moves.

## Commands
- `node tools/test.mjs`: engine self-test. Run it after every engine or font change.
- `node tools/apptest.mjs [folder for pictures]`: drives the real app in a hidden Chrome with its own temporary notes. Run it after every app change.
- `node tools/make-fonts.mjs`, then `python tools/build_ttf.py`: rebuild the fonts.
- `node tools/render.mjs 2027 <font number>`: calendar PDF. `node tools/render.mjs fonts`: font sheet. Add `--png <file>` for a picture.

## Environment
- Windows 10, Node 24, Python 3.14 with fontTools. No Android SDK; Java is version 8, too old for Android builds.
- The Ω in the folder name works. `WScript.Shell` cannot write it, so the launcher script uses the Unicode shell interface.
- `.gitignore` keeps `notes/` and other people's pictures out.
- Some graphics drivers lose the fill of one very long SVG path, so text is drawn word by word.
- Repository: https://github.com/UncertaintyNihilityOmega/U-Omega-Calendar, public. GitHub Pages serves the `main` branch from the root; `index.html` there forwards to `app/`. Every push publishes.
- After changing a file of the app, raise the number in `CACHE` in `app/sw.js`.
