# Setting up Google Drive sync, step by step

This connects the calendar on your PC with the one on your Android phone through your own Google Drive.
You need no experience with any of this. Follow the steps in order.

**Which part do you need?**

- You use the calendar **from the person who made it**, and they gave you the Google file: go straight to
  [Part 2](#part-2-connect-your-devices).
- You downloaded the calendar **from the website**: the Android app connects right away (Part 2). The PC app needs
  Part 1 once, because every copy of the PC app needs its own file from Google. The PC and the phone only meet
  when both belong to the same Google project, so then also [build the Android app yourself](#if-you-build-the-android-app-yourself).
- **You want it simpler?** Use *Home Wi-Fi sync* instead. It needs no Google and no setup:
  [see below](#without-google-home-wi-fi-sync).

**What it costs:** nothing. Google shows a banner "Start your free trial" with a card payment. You don't need it. Press
*Dismiss*, or ignore it.

**Time:** about 15 minutes for Part 1, 2 minutes for each device in Part 2.

**Words you will meet**

| Word | What it means |
|---|---|
| Google Cloud | the place where Google keeps a list of apps that may ask for access |
| Project | a folder in Google Cloud. Everything below goes into **one** project |
| Scope | one single permission. The calendar needs one: its own hidden folder |
| Client | the entry for one version of the app. You make two: one for the PC, one for Android |

# Part 1: Tell Google about the calendar (once)

Do this on the PC, in your normal browser. Google changes its pages now and then, so a name may differ a little.

### Step 1. Make a project
1. Open https://console.cloud.google.com and sign in with your Google account.
2. If Google asks you to accept its terms, read them and accept.
3. At the top, next to the words *Google Cloud*, press the button with a project name (or *Select a project*).
4. Press *New project*, type `U-Omega Calendar`, press *Create*, and wait a few seconds.
5. Press the same button again and choose the new project.

**Check:** its name now stands at the top. If you already have a project such as *My First Project*, you can use that instead.

### Step 2. Switch on Google Drive
1. Open https://console.cloud.google.com/apis/library/drive.googleapis.com
2. Look at the top: is it the right project?
3. Press *Enable* and wait.

**Check:** the button now says *Manage*. Google may say "To use this API you may need credentials". Ignore the button
*Create credentials*; the next steps do it in a better order.

### Step 3. Introduce the app
1. Open https://console.cloud.google.com/auth/overview and press *Get started*.
2. **App information.** App name: `U-Omega Calendar`. User support email: choose your address from the list. *Next*.
3. **Audience.** Choose **External**. *Internal* cannot be chosen with a normal Google account. *Next*.
4. **Contact information.** Type your email address and press Enter, so that it becomes a small bubble. *Next*.
5. **Finish.** Read the policy, tick *I agree*, press *Continue*, then *Create*.

**Check:** a message says *OAuth configuration created*.
People who connect the app can see your support email. If you don't want that, use another address of yours.

### Step 4. Choose what the app may do
1. On the left, press *Data access*, then *Add or remove scopes*. A panel opens on the right.
2. Scroll down to *Manually add scopes* and paste this line:
   ```
   https://www.googleapis.com/auth/drive.appdata
   ```
3. Press *Add to table*, then *Update*.
4. **Scroll to the bottom of the page and press *Save*.** This is easy to miss.

**Check:** under *Your non-sensitive scopes* there is one line that ends in `drive.appdata`, "See, create and delete its own
configuration data in your Google Drive". It gives no access to your files. Tick nothing else.

### Step 5. Give Google the web addresses
Google does not let you publish without them.
1. On the left, press *Branding*. Leave the logo empty: a logo starts a long check by Google.
2. *Application home page*: `https://uncertaintynihilityomega.github.io/U-Omega-Calendar/`
3. *Application privacy policy link*: `https://uncertaintynihilityomega.github.io/U-Omega-Calendar/privacy.html`
4. Under *Authorised domains*, press *Add domain* and type `uncertaintynihilityomega.github.io`
5. Press *Save* at the bottom.

If you made your own version of the calendar, use the addresses of your own website.

### Step 6. Publish
1. On the left, press *Audience*, then *Publish app*, then *Confirm*.

**Check:** under *Publishing status* it says **In production**.
Nobody gets access to your Drive by this. It means that people may connect their *own* Drive. If you leave it on
*Testing*, Google ends your connection every 7 days. If the button is grey, step 5 is not finished.

### Step 7. The file for the PC
1. On the left, press *Clients*, then *Create client*.
2. Application type: **Desktop app**. The name does not matter. Press *Create*.
3. A window opens. Press **Download JSON now**. Google shows this file only this once.
4. Find the file. Its name starts with `client_secret_`. It is in *Downloads*, or where your browser saves files.
5. Open the folder of the calendar, and in it the folder `notes`. If there is no `notes` folder, make one.
6. Move the file into `notes`. Don't rename it.

**Keep this file to yourself.** Don't send it to anyone and don't upload it. Git leaves the `notes` folder out.
Lost it? Delete the client in the list and make a new one.

### Step 8. The entry for the phone
Google accepts each Android app in only one project. The values below belong to the app from the website, which is already
registered in the project of the person who made it. If this is **your own** project, use the SHA-1 of the app you built:
[see below](#if-you-build-the-android-app-yourself).

1. *Clients*, *Create client* again. Application type: **Android**.
2. *Package name*:
   ```
   io.github.uncertaintynihilityomega.calendar
   ```
3. *SHA-1 certificate fingerprint*:
   ```
   51:4C:7E:D2:C0:8E:FC:30:F7:30:32:5C:40:56:F7:B8:E1:04:FF:07
   ```
4. Press *Create*, then *OK*. There is nothing to download. You don't need *Verify ownership*.

**Check:** under *Clients* there are now two lines, one *Desktop* and one *Android*. Google says that it can take from five
minutes to a few hours until they work. When we did it, both worked at once.

# Part 2: Connect your devices

You need two passwords, and they are not the same:

| | What it is | Where you type it |
|---|---|---|
| Google password | the one of your Google account | only on Google's own page, if it asks |
| **Sync password** | a new one that you make up now | in the calendar, the same on every device |

The sync password locks your notes before they leave your device. Use at least 12 characters; a few random words are good.
**Write it down on paper.** Nobody can recover it, not even Google.

### On the PC
1. Open the calendar, press the gear, then *Google Drive sync*.
2. Press *Connect*. Your browser opens a page of Google.
3. Choose your Google account. If Google warns that it has not verified the app, check that the name is *U-Omega Calendar*,
   and go on only if you made the project yourself or trust the person who did: *Advanced*, then *Go to U-Omega Calendar*.
4. Google asks whether the app may "see, create and delete its own configuration data". Allow it.
5. The page says *Connected*. Go back to the calendar.
6. Type your sync password and press *Start syncing*.

**Check:** the window says *Synced at* and the time.

### On the phone
1. Install the app from the [website](https://uncertaintynihilityomega.github.io/U-Omega-Calendar/app/) (gear, *For Android*) and open it.
2. Press the gear, then *Google Drive sync*, then *Connect*.
3. Choose **the same Google account** as on the PC, and allow it.
4. Type **the same sync password** and press *Start syncing*.

**Check:** write a word on one device. It appears on the other within about 15 seconds while both calendars are open, and faster while you keep writing.

# When something does not work

| What you see | What to do |
|---|---|
| "Google has to know this app once" on the PC | The file from step 7 is not in the `notes` folder. Put it there and press *Check again* |
| *Publish app* is grey | Finish step 5 and press *Save* |
| Google shows "Access blocked" or error 403 | The app is still on *Testing*: do step 6 |
| The phone says "Google did not allow it yet" | Compare both values of step 8, letter by letter. Then wait an hour and try again |
| "This is not the password your other device used" | Type the sync password again. Large and small letters count |
| Forgot the sync password | Your notes are still on your devices. On each device press *Disconnect*, then connect again. On the first one, choose *Replace the copy in Drive* when it offers that, with a new password |
| Both are connected, but the notes differ | Look at the project: both clients must be in the same one. Then check that both use the same Google account |
| It says that it waits | There is no internet at the moment. Keep writing, it is sent later |
| The phone always waits, though other apps have internet | Some phones block newly installed apps. On TECNO, Infinix and itel: *Phone Master*, *Network Management*, tick both boxes next to *UΩ Calendar* |

**To stop:** press *Disconnect* on each device. Your notes stay. To delete the encrypted copy as well, open Google Drive in
the browser: gear, *Settings*, *Manage apps*, *U-Omega Calendar*, *Options*, *Delete hidden app data*.

### If you build the Android app yourself
It is then signed with your own key, and Google knows an app by its key. `android/build.ps1` prints your SHA-1 at the end.
Use that one in step 8, and install the app you built (`download/U-Omega-Calendar.apk`) on your phone. An app from the website
has to be uninstalled first, which deletes the notes in it.

# Without Google: Home Wi-Fi sync

Your PC and your phone can also talk to each other directly. Nothing goes over the internet.

1. On the PC: gear, *Home Wi-Fi sync*, *Turn on*. A code appears.
2. Windows may ask whether *Node.js* may use the network. Press *Allow access*. Windows calls many home networks "public";
   if yours is one, the box for public networks has to be ticked.
3. On the phone, in the same Wi-Fi: gear, *Home Wi-Fi sync*, type the code, *Connect*. You do this once.

| | Google Drive | Home Wi-Fi |
|---|---|---|
| Setup | Part 1 above, once | a code, once |
| Works | anywhere with internet | only when both are in the same Wi-Fi with the calendar open |
| Your notes pass through | Google, encrypted | only your own Wi-Fi, encrypted |

You can use one of the two at a time, and change whenever you like. Your notes stay on every device.
If the phone does not find the PC, look at four things: the calendar is open on the PC, both are in the same Wi-Fi (not a guest
network), Windows allows Node.js, and the phone allows the app to use the Wi-Fi (on TECNO: *Phone Master*, *Network Management*).

# How the sync works

Every device keeps its own complete notes. Drive only holds an encrypted copy that the devices compare with, a second
or two after you change something, and every 5 to 15 seconds while the calendar is open. Home Wi-Fi sync follows the same rules; there
the encrypted copy is on your PC, and both look every 5 seconds.

| What happens | Result |
|---|---|
| Two devices change different lines | both changes are kept |
| Two devices change the same line | both versions are kept, one under the other. Delete the one you don't want |
| One deletes a line, the other changes it | the changed line stays |
| Two devices save at the very same moment | the device whose copy was overwritten notices, and puts its changes back |
| The copy in Drive is deleted | the next device makes it again from its own notes |
| The copy in Drive is damaged, or someone changed it | it cannot be opened, so it is ignored. The calendar tells you and changes nothing |
| Most of a year's notes (at least three weeks) vanish at once | treated as an accident: they come back |
| No internet | keep writing. It is sent later |
| You delete a line or a week | it is deleted on your other devices too |

Before the sync changes notes on a device, it keeps a copy of the old file. The last 30 are in `notes/backup`.

# How it is protected

- Notes are encrypted on your device (AES-256-GCM) before they are sent. The key is made from your sync password with
  PBKDF2 (600,000 rounds). Google, or someone who gets into your Google account, sees only scrambled text.
- The strength of this is the strength of your password: use at least 12 characters, best a few random words. Nobody can
  recover it. If you forget it, your notes are still on your devices, and you can start again with a new one.
- You sign in on Google's own page. The calendar never sees your Google password.
- The calendar asks only for its own hidden folder in Drive, never for your files.
- On the PC, the key for Google is locked with Windows' data protection for your user. On Android, the phone keeps it.
- **Home Wi-Fi:** off until you turn it on. The code is 80 random bits, and only a device that has it gets an answer. Every message
  is encrypted (AES-256-GCM) and tied to a number used once, so nobody in the Wi-Fi can read, change or repeat it. *New code*
  locks out all phones that used the old one. The calendar itself never answers other devices.
- **Not protected:** the notes on the device itself are ordinary files. Anyone who can use your unlocked PC or phone can
  read them, so lock both with a password.
