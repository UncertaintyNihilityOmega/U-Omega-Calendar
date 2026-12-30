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
- Second theme: Steampunk, after `Inspiration/steampunk-gear.jpg`. The weeks are gears that really mesh and turn slowly; holding a week drives the whole train faster.
- Week 1 is a clock with the real time, not a gear: with it the left loop would be a ring of 27 wheels, and an odd ring cannot turn. A small copper wheel links the two loops.
- The Steampunk background is Pinhole Planetarium, chosen from 30 (2026-12-30): a mix of gears, star map and hexagonal plates. The plates are a little see-through and shrink to nothing under the hand. The wall behind the wheels is rippled sand that glows orange, never plain (the user found a paler, softer sand worse).
- The lock screen follows the current theme.
- The Android app updates itself, with a switch in its Settings. It is off until the user of the phone turns it on, because Android asks for that permission.
- Third theme: Nature, after `Inspiration/leafs.png` and `lotus.jpg`. The weeks are lotus flowers from above. The day ring goes around the lotus, not across it; around a spiky flower like the spider lily it must be small and sit at the heart (`ring: 3.05`), or every flower looks like a wheel.
- Fourth theme: Higanbana, red spider lilies from above. Five backgrounds, a choice in Settings: The Field Below (the usual one), The Stitched Field, Torn Like Glass, The Shattered River, The Other Shore (2026-12-30, from 20 ideas and then 10 hybrids).
- Fifth theme: Mosaic, crystals over glass shards. Four crystals, a choice in Settings: Crown of Four (the usual one), Opal Mosaic, Diamond Sun, Hyper Opal (2026-12-30, chosen the same way).
- Loading a theme: the slow part is the graphics driver translating a background, seconds the first time and almost nothing later. So a small picture (`app/soon/`) shows first, and `warmUp()` in `app.js` prepares the other backgrounds while nothing else happens. After changing a background, run `node tools/make-soon.mjs`.
- A new theme needs: an entry in `THEMES`, its colours and pointers in `app.css`, a kind of tail in `tail.js`, its scripts in `index.html` and `sw.js`, small pictures from `make-soon.mjs`, and tests. The descriptions must show the real week as it changes with the marked days.
- Sixth theme: Cherry, after `Inspiration/cherry1.png`, `cherry2.jpg` and `cherry3.jpg`: five backgrounds and four flowers (Golden Crest was not chosen), each a choice of its own; it starts with Cherry Rain and Eightfold (2026-12-30).
- A choice that belongs to one theme is visible in Settings only while that theme is on (`choices` in `THEMES`; a theme may have one for the background and one for the week shape).
- The gallery is for testing new ideas and views. It lives in `gallery/`, not in `Inspiration/`, and is on GitHub (2026-12-30). New designs always go there first and the user chooses there (hearts, then "My picks"), before they go into the app.
- iPhone: the website on the Home Screen, because a real iOS app needs a Mac and a paid Apple account. Mac: the PC version with its own start file. Friends of the user test both.
- A backup file joins, it never replaces or deletes. It is readable on purpose, so the user can open it anywhere; the app says so.
- Titles and months use font 2, Looking Glass (chosen 2026-12-30), with a border and an interior.
- Opening notes turns the calendar 120 degrees, so the view ends behind the week. The angle is a setting.
- Notes open in a floating squircle window. Days are marked only in the small window of a week, never in the notes.
- The effect of the mouse on the sky is strong but soft, never sudden. A starry tail follows the mouse.
- Holding a week opens its notes after 2.5 seconds; a setting. Double-click does nothing.
- The switch for the descriptions also hides the small arrow at the first week and the hint in the window of a week.
- No marks on weeks that have notes (the user found the dot confusing).
- The bar is at the top. Settings is a gear. Theme and Settings are icons, not words.
- Settings can hide the month names and the descriptions under the calendar.
- Notes stay complete on every device; Google Drive only holds an encrypted copy to compare with. Sync must be secure and must never lose notes.
- The lock screen shows the calendar in the middle and as big as in the app, although the clock lies over it (the user's choice). Its year is a setting. By default it is the year the app opens with (`yearNow` in `engine.js`: not before 2027).
- The circle around this week is a setting.
- Two ways to sync, one at a time, both optional: Google Drive, and home Wi-Fi (PC and phone directly).
- The PC download makes its own icons: `START-HERE.vbs`.
- `docs/google-drive-setup.md` is written for someone who does this for the first time. Keep it that way.
- The website's Settings offers the Android app and the PC version for download.
- Notes: one file per year, all weeks of that year inside it.
- Changelog versions are written like `0.1v Part 1`.

## Files
- `Inspiration/`: the user's references. Never on GitHub. `docs/u-omega-calendar.pdf` is the look.
- `fonts/font-sheet.pdf`, `fonts/ttf/`: the 20 fonts. They are drawn by `tools/make-fonts.mjs`, not copied from any font.
- `app/js/engine.js`: dates, ring positions, SVG drawing for any year. `app/js/sky.js`: the moving background of Starry Night.
- `app/js/gears.js`: draws the turning weeks; `UO.train` in `engine.js` says how they mesh. `app/js/steam.js`: runs the Steampunk background and remembers the hand (heat, trace, wind, water). `app/js/steam-backs.js`: the background.
- `app/js/blooms.js`: draws weeks that are flowers or crystals; its first lines say how to add one. `app/js/nature.js`: the background and the lotus of Nature. `app/leaves.webp` is painted by `tools/make-leaves.mjs`. `app/js/higanbana.js`: its five backgrounds and the spider lily. `app/js/mosaic.js`: its background and four crystals.
- `gallery/`: the place to try new ideas and views before they go into the app. `index.html` shows every option of a set (the first 20 and the 10 hybrids of Higanbana and Mosaic, also the ones not chosen), `bench.html` shows one, `sample.js` is the smallest working set, `shot.mjs` takes pictures of any page. `pictures.mjs` makes the pictures work when the page is opened by double-click. On GitHub, without its pictures (`gallery/shots/` and `gallery/*.png`).
- `app/js/cherry-backs.js`: the five backgrounds of Cherry; their pictures `app/cherry*.webp` are painted by `tools/make-cherry.mjs`. `app/js/cherry.js`: its four flowers. The petals of The Petal Raft are loose pieces and its koi have a mind (`pieces` and `mind` in `steam.js`): a petal is pushed aside whole, never bent.
- `app/js/app.js`: calendar view, top bar, flight to a week, notes view. `editor.js`: the block editor. `store.js`: saving. `backup.js`: notes to a file and back, with the joining rules of the sync.
- Selecting across lines (`editor.js`, "a selection across several lines"): every line is a text field of its own and browsers cannot select across two, so the fields are closed meanwhile and `this.many` holds the two ends.
- Mac: `START-HERE.command`, `tools/make-launcher.sh`, `app/launch.sh`, `tools/mac-common.sh`, and the Mac branches in `server.mjs` and `drive.mjs` (keys in the Keychain). Only `START-HERE.command` needs the executable bit in git.
- `gallery/icons.js`: 20 ideas for the app's icon. The user chose three (`week`, `sakura`, `lily`) and wants to change between them in Settings. `tools/make-icon.mjs` makes all files from the drawings. On Android each is an `activity-alias`; the alias of `week` must stay named `.MainActivity`, or the icon disappears from home screens with an update.
- `app/js/sync.js`: joining (base, mine, theirs), encryption, Drive files. The rules are in `docs/google-drive-setup.md`. `drive.mjs` (PC) and `Drive.java` (Android) only add the key to a request; the page never sees it.
- `wifi.mjs` (PC) and `Wifi.java` (Android): home Wi-Fi sync. The PC keeps the encrypted copy in `notes/.sync/wifi/`. Port 47290: UDP to be found, TCP to talk. Both files must change together, and `tools/pretend-phone.mjs` with them.
- `android/`: a WebView around `app/`, plus notes as files, the Google account and the lock screen (`Lock.java`). The page draws the year once (`app/js/lock.js`); Java adds the mark for today after midnight.
- `Update.java`: asks the website for `download/version.json` every 3 hours while the app is open, fetches a newer app, checks it and installs it when the user leaves the app. So an update reaches phones only after a push, and `build.ps1` must run before it: it writes the app and `version.json` together.
- `android/signing.jks`: private, not in git. Without it the Android app cannot be updated, and Google does not know it.
- `server.mjs`: runs on this PC only (127.0.0.1), serves `app/` and saves `notes/<year>.json` and `notes/settings.json`. Closes itself a minute after the last window.
- Without that server (a phone or a website) `store.js` saves in the browser instead.
- A week's notes are filed under its Wednesday, which a Sunday week and the Monday week beside it share. That is why changing the first day moves nothing.
- `UΩ Calendar.lnk`: opens the app. Open `START-HERE.vbs` again if the folder moves.

## Commands
- `node tools/test.mjs`: engine self-test. Run it after every engine or font change.
- `node tools/apptest.mjs [folder for pictures]`: drives the real app in a hidden Chrome with its own temporary notes. Run it after every app change. On this laptop run one part at a time, with only one hidden browser open: `node gallery/queue.mjs tools/apptest.mjs gallery/shots/app <part>` waits for its turn.
- `node tools/synctest.mjs`: rules of the sync with pretend devices. Run it after every change to `sync.js`.
- `node tools/mactest.mjs`: the Mac version with a pretend Mac. Run it after every change to the Mac files, `server.mjs` or `drive.mjs`.
- `node tools/wifitest.mjs`: the Wi-Fi door with a pretend phone. Run it after every change to `wifi.mjs`.
- `node tools/make-cherry.mjs`, then `node tools/make-soon.mjs`: paints the pictures of Cherry.
- `android/build.ps1 [-Tools <folder>] [-Install]`: builds `download/U-Omega-Calendar.apk`. Run it after every app change, before a push.
- `node tools/make-fonts.mjs`, then `python tools/build_ttf.py`: rebuild the fonts.
- `node tools/render.mjs 2027 <font number>`: calendar PDF. `node tools/render.mjs fonts`: font sheet. Add `--png <file>` for a picture.

## Environment
- Many routers drop calls to everyone (UDP broadcast), so the phone also asks the home addresses one by one.
- TECNO phones block newly installed apps from the network (Phone Master, Network Management): "Operation not permitted" for every call.
- iPhone: Safari deletes the notes of a website after 7 days without a visit, but not of one on the Home Screen, and the two do not share notes. No iPhone or Mac here: nothing of these versions has been seen running.
- Google: the project is "My First Project", app "U-Omega Calendar", in production, one Desktop and one Android client. Publishing needs the home page and `privacy.html`.
- Windows 10, Node 24, Python 3.14 with fontTools. The Android tools are downloaded by `android/build.ps1`; the installed Java 8 is too old.
- The Android tools cannot open a folder with Ω in its name, so the project folder is called `U-Omega-Calendar`. The app keeps the name UΩ Calendar.
- `.gitignore` keeps `notes/` and other people's pictures out.
- Some graphics drivers lose the fill of one very long SVG path, so text is drawn word by word.
- Repository: https://github.com/UncertaintyNihilityOmega/U-Omega-Calendar, public. GitHub Pages serves the `main` branch from the root; `index.html` there forwards to `app/`. Every push publishes.
- After changing a file of the app, raise the number in `CACHE` in `app/sw.js`.
