# UΩ Calendar

A free calendar and planner drawn as an infinity chain of weeks in a starry night. Every week is a ring with a star:
mark the days you kept, close the ring, and the star lights up. Hold a week and the whole calendar turns around to
open its notes, with to-dos, lists, headings, toggles and coloured text.

**Open it:** https://uncertaintynihilityomega.github.io/U-Omega-Calendar/app/

**On Android:** download the [app](https://uncertaintynihilityomega.github.io/U-Omega-Calendar/download/U-Omega-Calendar.apk)
(also in Settings on the website). It can show today's calendar on your lock screen. Android asks you to allow the
installation, because the app is not from the Play Store.

**On an iPhone or iPad:** open the link above in Safari, tap Share, then "Add to Home Screen", and open the calendar from
there. It also works without internet. [More about the iPhone](docs/iphone.md)

**On a Windows PC, with your notes as files:** download the
[repository](https://github.com/UncertaintyNihilityOmega/U-Omega-Calendar/archive/refs/heads/main.zip), unzip it, and
double-click `START-HERE`. It puts a UΩ Calendar icon on your Desktop and in the Start menu. If
[Node.js](https://nodejs.org) (free, 18 or newer) is missing, it offers to open its website.

**On a Mac:** the same download, then right-click `START-HERE.command` and choose Open. [Step by step](docs/mac.md)

The iPhone and Mac versions are new and not yet tried on many devices.

![The calendar for 2027](docs/calendar.png)

![Notes of a week](docs/notes.png)

> **Written by Claude.** This whole project (the app, the drawing, the fonts, the texts) is written by Claude,
> Anthropic's AI, from the ideas and decisions of UncertaintyNihilityOmega. Claude can make mistakes. If you find one,
> I would be happy if you tell me: open an
> [issue](https://github.com/UncertaintyNihilityOmega/U-Omega-Calendar/issues) and say what is wrong.

## How to use it

| Do this | It does |
|---|---|
| Click a week | opens a small window to mark its days |
| Hold a week for 2.5 seconds | the calendar turns and opens the notes of that week |
| Mouse wheel or pinch | zooms, in the calendar and in the notes (with Ctrl) |
| Move to the top of the screen | brings back the top bar: title, year, theme, settings |
| Drag the ⋮⋮ beside a line | moves it, with everything inside it. Sideways changes how deep it sits |
| Drag over several lines, or Shift and the arrows | selects them together: delete, copy, make bold, colour, turn into a list. On a phone, use the button with three lines and a plus |
| Click the ⋮⋮ | turn into another kind, move, duplicate, delete |
| Settings, Icon | another icon for the browser tab, the PC, the Mac and the Android home screen. On an iPhone, choose it before you add the calendar to the Home Screen |
| Ctrl+S | saves at once (notes also save by themselves) |
| Type `/` in the notes | shows every kind of block |
| Type `#`, `-`, `1.`, `[]`, `>` or `"` and a space | heading, bullet, number, to-do, toggle, quote |

Four days in a week close the ring and light its star. Days five, six and seven add the rays. A half-done week stays
half done: carry on from the next star.

## Where your notes are

Your notes stay on your device. There is no account and no tracking. If you turn on Google Drive sync, an encrypted copy
goes to a hidden folder in your own Drive. With Home Wi-Fi sync, your PC and your phone talk to each other directly, without
the internet. [How both work and how to set them up](docs/google-drive-setup.md). [Privacy](privacy.html)

| Opened from | Notes are saved in |
|---|---|
| The website | that browser, on that device. Clearing the browser's site data deletes them, so save them to a file now and then |
| `server.mjs` on a PC | `notes/<year>.json`, one file for each year. Git ignores this folder |
| The Android app | its private folder, one file for each year. Uninstalling the app deletes them |

Settings has **Save notes to a file** and **Load notes from a file**. That is a backup, and the way to move notes from the
website to the PC, the Mac or the phone. Loading joins the notes and deletes nothing. The file is not encrypted.

## State

| Part | State |
|---|---|
| Calendar for any year from 1970 to 2199 | complete |
| Week notes | complete |
| Website, installable, works offline | complete |
| Android app with today's calendar on the lock screen | first version, not yet tried on many phones |
| Google Drive sync between the PC and the Android app | first version, needs a [one-time setup](docs/google-drive-setup.md) |
| Notes to a file and back | complete |
| iPhone and iPad, as an app on the Home Screen | first version, not yet tried on a real one |
| Mac | first version, not yet tried on a real one |
| Home Wi-Fi sync between the PC and the Android app | first version, no setup |
| The Android app updates by itself | a switch in its Settings, off until you turn it on |
| Themes | Starry Night, Steampunk, Nature, Higanbana, Mosaic and Cherry. Higanbana has five backgrounds, Mosaic four crystals, and Cherry five backgrounds and four flowers, chosen in Settings |

What changed: [CHANGELOG.md](CHANGELOG.md). Build queue: [ROADMAP.md](ROADMAP.md).

## Build

There is nothing to build: the app is plain JavaScript without dependencies. These tools are only for changing it.
Requirements: Node 22+ and Chrome or Edge; Python 3 with `fonttools` for the font files.

| Command | Does |
|---|---|
| `node server.mjs --open` | opens the app and saves notes as files |
| `node tools/test.mjs` | engine self-test: dates, positions, labels and note filing for every year |
| `node tools/apptest.mjs` | uses the real app in a hidden browser: mouse, touch, keyboard, files, website, offline, sync |
| `node tools/synctest.mjs` | the rules of the sync: many devices writing at once, accidents, encryption |
| `node tools/mactest.mjs` | the Mac version, with a pretend Mac |
| `node tools/wifitest.mjs` | the Wi-Fi door of the PC app, with a pretend phone: wrong codes, changed and repeated messages |
| `android/build.ps1` | builds the Android app without Android Studio |
| `node tools/render.mjs 2027` | prints the calendar of a year to PDF |
| `node tools/make-fonts.mjs` | draws the 20 fonts; then `python tools/build_ttf.py` makes the font files |
| `node tools/make-sky.mjs` | paints the sky picture |
| `node tools/make-icon.mjs` | draws the icons |
| `START-HERE.vbs`, `tools/make-launcher.ps1` | make the Windows icons that open the app |
| `START-HERE.command`, `tools/make-launcher.sh` | make the Mac app that opens it |

## Repository

| Path | What |
|---|---|
| `app/` | the app: `js/engine.js` (years, positions, drawing), `js/sky.js` (the sky, moving the picture `sky.webp`), `js/editor.js` (notes), `js/store.js` (saving), `js/sync.js` (joining and encrypting notes, for Google Drive and home Wi-Fi), `js/lock.js` (lock-screen picture), `js/app.js` (everything you touch) |
| `server.mjs`, `drive.mjs`, `wifi.mjs` | the small local server for the PC, its way to Google Drive, and its door for your phone |
| `android/`, `download/` | the source of the Android app, and the app |
| `fonts/` | the 20 fonts drawn for this project, with a [sheet](fonts/font-sheet.pdf) showing them all |
| `docs/u-omega-calendar.pdf` | the calendar as a page to print |
| `tools/` | tests and generators |
| [`gallery/`](https://uncertaintynihilityomega.github.io/U-Omega-Calendar/gallery/) | a page for trying new themes and views before they go into the app |
| `ORGANIZER.md`, `ROADMAP.md` | how the project is run |

## Thanks

The infinity chain of weeks, with rings that close after four days, comes from the "Zinciri Kırma" (Don't Break the
Chain) calendar by [Barış Özcan](https://barisozcan.com). This project redraws the idea in its own style and is not
connected with him.

## Licence

Free to use, copy, change, share and sell, with credit: "UΩ Calendar by UncertaintyNihilityOmega" and a link to this
repository. Content (pictures, the PDF, texts and fonts) is under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); code (app, server, tools) is under the MIT License.
Details: [LICENSE](LICENSE).
