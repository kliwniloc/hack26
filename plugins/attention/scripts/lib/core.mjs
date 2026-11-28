// Config, ledger and the numbers everything else shows.
//
// The giving model (shared with the website):
//   - Usage is counted in weighted tokens: input x1, cache write x1.25,
//     cache read x0.1, output x5 (see usage.mjs).
//   - A rate in EUR per 1M weighted tokens turns them into a balance.
//   - The balance fills buckets of a fixed size. Each bucket goes to one
//     charity, chosen when the bucket starts: the favorite whose given amount
//     is furthest below its target share of the mix (largest euro gap).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson, withLock } from './store.mjs';
import { FIELDS, emptyTokens, ingestFiles, listTranscripts, localDay, pruneSeen, units } from './usage.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const PLUGIN_ROOT = path.resolve(here, '..', '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
export const VERSION = MANIFEST.version;
/** The website with the donation pages; `/attention:config site <url>` overrides it. */
export const DEFAULT_SITE = MANIFEST.homepage;

/** EUR per 1 million weighted tokens. */
export const RATE_PRESETS = {
  light: 0.025,
  standard: 0.05,
  generous: 0.1,
  committed: 0.25,
};
export const DEFAULT_RATE = 'standard';
export const BUCKET_PRESETS = [5, 10, 20, 50];
export const DEFAULT_BUCKET = 10;
export const STATUSLINE_STYLES = ['tree', 'compact', 'minimal'];
export const CONFIG_VERSION = 3;

const DEFAULT_LEDGER = {
  counted: emptyTokens(), // tokens counted since the counting start
  pausedTokens: emptyTokens(), // tokens seen while paused (not counted)
  simulatedUnits: 0, // demo weighted tokens added with `simulate`
  paidUnits: 0, // weighted tokens already given (confirmed donations)
  daily: {}, // local YYYY-MM-DD -> weighted tokens of the messages sent that day
  donations: [], // confirmed donations, one entry per transfer
  pendingDonation: null, // QR shown, not yet confirmed
  notified: false, // bucket-full notice shown for the current bucket
  lastReminderDay: null,
  onboardingShown: false,
};

export const today = () => localDay();

/** The config, or null. Data from before the bucket model (version < 3) is not used. */
export function loadConfig() {
  const c = readJson('config.json', null);
  if (!c || c.version !== CONFIG_VERSION) return null;
  c.exclude ||= [];
  c.paused ??= false;
  c.statuslineStyle ||= 'tree';
  return c;
}
export const saveConfig = (c) => writeJson('config.json', c);
export function loadLedger() {
  const l = readJson('ledger.json', null);
  if (!l || !('paidUnits' in l)) return structuredClone(DEFAULT_LEDGER);
  return { ...structuredClone(DEFAULT_LEDGER), ...l };
}
export const saveLedger = (l) => writeJson('ledger.json', l);

// ---------- charities (the catalog the website serves too) ----------

let catalogCache;
export function catalog() {
  catalogCache ||= JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'data', 'charities.json'), 'utf8'));
  return catalogCache;
}
export const loadCharities = () => catalog().charities;
export const causeOf = (c) => catalog().causes?.[c.cause] || '';
export const shortName = (c) => c.shortName || c.name;

export function charityById(id) {
  const c = loadCharities().find((x) => x.id === id);
  if (!c) throw new Error(`Unknown charity "${id}".`);
  return c;
}

// ---------- the mix ----------

/** Whole percentages for `weights`, adding up to `total` (largest remainder; as the website's giving.js). */
export function apportion(total, weights) {
  if (!weights.length) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const divisor = sum || weights.length;
  const rows = weights.map((w) => {
    const weighted = total * (sum ? w : 1);
    return { amount: Math.floor(weighted / divisor), remainder: weighted % divisor };
  });
  const leftover = total - rows.reduce((s, r) => s + r.amount, 0);
  [...rows].sort((a, b) => b.remainder - a.remainder).slice(0, leftover).forEach((r) => { r.amount += 1; });
  return rows.map((r) => r.amount);
}

/** Equal shares for the given ids. */
export const equalMix = (ids) => Object.fromEntries(ids.map((id, i) => [id, apportion(100, ids.map(() => 1))[i]]));

/** Add a favorite: it gets an equal share, the others shrink in proportion. */
export function mixWith(mix, id) {
  const ids = Object.keys(mix);
  if (ids.includes(id)) return mix;
  const share = Math.round(100 / (ids.length + 1));
  const rest = apportion(100 - share, ids.map((x) => mix[x]));
  return Object.fromEntries([...ids.map((x, i) => [x, rest[i]]), [id, share]]);
}

/** Remove a favorite: its share goes back to the others in proportion. */
export function mixWithout(mix, id) {
  const ids = Object.keys(mix).filter((x) => x !== id);
  const shares = apportion(100, ids.map((x) => mix[x]));
  return Object.fromEntries(ids.map((x, i) => [x, shares[i]]));
}

/** Parse `msf:50,unicef:30,welthungerhilfe:20` (or `msf,unicef` for equal shares). */
export function parseMix(text) {
  const parts = String(text).split(/[,\s]+/).filter(Boolean);
  if (!parts.length) throw new Error('empty mix');
  if (parts.every((p) => !p.includes(':'))) return equalMix([...new Set(parts)]);
  const mix = {};
  for (const p of parts) {
    const [id, value] = p.split(':');
    const n = Number(value);
    if (!id || !Number.isInteger(n) || n < 0 || n > 100) throw new Error(`"${p}" is not id:percent`);
    mix[id] = n;
  }
  const sum = Object.values(mix).reduce((a, b) => a + b, 0);
  if (sum !== 100) throw new Error(`the shares add up to ${sum}%, not 100%`);
  return mix;
}

/** What each charity got so far, in euros. */
function givenById(donations) {
  const given = {};
  for (const d of donations) given[d.charityId] = (given[d.charityId] || 0) + d.amount;
  return given;
}

/**
 * The charity the next bucket goes to: the favorite with the largest euro gap
 * between its target share of everything given (this bucket included) and
 * what it got. Only donations to current favorites count; ties go to the
 * order of the mix.
 */
export function pickCharity(config, donations, bucket = config.bucket) {
  const ids = config.favorites;
  const given = givenById(donations.filter((d) => ids.includes(d.charityId)));
  const total = ids.reduce((s, id) => s + (given[id] || 0), 0) + bucket;
  let best = ids[0];
  let bestGap = -Infinity;
  for (const id of ids) {
    const gap = ((config.mix[id] || 0) / 100) * total - (given[id] || 0);
    if (gap > bestGap + 1e-9) { best = id; bestGap = gap; }
  }
  return best;
}

/** Keep the current bucket's charity valid after the favorites changed. */
export function settleBucketCharity(config, donations) {
  if (!config.favorites.includes(config.bucketCharity)) config.bucketCharity = pickCharity(config, donations);
}

// ---------- counting ----------

export const balanceUnits = (ledger) => units(ledger.counted) + (ledger.simulatedUnits || 0) - (ledger.paidUnits || 0);
export const amountFor = (u, rate) => Math.max(0, Math.floor((u / 1e6) * rate * 100 + 1e-6) / 100);
export const unitsFor = (eur, rate) => (eur / rate) * 1e6;
export const sinceMs = (config) => Date.parse(config.countingSince);

/** Project folder names look like "-Users-me-code-app"; match patterns the same way. */
export function isExcluded(file, exclude = []) {
  if (!exclude.length) return false;
  const norm = (s) => s.toLowerCase().replace(/[\\/:.\s_]/g, '-');
  const hay = norm(file);
  return exclude.some((p) => p && hay.includes(norm(p)));
}

/** Scan transcripts and add new tokens to the ledger. `files` limits the scan. */
export function scan({ files } = {}) {
  return withLock(() => {
    const config = loadConfig();
    if (!config) return { configured: false };
    const since = sinceMs(config);
    const cursor = readJson('cursor.json', { files: {}, seen: {} });
    const ledger = loadLedger();
    const list = (files || listTranscripts(since)).filter((f) => !isExcluded(f, config.exclude));
    const { delta, byDay, messages } = ingestFiles(list, cursor, since);
    for (const f of FIELDS) (config.paused ? ledger.pausedTokens : ledger.counted)[f] += delta[f];
    if (!config.paused && units(delta) > 0) {
      for (const [d, u] of Object.entries(byDay)) ledger.daily[d] = (ledger.daily[d] || 0) + u;
      const cutoff = localDay(Date.now() - 62 * 864e5);
      for (const d of Object.keys(ledger.daily)) if (d < cutoff) delete ledger.daily[d];
    }
    if (!files) pruneSeen(cursor);
    writeJson('cursor.json', cursor);
    saveLedger(ledger);
    writeSummary(config, ledger);
    return { configured: true, delta, messages };
  });
}

/** Everything the status line, hooks and commands need, computed in one place. */
export function snapshot(config = loadConfig(), ledger = loadLedger()) {
  if (!config) return { configured: false };
  const charity = charityById(config.bucketCharity);
  // Where the bucket after this one goes, as if this one were given now.
  const afterThis = [...ledger.donations, { charityId: charity.id, amount: config.bucket }];
  const nextId = config.favorites.length > 1 ? pickCharity(config, afterThis) : null;
  const u = balanceUnits(ledger);
  const amount = amountFor(u, config.rate);
  const donated = Math.round(ledger.donations.reduce((s, d) => s + d.amount, 0) * 100) / 100;
  const year = String(new Date().getFullYear());
  const donatedThisYear = Math.round(ledger.donations.filter((d) => d.date.startsWith(year)).reduce((s, d) => s + d.amount, 0) * 100) / 100;
  return {
    configured: true,
    version: VERSION,
    config,
    charity,
    next: nextId && nextId !== charity.id ? charityById(nextId) : null,
    favorites: config.favorites.map((id) => charityById(id)),
    mix: config.mix,
    rate: config.rate,
    rateLabel: config.rateLabel,
    bucket: config.bucket,
    site: config.site || DEFAULT_SITE,
    countingSince: config.countingSince,
    paused: config.paused,
    counted: ledger.counted,
    pausedTokens: ledger.pausedTokens,
    simulatedUnits: ledger.simulatedUnits || 0,
    units: u,
    amount,
    today: amountFor(ledger.daily[today()] || 0, config.rate),
    progress: Math.min(1, amount / config.bucket),
    due: amount >= config.bucket,
    bucketsReady: Math.floor(amount / config.bucket + 1e-9),
    donated,
    donatedThisYear,
    donations: ledger.donations,
    pendingDonation: ledger.pendingDonation,
    daily: ledger.daily,
  };
}

/** The small summary the card renders (status line and commands). */
export function summaryOf(s, config = s.config) {
  if (!s.configured) return { configured: false, version: VERSION };
  return {
    configured: true,
    version: VERSION,
    style: config.statuslineStyle,
    charity: shortName(s.charity),
    charityName: s.charity.name,
    next: s.next ? shortName(s.next) : null,
    nextName: s.next ? s.next.name : null,
    amount: s.amount,
    threshold: s.bucket,
    progress: s.progress,
    due: s.due,
    today: s.today,
    donated: s.donated,
    paused: s.paused,
    awaitingConfirmation: Boolean(s.pendingDonation),
  };
}

/** Small file the status line reads on every refresh (it must stay fast). */
export function writeSummary(config = loadConfig(), ledger = loadLedger()) {
  writeJson('summary.json', { ...summaryOf(snapshot(config, ledger), config), updatedAt: new Date().toISOString() });
}
