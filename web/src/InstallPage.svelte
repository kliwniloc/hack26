<script>
  import InstallWorkshop from './InstallWorkshop.svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import Wordmark from './Wordmark.svelte';
  import SiteFooter from './SiteFooter.svelte';
  import { hasMix, setupArgs } from './estimate.svelte.js';

  const siteBase = import.meta.env.BASE_URL;
  const repository = 'kliwniloc/hack26';
  const repositoryUrl = `https://github.com/${repository}`;
  const marketplaceAdd = `claude plugin marketplace add ${repository}`;
  const pluginInstall = 'claude plugin install attention@attention-is-all-they-need --scope user';
  const terminalCommands = `${marketplaceAdd}\n${pluginInstall}`;
  // With a giving mix from the home page, Claude also runs the setup step right
  // after installing, so the plugin starts with the visitor's choices.
  const setupStep = $derived(hasMix()
    ? `After installing, set it up with my choices from the website: find the plugin folder with claude plugin list, then run node "<plugin folder>/scripts/attention.mjs" setup ${setupArgs()}. If you can't run it, tell me to start a new Claude Code session and run /attention:setup ${setupArgs()} instead. Don't create a donation request.`
    : `Check with claude plugin list. Tell me to start a new Claude Code session and run /attention:setup. Don't change my giving settings or create a donation request.`);
  const prompt = $derived(`Help me install “Attention is all They need”, the Claude Code donation reminder plugin.

Use only the default branch of ${repositoryUrl}. Check that Node.js 18 or newer is on my PATH. Read .claude-plugin/marketplace.json and verify that attention@attention-is-all-they-need points to ./plugins/attention. If you can't access or verify the package, stop and explain why. Don't substitute another plugin.

Before making changes, show me the package, the commands below, and what the SessionStart, Stop, and SubagentStop hooks do. Explain that /attention:setup can also add a local status line. Wait for my approval to register the marketplace and install:
${terminalCommands}

Skip registration if the same source is already registered. If that marketplace name points to a different repo or branch, stop and explain the conflict. Don't bypass permissions or run an install script.

Check with claude plugin list. ${setupStep} If you can't run the commands, show me how to run them myself.`);

  let promptText = $state();
  let copyStatus = $state('');

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      copyStatus = 'Prompt copied.';
    } catch {
      const selection = window.getSelection();
      if (selection && promptText) {
        const range = document.createRange();
        range.selectNodeContents(promptText);
        selection.removeAllRanges();
        selection.addRange(range);
        copyStatus = 'Prompt selected. Use your browser’s copy command.';
      } else {
        copyStatus = 'Couldn’t copy the prompt. Select and copy it manually.';
      }
    }
  }
</script>

<svelte:head>
  <title>Install with Claude Code · Attention</title>
</svelte:head>

<a class="skip" href="#main">Skip to content</a>
<header class="site-header" id="top">
  <div class="header-inner">
    <Wordmark />
    <div class="header-actions">
      <SiteNav current="install" />
      <ThemeToggle />
    </div>
  </div>
</header>

<main id="main" class="install-page">
  <div class="workshop-backdrop" aria-hidden="true">
    <div class="workshop-art"><InstallWorkshop /></div>
  </div>
  <div class="container install-content">
    <section class="intro" aria-labelledby="install-title">
      <p class="eyebrow kicker">THE WORKSHOP <span aria-hidden="true">/</span> CLAUDE CODE</p>
      <h1 id="install-title">Install with <em>a prompt.</em></h1>
      <p class="lead">Add Attention to Claude Code. It counts tokens locally and grows a pixel tree as you work toward your next donation.</p>
      <p class="notice"><strong>Before you start:</strong> You’ll need Claude Code, Node.js 18 or later on your PATH, and GitHub credentials with access to the <a class="docs-link" href={repositoryUrl}>private project repository</a>.</p>
    </section>

    <section class="setup" aria-labelledby="setup-title">
      <div class="setup-copy">
        <h2 id="setup-title">From here to your terminal.</h2>
        <ol>
          <li><strong>Copy the prompt.</strong> It names the project source and asks Claude Code to check what the plugin adds.</li>
          <li><strong>Paste it into Claude Code.</strong> Start a session in your terminal and send it as a normal message.</li>
          <li><strong>Review and approve.</strong> Claude Code should show you the package, hooks, and exact commands before installing.</li>
          <li><strong>Plant your tree.</strong> Start a new session and run <code>/attention:setup</code> to choose favorites, a rate, and a reminder threshold.</li>
        </ol>
        <a class="docs-link" href={`${siteBase}docs/#getting-started`}>Read the Attention docs <span aria-hidden="true">→</span></a>
      </div>
      <div class="prompt-card">
        <div class="prompt-bar">
          <h3 class="eyebrow" id="prompt-title"><span aria-hidden="true">❯</span> Setup prompt</h3>
          <button type="button" class="button button-bright" onclick={copyPrompt}>Copy prompt</button>
        </div>
        <pre aria-labelledby="prompt-title" bind:this={promptText}>{prompt}</pre>
        <p class="copy-status" role="status">{copyStatus}</p>
      </div>
    </section>

    <section class="manual" id="manual-install" aria-labelledby="manual-title">
      <h2 id="manual-title">Install from the terminal</h2>
      <p>Prefer to run the commands yourself? Review the package in <a class="docs-link" href={repositoryUrl}>the project repository</a>, then add the marketplace and install Attention for your user account:</p>
      <pre><code>{terminalCommands}</code></pre>
      <p>Start a new Claude Code session so the hooks load, then run <code>/attention:setup</code>. If the marketplace can’t be added, check that Git can clone the repository with your GitHub credentials.</p>
      <a class="docs-link" href="https://code.claude.com/docs/en/plugins/install">Claude Code’s plugin guide <span aria-hidden="true">↗</span></a>
    </section>
  </div>
</main>

<SiteFooter />

<style>
  .install-page { position: relative; isolation: isolate; min-height: calc(100svh - 72px); background: var(--paper); }
  .workshop-backdrop { position: absolute; z-index: -1; inset: 0 0 auto; height: clamp(340px, 36vw, 465px); overflow: hidden; background: var(--paper-alt); pointer-events: none; }
  .workshop-art { position: absolute; inset: 0 0 0 auto; width: min(68%, 830px); mask-image: linear-gradient(90deg, transparent 0%, #000 36%); }
  .workshop-backdrop::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, var(--paper), transparent 23%), linear-gradient(90deg, var(--paper-alt) 14%, color-mix(in srgb, var(--paper-alt) 87%, transparent) 41%, transparent 74%); }
  .install-content { max-width: 1100px; padding-block: clamp(36px, 7vw, 90px) 72px; }
  .intro { max-width: min(58%, 590px); }
  .setup { display: grid; gap: clamp(24px, 5vw, 64px); }
  .kicker { color: var(--leaf); }
  .kicker span { margin-inline: 4px; }
  h1, h2 { font-family: var(--heading); font-variation-settings: 'SOFT' 65; letter-spacing: -.045em; }
  h1 { font-size: clamp(44px, 6.2vw, 78px); line-height: .99; margin: 14px 0 16px; }
  h1 em { color: var(--leaf); display: inline-block; }
  .lead { max-width: 40ch; color: var(--muted); font-size: clamp(16px, 1.8vw, 19px); line-height: 1.55; }
  .notice { max-width: 50ch; margin-top: 20px; padding: 10px 13px; border-left: 3px solid var(--line-strong); background: var(--surface-tint); color: var(--muted); font-size: 13px; line-height: 1.5; }
  .notice strong { color: var(--ink); }
  .setup { grid-template-columns: minmax(0, .65fr) minmax(0, 1.35fr); align-items: start; margin-top: clamp(38px, 7vw, 78px); }
  h2 { font-size: clamp(30px, 3.6vw, 44px); line-height: 1.05; }
  ol { padding-inline-start: 1.6em; margin-block: 18px; }
  li { color: var(--muted); line-height: 1.55; padding-inline-start: 4px; }
  li + li { margin-top: 11px; }
  li::marker, li strong { color: var(--ink); }
  .docs-link { color: var(--leaf); font-size: 14px; text-decoration: underline; text-underline-offset: .2em; }
  .prompt-card { border: 1px solid var(--line-strong); background: var(--preview-surface); box-shadow: 4px 4px var(--panel-shadow); }
  .prompt-bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 10px clamp(12px, 3vw, 18px); background: var(--surface-tint); border-bottom: 1px solid var(--line); }
  .prompt-bar h3 { color: var(--leaf); }
  .prompt-bar h3 span { margin-inline-end: 4px; }
  .prompt-bar .button { min-height: 40px; padding: 8px 12px; box-shadow: none; }
  pre { margin: 0; padding: 16px clamp(12px, 3vw, 20px) 8px; font: 13px/1.65 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
  .copy-status { min-height: 1.4em; margin: 4px clamp(12px, 3vw, 20px) 12px; color: var(--leaf); font-size: 13px; }
  .manual { margin-top: clamp(34px, 6vw, 68px); padding: clamp(14px, 3vw, 24px); scroll-margin-top: 12px; border: 1px solid var(--line); background: var(--preview-surface); }
  .manual p { max-width: 66ch; margin-block: 12px; color: var(--muted); line-height: 1.55; }
  .manual pre { padding: 12px; background: var(--surface-tint); }
  .notice a, .manual p a { font-size: inherit; }
  .install-content code { font-family: var(--mono); overflow-wrap: anywhere; }
  @media (max-width: 760px) {
    .intro { max-width: 490px; }
    .setup { grid-template-columns: minmax(0, 1fr); }
    .workshop-backdrop { height: 370px; }
    .workshop-art { right: -18%; width: max(85%, 520px); }
    .workshop-backdrop::after { background: linear-gradient(0deg, var(--paper), transparent 27%), linear-gradient(90deg, var(--paper-alt), color-mix(in srgb, var(--paper-alt) 79%, transparent) 57%, color-mix(in srgb, var(--paper-alt) 40%, transparent)); }
  }
</style>
