# Setting up Google Drive sync

Google only lets an app into Drive after someone has registered it. You do this once, for free, in about ten minutes.
Do every step in the **same Google Cloud project**: that is what lets the PC and the phone share one hidden folder.
Google moves its buttons around now and then, so a name may differ a little.

1. **Project.** Open https://console.cloud.google.com, sign in, and create a project called `U-Omega Calendar`.
2. **Drive.** Go to *APIs & Services → Library*, search for **Google Drive API**, and press *Enable*.
3. **About the app.** Go to *Google Auth Platform* (or *OAuth consent screen*), press *Get started*, enter the name
   `U-Omega Calendar` and your email, and choose **External**.
4. **What it may do.** Under *Data access*, press *Add or remove scopes* and tick only
   `https://www.googleapis.com/auth/drive.appdata`. This is the app's own hidden folder. It gives no access to your files.
5. **Publish.** Under *Audience*, press *Publish app*. If it stays on "Testing", Google ends the connection every 7 days.
6. **The PC.** Under *Clients*, create a client of the type **Desktop app**. Download its JSON file and put it in the
   `notes` folder of the calendar. Keep the name Google gave it (`client_secret_….json`). Git ignores that folder.
   Never upload this file anywhere.
7. **The phone.** Under *Clients*, create a client of the type **Android** with these two values. There is nothing to download.
   - Package name: `io.github.uncertaintynihilityomega.calendar`
   - SHA-1: `51:4C:7E:D2:C0:8E:FC:30:F7:30:32:5C:40:56:F7:B8:E1:04:FF:07`

Then, on each device: *Settings → Google Drive sync → Connect*, and enter **the same sync password** everywhere.

If you build the Android app yourself, it is signed with your own key: `android/build.ps1` prints the SHA-1 to use.

# How the sync works

Every device keeps its own complete notes. Drive only holds an encrypted copy that the devices compare with, a few
seconds after you change something and once a minute while the calendar is open.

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
- **Not protected:** the notes on the device itself are ordinary files. Anyone who can use your unlocked PC or phone can
  read them, so lock both with a password.
