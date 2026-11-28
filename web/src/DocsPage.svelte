<script>
  import { onMount } from 'svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';

  const siteBase = import.meta.env.BASE_URL;
  const sections = [
    ['getting-started', 'Getting started'],
    ['using-attention', 'Using Attention'],
    ['making-a-donation', 'Making a donation'],
    ['troubleshooting', 'Troubleshooting'],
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
        <p class="lead">Turn a share of your AI coding spend into a giving goal. This guide covers setup, what a reminder will look like, and how to give on your own terms.</p>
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
      <p class="callout"><strong>Plugin preview.</strong> Attention isn’t published as a Claude Code plugin yet. You can preview the install prompt and try the giving tools on the website today. The reminder workflow below describes what’s planned.</p>

      <section id="getting-started" aria-labelledby="start-title">
        <h2 id="start-title">Getting started</h2>
        <p>You’ll need Claude Code running locally. When the plugin is published, install it from the project’s Claude Code marketplace:</p>
        <ol>
          <li>Open <a href={`${siteBase}install/`}>Install</a> and select <strong>Copy prompt</strong>.</li>
          <li>Paste it into a Claude Code session as a regular message. Claude Code should check the project’s repository for the plugin package.</li>
          <li>Review the source, the proposed commands, and anything the plugin adds, such as hooks. Approve the installation only if you want it enabled for your user account.</li>
          <li>Open <code>/plugin</code> and check the <strong>Installed</strong> tab. If Claude Code says a reload is needed, follow its instructions or start a new session.</li>
        </ol>
      </section>

      <section id="using-attention" aria-labelledby="usage-title">
        <h2 id="usage-title">Using Attention</h2>
        <p>The plugin is designed to use available Claude Code usage data to estimate what you spent on AI coding. You choose a percentage of that estimate as your giving goal. A reminder will suggest an amount; it won’t charge you or schedule a transfer.</p>
        <div class="example">
          <p class="eyebrow">Example monthly reminder</p>
          <dl>
            <div><dt>Estimated AI spend</dt><dd>€50.00</dd></div>
            <div><dt>Giving goal</dt><dd>5%</dd></div>
            <div><dt>Suggested donation</dt><dd>€2.50</dd></div>
          </dl>
        </div>
        <p>Try the <a href={`${siteBase}#demo`}>reminder preview</a> to see how changing your spend or percentage changes the suggestion. You can plan how to split the amount in the <a href={`${siteBase}#configure`}>giving mix</a>.</p>
      </section>

      <section id="making-a-donation" aria-labelledby="donation-title">
        <h2 id="donation-title">Making a donation</h2>
        <p>Decide whether, when, and how much to give. On the website, choose a charity’s bank-transfer link or open its profile and select <strong>Donate once</strong>. Each transfer goes directly to one charity.</p>
        <p>Enter or change the amount, then copy the bank details or use the QR scanner in a compatible banking app. Review the recipient, IBAN, and amount before approving the transfer in your bank.</p>
      </section>

      <section id="troubleshooting" aria-labelledby="help-title">
        <h2 id="help-title">Troubleshooting</h2>
        <h3>Claude Code can’t find the plugin</h3>
        <p>During the preview, that’s expected. The setup prompt asks Claude Code to stop if it can’t verify the package. Don’t substitute a similarly named plugin.</p>
        <h3>Manage or remove it after installing</h3>
        <p>Use the <strong>Installed</strong> tab in <code>/plugin</code> to review the plugin and its scope, or to disable or uninstall it. See <a href="https://code.claude.com/docs/en/plugins/install">Claude Code’s plugin guide</a> for more help.</p>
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
  .docs-body section p + p { margin-top: 10px; }
  .docs-body section a { color: var(--leaf); text-decoration: underline; text-underline-offset: .2em; }
  .docs-body li strong { color: var(--ink); }
  .docs-body ol { margin: 10px 0 0; padding-inline-start: 1.4em; }
  .docs-body li + li { margin-top: 6px; }
  code { font: .85em var(--mono); color: var(--ink); background: var(--surface-tint); padding: .12em .34em; }
  .example { margin-block: 14px; padding: 12px 16px; background: var(--preview-surface); border: 1px solid var(--line); }
  .example dl { margin: 6px 0 0; }
  .example dl div { display: flex; justify-content: space-between; gap: 8px; font: 13px/1.5 var(--mono); padding-block: 4px; }
  .example dl div:last-child { border-top: 1px solid var(--line); padding-top: 8px; color: var(--leaf); font-weight: 700; }
  .example dd { margin: 0; white-space: nowrap; }
  @media (max-width: 740px) {
    .docs-layout { grid-template-columns: minmax(0, 1fr); }
    .docs-sidebar { position: static; }
    .docs-sidebar ol { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 560px) { .doc-art { display: none; } }
  @media (max-width: 350px) { .docs-sidebar ol { grid-template-columns: minmax(0, 1fr); } }
</style>
