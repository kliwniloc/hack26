<script>
  let { href = import.meta.env.BASE_URL } = $props();
</script>

<a class="wordmark" {href} aria-label="Attention home">
  <svg viewBox="0 0 16 16" width="21" height="21" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor">
    <path d="M7 1h2v2h2v2h2v2h-2v1h2v2h2v2H1v-2h2V8h2V7H3V5h2V3h2z" />
    <path d="M7 3h1v2H7v2H5V5h2zM6 8h2v1H6v1H4V9h2z" fill="var(--tree-highlight)" />
    <path d="M7 12h2v3H7z" fill="var(--tree-trunk)" />
  </svg>
  <span>attention<span class="brand-dot">.</span></span>
</a>
