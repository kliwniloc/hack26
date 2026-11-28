<script>
  import { create as createQr } from 'qrcode';
  import DonationGrove from './DonationGrove.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import Wordmark from './Wordmark.svelte';
  import SiteFooter from './SiteFooter.svelte';
  import { decimalAmount, donationPath, epcPayload, parseDonationAmount } from './donation.js';
  import { formatEuro } from './giving.js';

  const siteBase = import.meta.env.BASE_URL;
  let { charity, causeLabel, catalogUnavailable, params } = $props();
  const account = $derived(charity?.donation);
  const cents = $derived(parseDonationAmount(params));
  const invalidAmount = $derived(params.has('amount') && cents === null);
  const fields = $derived(account ? [
    ['Recipient', account.recipient], ['IBAN', account.iban], ['BIC / SWIFT', account.bic],
    ...(cents === null ? [] : [['Amount', decimalAmount(cents)]]),
    ['Reference', account.reference], ['Bank', account.bank],
  ] : []);
  const qr = $derived(account && cents !== null ? renderQr(epcPayload(account, cents)) : null);
  let copyStatus = $state('');
  let showAmountForm = $state(false);
  let editing = $state(false);
  let amountInput = $state();
  const amountText = $derived(cents === null ? '' : decimalAmount(cents));

  function toggleAmountForm() {
    showAmountForm = !showAmountForm;
    if (!showAmountForm) {
      amountInput.value = amountText;
      editing = false;
    }
  }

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
<header class="site-header" id="top">
  <div class="header-inner">
    <Wordmark />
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
      <section class="panel transfer-card" class:has-qr={qr} aria-labelledby="details-title">
        {#if qr}
          <figure class="scan">
            {#if !editing}
              <svg class="payment-qr" viewBox="0 0 {qr.size} {qr.size}" shape-rendering="crispEdges" role="img" aria-label="SEPA transfer QR code for {formatEuro(cents)} to {charity.name}">
                <path d={qr.path} fill="#000" />
              </svg>
              <figcaption>Scan in your banking app <span>GiroCode / SEPA QR</span></figcaption>
            {:else}
              <p class="qr-empty">Save the new amount to refresh the QR code.</p>
            {/if}
          </figure>
        {/if}

        <div class="transfer-details">
          <div class="transfer-heading">
            <div>
              <p class="eyebrow">SEPA bank transfer</p>
              <h2 id="details-title">{cents === null || editing ? 'Bank details' : formatEuro(cents)}</h2>
            </div>
            {#if cents !== null}
              <button class="text-link edit-amount" type="button" aria-expanded={showAmountForm} aria-controls="amount-form" onclick={toggleAmountForm}>
                {showAmountForm ? 'Cancel edit' : 'Edit amount'}
              </button>
            {/if}
          </div>
          <form id="amount-form" action={donationPath(charity.id, siteBase)} method="get" hidden={cents !== null && !showAmountForm}>
            <label for="amount">Donation amount in EUR</label>
            <div class="amount-row">
              <span class="amount-input"><span aria-hidden="true">€</span><input bind:this={amountInput} id="amount" name="amount" type="text" inputmode="decimal" required value={amountText} aria-invalid={invalidAmount && !editing} aria-describedby="amount-help" oninput={event => { editing = event.currentTarget.value !== amountText; }} /></span>
              <button class="button button-bright" type="submit">{cents === null ? 'Create QR code' : 'Update amount'}</button>
            </div>
            <p id="amount-help" class:invalid={invalidAmount && !editing}>{invalidAmount && !editing ? 'That link has an invalid amount. Enter €0.01 to €100,000 with up to two decimal places (e.g. 12.50).' : 'Use a dot for cents, for example 12.50.'}</p>
          </form>
          <dl>
            {#each fields as [label, value] (label)}
              {#if label !== 'Amount' || !editing}
                <div class="detail">
                  <dt>{label}</dt>
                  <dd>
                    <span class:bank-code={label === 'IBAN' || label === 'BIC / SWIFT'}>{label === 'Amount' ? formatEuro(cents) : label === 'IBAN' ? value.replace(/.{4}(?=.)/g, '$& ') : value}</span>
                    <button type="button" class="copy" aria-label="Copy {label}" onclick={() => copy(label, value)}>Copy</button>
                  </dd>
                </div>
              {/if}
            {/each}
          </dl>
          <div class="details-footer">
            <a class="text-link" href={account.source} target="_blank" rel="noopener noreferrer">Verify on the charity’s website <span aria-hidden="true">↗</span></a>
            <p class="copy-status" role="status">{copyStatus}</p>
          </div>
        </div>
      </section>

      <section class="transfer-guide" aria-labelledby="send-title">
        <h2 id="send-title">Send from your bank</h2>
        <ol>
          <li>{qr && !editing ? 'Scan the code with your banking app or enter the bank details manually.' : 'Enter the bank details manually or set an amount to generate a QR code.'}</li>
          <li>Check the recipient, IBAN, and amount before sending. If your bank reports a mismatch, stop and verify with the charity.</li>
        </ol>
      </section>
      <p class="transfer-note">The money goes directly to the charity. This site doesn’t send or confirm transfers.</p>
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

<SiteFooter />

<style>
  .donation-page { min-height: calc(100svh - 72px); background: var(--paper); position: relative; isolation: isolate; }
  .donation-content { max-width: 880px; padding-block: clamp(28px, 5vw, 62px) 48px; }
  .text-link { color: var(--leaf); font-size: 13px; font-weight: 650; text-decoration: underline; text-underline-offset: .22em; }
  .intro { max-width: min(82%, 700px); margin-bottom: clamp(18px, 3vw, 26px); }
  .eyebrow { color: var(--leaf); }
  .intro h1, h2 { font-family: var(--heading); font-variation-settings: 'SOFT' 65; }
  .intro h1 { font-size: clamp(32px, 5.3vw, 56px); letter-spacing: -.05em; line-height: 1.04; margin-block: 7px 9px; overflow-wrap: anywhere; }
  .intro h1 em { color: var(--leaf); }
  .intro > p:last-child { color: var(--muted); line-height: 1.5; max-width: 58ch; }
  .panel { background: var(--surface); border: 1px solid var(--line); box-shadow: 3px 3px var(--panel-shadow); padding: clamp(14px, 3vw, 26px); }
  .transfer-card.has-qr { display: grid; grid-template-columns: minmax(185px, 1fr) minmax(0, 2fr); align-items: start; gap: clamp(16px, 3.5vw, 36px); }
  .transfer-details { min-width: 0; }
  .transfer-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 12px; }
  .transfer-heading h2 { font-size: clamp(29px, 4vw, 39px); letter-spacing: -.04em; line-height: 1.05; margin-top: 4px; }
  .edit-amount { border: 0; background: none; padding: 8px 0; min-height: 36px; }
  form { margin-top: 12px; padding: 12px; background: var(--surface-tint); border: 1px solid var(--line); }
  label { display: block; margin-bottom: 6px; font-weight: 650; font-size: 14px; }
  .amount-row { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px; }
  .amount-input { display: flex; align-items: center; gap: 5px; padding-inline: 8px; width: 128px; min-height: 42px; color: var(--ink); border: 1px solid var(--line-strong); background: var(--surface); font: 14px var(--mono); }
  .amount-input input { width: 100%; min-width: 0; background: transparent; border: 0; color: inherit; font: inherit; }
  .amount-input:has([aria-invalid='true']) { border-color: var(--invalid); }
  .amount-row .button { min-height: 42px; padding: 8px 12px; box-shadow: none; }
  #amount-help { color: var(--muted); font-size: 13px; margin-top: 8px; }
  #amount-help.invalid { color: var(--invalid); }
  dl { margin: 12px 0 0; border-top: 1px solid var(--line); }
  .detail { display: grid; grid-template-columns: 82px minmax(0, 1fr); align-items: center; gap: 8px; padding-block: 4px; border-bottom: 1px solid var(--line); }
  dt { color: var(--muted); font-size: 13px; }
  dd { margin: 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
  .bank-code { font: 13px var(--mono); }
  .copy { flex-shrink: 0; min-height: 32px; border: 1px solid transparent; background: var(--surface-subtle); color: var(--leaf); padding-inline: 9px; font-size: 12px; }
  .copy:hover { background: var(--surface-active); }
  .details-footer { margin-top: 10px; display: flex; justify-content: space-between; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
  .copy-status { color: var(--leaf); font-size: 13px; }
  .scan { min-width: 0; margin: 0; text-align: center; }
  /* The quiet zone stays in the viewBox; the light card provides its background. */
  .payment-qr { display: block; width: min(100%, 256px); height: auto; margin-inline: auto; forced-color-adjust: none; }
  :global([data-theme='dark']) .payment-qr { background: #fff; }
  @media (forced-colors: active) { .payment-qr { background: #fff; } }
  figcaption, .qr-empty { color: var(--muted); font-size: 14px; line-height: 1.4; }
  figcaption { margin-top: 8px; }
  figcaption span { display: block; font: 11px/1.6 var(--mono); }
  .qr-empty { padding: 20px 12px; background: var(--surface-subtle); border: 1px dashed var(--line-strong); }
  .transfer-guide { margin-top: 18px; padding: 14px clamp(14px, 3vw, 26px); background: var(--preview-surface); border: 1px solid var(--line); }
  .transfer-guide h2 { font-size: 19px; }
  .transfer-guide ol { margin: 6px 0 0; padding-inline-start: 1.3em; }
  .transfer-guide li, .transfer-note { color: var(--muted); font-size: 14px; line-height: 1.5; }
  .transfer-guide li + li { margin-top: 4px; }
  .transfer-note { margin-top: 12px; }
  @media (max-width: 680px) {
    .intro { max-width: none; }
    .transfer-card.has-qr { grid-template-columns: minmax(0, 1fr); gap: 18px; }
    .payment-qr { width: min(100%, 216px); }
  }
  @media (max-width: 400px) {
    .detail { grid-template-columns: minmax(0, 1fr); gap: 0; padding-block: 5px; }
  }
</style>
