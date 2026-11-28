#!/usr/bin/env node
// attention – Attention Is All They Need. The slash commands and hooks call this file.
// Output is Markdown, which Claude Code renders.
//
//   attention.mjs help | version
//   attention.mjs setup --favorites msf,unicef --rate standard --threshold 10 --since month [--mode split] [--no-statusline]
//   attention.mjs status | impact | history [--export]
//   attention.mjs donate [cancel] [--terminal] [--no-open] | done
//   attention.mjs favorites [add <id> | remove <id>] [--custom-name … --custom-iban …]
//   attention.mjs config [rate <v>] [threshold <v>] [mode rotate|split] [weights 2,1] [round none|up]
//                        [statusline tree|compact|minimal] [exclude +pattern|-pattern]
//   attention.mjs pause | resume
//   attention.mjs statusline install|uninstall|status
//   attention.mjs simulate --eur 5          (demo only)
//   attention.mjs reset --yes
//   attention.mjs hook session-start|stop|subagent-stop   (reads the hook JSON from stdin)
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { buildEpcPayload, formatIban, isValidIban, normalizeIban } from './lib/banking.mjs';
import {
  DEFAULT_THRESHOLD, MODES, PLUGIN_ROOT, RATE_PRESETS, STATUSLINE_STYLES, VERSION, builtInCharities,
  charityById, loadCharities, loadConfig, loadLedger, saveConfig, saveLedger, scan, snapshot,
  splitAmount, summaryOf, today, writeSummary,
} from './lib/core.mjs';
import { card } from './lib/card.mjs';
import {
  codeBlock, compact, day, hbar, money, pct, rateText, sparkline, table,
} from './lib/format.mjs';
import { claudeSettingsPath, configDir, file } from './lib/paths.mjs';
import { makeQr, toSvg, toTerminal } from './lib/qr.mjs';
import { readJson, withLock, writeJson, writeText } from './lib/store.mjs';
import { FIELDS, emptyTokens, localDay, sessionTranscripts, totalTokens } from './lib/usage.mjs';
import { donationPage } from './lib/page.mjs';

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
const verifiedOn = () => builtInCharities().verifiedOn;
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
  if (!(n > 0 && n <= 100)) fail(`Unknown rate "${value}". Use light, standard, generous or a number in EUR per 1M token-units.`);
  return { rate: n, rateLabel: 'custom' };
}

function parseThreshold(value) {
  const n = Number(String(value).replace(',', '.').replace('€', ''));
  if (!(n >= 1 && n <= 10000)) fail('The threshold must be between €1 and €10,000.');
  return n;
}

function parseWeights(value, count) {
  if (value === 'equal' || value === 'none') return null;
  const w = String(value).split(/[,:/ ]+/).map(Number);
  if (w.length !== count || w.some((x) => !(x > 0))) fail(`Weights need ${count} positive numbers, one per favorite, e.g. \`${Array(count).fill(1).join(',')}\`.`);
  return w;
}

function customCharity(args, existing) {
  const iban = normalizeIban(args['custom-iban']);
  const name = String(args['custom-name'] || '').trim();
  if (!name) fail('A custom charity needs `--custom-name` (the exact account holder name).');
  if (!isValidIban(iban)) fail(`The IBAN "${args['custom-iban']}" is not valid.`);
  const id = args['custom-id'] || `custom-${iban.slice(-4).toLowerCase()}`;
  const entry = { id, name, short: name.slice(0, 12), topic: args['custom-topic'] || 'Your own pick', holder: name, iban, bic: args['custom-bic'] || '', source: 'entered by you' };
  const list = existing.filter((c) => c.id !== id);
  list.push(entry);
  return { entry, list };
}

function validateIds(ids, customCharities) {
  const known = [...builtInCharities().charities, ...customCharities];
  for (const id of ids) if (!known.some((c) => c.id === id)) fail(`Unknown charity "${id}". Run \`/attention:favorites\` to see all.`);
  if (!ids.length) fail('Choose at least one charity, for example `--favorites msf`.');
}

const modeText = (s) => (s.mode === 'split'
  ? `split across ${s.favorites.length} favorites${s.config.weights ? ` (weights ${s.config.weights.join(':')})` : ''}`
  : s.favorites.length > 1 ? `rotate through ${s.favorites.length} favorites` : 'one charity');

// ---------- help & version ----------

const COMMANDS = [
  ['/attention:setup', 'Pick favorites, rate and threshold'],
  ['/attention:status', 'Balance, tree and the last 14 days'],
  ['/attention:panel', 'The status pane beside the chat'],
  ['/attention:impact', 'Given per organization and per month'],
  ['/attention:history', 'Every transfer; `export` writes a CSV'],
  ['/attention:donate', 'QR page for your balance; `cancel` drops it'],
  ['/attention:done', 'Record the transfer you sent'],
  ['/attention:favorites', 'List charities, `add` or `remove` favorites'],
  ['/attention:config', 'Rate, threshold, mode, weights, rounding, status line'],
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
  const fav = new Set(config?.favorites || []);
  title('Charities');
  out(table(['', 'ID', 'Organisation', 'Focus'], loadCharities(config).map((c) => [fav.has(c.id) ? '★' : '', `\`${c.id}\``, c.name, c.topic || ''])));
  out('');
  out(`★ favorite · accounts checked ${verifiedOn()}`);
  out(`Rates per 1M token-units: ${Object.entries(RATE_PRESETS).map(([k, r]) => `\`${k}\` ${money(r)}`).join(' · ')}. Threshold: default ${money(DEFAULT_THRESHOLD)}. Mode: \`rotate\` or \`split\`.`);
}

function cmdSetup(args) {
  const previous = loadConfig();
  let customCharities = previous?.customCharities || [];
  let favoritesArg = args.favorites || args.charity;
  if (args['custom-iban'] || args['custom-name']) {
    const { entry, list } = customCharity(args, customCharities);
    customCharities = list;
    favoritesArg = favoritesArg ? `${favoritesArg},${entry.id}` : entry.id;
  }
  const ids = [...new Set(String(favoritesArg || previous?.favorites?.join(',') || '').split(',').map((s) => s.trim()).filter(Boolean))];
  validateIds(ids, customCharities);

  const { rate, rateLabel } = args.rate !== undefined || !previous ? parseRate(args.rate ?? 'standard') : previous;
  const threshold = args.threshold !== undefined ? parseThreshold(args.threshold) : previous?.threshold ?? DEFAULT_THRESHOLD;
  const mode = args.mode ?? previous?.mode ?? 'rotate';
  if (!MODES.includes(mode)) fail(`Mode must be one of: ${MODES.join(', ')}.`);
  const weights = args.weights !== undefined ? parseWeights(args.weights, ids.length) : (previous?.weights?.length === ids.length ? previous.weights : null);

  const restart = !previous || args.since !== undefined;
  const config = {
    version: 2,
    favorites: ids,
    rotationIndex: 0,
    mode,
    weights,
    rate,
    rateLabel,
    threshold,
    round: previous?.round || 'none',
    paused: false,
    exclude: previous?.exclude || [],
    statuslineStyle: args['statusline-style'] || previous?.statuslineStyle || 'tree',
    countingSince: restart ? parseSince(args.since) : previous.countingSince,
    customCharities,
    createdAt: previous?.createdAt || new Date().toISOString(),
  };

  withLock(() => {
    saveConfig(config);
    if (restart) {
      // A new counting start: count again from there. Confirmed donations stay.
      writeJson('cursor.json', { files: {}, seen: {} });
      const ledger = loadLedger();
      ledger.pending = emptyTokens();
      ledger.lifetime = emptyTokens();
      ledger.simulatedUnits = 0;
      ledger.daily = {};
      ledger.dailyByDate = true;
      ledger.pendingDonation = null;
      ledger.notified = false;
      saveLedger(ledger);
    }
    writeSummary(config);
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
    if (args['custom-iban'] || args['custom-name']) return cmdFavorites({ ...args, _: ['favorites', 'add'] });
    cmdCharities();
    out('');
    out('`/attention:favorites add|remove <id>` · your own: `add --custom-name "Verein e.V." --custom-iban DE…`');
    footer();
    return;
  }
  requireConfig();
  const id = args._[2];
  const changed = updateConfig((config) => {
    if (action === 'add') {
      let addId = id;
      if (args['custom-iban'] || args['custom-name']) {
        const { entry, list } = customCharity(args, config.customCharities);
        config.customCharities = list;
        addId = entry.id;
      }
      validateIds([addId], config.customCharities);
      if (!config.favorites.includes(addId)) config.favorites.push(addId);
      config.weights = null;
      return charityById(addId, config).name;
    }
    if (action === 'remove') {
      if (!config.favorites.includes(id)) fail(`"${id}" is not one of your favorites.`);
      if (config.favorites.length === 1) fail('You need at least one favorite. Add another one first.');
      config.favorites = config.favorites.filter((f) => f !== id);
      config.rotationIndex = 0;
      config.weights = null;
      return charityById(id, config).name;
    }
    return fail('Use `add <id>` or `remove <id>`.');
  });
  title('Favorites');
  out(`${action === 'add' ? '★ Added' : 'Removed'} **${changed}**. Weights are equal again.\n`);
  const s = snapshot();
  out(table(['#', 'Favorite', 'Focus'], s.favorites.map((c, i) => [String(i + 1), c.name, c.topic || ''])));
  out(`\nMode: ${modeText(s)}.`);
  footer();
}

function cmdConfig(args) {
  const config = requireConfig();
  const pairs = args._.slice(1);
  for (const k of ['rate', 'threshold', 'mode', 'weights', 'round', 'statusline', 'exclude']) if (args[k] !== undefined && args[k] !== true) pairs.push(k, args[k]);
  const changes = [];
  if (pairs.length) {
    if (pairs.length % 2) fail('Give settings as pairs, e.g. `rate generous threshold 20`.');
    updateConfig((c) => {
      for (let i = 0; i < pairs.length; i += 2) {
        const key = pairs.at(i);
        const value = pairs.at(i + 1);
        if (key === 'rate') { Object.assign(c, parseRate(value)); changes.push(`rate → ${rateText(c.rate, c.rateLabel)}`); } else if (key === 'threshold') { c.threshold = parseThreshold(value); changes.push(`threshold → ${money(c.threshold)}`); } else if (key === 'mode') {
          if (!MODES.includes(value)) fail(`Mode must be one of: ${MODES.join(', ')}.`);
          c.mode = value; changes.push(`mode → ${value}`);
        } else if (key === 'weights') { c.weights = parseWeights(value, c.favorites.length); changes.push(`weights → ${c.weights ? c.weights.join(':') : 'equal'}`); } else if (key === 'round') {
          if (!['none', 'up'].includes(value)) fail('Round must be `none` or `up` (to whole euros).');
          c.round = value; changes.push(`round → ${value}`);
        } else if (key === 'statusline') {
          if (!STATUSLINE_STYLES.includes(value)) fail(`Status line style must be one of: ${STATUSLINE_STYLES.join(', ')}.`);
          c.statuslineStyle = value; changes.push(`status line → ${value}`);
        } else if (key === 'exclude') {
          const p = String(value);
          if (p.startsWith('-')) c.exclude = c.exclude.filter((x) => x !== p.slice(1));
          else if (!c.exclude.includes(p.replace(/^\+/, ''))) c.exclude.push(p.replace(/^\+/, ''));
          changes.push(`excluded projects → ${c.exclude.length ? c.exclude.join(', ') : 'none'}`);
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
    ['`threshold`', money(s.threshold)],
    ['`mode`', s.mode === 'split' ? 'split' : 'rotate'],
    ['`weights`', s.config.weights ? s.config.weights.join(' : ') : 'equal'],
    ['`round`', s.config.round === 'up' ? 'up to whole euros' : 'none (exact cents)'],
    ['`statusline`', s.config.statuslineStyle],
    ['`exclude`', s.config.exclude.length ? s.config.exclude.join(', ') : 'none'],
    ['Favorites', s.favorites.map((c) => c.name).join(', ')],
    ['Counting', `${s.paused ? 'paused' : 'on'} since ${day(s.countingSince)}`],
  ]));
  out('\nChange: `/attention:config rate generous threshold 20 mode split` · `exclude -name` removes an exclusion.');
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
    const to = s.mode === 'split' ? s.favorites.map((c) => `**${c.name}**`).join(' + ') : `**${s.charity.name}**${s.next ? ` (then ${s.next.name})` : ''}`;
    const bar = '▰'.repeat(Math.round(s.progress * 10)) + '▱'.repeat(10 - Math.round(s.progress * 10));
    out(`**${money(s.amount)}** of ${money(s.threshold)} \`${bar}\` ${pct(s.progress)} · for ${to}${s.paused ? ' · paused' : ''}\n`);
    out(table(['Today', 'Last 14 days', 'Given'], [[`+${money(s.today)}`, peak > 0 ? `\`${sparkline(daily)}\` peak ${peakText}` : 'no usage yet', money(s.donated)]], 'rlr'));
    out('');
  } else {
    out(codeBlock(card(summaryOf(s), { more: [`14 days  ${sparkline(daily)}  peak ${peakText}`] })));
  }
  const demo = s.simulatedUnits ? ` · demo +${compact(s.simulatedUnits)} units` : '';
  out(`${compact(totalTokens(s.pending))} tokens${demo} · ${money(s.rate)} per 1M (${s.rateLabel}) · ${modeText(s)} · since ${day(s.countingSince)}`);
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
  if (s.pendingDonation) out(`**Next:** sent the ${money(s.pendingDonation.amount)}? → \`/attention:done\` · changed your mind? → \`/attention:donate cancel\``);
  else if (s.due) out('**Next:** your tree bears fruit → `/attention:donate`');
  else out(`**Next:** ${money(Math.max(0, s.threshold - s.amount))} to go.`);
  footer();
}

/** `YYYY-MM` keys from the first donation's month to this month, at most `n`, with short labels. */
function donationMonths(donations, n = 6) {
  if (!donations.length) return [];
  const first = donations.map((d) => d.date).sort()[0];
  const now = new Date();
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (key >= day(first).slice(0, 7)) out.push({ key, label: d.toLocaleString('en-US', { month: 'short' }) });
  }
  return out;
}

/** Rows of `label bar amount [share]`, lined up. */
function barRows(items, { share } = {}) {
  const max = Math.max(0.01, ...items.map((r) => r.value));
  const labelWidth = Math.min(24, Math.max(...items.map((r) => r.label.length)));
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
  const fav = config.favorites;
  for (const id of fav) if (!byId.has(id)) byId.set(id, { id, name: charityById(id, config).name, total: 0 });
  const orgs = [...byId.values()]
    .sort((a, b) => b.total - a.total || fav.includes(b.id) - fav.includes(a.id))
    .map((r) => ({ label: `${r.name}${fav.includes(r.id) ? ' ★' : ''}`, value: r.total }));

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
    out(table(['Organization', 'Given', 'Share'], orgs.map((r) => [r.label, money(r.value), `${codeBar(r.value / maxOrg)} ${s.donated ? pct(r.value / s.donated) : '–'}`.trim()]), 'lrl'));
    if (months.length) {
      const maxMonth = Math.max(0.01, ...months.map((m) => m.value));
      out('');
      out(table(['Month', 'Given', ''], months.map((m) => [m.label, money(m.value), codeBar(m.value / maxMonth)]), 'lrl'));
    }
  } else {
    const block = barRows(orgs, { share: s.donated });
    if (months.length) block.push('', ...barRows(months));
    out(codeBlock(block));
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
  if (!s.donations.length) out('No transfers yet. Run `/attention:donate` when your tree bears fruit.');
  else {
    const list = [...s.donations].reverse().slice(0, 25);
    out(table(['Date', 'Organization', 'Amount', 'Reference'], list.map((d) => [day(d.date), d.charityName, money(d.amount), `\`${d.reference}\``]), 'llrl'));
    if (s.donations.length > 25) out(`\n…and ${s.donations.length - 25} older transfers.`);
    out(`\n**Total:** ${money(s.donated)} · CSV for your tax records: \`/attention:history export\``);
  }
  footer();
}

// ---------- donate / done ----------

function cmdDonate(args) {
  const config = requireConfig();
  scan();
  const s = snapshot();
  if (s.amount < 0.01) fail(`Nothing to donate yet: the balance is ${money(s.amount)}. Keep coding!`);
  const total = config.round === 'up' ? Math.max(1, Math.ceil(s.amount)) : s.amount;
  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  const reference = `Spende attention ${today().slice(0, 7)} ${code}`;
  const split = config.mode === 'split' ? splitAmount(total, config) : [{ charityId: s.charity.id, amount: total }];

  const parts = split.map((p) => {
    const charity = charityById(p.charityId, config);
    const payload = buildEpcPayload({ name: charity.holder, iban: charity.iban, bic: charity.bic, amount: p.amount, remittance: reference });
    const qr = makeQr(payload);
    return { charity, amount: p.amount, reference, qr, svg: toSvg(qr, { label: `GiroCode for ${money(p.amount)} to ${charity.holder}` }) };
  });

  const html = donationPage({ parts, tokens: totalTokens(s.pending), countingSince: s.countingSince, verifiedOn: verifiedOn(), demo: s.simulatedUnits > 0, version: VERSION });
  const pagePath = writeText('donation.html', html);
  // For the attention panel on the desktop app, which draws the codes inline.
  writeJson('qr.json', { reference, parts: parts.map((p) => ({ name: p.charity.name, holder: p.charity.holder, iban: formatIban(p.charity.iban), amount: p.amount, svg: p.svg })) });
  const qrPath = writeText('qr.txt', `${parts.map((p) => `${p.charity.name} – ${money(p.amount)}\n${toTerminal(p.qr)}`).join('\n\n')}\n`);

  updateLedger((ledger) => {
    ledger.pendingDonation = {
      reference,
      amount: total,
      parts: parts.map((p) => ({ charityId: p.charity.id, amount: p.amount })),
      tokens: { ...ledger.pending },
      simulatedUnits: ledger.simulatedUnits || 0,
      createdAt: new Date().toISOString(),
    };
  });

  const url = pathToFileURL(pagePath).href;
  const opened = !args['no-open'] && openInBrowser(url);
  const table3 = table(['Recipient', 'IBAN', 'Amount'], parts.map((p) => [p.charity.holder, formatIban(p.charity.iban), money(p.amount)]), 'llr');
  title('Donate');
  out(`**${money(total)}** for ${parts.map((p) => `**${p.charity.name}**`).join(' + ')}${total !== s.amount ? ` (rounded up from ${money(s.amount)})` : ''}.`);
  out(`Scan the code${parts.length > 1 ? 's' : ''} on ${opened ? 'the open page ' : ''}[donation.html](${url}) with your banking app, then run \`/attention:done\`.\n`);
  out(table3);
  out(`\nReference \`${reference}\` · QR in the terminal: \`! cat "${qrPath}"\``);
  footer();
  if (args.terminal) {
    flush();
    process.stdout.write(`${fs.readFileSync(qrPath, 'utf8')}`);
  }
}

function cmdDone() {
  const config = requireConfig();
  const result = updateLedger((ledger) => {
    const pd = ledger.pendingDonation;
    if (!pd) fail('There is no open donation. Run `/attention:donate` first.');
    for (const f of FIELDS) ledger.pending[f] = Math.max(0, ledger.pending[f] - (pd.tokens?.[f] || 0));
    ledger.simulatedUnits = Math.max(0, (ledger.simulatedUnits || 0) - (pd.simulatedUnits || 0));
    const parts = pd.parts || [{ charityId: pd.charityId, amount: pd.amount }]; // v0.1 had one charity
    const date = new Date().toISOString();
    for (const p of parts) {
      ledger.donations.push({ date, charityId: p.charityId, charityName: charityById(p.charityId, config).name, amount: p.amount, reference: pd.reference });
    }
    ledger.pendingDonation = null;
    ledger.notified = false;
    return { pd, parts };
  });
  if (config.mode === 'rotate') updateConfig((c) => { c.rotationIndex = ((c.rotationIndex || 0) + 1) % c.favorites.length; });
  const s = snapshot();
  title('Thank you');
  out(`Recorded **${money(result.pd.amount)}**. Given so far: **${money(s.donated)}** in ${s.donations.length} transfer${s.donations.length > 1 ? 's' : ''}.`);
  out(`${s.mode === 'rotate' && s.favorites.length > 1 ? `Next donation goes to **${s.charity.name}** · ` : ''}balance ${money(s.amount)} of ${money(s.threshold)}.\n`);
  out(table(['Recipient', 'IBAN', 'Amount'], result.parts.map((p) => {
    const c = charityById(p.charityId, config);
    return [c.holder, formatIban(c.iban), money(p.amount)];
  }), 'llr'));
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
  const add = args.eur !== undefined ? (Number(String(args.eur).replace(',', '.')) / config.rate) * 1e6 : Number(args.units || 0);
  if (!(add > 0)) fail('Use `--eur 5` or `--units 50000000`.');
  updateLedger((ledger) => { ledger.simulatedUnits = (ledger.simulatedUnits || 0) + add; ledger.notified = false; });
  title('Demo balance added');
  out(`Added ${compact(add)} simulated token-units (demo only).\n`);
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
      emit(`attention: sent the ${money(s.pendingDonation.amount)} transfer? /attention:done records it, /attention:donate cancel drops it.`);
      return;
    }
    const remind = updateLedger((l) => {
      if (!s.due || l.lastReminderDay === today()) return false;
      l.lastReminderDay = today();
      l.notified = true;
      return true;
    });
    if (remind) emit(`attention: ${money(s.amount)} is ready for ${s.mode === 'split' ? 'your favorites' : s.charity.name}. /attention:donate when you have a minute.`);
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
      l.notified = true;
      l.lastReminderDay = today();
      return true;
    });
    if (notify) emit(`attention: your tree bears fruit, ${money(s.amount)} for ${s.mode === 'split' ? 'your favorites' : s.charity.name}. /attention:donate gives it with one QR scan.`);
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
