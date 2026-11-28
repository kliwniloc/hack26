// The attention card: the pixel tree plus three short text rows.
// One renderer for both places it shows up:
//   - the status line (colored, 24-bit ANSI, a 3-row half-block tree)
//   - command output (one color, inside a Markdown code block, a 6-row shaded tree)
// It takes the small summary object that core.mjs writes to summary.json.
// No imports beyond tree.mjs, so the status line copy stays self-contained.
import { stageFor, toAnsi, toShaded } from './tree.mjs';

const ansi = (code) => (s) => `\x1b[${code}m${s}\x1b[0m`;
const plain = (s) => s;

const COLOR = {
  bold: ansi('1'),
  dim: ansi('2'),
  leaf: ansi('38;2;102;187;106'),
  leafBold: ansi('1;38;2;102;187;106'),
  fruit: ansi('1;38;2;239;83;80'),
  grey: ansi('38;2;150;150;150'),
};
const MONO = Object.fromEntries(Object.keys(COLOR).map((k) => [k, plain]));

const eur = (v) => `€${Number(v).toFixed(2)}`;
const eurShort = (v) => eur(v).replace(/\.00$/, '');

function miniTree(s, color) {
  if (!color) return s?.due ? '●' : '▲';
  // 3 columns x 2 pixels: canopy over trunk, with a fruit when a donation is due.
  const G = '38;2;46;125;50';
  const g = '38;2;102;187;106';
  const f = '38;2;239;83;80';
  const trunk = '48;2;141;98;70';
  const left = `\x1b[${s?.due ? f : g}m▀\x1b[0m`;
  return `${left}\x1b[${G};${trunk}m▀\x1b[0m\x1b[${g}m▀\x1b[0m`;
}

function textRows(s, p) {
  const sep = p.dim(' · ');
  const bar = (progress, width = 10) => {
    const n = Math.max(0, Math.min(width, Math.round(progress * width)));
    return p.leaf('▰'.repeat(n)) + p.dim('▱'.repeat(width - n));
  };
  if (!s || !s.configured) {
    return [p.bold('attention'), `${p.dim('plant your tree →')} ${p.leafBold('/attention:setup')}`, p.dim('turn tokens into donations')];
  }
  const to = s.mode === 'split' ? s.favorites.join(p.dim(' + ')) : (s.charityName || s.charity);
  const line3 = `${p.dim('today')} ${p.leaf(`+${eur(s.today)}`)}${sep}${p.dim('given')} ${p.bold(eur(s.donated))}`;
  if (s.paused) {
    return [`${p.bold('attention')} ${p.grey('paused')}${sep}${p.grey(`${eur(s.amount)} / ${eurShort(s.threshold)}`)}`, `${p.dim('not counting →')} /attention:resume`, `${p.dim('given')} ${eur(s.donated)}`];
  }
  if (s.awaitingConfirmation) {
    return [`${p.bold('attention')}${sep}${p.fruit(eur(s.amount))} ${p.dim('on its way to')} ${p.bold(to)}`, `${p.dim('transfer sent? →')} ${p.leafBold('/attention:done')}`, line3];
  }
  if (s.due) {
    return [`${p.bold('attention')}${sep}${p.fruit(`${eur(s.amount)} ready`)} ${p.dim('for')} ${p.bold(to)}`, `${p.dim('one QR scan →')} ${p.leafBold('/attention:donate')}`, line3];
  }
  const next = s.mode === 'rotate' && s.next ? p.dim(` · then ${s.nextName || s.next}`) : '';
  return [
    `${p.bold('attention')}${sep}${p.leafBold(eur(s.amount))} ${p.dim(`/ ${eurShort(s.threshold)}`)}  ${bar(s.progress)} ${p.dim(`${Math.round(s.progress * 100)}%`)}`,
    `${p.dim('for')} ${s.mode === 'split' ? to : p.bold(to)}${next}`,
    line3,
  ];
}

function oneRow(s, p, prefix) {
  const bar = (progress, width = 6) => {
    const n = Math.max(0, Math.min(width, Math.round(progress * width)));
    return p.leaf('▰'.repeat(n)) + p.dim('▱'.repeat(width - n));
  };
  if (!s || !s.configured) return `${prefix}${p.dim('attention →')} /attention:setup`;
  if (s.paused) return `${prefix}${p.grey(`paused · ${eur(s.amount)}/${eurShort(s.threshold)}`)}`;
  if (s.awaitingConfirmation) return `${prefix}${p.fruit(eur(s.amount))} ${p.dim('sent? →')} /attention:done`;
  if (s.due) return `${prefix}${p.fruit(`${eur(s.amount)} ready`)} ${p.dim('→')} /attention:donate`;
  return `${prefix}${p.leafBold(eur(s.amount))}${p.dim(`/${eurShort(s.threshold)}`)} ${bar(s.progress)} ${p.dim(s.charity)}`;
}

/**
 * The card as an array of text rows.
 *   color  true: 24-bit ANSI (status line); false: plain text (commands)
 *   style  tree (three rows, default) | compact (one row, tiny tree) | minimal (one row)
 *   more   plain text lines for beside the lower half of the one-color tree
 *          (after one blank row), e.g. a sparkline; ignored with color
 */
export function card(s, { color = false, style = 'tree', more = [] } = {}) {
  const p = color ? COLOR : MONO;
  if (style === 'compact') return [oneRow(s, p, `${miniTree(s, color)} `)];
  if (style === 'minimal') return [oneRow(s, p, `${p.dim('attention')} `)];
  const stage = !s || !s.configured ? 'seed' : stageFor(s.progress, { due: s.due || s.awaitingConfirmation });
  const tree = color ? toAnsi(stage, { grey: Boolean(s?.paused) }) : toShaded(stage);
  const text = [...textRows(s, p), ...(color || !more.length ? [] : ['', ...more])];
  const rows = Math.max(tree.length, text.length);
  const pad = ' '.repeat(tree[0].replace(/\x1b\[[0-9;]*m/g, '').length);
  // Claude Code trims leading spaces from status line rows, which would shift
  // rows whose tree starts with an empty pixel. A reset code first keeps them.
  const lead = color ? '\x1b[0m' : '';
  return Array.from({ length: rows }, (_, i) => `${lead}${tree[i] ?? pad}  ${text[i] ?? ''}`.replace(/\s+$/, ''));
}
