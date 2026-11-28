---
description: "Show all charities, add or remove favorites, or add your own · v0.3.0"
argument-hint: "[add <id> | remove <id>] [--custom-name … --custom-iban …]"
allowed-tools: Bash(node:*)
---

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" favorites $ARGUMENTS`

Reply with the Markdown above exactly as it is: same words, same tables, same code blocks, same links. Do not wrap it in a code block, do not summarize, add nothing before or after.

If the output is an error about a missing or unknown id and the user's words name a charity, you may run `node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" favorites add <id>` with the matching id from `node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" charities`, then reply with that output instead.
