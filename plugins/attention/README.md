# attention – Attention Is All They Need

A Claude Code plugin. It counts the tokens you use in Claude Code and turns them into small donations to the charities you pick. A pixel-art tree in your status line grows with your balance. When it bears fruit, one command opens a GiroCode (EPC QR code). You scan it with your banking app and confirm. The money goes straight from your bank account to the charity.

- **No server, no account.** Everything runs on your computer. Only token counts are read from the transcripts; prompt and answer text is never stored.
- **No fees.** A SEPA transfer costs nothing, and the plugin never touches the money.
- **Tax receipt.** The donation comes from you. In Germany a bank statement is enough as proof for donations up to €300. `/attention:history export` writes a CSV.

## Commands

Every command shows the plugin version in its description and footer, so you can see which version is running.

| Command | What it does |
| --- | --- |
| `/attention:setup` | Pick favorites, rate, threshold and mode. Also sets up the status line (keeps an existing one) |
| `/attention:panel` | The Status pane beside the chat: tree, balance, last 14 days, Donate. Needs Claude Code 2.1.287+ (mods). With mods, `status`, `impact`, `history` and `config` open their own pane (a tab in the app); add `text` to print in the chat instead |
| `/attention:status` | The card (balance and tree) plus a 14-day sparkline |
| `/attention:impact` | Bars per organization (★ favorites) and per month |
| `/attention:history` | All transfers; `export` writes `donations.csv` |
| `/attention:donate` | Opens the QR page; `cancel` drops an open request |
| `/attention:done` | Confirms the transfer; in rotate mode the next favorite is up |
| `/attention:favorites` | All charities; `add <id>`, `remove <id>`, or your own with `--custom-name` and `--custom-iban` |
| `/attention:config` | `rate`, `threshold`, `mode rotate|split`, `weights 2,1`, `round up|none`, `statusline tree|compact|minimal`, `exclude <project>` |
| `/attention:pause` / `/attention:resume` | Stop and restart counting |
| `/attention:statusline` | `install`, `uninstall`, or a style name |
| `/attention:demo` | Demo only: adds a simulated balance |
| `/attention:help` / `/attention:version` | Overview, version and changelog |

## Status line

Three rows with a pixel tree that grows from a seed to a tree as your balance nears the threshold, and bears fruit when a donation is due. It turns grey while counting is paused. `compact` is one row with a tiny tree, `minimal` one row without it. It uses 24-bit colors and updates after every Claude reply. In the Desktop app, where Markdown uses a proportional font, `/attention:status` and `/attention:impact` print tables instead of the card and charts; set `ATTENTION_SURFACE=terminal` or `desktop` to override. The commands show the same card in monochrome: the tree always means progress toward the next donation. The status line is a terminal feature; in the Desktop Code tab the notices and commands work, the status line may not show.

## How the amount is calculated

Tokens are weighted like typical API list prices, so the amount stays roughly proportional to what the same usage would cost on the API: input ×1, output ×5, cache write ×1.25, cache read ×0.1. The weighted sum is the number of *token-units*. The rate is in EUR per 1 million token-units: `light` €0.02, `standard` €0.05 (default), `generous` €0.15, or any number. Example: 200M token-units = €10.00 at `standard`.

Modes: `rotate` sends each donation to the next favorite. `split` shares every donation across all favorites, by weight, with one QR code per charity.

## What is counted

- The hooks `SessionStart`, `Stop` and `SubagentStop` read the new lines of the session transcripts in `~/.claude/projects/` (or `CLAUDE_CONFIG_DIR`).
- Each API message is counted once, also when a resumed session copies it into a new file.
- Only usage after the counting start is counted, and nothing while paused or in excluded projects.
- Claude Code in the terminal and in the Code tab of Claude Desktop write these transcripts. Chat usage in the Claude apps is not counted.

## Files

State lives in `~/.config/attention/` (Windows: `%APPDATA%\attention`). Delete everything with `node "<plugin dir>/scripts/attention.mjs" reset --yes`.

## Requirements

Node.js 18 or later on your `PATH`. No npm packages: the QR encoder ([qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), MIT) is vendored in `scripts/vendor/`.

## Charity data

`data/charities.json` holds the donation accounts with the page each one was copied from and the date it was checked. Check them again before every release.
