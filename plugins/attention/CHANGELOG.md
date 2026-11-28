# Changelog

## 0.4.0 – 2026-11-28

Aligned with the website (one giving model, one charity catalog, one donation page).

- **Buckets and a mix.** Choose target shares per favorite (`--mix msf:50,unicef:50`, or `--favorites` for equal shares) and a bucket size (€5, €10, €20, €50 or custom). Each full bucket goes to one charity: the favorite whose given amount is furthest below its share. If several buckets are full, `/attention:donate` gives one and the rest carries over. `rotate`, `split`, weights and rounding are gone.
- **Rates per 1M weighted tokens:** light €0.025, standard €0.05 (default), generous €0.10, committed €0.25, or custom. "Token-units" are now called weighted tokens (input ×1, cache write ×1.25, cache read ×0.1, output ×5).
- **One charity catalog** (22 charities) in `data/charities.json`, which the website serves too. Transfers use each charity's requested reference. Custom charities are no longer supported.
- **Donations open the website's page** (`/donate/<id>/?amount=…`, address set by `homepage` in plugin.json or `/attention:config site <url>`). The local donation page is gone; the panel and `qr.txt` still show the QR code.
- **Reminders:** the "still waiting" reminder shows at every new session while a bucket is full and not donated; the notice after a reply shows once per bucket.
- **Warmer messages:** "you've filled a €10.00 bucket for …", "your €10.00 for … is still waiting. No rush", "did your €10.00 reach …?".
- The panel's Settings pane has the four presets, the bucket size and a target share per favorite.
- Data from 0.3.0 and earlier is not migrated: run `/attention:setup` again.

## 0.3.0 – 2026-11-28

- One look everywhere: commands show the same card as the status line, in one color, with the tree shaded one character per pixel (█ ▓ ▒ ░, ● for fruit). The status line and the commands share one renderer, `lib/card.mjs`.
- The tree means one thing only: progress toward the next donation. The emoji tree, the total-based tree in `/attention:impact` and its legend are gone, and so are emojis in titles and hook notices.
- `/attention:impact`: bars per organization, largest first (★ for favorites, amount and share), and bars per month since your first donation (up to 6 months).
- `/attention:status`: the card with a sparkline of the last 14 days beside the tree.
- Usage is booked to the day each message was sent, not the day it was counted: "today" and the sparkline are right after setup too. Older histories are rebuilt once by themselves.
- In the Desktop app (`CLAUDE_CODE_ENTRYPOINT=claude-desktop`), `/attention:status` and `/attention:impact` print Markdown tables with inline-code bars instead of code-block charts, which fall apart in a proportional font. The terminal keeps the card.
- Shorter `/attention:donate`, `/attention:done`, `/attention:help` and `/attention:config` output.
- The status line install also copies `card.mjs`. It updates by itself at the next session start.
- New `/attention:panel` (a Claude Code mod, 2.1.287 or later; the Desktop app from 2.1.286): the Status pane (tree, balance, the last 14 days, and just a Donate button, or Done and Cancel while a transfer is open), the one you keep open. `/attention:impact` (given so far, a donut per organization, columns per month), `/attention:history` (given over time, every transfer, CSV export) and `/attention:config` (giving, display, favorites) open panes of their own; the app shows each as a tab. The close mark or Esc closes a pane. Result lines go away after 6 seconds. On the desktop app the charts are SVG and an open transfer shows its QR codes inline. In the terminal the other panes' buttons show their key (`e: Export CSV`) with a hint how to give a pane the keyboard (ctrl+x tab).
- With mods, `/attention:status`, `/attention:impact`, `/attention:history` and `/attention:config` open their pane. With arguments (`/attention:config rate generous`, `/attention:history export`, or `text` to print in the chat) they run as before; without mod support they always do.
- `/attention:statusline <style>` and setting changes print one line instead of the whole settings table.

## 0.2.1 – 2026-11-28

- Old status line versions are removed: installing or updating the status line unwraps the v0.1 ("give") status line and the v0.2.0 copy, keeps only your own status line, and deletes the old files in `~/.config/give/`.
- `install.sh` in the repository reinstalls the plugin and cleans up the status line in one step.

## 0.2.0 – 2026-11-28

- New name: **attention** (Attention Is All They Need), with a pixel-art tree as its symbol.
- Status line: a three-row pixel tree that grows with your balance and bears fruit when a donation is due. Styles `tree`, `compact` and `minimal`.
- `/attention:setup` now sets up the status line by itself and keeps an existing one.
- New commands: `/attention:impact` (given per favorite organisation), `/attention:history` (with CSV export), `/attention:favorites`, `/attention:config`, `/attention:pause`, `/attention:resume`, `/attention:help`, `/attention:version`.
- New options: `split` mode with weights (one QR code per charity), rounding up to whole euros, excluded projects, today's amount.
- Command output is Markdown with tables and an emoji tree; every command shows the version in its description and footer.
- Donation page shows one card per transfer.

## 0.1.0 – 2026-11-28

- First proof of concept: token counting from Claude Code transcripts, threshold notice, GiroCode donation page, rotation, status line segment.
