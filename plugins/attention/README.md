# attention – Attention Is All They Need

A Claude Code plugin. It counts your Claude Code token usage on your computer and turns it into donations to the charities you pick. You pay each donation yourself with one EPC QR code (GiroCode) in your banking app. The money goes straight from your bank account to the charity.

- **No server, no account, no payment provider.** Everything runs on your computer.
- **Private.** Only token counts are stored, never prompt or answer text.
- **No fees.** A SEPA transfer costs nothing, and the plugin never touches the money.

## Install

```
claude plugin marketplace add kliwniloc/hack26
claude plugin install attention@attention-is-all-they-need --scope user
```

Then start a new session, so the hooks load, and run `/attention:setup`. You can also pass everything at once:

```
/attention:setup --mix msf:50,unicef:50 --rate standard --bucket 10 --since month
```

Use `--favorites msf,unicef` instead of `--mix` for an even split. `--since` takes `month`, `now` or a date like `2026-11-01`.

You need Node.js 18 or later on your `PATH`. There are no npm packages: the QR encoder ([qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), MIT) is vendored in `scripts/vendor/`.

## How it works

1. `/attention:setup`: pick favorite charities, their mix, a rate, a bucket size and when counting starts.
2. Your balance grows after every Claude reply. When a bucket is full, the tree bears fruit and a notice appears once after that reply. Until you donate the bucket, every new session starts with a short reminder.
3. `/attention:donate`: scan the GiroCode, check the transfer in your bank and approve it.
4. `/attention:done`: record the transfer.

## Commands

| Command | What it does |
| --- | --- |
| `/attention:setup` | Pick favorites, mix, rate, bucket size and counting start. Also sets up the status line |
| `/attention:status` | Opens the Status pane. `/attention:status text` prints in the chat |
| `/attention:panel` | Opens the Status pane |
| `/attention:impact` | How much each charity got, per charity and per month |
| `/attention:history` | Every transfer, newest first. `history export` writes `donations.csv` |
| `/attention:config` | All settings. `config <key> <value>` changes one: `rate`, `bucket`, `mix`, `statusline`, `exclude`, `site` |
| `/attention:favorites` | Lists all charities. `add <id>` or `remove <id>` changes your favorites |
| `/attention:donate` | Opens the donation page for the full bucket. `donate cancel` drops an open transfer |
| `/attention:done` | Records the transfer you sent |
| `/attention:pause` / `/attention:resume` | Stop counting, count again from now |
| `/attention:statusline` | `install`, `uninstall`, or a style: `tree`, `compact`, `minimal` |
| `/attention:demo` | Demo only: adds a simulated balance |
| `/attention:help` / `/attention:version` | All commands; installed version and what changed |

## What is counted

- The hooks `SessionStart`, `Stop` and `SubagentStop` read new lines from the transcripts in `~/.claude/projects/**/*.jsonl` (or `CLAUDE_CONFIG_DIR`). That covers every session and every subagent.
- Each API response is counted once, also when a resumed session copies it into a new file.
- Only usage after the counting start is counted, and nothing while paused or in excluded projects.
- Claude Code in the terminal and in the Desktop app's Code tab write these transcripts. Chat usage in the Claude apps is not counted.

## Weighted tokens

Tokens are weighted like typical API list prices, so your donation stays roughly in line with what the same usage would cost on the API:

| Token type | Weight |
| --- | --- |
| Input | ×1 |
| Cache write | ×1.25 |
| Cache read | ×0.1 |
| Output | ×5 |

Claude Code sends the whole conversation on every turn, and most of it comes from the prompt cache. So cache reads are often more than 90% of your raw tokens, but at ×0.1 they count much less.

Other tools show different "token" numbers because they count different things. Some add up all raw tokens (very large numbers). Some show only input plus output (small numbers). attention shows weighted tokens, which sit in between.

## Rates

The rate is in euros per 1 million weighted tokens. To change it, run `/attention:config rate <preset or amount>`.

| Preset | Per 1M weighted tokens | At 200M weighted tokens a month |
| --- | --- | --- |
| `light` | €0.025 | ~€5 |
| `standard` (default) | €0.05 | ~€10 |
| `generous` | €0.10 | ~€20 |
| `committed` | €0.25 | ~€50 |
| custom | any amount | |

## Buckets and mix

- **Bucket:** your balance fills a bucket of a fixed size: €5, €10, €20, €50 or custom. The default is €10. To change it, run `/attention:config bucket <amount>`.
- **One charity per bucket:** each bucket goes to one charity, which you see while it fills. After you donate it, the next bucket goes to the favorite with the largest euro gap to its target share of all donations so far.
- **Mix:** a target percentage per favorite. The percentages add up to 100. To change it, run `/attention:config mix msf:50,unicef:30,welthungerhilfe:20`. Adding or removing a favorite rebalances the others proportionally.
- **More than one bucket full:** you donate one bucket, and the rest carries over.

## Donating

- `/attention:donate` opens the website's donation page, `/donate/<id>/?amount=…`, with the reference the charity asks for. The panel and the terminal also show the QR code locally.
- The website is the plugin's homepage by default. To use another copy of the site, run `/attention:config site https://example.org/attention/` (an https address ending in `/`). `site default` goes back.
- `/attention:done` records the transfer. The plugin can't see your bank, so this is your confirmation.
- `/attention:donate cancel` drops the open transfer. Nothing is recorded, and your balance stays.
- In Germany a bank statement is enough proof for donations up to €300. `/attention:history export` writes a CSV for your tax records.

## Charities

The charities come from the bundled catalog, [`data/charities.json`](data/charities.json) (22 charities). The website serves the same catalog. The list updates when you update or reinstall the plugin. Custom charities with your own IBAN are not supported.

Each entry keeps the page its account was copied from and the date it was checked. Check them again before every release.

## The panel

The panel is a Claude Code mod. It needs Claude Code 2.1.287 or later, or the Desktop app 2.1.286 or later.

- `/attention:panel` and `/attention:status` open the Status pane: tree, balance, a 14-day chart, and Donate. While a transfer is open, it shows Done and Cancel instead.
- `/attention:impact`, `/attention:history` and `/attention:config` open their own panes. The app shows them as tabs.
- With arguments (for example `/attention:impact text`), or without mod support, the commands print in the chat instead.

## Status line

A three-row card with a pixel tree that grows as your bucket fills and bears fruit when it is full. It turns grey while counting is paused. Styles: `tree` (default), `compact` (one row, tiny tree) and `minimal` (one row, no tree). It keeps your own status line and adds the tree below it. `/attention:statusline uninstall` brings yours back.

The status line is a terminal feature. In the Desktop app, use the panel.

## Files

State lives in `~/.config/attention/` (Windows: `%APPDATA%\attention`). To delete everything, run `node "<plugin dir>/scripts/attention.mjs" reset --yes`. `/attention:version` shows the plugin folder.
