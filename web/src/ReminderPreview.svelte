<script>
  // The reminder exactly as the plugin draws it, in one terminal window: the
  // status line card comes from the plugin's own card.mjs, and the notice is
  // the plugin's wording.
  import { card } from '../../plugins/attention/scripts/lib/card.mjs';
  import { toAnsi, toSvg } from '../../plugins/attention/scripts/lib/tree.mjs';
  import { estimate, monthlyCents } from './estimate.svelte.js';
  import { formatEuro } from './giving.js';

  let { names = {} } = $props();

  const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /** Turn the card's 24-bit ANSI colors into HTML spans. */
  function ansiToHtml(text) {
    let fg = null; let bg = null; let bold = false; let dim = false; let html = '';
    for (const part of text.split(/(\x1b\[[0-9;]*m)/)) {
      const code = part.match(/^\x1b\[([0-9;]*)m$/);
      if (code) {
        const n = code[1].split(';').map(Number);
        for (let i = 0; i < n.length; i += 1) {
          if (n[i] === 0) { fg = bg = null; bold = dim = false; } else if (n[i] === 1) bold = true;
          else if (n[i] === 2) dim = true;
          else if (n[i] === 38 && n[i + 1] === 2) { fg = n.slice(i + 2, i + 5); i += 4; } else if (n[i] === 48 && n[i + 1] === 2) { bg = n.slice(i + 2, i + 5); i += 4; }
        }
      } else if (part) {
        const style = [fg && `color:rgb(${fg})`, bg && `background:rgb(${bg})`, bold && 'font-weight:700', dim && 'opacity:.55'].filter(Boolean).join(';');
        html += style ? `<span style="${style}">${escapeHtml(part)}</span>` : escapeHtml(part);
      }
    }
    return html;
  }

  const mix = $derived(estimate.mix.filter((e) => e.percent > 0));
  // Without a mix yet, an environmental charity stands in as the example.
  const charity = $derived(mix[0] ? names[mix[0].id] ?? mix[0].id : names.wwf ?? 'WWF Deutschland');
  const next = $derived(mix[1] ? names[mix[1].id] ?? mix[1].id : null);
  // The moment the bucket is full: what the status line shows, and the notice after the reply.
  const rows = $derived.by(() => {
    const tree = toAnsi('fruit');
    const lines = card({
      configured: true,
      charity,
      charityName: charity,
      next,
      nextName: next,
      amount: estimate.bucket,
      threshold: estimate.bucket,
      progress: 1,
      due: true,
      today: monthlyCents() / 3000,
      donated: 0,
    }, { color: true });
    // Each row is "<reset><tree>  <text>": draw the tree and the text in their
    // own columns, so a long row wraps under its text, not under the tree.
    return lines.map((line, i) => {
      const prefix = `\x1b[0m${tree[i]}  `;
      const text = line.startsWith(prefix) ? line.slice(prefix.length) : line;
      return { tree: ansiToHtml(tree[i] ?? ''), text: ansiToHtml(text) };
    });
  });
  // The tree as the plugin's own SVG of the same sprite: half-block characters
  // leave gaps at a comfortable line height, pixels don't.
  const treeSvg = toSvg('fruit', { size: 64, label: 'The attention tree, bearing fruit' });
  const prompt = 'Make the demo work before the deadline of hackaTUM 2026. Make no mistakes.';
  const notice = $derived(`attention: you've filled a ${formatEuro(estimate.bucket * 100)} bucket for ${charity}. Donate it whenever you like: /attention:donate`);
</script>

<figure class="window" aria-label="Preview: Claude Code with the attention notice and status line">
  <div class="titlebar">
    <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="title">claude · ~/code/hackatum26</span>
  </div>
  <div class="screen">
    <!-- As in Claude Code: the welcome header, the notice in the transcript,
         the input between two rules, the status line and the mode row. -->
    <div class="welcome">
      <!-- Claude Code's welcome mascot, drawn from its half blocks:
            ▐▛███▜▌ / ▝▜█████▛▘ / ▘▘ ▝▝  (2 px per character, 2 rows per line). -->
      <svg class="mascot" viewBox="0 0 16 5" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
        <g fill="#d97757">
          <rect x="2" y="0" width="12" height="1"/>
          <rect x="2" y="1" width="2" height="1"/>
          <rect x="5" y="1" width="6" height="1"/>
          <rect x="12" y="1" width="2" height="1"/>
          <rect x="0" y="2" width="16" height="1"/>
          <rect x="2" y="3" width="12" height="1"/>
          <rect x="3" y="4" width="1" height="1"/>
          <rect x="5" y="4" width="1" height="1"/>
          <rect x="10" y="4" width="1" height="1"/>
          <rect x="12" y="4" width="1" height="1"/>
        </g>
      </svg>
      <div>
        <div><strong>Claude Code</strong> <span class="dim">v2.1</span></div>
        <div class="dim">Opus 5.5 · Claude Pro</div>
        <div class="dim">~/code/hackatum26</div>
      </div>
    </div>
    <p class="notice">{notice}</p>
    <div class="input"><span class="caret">&gt;</span><span>{prompt}<span class="cursor" aria-hidden="true"></span></span></div>
    <p class="own">Opus · ~/code/hackatum26 · main</p>
    <div class="card">
      <span class="tree">{@html treeSvg}</span>
      <div class="lines">
        {#each rows as row, i (i)}<div class="text">{@html row.text}</div>{/each}
      </div>
    </div>
    <p class="mode"><span class="accent">⏵⏵ auto mode on</span> <span class="dim">(shift+tab to cycle)</span></p>
  </div>
</figure>

<style>
  .window { margin: 0; background: #1c1c1a; color: #e8e6df; border: 1px solid #2f3b33; box-shadow: 6px 6px 0 var(--panel-shadow); min-width: 0; }
  .titlebar { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; padding: 9px 12px; background: #2a2a27; border-bottom: 1px solid #34342f; color: #9c9a92; font: 12px/1.2 ui-monospace, Menlo, monospace; }
  .titlebar .title { text-align: center; }
  /* An empty third column keeps the title centered. */
  .titlebar::after { content: ''; width: 46px; }
  .dots { display: flex; gap: 6px; width: 46px; }
  .dots i { width: 10px; height: 10px; border-radius: 50%; background: #55554f; }
  .screen { padding: 20px 20px 18px; font: 14px/1.45 ui-monospace, Menlo, monospace; }
  .own { margin: 12px 0 2px 10ch; opacity: .55; }
  .card { display: grid; grid-template-columns: 8ch minmax(0, 1fr); column-gap: 2ch; align-items: center; }
  .tree { display: block; }
  .tree :global(svg) { display: block; width: 100%; height: auto; }
  .text { white-space: pre-wrap; overflow-wrap: anywhere; }
  .welcome { display: flex; align-items: center; gap: 2ch; margin-bottom: 16px; }
  /* Terminal cells are tall: a half-block pixel is about twice as high as wide. */
  .mascot { width: 8ch; height: 3.6em; flex: none; }
  .welcome strong { font-weight: 700; }
  .dim { color: #9c9a92; }
  .input { display: grid; grid-template-columns: 2ch minmax(0, 1fr); margin-top: 14px; padding: 8px 0; border-block: 1px solid #55554f; color: #e8e6df; }
  .mode { margin: 6px 0 0; }
  .accent { color: #d9a3ff; }
  .caret { color: #9c9a92; }
  .cursor { display: inline-block; width: .6em; height: 1.1em; margin-left: 3px; vertical-align: text-bottom; background: #e8e6df; animation: blink 1.1s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .cursor { animation: none; } }
  @media (max-width: 520px) { .own { margin-left: 0; } .card { grid-template-columns: 6ch minmax(0, 1fr); } }
  .notice { margin: 0; padding-left: 9px; border-left: 2px solid #66bb6a; line-height: 1.45; color: #d8d6cf; }
  @media (max-width: 520px) { .screen { font-size: 12.5px; padding: 14px; } }
</style>
