<script>
  import { onMount } from 'svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';

  const siteBase = import.meta.env.BASE_URL;
  const sections = [
    ['getting-started', 'Getting started'],
    ['counting', 'How tokens are counted'],
    ['rates-buckets', 'Rates, buckets and mix'],
    ['making-a-donation', 'Making a donation'],
    ['panel-status-line', 'Panel and status line'],
    ['commands', 'Commands'],
    ['privacy', 'Privacy and data'],
    ['troubleshooting', 'Troubleshooting'],
  ];
  const rates = [
    ['light', '€0.025', '~€5'],
    ['standard (default)', '€0.05', '~€10'],
    ['generous', '€0.10', '~€20'],
    ['committed', '€0.25', '~€50'],
  ];
  const commands = [
    ['/attention:setup', 'Pick favorites, mix, rate, bucket size and counting start. Also sets up the status line.'],
    ['/attention:status', 'Opens the Status pane. `/attention:status text` prints in the chat instead.'],
    ['/attention:panel', 'Opens the Status pane.'],
    ['/attention:impact', 'How much each charity got, per charity and per month.'],
    ['/attention:history', 'Every transfer, newest first. `history export` writes a CSV.'],
    ['/attention:config', 'All settings. `config <key> <value>` changes one: `mix`, `rate`, `bucket`, `statusline`, `exclude`.'],
    ['/attention:favorites', 'Lists all charities. `add <id>` or `remove <id>` changes your favorites.'],
    ['/attention:donate', 'Opens the donation page for the full bucket. `donate cancel` drops an open transfer.'],
    ['/attention:done', 'Records the transfer you sent.'],
    ['/attention:pause', 'Stops counting. Your balance stays.'],
    ['/attention:resume', 'Counts again from now.'],
    ['/attention:statusline', '`install`, `uninstall`, or a style: `tree`, `compact`, `minimal`.'],
    ['/attention:demo', 'Demo only: adds a simulated balance.'],
    ['/attention:help', 'Lists all commands.'],
    ['/attention:version', 'Installed version and what changed.'],
  ];
  // Backticks in the command texts mark code.
  const segments = text => text.split('`').map((part, index) => ({ part, code: index % 2 === 1 }));
  let activeSection = $state('');

  function updateSection() {
    activeSection = window.location.hash.slice(1);
  }

  onMount(() => {
    updateSection();
    if (activeSection) document.getElementById(activeSection)?.scrollIntoView({ behavior: 'instant' });
  });
</script>

<svelte:head>
  <title>Claude Code documentation · Attention</title>
</svelte:head>

<svelte:window onhashchange={updateSection} />

<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="header-inner">
    <a class="wordmark" href={siteBase} aria-label="Attention home"><img src={`${siteBase}tree.svg`} width="21" height="21" alt="" /><span>attention<span class="brand-dot">.</span></span></a>
    <div class="header-actions">
      <SiteNav current="docs" />
      <ThemeToggle />
    </div>
  </div>
</header>

<main id="main" class="docs-page">
  <div class="docs-banner">
    <div class="container banner-inner">
      <div>
        <p class="eyebrow kicker">DOCUMENTATION / CLAUDE CODE</p>
        <h1>Attention for <em>Claude Code.</em></h1>
        <p class="lead">The plugin counts your Claude Code tokens on your computer and turns them into donations. You pay each one yourself with one QR scan in your banking app.</p>
      </div>
      <svg class="doc-art" viewBox="0 0 76 52" shape-rendering="crispEdges" aria-hidden="true">
        <path fill="var(--line)" d="M0 0h76v52H0z" />
        <path fill="var(--surface-tint)" d="M1 1h74v50H1z" />
        <path fill="var(--surface)" d="M7 7h62v38H7z" />
        <path fill="var(--line)" d="M7 7h62v7H7z" />
        <path fill="var(--leaf)" d="M10 10h1v1h-1zM13 10h1v1h-1zM16 10h1v1h-1zM14 22h2v2h2v2h2v2h-2v2h-2v2h-2v-2h2v-2h2v-2h-2v-2h-2zM23 30h9v2h-9zM52 18h3v4h3v4h-2v2h4v4h-2v2h4v4H45v-4h4v-2h-2v-4h4v-2h-2v-4h3z" />
        <path fill="var(--tree-trunk)" d="M52 38h3v4h-3z" />
      </svg>
    </div>
  </div>

  <div class="container docs-layout">
    <aside class="docs-sidebar">
      <nav aria-labelledby="docs-nav-title">
        <p class="eyebrow" id="docs-nav-title">On this page</p>
        <ol>
          {#each sections as [id, label], index (id)}
            <li><a href={`#${id}`} aria-current={activeSection === id ? 'location' : undefined}><span aria-hidden="true">0{index + 1}</span>{label}</a></li>
          {/each}
        </ol>
      </nav>
    </aside>

    <article class="docs-body" aria-label="Using the Attention plugin">
      <p class="callout"><strong>No server, no account, no payment provider.</strong> Attention runs on your computer. The money goes straight from your bank account to the charity. Attention never touches it.</p>

      <section id="getting-started" aria-labelledby="start-title">
        <h2 id="start-title">Getting started</h2>
        <p>You need Claude Code and Node.js 18 or later. To install the plugin, run these two commands in a terminal:</p>
        <pre><code>claude plugin marketplace add kliwniloc/hack26
claude plugin install attention@attention-is-all-they-need</code></pre>
        <p>Inside a Claude Code session, <code>/plugin marketplace add</code> and <code>/plugin install</code> do the same. You can also copy a ready-made prompt from the <a href={`${siteBase}install/`}>Install</a> page.</p>
        <ol>
          <li><strong>Start a new session</strong> so the plugin’s hooks load.</li>
          <li><strong>Run <code>/attention:setup</code>.</strong> Pick your favorite charities, their mix, a rate, a bucket size and when counting starts.</li>
          <li><strong>Keep coding.</strong> Your balance grows after every reply. When a bucket is full, the tree bears fruit and Attention reminds you to donate.</li>
        </ol>
      </section>

      <section id="counting" aria-labelledby="counting-title">
        <h2 id="counting-title">How tokens are counted</h2>
        <p>Attention reads the usage numbers from your Claude Code transcripts in <code>~/.claude/projects/**/*.jsonl</code>. That covers every session and every subagent. Each API response is counted once, even when a resumed session copies it into a new file. Only usage after your counting start is counted, and nothing while paused or in excluded projects.</p>
        <p>Not every token costs the same, so Attention weights them like typical API list prices:</p>
        <div class="example">
          <p class="eyebrow">Weights per token</p>
          <dl>
            <div><dt>Input</dt><dd>×1</dd></div>
            <div><dt>Cache write</dt><dd>×1.25</dd></div>
            <div><dt>Cache read</dt><dd>×0.1</dd></div>
            <div><dt>Output</dt><dd>×5</dd></div>
          </dl>
        </div>
        <p>The sum is your <strong>weighted tokens</strong>. They keep your donation roughly in line with what the same usage would cost on the API.</p>
        <h3>Why cache reads dominate</h3>
        <p>On every turn, Claude Code sends the whole conversation again. Most of it comes from the prompt cache, so cache reads are often more than 90% of your raw tokens. At ×0.1 they still matter, but far less than their raw count suggests.</p>
        <h3>Why other tools show different numbers</h3>
        <p>Tools count different things. Some add up all raw tokens, cache reads included, which gives very large numbers. Some show only input plus output, which gives small ones. Attention shows weighted tokens, which sit in between. None of them is wrong; they measure different things.</p>
      </section>

      <section id="rates-buckets" aria-labelledby="rates-title">
        <h2 id="rates-title">Rates, buckets and mix</h2>
        <h3>Rate</h3>
        <p>The rate is what you give per 1 million weighted tokens. Pick a preset or any custom amount. To change it, run <code>/attention:config rate generous</code>.</p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Preset</th><th>Per 1M weighted tokens</th><th>At 200M a month</th></tr></thead>
            <tbody>
              {#each rates as [name, rate, month] (name)}
                <tr><td>{name}</td><td>{rate}</td><td>{month}</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
        <h3>Buckets</h3>
        <p>Your balance fills a bucket of a fixed size: €5, €10, €20, €50 or a custom amount. The default is €10. To change it, run <code>/attention:config bucket 20</code>.</p>
        <p>Each bucket goes to one charity, which you see while the bucket fills. After you donate it, the next bucket goes to the favorite that is furthest behind its target share. That is the one with the largest gap in euros between its target share of all donations so far and what it got.</p>
        <p>If more than one bucket is full, you donate one bucket. The rest carries over to the next one.</p>
        <h3>Mix</h3>
        <p>The mix sets a target percentage for each favorite. The percentages add up to 100. Over time, each favorite gets close to its share. Set the mix in <code>/attention:setup</code> or change it with <code>/attention:config mix</code>.</p>
        <p>When you add or remove a favorite, the other favorites are rebalanced proportionally, so the mix still adds up to 100.</p>
      </section>

      <section id="making-a-donation" aria-labelledby="donation-title">
        <h2 id="donation-title">Making a donation</h2>
        <ol>
          <li><strong>Run <code>/attention:donate</code>.</strong> Your browser opens the charity’s <a href={`${siteBase}donate/`}>donation page</a> on this website, with the bucket amount filled in. The panel and the terminal also show the QR code locally.</li>
          <li><strong>Scan the GiroCode</strong> (an EPC QR code) with your banking app. It fills in the recipient, IBAN, amount and the reference the charity asks for.</li>
          <li><strong>Check the details and approve</strong> the transfer in your bank.</li>
          <li><strong>Run <code>/attention:done</code></strong> to record it. Attention can’t see your bank, so this is your confirmation.</li>
        </ol>
        <p>Changed your mind? Run <code>/attention:donate cancel</code>. Nothing is recorded, and your balance stays.</p>
        <p>In Germany, a bank statement is enough proof for donations up to €300. For your tax records, <code>/attention:history export</code> writes all transfers to a CSV file.</p>
        <h3>Charities</h3>
        <p>The 22 charities come from the catalog bundled with the plugin (<code>plugins/attention/data/charities.json</code>). This website serves the same catalog. The list updates when you update or reinstall the plugin. Custom charities with your own IBAN aren’t supported.</p>
      </section>

      <section id="panel-status-line" aria-labelledby="panel-title">
        <h2 id="panel-title">Panel and status line</h2>
        <h3>The panel</h3>
        <p>The panel is a Claude Code mod. It needs Claude Code 2.1.287 or later, or the Desktop app 2.1.286 or later.</p>
        <ul>
          <li><strong><code>/attention:panel</code></strong> and <strong><code>/attention:status</code></strong> open the Status pane: the tree, your balance, a 14-day chart, and Donate. While a transfer is open, it shows Done and Cancel instead.</li>
          <li><strong><code>/attention:impact</code></strong>, <strong><code>/attention:history</code></strong> and <strong><code>/attention:config</code></strong> open their own panes. The app shows them as tabs.</li>
        </ul>
        <p>With arguments, such as <code>/attention:impact text</code>, or on a Claude Code without mod support, the commands print in the chat instead.</p>
        <h3>The status line</h3>
        <p>The status line shows a three-row card with a pixel tree that grows as your bucket fills. Pick a style with <code>/attention:statusline tree</code>, <code>compact</code> or <code>minimal</code>. If you already have a status line, Attention keeps it and adds the tree below. <code>/attention:statusline uninstall</code> brings back your own.</p>
        <p>The status line is a terminal feature. In the Desktop app, use the panel instead.</p>
      </section>

      <section id="commands" aria-labelledby="commands-title">
        <h2 id="commands-title">Commands</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Command</th><th>What it does</th></tr></thead>
            <tbody>
              {#each commands as [name, text] (name)}
                <tr><td><code>{name}</code></td><td>{#each segments(text) as { part, code }, index (index)}{#if code}<code>{part}</code>{:else}{part}{/if}{/each}</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>

      <section id="privacy" aria-labelledby="privacy-title">
        <h2 id="privacy-title">Privacy and data</h2>
        <p>Attention stores only token counts. It never stores your prompts or Claude’s answers. Nothing leaves your computer except when you open a donation page.</p>
        <p>Your data lives in <code>~/.config/attention/</code> (on Windows, <code>%APPDATA%\attention</code>). To delete all of it, run <code>node "&lt;plugin folder&gt;/scripts/attention.mjs" reset --yes</code>. <code>/attention:version</code> shows the plugin folder.</p>
      </section>

      <section id="troubleshooting" aria-labelledby="help-title">
        <h2 id="help-title">Troubleshooting</h2>
        <h3>Nothing is counted</h3>
        <p>Start a new session after you install the plugin, so its hooks load. Check that counting isn’t paused and that the project isn’t excluded in <code>/attention:config</code>.</p>
        <h3>The status line doesn’t show</h3>
        <p>Run <code>/attention:statusline install</code>. It shows after the next reply. In the Desktop app, the status line isn’t available; use <code>/attention:panel</code>.</p>
        <h3>The panel doesn’t open</h3>
        <p>Update Claude Code to 2.1.287 or later (Desktop app: 2.1.286). Until then, the commands print in the chat.</p>
        <h3>Manage or remove the plugin</h3>
        <p>Use the <strong>Installed</strong> tab in <code>/plugin</code> to update, disable or uninstall it. Run <code>/attention:statusline uninstall</code> first to get your own status line back. See <a href="https://code.claude.com/docs/en/plugins/install">Claude Code’s plugin guide</a> for more help.</p>
      </section>
    </article>
  </div>
</main>

<style>
  .docs-page { min-height: calc(100svh - 72px); background: var(--paper); }
  .docs-banner { background: var(--paper-alt); border-bottom: 1px solid var(--line); }
  .banner-inner, .docs-layout { max-width: 1080px; }
  .banner-inner { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding-block: clamp(30px, 5vw, 60px); }
  .kicker, .docs-sidebar .eyebrow, .example .eyebrow { color: var(--leaf); }
  .banner-inner h1, .docs-body h2 { font-family: var(--heading); font-variation-settings: 'SOFT' 65; letter-spacing: -.045em; }
  h1 { font-size: clamp(38px, 6vw, 72px); line-height: 1.02; margin: 10px 0 14px; }
  h1 em { color: var(--leaf); }
  .lead { max-width: 55ch; color: var(--muted); font-size: clamp(16px, 1.6vw, 19px); line-height: 1.55; }
  .doc-art { width: clamp(116px, 18vw, 176px); flex: none; color: var(--leaf); }
  .docs-layout { display: grid; grid-template-columns: minmax(0, 224px) minmax(0, 1fr); align-items: start; gap: clamp(24px, 5vw, 68px); padding-block: clamp(24px, 5vw, 52px) 72px; }
  .docs-sidebar { position: sticky; top: 18px; border: 1px solid var(--line); background: var(--surface); padding: 16px; box-shadow: 3px 3px var(--panel-shadow); }
  .docs-sidebar ol { list-style: none; padding: 0; margin: 10px 0 0; }
  .docs-sidebar a { display: flex; align-items: baseline; gap: 8px; border-left: 2px solid transparent; padding: 8px; font-size: 14px; }
  .docs-sidebar a span { color: var(--leaf); font: 10px var(--mono); }
  .docs-sidebar a:hover, .docs-sidebar a[aria-current='location'] { background: var(--surface-tint); border-left-color: var(--leaf); }
  .docs-body { max-width: 68ch; line-height: 1.65; }
  .callout { background: var(--surface-tint); border-left: 3px solid var(--line-strong); padding: 12px 16px; }
  .docs-body section { border-bottom: 1px solid var(--line); padding-block: 22px 26px; scroll-margin-top: 12px; }
  .docs-body section:last-child { border: 0; padding-bottom: 0; }
  .docs-body h2 { font-size: clamp(28px, 3.2vw, 40px); line-height: 1.15; margin-bottom: 10px; }
  .docs-body h3 { font-size: 17px; line-height: 1.4; margin-block: 16px 4px; }
  .docs-body section p, .docs-body li { color: var(--muted); }
  .docs-body section p + p, .docs-body section :is(ol, ul, pre, .table-wrap) + p { margin-top: 10px; }
  .docs-body section a { color: var(--leaf); text-decoration: underline; text-underline-offset: .2em; }
  .docs-body li strong { color: var(--ink); }
  .docs-body ol, .docs-body ul { margin: 10px 0 0; padding-inline-start: 1.4em; }
  .docs-body li + li { margin-top: 6px; }
  code { font: .85em var(--mono); color: var(--ink); background: var(--surface-tint); padding: .12em .34em; }
  pre { margin-block: 12px; padding: 12px 16px; overflow-x: auto; background: var(--preview-surface); border: 1px solid var(--line); }
  pre code { display: block; padding: 0; background: none; white-space: pre; line-height: 1.6; }
  .table-wrap { margin-block: 12px; overflow-x: auto; border: 1px solid var(--line); }
  table { width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.5; }
  th, td { padding: 8px 12px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--line); }
  th { color: var(--ink); background: var(--surface-tint); font: 600 11px var(--mono); letter-spacing: .04em; text-transform: uppercase; }
  td { color: var(--muted); }
  tbody tr:last-child td { border-bottom: 0; }
  td:first-child { white-space: nowrap; }
  .example { margin-block: 14px; padding: 12px 16px; background: var(--preview-surface); border: 1px solid var(--line); }
  .example dl { margin: 6px 0 0; }
  .example dl div { display: flex; justify-content: space-between; gap: 8px; font: 13px/1.5 var(--mono); padding-block: 4px; }
  .example dd { margin: 0; white-space: nowrap; }
  @media (max-width: 740px) {
    .docs-layout { grid-template-columns: minmax(0, 1fr); }
    .docs-sidebar { position: static; }
    .docs-sidebar ol { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 560px) { .doc-art { display: none; } }
  @media (max-width: 350px) { .docs-sidebar ol { grid-template-columns: minmax(0, 1fr); } }
</style>
