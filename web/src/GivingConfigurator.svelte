<script>
  import { donationHref, donationPath } from './donation.js';
  import { allocateMonthly, formatEuro, rebalanceShares, setShare, splitEvenly } from './giving.js';
  import { estimate, monthlyCents, setupCommand } from './estimate.svelte.js';

  const siteBase = import.meta.env.BASE_URL;
  let { catalog } = $props();
  const { causes, charities } = $derived(catalog);
  const byId = $derived(Object.fromEntries(charities.map(charity => [charity.id, charity])));
  const colors = ['#bce88b', '#85c9ab', '#e9c881', '#a1cfa1', '#88c6ce', '#dfaa94', '#ccd789', '#bdb4e0'];

  let cause = $state('all');
  // The mix is part of the shared estimate: the preview and the install page use it too.
  const entries = $derived(estimate.mix);
  // A mix saved by an older visit may name a charity the catalog no longer has.
  $effect(() => {
    if (estimate.mix.some((e) => !byId[e.id])) estimate.mix = rebalanceShares(estimate.mix.filter((e) => byId[e.id]));
  });
  let evenMode = true;
  let editAnchor = null;
  const causeCounts = $derived(Object.fromEntries(Object.keys(causes).map(key => [key, charities.filter(charity => charity.cause === key).length])));
  let shown = $derived(cause === 'all' ? charities : charities.filter(charity => charity.cause === cause));
  let selected = $derived(new Set(entries.map(({ id }) => id)));
  let budgetCents = $derived(monthlyCents());
  let breakdown = $derived(allocateMonthly(entries, budgetCents));

  function toggleCharity(id) {
    editAnchor = null;
    const removing = selected.has(id);
    const next = removing ? entries.filter(entry => entry.id !== id) : [...entries, { id, percent: 0 }];
    if (next.length < 2) evenMode = true;
    if (evenMode) estimate.mix = splitEvenly(next);
    else if (removing) estimate.mix = rebalanceShares(next);
    else estimate.mix = setShare(next, id, Math.floor(100 / next.length));
  }

  function adjustShare(id, value) {
    const current = entries.find(entry => entry.id === id)?.percent;
    if (!Number.isFinite(value) || value === current || entries.length < 2) return current;
    // Use the same starting ratio during consecutive edits of this slider, even at 100%.
    if (editAnchor?.id !== id) editAnchor = { id, entries: $state.snapshot(estimate.mix) };
    estimate.mix = setShare(editAnchor.entries, id, value);
    evenMode = false;
    return entries.find(entry => entry.id === id).percent;
  }

  let copyStatus = $state('');
  async function copySetup() {
    try {
      await navigator.clipboard.writeText(setupCommand());
      copyStatus = 'Copied.';
    } catch {
      copyStatus = 'Select the command and copy it.';
    }
  }

  function evenSplit() {
    editAnchor = null;
    estimate.mix = splitEvenly(entries);
    evenMode = true;
  }
</script>

<section class="section configurator" aria-labelledby="configure-title">
  <div class="container">
    <div class="section-heading">
      <p class="eyebrow section-index"><span>03</span> CHARITY CONFIGURATOR</p>
      <h2 id="configure-title">Choose who you <em>support.</em></h2>
      <p>Learn what each charity does, choose the ones you’d like to support, and decide how to split your donations. The amounts come from your estimate above.</p>
    </div>

    <div class="config-grid">
      <div class="panel picker">
        <div class="panel-head">
          <div>
            <p class="panel-index">01 / SELECT</p>
            <h3 id="pick-title">Choose your charities</h3>
          </div>
          <span class="selection-count" aria-live="polite">{selected.size} selected</span>
        </div>
        <div class="picker-controls">
          <label for="cause-filter">Filter by cause</label>
          <select id="cause-filter" bind:value={cause}>
            <option value="all">All causes ({charities.length})</option>
            {#each Object.entries(causes) as [key, label] (key)}<option value={key}>{label} ({causeCounts[key]})</option>{/each}
          </select>
        </div>
        <div class="charity-list" role="group" aria-labelledby="pick-title">
          {#each shown as charity (charity.id)}
            <div class="charity-choice" class:chosen={selected.has(charity.id)}>
              <label class="charity-select">
                <input type="checkbox" checked={selected.has(charity.id)} onchange={() => toggleCharity(charity.id)} aria-labelledby="name-{charity.id}" aria-describedby="cause-{charity.id} summary-{charity.id}" />
                <span class="checkmark" aria-hidden="true">
                  <svg width="13" height="13" viewBox="0 0 12 12" fill="none"><path d="m2.5 6 2.25 2.25 4.75-4.75" stroke="currentColor" stroke-width="2" /></svg>
                </span>
                <span class="charity-copy">
                  <strong id="name-{charity.id}">{charity.name}</strong>
                  <small id="cause-{charity.id}">{causes[charity.cause]}</small>
                  <span id="summary-{charity.id}">{charity.description}</span>
                </span>
              </label>
              <details class="charity-about" name="charity-about">
                <summary aria-label="Learn more about {charity.name}">Learn more</summary>
                <p>{charity.about}</p>
                <div class="charity-links">
                  <a href={charity.website} target="_blank" rel="noopener noreferrer" aria-label="Official website for {charity.name} (opens in a new tab)">Official website <span aria-hidden="true">↗</span></a>
                  <a href={donationPath(charity.id, siteBase)} target="_blank" rel="noopener noreferrer" aria-label="Make a one-time donation to {charity.name} (opens in a new tab)">Donate once <span aria-hidden="true">↗</span></a>
                </div>
              </details>
            </div>
          {/each}
        </div>
      </div>

      <div class="config-plan">
        <div class="panel balance">
          <div class="panel-head">
            <div>
              <p class="panel-index">02 / BALANCE</p>
              <h3>Set the split</h3>
            </div>
            <button class="small-action" type="button" onclick={evenSplit} disabled={!selected.size}>Split evenly</button>
          </div>
          {#if entries.length}
            <p class="panel-note" id="balance-tip">{entries.length === 1 ? 'Add another charity to split your budget.' : 'Move a slider or type a percentage. The other shares adjust proportionally so the total stays at 100%.'}</p>
            <div class="share-list">
              {#each entries as entry (entry.id)}
                <div class="share-row">
                  <label for="slider-{entry.id}">{byId[entry.id].name}</label>
                  <input id="slider-{entry.id}" class="share-slider" type="range" min="0" max="100" step="1" value={entry.percent}
                    style:--share="{entry.percent}%" aria-valuetext="{entry.percent}%" aria-describedby="balance-tip" disabled={entries.length === 1}
                    oninput={event => adjustShare(entry.id, event.currentTarget.valueAsNumber)} />
                  <span class="number-control share-value">
                    <input type="number" min="0" max="100" step="1" inputmode="numeric" value={entry.percent} disabled={entries.length === 1}
                      aria-label="Exact percentage for {byId[entry.id].name}" onchange={event => {
                        const input = event.currentTarget;
                        input.value = String(adjustShare(entry.id, input.valueAsNumber));
                      }} />
                    <span aria-hidden="true">%</span>
                  </span>
                </div>
              {/each}
            </div>
            <p class="share-status"><strong>100% allocated</strong> · Auto-balanced</p>
          {:else}
            <p class="panel-note">Choose charities to start. Their shares will start as evenly as possible.</p>
          {/if}
        </div>

        <div class="panel overview">
          <div class="panel-head">
            <div>
              <p class="panel-index">03 / PREVIEW</p>
              <h3>Your donation breakdown</h3>
            </div>
          </div>
          <p class="budget-source">From your <a href="#demo">estimate</a>: {formatEuro(budgetCents)} a month, in €{estimate.bucket} buckets.</p>
          {#if !budgetCents}
            <p class="panel-note" role="status">Enter how much you code in the <a href="#demo">demo</a> to see the amounts.</p>
          {:else if breakdown}
            <div class="budget-totals" aria-live="polite">
              <span>Per month <strong>{formatEuro(budgetCents)}</strong></span>
              <span>Per year <strong>{formatEuro(budgetCents * 12)}</strong></span>
            </div>
            <div class="mix-bar" aria-hidden="true">
              {#each breakdown as row, index (row.id)}
                {#if row.percent > 0}<span style:flex-grow={row.percent} style:background={colors[index % colors.length]}></span>{/if}
              {/each}
            </div>
            <table class="mix-table" aria-label="Example monthly charity allocations">
              <thead><tr><th scope="col">Charity</th><th scope="col">Share</th><th scope="col">Monthly</th></tr></thead>
              <tbody>
                {#each breakdown as row, index (row.id)}
                  <tr>
                    <th scope="row"><span class="swatch" style:background={colors[index % colors.length]} aria-hidden="true"></span>{byId[row.id].name}</th>
                    <td>{row.percent}%</td>
                    <td>
                      {formatEuro(row.cents)}
                      {#if row.cents > 0}
                        <a class="transfer-link" href={donationHref(row.id, row.cents, siteBase)} target="_blank" rel="noopener noreferrer"
                          aria-label="Open bank transfer details for {formatEuro(row.cents)} to {byId[row.id].name} (opens in a new tab)">Bank transfer <span aria-hidden="true">↗</span></a>
                      {/if}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
            <div class="setup-command">
              <p>Set up the plugin with this mix:</p>
              <code>{setupCommand()}</code>
              <div class="setup-actions">
                <button class="small-action" type="button" onclick={copySetup}>Copy</button>
                <a class="small-action" href={`${siteBase}install/`}>Install with this mix</a>
                <span role="status">{copyStatus}</span>
              </div>
            </div>
          {:else}
            <p class="panel-note" role="status">Select your charities to see the amount each would receive.</p>
          {/if}
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .configurator { background: var(--paper); border-top: 1px solid var(--line); }
  .section-heading p:last-child { max-width: 58ch; }
  .config-grid { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); gap: clamp(14px, 3vw, 36px); margin-top: 36px; align-items: start; }
  .config-plan { display: grid; gap: 16px; min-width: 0; }
  .budget-source { margin-top: 17px; font-size: 14px; color: var(--muted); }
  .setup-command { margin-top: 18px; padding: 12px 14px; border: 1px solid var(--line); background: var(--surface-tint); font-size: 14px; }
  .setup-command p { margin: 0 0 6px; color: var(--muted); }
  .setup-command code { display: block; font: 13px/1.5 var(--mono); overflow-wrap: anywhere; color: var(--ink); }
  .setup-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 10px; }
  .setup-actions span { font-size: 13px; color: var(--leaf); }
  .panel { min-width: 0; background: var(--surface); border: 1px solid var(--line); padding: clamp(14px, 2.5vw, 26px); box-shadow: 3px 3px 0 var(--panel-shadow); }
  .panel-head { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 8px 14px; }
  .panel-index, .selection-count, .picker-controls label, .budget-totals span { font: 11px/1.4 var(--mono); letter-spacing: .06em; text-transform: uppercase; }
  .panel-index { color: var(--leaf); margin-bottom: 5px; }
  .selection-count { padding: 4px 7px; color: var(--leaf); background: var(--surface-tint); white-space: nowrap; }
  .picker-controls { display: grid; gap: 6px; margin-top: 20px; }
  .picker-controls select { font: inherit; width: 100%; min-height: 42px; border: 1px solid var(--line-strong); background: var(--surface-subtle); color: var(--ink); padding: 8px; }
  .charity-list { display: grid; gap: 7px; margin-top: 10px; padding: 6px; margin-inline: -6px; overflow: auto; max-height: 490px; scrollbar-color: var(--line-strong) var(--surface-subtle); }
  .charity-choice { border: 1px solid var(--line); background: var(--surface-subtle); }
  .charity-choice:hover, .charity-choice.chosen { border-color: var(--line-strong); }
  .charity-choice.chosen { background: var(--surface-active); }
  .charity-select { position: relative; display: grid; grid-template-columns: 19px minmax(0, 1fr); align-items: start; gap: 9px; padding: 11px 11px 0; cursor: pointer; }
  .charity-select input { position: absolute; inset: 12px auto auto 11px; margin: 0; width: 19px; height: 19px; opacity: 0; cursor: inherit; }
  .checkmark { display: grid; place-items: center; width: 19px; height: 19px; margin-top: 1px; border: 1px solid var(--line-strong); background: var(--surface); color: var(--solid-ink); }
  .checkmark svg { visibility: hidden; }
  .charity-select input:checked + .checkmark { border-color: var(--solid); background: var(--solid); }
  .charity-select input:checked + .checkmark svg { visibility: visible; }
  .charity-select input:focus-visible + .checkmark { outline: 2px solid var(--leaf); outline-offset: 3px; }
  .charity-copy { display: grid; gap: 4px; }
  .charity-copy strong { line-height: 1.25; }
  .charity-copy small { color: var(--leaf); font: 11px/1.3 var(--mono); }
  .charity-copy > span, .charity-about p, .panel-note { color: var(--muted); font-size: 14px; line-height: 1.45; }
  .charity-about { margin: 0 11px 5px 38px; }
  .charity-about summary, .charity-about a { width: fit-content; padding-block: 8px; color: var(--leaf); font-size: 13px; font-weight: 650; }
  .charity-about summary { cursor: pointer; }
  .charity-about summary:hover { text-decoration: underline; }
  .charity-about p { padding-top: 8px; border-top: 1px solid var(--line); }
  .charity-about[open] .charity-links { display: flex; flex-wrap: wrap; column-gap: 16px; }
  .charity-about:not([open]) .charity-links { display: none; }
  .charity-about a { display: inline-block; text-decoration: underline; text-underline-offset: .18em; }
  .charity-about a:hover { color: var(--ink); }
  .small-action { border: 1px solid var(--line-strong); background: var(--surface-subtle); min-height: 38px; padding: 6px 10px; font-weight: 650; font-size: 14px; }
  .small-action:hover:not(:disabled) { border-color: var(--leaf); background: var(--surface-tint); }
  .small-action:disabled { cursor: default; color: var(--muted); border-color: var(--line); }
  .panel-note { margin-top: 14px; }
  .share-list { margin-top: 10px; }
  .share-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 2px 12px; padding: 8px 0 4px; border-bottom: 1px solid var(--line-soft); font-size: 14px; font-weight: 560; }
  .share-row label { grid-column: 1; }
  .share-slider { grid-column: 1; grid-row: 2; width: 100%; height: 30px; margin: 0; cursor: pointer; accent-color: var(--leaf); }
  .share-slider:disabled { cursor: default; }
  .share-value { grid-column: 2; grid-row: 1 / span 2; }
  .number-control { position: relative; flex: 0 0 auto; display: inline-flex; align-items: center; }
  .number-control input { width: 71px; min-height: 39px; padding: 6px 23px 6px 7px; border: 1px solid var(--line-strong); border-radius: 0; background: var(--surface); color: var(--ink); font: 14px var(--mono); appearance: textfield; }
  .number-control input::-webkit-inner-spin-button, .number-control input::-webkit-outer-spin-button { appearance: none; margin: 0; }
  .number-control span { position: absolute; right: 8px; pointer-events: none; color: var(--muted); font: 13px var(--mono); }
  .number-control input[aria-invalid='true'] { border-color: var(--invalid); }
  .share-status { margin-top: 13px; font-size: 14px; color: var(--leaf); }
  .share-value input:disabled { background: var(--surface-subtle); color: var(--muted); }
  .overview { background: var(--preview-surface); }
  .budget-label { display: flex; gap: 10px; justify-content: space-between; align-items: center; margin-top: 17px; font-size: 14px; color: var(--muted); }
  .budget-label .number-control input { width: 110px; padding: 6px 6px 6px 22px; }
  .budget-label .number-control input:focus-visible { outline-color: var(--leaf); }
  .budget-label .number-control span { left: 7px; right: auto; }
  .budget-totals { display: flex; flex-wrap: wrap; gap: 10px 25px; margin-top: 18px; }
  .budget-totals span { color: var(--muted); }
  .budget-totals strong { display: block; margin-top: 2px; font: 700 clamp(21px, 3vw, 31px)/1.1 var(--display); letter-spacing: -.04em; color: var(--leaf); }
  .mix-bar { display: flex; height: 8px; margin-top: 14px; }
  .mix-bar span { flex-basis: 0; }
  .mix-bar { outline: 1px solid var(--line-strong); }
  .mix-table { width: 100%; margin-top: 10px; border-collapse: collapse; text-align: left; font-size: 13px; }
  .mix-table th, .mix-table td { border-bottom: 1px solid var(--line); padding: 7px 0; }
  .mix-table thead th { font: 11px var(--mono); color: var(--muted); }
  .mix-table tbody th { font-weight: 560; overflow-wrap: anywhere; }
  .mix-table th:not(:first-child), .mix-table td { white-space: nowrap; text-align: right; padding-left: 9px; }
  .mix-table td { font-variant-numeric: tabular-nums; }
  .transfer-link { display: block; color: var(--leaf); font-size: 12px; font-weight: 650; padding-block: 3px; text-decoration: underline; text-underline-offset: .18em; }
  .swatch { display: inline-block; width: 8px; height: 8px; margin-right: 6px; vertical-align: 1px; border: 1px solid var(--line-strong); }
  .overview .panel-note { color: var(--muted); }
  @media (forced-colors: none) {
    .share-slider {
      appearance: none;
      border-radius: 0;
      background: linear-gradient(90deg, var(--leaf) var(--share), var(--line) var(--share)) center / 100% 5px no-repeat;
    }
    .share-slider::-webkit-slider-thumb { appearance: none; width: 16px; height: 16px; border: 1px solid var(--leaf); border-radius: 0; background: var(--surface-active); }
    .share-slider::-moz-range-thumb { width: 14px; height: 14px; border: 1px solid var(--leaf); border-radius: 0; background: var(--surface-active); }
    .share-slider:disabled { opacity: .65; }
  }
  @media (forced-colors: active) {
    .checkmark { forced-color-adjust: none; background: Canvas; border-color: CanvasText; }
    .charity-select input:checked + .checkmark { background: Highlight; border-color: Highlight; color: HighlightText; }
    .charity-select input:focus-visible + .checkmark { outline-color: Highlight; }
  }
  @media (max-width: 750px) {
    .config-grid { grid-template-columns: minmax(0, 1fr); }
    .charity-list { max-height: 390px; }
  }
</style>
