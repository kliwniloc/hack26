# Attention Is All They Need

Proof of concept: a Claude Code plugin that counts your token usage on your own computer and turns it into donations. A pixel-art tree grows as your donation bucket fills. When it bears fruit, you pay with one QR scan (GiroCode) in your banking app. No server, no payment provider, no account.

This repository holds both parts of the project:

- [`web/`](web/): the website (Svelte landing page, install page, docs page, giving configurator and direct donation pages). See [web/README.md](web/README.md).
- [`plugins/attention/`](plugins/attention/): the Claude Code plugin. The repository root is a Claude Code **plugin marketplace** with this one plugin. See [plugins/attention/README.md](plugins/attention/README.md) for the user guide: commands, weighted tokens, rates, buckets and mix.

![Status line states](docs/statusline.png)

![Command output](docs/commands.png)

![Donation page with GiroCode](docs/donation-page.png)

## Install

From GitHub (the repository is private, so you need access and GitHub set up on your computer):

```
claude plugin marketplace add kliwniloc/hack26
claude plugin install attention@attention-is-all-they-need --scope user
```

From a local clone (for testing):

```
claude plugin marketplace add ./hack26
claude plugin install attention@attention-is-all-they-need --scope user
```

Inside a Claude Code session, the same works with `/plugin marketplace add …` and `/plugin install attention@attention-is-all-they-need`. In Claude Desktop, use the Code tab. Start a new session after you install the plugin, so its hooks load.

One step from a local clone (also cleans up old status line versions): `sh ./hack26/install.sh`.

Quick try without installing: `claude --plugin-dir ./hack26/plugins/attention`.

## Demo script (about 3 minutes)

1. `/attention:setup` – pick Ärzte ohne Grenzen, Welthungerhilfe and UNICEF with a mix of 50/30/20, rate `standard`, bucket €10, counting from the start of the month. The status line tree appears after the next reply.
2. Work normally, or run `/attention:demo 10` to add a simulated €10 balance. After the next reply a notice appears and the tree bears fruit.
3. `/attention:donate` – the charity's donation page opens with the GiroCode. Scan it with a banking app: recipient, IBAN, amount and reference are filled in. (In a demo, cancel in the banking app.)
4. `/attention:done` – the donation is recorded. The next bucket goes to the favorite furthest behind its target share.
5. `/attention:impact` – how much each favorite got so far. `/attention:panel` shows the same in a pane beside the chat.

Updating from v0.1 ("Tokens for Good", plugin `give`): `claude plugin uninstall give`, then install `attention` as above. Data from v0.1 in `~/.config/give` is not moved.

## Tests

```
node test/e2e.mjs
claude plugin test plugins/attention   # the panel mod
```

The test builds fake transcripts in a temporary folder and checks counting (each message once, streamed deltas, the counting start, excluded projects, pause), the hook notices, the status line (auto-install with setup, styles, an existing status line is kept), donate and done, that commands and the status line render the same card, the sparkline and impact charts, history and CSV export, input checks, that command output has no emoji, and that no transcript text is stored. The QR code was also checked by decoding it with ZXing: it gives back the exact EPC payload.

Validate the manifests with `claude plugin validate ./plugins/attention` and `claude plugin validate .`.

## Layout

```
.claude-plugin/marketplace.json   marketplace with the plugin "attention"
plugins/attention/
  .claude-plugin/plugin.json      manifest + icon
  CHANGELOG.md                    what changed per version (/attention:version)
  commands/                       15 commands: setup, status, panel, impact, history, donate, done, favorites, config, …
  hooks/hooks.json                SessionStart, Stop, SubagentStop → attention.mjs hook …
  hooks/register.js               the panel (a Claude Code mod)
  scripts/attention.mjs           command line used by commands and hooks
  scripts/statusline.mjs          status line segment (copied to ~/.config/attention on install)
  scripts/lib/                    transcript reading, ledger, EPC payload, QR, pixel tree, card, page
  scripts/vendor/qrcode.mjs       qrcode-generator 2.0.4 (MIT, Kazuhiko Arase)
  data/charities.json             charity catalog (22), also served by the website
web/                              the website (see web/README.md)
test/e2e.mjs                      end-to-end test
```

## Known limits of this proof of concept

- Only Claude Code (terminal and the Desktop Code tab). Chat usage is not counted.
- Each computer counts on its own; there is no sync between devices.
- The plugin cannot see whether a transfer was really sent. `/attention:done` is your confirmation.
- The status line is a terminal feature and may not show in the Desktop Code tab. The hook notices and commands work there.
- Without the panel, command output is Markdown that Claude repeats. The panel needs Claude Code 2.1.287 or later (the Desktop app: 2.1.286).
- Only charities from the bundled catalog. Custom charities with your own IBAN are not supported.

## License

The plugin is MIT licensed ([plugins/attention/LICENSE](plugins/attention/LICENSE)). The vendored QR encoder is MIT licensed by Kazuhiko Arase.
