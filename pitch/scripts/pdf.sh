#!/bin/sh
# Combines the rendered slides into pitch/out/attention-pitch.pdf (a fallback that needs no Keynote).
# Usage: sh pitch/scripts/pdf.sh
set -eu
cd "$(dirname "$0")/../out"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE" print.html' EXIT

{
  echo '<!doctype html><meta charset="utf-8"><style>@page{size:1920px 1080px;margin:0}body{margin:0}img{display:block;width:1920px;height:1080px;break-after:page}</style>'
  for png in [0-9]*.png; do echo "<img src=\"$png\">"; done
} > print.html

"$CHROME" --headless --disable-gpu --no-first-run --user-data-dir="$PROFILE" --allow-file-access-from-files \
  --no-pdf-header-footer --print-to-pdf="$PWD/attention-pitch.pdf" "file://$PWD/print.html" 2>/dev/null
echo "out/attention-pitch.pdf"
