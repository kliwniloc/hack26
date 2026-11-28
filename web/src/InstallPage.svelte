<script>
  import InstallWorkshop from './InstallWorkshop.svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';

  const siteBase = import.meta.env.BASE_URL;
  const prompt = `Help me install “Attention is all They need”, a donation reminder for Claude Code.

Use only the project's GitHub repository, https://github.com/kliwniloc/hack26. Check whether it publishes a Claude Code marketplace (.claude-plugin/marketplace.json) that lists the Attention plugin. If you can't verify that entry and its package in the repo, stop and tell me the plugin isn't available to install. Don't create a replacement or install a similarly named plugin.

If the package is available, show me the source, what it adds (including any hooks), and the exact commands. Ask me to confirm before making changes. Once I approve, use Claude Code's plugin manager:
  claude plugin marketplace add kliwniloc/hack26
  claude plugin install <plugin>@<marketplace> --scope user
Replace the placeholders with the names from the manifest. Skip adding the marketplace if that same source is already registered. Don't bypass permission prompts or use third-party install scripts.

Verify the installation with claude plugin list. Tell me if I need /reload-plugins or a new session. If you can't run the commands, give them to me to run instead.`;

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
<header class="site-header">
  <div class="header-inner">
    <a class="wordmark" href={siteBase} aria-label="Attention home"><img src={`${siteBase}tree.svg`} width="21" height="21" alt="" /><span>attention<span class="brand-dot">.</span></span></a>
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
      <p class="lead">Paste the prompt into Claude Code and ask it to walk you through adding Attention, a small reminder to give back as you build.</p>
      <p class="notice"><strong>Preview · Plugin not published yet.</strong> The prompt checks for the official package before installing anything.</p>
    </section>

    <section class="setup" aria-labelledby="setup-title">
      <div class="setup-copy">
        <h2 id="setup-title">From here to your terminal.</h2>
        <ol>
          <li><strong>Copy the prompt.</strong> It names the project source and asks Claude Code to check what the plugin adds.</li>
          <li><strong>Paste it into Claude Code.</strong> Start a session in your terminal and send it as a normal message.</li>
          <li><strong>Review before installing.</strong> If the package is available, Claude Code should show you the commands and wait for your approval.</li>
        </ol>
        <a class="docs-link" href="https://code.claude.com/docs/en/plugins/install">Claude Code’s plugin guide <span aria-hidden="true">↗</span></a>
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
  </div>
</main>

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
  @media (max-width: 760px) {
    .intro { max-width: 490px; }
    .setup { grid-template-columns: minmax(0, 1fr); }
    .workshop-backdrop { height: 370px; }
    .workshop-art { right: -18%; width: max(85%, 520px); }
    .workshop-backdrop::after { background: linear-gradient(0deg, var(--paper), transparent 27%), linear-gradient(90deg, var(--paper-alt), color-mix(in srgb, var(--paper-alt) 79%, transparent) 57%, color-mix(in srgb, var(--paper-alt) 40%, transparent)); }
  }
</style>
