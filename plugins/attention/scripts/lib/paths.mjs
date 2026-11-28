// Where Attention Is All They Need keeps its files, and where Claude Code keeps transcripts.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Directory for our own state. Override with ATTENTION_HOME (used by tests). */
export function configDir() {
  if (process.env.ATTENTION_HOME) return process.env.ATTENTION_HOME;
  if (process.platform === 'win32') {
    const base = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(base, 'attention');
  }
  const base = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(base, 'attention');
}

export const file = (name) => path.join(configDir(), name);

/** Claude Code config directories, most specific first. */
export function claudeDirs() {
  const dirs = [];
  if (process.env.CLAUDE_CONFIG_DIR) {
    for (const d of process.env.CLAUDE_CONFIG_DIR.split(',')) if (d.trim()) dirs.push(d.trim());
  }
  dirs.push(path.join(os.homedir(), '.claude'));
  dirs.push(path.join(os.homedir(), '.config', 'claude'));
  return [...new Set(dirs)];
}

/** Directories that hold session transcripts (*.jsonl). Override with ATTENTION_PROJECTS_DIR. */
export function projectsDirs() {
  if (process.env.ATTENTION_PROJECTS_DIR) return process.env.ATTENTION_PROJECTS_DIR.split(',');
  return claudeDirs().map((d) => path.join(d, 'projects')).filter((d) => fs.existsSync(d));
}

/** The user settings file where the status line is configured. Override with ATTENTION_CLAUDE_SETTINGS. */
export function claudeSettingsPath() {
  if (process.env.ATTENTION_CLAUDE_SETTINGS) return process.env.ATTENTION_CLAUDE_SETTINGS;
  const existing = claudeDirs().find((d) => fs.existsSync(path.join(d, 'settings.json')));
  return path.join(existing || claudeDirs()[0], 'settings.json');
}
