<script>
  import { onMount } from 'svelte';
  import GivingConfigurator from './GivingConfigurator.svelte';
  import SiteNav from './SiteNav.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import Wordmark from './Wordmark.svelte';
  import { loadCharityCatalog } from './charity-catalog.js';
  import ReminderPreview from './ReminderPreview.svelte';
  import { formatEuro } from './giving.js';
  import { buckets, daysPerBucket, estimate, monthlyCents, profiles, rates } from './estimate.svelte.js';

  const siteBase = import.meta.env.BASE_URL;
  let catalogRequest = $state(loadCharityCatalog(siteBase));
  const steps = [
    { title: 'Count your tokens', icon: 'terminal', text: 'The Claude Code plugin counts the tokens you use, on your own computer. Nothing is sent anywhere.' },
    { title: 'Pick a rate', icon: 'percent', text: 'Choose a few cents per million tokens and a bucket size. Your usage fills the bucket as you code.' },
    { title: 'Get a gentle nudge', icon: 'heart', text: 'When a bucket is full, Attention lets you know. You donate it with one QR scan, whenever you like.' },
  ];
  const fireflies = [
    [8, 55, 1, 7, 5], [16, 71, 2, 6, 3], [21, 56, 1, 8, 5], [25, 77, 3, 9, 1],
    [29, 66, 2, 8, 6], [35, 72, 2, 6, 2], [38, 86, 1, 9, 4], [43, 62, 2, 9, 2],
    [45, 79, 3, 7, 5], [52, 69, 1, 8, 3], [57, 82, 3, 8, 4], [59, 59, 2, 9, 2],
    [63, 73, 2, 6, 1], [68, 83, 1, 7, 5], [71, 68, 2, 8, 3], [74, 58, 2, 6, 1],
    [80, 73, 3, 8, 3], [84, 62, 2, 7, 1], [90, 72, 2, 9, 6], [93, 52, 1, 8, 4],
  ];
  // Draw each sprite on the clearing's pixel grid, with stair steps instead of diagonal edges.
  const cloudSprites = {
    broad: [
      'M0 13H4V10H10V6H16V4H22V6H25V3H29V0H37V2H42V5H46V8H51V11H55V13H59V17H52V19H8V18H0Z',
      'M3 13H7V10H10V6H16V4H22V6H25V3H29V0H37V2H42V5H46V8H51V11H55V14H49V15H34V16H19V15H10V16H3Z',
    ],
    medium: [
      'M0 9H4V7H9V4H14V2H19V0H27V2H31V5H36V8H40V10H43V13H36V15H7V14H0Z',
      'M3 9H7V7H9V4H14V2H19V0H27V2H31V5H36V8H40V11H33V12H21V13H9V12H3Z',
    ],
    small: [
      'M0 8H4V6H8V3H13V1H18V0H23V2H26V5H30V7H33V10H28V12H6V11H0Z',
      'M3 8H6V6H8V3H13V1H18V0H23V2H26V5H30V8H25V9H17V10H6V9H3Z',
    ],
  };
  const clouds = [
    [49, 46, 'broad', 126, 56, 11], [146, 28, 'medium', 107, 45, 9], [274, 31, 'small', 147, 67, 8],
    [352, 51, 'broad', 134, 72, 11], [86, 83, 'small', 110, 44, 8], [369, 93, 'small', 121, 50, 9],
  ];
  const birds = [[0, 0, 0], [-15, 5, .16], [14, -5, .31]];
  const ripples = [
    ['M208 172h8m3 0h4', 7, 2], ['M235 178h16m3 0h4', 6, 4],
    ['M205 185h9m3 0h13', 8, 1], ['M227 193h17', 6, 3],
    ['M244 204h12m4 0h6', 9, 5], ['M196 214h16m4 0h8', 8, 4],
    ['M228 232h17m4 0h7', 9, 2],
  ];
  const titleTop = 'Attention is all';
  const titleBottom = 'They need.';
  const titleLength = titleTop.length + titleBottom.length;
  let paused = $state(false);
  let typed = $state(0);
  let showCursor = $state(true);
  let typingTimer;
  let hero, sceneArt, heroContent, heroTitle;
  let birdLaneY = $state();
  let birdRiseFactor = $state(1);

  function positionBirdLane() {
    const art = sceneArt.getBoundingClientRect();
    if (!art.height) return;
    // Fit the wing frames (-5 to +8 art units) between the hero edge and title.
    // Flatten the flight's 17-unit climb when the art is cropped to a short sky.
    const inArt = y => (y - art.top) * 256 / art.height;
    const top = inArt(hero.getBoundingClientRect().top + 8);
    const bottom = inArt(heroTitle.getBoundingClientRect().top - 12);
    const rise = Math.min(17, Math.max(0, Math.floor(bottom - top - 15)));
    const minY = Math.ceil(top + 5 + rise);
    const maxY = Math.floor(bottom - 8);
    birdRiseFactor = rise / 17;
    birdLaneY = Math.min(maxY, Math.max(76, minY));
  }

  function finishTitle() {
    clearTimeout(typingTimer);
    typed = titleLength;
    showCursor = false;
  }

  function typeNext() {
    if (typed === titleLength) {
      finishTitle();
      return;
    }
    typed += 1;
    const delay = typed === titleTop.length ? 150 : typed === titleLength ? 380 : 44;
    typingTimer = setTimeout(typeNext, delay);
  }

  function toggleScene() {
    paused = !paused;
    if (paused) finishTitle();
  }

  onMount(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      paused = motion.matches;
      if (paused) finishTitle();
    };
    sync();
    if (!paused) typingTimer = setTimeout(typeNext, 230);
    motion.addEventListener('change', sync);
    positionBirdLane();
    const observer = new ResizeObserver(positionBirdLane);
    observer.observe(hero);
    observer.observe(sceneArt);
    observer.observe(heroContent, { box: 'border-box' });
    observer.observe(heroTitle);
    return () => {
      observer.disconnect();
      clearTimeout(typingTimer);
      motion.removeEventListener('change', sync);
    };
  });
</script>

{#snippet arrow(direction = 'diagonal')}
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
    {#if direction === 'down'}<path d="M8 2v11m-4-4 4 4 4-4" />
    {:else if direction === 'up'}<path d="M8 14V3m-4 4 4-4 4 4" />
    {:else}<path d="M4 12l8-8M5 4h7v7" />{/if}
  </svg>
{/snippet}

{#snippet pixelIcon(name)}
  <svg viewBox="0 0 16 16" width="34" height="34" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor">
    {#if name === 'terminal'}
      <path d="M1 2h14v2h1v10H0V4h1zm1 3v7h12V5z" fill-rule="evenodd"/><path d="M4 6h2v1h1v1h1v1H7v1H6v1H4V9h2V8H4zm5 4h3v1H9z"/>
    {:else if name === 'percent'}
      <path d="M2 2h4v4H2zm1 1v2h2V3zm7 7h4v4h-4zm1 1v2h2v-2z" fill-rule="evenodd"/><path d="M12 2h2v2h-2v2h-2v2H8v2H6v2H4v2H2v-2h2v-2h2V8h2V6h2V4h2z"/>
    {:else if name === 'sprout'}
      <path d="M8 16V9H5V8H3V6H2V3h4v1h2v2h1V4h2V3h3v4h-1v2h-3v7z"/>
    {:else}
      <path d="M2 2h4v2h4V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z"/>
      <path d="M2 4h2v2H2z" fill="var(--pixel-shine, #f2f5e7)"/>
    {/if}
  </svg>
{/snippet}

{#snippet titleLine(text, start, last = false)}
  <span class="title-line" aria-hidden="true">
    <span class="title-measure">{text}</span>
    <span class="title-typed">{text.slice(0, Math.max(0, typed - start))}{#if showCursor && typed >= start && (last || typed < start + text.length)}<span class="title-cursor"></span>{/if}</span>
  </span>
{/snippet}

{#snippet catalogStatus(failed)}
  <section class="section catalog-status" aria-labelledby="catalog-status-title">
    <div class="container section-heading">
      <p class="eyebrow section-index"><span>03</span> GIVING CONFIGURATOR</p>
      <h2 id="catalog-status-title">Build your giving <em>mix.</em></h2>
      <p role="status">{failed ? 'The charity catalog is temporarily unavailable.' : 'Loading the charity catalog…'}</p>
      {#if failed}
        <button type="button" class="button button-bright" onclick={() => { catalogRequest = loadCharityCatalog(siteBase); }}>Try again</button>
      {/if}
    </div>
  </section>
{/snippet}

<a class="skip" href="#main">Skip to content</a>

<header class="site-header" id="top">
  <div class="header-inner">
    <Wordmark href="#top" />
    <div class="header-actions">
      <SiteNav />
      <ThemeToggle />
    </div>
  </div>
</header>

<main id="main">
  <section class="hero" aria-labelledby="hero-title" bind:this={hero} class:paused>
    <div class="scene" aria-hidden="true">
      <div class="scene-art" bind:this={sceneArt}>
        <svg viewBox="0 0 432 256" shape-rendering="crispEdges">
          <defs>
            <mask id="day-sky-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="432" height="256" style="mask-type: luminance">
              <image href={`${siteBase}clearing-day-sky-mask.png`} width="432" height="256" />
            </mask>
          </defs>
          <g class="day-sky-effects" mask="url(#day-sky-mask)">
            <g class="scene-clouds">
              {#each clouds as [x, y, sprite, duration, delay, range]}
                <g transform="translate({x} {y})">
                  <g class="scene-cloud" style:--cloud-duration="{duration}s" style:--cloud-delay="-{delay}s" style:--cloud-range="{range}px">
                    <path fill="#d8e7dc" d={cloudSprites[sprite][0]} />
                    <path fill="#f9f6e3" d={cloudSprites[sprite][1]} />
                  </g>
                </g>
              {/each}
            </g>
            {#if birdLaneY !== undefined}
              <g transform="translate(0 {birdLaneY})">
                <g class="bird-flight" style:--bird-rise={birdRiseFactor}>
                  {#each birds as [x, y, delay]}
                    <g transform="translate({x} {y})" style:--wing-delay="-{delay}s">
                      <path class="bird-wing" d="M0 0h2v1h1v1h1V1h1V0h2v1H5v1H4v1H3V2H2V1H0z" />
                      <path class="bird-wing bird-wing-down" d="M3 0h1v1h1v1h2v1H5V2H4V1H3v1H2v1H0V2h2V1h1z" />
                    </g>
                  {/each}
                </g>
              </g>
            {/if}
          </g>
          <g class="ripples" fill="none">
            {#each ripples as [d, speed, delay]}
              <path {d} style:--speed="{speed}s" style:--delay="-{delay}s" />
            {/each}
          </g>
          <g class="chimney-smoke">
            {#each [0, 3, 6] as delay}
              <path d="M346 167h3v2h-3zM347 166h1v1h-1z" style:--delay="-{delay}s" />
            {/each}
          </g>
        </svg>
      </div>
    </div>
    <div class="flies" aria-hidden="true">
      {#each fireflies as [x, y, size, speed, delay]}
        <i style:left="{x}%" style:top="{y}%" style:--size="{size}px" style:--speed="{speed}s" style:--delay="-{delay}s"></i>
      {/each}
    </div>

    <div class="hero-content" bind:this={heroContent}>
      <h1 id="hero-title" bind:this={heroTitle} aria-label="{titleTop} {titleBottom}">
        {@render titleLine(titleTop, 0)}
        <em>{@render titleLine(titleBottom, titleTop.length, true)}</em>
      </h1>
      <p class="hero-description">Turn a little of what you spend on AI coding into a habit of giving. Pick a rate, get a gentle reminder when a bucket is full, and donate on your own terms.</p>
      <div class="hero-actions">
        <a class="button button-bright" href={`${siteBase}install/`}>Install {@render arrow()}</a>
        <a class="button button-outline" href="#how">See how it works {@render arrow('down')}</a>
      </div>
    </div>

    <div class="scene-bar">
      <span class="scene-caption"><span>01</span> / THE CLEARING</span>
      <a class="scroll-link" href="#how">Scroll to explore {@render arrow('down')}</a>
      <button class="motion-toggle" type="button" onclick={toggleScene} aria-label={paused ? 'Play scene animation' : 'Pause scene animation'}>
        {#if paused}
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M3 1l8 5-8 5z"/></svg> Play scene
        {:else}
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 2h3v8H2zm5 0h3v8H7z"/></svg> Pause scene
        {/if}
      </button>
    </div>
  </section>

  <section class="how section" id="how" aria-labelledby="how-title">
    <div class="container">
      <div class="section-heading">
        <p class="eyebrow section-index"><span>01</span> HOW IT WORKS</p>
        <h2 id="how-title">From tokens to <em>good.</em></h2>
        <p>A small giving habit that fits into the tools you already use.</p>
      </div>
      <div class="steps">
        {#each steps as { title, icon, text }, index}
          <article class="step">
            <div class="step-top"><div class="icon-tile">{@render pixelIcon(icon)}</div><span>0{index + 1} /</span></div>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        {/each}
      </div>
    </div>
  </section>

  <section class="demo section" id="demo" aria-labelledby="demo-title">
    <div class="container demo-layout">
      <div class="demo-copy">
        <p class="eyebrow section-index"><span>02</span> INTERACTIVE DEMO</p>
        <h2 id="demo-title">Try a little <em>generosity.</em></h2>
        <p>Estimate how much you code and pick a rate and a bucket size. The preview shows the reminder exactly as the plugin draws it.</p>
        <fieldset>
          <legend>How much do you code?</legend>
          <div class="option-row">
            {#each profiles as profile}
              <button type="button" aria-pressed={estimate.tokens === profile.tokens} onclick={() => estimate.tokens = profile.tokens}>{profile.label}</button>
            {/each}
          </div>
          <label class="token-field">
            <input type="number" min="1" max="100000" step="1" inputmode="numeric" bind:value={estimate.tokens} />
            <span>million weighted tokens a month · <code>/attention:status</code> shows yours</span>
          </label>
        </fieldset>
        <fieldset>
          <legend>Rate per million weighted tokens</legend>
          <div class="option-row">
            {#each rates as rate}
              <button type="button" aria-pressed={estimate.rate === rate.id} onclick={() => estimate.rate = rate.id}>{rate.label} €{rate.eur.toFixed(rate.eur < 0.1 && rate.eur * 100 % 1 ? 3 : 2)}</button>
            {/each}
          </div>
        </fieldset>
        <fieldset>
          <legend>Bucket size</legend>
          <div class="option-row">
            {#each buckets as size}
              <button type="button" aria-pressed={estimate.bucket === size} onclick={() => estimate.bucket = size}>€{size}</button>
            {/each}
          </div>
        </fieldset>
      </div>
      <div class="demo-window">
        {#await catalogRequest}
          <ReminderPreview />
        {:then catalog}
          <ReminderPreview names={Object.fromEntries(catalog.charities.map(c => [c.id, c.name]))} />
        {:catch}
          <ReminderPreview />
        {/await}
        <div class="result" aria-live="polite" aria-atomic="true">
          {@render pixelIcon('heart')}
          <div>
            <span>About {formatEuro(monthlyCents())} a month</span>
            <strong>{daysPerBucket() ? `A €${estimate.bucket} bucket every ${daysPerBucket()} day${daysPerBucket() === 1 ? '' : 's'}` : 'Enter your usage'}</strong>
          </div>
        </div>
        <p class="demo-note">Weighted tokens: input ×1, output ×5, cache writes ×1.25, cache reads ×0.1. Example only; nothing is tracked or charged.</p>
      </div>
    </div>
  </section>

  <div id="configure">
    {#await catalogRequest}
      {@render catalogStatus(false)}
    {:then catalog}
      <GivingConfigurator {catalog} />
    {:catch}
      {@render catalogStatus(true)}
    {/await}
  </div>

  <section class="mission section" id="mission" aria-labelledby="mission-title">
    <div class="container mission-grid">
      <div>
        <p class="eyebrow section-index"><span>04</span> THE MISSION</p>
        <h2 id="mission-title">Give back as<br />you <em>build.</em></h2>
      </div>
      <div class="mission-copy">
        <p>AI coding uses electricity, and some of it still comes from fossil fuels. It raises ethical questions, too: whose work goes into training these tools, who benefits from them, and who bears the costs?</p>
        <p>Attention is all They need is a way to respond by doing some good in return. The idea is simple: set aside a few cents for every million tokens you use on AI coding and give it to organizations doing work you believe in.</p>
        <p>That might mean protecting forests, supporting medical care, or helping people get a meal. You choose where the money goes. The goal is to make giving a regular part of how we build, rather than something we only do when we remember.</p>
      </div>
    </div>
    <div class="mission-sprout">{@render pixelIcon('sprout')}</div>
  </section>
</main>

<footer>
  <div class="container footer-inner">
    <Wordmark href="#top" />
    <span>Made for people who build.</span>
    <a class="back-top" href="#top">Back to top {@render arrow('up')}</a>
  </div>
</footer>
