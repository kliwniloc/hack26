// The local donation page: one card per transfer, each with its QR code,
// the transfer details and copy buttons.
import { formatIban } from './banking.mjs';
import { compact, day, money } from './format.mjs';
import { toSvg as treeSvg } from './tree.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function card({ charity, amount, reference, svg }, i, count) {
  const rows = [
    ['Recipient', charity.holder, charity.holder],
    ['IBAN', formatIban(charity.iban), charity.iban],
    ['BIC', charity.bic || '–', charity.bic || ''],
    ['Amount', money(amount), amount.toFixed(2)],
    ['Reference', reference, reference],
  ];
  const detail = rows.map(([k, shown, copy]) => `
          <div class="row"><dt>${esc(k)}</dt><dd><span>${esc(shown)}</span>${copy ? `<button type="button" data-copy="${esc(copy)}">Copy</button>` : ''}</dd></div>`).join('');
  return `
    <article class="card">
      <section>
        <div class="qr">${svg}</div>
        <p class="hint">Scan with your banking app<br>(GiroCode / EPC QR)</p>
      </section>
      <section>
        ${count > 1 ? `<p class="step">Transfer ${i + 1} of ${count}</p>` : ''}
        <h2>${esc(money(amount))}</h2>
        <p class="for">for <b>${esc(charity.name)}</b> · ${esc(charity.topic || '')}</p>
        <dl>${detail}
        </dl>
        <p class="src">Account data from <a href="${esc(charity.source)}">${esc(charity.source)}</a></p>
      </section>
    </article>`;
}

export function donationPage({ parts, tokens, countingSince, verifiedOn, demo = false, version }) {
  const total = parts.reduce((s, p) => s + p.amount, 0);
  const names = parts.map((p) => p.charity.name).join(' + ');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(money(total))} for ${esc(names)} · attention</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(treeSvg('tree'))}">
<style>
  :root { --bg:#f6f5f1; --card:#fff; --ink:#1d1d1b; --muted:#6b6a65; --line:#e6e4dd; --accent:#2e7d32; --accent-soft:#e7f3ec; }
  @media (prefers-color-scheme: dark) { :root { --bg:#161614; --card:#21211e; --ink:#f1f0ea; --muted:#a3a29b; --line:#34332f; --accent:#66bb6a; --accent-soft:#1f3328; } }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:15px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; padding:32px 16px 48px; }
  .wrap { max-width:860px; margin:0 auto; display:grid; gap:18px; }
  header { display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap; }
  .brand { display:flex; align-items:center; gap:12px; }
  .brand svg { image-rendering:pixelated; }
  .brand b { font-size:18px; letter-spacing:-0.01em; }
  .brand small { display:block; color:var(--muted); font-size:13px; }
  .total { text-align:right; }
  .total h1 { margin:0; font-size:40px; letter-spacing:-0.02em; line-height:1.05; }
  .total small { color:var(--muted); font-size:13px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:20px; padding:28px; display:grid; grid-template-columns:260px 1fr; gap:32px; }
  @media (max-width: 720px) { .card { grid-template-columns:1fr; } .total { text-align:left; } }
  .qr { background:#fff; border-radius:14px; padding:10px; border:1px solid var(--line); }
  .qr svg { display:block; width:100%; height:auto; }
  .hint { text-align:center; color:var(--muted); font-size:13px; margin:10px 0 0; }
  .step { margin:0 0 2px; color:var(--accent); font-weight:600; font-size:13px; text-transform:uppercase; letter-spacing:.04em; }
  h2 { margin:0; font-size:32px; letter-spacing:-0.02em; }
  .for { margin:2px 0 16px; font-size:16px; }
  .for b { color:var(--accent); }
  dl { margin:0; border-top:1px solid var(--line); }
  .row { display:grid; grid-template-columns:92px 1fr; padding:8px 0; border-bottom:1px solid var(--line); align-items:center; }
  dt { color:var(--muted); font-size:13px; }
  dd { margin:0; display:flex; justify-content:space-between; gap:12px; align-items:center; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
  dd span { min-width:0; }
  button { flex:none; font:inherit; font-size:12px; color:var(--accent); background:var(--accent-soft); border:0; border-radius:999px; padding:3px 10px; cursor:pointer; }
  button.ok { color:var(--card); background:var(--accent); }
  .src { color:var(--muted); font-size:12px; margin:10px 0 0; overflow-wrap:anywhere; }
  .src a { color:inherit; }
  .next { background:var(--card); border:1px solid var(--line); border-radius:20px; padding:18px 28px; }
  .next ol { margin:0; padding-left:20px; }
  .next li { margin:3px 0; }
  code { background:var(--accent-soft); color:var(--accent); padding:1px 6px; border-radius:6px; font-size:13px; }
  footer { color:var(--muted); font-size:12px; padding:0 6px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="brand">${treeSvg('fruit', { size: 44 })}<div><b>attention</b><small>Attention Is All They Need · donation request</small></div></div>
    <div class="total"><h1>${esc(money(total))}</h1><small>${esc(compact(tokens))} tokens since ${esc(day(countingSince))}${demo ? ' · includes a demo balance' : ''}</small></div>
  </header>
  ${parts.map((p, i) => card(p, i, parts.length)).join('')}
  <section class="next">
    <ol>
      <li>Open your banking app and scan the code${parts.length > 1 ? 's, one after the other' : ''}. All fields are filled in.</li>
      <li>Check the recipient and confirm${parts.length > 1 ? ' each transfer' : ' the transfer'}.</li>
      <li>Back in Claude Code, run <code>/attention:done</code>.</li>
    </ol>
  </section>
  <footer>The money goes straight from your account to the charity; attention never touches it. Account data checked on ${esc(verifiedOn || '–')}. Your bank also checks that IBAN and recipient name match. attention v${esc(version)}</footer>
</div>
<script>
  document.querySelectorAll('button[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; b.classList.add('ok'); }
    catch { b.textContent = 'Select & copy'; }
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('ok'); }, 1500);
  }));
</script>
</body>
</html>
`;
}
