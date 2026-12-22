#!/bin/bash
# Double-click to run HADAYA on this Mac. Close this window (or press Ctrl+C) to stop it.
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.homebrew/bin:$HOME/.local/bin:$PATH"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"

if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "Node.js isn't installed on this Mac."
  echo "Install the LTS version from https://nodejs.org, then double-click this file again."
  open "https://nodejs.org"
  read -n 1 -s -r -p "Press any key to close."
  exit 1
fi

# settings (WhatsApp number, Stripe key, ...) live in .env
if [ -f .env ]; then set -a; . ./.env; set +a; fi
export PORT="${PORT:-3000}"

if [ ! -d node_modules/express ] || [ ! -d node_modules/@mediapipe/tasks-vision ] || [ ! -d node_modules/three ]; then
  echo "Installing (first run only)…"
  npm install --no-audit --no-fund || { read -n 1 -s -r -p "Install failed. Press any key to close."; exit 1; }
fi
if [ ! -s public/models/face_landmarker.task ]; then
  echo "Downloading the face-mapping model (first run only)…"
  npm run build
fi

OLD=$(lsof -ti tcp:"$PORT" 2>/dev/null)
if [ -n "$OLD" ]; then echo "Restarting: stopping the previous HADAYA on port $PORT…"; kill $OLD 2>/dev/null; sleep 1; fi

echo ""
echo "HADAYA is running at http://localhost:$PORT"
echo "Keep this window open. Close it to stop the site."
echo ""
( sleep 2; open "http://localhost:$PORT" ) &
npm start
