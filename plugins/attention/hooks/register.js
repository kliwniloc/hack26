// The attention panel: a Claude Code mod (function hooks module).
//
// Four panes, each its own tab in the app (the desktop side panel, the
// terminal's pane frame): Status (tree, balance, last 14 days, Donate / Done),
// Impact (stats, a donut per organization, columns per month), History (given
// over time, every transfer, CSV export) and Settings (giving, display,
// favorites). `/attention:panel` and `/attention:status` open Status, which
// stays quiet (just Donate); `/attention:impact`, `:history` and `:config` open
// theirs (see the command.run hooks at the end).
// The desktop app (and VS Code) draw `Svg`: charts and, while a transfer is
// open, the QR codes inline. The terminal draws green bars and the tree as a
// Raster. See https://code.claude.com/docs/en/plugins/mods/reference.
//
// The module runs in Claude Code's own sandbox (no Node): it reads the
// plugin's state files through `$.fs` and runs the CLI through
// `$.process.run`, so all bookkeeping stays in scripts/attention.mjs.
//
// Needs Claude Code 2.1.287 or later. Older versions ignore this module and
// keep running the command hooks in hooks.json.

import { SPRITES, stageFor, toSvg } from '../scripts/lib/tree.mjs';

/** One pane per view; the app shows each as a tab titled as here. */
const PANES = {
  status: { id: 'attention', title: 'Status' },
  impact: { id: 'attention-impact', title: 'Impact' },
  history: { id: 'attention-history', title: 'History' },
  settings: { id: 'attention-settings', title: 'Settings' },
};
const POLL_MS = 3000;

// Same colors as the status line tree (scripts/lib/tree.mjs).
const COLORS = { g: 0x66bb6a, G: 0x2e7d32, b: 0x8d6246, f: 0xef5350, s: 0x6d4c41 };
const OTHER = 0x969696;
const DEFAULT_COLOR = 0x01000000;

// Module state. A hot reload resets it, which is fine: all real state lives
// in the plugin's files.
const messages = {}; // the last result line per view
const messageTimers = {}; // clears it after MESSAGE_MS
const MESSAGE_MS = 6000;
let isBusy = false;
let poll = null;
let lastStamp = '';
const openViews = new Set(); // polling runs while any pane is open

const money = (v) => `€${(Number(v) || 0).toFixed(2)}`;

/** Where attention keeps its files; mirrors scripts/lib/paths.mjs. */
async function configDir($) {
  const override = await $.env.get('ATTENTION_HOME');
  if (override) return override;
  const { sysname } = await $.session.machine();
  if (/windows/i.test(sysname)) {
    const appData = await $.env.get('APPDATA');
    const profile = await $.env.get('USERPROFILE');
    return `${appData || `${profile}\\AppData\\Roaming`}\\attention`;
  }
  const xdg = await $.env.get('XDG_CONFIG_HOME');
  const home = await $.env.get('HOME');
  return `${xdg || `${home}/.config`}/attention`;
}

async function readJson($, path) {
  try {
    return JSON.parse(await $.fs.read(path));
  } catch {
    return null;
  }
}

async function loadState($) {
  const dir = await configDir($);
  const summary = await readJson($, `${dir}/summary.json`);
  const ledger = await readJson($, `${dir}/ledger.json`);
  const totals = new Map();
  const perMonth = new Map();
  for (const d of ledger?.donations || []) {
    const name = d.charityName || d.charityId;
    totals.set(name, (totals.get(name) || 0) + (Number(d.amount) || 0));
    const when = new Date(d.date);
    if (!Number.isNaN(when.getTime())) {
      const key = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}`;
      perMonth.set(key, (perMonth.get(key) || 0) + (Number(d.amount) || 0));
    }
  }
  const given = [...totals].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);
  const pending = ledger?.pendingDonation || null;
  const qr = pending ? await readJson($, `${dir}/qr.json`) : null;
  const config = await readJson($, `${dir}/config.json`);
  const builtIn = await readJson($, `${$.plugin.root}/data/charities.json`);
  const manifest = await readJson($, `${$.plugin.root}/.claude-plugin/plugin.json`);
  const site = config?.site || manifest?.homepage || '';
  const catalog = builtIn?.charities || [];
  const history = [...(ledger?.donations || [])].sort((x, y) => String(y.date).localeCompare(String(x.date)));
  // The last 14 local days in euros, as /attention:status shows them.
  const rate = Number(config?.rate) || 0;
  const days = Array.from({ length: 14 }, (_, i) => localDay(Date.now() - (13 - i) * 864e5));
  const daily = days.map((d) => ((Number(ledger?.daily?.[d]) || 0) / 1e6) * rate);
  return { dir, site, summary, config, catalog, pending, given, history, daily, days, months: lastMonths(perMonth), qr: qr?.reference === pending?.reference ? qr : null };
}

function localDay(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The last six months up to now (none without donations); `since` marks those from the first donation on. */
function lastMonths(perMonth) {
  if (!perMonth.size) return [];
  const first = [...perMonth.keys()].sort()[0];
  const now = new Date();
  const out = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ label: d.toLocaleString('en-US', { month: 'short' }), amount: perMonth.get(key) || 0, since: key >= first });
  }
  return out;
}

// ---------- SVG charts (desktop, VS Code) ----------
// Drawn as an image, so colors are fixed: a mid grey reads on light and dark.
const INK = '#8a8a8a';
const LEAF = '#66bb6a';
const TRACK = 'rgba(138,138,138,0.18)';
const xml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const font = (size = 12) => `font-family="-apple-system,system-ui,sans-serif" font-size="${size}"`;

// Charts are laid out on a 420-wide grid and drawn with no `width`, so the
// surface scales them to the pane (the markup asks for more than any pane).
const GRID = 420;
const svgOpen = (h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID} ${h}" width="4000" height="${Math.round((4000 * h) / GRID)}">`;

/**
 * A column per day for the last 14 days: a header line (title left, today and
 * the peak right), the columns, and the day of the month under each.
 */
function sparkSvg(values, days, { today = 0 } = {}) {
  const max = Math.max(0, ...values);
  const top = 26; // header, then headroom for the tallest column
  const chartH = 40;
  const base = top + chartH;
  const height = base + 18;
  const slot = GRID / values.length;
  const cols = values.map((v, i) => {
    const h = max > 0 && v > 0 ? Math.max(2, Math.round((v / max) * chartH)) : 1;
    const isToday = i === values.length - 1;
    const day = Number(String(days[i]).slice(8, 10));
    return `<rect x="${i * slot + 2}" y="${base - h}" width="${slot - 4}" height="${h}" rx="2" fill="${v > 0 ? LEAF : TRACK}"/>`
      + `<text x="${i * slot + slot / 2}" y="${height - 3}" fill="${INK}" ${font(10)}${isToday ? ' font-weight="700"' : ''} text-anchor="middle">${day}</text>`;
  }).join('');
  const header = `<text x="2" y="13" fill="${INK}" ${font(12)} font-weight="600">Last 14 days</text>`
    + `<text x="${GRID - 2}" y="13" fill="${INK}" ${font(12)} text-anchor="end">${xml(`today ${money(today)} · peak ${money(max)}`)}</text>`;
  return `${svgOpen(height)}${header}${cols}</svg>`;
}

const SPARK = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
const sparkText = (values) => {
  const max = Math.max(0, ...values);
  return values.map((v) => (max > 0 && v > 0 ? SPARK[Math.min(7, Math.round((v / max) * 7))] : ' ')).join('');
};

/** Columns per month, the amount above each and the month below. */
function columnsSvg(months, width = GRID) {
  const max = Math.max(0.01, ...months.map((m) => m.amount));
  const chartH = 70;
  const slot = width / Math.max(1, months.length);
  const colW = Math.min(36, slot - 10);
  const cols = months.map((m, i) => {
    const h = m.amount > 0 ? Math.max(3, Math.round((m.amount / max) * chartH)) : 0;
    const x = i * slot + (slot - colW) / 2;
    const cx = i * slot + slot / 2;
    return (h ? `<rect x="${x}" y="${16 + chartH - h}" width="${colW}" height="${h}" rx="3" fill="${LEAF}"/>` : `<rect x="${x}" y="${16 + chartH - 1}" width="${colW}" height="1" fill="${TRACK}"/>`)
      + (m.amount > 0 ? `<text x="${cx}" y="${12 + chartH - h}" fill="${INK}" ${font(11)} text-anchor="middle">${xml(money(m.amount).replace(/\.00$/, ''))}</text>` : '')
      + `<text x="${cx}" y="${16 + chartH + 16}" fill="${INK}" ${font()} text-anchor="middle">${xml(m.label)}</text>`;
  }).join('');
  const height = 16 + chartH + 22;
  return `${svgOpen(height)}${cols}</svg>`;
}

// The donut uses the website's giving-mix colors (web/src/GivingConfigurator.svelte),
// so a mix looks the same on the site and in the panel.
const PALETTE = ['#bce88b', '#85c9ab', '#e9c881', '#a1cfa1', '#88c6ce', '#dfaa94', '#ccd789', '#bdb4e0'];

/** Big figures with a small label under each, side by side. */
function statsSvg(items) {
  const slot = GRID / items.length;
  const cells = items.map((it, i) => `<text x="${i * slot}" y="24" fill="${LEAF}" ${font(22)} font-weight="600">${xml(it.value)}</text>`
    + `<text x="${i * slot}" y="44" fill="${INK}" ${font(12)}>${xml(it.label)}</text>`).join('');
  return `${svgOpen(52)}${cells}</svg>`;
}

/** A donut of each organization's share, the total inside, a legend beside it. */
function donutSvg(items) {
  const total = items.reduce((s, i) => s + i.amount, 0) || 1;
  const rowH = 24;
  const height = Math.max(124, items.length * rowH + 16);
  const cx = 62;
  const cy = height / 2;
  const r = 46;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const arcs = items.map((it, i) => {
    const len = (it.amount / total) * c;
    const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${PALETTE[i % PALETTE.length]}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
    offset += len;
    return arc;
  }).join('');
  const top = cy - (items.length * rowH) / 2;
  const legend = items.map((it, i) => {
    const y = top + i * rowH;
    return `<rect x="140" y="${y + 5}" width="10" height="10" rx="2" fill="${PALETTE[i % PALETTE.length]}"/>`
      + `<text x="158" y="${y + 14}" fill="${INK}" ${font(12)}>${xml(it.name)}</text>`
      + `<text x="${GRID}" y="${y + 14}" fill="${INK}" ${font(12)} text-anchor="end">${xml(`${money(it.amount)} · ${Math.round((it.amount / total) * 100)}%`)}</text>`;
  }).join('');
  return `${svgOpen(height)}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${TRACK}" stroke-width="18"/>${arcs}`
    + `<text x="${cx}" y="${cy + 5}" fill="${INK}" ${font(13)} font-weight="600" text-anchor="middle">${xml(money(total).replace(/\.00$/, ''))}</text>${legend}</svg>`;
}

/** Given over time: a step line from the first transfer to today, a dot per transfer. */
function cumulativeSvg(transfers) {
  const sorted = [...transfers].map((d) => ({ t: Date.parse(d.date) || 0, amount: Number(d.amount) || 0 })).sort((a, b) => a.t - b.t);
  const height = 120;
  const top = 18;
  const base = 96;
  const start = new Date(sorted[0].t);
  const t0 = new Date(start.getFullYear(), start.getMonth(), 1).getTime();
  const t1 = Math.max(Date.now(), sorted.at(-1).t + 864e5);
  const total = sorted.reduce((s, d) => s + d.amount, 0) || 1;
  const x = (t) => ((t - t0) / (t1 - t0)) * GRID;
  const y = (v) => base - (v / total) * (base - top);
  let sum = 0;
  let line = `M0 ${base}`;
  const dots = [];
  for (const d of sorted) {
    line += ` H${x(d.t).toFixed(1)}`;
    sum += d.amount;
    line += ` V${y(sum).toFixed(1)}`;
    dots.push(`<circle cx="${x(d.t).toFixed(1)}" cy="${y(sum).toFixed(1)}" r="3" fill="${LEAF}"/>`);
  }
  line += ` H${GRID}`;
  const area = `${line} V${base} Z`;
  const day = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric' });
  return `${svgOpen(height)}<path d="${area}" fill="${LEAF}" fill-opacity="0.18"/>`
    + `<path d="${line}" fill="none" stroke="${LEAF}" stroke-width="2" stroke-linejoin="round"/>${dots.join('')}`
    + `<line x1="0" y1="${base}" x2="${GRID}" y2="${base}" stroke="${TRACK}" stroke-width="1"/>`
    + `<text x="0" y="12" fill="${INK}" ${font(11)}>${xml(money(total))}</text>`
    + `<text x="0" y="${base + 18}" fill="${INK}" ${font(11)}>${xml(day(t0))}</text>`
    + `<text x="${GRID}" y="${base + 18}" fill="${INK}" ${font(11)} text-anchor="end">today</text></svg>`;
}

/** A changed stamp means the files changed and the pane should redraw. */
async function stamp($) {
  const dir = await configDir($);
  const parts = [];
  for (const name of ['summary.json', 'ledger.json']) {
    try {
      const { mtimeMs, size } = await $.fs.stat(`${dir}/${name}`);
      parts.push(`${mtimeMs}:${size}`);
    } catch {
      parts.push('-');
    }
  }
  return parts.join('|');
}

function startPolling($) {
  if (poll) return;
  poll = $.clock.every(POLL_MS, async () => {
    const now = await stamp($);
    if (now !== lastStamp) {
      lastStamp = now;
      $.ui.invalidate('ui.render');
    }
  });
}

function stopPolling() {
  poll?.cancel();
  poll = null;
}

/** Opens one view's pane. The person asked for it, so it may take the keys. */
async function openPanel($, which, { focus = true } = {}) {
  if (!openViews.size) lastStamp = await stamp($);
  openViews.add(which);
  startPolling($);
  return $.ui.open({ id: PANES[which].id, title: PANES[which].title, ...(focus ? { focus: true } : {}), closeOnEscape: true });
}

const redraw = ($) => $.ui.invalidate('ui.render');

/** Runs one CLI subcommand and turns its Markdown output into one short line. */
async function runCli($, which, args, success) {
  if (isBusy) return;
  isBusy = true;
  let message = 'Working...';
  messages[which] = message;
  $.ui.invalidate('ui.render');
  try {
    const cli = `${$.plugin.root}/scripts/attention.mjs`;
    const { exitCode, stdout, stderr } = await $.process.run(['node', cli, ...args], { timeoutMs: 60000 });
    const problem = stdout.match(/\*\*attention:\*\*\s*(.+)/);
    if (problem) message = problem[1].replace(/`/g, '').trim();
    else if (exitCode !== 0) message = `Failed: ${(stderr || stdout).trim().split('\n')[0] || `exit code ${exitCode}`}`;
    else message = typeof success === 'function' ? success(stdout) : success;
  } catch (err) {
    message = `Could not run node: ${err?.message || err}`;
  } finally {
    messages[which] = message;
    isBusy = false;
    // A result line is a moment's news: it goes away by itself.
    try {
      messageTimers[which]?.cancel();
      messageTimers[which] = $.clock.after(MESSAGE_MS, () => {
        messages[which] = '';
        $.ui.invalidate('ui.render');
      });
    } catch { /* no clock: the line stays until the next one */ }
    lastStamp = await stamp($);
    $.ui.invalidate('ui.render');
  }
}

function toBase64(bytes) {
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

/** The tree sprite as terminal cells: each pixel 2 columns x 1 row. */
function treeCells(stage) {
  const sprite = SPRITES[stage] || SPRITES.seed;
  const words = [];
  for (const row of sprite) {
    for (const p of row) {
      const color = p === '.' ? DEFAULT_COLOR : COLORS[p] ?? OTHER;
      words.push(0x20, DEFAULT_COLOR, color, 0x20, DEFAULT_COLOR, color);
    }
  }
  return { columns: sprite[0].length * 2, rows: sprite.length, cells: toBase64(new Uint8Array(Uint32Array.from(words).buffer)) };
}

/** Whether this surface draws `Svg` (the terminal lists it but draws nothing). */
const drawsSvg = (e, els) => e.surface !== 'terminal' && Boolean(els.Svg);

function treeView(e, els, stage, alt) {
  const { Svg, Raster, Text } = els;
  if (drawsSvg(e, els)) return h(Svg, { source: toSvg(stage, { size: 84, label: alt }), alt, width: 84 });
  if (Raster) return h(Raster, { key: 'tree', ...treeCells(stage) });
  return h(Text, { dimColor: true }, alt);
}

/** Whole shares for `weights`, adding up to `total` (largest remainder; as the website's giving.js). */
function apportion(total, weights) {
  if (!weights.length) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const divisor = sum || weights.length;
  const rows = weights.map((w) => ({ amount: Math.floor((total * (sum ? w : 1)) / divisor), remainder: (total * (sum ? w : 1)) % divisor }));
  const leftover = total - rows.reduce((a, r) => a + r.amount, 0);
  [...rows].sort((a, b) => b.remainder - a.remainder).slice(0, leftover).forEach((r) => { r.amount += 1; });
  return rows.map((r) => r.amount);
}

/** Set one share; the others take the rest in proportion (the website's setShare). */
function setShare(entries, id, percent) {
  const others = entries.filter((e) => e.id !== id);
  const rest = apportion(100 - percent, others.map((e) => e.percent));
  return entries.map((e) => (e.id === id ? { id, percent } : { id: e.id, percent: rest[others.indexOf(e)] }));
}

const mixText = (entries) => entries.map((e) => `${e.id}:${e.percent}`).join(',');

/** Settings: each Select runs `attention.mjs config <key> <value>`. */
function settingsView($, els, config, catalog, isTerminal) {
  const { Box, Text, Select } = els;
  const withCurrent = (options, value, label) => (options.some((o) => o.value === value) ? options : [...options, { value, label }]);
  const rate = config.rateLabel === 'custom' ? String(config.rate) : config.rateLabel || 'standard';
  const bucket = String(config.bucket ?? 10);
  const giving = [
    { key: 'rate', label: 'Rate', value: rate, options: withCurrent([
      { value: 'light', label: 'Light · €0.025 per 1M' },
      { value: 'standard', label: 'Standard · €0.05 per 1M' },
      { value: 'generous', label: 'Generous · €0.10 per 1M' },
      { value: 'committed', label: 'Committed · €0.25 per 1M' },
    ], rate, `Custom · €${String(config.rate)} per 1M`) },
    { key: 'bucket', label: 'Bucket', value: bucket, options: withCurrent(
      ['5', '10', '20', '50'].map((v) => ({ value: v, label: money(v) })), bucket, money(bucket)) },
  ];
  // The mix: one target share per favorite. Changing one rebalances the
  // others in proportion, as the website's giving mix does.
  const mix = config.mix || {};
  const names = Object.fromEntries(catalog.map((c) => [c.id, c.name]));
  const shares = (config.favorites || []).length > 1 ? (config.favorites || []).map((id) => {
    const value = String(mix[id] ?? 0);
    const options = Array.from({ length: 21 }, (_, i) => String(i * 5));
    return {
      key: `mix-${id}`,
      label: names[id] || id,
      value,
      options: withCurrent(options.map((v) => ({ value: v, label: `${v}%` })), value, `${value}%`),
      run: (picked) => ['config', 'mix', mixText(setShare(config.favorites.map((x) => ({ id: x, percent: mix[x] ?? 0 })), id, Number(picked)))],
    };
  }) : [];
  const display = [
    { key: 'statusline', label: 'Status line', value: config.statuslineStyle || 'tree', options: [
      { value: 'tree', label: 'Tree · three rows' },
      { value: 'compact', label: 'Compact · one row' },
      { value: 'minimal', label: 'Minimal · no tree' },
    ] },
  ];
  const select = (f) => h(Select, {
    key: f.key,
    ...(isTerminal ? { label: f.label } : {}),
    value: f.value,
    options: f.options,
    onSelect: (value) => runCli($, 'settings', f.run ? f.run(value) : ['config', f.key, value], `Saved: ${f.label} → ${f.options.find((o) => o.value === value)?.label || value}`),
  });
  // The terminal: the Select draws its label. The desktop app: a label on the
  // left and the dropdown on the right, so the dropdowns line up.
  const field = (f) => (isTerminal ? select(f) : h(Box, { key: `row-${f.key}`, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 2 },
    h(Text, null, f.label), select(f)));
  const group = (title, fields) => h(Box, { flexDirection: 'column', gap: isTerminal ? 0 : 1 },
    h(Text, { bold: true }, title), ...fields.map(field));
  return h(Box, { flexDirection: 'column', gap: 1 },
    group('Giving', giving),
    shares.length ? group('Mix', shares) : null,
    group('Display', display),
    favoritesView($, els, config, catalog, isTerminal));
}

/** One button per charity: ★ a favorite, ☆ not; a press adds or removes it. */
function favoritesView($, els, config, catalog, isTerminal) {
  const { Box, Text, Button } = els;
  const favorites = new Set(config.favorites || []);
  const chips = catalog.map((c) => {
    const isFavorite = favorites.has(c.id);
    return h(Button, {
      key: `fav-${c.id}`,
      label: `${isFavorite ? '★' : '☆'} ${c.name}`,
      ...(isTerminal ? { plain: true, dimColor: !isFavorite } : { variant: isFavorite ? 'primary' : 'secondary' }),
      onPress: () => runCli($, 'settings', ['favorites', isFavorite ? 'remove' : 'add', c.id], `${isFavorite ? 'Removed' : 'Added'} ${c.name}.`),
    });
  });
  return h(Box, { flexDirection: 'column', gap: isTerminal ? 0 : 1 },
    h(Text, { bold: true }, 'Favorites'),
    // A row of chips on the desktop app, one per line in the terminal.
    isTerminal ? h(Box, { flexDirection: 'column' }, ...chips) : h(Box, { flexDirection: 'row', gap: 1, flexWrap: 'wrap' }, ...chips),
    h(Text, { dimColor: true }, 'A new favorite gets an equal share; the others shrink in proportion.'));
}

/** A desktop row: label on the left, amount right-aligned, no grid. */
function amountRow(els, key, left, amount, note) {
  const { Box, Text } = els;
  return h(Box, { key, flexDirection: 'row', justifyContent: 'space-between', gap: 2 },
    h(Box, { flexDirection: 'row', gap: 1 }, note ? h(Text, { dimColor: true }, note) : null, h(Text, null, left)),
    h(Text, null, amount));
}

const shortDay = (iso) => new Date(Date.parse(iso) || 0).toLocaleString('en-US', { month: 'short', day: 'numeric' });

function historyView($, els, history, { total: showTotal = true, aligned = false } = {}) {
  const { Box, Text } = els;
  if (!history.length) return h(Text, { dimColor: true }, 'No transfers yet. Donate when your tree bears fruit.');
  if (aligned) {
    return h(Box, { flexDirection: 'column' },
      ...history.map((d, i) => amountRow(els, `tx-${i}`, d.charityName || d.charityId, money(d.amount), shortDay(d.date))));
  }
  const rows = history.slice(0, 12);
  const width = Math.max(...rows.map((d) => money(d.amount).length));
  const total = history.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  return h(Box, { flexDirection: 'column' },
    showTotal ? h(Text, { bold: true }, `${money(total)} in ${history.length} transfer${history.length === 1 ? '' : 's'}`) : null,
    ...rows.map((d, i) => h(Text, { key: `row-${i}` }, `${localDay(Date.parse(d.date) || 0)}  ${money(d.amount).padStart(width)}  ${d.charityName || d.charityId}`)),
    history.length > rows.length ? h(Text, { dimColor: true }, `and ${history.length - rows.length} older`) : null);
}

function render($, e, state, which) {
  const els = $.ui.resolve(e);
  const { Box, Text, Button, Markdown, Progress } = els;
  const Svg = drawsSvg(e, els) ? els.Svg : null;
  const { summary, config, catalog, pending, given, history, daily, days, site, months, qr } = state;

  if (!summary?.configured) {
    return h(Box, { flexDirection: 'column' },
      h(Text, { bold: true }, 'No tree planted yet.'),
      h(Text, { dimColor: true }, 'Run /attention:setup to start counting.'));
  }

  const progress = Math.max(0, Math.min(1, Number(summary.progress) || 0));
  const stage = stageFor(progress, { due: summary.due });
  const alt = `Tree at ${Math.round(progress * 100)} percent of the next donation`;

  // The desktop widget is a glance: clicks may not reach it.
  if (e.props?.placement === 'widget') {
    return h(Box, { flexDirection: 'row', gap: 1 },
      treeView(e, els, stage, alt),
      h(Box, { flexDirection: 'column' },
        h(Text, { bold: true }, `${money(summary.amount)} / ${money(summary.threshold)}`),
        h(Text, { dimColor: true }, pending ? 'Transfer open' : summary.due ? 'Ready to donate' : `${Math.round(progress * 100)}%`)));
  }

  // The terminal: `plain` draws the key (`e: Export CSV`), and a Close button
  // helps there. The desktop app draws a plain Button as bare text, shows a
  // key glyph on any hotkey and has its own close mark: native buttons, no
  // keys, no Close.
  const button = ({ hotkey, ...props }) => h(Button, Svg ? props : { plain: true, ...(hotkey ? { hotkey } : {}), ...props });
  const closeButton = () => (Svg ? null : button({ key: 'close', label: 'Close', hotkey: 'x', role: 'dismiss', onPress: () => $.ui.close({ id: PANES[which].id }) }));
  const row = (...items) => h(Box, { flexDirection: 'row', gap: 2, flexWrap: 'wrap' }, ...items.filter(Boolean));
  const totalGiven = given.reduce((s, g) => s + g.amount, 0);

  let body;
  let actions = [];
  if (which === 'settings') {
    body = config ? settingsView($, els, config, catalog || [], !Svg) : h(Text, { dimColor: true }, 'Run /attention:setup first.');
  } else if (which === 'history') {
    body = Svg && history.length
      ? h(Box, { flexDirection: 'column', gap: 1 },
        h(Text, { bold: true }, `${money(totalGiven)} in ${history.length} transfer${history.length === 1 ? '' : 's'}`),
        h(Svg, { source: cumulativeSvg(history), alt: `Given over time: ${money(totalGiven)} since ${shortDay(history.at(-1).date)}` }),
        historyView($, els, history.slice(0, 20), { total: false, aligned: true }))
      : historyView($, els, history);
    if (history.length) {
      actions = [button({
        key: 'export',
        label: 'Export CSV',
        hotkey: 'e',
        onPress: () => runCli($, 'history', ['history', 'export'], (out) => `Saved: ${(out.match(/`([^`]+\.csv)`/) || [])[1] || 'donations.csv'}`),
      })];
    }
  } else if (which === 'impact') {
    const thisYear = String(new Date().getFullYear());
    const yearTotal = history.filter((d) => String(d.date).startsWith(thisYear)).reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const stats = [
      { value: money(totalGiven), label: 'given so far' },
      { value: String(history.length), label: history.length === 1 ? 'transfer' : 'transfers' },
      { value: money(summary.amount), label: 'waiting' },
    ];
    if (!given.length) {
      body = h(Text, { dimColor: true }, 'Nothing given yet. Your first donation shows up here.');
    } else if (Svg) {
      body = h(Box, { flexDirection: 'column', gap: 1 },
        h(Svg, { source: statsSvg(stats), alt: stats.map((x) => `${x.value} ${x.label}`).join(', ') }),
        h(Text, { dimColor: true }, 'By organization'),
        h(Svg, { source: donutSvg(given.slice(0, 7)), alt: `Given per organization: ${given.map((g) => `${g.name} ${money(g.amount)}`).join(', ')}` }),
        months.length ? h(Text, { dimColor: true }, `By month · ${money(yearTotal)} in ${thisYear}`) : null,
        months.length ? h(Svg, { source: columnsSvg(months), alt: `Given per month: ${months.map((m) => `${m.label} ${money(m.amount)}`).join(', ')}` }) : null);
    } else {
      // The terminal: green bars, drawn like the balance bar.
      const bars = (items) => {
        const max = Math.max(0.01, ...items.map((i) => i.amount));
        return items.map((i) => h(Progress, { key: i.name, label: i.name, value: i.amount / max, valueText: money(i.amount), color: LEAF }));
      };
      const shownMonths = months.filter((m) => m.since);
      body = h(Box, { flexDirection: 'column', gap: 1 },
        h(Text, { bold: true }, stats.map((x) => `${x.value} ${x.label}`).join(' · ')),
        h(Box, { flexDirection: 'column' }, h(Text, { dimColor: true }, 'By organization'), ...bars(given.slice(0, 5)),
          given.length > 5 ? h(Text, { dimColor: true }, `and ${given.length - 5} more`) : null),
        shownMonths.length ? h(Box, { flexDirection: 'column' }, h(Text, { dimColor: true }, `By month · ${money(yearTotal)} in ${thisYear}`), ...bars(shownMonths.map((m) => ({ name: m.label, amount: m.amount })))) : null);
    }
  } else {
    const statusState = pending
      ? `Waiting for your transfer of ${money(pending.amount)}`
      : summary.due ? 'Ready to donate' : summary.paused ? 'Paused' : 'Growing';
    const peak = Math.max(0, ...daily);
    body = h(Box, { flexDirection: 'column', gap: 1 },
      h(Box, { flexDirection: 'row', gap: 2 },
        treeView(e, els, stage, alt),
        h(Box, { flexDirection: 'column', flexGrow: 1 },
          h(Text, { bold: true }, `${money(summary.amount)} of ${money(summary.threshold)}`),
          h(Progress, { label: 'Next donation', value: progress, valueText: `${Math.round(progress * 100)}%`, color: LEAF }),
          h(Text, { dimColor: true }, `${statusState} · next: ${summary.charityName || summary.charity || 'your charity'}`))),
      Svg
        ? h(Box, { flexDirection: 'column', marginTop: 1 },
          h(Svg, { source: sparkSvg(daily, days, { today: summary.today }), alt: `Last 14 days: ${daily.map((v, i) => `${shortDay(`${days[i]}T12:00:00`)} ${money(v)}`).join(', ')}` }))
        : h(Text, { dimColor: true }, `14 days ${sparkText(daily)}  peak ${money(peak)} · today +${money(summary.today)}`),
      // Desktop: the codes inline (a file link would draw as plain text there).
      pending && qr && Svg ? h(Box, { flexDirection: 'row', gap: 2, flexWrap: 'wrap' },
        ...qr.parts.map((part, i) => h(Box, { key: `qr-${i}`, flexDirection: 'column' },
          h(Svg, { source: part.svg, alt: `GiroCode for ${money(part.amount)} to ${part.holder}`, width: 168 }),
          h(Text, { bold: true }, `${money(part.amount)} · ${part.name}`),
          h(Text, { dimColor: true }, part.iban)))) : null,
      pending && !(qr && Svg) ? h(Markdown, { text: `[Open the donation page](${donationUrl(site, pending.charityId, pending.amount)})` }) : null);
    // Few actions and no keys: the pane is meant to stay open quietly.
    // Donate; while a transfer is open, Done or Cancel instead.
    actions = pending ? [
      button({ key: 'done', label: 'Done', variant: 'primary', onPress: () => runCli($, 'status', ['done'], 'Thank you. The transfer is recorded.') }),
      button({ key: 'cancel', label: 'Cancel', onPress: () => runCli($, 'status', ['donate', 'cancel'], 'Cancelled. Nothing was recorded; your balance stays.') }),
    ] : [
      Number(summary.amount) >= 0.01 ? button({
        key: 'donate',
        label: 'Donate',
        variant: summary.due ? 'primary' : 'secondary',
        onPress: () => runCli($, 'status', ['donate'], (out) => (/open in your browser|the open page/i.test(out)
          ? 'The QR page is open in your browser. Scan it, then press Done.'
          : 'The QR code is ready: scan it, then press Done.')),
      }) : null,
    ];
  }

  // In the terminal a pane can span the whole window: keep it readable.
  const width = Svg ? undefined : Math.min(e.props?.bodyColumns || 64, 64);
  return h(Box, { flexDirection: 'column', gap: 1, ...(Svg ? { paddingX: 1 } : { width }) },
    body,
    row(...actions, which === 'status' ? null : closeButton()),
    messages[which] ? h(Text, { dimColor: true }, messages[which]) : null,
    // The terminal: the keys only work while the pane holds the keyboard.
    Svg || which === 'status' ? null : h(Text, { dimColor: true }, e.props?.isFocused
      ? 'Tab moves · Enter presses · Esc back to the prompt'
      : 'ctrl+x tab: use the keys above · Esc: back to the prompt'));
}

/** The answer of a command.run hook: opens one view's pane. */
async function openAt($, which) {
  const opened = await openPanel($, which);
  redraw($);
  // Claude Code puts the plugin's name before this line.
  return { text: opened.isPlaced ? `${PANES[which].title} opened. Close it with x or Esc.` : 'The pane opens as soon as there is room for it.' };
}

/** Forget a closed pane; stop polling when none is left. */
function closed(which, next, e) {
  openViews.delete(which);
  messages[which] = '';
  messageTimers[which]?.cancel();
  if (!openViews.size) stopPolling();
  return next(e);
}

/** The website's donation page for one transfer (it shows the same QR code). */
function donationUrl(site, id, amount) {
  return `${site}donate/${encodeURIComponent(id)}/?amount=${(Number(amount) || 0).toFixed(2)}`;
}

/** @type {import('claude-code').Register} */
export const register = (on) => {
  // These are the plugin's own Markdown commands (commands/*.md). A mod can't
  // register a name with a colon, so it answers them instead: without
  // arguments each opens its pane. With arguments (`config rate generous`,
  // `history export`, `status text`) and without mod support, the Markdown
  // command runs and answers in the chat as before. One literal hook per
  // command, so `claude plugin validate` can list each.
  const hasArgs = (e) => String(e.args || '').trim() !== '';
  on('command.run', { command: 'attention:panel' }, async ($) => openAt($, 'status'));
  on('command.run', { command: 'attention:status' }, async ($, e, next) => (hasArgs(e) ? next(e) : openAt($, 'status')));
  on('command.run', { command: 'attention:impact' }, async ($, e, next) => (hasArgs(e) ? next(e) : openAt($, 'impact')));
  on('command.run', { command: 'attention:history' }, async ($, e, next) => (hasArgs(e) ? next(e) : openAt($, 'history')));
  on('command.run', { command: 'attention:config' }, async ($, e, next) => (hasArgs(e) ? next(e) : openAt($, 'settings')));

  on('ui.render', { component: 'Pane', requestId: 'attention' }, async ($, e) => render($, e, await loadState($), 'status'));
  on('ui.render', { component: 'Pane', requestId: 'attention-impact' }, async ($, e) => render($, e, await loadState($), 'impact'));
  on('ui.render', { component: 'Pane', requestId: 'attention-history' }, async ($, e) => render($, e, await loadState($), 'history'));
  on('ui.render', { component: 'Pane', requestId: 'attention-settings' }, async ($, e) => render($, e, await loadState($), 'settings'));

  // Never keeps a pane open: it only stops the file polling with the last one.
  on('ui.close', { id: 'attention' }, async ($, e, next) => closed('status', next, e)).catch(($, e, next) => next(e));
  on('ui.close', { id: 'attention-impact' }, async ($, e, next) => closed('impact', next, e)).catch(($, e, next) => next(e));
  on('ui.close', { id: 'attention-history' }, async ($, e, next) => closed('history', next, e)).catch(($, e, next) => next(e));
  on('ui.close', { id: 'attention-settings' }, async ($, e, next) => closed('settings', next, e)).catch(($, e, next) => next(e));

  // The Stop hook updates summary.json after each turn; redraw then.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e);
    if (poll) $.ui.invalidate('ui.render');
    return result;
  });
};
