---
description: "Change rate, threshold, mode, weights, rounding, status line style, excluded projects · v0.3.0"
argument-hint: "[rate generous] [threshold 20] [mode split] [weights 2,1] [round up] [statusline compact] [exclude work]"
allowed-tools: Bash(node:*)
---

The user typed: `$ARGUMENTS`

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" config`

- If the user typed nothing or only `text`, reply with the Markdown above exactly as it is (not in a code block) and add nothing.
- If the user typed settings, turn them into `key value` pairs (keys: rate, threshold, mode, weights, round, statusline, exclude – see the table above), run `node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" config <pairs>`, and reply with that command's Markdown output exactly as it is. Add nothing.
