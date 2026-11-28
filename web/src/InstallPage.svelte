<script>
  import InstallWorkshop from './InstallWorkshop.svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import Wordmark from './Wordmark.svelte';

  const siteBase = import.meta.env.BASE_URL;
  const repository = 'kliwniloc/hack26';
  const repositoryUrl = `https://github.com/${repository}`;
  const marketplaceAdd = `claude plugin marketplace add ${repository}`;
  const prompt = `Help me install “Attention is all They need”, a donation reminder for Claude Code.

Use only the default branch of ${repositoryUrl}. Read .claude-plugin/marketplace.json and inspect the listed Attention package before installing anything. If you can't verify the marketplace entry and package, stop and explain why. Don't substitute another plugin.

Show me the source, the plugin's skills and hooks (including what the hooks run), and the exact commands. Get my approval before registering the marketplace or installing. Use only Claude Code's plugin manager:
  ${marketplaceAdd}
  claude plugin install <plugin>@<marketplace> --scope user
Use the exact names from the manifest, not placeholders. Skip registration if the same default-branch marketplace is already registered. If the marketplace name is registered to a different source or branch, stop and explain the conflict. Don't bypass permissions or run third-party install scripts.

Check the result with claude plugin list and tell me how to reload or start a new session. If you can't run the commands, give them to me to run instead.`;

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
      <p class="lead">Paste the prompt into Claude Code and ask it to walk you through adding Attention, a small reminder to give back as you build.</p>
      <p class="notice"><strong>Before you start:</strong> You’ll need Claude Code and access to the <a class="docs-link" href={repositoryUrl}>project’s GitHub repository</a>.</p>
    </section>

    <section class="setup" aria-labelledby="setup-title">
      <div class="setup-copy">
        <h2 id="setup-title">From here to your terminal.</h2>
        <ol>
          <li><strong>Copy the prompt.</strong> It names the project source and asks Claude Code to check what the plugin adds.</li>
          <li><strong>Paste it into Claude Code.</strong> Start a session in your terminal and send it as a normal message.</li>
          <li><strong>Review before installing.</strong> Claude Code should show you the source, any hooks it runs, and the exact commands, then wait for your approval.</li>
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

    <details class="manual" id="manual-install">
      <summary>Install from the terminal instead</summary>
      <ol>
        <li>Review the Attention package and its hooks in the <a class="docs-link" href={repositoryUrl}>project repository</a>. If you can’t verify the package, stop here.</li>
        <li>Add the marketplace to Claude Code from your shell:
          <pre><code>{marketplaceAdd}</code></pre>
        </li>
        <li>In a Claude Code session, open <code>/plugin</code> and find the Attention entry from that marketplace in <strong>Discover</strong>. Install it at <strong>user</strong> scope. If the verified entry isn’t listed, don’t choose a similarly named plugin.</li>
        <li>Check the <strong>Installed</strong> tab. Follow Claude Code’s reload instructions, or start a new session.</li>
      </ol>
      <a class="docs-link" href="https://code.claude.com/docs/en/plugins/install">Claude Code’s plugin guide <span aria-hidden="true">↗</span></a>
    </details>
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
  .manual { margin-top: 32px; padding: 14px clamp(12px, 3vw, 20px); border: 1px solid var(--line); background: var(--preview-surface); }
  .manual summary { color: var(--leaf); font-weight: 700; cursor: pointer; }
  .manual pre { margin-top: 8px; padding: 10px 12px; background: var(--surface-tint); }
  .notice a { font-size: inherit; }
  .manual code { font-family: var(--mono); overflow-wrap: anywhere; }
  @media (max-width: 760px) {
    .intro { max-width: 490px; }
    .setup { grid-template-columns: minmax(0, 1fr); }
    .workshop-backdrop { height: 370px; }
    .workshop-art { right: -18%; width: max(85%, 520px); }
    .workshop-backdrop::after { background: linear-gradient(0deg, var(--paper), transparent 27%), linear-gradient(90deg, var(--paper-alt), color-mix(in srgb, var(--paper-alt) 79%, transparent) 57%, color-mix(in srgb, var(--paper-alt) 40%, transparent)); }
  }
</style>
