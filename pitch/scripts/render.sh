#!/bin/sh
# Renders every pitch/slides/*.html to a 3840x2160 PNG in pitch/out/ with headless Chrome.
# Usage: sh pitch/scripts/render.sh [slide-name ...]
set -eu
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT
mkdir -p out

if [ $# -eq 0 ]; then set -- slides/*.html; else set -- $(printf 'slides/%s.html ' "$@"); fi
for page in "$@"; do
  name="$(basename "$page" .html)"
  "$CHROME" --headless --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$PROFILE/$name" \
    --allow-file-access-from-files --virtual-time-budget=4000 \
    --window-size=1920,1080 --force-device-scale-factor=2 \
    --screenshot="$PWD/out/$name.png" "file://$PWD/$page" 2>/dev/null
  echo "out/$name.png"
done
