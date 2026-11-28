#!/usr/bin/env node
// attention – Attention Is All They Need. The slash commands and hooks call this file.
// Output is Markdown, which Claude Code renders.
//
//   attention.mjs help | version | charities
//   attention.mjs setup --mix msf:50,unicef:50 | --favorites msf,unicef
//                       [--rate standard] [--bucket 10] [--since month|now|2026-11-01] [--no-statusline]
//   attention.mjs status | impact | history [export]
//   attention.mjs donate [cancel] [--terminal] [--no-open] | done
//   attention.mjs favorites [add <id> | remove <id>]
//   attention.mjs config [rate <v>] [bucket <€>] [mix <id:%,…>] [statusline tree|compact|minimal]
//                        [exclude +pattern|-pattern] [site <url>]
//   attention.mjs pause | resume
//   attention.mjs statusline install|uninstall|status
//   attention.mjs simulate --eur 5          (demo only)
//   attention.mjs reset --yes
//   attention.mjs hook session-start|stop|subagent-stop   (reads the hook JSON from stdin)
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { buildEpcPayload, formatIban } from './lib/banking.mjs';
import {
  BUCKET_PRESETS, CONFIG_VERSION, DEFAULT_BUCKET, DEFAULT_RATE, DEFAULT_SITE, PLUGIN_ROOT, RATE_PRESETS,
  STATUSLINE_STYLES, VERSION, causeOf, charityById, loadCharities, loadConfig, loadLedger, mixWith,
  mixWithout, parseMix, pickCharity, saveConfig, saveLedger, scan, settleBucketCharity, snapshot, summaryOf,
  today, unitsFor, writeSummary,
} from './lib/core.mjs';
import { card } from './lib/card.mjs';
import {
  codeBlock, compact, day, hbar, money, pct, rateText, sparkline, table,
} from './lib/format.mjs';
import { claudeSettingsPath, configDir, file } from './lib/paths.mjs';
import { makeQr, toSvg, toTerminal } from './lib/qr.mjs';
import { readJson, withLock, writeJson, writeText } from './lib/store.mjs';
import { emptyTokens, localDay, sessionTranscripts } from './lib/usage.mjs';

process.stdout.on('error', () => {}); // e.g. output piped into `head`

// ---------- small helpers ----------

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=', 2);
      if (v !== undefined) args[k] = v;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) args[k] = argv[++i];
      else args[k] = true;
    } else if (/^[a-z-]+=/.test(a)) {
      const [k, v] = a.split('=', 2);
      args[k] = v;
    } else args._.push(a);
  }
  return args;
}

class UserError extends Error {}
const fail = (msg) => { throw new UserError(msg); };
const lines = [];
const out = (s = '') => lines.push(s);
const flush = () => { if (lines.length) process.stdout.write(`${lines.join('\n')}\n`); lines.length = 0; };
// The Desktop app draws Markdown in a proportional font, so code-block charts
// fall apart there: it gets tables instead. The terminal keeps the card.
// ATTENTION_SURFACE (terminal|desktop) overrides the detection, e.g. in tests.
const isDesktop = () => (process.env.ATTENTION_SURFACE
  || (process.env.CLAUDE_CODE_ENTRYPOINT === 'claude-desktop' ? 'desktop' : 'terminal')) === 'desktop';
/** A bar in inline code (monospace even in a proportional font); empty for zero. */
const codeBar = (fraction, width = 10) => {
  const b = hbar(fraction, width).trimEnd();
  return b ? `\`${b}\`` : '';
};
const title = (t) => out(`## attention · ${t}\n`);
const footer = () => { out(''); out(`*attention v${VERSION} · /attention:help*`); };

function requireConfig() {
  const c = loadConfig();
  if (!c) fail('attention is not set up yet. Run `/attention:setup` first.');
  return c;
}

function updateLedger(fn) {
  return withLock(() => {
    const ledger = loadLedger();
    const result = fn(ledger);
    saveLedger(ledger);
    writeSummary(loadConfig(), ledger);
    return result;
  });
}

function updateConfig(fn) {
  return withLock(() => {
    const config = loadConfig();
    const result = fn(config);
    saveConfig(config);
    writeSummary(config, loadLedger());
    return result;
  });
}

function openInBrowser(target) {
  if (process.env.ATTENTION_NO_OPEN) return false;
  const [cmd, args] = process.platform === 'darwin' ? ['open', [target]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', target]]
      : ['xdg-open', [target]];
  try {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
    return true;
  } catch {
    return false;
  }
}

function parseSince(value) {
  const now = new Date();
  if (!value || value === 'now') return now.toISOString();
  if (value === 'month') return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00`).toISOString();
  return fail(`Unknown start "${value}". Use \`now\`, \`month\` or a date like 2026-11-01.`);
}

function parseRate(value) {
  const key = String(value).toLowerCase();
  if (RATE_PRESETS[key] !== undefined) return { rate: RATE_PRESETS[key], rateLabel: key };
  const n = Number(String(value).replace(',', '.').replace('€', ''));
  if (!(n > 0 && n <= 100)) fail(`Unknown rate "${value}". Use ${Object.keys(RATE_PRESETS).join(', ')} or a number in EUR per 1M weighted tokens.`);
  return { rate: n, rateLabel: 'custom' };
}

function parseBucket(value) {
  const n = Number(String(value).replace(',', '.').replace('€', ''));
  if (!(n >= 1 && n <= 10000)) fail(`The bucket must be between €1 and €10,000 (e.g. ${BUCKET_PRESETS.join(', ')}).`);
  return Math.round(n * 100) / 100;
}

function checkMix(mix) {
  const ids = Object.keys(mix);
  if (!ids.length) fail('Choose at least one charity, for example `--favorites msf`.');
  for (const id of ids) {
    if (!loadCharities().some((c) => c.id === id)) fail(`Unknown charity "${id}". Run \`/attention:favorites\` to see all.`);
  }
  return mix;
}

function readMix(text) {
  try {
    return checkMix(parseMix(text));
  } catch (err) {
    if (err instanceof UserError) throw err;
    return fail(`The mix: ${err.message}. Use e.g. \`msf:50,unicef:30,welthungerhilfe:20\`.`);
  }
}

const mixText = (s) => s.favorites.map((c) => `${c.name} ${s.mix[c.id]}%`).join(' · ');

// ---------- help & version ----------

const COMMANDS = [
  ['/attention:setup', 'Pick favorites and their mix, a rate and a bucket size'],
  ['/attention:status', 'Balance, tree and the last 14 days'],
  ['/attention:panel', 'The status pane beside the chat'],
  ['/attention:impact', 'Given per organization and per month'],
  ['/attention:history', 'Every transfer; `export` writes a CSV'],
  ['/attention:donate', 'Give the current bucket; `cancel` drops an open one'],
  ['/attention:done', 'Record the transfer you sent'],
  ['/attention:favorites', 'List charities, `add` or `remove` favorites'],
  ['/attention:config', 'Rate, bucket, mix, status line, excluded projects'],
  ['/attention:pause', 'Stop counting'],
  ['/attention:resume', 'Count again'],
  ['/attention:statusline', 'Install, remove or restyle the status line'],
  ['/attention:demo', 'Demo: add a simulated balance'],
  ['/attention:version', 'Version and what changed'],
];

function cmdHelp() {
  title('Commands');
  out(table(['Command', 'What it does'], COMMANDS.map(([c, d]) => [`\`${c}\``, d])));
  footer();
}

function cmdVersion() {
  title(`v${VERSION}`);
  let changelog = '';
  try { changelog = fs.readFileSync(path.join(PLUGIN_ROOT, 'CHANGELOG.md'), 'utf8'); } catch { /* none */ }
  const sections = changelog.split(/\n(?=## )/).filter((s) => s.startsWith('## '));
  if (sections.length) {
    out('### What changed\n');
    for (const s of sections.slice(0, 2)) out(`${s.replace(/^## /, '#### ').trim()}\n`);
  }
  out(`Plugin folder: \`${PLUGIN_ROOT}\``);
  out(`Data folder: \`${configDir()}\``);
  footer();
}

// ---------- setup / favorites / config ----------

function cmdCharities() {
  const config = loadConfig();
  const mix = config?.mix || {};
  title('Charities');
  out(table(['', 'ID', 'Charity', 'Cause'], loadCharities().map((c) => [mix[c.id] !== undefined ? `★ ${mix[c.id]}%` : '', `\`${c.id}\``, c.name, causeOf(c)])));
  out('');
  out(`Rates per 1M weighted tokens: ${Object.entries(RATE_PRESETS).map(([k, r]) => `\`${k}\` ${money(r)}`).join(' · ')} (default \`${DEFAULT_RATE}\`). Buckets: ${BUCKET_PRESETS.map((b) => money(b)).join(', ')} (default ${money(DEFAULT_BUCKET)}).`);
}

function cmdSetup(args) {
  const previous = loadConfig();
  const mixArg = args.mix || args.favorites || args.charity;
  const mix = mixArg ? readMix(mixArg) : previous?.mix || fail('Choose your favorites, for example `--mix msf:50,unicef:50` or `--favorites msf,unicef`.');
  const { rate, rateLabel } = args.rate !== undefined || !previous ? parseRate(args.rate ?? DEFAULT_RATE) : previous;
  const bucketArg = args.bucket ?? args.threshold;
  const bucket = bucketArg !== undefined ? parseBucket(bucketArg) : previous?.bucket ?? DEFAULT_BUCKET;

  const restart = !previous || args.since !== undefined;
  const config = {
    version: CONFIG_VERSION,
    favorites: Object.keys(mix),
    mix,
    bucket,
    bucketCharity: previous?.bucketCharity,
    rate,
    rateLabel,
    paused: false,
    exclude: previous?.exclude || [],
    statuslineStyle: args['statusline-style'] || previous?.statuslineStyle || 'tree',
    ...(previous?.site ? { site: previous.site } : {}),
    countingSince: restart ? parseSince(args.since) : previous.countingSince,
    createdAt: previous?.createdAt || new Date().toISOString(),
  };

  withLock(() => {
    const ledger = loadLedger();
    if (restart) {
      // A new counting start: count again from there. Confirmed donations stay.
      writeJson('cursor.json', { files: {}, seen: {} });
      Object.assign(ledger, { counted: emptyTokens(), pausedTokens: emptyTokens(), simulatedUnits: 0, paidUnits: 0, daily: {}, pendingDonation: null, notified: false });
      saveLedger(ledger);
    }
    settleBucketCharity(config, ledger.donations);
    saveConfig(config);
    writeSummary(config, ledger);
  });
  scan();

  title('Your tree is planted');
  printStatusBody();
  out('');
  if (args['no-statusline']) out('Status line unchanged. Add it with `/attention:statusline install`.');
  else {
    const r = installStatusline();
    out(`Status line: ${r.kept ? 'added below your existing status line' : 'set up'}; it shows after the next reply.${r.removedLegacy ? ' Old versions of the attention status line were removed.' : ''}`);
  }
  footer();
}

function cmdFavorites(args) {
  const action = args._[1];
  if (!action || action === 'list') {
    cmdCharities();
    out('');
    out('`/attention:favorites add|remove <id>` · the shares: `/attention:config mix msf:50,unicef:50`');
    footer();
    return;
  }
  requireConfig();
  const id = args._[2];
  const changed = updateConfig((config) => {
    if (action === 'add') {
      checkMix({ [id]: 0 });
      config.mix = mixWith(config.mix, id);
    } else if (action === 'remove') {
      if (!config.favorites.includes(id)) fail(`"${id}" is not one of your favorites.`);
      if (config.favorites.length === 1) fail('You need at least one favorite. Add another one first.');
      config.mix = mixWithout(config.mix, id);
    } else fail('Use `add <id>` or `remove <id>`.');
    config.favorites = Object.keys(config.mix);
    settleBucketCharity(config, loadLedger().donations);
    return charityById(id).name;
  });
  const s = snapshot();
  out(`**attention:** ${action === 'add' ? 'added' : 'removed'} ${changed}. Mix: ${mixText(s)}.`);
}

function cmdConfig(args) {
  requireConfig();
  const pairs = args._.slice(1);
  for (const k of ['rate', 'bucket', 'threshold', 'mix', 'statusline', 'exclude', 'site']) if (args[k] !== undefined && args[k] !== true) pairs.push(k, args[k]);
  if (pairs.length === 1 && pairs[0] === 'text') pairs.length = 0; // `/attention:config text` prints the table
  const changes = [];
  if (pairs.length) {
    if (pairs.length % 2) fail('Give settings as pairs, e.g. `rate generous bucket 20`.');
    updateConfig((c) => {
      for (let i = 0; i < pairs.length; i += 2) {
        const key = pairs.at(i);
        const value = pairs.at(i + 1);
        if (key === 'rate') {
          Object.assign(c, parseRate(value)); changes.push(`rate → ${rateText(c.rate, c.rateLabel)}`);
        } else if (key === 'bucket' || key === 'threshold') {
          c.bucket = parseBucket(value); changes.push(`bucket → ${money(c.bucket)}`);
        } else if (key === 'mix') {
          c.mix = readMix(value);
          c.favorites = Object.keys(c.mix);
          settleBucketCharity(c, loadLedger().donations);
          changes.push(`mix → ${c.favorites.map((id) => `${charityById(id).name} ${c.mix[id]}%`).join(' · ')}`);
        } else if (key === 'statusline') {
          if (!STATUSLINE_STYLES.includes(value)) fail(`Status line style must be one of: ${STATUSLINE_STYLES.join(', ')}.`);
          c.statuslineStyle = value; changes.push(`status line → ${value}`);
        } else if (key === 'exclude') {
          const p = String(value);
          if (p.startsWith('-')) c.exclude = c.exclude.filter((x) => x !== p.slice(1));
          else if (!c.exclude.includes(p.replace(/^\+/, ''))) c.exclude.push(p.replace(/^\+/, ''));
          changes.push(`excluded projects → ${c.exclude.length ? c.exclude.join(', ') : 'none'}`);
        } else if (key === 'site') {
          if (value === 'default') delete c.site;
          else if (!/^https:\/\/[^\s@]+\/$/.test(value)) fail('The site must be an https address ending in `/`, or `default`.');
          else c.site = value;
          changes.push(`website → ${c.site || DEFAULT_SITE}`);
        } else fail(`Unknown setting "${key}".`);
      }
    });
  }
  if (changes.length) {
    // A change gets one line; the full table is for `/attention:config` alone.
    out(`**attention:** ${changes.join(' · ')}`);
    return;
  }
  const s = snapshot();
  title('Settings');
  out(table(['Setting', 'Value'], [
    ['`rate`', rateText(s.rate, s.rateLabel)],
    ['`bucket`', money(s.bucket)],
    ['`mix`', mixText(s)],
    ['`statusline`', s.config.statuslineStyle],
    ['`exclude`', s.config.exclude.length ? s.config.exclude.join(', ') : 'none'],
    ['`site`', s.site],
    ['Counting', `${s.paused ? 'paused' : 'on'} since ${day(s.countingSince)}`],
  ]));
  out('\nChange: `/attention:config rate generous bucket 20 mix msf:60,unicef:40` · `exclude -name` removes an exclusion.');
  footer();
}

function cmdPause(paused) {
  requireConfig();
  updateConfig((c) => { c.paused = paused; });
  title(paused ? 'Paused' : 'Counting again');
  out(paused
    ? 'Not counting until `/attention:resume`. Your balance stays.'
    : 'Counting again from now. Usage while paused is not added.');
  footer();
}

// ---------- status / impact / history ----------

/** The last `n` local days as YYYY-MM-DD, oldest first (the ledger keys days the same way). */
const lastDays = (n) => Array.from({ length: n }, (_, i) => localDay(Date.now() - (n - 1 - i) * 864e5));

/** The card, as in the status line but in one color, with a 14-day sparkline beside the tree. */
function printStatusBody() {
  const s = snapshot();
  const daily = lastDays(14).map((d) => ((s.daily[d] || 0) / 1e6) * s.rate);
  const peak = Math.max(0, ...daily);
  const peakText = peak > 0 && peak < 0.01 ? '< €0.01' : money(peak);
  if (isDesktop()) {
    const bar = '▰'.repeat(Math.round(s.progress * 10)) + '▱'.repeat(10 - Math.round(s.progress * 10));
    out(`**${money(s.amount)}** of a ${money(s.bucket)} bucket \`${bar}\` ${pct(s.progress)} · for **${s.charity.name}**${s.next ? ` (then ${s.next.name})` : ''}${s.paused ? ' · paused' : ''}\n`);
    out(table(['Today', 'Last 14 days', 'Given'], [[`+${money(s.today)}`, peak > 0 ? `\`${sparkline(daily)}\` peak ${peakText}` : 'no usage yet', money(s.donated)]], 'rlr'));
    out('');
  } else {
    out(codeBlock(card(summaryOf(s), { more: [`14 days  ${sparkline(daily)}  peak ${peakText}`] })));
  }
  const demo = s.simulatedUnits ? ` · demo +${compact(s.simulatedUnits)}` : '';
  out(`${compact(Math.max(0, s.units))} weighted tokens waiting${demo} · ${money(s.rate)} per 1M (${s.rateLabel}) · mix ${mixText(s)} · since ${day(s.countingSince)}`);
}

function cmdStatus() {
  const config = loadConfig();
  if (!config) {
    title('Not set up');
    if (!isDesktop()) out(codeBlock(card({ configured: false })));
    out('\nPlant your tree with `/attention:setup`. It takes 30 seconds.');
    footer();
    return;
  }
  scan();
  const s = snapshot();
  title('Status');
  printStatusBody();
  out('');
  const pd = s.pendingDonation;
  if (pd) out(`**Next:** did your ${money(pd.amount)} reach ${charityById(pd.charityId).name}? Confirm with \`/attention:done\`, or \`/attention:donate cancel\`.`);
  else if (s.due) out(`**Next:** you've filled a ${money(s.bucket)} bucket for ${s.charity.name}. Donate it whenever you like: \`/attention:donate\``);
  else out(`**Next:** ${money(Math.max(0, s.bucket - s.amount))} until this bucket for ${s.charity.name} is full.`);
  footer();
}

/** `YYYY-MM` keys from the first donation's month to this month, at most `n`, with short labels. */
function donationMonths(donations, n = 6) {
  if (!donations.length) return [];
  const first = donations.map((d) => d.date).sort()[0];
  const now = new Date();
  const months = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (key >= day(first).slice(0, 7)) months.push({ key, label: d.toLocaleString('en-US', { month: 'short' }) });
  }
  return months;
}

/** Rows of `label bar amount [share]`, lined up. */
function barRows(items, { share } = {}) {
  const max = Math.max(0.01, ...items.map((r) => r.value));
  const labelWidth = Math.min(28, Math.max(...items.map((r) => r.label.length)));
  const amountWidth = Math.max(...items.map((r) => money(r.value).length));
  return items.map((r) => {
    const label = r.label.length > labelWidth ? `${r.label.slice(0, labelWidth - 1)}…` : r.label.padEnd(labelWidth);
    const tail = share ? ` ${(share ? pct(r.value / share) : '').padStart(4)}` : '';
    return `${label}  ${hbar(r.value / max, 20)}  ${money(r.value).padStart(amountWidth)}${tail}`;
  });
}

function cmdImpact() {
  const config = requireConfig();
  scan();
  const s = snapshot();
  const byId = new Map();
  for (const d of s.donations) {
    const e = byId.get(d.charityId) || { id: d.charityId, name: d.charityName, total: 0 };
    e.total += d.amount;
    byId.set(d.charityId, e);
  }
  for (const id of config.favorites) if (!byId.has(id)) byId.set(id, { id, name: charityById(id).name, total: 0 });
  // Favorites show their target share of the mix.
  const orgs = [...byId.values()]
    .sort((a, b) => b.total - a.total || (config.mix[b.id] || 0) - (config.mix[a.id] || 0))
    .map((r) => ({ label: `${r.name}${config.mix[r.id] !== undefined ? ` ★${config.mix[r.id]}%` : ''}`, name: r.name, target: config.mix[r.id], value: r.total }));

  title('Impact');
  const waiting = `${money(s.amount)} waiting${s.pendingDonation ? ` (${money(s.pendingDonation.amount)} transfer open)` : ''}`;
  if (!s.donations.length) out(`Nothing given yet · ${waiting}\n`);
  else out(`**${money(s.donated)} given** in ${s.donations.length} transfer${s.donations.length > 1 ? 's' : ''} · ${waiting}\n`);

  const months = donationMonths(s.donations).map((m) => ({
    label: m.label,
    value: s.donations.filter((d) => day(d.date).startsWith(m.key)).reduce((a, d) => a + d.amount, 0),
  }));
  if (isDesktop()) {
    const maxOrg = Math.max(0.01, ...orgs.map((r) => r.value));
    out(table(['Organization', 'Given', 'Share', 'Target'], orgs.map((r) => [r.name, money(r.value), `${codeBar(r.value / maxOrg)} ${s.donated ? pct(r.value / s.donated) : '–'}`.trim(), r.target !== undefined ? `${r.target}%` : '–']), 'lrll'));
    if (months.length) {
      const maxMonth = Math.max(0.01, ...months.map((m) => m.value));
      out('');
      out(table(['Month', 'Given', ''], months.map((m) => [m.label, money(m.value), codeBar(m.value / maxMonth)]), 'lrl'));
    }
  } else {
    const block = barRows(orgs, { share: s.donated });
    if (months.length) block.push('', ...barRows(months));
    out(codeBlock(block));
    out('★ a favorite and its target share');
  }
  footer();
}

function cmdHistory(args) {
  requireConfig();
  const s = snapshot();
  if (args._[1] === 'export' || args.export) {
    const csv = ['date,organization,charity_id,amount_eur,reference',
      ...s.donations.map((d) => [day(d.date), `"${d.charityName.replace(/"/g, '""')}"`, d.charityId, d.amount.toFixed(2), `"${d.reference}"`].join(','))].join('\n');
    const p = writeText('donations.csv', `${csv}\n`);
    title('Export');
    out(`Saved ${s.donations.length} transfer${s.donations.length === 1 ? '' : 's'} to \`${p}\`.`);
    out('In Germany a bank statement is proof enough for donations up to €300.');
    footer();
    return;
  }
  title('History');
  if (!s.donations.length) out('No transfers yet. Run `/attention:donate` when a bucket is full.');
  else {
    const list = [...s.donations].reverse().slice(0, 25);
    out(table(['Date', 'Organization', 'Amount', 'Reference'], list.map((d) => [day(d.date), d.charityName, money(d.amount), `\`${d.reference}\``]), 'llrl'));
    if (s.donations.length > 25) out(`\n…and ${s.donations.length - 25} older transfers.`);
    out(`\n**Total:** ${money(s.donated)} · CSV for your tax records: \`/attention:history export\``);
  }
  footer();
}

// ---------- donate / done ----------

/** The website's donation page for one transfer (it shows the same QR code). */
const donationUrl = (site, id, amount) => `${site}donate/${encodeURIComponent(id)}/?amount=${amount.toFixed(2)}`;

function cmdDonate(args) {
  const config = requireConfig();
  scan();
  const s = snapshot();
  if (s.pendingDonation) fail(`A ${money(s.pendingDonation.amount)} transfer is still open. Confirm it with \`/attention:done\`, or drop it with \`/attention:donate cancel\`.`);
  if (s.amount < 0.01) fail(`Nothing to donate yet: the balance is ${money(s.amount)}. Keep coding!`);
  // One bucket per transfer; what is left fills the next bucket.
  const amount = Math.min(s.amount, s.bucket);
  const charity = s.charity;
  const { recipient, iban, bic, reference } = charity.donation;
  const qr = makeQr(buildEpcPayload({ name: recipient, iban, bic, amount, remittance: reference }));
  const svg = toSvg(qr, { label: `GiroCode for ${money(amount)} to ${recipient}` });
  // For the attention panel, which draws the code inline (and the terminal).
  writeJson('qr.json', { reference, parts: [{ name: charity.name, holder: recipient, iban: formatIban(iban), amount, svg }] });
  const qrPath = writeText('qr.txt', `${charity.name} – ${money(amount)}\n${toTerminal(qr)}\n`);

  updateLedger((ledger) => {
    ledger.pendingDonation = { charityId: charity.id, amount, units: unitsFor(amount, config.rate), reference, createdAt: new Date().toISOString() };
  });

  const url = donationUrl(s.site, charity.id, amount);
  const opened = !args['no-open'] && openInBrowser(url);
  title('Donate');
  out(`**${money(amount)}** for **${charity.name}**.${s.bucketsReady > 1 && s.next ? ` ${s.bucketsReady} buckets are full; the next one goes to ${s.next.name}.` : ''}`);
  out(`Scan the QR code on the ${opened ? 'open ' : ''}[donation page](${url}) with your banking app, then run \`/attention:done\`.\n`);
  out(table(['Recipient', 'IBAN', 'Amount'], [[recipient, formatIban(iban), money(amount)]], 'llr'));
  out(`\nReference \`${reference}\` · QR in the terminal: \`! cat "${qrPath}"\``);
  footer();
  if (args.terminal) {
    flush();
    process.stdout.write(`${fs.readFileSync(qrPath, 'utf8')}`);
  }
}

function cmdDone() {
  requireConfig();
  const pd = updateLedger((ledger) => {
    const open = ledger.pendingDonation;
    if (!open) fail('There is no open donation. Run `/attention:donate` first.');
    ledger.paidUnits = (ledger.paidUnits || 0) + open.units;
    ledger.donations.push({ date: new Date().toISOString(), charityId: open.charityId, charityName: charityById(open.charityId).name, amount: open.amount, reference: open.reference });
    ledger.pendingDonation = null;
    ledger.notified = false;
    return open;
  });
  // The next bucket goes to the favorite furthest below its share.
  updateConfig((c) => { c.bucketCharity = pickCharity(c, loadLedger().donations); });
  const s = snapshot();
  title('Thank you');
  out(`Recorded **${money(pd.amount)}** for **${charityById(pd.charityId).name}**. Given so far: **${money(s.donated)}** in ${s.donations.length} transfer${s.donations.length > 1 ? 's' : ''}.`);
  out(`The next bucket goes to **${s.charity.name}** · ${money(s.amount)} of ${money(s.bucket)}.`);
  footer();
}

function cmdCancel() {
  updateLedger((ledger) => {
    if (!ledger.pendingDonation) fail('There is no open donation.');
    ledger.pendingDonation = null;
  });
  title('Cancelled');
  out('Open donation dropped. Nothing was recorded; your balance stays.');
  footer();
}

function cmdSimulate(args) {
  const config = requireConfig();
  const add = args.eur !== undefined ? unitsFor(Number(String(args.eur).replace(',', '.')), config.rate) : Number(args.units || 0);
  if (!(add > 0)) fail('Use `--eur 5` or `--units 50000000`.');
  updateLedger((ledger) => { ledger.simulatedUnits = (ledger.simulatedUnits || 0) + add; ledger.notified = false; });
  title('Demo balance added');
  out(`Added ${compact(add)} simulated weighted tokens (demo only).\n`);
  printStatusBody();
  footer();
}

// ---------- status line ----------

const statuslineCommand = () => `node "${file('statusline.mjs')}"`;
const isOurs = (sl) => typeof sl?.command === 'string' && sl.command.includes('statusline.mjs') && sl.command.includes(configDir());

function readSettings(settingsPath) {
  if (!fs.existsSync(settingsPath)) return {};
  try { return JSON.parse(fs.readFileSync(settingsPath, 'utf8')); } catch { return fail(`Could not read \`${settingsPath}\`. Fix the JSON first; nothing was changed.`); }
}

function writeSettings(settingsPath, s) {
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  if (fs.existsSync(settingsPath)) fs.copyFileSync(settingsPath, `${settingsPath}.attention-backup`);
  fs.writeFileSync(settingsPath, `${JSON.stringify(s, null, 2)}\n`);
}

// v0.1 ("Tokens for Good", plugin "give") kept its status line in <config>/give/.
const legacyDir = () => path.join(path.dirname(configDir()), 'give');
const isLegacy = (sl) => typeof sl?.command === 'string' && sl.command.includes('statusline.mjs')
  && (sl.command.includes(legacyDir()) || /[\\/]give[\\/]statusline\.mjs/.test(sl.command));

/** The user's own status line behind a legacy one (what v0.1 wrapped), or null. */
function legacyOriginal() {
  try { return JSON.parse(fs.readFileSync(path.join(legacyDir(), 'statusline-original.json'), 'utf8')); } catch { return null; }
}

/** Remove the files of old status line versions. Returns true if anything was found. */
function removeLegacyFiles() {
  let found = false;
  for (const f of ['statusline.mjs', 'statusline-original.json', 'statusline-installed.json']) {
    const p = path.join(legacyDir(), f);
    if (fs.existsSync(p)) { fs.rmSync(p, { force: true }); found = true; }
  }
  return found;
}

/** Unwrap old versions: returns the status line the user really owns (or undefined). */
function ownStatusline(sl) {
  let cur = sl;
  for (let i = 0; i < 3 && cur && (isLegacy(cur) || isOurs(cur)); i += 1) {
    cur = isLegacy(cur) ? legacyOriginal() || undefined : readJson('statusline-original.json', null) || undefined;
  }
  return cur && !isLegacy(cur) && !isOurs(cur) ? cur : undefined;
}

/** Copy the status line files and point settings.json at them. Keeps the user's own status line, drops old versions of ours. */
function installStatusline() {
  const settingsPath = claudeSettingsPath();
  fs.mkdirSync(configDir(), { recursive: true });
  fs.copyFileSync(path.join(PLUGIN_ROOT, 'scripts', 'statusline.mjs'), file('statusline.mjs'));
  for (const f of ['card.mjs', 'tree.mjs']) fs.copyFileSync(path.join(PLUGIN_ROOT, 'scripts', 'lib', f), file(f));
  const settings = readSettings(settingsPath);
  const legacy = isLegacy(settings.statusLine) || isLegacy(readJson('statusline-original.json', null));
  const own = isOurs(settings.statusLine) ? ownStatusline(readJson('statusline-original.json', null)) : ownStatusline(settings.statusLine);
  if (own) writeJson('statusline-original.json', own);
  else fs.rmSync(file('statusline-original.json'), { force: true });
  const removed = removeLegacyFiles() || legacy;
  const padding = (own || settings.statusLine)?.padding;
  settings.statusLine = { type: 'command', command: statuslineCommand(), ...(padding !== undefined ? { padding } : {}) };
  writeSettings(settingsPath, settings);
  writeJson('statusline-installed.json', { settingsPath, at: new Date().toISOString(), version: VERSION });
  writeSummary();
  return { settingsPath, kept: Boolean(own), removedLegacy: removed };
}

function previewStatusline() {
  const r = spawnSync(process.execPath, [file('statusline.mjs')], { input: '{}', encoding: 'utf8', env: { ...process.env, ATTENTION_HOME: configDir() }, timeout: 5000 });
  return (r.stdout || '').replace(/\x1b\[[0-9;]*m/g, '');
}

function cmdStatusline(args) {
  const action = args._[1] || 'status';
  const settingsPath = claudeSettingsPath();
  if (action === 'install') {
    const r = installStatusline();
    title('Status line');
    out(`Installed in \`${r.settingsPath}\` (backup: \`settings.json.attention-backup\`).${r.kept ? ' Your own status line stays; the tree follows it.' : ''}${r.removedLegacy ? ' Old versions of the attention status line were removed.' : ''}`);
    out('Styles: `/attention:config statusline tree|compact|minimal`.');
    footer();
    return;
  }
  if (action === 'uninstall') {
    const settings = readSettings(settingsPath);
    const original = ownStatusline(isOurs(settings.statusLine) || isLegacy(settings.statusLine) ? readJson('statusline-original.json', null) || settings.statusLine : null);
    if (isOurs(settings.statusLine) || isLegacy(settings.statusLine)) {
      if (original) settings.statusLine = original; else delete settings.statusLine;
      writeSettings(settingsPath, settings);
    }
    removeLegacyFiles();
    for (const f of ['statusline-original.json', 'statusline-installed.json', 'statusline.mjs', 'card.mjs', 'tree.mjs']) fs.rmSync(file(f), { force: true });
    title('Status line');
    out(original ? 'Removed. Your previous status line is back.' : 'Removed.');
    footer();
    return;
  }
  if (STATUSLINE_STYLES.includes(action)) {
    updateConfig((c) => { c.statuslineStyle = action; });
    out(`**attention:** status line → ${action}. It changes after the next reply.`);
    if (isOurs(readSettings(settingsPath).statusLine)) out(['', '```', previewStatusline(), '```'].join('\n'));
    return undefined;
  }
  const settings = readSettings(settingsPath);
  title('Status line');
  if (isOurs(settings.statusLine)) {
    out(`Installed in \`${settingsPath}\`, style **${loadConfig()?.statuslineStyle || 'tree'}**. Preview without colors:\n`);
    out(['```', previewStatusline(), '```'].join('\n'));
  } else out('Not installed. Run `/attention:statusline install`.');
  footer();
  return undefined;
}

// ---------- hooks ----------

function readStdinJson() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

function emit(message) {
  if (message) process.stdout.write(JSON.stringify({ systemMessage: message }));
}

function cmdHook(args) {
  const event = args._[1];
  const input = readStdinJson();
  const config = loadConfig();

  if (!config) {
    if (event === 'session-start') {
      const shown = updateLedger((l) => { const was = l.onboardingShown; l.onboardingShown = true; return was; });
      if (!shown) emit('attention is installed. Run /attention:setup to plant your tree (30 seconds).');
    }
    return;
  }

  // Keep the status line files current after a plugin update.
  if (event === 'session-start' && fs.existsSync(file('statusline-installed.json'))) {
    const info = readJson('statusline-installed.json', {});
    if (info.version !== VERSION) { try { installStatusline(); } catch { /* keep going */ } }
  }

  if (event === 'session-start') {
    scan();
    const s = snapshot();
    if (s.pendingDonation) {
      const to = charityById(s.pendingDonation.charityId).name;
      emit(`attention: did your ${money(s.pendingDonation.amount)} reach ${to}? Confirm with /attention:done, or /attention:donate cancel.`);
      return;
    }
    const remind = updateLedger((l) => {
      if (!s.due || l.lastReminderDay === today()) return false;
      l.lastReminderDay = today();
      l.notified = true;
      return true;
    });
    if (remind) emit(`attention: your ${money(s.bucket)} for ${s.charity.name} is still waiting. No rush: /attention:donate`);
    return;
  }

  if (event === 'stop' || event === 'subagent-stop') {
    const files = sessionTranscripts(input.transcript_path, input.session_id);
    if (input.agent_transcript_path) files.push(input.agent_transcript_path);
    if (!files.length) return;
    scan({ files });
    const s = snapshot();
    const notify = updateLedger((l) => {
      if (!s.due || l.notified || l.pendingDonation) return false;
      // Only this notice: it doesn't count as the day's reminder, so the next
      // new session still says the bucket is waiting (once that day).
      l.notified = true;
      return true;
    });
    if (notify) {
      const more = s.bucketsReady > 1 && s.next ? ` The next one goes to ${s.next.name}.` : '';
      emit(`attention: you've filled a ${money(s.bucket)} bucket for ${s.charity.name}. Donate it whenever you like: /attention:donate${more}`);
    }
  }
}

function cmdReset(args) {
  if (!args.yes) fail('This deletes all attention data on this computer. Run again with `--yes` to confirm.');
  if (fs.existsSync(file('statusline-installed.json'))) cmdStatusline({ _: ['statusline', 'uninstall'] });
  lines.length = 0;
  fs.rmSync(configDir(), { recursive: true, force: true });
  title('Reset');
  out('All attention data on this computer is deleted.');
}

// ---------- main ----------

const commands = {
  help: cmdHelp,
  version: cmdVersion,
  charities: () => { cmdCharities(); footer(); },
  setup: cmdSetup,
  status: cmdStatus,
  impact: cmdImpact,
  history: cmdHistory,
  donate: (a) => (a._[1] === 'cancel' ? cmdCancel() : cmdDonate(a)),
  done: cmdDone,
  cancel: cmdCancel,
  favorites: cmdFavorites,
  config: cmdConfig,
  pause: () => cmdPause(true),
  resume: () => cmdPause(false),
  statusline: cmdStatusline,
  simulate: cmdSimulate,
  reset: cmdReset,
  hook: cmdHook,
};

function main() {
  const args = parseArgs(process.argv.slice(2));
  const name = args._[0] || 'status';
  const fn = commands[name];
  if (!fn) {
    out(`Unknown command "${name}". Run \`/attention:help\`.`);
    flush();
    process.exitCode = 1;
    return;
  }
  try {
    fn(args);
    flush();
  } catch (err) {
    lines.length = 0;
    if (name === 'hook') return; // a hook must never break Claude Code
    out(`**attention:** ${err instanceof UserError ? err.message : `Something went wrong: ${err.message}`}`);
    flush();
    process.exitCode = err instanceof UserError ? 0 : 1;
  }
}

main();
