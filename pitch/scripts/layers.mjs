// Renders the animation layers of the pitch slides for build-deck.js:
//   out/layers/<slide>/base.png      everything that does not animate
//   out/layers/<slide>/<layer>.png   one [data-layer] element on a transparent 3840x2160 frame
//   out/layers/<slide>/boxes.json    where each layer sits, in 1920x1080 slide points
// Usage (from the repository root): node pitch/scripts/layers.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const pitch = resolve(import.meta.dirname, '..');
const slides = ['01-problem', '02-idea', '03-impact'];
const profile = mkdtempSync(join(tmpdir(), 'pitch-layers-'));

function chromeRun(name, args) {
  return execFileSync(chrome, [
    '--headless', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    `--user-data-dir=${join(profile, name)}`, '--allow-file-access-from-files',
    '--virtual-time-budget=4000', '--window-size=1920,1080', ...args,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

try {
  for (const slide of slides) {
    const url = `file://${pitch}/slides/${slide}.html`;
    const dir = join(pitch, 'out', 'layers', slide);
    mkdirSync(dir, { recursive: true });

    const dom = chromeRun(`${slide}-measure`, ['--dump-dom', `${url}?measure`]);
    const json = dom.match(/<pre id="measure">([\s\S]*?)<\/pre>/)?.[1];
    if (!json) throw new Error(`No measurements for ${slide}`);
    const { layers, boxes } = JSON.parse(json.replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
    writeFileSync(join(dir, 'boxes.json'), `${JSON.stringify(boxes, null, 2)}\n`);

    for (const layer of ['base', ...layers]) {
      const transparent = layer === 'base' ? [] : ['--default-background-color=00000000'];
      chromeRun(`${slide}-${layer}`, [...transparent, '--force-device-scale-factor=2',
        `--screenshot=${join(dir, `${layer}.png`)}`, `${url}?layer=${layer}`]);
      console.log(`out/layers/${slide}/${layer}.png`);
    }
  }
} finally {
  rmSync(profile, { recursive: true, force: true });
}
