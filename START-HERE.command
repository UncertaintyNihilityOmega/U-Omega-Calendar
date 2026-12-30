#!/bin/bash
# Mac: double-click this once after downloading. It makes "UΩ Calendar" in the Applications folder of your home folder,
# then opens the calendar. Run it again if you move or rename this folder.
# If macOS does not let you open it, see docs/mac.md. Or type "bash " in Terminal, drag this file into that window, press Return.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
for f in server.mjs drive.mjs wifi.mjs app/index.html app/launch.sh tools/mac-common.sh tools/make-launcher.sh; do
  if [ ! -r "$ROOT/$f" ]; then
    MSG="Please unzip the whole folder first and keep its files together. Then open START-HERE.command in that folder again."
    printf '\n%s\n(missing: %s)\n' "$MSG" "$f"
    osascript -e 'on run a' -e 'activate' -e 'display dialog (item 1 of a) with title (item 2 of a) buttons {"OK"} default button "OK"' -e 'end run' "$MSG" "UΩ Calendar" >/dev/null 2>&1
    exit 1
  fi
done
. "$ROOT/tools/mac-common.sh"

NODE="$(find_node)"
case $? in
  1) offer_node "The calendar needs Node.js, a free program. Open its website now?

Download the macOS installer, install it with the normal settings, then open START-HERE.command again."
     exit 1 ;;
  2) offer_node "Your Node.js is too old: the calendar needs version $NEED or newer. Open the Node.js website now?

Download the macOS installer, install it, then open START-HERE.command again."
     exit 1 ;;
esac

echo "Making the calendar's app..."
if APP="$(bash "$ROOT/tools/make-launcher.sh" "$ROOT" "$NODE")" && open "$APP"; then
  MSG="Done. From now on, open the calendar with UΩ Calendar in the Applications folder of your home folder. You can drag it to the Dock.

Keep this calendar folder where it is: your notes are kept in it."
  printf '\n%s\n\nThe app: %s\nYou can close this window.\n' "$MSG" "$APP"
  B="$(osascript -e 'on run a' -e 'display dialog (item 1 of a) with title (item 2 of a) buttons {"Show me the app", "OK"} default button "OK" giving up after 60' -e 'end run' "$MSG" "$TITLE" 2>/dev/null)"
  case "$B" in *"Show me the app"*) open -R "$APP" ;; esac
else # the app could not be made or opened: the calendar still works without it
  bash "$ROOT/app/launch.sh" "$NODE" && say "The calendar is open, but its app could not be made. To open the calendar another time, open START-HERE.command again."
fi
