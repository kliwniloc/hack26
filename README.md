# Attention is all They need

**Give back as you build.** Attention is a Claude Code plugin that turns your coding activity into a gentle reminder to donate. Pick the charities and the amount that feel right for you. A little pixel tree grows as you code and bears fruit when it’s time to give. Nothing is charged automatically.

[Try the giving estimator](https://home.cit.tum.de/~wilk/hack26/#demo) · [Choose who you support](https://home.cit.tum.de/~wilk/hack26/#configure) · [Install for Claude Code](#install-for-claude-code)

[![The Attention homepage overlooking a pixel-art lake and cabin](docs/homepage.png)](https://home.cit.tum.de/~wilk/hack26/)

## Try it without installing

**See when you’d get a reminder.** Use the [giving estimator](https://home.cit.tum.de/~wilk/hack26/#demo) to estimate your monthly giving. Choose how much you code, a giving rate, and a donation size (your **bucket**). For example, 200 million weighted tokens at the standard rate adds up to about €10. That’s an estimate from usage, not a percentage of your Claude bill.

![Giving estimator showing a €10 estimate and a Claude Code reminder preview with the fruiting tree](docs/reminder-preview.png)

**Pick who you’d like to support.** Browse 22 charities in the [charity configurator](https://home.cit.tum.de/~wilk/hack26/#configure), set your target percentages, and see the estimated amounts. Copy the setup command to use the same mix in Claude Code. You can also choose **Learn more → Donate once** to give directly, without installing anything.

![Charity configurator showing a 60/40 mix for Ärzte ohne Grenzen and Welthungerhilfe, with a copyable setup command](docs/giving-mix.png)

## Install for Claude Code

You’ll need **Claude Code** and **Node.js 18 or later** on your `PATH`. Use the [copyable install prompt](https://home.cit.tum.de/~wilk/hack26/install/) or run these commands in your terminal:

```sh
claude plugin marketplace add kliwniloc/hack26
claude plugin install attention@attention-is-all-they-need --scope user
```

Start a new Claude Code session and run `/attention:setup` (or paste the setup command you copied from the configurator). Choose your charities, giving rate, bucket size, and whether to count from now or from the start of the month. Setup adds the tree to your terminal status line and keeps any existing status line.

Attention counts usage on this computer. It also works in the **Code** tab of Claude Desktop, though the tree may not appear there. It doesn’t count regular Claude chats or sync across devices. The plugin keeps token counts and donation history locally and doesn’t store copies of your prompts or replies.

![Claude Code status line showing the tree as it grows, bears fruit, and turns gray when counting is paused, plus compact and minimal styles](docs/statusline.png)

## When your tree bears fruit

1. **Wait for a full bucket.** The tree and a reminder show you when your balance reaches the amount you chose. If a bucket is still full, you’ll see a reminder when you start a new session. Each bucket goes to one charity. If you picked several, Attention chooses the one furthest behind its target share, so your donations move toward your mix over time.
2. **Give whenever you’re ready.** Run `/attention:donate` to open the charity’s transfer page. Scan the GiroCode (SEPA QR code) in a compatible banking app or enter the details manually. Check the recipient, IBAN, amount, and reference before approving in your bank. The money goes directly to the charity; Attention doesn’t take or move it.
3. **Record it after you send it.** Run `/attention:done` to update your local history. Attention can’t tell whether your bank sent the transfer. If you haven’t sent it and want to drop the request, run `/attention:donate cancel`.

![Example donation page for Welthungerhilfe showing the €10 transfer, QR code, and bank details](docs/donation-page.png)

Use `/attention:status` to see your progress, `/attention:history` to review the transfers you’ve recorded, and `/attention:pause` or `/attention:resume` to control counting. Run `/attention:help` for the rest.

![Example Claude Code output for Attention’s status, impact, donate, done, and help commands](docs/commands.png)

## Project details

- **Version 0.4.0:** [What’s new](plugins/attention/CHANGELOG.md#040--2026-11-28). Upgrading from 0.3.0 or earlier? Run `/attention:setup` again; older data isn’t migrated.
- **More help:** [Plugin user guide](plugins/attention/README.md) · [Website and local build instructions](web/README.md)
- **License:** The plugin is [MIT licensed](plugins/attention/LICENSE).
