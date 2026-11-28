<script>
  import { create as createQr } from 'qrcode';
  import DonationGrove from './DonationGrove.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { decimalAmount, donationPath, epcPayload, parseDonationAmount } from './donation.js';
  import { formatEuro } from './giving.js';

  const siteBase = import.meta.env.BASE_URL;
  let { charity, causeLabel, catalogUnavailable, params } = $props();
  const account = $derived(charity?.donation);
  const cents = $derived(parseDonationAmount(params));
  const invalidAmount = $derived(params.has('amount') && cents === null);
  const fields = $derived(account ? [
    ['Recipient', account.recipient], ['IBAN', account.iban], ['BIC / SWIFT', account.bic], ['Bank', account.bank],
    ['Reference', account.reference], ...(cents === null ? [] : [['Amount', decimalAmount(cents)]]),
  ] : []);
  const qr = $derived(account && cents !== null ? renderQr(epcPayload(account, cents)) : null);
  let copyStatus = $state('');
  let editing = $state(false);

  function renderQr(payload) {
    const { modules } = createQr(payload, { errorCorrectionLevel: 'M' });
    let path = '';
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) {
        if (modules.get(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1z`;
      }
    }
    return { path, size: modules.size + 8 }; // four-module quiet zone on all sides
  }

  async function copy(label, value) {
    try {
      await navigator.clipboard.writeText(value);
      copyStatus = `${label} copied.`;
    } catch {
      copyStatus = `Couldn’t copy ${label}. Select and copy the text instead.`;
    }
  }
</script>

<svelte:head>
  <title>{charity ? `Donate to ${charity.name}` : catalogUnavailable ? 'Donation details unavailable' : 'Donation page not found'} · Attention</title>
  <meta name="referrer" content="no-referrer" />
</svelte:head>

<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="header-inner">
    <a class="wordmark" href={siteBase} aria-label="Attention home"><img src={`${siteBase}tree.svg`} width="21" height="21" alt="" /><span>attention<span class="brand-dot">.</span></span></a>
    <ThemeToggle />
  </div>
</header>

<main id="main" class="donation-page">
  <DonationGrove />
  <div class="container donation-content">
    {#if charity && account}
      <div class="intro">
        <p class="eyebrow">Direct donation <span aria-hidden="true">/</span> {causeLabel}</p>
        <h1>Give to <em>{charity.name}</em></h1>
        <p>{charity.description}</p>
      </div>
      <div class="transfer-grid">
        <section class="panel transfer-details" aria-labelledby="details-title">
          <p class="eyebrow">01 / Your transfer</p>
          <h2 id="details-title">Bank details</h2>
          <a class="text-link" href={account.source} target="_blank" rel="noopener noreferrer">Verify on the charity’s website <span aria-hidden="true">↗</span></a>
          <form action={donationPath(charity.id, siteBase)} method="get">
            <label for="amount">Donation amount in EUR</label>
            <div class="amount-row">
              <span class="amount-input"><span aria-hidden="true">€</span><input id="amount" name="amount" type="text" inputmode="decimal" required value={cents === null ? '' : decimalAmount(cents)} aria-invalid={invalidAmount && !editing} aria-describedby="amount-help" oninput={event => { editing = event.currentTarget.value !== (cents === null ? '' : decimalAmount(cents)); }} /></span>
              <button class="button button-bright" type="submit">{cents === null ? 'Create QR code' : 'Update amount'}</button>
            </div>
            <p id="amount-help" class:invalid={invalidAmount && !editing}>{invalidAmount && !editing ? 'That link has an invalid amount. Enter €0.01 to €100,000 with up to two decimal places (e.g. 12.50).' : 'Use a dot for cents, for example 12.50.'}</p>
          </form>
          <dl>
            {#each fields as [label, value] (label)}
              {#if label !== 'Amount' || !editing}
                <div class="detail">
                  <dt>{label}</dt>
                  <dd><span class:bank-code={label === 'IBAN' || label === 'BIC / SWIFT'}>{label === 'Amount' ? formatEuro(cents) : value}</span><button type="button" class="copy" aria-label="Copy {label}" onclick={() => copy(label, value)}>Copy</button></dd>
                </div>
              {/if}
            {/each}
          </dl>
          <p class="copy-status" role="status">{copyStatus}</p>
        </section>

        <section class="panel scan" aria-labelledby="scan-title">
          <p class="eyebrow">02 / In your banking app</p>
          <h2 id="scan-title">Scan to prefill</h2>
          {#if qr && !editing}
            <svg class="payment-qr" viewBox="0 0 {qr.size} {qr.size}" shape-rendering="crispEdges" role="img" aria-label="SEPA transfer QR code for {formatEuro(cents)} to {charity.name}">
              <path d={qr.path} fill="#000" />
            </svg>
            <p>Open the QR scanner in a compatible banking app to prefill a <strong>{formatEuro(cents)}</strong> SEPA transfer.</p>
          {:else}
            <p class="qr-empty">{qr ? 'Update the amount to generate a new QR code.' : 'Enter a valid amount to generate your QR code.'}</p>
          {/if}
          <p>No scanner, or viewing this on your phone? Use the bank details to make the transfer manually.</p>
          <p class="transfer-note"><strong>Review before sending.</strong> Check the recipient, IBAN, and amount in your bank. If your bank reports a mismatch, stop and verify the details with the charity. Nothing is sent from this site.</p>
        </section>
      </div>
    {:else if catalogUnavailable}
      <div class="intro">
        <p class="eyebrow">Direct donation</p>
        <h1>Donation details <em>unavailable.</em></h1>
        <p>We couldn’t load the charity catalog. Reload the page to try again.</p>
      </div>
    {:else}
      <div class="intro">
        <p class="eyebrow">Direct donation</p>
        <h1>Donation page <em>not found.</em></h1>
        <p>Check the charity in the link, or choose a supported charity on the home page.</p>
      </div>
    {/if}
  </div>
</main>

<style>
  .donation-page { min-height: calc(100svh - 60px); background: var(--paper); position: relative; isolation: isolate; }
  .donation-content { max-width: 1000px; padding-block: clamp(22px, 5vw, 54px) 64px; }
  .text-link { color: var(--leaf); font-weight: 650; text-decoration: underline; text-underline-offset: .22em; }
  .intro { max-width: min(72%, 700px); margin-block: clamp(32px, 5vw, 48px) 28px; }
  .eyebrow { color: var(--leaf); }
  .intro h1, h2 { font-family: var(--heading); font-variation-settings: 'SOFT' 65; }
  .intro h1 { font-size: clamp(33px, 6.5vw, 70px); letter-spacing: -.055em; line-height: 1.02; margin-block: 8px 12px; overflow-wrap: anywhere; }
  .intro h1 em { color: var(--leaf); }
  .intro > p:last-child { color: var(--muted); line-height: 1.55; max-width: 58ch; }
  .transfer-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; gap: clamp(14px, 3vw, 24px); }
  .panel { background: var(--surface); border: 1px solid var(--line); box-shadow: 3px 3px var(--panel-shadow); padding: clamp(15px, 3vw, 26px); min-width: 0; }
  h2 { font-size: 27px; letter-spacing: -.025em; margin: 5px 0 12px; }
  form { margin-top: 12px; padding: 12px; background: var(--surface-tint); border: 1px solid var(--line); }
  label { display: block; margin-bottom: 6px; font-weight: 650; font-size: 14px; }
  .amount-row { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px; }
  .amount-input { display: flex; align-items: center; gap: 5px; padding-inline: 8px; width: 128px; min-height: 42px; color: var(--ink); border: 1px solid var(--line-strong); background: var(--surface); font: 14px var(--mono); }
  .amount-input input { width: 100%; min-width: 0; background: transparent; border: 0; color: inherit; font: inherit; }
  .amount-input:has([aria-invalid='true']) { border-color: var(--invalid); }
  .amount-row .button { min-height: 42px; padding: 8px 12px; box-shadow: none; }
  #amount-help { color: var(--muted); font-size: 13px; margin-top: 8px; }
  #amount-help.invalid { color: var(--invalid); }
  dl { margin: 14px 0 0; }
  .detail { padding: 8px 0; border-bottom: 1px solid var(--line); }
  dt { color: var(--muted); font: 11px var(--mono); text-transform: uppercase; letter-spacing: .05em; }
  dd { margin: 2px 0 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-weight: 650; overflow-wrap: anywhere; }
  .bank-code { font: 14px var(--mono); }
  .copy { flex-shrink: 0; min-height: 33px; border: 1px solid var(--line-strong); background: var(--surface-subtle); color: var(--leaf); padding-inline: 8px; font-size: 13px; }
  .copy:hover { background: var(--surface-active); }
  .copy-status { min-height: 1.5em; margin: 4px 0; color: var(--leaf); font-size: 13px; }
  .text-link { font-size: 14px; }
  .scan { background: var(--preview-surface); }
  /* The quiet zone stays in the viewBox; in light mode the solid card provides its background. */
  .payment-qr { display: block; width: min(100%, 240px); height: auto; margin: 12px auto 18px; forced-color-adjust: none; }
  :global([data-theme='dark']) .payment-qr { background: #fff; }
  @media (forced-colors: active) { .payment-qr { background: #fff; } }
  .scan p:not(.eyebrow) { color: var(--muted); font-size: 14px; line-height: 1.5; }
  .scan p + p { margin-top: 9px; }
  .scan strong { color: var(--ink); }
  .scan .transfer-note { border-top: 1px solid var(--line); padding-top: 12px; margin-top: 14px; }
  .qr-empty { padding: 21px 12px; margin-bottom: 14px; background: var(--surface-subtle); border: 1px dashed var(--line-strong); }
  @media (max-width: 740px) {
    .intro { max-width: none; }
    .transfer-grid { grid-template-columns: minmax(0, 1fr); }
  }
</style>
