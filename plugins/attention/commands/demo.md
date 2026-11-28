---
description: "Demo only: add a simulated balance so the tree bears fruit right away · v0.3.0"
argument-hint: "[EUR amount, default 10]"
allowed-tools: Bash(node:*)
---

The user typed: `$ARGUMENTS`

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" simulate --eur <amount>`, where `<amount>` is the number the user typed, or 10 if they typed none. Reply with its Markdown output exactly as it is (not in a code block), then add one sentence: this balance is simulated for a demo, and `/attention:donate` now creates the QR code.
