#!/bin/sh
# Reinstall the attention plugin from this folder into Claude Code,
# and clean up old versions of its status line.
# Run from anywhere:  sh /path/to/attention-is-all-they-need/install.sh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "→ Removing the old v0.1 plugin (give / tokens-for-good), if installed"
claude plugin uninstall give 2>/dev/null || true
claude plugin marketplace remove tokens-for-good 2>/dev/null || true

echo "→ Removing an older attention install, if any"
claude plugin uninstall attention 2>/dev/null || true
claude plugin marketplace remove attention-is-all-they-need 2>/dev/null || true

echo "→ Adding the marketplace from $DIR"
claude plugin marketplace add "$DIR"

echo "→ Installing attention"
claude plugin install attention@attention-is-all-they-need

echo "→ Status line: removing old versions, keeping your own, adding the tree"
node "$DIR/plugins/attention/scripts/attention.mjs" statusline install | sed -e 's/^## //' -e 's/[*`]//g' | grep -v '^$' || true

echo ""
echo "Done. Start a new Claude Code session and run /attention:setup"
