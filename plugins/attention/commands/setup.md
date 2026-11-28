---
description: "Plant your tree: pick favorite charities and their mix, a rate and a bucket size; sets up the status line · v0.4.0"
argument-hint: "[favorites or mix msf:50,unicef:50] [rate] [bucket €] [since now|month]"
allowed-tools: Bash(node:*), AskUserQuestion
---

You help the user set up **attention** (Attention Is All They Need). It counts their Claude Code tokens on this computer and turns them into a small donation that they pay with one QR scan in their banking app. Nothing leaves the computer and no money goes through the plugin.

## Options

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" charities`

## What the user typed

$ARGUMENTS

## Steps

1. If the text above already names favorites (or a mix like `msf:50,unicef:50`), a rate, a bucket size and a counting start, go to step 2. Otherwise ask with ONE AskUserQuestion call with these four questions (defaults first, marked "(Recommended)"):
   - **Favorites** (multiSelect): four well-known charities from the list above by name (e.g. Ärzte ohne Grenzen, UNICEF Deutschland, Welthungerhilfe, WWF Deutschland); the person can name others under "Other". Favorites share the donations equally unless they give percentages.
   - **Rate** per 1M weighted tokens: light €0.025, standard €0.05 (Recommended), generous €0.10, committed €0.25. About 200M weighted tokens a month is a busy month: €5, €10, €20 or €50.
   - **Bucket**: €5, €10 (Recommended), €20, €50. Each full bucket goes to one favorite.
   - **Start counting**: "This month" (Recommended, includes usage since the 1st) or "From now".
2. Run exactly one command (it also sets up the status line; add `--no-statusline` only if the user asks). Use `--mix id:percent,…` (adding up to 100) when the user gave percentages, else `--favorites id,…`:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" setup --favorites <ids, comma separated> --rate <light|standard|generous|committed|number> --bucket <number> --since <month|now>`
3. Reply with the command's Markdown output exactly as it is (not in a code block). Add nothing else.
