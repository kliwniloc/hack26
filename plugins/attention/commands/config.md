---
description: "Change the rate, bucket size, mix, status line style or excluded projects · v0.4.0"
argument-hint: "[rate generous] [bucket 20] [mix msf:60,unicef:40] [statusline compact] [exclude work]"
allowed-tools: Bash(node:*)
---

The user typed: `$ARGUMENTS`

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" config`

- If the user typed nothing or only `text`, reply with the Markdown above exactly as it is (not in a code block) and add nothing.
- If the user typed settings, turn them into `key value` pairs (keys: rate, bucket, mix, statusline, exclude, site – see the table above; a mix is `id:percent` pairs that add up to 100), run `node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" config <pairs>`, and reply with that command's Markdown output exactly as it is. Add nothing.
