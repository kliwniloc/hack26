#!/usr/bin/env node
// attention status line: the colored attention card (see lib/card.mjs).
//
// `attention.mjs statusline install` copies this file, card.mjs and tree.mjs to the
// attention config directory and points Claude Code's statusLine setting at
// the copy, so it keeps working when the plugin updates. It reads only
// summary.json, which the hooks keep current, so it stays fast. If the user
// had a status line before, that command runs first and our rows follow it.
//
// Styles (set with /attention:config statusline <style>):
//   tree     three rows with the pixel tree (default)
//   compact  one row with a tiny tree
//   minimal  one row, no tree
// It shows the same card as the commands, which print it in monochrome.
// It runs from the installed copy, where card.mjs and tree.mjs sit next to it.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { card } from './card.mjs';

const dir = process.env.ATTENTION_HOME || path.dirname(fileURLToPath(import.meta.url));
const readJson = (name) => {
  try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); } catch { return null; }
};
const input = (() => { try { return fs.readFileSync(0, 'utf8'); } catch { return ''; } })();

function render(s) {
  return card(s, { color: true, style: s?.style || 'tree' });
}

function original() {
  const o = readJson('statusline-original.json');
  if (!o?.command) return '';
  const r = spawnSync(o.command, { shell: true, input, encoding: 'utf8', timeout: 3000 });
  return (r.stdout || '').replace(/\s+$/, '');
}

let ours = [];
try { ours = render(readJson('summary.json')); } catch { ours = []; }
const before = original();
process.stdout.write([...(before ? [before] : []), ...ours].join('\n'));
