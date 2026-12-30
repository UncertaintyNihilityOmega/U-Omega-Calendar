#!/bin/bash
# Starts the calendar on a Mac without a Terminal window, like launch.vbs on Windows. "UΩ Calendar.app" runs this.
# Use: bash app/launch.sh [node]
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
. "$ROOT/tools/mac-common.sh"
NODE="$1"
node_ok "$NODE" || NODE="$(find_node)" || {
  offer_node "Node.js was not found, or it is too old. Open its website now?

Install it, then open the calendar again."
  exit 1
}
"$NODE" "$ROOT/server.mjs" --open --background || {
  say "The calendar could not start. Open START-HERE.command in the calendar's folder again.

If it still does not work, the reason is written in the file notes/.sync/mac.log in that folder."
  exit 1
}
