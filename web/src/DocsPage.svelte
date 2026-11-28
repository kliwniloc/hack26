<script>
  import { onMount } from 'svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import Wordmark from './Wordmark.svelte';
  import SiteFooter from './SiteFooter.svelte';

  const siteBase = import.meta.env.BASE_URL;
  const sections = [
    ['getting-started', 'Getting started'],
    ['counting', 'How tokens are counted'],
    ['rates-buckets', 'Rates, buckets and mix'],
    ['making-a-donation', 'Making a donation'],
    ['panel-status-line', 'Panel and status line'],
    ['commands', 'Command reference'],
    ['local-data', 'Privacy and local data'],
    ['troubleshooting', 'Troubleshooting'],
  ];
  const rates = [
    ['light', '€0.025', '~€5'],
    ['standard', '€0.05', '~€10'],
    ['generous', '€0.10', '~€20'],
    ['committed', '€0.25', '~€50'],
  ];
  // Backticks in a description mark code.
  const commands = [
    [['setup'], 'Choose favorites, their mix, a rate, a bucket size, and when counting starts. Also sets up the status line.'],
    [['status'], 'Open the Status pane: tree, balance, the last 14 days, and Donate. `/attention:status text` prints in the chat instead.'],
    [['panel'], 'Open the Status pane.'],
    [['impact'], 'See how much each charity got, by charity and by month.'],
    [['history', 'history export'], 'Review recorded transfers, newest first, or export them as `donations.csv`.'],
    [['config'], 'Show all settings. `config <key> <value>` changes one: `rate`, `bucket`, `mix`, `statusline`, `exclude`, or `site`.'],
    [['favorites'], 'List all charities. Use `add <id>` or `remove <id>` to change your favorites.'],
    [['donate', 'donate cancel'], 'Open the donation page for the full bucket, or drop an open transfer without clearing the balance.'],
    [['done'], 'Record the transfer after you sent it through your bank.'],
    [['pause', 'resume'], 'Pause counting, or count again from now. Your balance stays.'],
    [['statusline'], 'Show the status line, `install` or `uninstall` it, or switch to `tree`, `compact`, or `minimal`.'],
    [['demo 10'], 'Add €10 of simulated balance. Use a separate demo setup: this changes the local balance and can produce a payable QR code.'],
    [['help', 'version'], 'See the command overview, installed version, or changelog.'],
  ];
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
<header class="site-header" id="top">
  <div class="header-inner">
    <Wordmark />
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
        <p class="lead">Count Claude Code tokens on your computer, grow a pixel tree, and get a reminder when your next donation is due. You choose the charities and send each transfer from your own bank.</p>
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
      <p class="callout">You can use the giving tools on this site without installing the plugin.</p>

      <section id="getting-started" aria-labelledby="start-title">
        <h2 id="start-title">Getting started</h2>
        <p>You’ll need Claude Code, Node.js 18 or later on your PATH, and GitHub credentials with access to the private project repository. Attention works in the terminal and the Code tab of Claude Desktop. There’s no server, no account, and no payment provider: the money goes straight from your bank to the charity.</p>
        <ol>
          <li>Install using the <a href={`${siteBase}install/`}>copyable prompt</a> or <a href={`${siteBase}install/#manual-install`}>terminal commands</a>.</li>
          <li>Start a new Claude Code session so the plugin’s hooks load.</li>
          <li>Run <code>/attention:setup</code>. Choose your favorite charities and their mix, a rate, a bucket size, and whether to count from now or from the start of this month.</li>
          <li>After the next reply, look for the tree in the terminal status line. Setup keeps an existing status line and adds Attention after it.</li>
        </ol>
        <p>You can also pass everything at once, for example <code>/attention:setup --mix msf:50,unicef:50 --rate standard --bucket 10 --since month</code>. Use <code>--favorites msf,unicef</code> instead of <code>--mix</code> for an even split.</p>
      </section>

      <section id="counting" aria-labelledby="counting-title">
        <h2 id="counting-title">How tokens are counted</h2>
        <p>Attention doesn’t read your bill. It reads the usage numbers in your Claude Code transcripts, <code>~/.claude/projects/**/*.jsonl</code>. That covers every session and every subagent. Each API response counts once, even when a resumed session copies it into a new file.</p>
        <p>Not every token costs the same, so Attention weights them like typical API list prices: input tokens ×1, cache writes ×1.25, cache reads ×0.1, and output ×5. The sum is your <strong>weighted tokens</strong>.</p>
        <h3>Why cache reads dominate</h3>
        <p>On every turn, Claude Code sends the whole conversation again. Most of it comes from the prompt cache, so cache reads are often more than 90% of your raw tokens. At ×0.1, they count far less than their raw number suggests.</p>
        <h3>Why other tools show different numbers</h3>
        <p>Tools count different things. Some add up all raw tokens, cache reads included, which gives very large numbers. Others show only input plus output, which gives small ones. Attention shows weighted tokens, which sit in between.</p>
      </section>

      <section id="rates-buckets" aria-labelledby="rates-title">
        <h2 id="rates-title">Rates, buckets and mix</h2>
        <h3>Rate</h3>
        <p>Your rate sets the donation amount per million weighted tokens. The monthly amounts assume about 200 million weighted tokens a month:</p>
        <dl class="rates">
          {#each rates as [name, rate, month] (name)}
            <div><dt><code>{name}</code>{#if name === 'standard'} (default){/if}</dt><dd>{rate} <span>{month} a month</span></dd></div>
          {/each}
        </dl>
        <p>Use <code>/attention:config rate generous</code> to pick a preset, or <code>/attention:config rate 0.08</code> for a custom rate.</p>
        <h3>Buckets</h3>
        <p>Your balance fills a bucket of a fixed size: €5, €10 (default), €20, €50, or a custom amount. Change it with <code>/attention:config bucket 20</code>. When the bucket is full, the tree bears fruit. After that reply, a notice tells you once that the bucket is ready. Until you donate it, every new session starts with a short reminder.</p>
        <p>Each bucket goes to one charity, which you see while the bucket fills. After you donate it, the next bucket goes to the favorite with the largest gap, in euros, between its target share of all donations so far and what it got. If more than one bucket is full, you donate one bucket and the rest carries over.</p>
        <h3>Mix</h3>
        <p>The mix sets a target percentage for each favorite, adding up to 100. Over time, each favorite gets close to its share. Change it with <code>/attention:config mix msf:50,unicef:30,welthungerhilfe:20</code>. When you add or remove a favorite, the others are rebalanced proportionally.</p>
      </section>

      <section id="making-a-donation" aria-labelledby="donation-title">
        <h2 id="donation-title">Making a donation</h2>
        <ol>
          <li>Run <code>/attention:donate</code>. Your browser opens the charity’s donation page on this website, with the bucket amount and the charity’s requested reference filled in. The panel and the terminal also show the GiroCode (SEPA QR code) locally.</li>
          <li>Scan the code inside a compatible banking app. Check the recipient, IBAN, amount, and reference before approving the transfer in your bank.</li>
          <li>Once you’ve sent it, run <code>/attention:done</code> to record it locally. Attention can’t tell whether your bank sent a transfer.</li>
        </ol>
        <p>Changed your mind before sending? <code>/attention:donate cancel</code> drops the request and keeps your balance. It can’t cancel a bank transfer.</p>
        <p>In Germany, a bank statement is enough proof for donations up to €300. <code>/attention:history export</code> writes all transfers to a CSV file for your tax records.</p>
        <h3>Charities</h3>
        <p>The 22 charities come from the catalog bundled with the plugin, <code>plugins/attention/data/charities.json</code>. This website serves the same catalog. The plugin’s list updates when you update or reinstall it. Custom charities with your own IBAN aren’t supported. The <a href={`${siteBase}#configure`}>website’s giving mix</a> is separate from the plugin and offers a <strong>Donate once</strong> link on each charity profile.</p>
      </section>

      <section id="panel-status-line" aria-labelledby="panel-title">
        <h2 id="panel-title">Panel and status line</h2>
        <h3>The panel</h3>
        <p>The panel is a Claude Code mod. It requires Claude Code 2.1.287 or later (Claude Desktop 2.1.286 or later).</p>
        <ul>
          <li><code>/attention:panel</code> and <code>/attention:status</code> open the Status pane: the tree, your balance, a 14-day chart, and Donate. While a transfer is open, it shows Done and Cancel instead.</li>
          <li><code>/attention:impact</code>, <code>/attention:history</code>, and <code>/attention:config</code> open their own panes, which the app shows as tabs.</li>
        </ul>
        <p>With arguments, such as <code>/attention:impact text</code>, or without panel support, the commands print in the chat instead.</p>
        <h3>The status line</h3>
        <p>The status line shows a three-row card with a pixel tree that grows as your bucket fills. It updates after Claude replies. Use <code>/attention:statusline compact</code> for a one-line tree or <code>/attention:statusline minimal</code> for one line without the tree. The status line is a terminal feature; in Claude Desktop, use the panel.</p>
      </section>

      <section id="commands" aria-labelledby="commands-title">
        <h2 id="commands-title">Command reference</h2>
        <p>Enter these commands inside a Claude Code session.</p>
        <dl class="commands">
          {#each commands as [names, description] (names[0])}
            <div>
              <dt>{#each names as name}<code>/attention:{name}</code>{/each}</dt>
              <dd>{#each segments(description) as { part, code }, index (index)}{#if code}<code>{part}</code>{:else}{part}{/if}{/each}</dd>
            </div>
          {/each}
        </dl>
      </section>

      <section id="local-data" aria-labelledby="data-title">
        <h2 id="data-title">Privacy and local data</h2>
        <p>The <code>SessionStart</code>, <code>Stop</code>, and <code>SubagentStop</code> hooks read usage from local Claude Code transcripts. Attention stores only token counts, never prompt or reply text. Claude Chat usage, excluded projects, and usage while paused don’t add to your balance. Devices don’t sync.</p>
        <p>Settings, the ledger, and exported history live in <code>~/.config/attention/</code> by default, or <code>%APPDATA%\attention</code> on Windows. Nothing leaves your computer except the charity and amount in the donation page link. Verify account details with the charity before sending.</p>
      </section>

      <section id="troubleshooting" aria-labelledby="help-title">
        <h2 id="help-title">Troubleshooting</h2>
        <h3>Claude Code can’t find the plugin</h3>
        <p>Check that Git can clone <code>kliwniloc/hack26</code> with your credentials. In <code>/plugin</code>, look for <code>attention@attention-is-all-they-need</code> in <strong>Installed</strong>, then start a new session. If the commands load but fail, run <code>node --version</code> in your shell and check that Node.js 18 or later is on your PATH.</p>
        <h3>Nothing is counted</h3>
        <p>Start a new session after installing so the hooks load. Check in <code>/attention:config</code> that counting isn’t paused and the project isn’t excluded.</p>
        <h3>The tree doesn’t show up</h3>
        <p>In the terminal, run <code>/attention:statusline</code> to inspect it or <code>/attention:statusline install</code> to restore it. In the Desktop Code tab, use <code>/attention:panel</code> instead.</p>
        <h3>The panel doesn’t open</h3>
        <p>Update Claude Code to 2.1.287 or later (Claude Desktop 2.1.286 or later). Until then, the commands print in the chat.</p>
        <h3>Remove Attention</h3>
        <p>Before uninstalling, run <code>/attention:statusline uninstall</code> to remove the tree and restore your previous status line. Then uninstall Attention from <strong>Installed</strong> in <code>/plugin</code>. Local history is separate; export it first if you plan to delete the local data folder.</p>
      </section>
    </article>
  </div>
</main>

<SiteFooter />

<style>
  .docs-page { min-height: calc(100svh - 72px); background: var(--paper); }
  .docs-banner { background: var(--paper-alt); border-bottom: 1px solid var(--line); }
  .banner-inner, .docs-layout { max-width: 1080px; }
  .banner-inner { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding-block: clamp(30px, 5vw, 60px); }
  .kicker, .docs-sidebar .eyebrow { color: var(--leaf); }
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
  .docs-body section p + p { margin-top: 10px; }
  .docs-body section a { color: var(--leaf); text-decoration: underline; text-underline-offset: .2em; }
  .docs-body ol, .docs-body ul { margin: 10px 0; padding-inline-start: 1.4em; }
  .docs-body li + li { margin-top: 6px; }
  code { font: .85em var(--mono); color: var(--ink); background: var(--surface-tint); padding: .12em .34em; overflow-wrap: anywhere; }
  .rates, .commands { margin-block: 14px; border: 1px solid var(--line); background: var(--preview-surface); }
  .rates div, .commands div { padding: 8px 14px; }
  .rates div + div, .commands div + div { border-top: 1px solid var(--line); }
  .rates div { display: flex; justify-content: space-between; gap: 8px; }
  .rates dd, .commands dd { margin: 0; }
  .rates dd span { margin-inline-start: 10px; color: var(--muted); font-size: 14px; }
  .commands div { display: grid; grid-template-columns: minmax(0, 12.5rem) minmax(0, 1fr); gap: 6px 14px; }
  .commands dt { display: flex; flex-direction: column; align-items: start; gap: 4px; }
  .commands dd { color: var(--muted); font-size: 14px; }
  @media (max-width: 500px) { .commands div { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 740px) {
    .docs-layout { grid-template-columns: minmax(0, 1fr); }
    .docs-sidebar { position: static; }
    .docs-sidebar ol { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 560px) { .doc-art { display: none; } }
  @media (max-width: 350px) { .docs-sidebar ol { grid-template-columns: minmax(0, 1fr); } }
</style>
