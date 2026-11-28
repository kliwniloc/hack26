<script>
  import { onMount } from 'svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import Wordmark from './Wordmark.svelte';
  import SiteFooter from './SiteFooter.svelte';

  const siteBase = import.meta.env.BASE_URL;
  const sections = [
    ['getting-started', 'Getting started'],
    ['using-attention', 'Using Attention'],
    ['making-a-donation', 'Making a donation'],
    ['commands', 'Command reference'],
    ['local-data', 'Local data'],
    ['troubleshooting', 'Troubleshooting'],
  ];
  const commands = [
    [['setup'], 'Choose favorites, a rate, a threshold, a counting start, and a giving mode.'],
    [['status'], 'See the balance, tree, and the last 14 days of usage.'],
    [['panel'], 'Open a pane with the tree, balance, activity, and donation controls on supported Claude Code versions.'],
    [['favorites'], 'List charities, use add <id> or remove <id>, or add your own with --custom-name and --custom-iban.'],
    [['config'], 'Show or set the rate, threshold, giving mode, split weights, rounding, status line style, and project exclusions.'],
    [['donate', 'donate cancel'], 'Open the local QR page or discard an open request without clearing the balance.'],
    [['done'], 'Record the transfers in the open request after sending them through your bank.'],
    [['impact'], 'See amounts you recorded by charity and month.'],
    [['history', 'history export'], 'Review recorded transfers or export them as donations.csv.'],
    [['pause', 'resume'], 'Pause or resume counting toward your balance.'],
    [['statusline'], 'Show the status line, install or remove it, or switch to tree, compact, or minimal.'],
    [['demo 10'], 'Add €10 of simulated balance. Use a separate demo setup: this changes the local balance and can produce a payable QR code.'],
    [['help', 'version'], 'See the command overview, installed version, or changelog.'],
  ];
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
        <p>You’ll need Claude Code, Node.js 18 or later on your PATH, and GitHub credentials with access to the private project repository. Attention works in the terminal and the Code tab of Claude Desktop.</p>
        <ol>
          <li>Install using the <a href={`${siteBase}install/`}>copyable prompt</a> or <a href={`${siteBase}install/#manual-install`}>terminal commands</a>.</li>
          <li>Start a new Claude Code session so the plugin’s hooks load.</li>
          <li>Run <code>/attention:setup</code>. Choose your favorite charities, a rate, a reminder threshold, and whether to count from now or from the start of this month. With multiple favorites, choose rotation or splitting.</li>
          <li>After the next reply, look for the tree in the terminal status line. Setup keeps an existing status line and adds Attention after it.</li>
        </ol>
      </section>

      <section id="using-attention" aria-labelledby="usage-title">
        <h2 id="usage-title">Using Attention</h2>
        <p>The tree grows from seed to fruit as your balance approaches the reminder threshold. Run <code>/attention:status</code> to see the balance and the last 14 days of activity. The terminal status line updates after Claude replies; it may not appear in Claude Desktop, where commands and notices are still available.</p>
        <p>Use <code>/attention:statusline compact</code> for a one-line tree or <code>/attention:statusline minimal</code> for one line without the tree. The optional <code>/attention:panel</code> requires Claude Code 2.1.287 or later (Claude Desktop 2.1.286 or later). Without panel support, use the regular status and history commands.</p>
        <h3>How the balance is calculated</h3>
        <p>Attention doesn’t read your bill. It weights input tokens ×1, output ×5, cache writes ×1.25, and cache reads ×0.1. Your rate sets the donation amount per million weighted tokens:</p>
        <dl class="rates">
          <div><dt><code>light</code></dt><dd>€0.02</dd></div>
          <div><dt><code>standard</code> (default)</dt><dd>€0.05</dd></div>
          <div><dt><code>generous</code></dt><dd>€0.15</dd></div>
        </dl>
        <p>For example, 200 million weighted tokens at the standard rate add up to €10. Use <code>/attention:config rate 0.10</code> for a custom rate, or <code>/attention:config threshold 20</code> to change when the reminder appears.</p>
      </section>

      <section id="making-a-donation" aria-labelledby="donation-title">
        <h2 id="donation-title">Making a donation</h2>
        <p><strong>Rotate</strong> gives the full amount to one favorite and advances to the next after you record the transfer. <strong>Split</strong> divides the amount among your favorites, with a separate QR code for each transfer. Switch with <code>/attention:config mode split</code>. Set weights in favorites order, for example <code>/attention:config weights 2,1</code> for two favorites.</p>
        <ol>
          <li>Run <code>/attention:donate</code> to open the local donation page with its GiroCode (SEPA QR code).</li>
          <li>Scan each code inside a compatible banking app. Check the recipient, IBAN, amount, and reference before approving each transfer in your bank.</li>
          <li>Once you’ve sent all transfers in the request, run <code>/attention:done</code> to record them locally. Attention can’t tell whether your bank sent a transfer.</li>
        </ol>
        <p>Changed your mind before sending? <code>/attention:donate cancel</code> drops the request and keeps your balance. It can’t cancel a bank transfer. The <a href={`${siteBase}#configure`}>website’s giving mix</a> is separate from the plugin and offers a <strong>Donate once</strong> link on each charity profile.</p>
      </section>

      <section id="commands" aria-labelledby="commands-title">
        <h2 id="commands-title">Command reference</h2>
        <p>Enter these commands inside a Claude Code session.</p>
        <dl class="commands">
          {#each commands as [names, description] (names[0])}
            <div>
              <dt>{#each names as name}<code>/attention:{name}</code>{/each}</dt>
              <dd>{description}</dd>
            </div>
          {/each}
        </dl>
      </section>

      <section id="local-data" aria-labelledby="data-title">
        <h2 id="data-title">Local data</h2>
        <p>The <code>SessionStart</code>, <code>Stop</code>, and <code>SubagentStop</code> hooks read usage from local Claude Code transcripts. Attention counts each API message once and doesn’t store prompt or reply text. Claude Chat usage, excluded projects, and usage while paused don’t add to your balance. Devices don’t sync.</p>
        <p>Settings, the ledger, and exported history live in <code>~/.config/attention/</code> by default, or <code>%APPDATA%\attention</code> on Windows. Built-in charity accounts ship with the plugin; it doesn’t pull live account details from the website. Verify account details with the charity before sending.</p>
      </section>

      <section id="troubleshooting" aria-labelledby="help-title">
        <h2 id="help-title">Troubleshooting</h2>
        <h3>Claude Code can’t find the plugin</h3>
        <p>Check that Git can clone <code>kliwniloc/hack26</code> with your credentials. In <code>/plugin</code>, look for <code>attention@attention-is-all-they-need</code> in <strong>Installed</strong>, then start a new session. If the commands load but fail, run <code>node --version</code> in your shell and check that Node.js 18 or later is on your PATH.</p>
        <h3>The tree doesn’t show up</h3>
        <p>In the terminal, run <code>/attention:statusline</code> to inspect it or <code>/attention:statusline install</code> to restore it. In the Desktop Code tab, use <code>/attention:status</code> instead.</p>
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
  .docs-body ol { margin: 10px 0; padding-inline-start: 1.4em; }
  .docs-body li + li { margin-top: 6px; }
  code { font: .85em var(--mono); color: var(--ink); background: var(--surface-tint); padding: .12em .34em; overflow-wrap: anywhere; }
  .rates, .commands { margin-block: 14px; border: 1px solid var(--line); background: var(--preview-surface); }
  .rates div, .commands div { padding: 8px 14px; }
  .rates div + div, .commands div + div { border-top: 1px solid var(--line); }
  .rates div { display: flex; justify-content: space-between; gap: 8px; }
  .rates dd, .commands dd { margin: 0; }
  .commands div { display: grid; grid-template-columns: minmax(0, 11.5rem) minmax(0, 1fr); gap: 6px 14px; }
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
