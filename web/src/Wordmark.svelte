<script>
  let { href = import.meta.env.BASE_URL } = $props();
</script>

<a class="wordmark" {href} aria-label="Attention home">
  <img src={`${import.meta.env.BASE_URL}tree.svg`} width="24" height="24" alt="" />
  <span>attention<span class="brand-dot">.</span></span>
</a>
