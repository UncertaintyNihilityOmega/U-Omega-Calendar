#!/bin/bash
# Makes "UΩ Calendar.app" in ~/Applications and prints where it is. START-HERE.command runs this; run it again if the
# folder is moved or renamed. An app made on the Mac itself is not held back by macOS as a downloaded one is.
# Use: bash tools/make-launcher.sh <calendar folder> <node>
ROOT="$1"
NODE="$2"
[ -n "$ROOT" ] && [ -f "$ROOT/server.mjs" ] || { echo "usage: make-launcher.sh <calendar folder> <node>" >&2; exit 1; }
APP="$HOME/Applications/UΩ Calendar.app"
ID="local.uomega-calendar.app"
# never write over an app that is not ours
if [ -e "$APP" ] && ! grep -q "$ID" "$APP/Contents/Info.plist" 2>/dev/null; then
  echo "Another app is already at $APP" >&2; exit 1
fi
RES="$APP/Contents/Resources"
mkdir -p "$APP/Contents/MacOS" "$RES" || exit 1
printf '%s\n' "$ROOT" > "$RES/folder.txt" || exit 1
printf '%s\n' "$NODE" > "$RES/node.txt" || exit 1

# LSUIElement: no icon stays in the Dock for this starter. LSArchitecturePriority: a script app must not ask for Rosetta.
cat > "$APP/Contents/Info.plist" <<PLIST || exit 1
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>$ID</string>
  <key>CFBundleName</key><string>UΩ Calendar</string>
  <key>CFBundleDisplayName</key><string>UΩ Calendar</string>
  <key>CFBundleExecutable</key><string>calendar</string>
  <key>CFBundleIconFile</key><string>icon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>LSUIElement</key><true/>
  <key>LSArchitecturePriority</key><array><string>arm64</string><string>x86_64</string></array>
  <key>NSDownloadsFolderUsageDescription</key><string>The calendar and your notes are in a folder here.</string>
  <key>NSDocumentsFolderUsageDescription</key><string>The calendar and your notes are in a folder here.</string>
  <key>NSDesktopFolderUsageDescription</key><string>The calendar and your notes are in a folder here.</string>
  <key>NSLocalNetworkUsageDescription</key><string>Home Wi-Fi sync lets your phone find this Mac.</string>
</dict></plist>
PLIST

cat > "$APP/Contents/MacOS/calendar" <<'RUN' || exit 1
#!/bin/bash
# Made by START-HERE.command: finds the calendar's folder and starts the calendar.
RES="$(cd "$(dirname "$0")/../Resources" && pwd)"
ROOT="$(cat "$RES/folder.txt")"
if ! cat "$ROOT/app/launch.sh" >/dev/null 2>&1; then
  MSG="The calendar's folder cannot be opened. If you moved or renamed it, open START-HERE.command in it again.

If you did not move it: open System Settings, Privacy & Security, Files & Folders, and allow UΩ Calendar."
  osascript -e 'on run a' -e 'activate' -e 'display dialog (item 1 of a) with title (item 2 of a) buttons {"OK"} default button "OK"' -e 'end run' "$MSG" "UΩ Calendar" >/dev/null 2>&1
  exit 1
fi
exec /bin/bash "$ROOT/app/launch.sh" "$(cat "$RES/node.txt")"
RUN
chmod +x "$APP/Contents/MacOS/calendar" || exit 1
xattr -dr com.apple.quarantine "$APP" >/dev/null 2>&1

# The icon chosen in Settings, or the one given as the third word (server.mjs does that)
ICON="${3:-$(sed -n 's/.*"icon": *"\([a-z]*\)".*/\1/p' "$ROOT/notes/settings.json" 2>/dev/null | head -n 1)}"
case "$ICON" in week|sakura|lily) ;; *) ICON=week ;; esac
ART="$ROOT/app/icons/$ICON-512.png"
# The picture of the app. If this fails, the app only has the plain picture. The small pictures that the .icns file is
# made from stay in the app: they are tiny, and nothing has to be deleted.
SET="$RES/icon.iconset"
if mkdir -p "$SET" 2>/dev/null; then
  for s in 16 32 128 256 512; do
    sips -z $s $s "$ART" --out "$SET/icon_${s}x${s}.png" >/dev/null 2>&1
    [ $s -lt 512 ] && sips -z $((s * 2)) $((s * 2)) "$ART" --out "$SET/icon_${s}x${s}@2x.png" >/dev/null 2>&1
  done
  iconutil -c icns "$SET" -o "$RES/icon.icns" >/dev/null 2>&1
fi
touch "$APP" 2>/dev/null # so that Finder looks at the picture again
printf '%s\n' "$APP"
