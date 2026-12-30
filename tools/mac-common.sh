# Shared by START-HERE.command and app/launch.sh (bash 3.2, as on every Mac): messages, and finding Node.js.
TITLE="UΩ Calendar"
NEED=18 # the oldest Node.js the server works with (fetch, AbortSignal.timeout)

say() { # a window with a message; also printed, in case no window can be shown
  printf '\n%s\n' "$1"
  osascript -e 'on run a' -e 'activate' -e 'display dialog (item 1 of a) with title (item 2 of a) buttons {"OK"} default button "OK"' -e 'end run' "$1" "$TITLE" >/dev/null 2>&1
}

offer_node() { # a message with a button that opens the website of Node.js
  printf '\n%s\n' "$1"
  local b
  b="$(osascript -e 'on run a' -e 'activate' -e 'display dialog (item 1 of a) with title (item 2 of a) buttons {"Not now", "Open website"} default button "Open website"' -e 'end run' "$1" "$TITLE" 2>/dev/null)"
  case "$b" in *"Open website"*) open "https://nodejs.org/en/download" ;; esac
}

node_ok() { # is $1 a Node.js that is new enough?
  [ -n "$1" ] && [ -x "$1" ] || return 1
  local v
  v="$("$1" --version 2>/dev/null)"; v="${v#v}"; v="${v%%.*}"
  [ "$v" -ge "$NEED" ] 2>/dev/null
}

find_node() { # prints the first Node.js that is new enough. Fails with 1: none at all, 2: only old ones
  # apps and the Terminal of a double-click often do not know where Node.js is, so the usual places are looked at
  local f v how=1
  v="$(ls "$HOME/.nvm/versions/node" 2>/dev/null | sed -n 's/^v//p' | sort -t. -k1,1n -k2,2n -k3,3n | tail -n 1)" # the newest of nvm
  for f in "$(command -v node 2>/dev/null)" /usr/local/bin/node /opt/homebrew/bin/node "$HOME/.volta/bin/node" "$HOME/.nvm/versions/node/v$v/bin/node" /opt/local/bin/node; do
    [ -n "$f" ] && [ -x "$f" ] || continue
    if node_ok "$f"; then printf '%s\n' "$f"; return 0; fi
    how=2
  done
  return $how
}
