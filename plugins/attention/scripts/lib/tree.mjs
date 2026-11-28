// The pixel-art tree: the project's symbol. It means one thing everywhere:
// progress toward the next donation. It bears fruit when a donation is due.
//
// Sprites are 7 x 6 pixels. Legend:
//   .  empty      g  light leaf   G  dark leaf
//   b  trunk      f  fruit        s  soil
// Rendered three ways: colored ANSI half blocks (status line), one-color
// shading with one character per pixel (command output) and SVG (donation
// page, icon).

export const SPRITES = {
  seed: [
    '.......',
    '.......',
    '.......',
    '.......',
    '...g...',
    '..sss..',
  ],
  sprout: [
    '.......',
    '.......',
    '.......',
    '..g.g..',
    '...b...',
    '..sss..',
  ],
  sapling: [
    '.......',
    '.......',
    '..g.g..',
    '..gGg..',
    '...b...',
    '..sss..',
  ],
  young: [
    '.......',
    '..ggg..',
    '.gGgGg.',
    '..gGg..',
    '...b...',
    '..sss..',
  ],
  tree: [
    '..ggg..',
    '.gGgGg.',
    'gGgggGg',
    '.gggGg.',
    '...b...',
    '..sss..',
  ],
  fruit: [
    '..gfg..',
    '.gGgGf.',
    'gfgggGg',
    '.ggGgf.',
    '...b...',
    '..sss..',
  ],
};

/** Tree stage for a progress fraction (1 = threshold reached). */
export function stageFor(progress, { due = false } = {}) {
  if (due || progress >= 1) return 'fruit';
  if (progress >= 0.75) return 'tree';
  if (progress >= 0.5) return 'young';
  if (progress >= 0.25) return 'sapling';
  if (progress > 0) return 'sprout';
  return 'seed';
}

const RGB = {
  g: [102, 187, 106],
  G: [46, 125, 50],
  b: [141, 98, 70],
  f: [239, 83, 80],
  s: [109, 76, 65],
};
const GREY = { g: [150, 150, 150], G: [110, 110, 110], b: [120, 120, 120], f: [170, 170, 170], s: [95, 95, 95] };

const fg = ([r, g, b]) => `\x1b[38;2;${r};${g};${b}m`;
const bg = ([r, g, b]) => `\x1b[48;2;${r};${g};${b}m`;
const RESET = '\x1b[0m';

/** ANSI rows: two pixel rows per text row, using ▀ / ▄ with true colours. */
export function toAnsi(stage, { grey = false } = {}) {
  const sprite = SPRITES[stage];
  const pal = grey ? GREY : RGB;
  const lines = [];
  for (let r = 0; r < sprite.length; r += 2) {
    let line = '';
    for (let c = 0; c < sprite[r].length; c += 1) {
      const top = pal[sprite[r][c]];
      const bottom = pal[(sprite[r + 1] || '')[c]];
      if (top && bottom) line += `${fg(top)}${bg(bottom)}▀${RESET}`;
      else if (top) line += `${fg(top)}▀${RESET}`;
      else if (bottom) line += `${fg(bottom)}▄${RESET}`;
      else line += ' ';
    }
    lines.push(line);
  }
  return lines; // 3 rows, 7 columns each
}

/** One-color rows, one character per pixel: leaves █ ▓, trunk ▒, soil ░, fruit ●. */
const SHADE = { g: '█', G: '▓', b: '▒', s: '░', f: '●' };
export function toShaded(stage) {
  return SPRITES[stage].map((row) => [...row].map((p) => SHADE[p] || ' ').join(''));
}

const HEX = { g: '#66bb6a', G: '#2e7d32', b: '#8d6246', f: '#ef5350', s: '#6d4c41' };

/** Crisp SVG of the sprite. */
export function toSvg(stage, { size = 28, label = 'attention tree' } = {}) {
  const sprite = SPRITES[stage];
  let rects = '';
  sprite.forEach((row, y) => [...row].forEach((p, x) => {
    if (HEX[p]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${HEX[p]}"/>`;
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 6" width="${size}" height="${(size * 6) / 7}" shape-rendering="crispEdges" role="img" aria-label="${label}">${rects}</svg>`;
}
