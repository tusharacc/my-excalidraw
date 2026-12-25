#!/usr/bin/env bash
# Install "My Excalidraw" from the built DMG into /Applications (Spotlight-searchable).
set -euo pipefail
cd "$(dirname "$0")/.."
DMG=$(ls -t release/*.dmg | head -1)
APP="My Excalidraw.app"
MNT=$(mktemp -d)
hdiutil attach "$DMG" -nobrowse -quiet -mountpoint "$MNT"
# Quit gracefully so the open page is saved before replacing the app
if pgrep -f "/Applications/$APP/Contents/MacOS" >/dev/null; then
  osascript -e 'tell application "My Excalidraw" to quit' 2>/dev/null || true
  for _ in 1 2 3 4 5 6 7 8 9 10; do pgrep -f "/Applications/$APP/Contents/MacOS" >/dev/null || break; sleep 0.5; done
  pkill -f "/Applications/$APP/" 2>/dev/null || true
fi
rm -rf "/Applications/$APP"
cp -R "$MNT/$APP" /Applications/
hdiutil detach "$MNT" -quiet
xattr -dr com.apple.quarantine "/Applications/$APP" 2>/dev/null || true
rm -rf release/mac-arm64  # avoid a duplicate entry in Spotlight
mdimport "/Applications/$APP" 2>/dev/null || true
echo "Installed /Applications/$APP — open it with Cmd+Space → \"My Excalidraw\""
