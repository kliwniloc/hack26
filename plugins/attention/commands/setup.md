---
description: "Plant your tree: pick favorite charities, rate and threshold; sets up the status line · v0.3.0"
argument-hint: "[favorites] [rate] [threshold €] [since now|month] [mode rotate|split]"
allowed-tools: Bash(node:*), AskUserQuestion
---

You help the user set up **attention** (Attention Is All They Need). It counts their Claude Code tokens on this computer and turns them into a small donation that they pay with one QR scan in their banking app. Nothing leaves the computer and no money goes through the plugin.

## Options

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" charities`

## What the user typed

$ARGUMENTS

## Steps

1. If the text above already names favorites, rate, threshold and counting start, go to step 2. Otherwise ask with ONE AskUserQuestion call with these questions (defaults first, marked "(Recommended)"):
   - **Favorites** (multiSelect): the charities listed above, by name.
   - **Rate**: light, standard (Recommended), generous – with the euro value of each.
   - **Threshold**: €5, €10 (Recommended), €25.
   - **Start counting**: "This month" (Recommended, includes usage since the 1st) or "From now".
   If they pick more than one favorite, also ask **Mode**: "Rotate" (Recommended: each donation goes to the next favorite) or "Split" (every donation is shared).
   For a charity that is not listed, ask for the exact account holder name and IBAN and add `--custom-name "…" --custom-iban "…"`.
2. Run exactly one command (it also sets up the status line; add `--no-statusline` only if the user asks):
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/attention.mjs" setup --favorites <ids, comma separated> --rate <light|standard|generous|number> --threshold <number> --since <month|now> --mode <rotate|split>`
3. Reply with the command's Markdown output exactly as it is (not in a code block). Add nothing else.
