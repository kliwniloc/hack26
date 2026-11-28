// Small JSON store with atomic writes and a cross-process lock.
// Several Claude Code sessions can run hooks at the same time, so every
// read-modify-write of our state goes through withLock().
import fs from 'node:fs';
import path from 'node:path';
import { configDir, file } from './paths.mjs';

export function ensureDir() {
  fs.mkdirSync(configDir(), { recursive: true });
}

export function readJson(name, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file(name), 'utf8'));
  } catch {
    return structuredClone(fallback);
  }
}

export function writeJson(name, value) {
  ensureDir();
  const target = file(name);
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, target);
}

export function writeText(name, text) {
  ensureDir();
  const target = file(name);
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, target);
  return target;
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Run fn while holding an exclusive lock file. Stale locks (>15 s) are taken over. */
export function withLock(fn, { timeoutMs = 8000 } = {}) {
  ensureDir();
  const lock = path.join(configDir(), '.lock');
  const start = Date.now();
  let fd;
  while (fd === undefined) {
    try {
      fd = fs.openSync(lock, 'wx');
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      try {
        if (Date.now() - fs.statSync(lock).mtimeMs > 15000) fs.rmSync(lock, { force: true });
      } catch { /* lock vanished: retry */ }
      if (Date.now() - start > timeoutMs) throw new Error('Attention Is All They Need is busy (lock timeout). Try again.');
      sleep(50);
    }
  }
  try {
    fs.writeSync(fd, String(process.pid));
    return fn();
  } finally {
    fs.closeSync(fd);
    fs.rmSync(lock, { force: true });
  }
}
