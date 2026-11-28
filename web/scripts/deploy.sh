#!/usr/bin/env bash
set -euo pipefail

case "$#:${1-}" in
  0:) options=() ;;
  1:--dry-run) options=(--dry-run) ;;
  *) echo 'Usage: npm run deploy -- [--dry-run]' >&2; exit 2 ;;
esac

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
account=wilk
site=hack26
base="/~${account}/${site}/"
destination="${account}@lxhalle.in.tum.de:/u/halle/${account}/home_page/html-data/${site}/"

# Keep the subdirectory build separate from local dist/ (used by PocketBase).
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
npm run build -- --base="$base" --outDir="$stage/dist" --emptyOutDir

# The trailing slash publishes only the contents. Do not delete remote files.
rsync -rtp -e ssh --chmod=D755,F644 --delay-updates --itemize-changes \
  "${options[@]}" "$stage/dist/" "$destination"
