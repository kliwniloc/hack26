#!/usr/bin/env osascript -l JavaScript
// Builds pitch/out/attention-pitch.key in Keynote.
//
// The three pitch slides are animated. Keynote can't script builds, so each pitch slide becomes a few
// "step" slides with the same layers, and Magic Move animates what changes between them (position,
// size, opacity). The layers are full-frame transparent PNGs from scripts/layers.mjs. The red line
// that crosses out "You" is a small image that Magic Move stretches from the left.
// The backup slides are single full-bleed images from scripts/render.sh.
//
// Usage (from the repository root):
//   sh pitch/scripts/render.sh && node pitch/scripts/layers.mjs
//   osascript -l JavaScript pitch/build-deck.js

ObjC.import('Foundation');
ObjC.import('AppKit');

const MAGIC = { transitionEffect: 'magic move', transitionDuration: 0.9 };
const DISSOLVE = { transitionEffect: 'dissolve', transitionDuration: 1.4 };

// Steps per pitch slide. Each step lists the layers on it: {} is the layer as rendered,
// dx/dy move it (slide points), opacity is in percent. Layers left out are not on that step.
function pitchSlides(boxes) {
  // How far "need." moves right when "They" drops in; before that, "You need." is centered.
  const shift = boxes['02-idea'].need.x - boxes['02-idea'].they.x;
  const half = shift / 2;
  return [
    {
      slide: '01-problem',
      steps: [
        {
          layers: { line1: {}, line2: { opacity: 0, dy: 40 }, sub: { opacity: 0, dy: 24 } },
          notes: `~10 s. Slow. Let the number land.

Last month, this one laptop used 1.6 billion tokens of Claude Code.

[click]`,
        },
        {
          layers: { line1: {}, line2: {}, sub: {} },
          notes: `~20 s.

And we gave back exactly zero euros.

AI coding runs on electricity, and part of it still comes from fossil fuels. It's trained on the work of millions of people. We all feel that this costs something.
But giving only happens when we remember. And we never remember.

[click]`,
        },
      ],
    },
    {
      slide: '02-idea',
      steps: [
        {
          layers: { l1: {}, you: { dx: half }, need: { dx: -half }, they: { opacity: 0, dy: -60 }, lede: { opacity: 0, dy: 24 } },
          strike: { progress: 0, dx: half },
          notes: `~8 s.

In 2017, eight researchers wrote "Attention Is All You Need" and started this whole revolution.

[click]`,
        },
        {
          layers: { l1: {}, you: { dx: half, opacity: 40 }, need: { dx: -half }, they: { opacity: 0, dy: -60 }, lede: { opacity: 0, dy: 24 } },
          strike: { progress: 1, dx: half },
          notes: `~3 s.

We think one word is wrong.

[click]`,
        },
        {
          layers: { l1: {}, you: { opacity: 40 }, they: {}, need: {}, lede: {} },
          strike: { progress: 1 },
          notes: `~12 s, then switch to the live demo.

Attention is all They need.
Set aside a few cents for every million tokens you use. When a bucket is full, give it to the charities you chose, with one QR scan in your banking app.
Let us show you.

>> LIVE DEMO (~100 s): /attention:setup, /attention:demo 10, /attention:donate (scan the QR code), /attention:done, /attention:impact.
>> Back in Keynote: [click] to the impact slide.
>> If the demo breaks: type {{BACKUP}} and press Return for the backup slides.`,
        },
      ],
    },
    {
      slide: '03-impact',
      steps: [
        {
          layers: { details: { opacity: 0, dy: 30 }, qr: { opacity: 0, dx: 120 } },
          notes: `~15 s.

Ten euros a month per developer. That's about one lunch.
If all 797 of us here at hackaTUM gave: 95,640 euros a year for charity.

[click]

(Math: 200M weighted tokens a month, the website's "Every day" profile, x 0.05 EUR per million = 10 EUR a month = 120 EUR a year per developer, x 797 hackaTUM 2026 participants = 95,640 EUR.)`,
        },
        {
          layers: { details: {}, qr: {} },
          notes: `~15 s. Close strong.

Every cent goes straight to the charity, by bank transfer. No server, no account, no middleman, and your usage never leaves your laptop.
Scan the code and plant your tree. Thank you!`,
        },
      ],
    },
  ];
}

const backups = [
  { file: '10-backup.png', notes: `Backup. Only shown if the live demo fails. Say: "Live demos, right? Here is what you would have seen."` },
  { file: '11-backup-setup.png', notes: `Setup: pick your favorite charities and their mix. The website shows what each one gets; /attention:setup does the same in Claude Code.` },
  { file: '12-backup-status-line.png', notes: `Status line: a pixel tree grows below the prompt while you code. When it bears fruit, a bucket is full.` },
  { file: '13-backup-reminder.png', notes: `Reminder: Claude Code tells you once that a bucket is full. No pressure, you donate whenever you like.` },
  { file: '14-backup-donate.png', notes: `Donate: one GiroCode. Scan it in your banking app: recipient, IBAN, amount and reference are filled in. The money goes straight to the charity.` },
  { file: '15-backup-done.png', notes: `Done: /attention:done records the transfer. /attention:impact shows what each charity got, per month. Then type {{IMPACT}} and press Return for the impact slide.` },
];

function run() {
  const fm = $.NSFileManager.defaultManager;
  const root = fm.currentDirectoryPath.js;
  const out = `${root}/pitch/out`;
  const target = `${out}/attention-pitch.key`;
  const strikeFile = `${root}/pitch/assets/art/strike.png`;
  const need = path => { if (!fm.fileExistsAtPath(path)) throw new Error(`Missing ${path}. Run: sh pitch/scripts/render.sh && node pitch/scripts/layers.mjs`); return path; };
  const readJson = path => JSON.parse($.NSString.stringWithContentsOfFileEncodingError(need(path), $.NSUTF8StringEncoding, null).js);
  if (fm.fileExistsAtPath(target)) throw new Error(`${target} exists. Move it away first; this script never overwrites it.`);

  const boxes = {};
  for (const name of ['01-problem', '02-idea', '03-impact']) boxes[name] = readJson(`${out}/layers/${name}/boxes.json`);
  const pitch = pitchSlides(boxes);

  // Slide numbers for the notes: every step is one Keynote slide.
  const stepCount = pitch.reduce((n, s) => n + s.steps.length, 0);
  const impactNumber = stepCount - pitch[pitch.length - 1].steps.length + 1;
  const fill = text => text.replaceAll('{{BACKUP}}', String(stepCount + 1)).replaceAll('{{IMPACT}}', String(impactNumber));

  const ws = $.NSWorkspace.sharedWorkspace;
  const bundleId = ['com.apple.Keynote', 'com.apple.iWork.Keynote'].find(id => !ws.URLForApplicationWithBundleIdentifier(id).isNil());
  if (!bundleId) throw new Error('Keynote is not installed.');
  const keynote = Application(bundleId);
  keynote.activate();

  const themeNames = keynote.themes.name();
  const themeName = ['Basic White', 'White', 'Basic Black', 'Black'].find(name => themeNames.includes(name)) ?? themeNames[0];
  const doc = keynote.Document({ documentTheme: keynote.themes.byName(themeName), width: 1920, height: 1080 });
  keynote.documents.push(doc);

  // Keynote 15 calls master slides "slide layouts" (base layout); older versions say master slides (base slide).
  let layouts = doc.slideLayouts;
  let baseKey = 'baseLayout';
  try { layouts.name(); } catch (e) { layouts = doc.masterSlides; baseKey = 'baseSlide'; }
  const layoutNames = layouts.name();
  const blank = layouts.byName(layoutNames.includes('Blank') ? 'Blank' : layoutNames[layoutNames.length - 1]);
  const placeholder = doc.slides[0];

  function addSlide(notes, transition) {
    doc.slides.push(keynote.Slide({ [baseKey]: blank }));
    const slide = doc.slides[doc.slides.length - 1];
    slide.presenterNotes = fill(notes);
    if (transition) slide.transitionProperties = transition;
    return slide;
  }

  function addImage(slide, file, { x = 0, y = 0, width = 1920, height = 1080, opacity = 100, rotation = 0 } = {}) {
    slide.images.push(keynote.Image({ file: Path(file) }));
    const image = slide.images[slide.images.length - 1];
    // Keynote keeps an image's aspect ratio, so height is only set when it matches the file's ratio.
    image.width = width;
    if (height !== null) image.height = height;
    image.position = { x: Math.round(x), y: Math.round(y) };
    if (rotation) image.rotation = rotation;
    if (opacity !== 100) image.opacity = opacity;
    image.locked = true;
    return image;
  }

  pitch.forEach(({ slide: name, steps }, s) => {
    const dir = `${out}/layers/${name}`;
    const isLastSlide = s === pitch.length - 1;
    steps.forEach((step, i) => {
      const isLastStep = i === steps.length - 1;
      const transition = !isLastStep ? MAGIC : isLastSlide ? null : DISSOLVE;
      const slide = addSlide(step.notes, transition);
      addImage(slide, need(`${dir}/base.png`));
      for (const [layer, { dx = 0, dy = 0, opacity = 100 }] of Object.entries(step.layers)) {
        addImage(slide, need(`${dir}/${layer}.png`), { x: dx, y: dy, opacity });
      }
      if (step.strike) {
        // Matches the CSS line in 02-idea.html: 8% wider than "You", about 14 px high, 52% down, tilted 4 degrees.
        // strike.png has the full line's proportions (1000x60), so the line grows from a dot at its left end.
        const you = boxes[name].you;
        const width = Math.max(4, you.width * 1.08 * step.strike.progress);
        const height = width * 60 / 1000;
        const centerY = you.y + you.height * 0.52 + 7;
        addImage(slide, need(strikeFile), {
          x: you.x - you.width * 0.04 + (step.strike.dx ?? 0),
          y: centerY - height / 2,
          width,
          height: null,
          rotation: 4,
          opacity: step.strike.progress > 0 ? 100 : 0,
        });
      }
    });
  });

  for (const { file, notes } of backups) addImage(addSlide(notes, null), need(`${out}/${file}`));

  keynote.delete(placeholder);
  doc.save({ in: Path(target) });
  return `Saved ${target} (${doc.slides.length} slides: ${stepCount} pitch steps, ${backups.length} backup).`;
}
