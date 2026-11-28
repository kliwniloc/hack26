// Text and Markdown formatting shared by the CLI, the hooks and the status line.
// Command output is Markdown: Claude Code renders it (headings, tables, bold).

const eur = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
export const money = (v) => eur.format(v);

export function compact(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}k`;
  return String(Math.round(n));
}

/** YYYY-MM-DD in local time (ISO strings are UTC, so slicing them can show the day before). */
export function day(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const pct = (f) => `${Math.round(f * 100)}%`;

// Rates can have a third decimal (light is €0.025), so they keep it.
const eurRate = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 3 });
export const rateMoney = (v) => eurRate.format(v);
export const rateText = (rate, label) => `${rateMoney(rate)} per 1M weighted tokens${label ? ` (${label})` : ''}`;

/** A Markdown table. `align` is a string like 'lrl' (left/right/center per column). */
export function table(header, rows, align = '') {
  const esc = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const sepFor = (i) => ({ r: '---:', c: ':---:' }[align[i]] || '---');
  return [
    `| ${header.map(esc).join(' | ')} |`,
    `| ${header.map((_, i) => sepFor(i)).join(' | ')} |`,
    ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`),
  ].join('\n');
}

/** Lines in a fenced code block, so spacing and block characters survive. */
export const codeBlock = (rows) => ['```', ...rows, '```'].join('\n');

const EIGHTHS = ['', '▏', '▎', '▍', '▌', '▋', '▊', '▉'];
const LEVELS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

/** A horizontal bar with eighth-block precision, padded to `width` cells. */
export function hbar(fraction, width = 20) {
  const eighths = Math.round(Math.max(0, Math.min(1, fraction)) * width * 8);
  const s = '█'.repeat(Math.floor(eighths / 8)) + EIGHTHS[eighths % 8];
  return s.padEnd(width, ' ');
}

/** One character per value, ▁ to █; zero is a space. The maximum is █. */
export function sparkline(values) {
  const max = Math.max(0, ...values);
  return values.map((v) => (max > 0 && v > 0 ? LEVELS[Math.min(7, Math.round((v / max) * 7))] : ' ')).join('');
}

