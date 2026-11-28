// Config, ledger and the numbers everything else shows.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson, withLock } from './store.mjs';
import { FIELDS, emptyTokens, ingestFiles, listTranscripts, localDay, pruneSeen, units } from './usage.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const PLUGIN_ROOT = path.resolve(here, '..', '..');
export const VERSION = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'), 'utf8')).version;

/** EUR per 1 million token-units. */
export const RATE_PRESETS = {
  light: 0.02,
  standard: 0.05,
  generous: 0.15,
};
export const DEFAULT_THRESHOLD = 10;
export const MODES = ['rotate', 'split'];
export const STATUSLINE_STYLES = ['tree', 'compact', 'minimal'];

const DEFAULT_LEDGER = {
  pending: emptyTokens(), // tokens not yet donated
  lifetime: emptyTokens(), // all tokens ever counted
  pausedTokens: emptyTokens(), // tokens seen while paused (not counted)
  simulatedUnits: 0, // demo units added with `simulate`
  daily: {}, // local YYYY-MM-DD -> token-units of the messages sent that day
  donations: [], // confirmed donations, one entry per charity transfer
  pendingDonation: null, // QR shown, not yet confirmed
  notified: false, // threshold notice shown for the current balance
  lastReminderDay: null,
  onboardingShown: false,
};

export const today = () => localDay();

/** Load the config and bring older versions up to date. */
export function loadConfig() {
  const c = readJson('config.json', null);
  if (!c) return null;
  if (!c.favorites && c.charities) c.favorites = c.charities; // v0.1 name
  delete c.charities;
  c.mode ||= 'rotate';
  c.weights ||= null;
  c.round ||= 'none';
  c.exclude ||= [];
  c.paused ??= false;
  c.statuslineStyle ||= 'tree';
  c.customCharities ||= [];
  return c;
}
export const saveConfig = (c) => writeJson('config.json', c);
export function loadLedger() {
  const l = readJson('ledger.json', null);
  // dailyByDate: daily is keyed by message date. Before 0.3.0 it was keyed by
  // the day of the scan; scan() rebuilds such a history once.
  if (!l) return { ...structuredClone(DEFAULT_LEDGER), dailyByDate: true };
  return { ...structuredClone(DEFAULT_LEDGER), ...l };
}
export const saveLedger = (l) => writeJson('ledger.json', l);

export function builtInCharities() {
  return JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'data', 'charities.json'), 'utf8'));
}

export function loadCharities(config = loadConfig()) {
  return [...builtInCharities().charities, ...(config?.customCharities || [])];
}

export function charityById(id, config = loadConfig()) {
  const c = loadCharities(config).find((x) => x.id === id);
  if (!c) throw new Error(`Unknown charity "${id}".`);
  return c;
}

/** The charity the next donation goes to in rotate mode. */
export function currentCharity(config) {
  const ids = config.favorites;
  return charityById(ids[(config.rotationIndex || 0) % ids.length], config);
}

export function nextCharity(config) {
  const ids = config.favorites;
  if (config.mode !== 'rotate' || ids.length < 2) return null;
  return charityById(ids[((config.rotationIndex || 0) + 1) % ids.length], config);
}

export const pendingUnits = (ledger) => units(ledger.pending) + (ledger.simulatedUnits || 0);
export const amountFor = (u, rate) => Math.floor((u / 1e6) * rate * 100 + 1e-6) / 100;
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
    if (!ledger.dailyByDate && !files) {
      // Before 0.3.0 a scan booked everything it found to the day it ran.
      // Rebuild the history once from the transcripts, by message date.
      ledger.daily = config.paused ? {} : ingestFiles(list, { files: {}, seen: {} }, since).byDay;
      ledger.dailyByDate = true;
    }
    const target = config.paused ? ledger.pausedTokens : null;
    for (const f of FIELDS) {
      if (target) target[f] += delta[f];
      else {
        ledger.pending[f] += delta[f];
        ledger.lifetime[f] += delta[f];
      }
    }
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

/** Split an amount over the favorites by weight (split mode), cent-exact. */
export function splitAmount(amount, config) {
  const ids = config.favorites;
  const w = config.weights && config.weights.length === ids.length ? config.weights : ids.map(() => 1);
  const sum = w.reduce((a, b) => a + b, 0);
  const cents = Math.round(amount * 100);
  let given = 0;
  const parts = ids.map((id, i) => {
    const c = i === ids.length - 1 ? cents - given : Math.floor((cents * w.at(i)) / sum);
    given += c;
    return { charityId: id, amount: c / 100 };
  });
  return parts.filter((p) => p.amount >= 0.01);
}

/** Everything the status line, hooks and commands need, computed in one place. */
export function snapshot(config = loadConfig(), ledger = loadLedger()) {
  if (!config) return { configured: false };
  const charity = currentCharity(config);
  const u = pendingUnits(ledger);
  const amount = amountFor(u, config.rate);
  const donated = Math.round(ledger.donations.reduce((s, d) => s + d.amount, 0) * 100) / 100;
  const year = String(new Date().getFullYear());
  const donatedThisYear = Math.round(ledger.donations.filter((d) => d.date.startsWith(year)).reduce((s, d) => s + d.amount, 0) * 100) / 100;
  return {
    configured: true,
    version: VERSION,
    config,
    charity,
    next: nextCharity(config),
    favorites: config.favorites.map((id) => charityById(id, config)),
    mode: config.mode,
    rate: config.rate,
    rateLabel: config.rateLabel,
    threshold: config.threshold,
    countingSince: config.countingSince,
    paused: config.paused,
    pending: ledger.pending,
    lifetime: ledger.lifetime,
    pausedTokens: ledger.pausedTokens,
    simulatedUnits: ledger.simulatedUnits || 0,
    units: u,
    amount,
    today: amountFor(ledger.daily[today()] || 0, config.rate),
    progress: Math.min(1, amount / config.threshold),
    due: amount >= config.threshold,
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
    mode: config.mode,
    charity: s.charity.short || s.charity.name,
    charityName: s.charity.name,
    next: s.next ? s.next.short || s.next.name : null,
    nextName: s.next ? s.next.name : null,
    favorites: s.favorites.map((c) => c.short || c.name),
    amount: s.amount,
    threshold: s.threshold,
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
