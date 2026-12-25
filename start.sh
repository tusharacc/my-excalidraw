#!/usr/bin/env bash
# Install deps if needed, build the renderer, and launch the desktop app.
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
npm start
