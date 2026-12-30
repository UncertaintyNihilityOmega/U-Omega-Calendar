# UΩ Calendar on a Mac

For someone who does this for the first time. You need it once; after that you open the calendar like any other app.

The Mac version is new and **has not been tried on a real Mac yet**. If something looks different from this page, write
down what you see, or take a picture of it.

## Set it up (about 10 minutes)

1. **Get Node.js**, a free program the calendar needs. Open https://nodejs.org/en/download, download the **macOS
   installer** (a file that ends in `.pkg`), open it and press *Continue* until it says it is done. It needs version 18
   or newer.
2. **Download the calendar:**
   https://github.com/UncertaintyNihilityOmega/U-Omega-Calendar/archive/refs/heads/main.zip
3. **Unzip it.** Safari usually does this by itself. If you only have a `.zip` file, double-click it.
4. **Move the folder** `U-Omega-Calendar-main` out of *Downloads* into your home folder: in Finder choose *Go*, then
   *Home*, and drag the folder there. Your notes will live in this folder, so it should not be cleaned away by accident.
5. Open the folder. **Right-click** `START-HERE.command` (or click it with two fingers) and choose *Open*, then *Open*.
6. **If macOS blocks it** (usual on macOS 15 and newer, it says that Apple could not check the file):
   1. Press *Done*. Do not press *Move to Trash*.
   2. Open the Apple menu, *System Settings*, *Privacy & Security*.
   3. Scroll down. Beside the line about `START-HERE.command`, press *Open Anyway*.
   4. Type your Mac password if asked, and press *Open Anyway* again.
7. A window with text opens (it is called *Terminal*). If macOS asks whether *Terminal* or *UΩ Calendar* may use a
   folder, press *Allow* (or *OK*).
8. The calendar opens. You can close the Terminal window.

**Check:** in Finder, *Go*, *Home*, *Applications* there is now **UΩ Calendar**. Drag it to the Dock if you like.

With Chrome, Edge, Brave or Chromium installed, the calendar gets a window of its own. Otherwise it opens in your usual
browser, such as Safari.

## If step 5 or 6 does not work

This way works even when the file is blocked, or macOS says you *do not have appropriate access privileges*:

1. Open *Terminal* (press Cmd and Space together, type `Terminal`, press Return).
2. Type `bash` and one space. Do not press Return yet.
3. Drag `START-HERE.command` from the Finder window into the Terminal window.
4. Press Return.

(For the curious: `chmod +x` and then the dragged file gives it back the right to be double-clicked.)

## Every day

- Open **UΩ Calendar** from the Dock, or from the *Applications* folder in your home folder.
- Close its window when you are done. The part that runs in the background stops by itself after a minute.
- If you **move or rename** the calendar folder, open `START-HERE.command` in it once more. This repairs the app.

## Where your notes are

In the folder `notes` inside the calendar folder, one file for each year (`2027.json` and so on). They stay on your Mac.
If you delete the calendar folder, the notes are deleted with it.

## Move your notes from another device

1. On the old device: the gear (*Settings*), *Save notes to a file*.
2. Bring that file to the Mac, for example with a USB stick or your own cloud folder.
3. On the Mac: the gear, *Load notes from a file*, and choose it. Nothing is deleted: the notes are joined.

Anyone who has that file can read your notes, so delete the copies you no longer need.

## Sync with an Android phone

It works as on a Windows PC: see [the steps](google-drive-setup.md). Where they say *PC*, that is your Mac, and where
they say *Windows*, that is macOS.

- **Home Wi-Fi sync** is the easy one. macOS may ask whether *UΩ Calendar* may find devices on your **local network**, or
  whether *node* may accept **incoming connections**. Press *Allow*. To change it later: *System Settings*, *Privacy &
  Security*, *Local Network*, and *System Settings*, *Network*, *Firewall*, *Options*.
- The calendar keeps one key in the **Keychain** of your Mac (its name there is `U-Omega-Calendar`), which locks the
  saved sync codes. If macOS asks about it, press *Allow*.

## When something does not work

| What you see | What to do |
|---|---|
| A message about Node.js | Do step 1, then open `START-HERE.command` again |
| "The calendar's folder cannot be opened" | Open `START-HERE.command` in the folder again. If you did not move the folder: *System Settings*, *Privacy & Security*, *Files & Folders*, and allow *UΩ Calendar* |
| "The calendar could not start" | The reason is in the file `notes/.sync/mac.log`. In Finder, press Cmd, Shift and the full stop together to see the `.sync` folder |
| Nothing happens when you open the app | Use the Terminal way above; it shows what goes wrong |
| The phone does not find the Mac | Both in the same Wi-Fi (not a guest network), the calendar open on both, and the questions above answered with *Allow* |

**To remove it:** save your notes to a file first. Then delete **UΩ Calendar** from the *Applications* folder in your
home folder, and the calendar folder.

## Not yet tried on a real Mac

- the blocking and permission questions of steps 5 to 7: their words may differ between versions of macOS
- making the app and its picture, on both kinds of Mac (Apple and Intel)
- the window of its own in Chrome, Edge, Brave or Chromium
- the Keychain, Home Wi-Fi sync with a phone, and Google Drive sync
