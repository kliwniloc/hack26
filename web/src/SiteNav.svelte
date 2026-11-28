<script>
  let { current } = $props();
  const siteBase = import.meta.env.BASE_URL;
</script>

<nav class="site-nav" aria-label="Main navigation">
  <a href={`${siteBase}docs/`} aria-current={current === 'docs' ? 'page' : undefined}>Docs</a>
  <a href={`${siteBase}install/`} aria-current={current === 'install' ? 'page' : undefined}>Install</a>
</nav>

<style>
  .site-nav { display: flex; align-items: center; gap: clamp(6px, 1vw, 12px); }
  a { display: inline-block; padding: 10px clamp(8px, 1.2vw, 14px); border: 1px solid var(--line-strong); color: var(--leaf); font: 11px/1.4 var(--mono); text-transform: uppercase; letter-spacing: .09em; }
  a:hover, a[aria-current='page'] { background: var(--solid); border-color: var(--solid); color: var(--solid-ink); }
  @media (max-width: 380px) {
    .site-nav { gap: 4px; }
    a { padding-inline: 6px; letter-spacing: .03em; }
  }
</style>
