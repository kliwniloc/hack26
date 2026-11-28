<script>
  import { onMount } from 'svelte';

  const key = 'attention-theme';
  let theme = $state('light');
  let nextTheme = $derived(theme === 'dark' ? 'light' : 'dark');

  function apply(value) {
    theme = value;
    const root = document.documentElement;
    root.dataset.theme = value;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--chrome').trim());
  }

  onMount(() => {
    apply(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  });

  function toggle() {
    const value = nextTheme;
    apply(value);
    try { localStorage.setItem(key, value); } catch {}
  }
</script>

<button type="button" class="theme-toggle" onclick={toggle} aria-label="Switch to {nextTheme} mode" title="Switch to {nextTheme} mode">
  <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
    {#if theme === 'dark'}
      <circle cx="10" cy="10" r="3.5" />
      <path d="M10 1.5v3m0 11v3m8.5-8.5h-3m-11 0h-3m14.5-6-2.1 2.1m-7.8 7.8L4 16M16 16l-2.1-2.1M6.1 6.1 4 4" />
    {:else}
      <path d="M16.8 12.5A7.3 7.3 0 0 1 7.5 3.2a7.4 7.4 0 1 0 9.3 9.3Z" />
    {/if}
  </svg>
</button>

<style>
  .theme-toggle { width: 42px; height: 42px; display: grid; place-items: center; flex: 0 0 auto; padding: 0; border: 1px solid var(--line-strong); background: var(--surface); color: var(--leaf); }
  .theme-toggle:hover { background: var(--surface-tint); }
  @media (max-width: 650px) {
    .theme-toggle { width: 38px; height: 38px; }
  }
</style>
