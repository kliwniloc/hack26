<script>
  import Wordmark from './Wordmark.svelte';

  let { home = false } = $props();
</script>

<footer class:home>
  <div class="meadow" aria-hidden="true">
    <svg viewBox="0 0 384 28" shape-rendering="crispEdges" focusable="false">
      <defs>
        <path id="footer-tuft" d="M0 13V10H2V7H0V5H3V7H4V3H3V1H5V4H6V8H7V5H8V3H10V5H9V9H11V7H13V9H11V13Z" />
        <path id="footer-sedge" d="M0 14V11H2V8H1V6H3V8H4V3H3V0H5V4H6V10H7V6H8V3H10V5H9V8H11V7H13V9H11V11H9V14Z" />
        <g id="footer-bloom">
          <path class="stems" d="M4 4H5V8H7V7H9V8H7V9H5V13H4V10H2V9H1V8H3V9H4Z" />
          <path class="petal" d="M3 0H6V2H8V4H6V6H3V4H1V2H3Z" />
          <path class="pollen" d="M4 2H6V4H4Z" />
        </g>
        <g id="footer-mushroom">
          <path class="stalk" d="M4 4H6V9H4ZM10 7H11V10H10Z" />
          <path class="cap" d="M0 4V2H2V1H7V2H8V4H9V5H0ZM8 7V6H9V5H12V6H13V8H8Z" />
          <path class="cap-glint" d="M2 2H5V3H2ZM10 6H12V7H10Z" />
        </g>

        <g id="footer-meadow-strip">
          <path class="far-bank" d="M0 19H14V18H28V20H43V19H56V21H75V19H92V18H112V20H128V21H148V19H166V18H183V20H198V21H219V19H237V18H251V19H270V20H289V18H304V17H321V19H336V20H349V18H365V17H384V28H0Z" />
          <g class="grass-soft">
            <use href="#footer-sedge" x="7" y="8" />
            <use href="#footer-tuft" transform="translate(60 9) scale(-1 1)" />
            <use href="#footer-tuft" x="78" y="9" />
            <use href="#footer-sedge" x="121" y="8" />
            <use href="#footer-tuft" x="161" y="8" />
            <use href="#footer-tuft" transform="translate(208 10) scale(-1 1)" />
            <use href="#footer-sedge" transform="translate(240 7) scale(-1 1)" />
            <use href="#footer-tuft" x="273" y="10" />
            <use href="#footer-sedge" x="303" y="7" />
            <use href="#footer-tuft" x="335" y="10" />
            <use href="#footer-sedge" transform="translate(379 6) scale(-1 1)" />
          </g>
          <g>
            <use href="#footer-bloom" x="35" y="9" />
            <use href="#footer-bloom" class="warm" x="88" y="8" />
            <use href="#footer-bloom" x="151" y="6" />
            <use href="#footer-bloom" class="warm" x="175" y="10" />
            <use href="#footer-bloom" x="246" y="7" />
            <use href="#footer-bloom" class="warm" x="322" y="8" />
            <use href="#footer-mushroom" x="61" y="14" />
            <use href="#footer-mushroom" x="211" y="13" />
            <use href="#footer-mushroom" x="352" y="12" />
          </g>
          <g class="grass-near">
            <use href="#footer-tuft" x="22" y="11" />
            <use href="#footer-sedge" transform="translate(109 10) scale(-1 1)" />
            <use href="#footer-tuft" x="141" y="11" />
            <use href="#footer-tuft" transform="translate(194 11) scale(-1 1)" />
            <use href="#footer-tuft" x="234" y="11" />
            <use href="#footer-sedge" x="289" y="10" />
            <use href="#footer-tuft" x="316" y="11" />
            <use href="#footer-tuft" x="369" y="10" />
          </g>
          <path class="near-bank" d="M0 24H17V22H34V21H46V22H60V23H78V24H93V23H103V21H118V22H133V24H144V22H156V21H170V22H190V24H207V22H226V21H245V22H264V24H283V23H291V21H306V22H323V24H336V22H351V21H363V22H378V23H384V28H0Z" />
          <path class="grass-soft" d="M19 23h5v1h-5zM48 22h3v1h-3zM80 24h4v1h-4zM113 22h6v1h-6zM159 22h3v1h-3zM174 24h4v1h-4zM205 24h4v1h-4zM228 22h5v1h-5zM272 24h4v1h-4zM305 22h5v1h-5zM341 23h4v1h-4zM356 22h4v1h-4z" />
          <path class="footing" d="M0 26H26V25H48V26H71V27H103V26H125V25H151V26H183V27H208V26H229V25H253V26H283V27H303V26H333V25H354V26H384V28H0Z" />
        </g>
        <!-- Mirror the next strip so the grass and banks meet without a seam. -->
        <pattern id="footer-meadow-pattern" width="768" height="28" patternUnits="userSpaceOnUse">
          <use href="#footer-meadow-strip" />
          <use href="#footer-meadow-strip" transform="translate(768 0) scale(-1 1)" />
        </pattern>
      </defs>
      <rect class="meadow-fill" height="28" fill="url(#footer-meadow-pattern)" />
    </svg>
  </div>

  <div class="container footer-inner">
    <Wordmark href={home ? '#top' : undefined} />
    <span class="tagline">Made for people who build.</span>
    <a class="back-top" href="#top">Back to top <span aria-hidden="true">↑</span></a>
  </div>
</footer>

<style>
  footer { background: var(--chrome); color: var(--muted); }
  .footer-inner { min-height: 76px; display: flex; align-items: center; justify-content: space-between; gap: 16px; font-size: 14px; }
  .footer-inner :global(.wordmark) { color: var(--ink); }
  .back-top { display: inline-flex; gap: 8px; align-items: center; min-height: 44px; font: 400 11px/1.4 var(--mono); text-transform: uppercase; letter-spacing: .09em; }
  .back-top:hover { color: var(--leaf); }
  .back-top span { font-size: 17px; }

  .meadow {
    --meadow-height: clamp(60px, 7vw, 94px);
    --meadow-sky: var(--paper);
    --far-bank: #e4e9d4;
    --grass-soft: #b2c29a;
    --grass-near: #839a6f;
    --near-bank: #d8e1c7;
    --petal: #fff9e2;
    --pollen: #ac7e3d;
    --warm-petal: #dda86c;
    --cap: #a5654d;
    --cap-glint: #cb9471;
    --stalk: #b8a584;
    overflow: hidden;
    background: var(--meadow-sky);
  }
  .home .meadow { --meadow-sky: var(--paper-alt); }
  :global([data-theme='dark']) .meadow {
    --far-bank: #203b2b;
    --grass-soft: #375842;
    --grass-near: #527055;
    --near-bank: #233e2e;
    --petal: #d8d1a0;
    --pollen: #ac824b;
    --warm-petal: #bd9261;
    --cap: #a46952;
    --cap-glint: #c88a69;
    --stalk: #96896c;
  }
  /* Center one strip at its natural aspect ratio, then let the pattern continue past it. */
  .meadow svg {
    display: block;
    position: relative;
    left: 50%;
    transform: translateX(-50%);
    width: calc(var(--meadow-height) * 384 / 28);
    height: var(--meadow-height);
    overflow: visible;
  }
  .meadow-fill { x: -50vw; width: calc(100vw + 384px); }
  .far-bank { fill: var(--far-bank); }
  .grass-soft { fill: var(--grass-soft); }
  .grass-near, .stems { fill: var(--grass-near); }
  .near-bank { fill: var(--near-bank); }
  .footing { fill: var(--chrome); }
  .petal { fill: var(--bloom-color, var(--petal)); }
  .warm { --bloom-color: var(--warm-petal); }
  .pollen { fill: var(--pollen); }
  .cap { fill: var(--cap); }
  .cap-glint { fill: var(--cap-glint); }
  .stalk { fill: var(--stalk); }

  @media (max-width: 650px) {
    .meadow { --meadow-height: 47px; }
    .footer-inner { flex-wrap: wrap; min-height: 0; gap: 0 12px; padding-block: 4px 16px; }
    .tagline { order: 1; width: 100%; }
  }
  @media (forced-colors: active) { .meadow { display: none; } }
</style>
