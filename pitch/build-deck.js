#!/usr/bin/env osascript -l JavaScript
// Builds pitch/out/attention-pitch.key in Keynote from the rendered slides in pitch/out/*.png.
// Each slide is one full-bleed image plus presenter notes with the spoken script.
// Usage (from the repository root): osascript -l JavaScript pitch/build-deck.js
// Render the PNGs first: sh pitch/scripts/render.sh

ObjC.import('Foundation');
ObjC.import('AppKit');

const slides = [
  {
    file: '01-problem.png',
    transition: 'dissolve',
    notes: `~30 s. Slow. Let the number land.

Last month, this one laptop used 1.6 billion tokens of Claude Code.
And we gave back exactly zero euros.

AI coding runs on electricity, and part of it still comes from fossil fuels. It's trained on the work of millions of people. We all feel that this costs something.
But giving only happens when we remember. And we never remember.`,
  },
  {
    file: '02-idea.png',
    transition: 'dissolve',
    notes: `~20 s, then switch to the live demo.

In 2017, eight researchers wrote "Attention Is All You Need" and started this whole revolution.
We flip it: Attention is all They need.

Set aside a few cents for every million tokens you use. When a bucket is full, give it to the charities you chose, with one QR scan in your banking app.
Let us show you.

>> LIVE DEMO (~100 s): /attention:setup, /attention:demo 10, /attention:donate (scan the QR code), /attention:done, /attention:impact.
>> If the demo breaks: type 5 and press Return to jump to the backup slides.`,
  },
  {
    file: '03-impact.png',
    transition: 'dissolve',
    notes: `~30 s. Close strong.

Ten euros a month per developer. That's about one lunch.
10,000 developers: 1.2 million euros a year for charity.

Every cent goes straight to the charity, by bank transfer. No server, no account, no middleman, and your usage never leaves your laptop.
Scan the code and plant your tree. Thank you!

(Math: 200M weighted tokens a month, the website's "Every day" profile, x 0.05 EUR per million = 10 EUR a month = 120 EUR a year per developer.)`,
  },
  {
    file: '10-backup.png',
    notes: `Backup. Only shown if the live demo fails. Say: "Live demos, right? Here is what you would have seen."`,
  },
  {
    file: '11-backup-setup.png',
    notes: `Setup: pick your favorite charities and their mix. The website shows what each one gets; /attention:setup does the same in Claude Code.`,
  },
  {
    file: '12-backup-status-line.png',
    notes: `Status line: a pixel tree grows below the prompt while you code. When it bears fruit, a bucket is full.`,
  },
  {
    file: '13-backup-reminder.png',
    notes: `Reminder: Claude Code tells you once that a bucket is full. No pressure, you donate whenever you like.`,
  },
  {
    file: '14-backup-donate.png',
    notes: `Donate: one GiroCode. Scan it in your banking app: recipient, IBAN, amount and reference are filled in. The money goes straight to the charity.`,
  },
  {
    file: '15-backup-done.png',
    notes: `Done: /attention:done records the transfer. /attention:impact shows what each charity got, per month. Then return to slide 3 (type 3, Return).`,
  },
];

function run() {
  const fm = $.NSFileManager.defaultManager;
  const root = fm.currentDirectoryPath.js;
  const out = `${root}/pitch/out`;
  const target = `${out}/attention-pitch.key`;

  for (const { file } of slides) {
    if (!fm.fileExistsAtPath(`${out}/${file}`)) throw new Error(`Missing ${out}/${file}. Run: sh pitch/scripts/render.sh`);
  }
  if (fm.fileExistsAtPath(target)) throw new Error(`${target} exists. Move it away first; this script never overwrites it.`);

  // Keynote from Creator Studio is "Keynote Creator Studio.app" (com.apple.Keynote); the App Store app is com.apple.iWork.Keynote.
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

  for (const { file, notes, transition } of slides) {
    const slide = keynote.Slide({ [baseKey]: blank });
    doc.slides.push(slide);
    const added = doc.slides[doc.slides.length - 1];

    const image = keynote.Image({ file: Path(`${out}/${file}`) });
    added.images.push(image);
    const placed = added.images[added.images.length - 1];
    placed.width = 1920;
    placed.height = 1080;
    placed.position = { x: 0, y: 0 };
    placed.locked = true;

    added.presenterNotes = notes;
    if (transition) {
      try { added.transitionProperties = { transitionEffect: transition, transitionDuration: 0.8 }; } catch (e) { /* keep the default */ }
    }
  }

  keynote.delete(placeholder);
  doc.save({ in: Path(target) });
  return `Saved ${target} (${slides.length} slides, theme "${themeName}").`;
}
