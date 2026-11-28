// Read token usage from Claude Code session transcripts (*.jsonl).
//
// Every assistant message line carries message.usage. One API response can be
// written as several lines with the same message id, and a resumed session can
// copy old messages into a new file. So we count each message id once, and if
// a later line for the same id reports more tokens, we add only the difference.
//
// We only ever read token numbers. Prompt and answer text is never stored.
import fs from 'node:fs';
import path from 'node:path';
import { projectsDirs } from './paths.mjs';

export const FIELDS = ['input', 'output', 'cacheWrite', 'cacheRead'];

/**
 * Token-units: input-token equivalents, weighted like typical API list prices
 * (output x5, cache write x1.25, cache read x0.1). This keeps the donation
 * roughly proportional to what the same usage would cost on the API.
 */
export const WEIGHTS = { input: 1, output: 5, cacheWrite: 1.25, cacheRead: 0.1 };

export const emptyTokens = () => ({ input: 0, output: 0, cacheWrite: 0, cacheRead: 0 });

export const units = (t) => FIELDS.reduce((sum, f) => sum + (t[f] || 0) * WEIGHTS[f], 0);

export const totalTokens = (t) => FIELDS.reduce((sum, f) => sum + (t[f] || 0), 0);

/** YYYY-MM-DD in local time. */
export function localDay(ms = Date.now()) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function usageOf(u) {
  return {
    input: u.input_tokens || 0,
    output: u.output_tokens || 0,
    cacheWrite: u.cache_creation_input_tokens || 0,
    cacheRead: u.cache_read_input_tokens || 0,
  };
}

/** All transcript files changed at or after sinceMs. */
export function listTranscripts(sinceMs = 0) {
  const out = [];
  const walk = (dir, depth) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory() && depth < 4) walk(p, depth + 1);
      else if (e.isFile() && e.name.endsWith('.jsonl')) {
        try {
          if (fs.statSync(p).mtimeMs >= sinceMs) out.push(p);
        } catch { /* file vanished */ }
      }
    }
  };
  for (const d of projectsDirs()) walk(d, 0);
  return out;
}

/** Transcript of one session plus the transcripts of its subagents. */
export function sessionTranscripts(transcriptPath, sessionId) {
  const files = [];
  if (transcriptPath && fs.existsSync(transcriptPath)) files.push(transcriptPath);
  if (transcriptPath && sessionId) {
    const sub = path.join(path.dirname(transcriptPath), sessionId, 'subagents');
    try {
      for (const f of fs.readdirSync(sub)) if (f.endsWith('.jsonl')) files.push(path.join(sub, f));
    } catch { /* no subagents */ }
  }
  return files;
}

/**
 * Read the new part of each file and return the tokens found, in total
 * (`delta`) and as token-units per local day of the message (`byDay`).
 * Mutates cursor ({ files: {path: {offset}}, seen: {id: [i,o,cw,cr,ts]} }).
 */
export function ingestFiles(files, cursor, sinceMs) {
  const delta = emptyTokens();
  const byDay = {};
  let messages = 0;
  cursor.files ||= {};
  cursor.seen ||= {};

  for (const f of files) {
    let size;
    try {
      size = fs.statSync(f).size;
    } catch {
      continue;
    }
    const entry = (cursor.files[f] ||= { offset: 0 });
    if (size < entry.offset) entry.offset = 0; // file was rewritten
    if (size === entry.offset) continue;

    const fd = fs.openSync(f, 'r');
    let text;
    try {
      const buf = Buffer.alloc(size - entry.offset);
      fs.readSync(fd, buf, 0, buf.length, entry.offset);
      text = buf.toString('utf8');
    } finally {
      fs.closeSync(fd);
    }
    // Only consume complete lines; a half-written last line is read next time.
    const lastNl = text.lastIndexOf('\n');
    if (lastNl < 0) continue;
    const complete = text.slice(0, lastNl);
    entry.offset += Buffer.byteLength(complete, 'utf8') + 1;

    for (const line of complete.split('\n')) {
      if (!line.includes('"usage"')) continue;
      let obj;
      try {
        obj = JSON.parse(line);
      } catch {
        continue;
      }
      const msg = obj?.message;
      if (obj?.type !== 'assistant' || !msg?.usage) continue;
      const ts = Date.parse(obj.timestamp) || Date.now();
      if (ts < sinceMs) continue;
      const id = msg.id || obj.requestId || obj.uuid;
      if (!id) continue;
      const cur = usageOf(msg.usage);
      const prev = cursor.seen[id];
      const next = [cur.input, cur.output, cur.cacheWrite, cur.cacheRead];
      const added = emptyTokens();
      if (prev) {
        FIELDS.forEach((field, i) => {
          added[field] = Math.max(0, next[i] - prev[i]);
          next[i] = Math.max(next[i], prev[i]);
        });
      } else {
        FIELDS.forEach((field, i) => { added[field] = next[i]; });
        messages += 1;
      }
      for (const field of FIELDS) delta[field] += added[field];
      const u = units(added);
      if (u > 0) byDay[localDay(ts)] = (byDay[localDay(ts)] || 0) + u;
      cursor.seen[id] = [...next, ts];
    }
  }
  return { delta, byDay, messages };
}

/** Forget message ids older than maxAgeDays (transcripts are pruned after ~30 days anyway). */
export function pruneSeen(cursor, maxAgeDays = 45) {
  const cutoff = Date.now() - maxAgeDays * 864e5;
  for (const [id, v] of Object.entries(cursor.seen || {})) if (v[4] < cutoff) delete cursor.seen[id];
  for (const f of Object.keys(cursor.files || {})) if (!fs.existsSync(f)) delete cursor.files[f];
}
