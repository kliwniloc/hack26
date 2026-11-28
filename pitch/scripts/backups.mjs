// Writes the backup slides (shown only if the live demo fails) to pitch/slides/.
// They follow the demo order in README.md. Usage: node pitch/scripts/backups.mjs
import { writeFileSync } from 'node:fs';

const slides = [
  { step: 'Setup', shot: '../assets/shots/web-configurator.png', title: 'Pick who you <em>support.</em>' },
  { step: 'Status line', shot: '../../docs/statusline.png', title: 'Your tree grows <em>as you code.</em>' },
  { step: 'Reminder', shot: '../assets/shots/web-estimator.png', title: 'A full bucket. <em>A gentle nudge.</em>' },
  { step: 'Donate', shot: '../../docs/donation-page.png', title: 'One scan in your <em>banking app.</em>' },
  { step: 'Done', shot: '../../docs/commands.png', title: 'Every euro <em>accounted for.</em>' },
];

const page = (title, body, style = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<link rel="stylesheet" href="deck.css">
<style>${style}</style>
</head>
<body>
${body}
</body>
</html>
`;

writeFileSync('pitch/slides/10-backup.html', page('Backup', `<div class="stage">
  <img class="art" src="../assets/art/clearing.png" alt="">
  <div class="overlay"></div>
  <div class="content">
    <p class="eyebrow"><span>B</span> Backup</p>
    <h1>If the demo <em>breaks.</em></h1>
  </div>
</div>`, `
  body { background: #0b1d16; color: #f4f2e7; }
  .overlay { background: #081b17b8; }
  .eyebrow { color: #c9ef9d; margin-bottom: 40px; }
  h1 { font-size: 150px; }
  h1 em { color: #c9ef9d; }`));

slides.forEach(({ step, shot, title }, i) => {
  const n = String(i + 1).padStart(2, '0');
  writeFileSync(`pitch/slides/1${i + 1}-backup-${step.toLowerCase().replace(/\s+/g, '-')}.html`, page(`Backup ${n}`, `<div class="stage pattern">
  <div class="copy">
    <p class="eyebrow"><span>B${i + 1}</span> ${step}</p>
    <h2>${title}</h2>
  </div>
  <div class="frame"><img class="shot card" src="${shot}" alt=""></div>
</div>`, `
  .copy { position: absolute; left: 100px; top: 0; bottom: 0; width: 560px; display: flex; flex-direction: column; justify-content: center; }
  .eyebrow { color: var(--leaf); margin-bottom: 32px; }
  .eyebrow span { background: var(--surface-tint); border-color: var(--line); }
  h2 { font-size: 84px; }
  .frame { position: absolute; left: 720px; right: 90px; top: 80px; bottom: 90px; display: flex; align-items: center; justify-content: center; }
  .shot { max-width: 100%; max-height: 100%; padding: 0; }`));
});
console.log(`wrote 10-backup.html and ${slides.length} backup slides`);
