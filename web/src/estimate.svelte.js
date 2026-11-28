// The visitor's giving estimate, shared by the reminder preview, the giving mix
// and the install page: how much they code, the rate, the bucket size and the
// mix. It is kept in localStorage so the install page knows the choices.
//
// The numbers match the Claude Code plugin (plugins/attention/scripts/lib/core.mjs).

/** EUR per 1M weighted tokens (input x1, cache write x1.25, cache read x0.1, output x5). */
export const rates = [
  { id: 'light', label: 'Light', eur: 0.025 },
  { id: 'standard', label: 'Standard', eur: 0.05 },
  { id: 'generous', label: 'Generous', eur: 0.1 },
  { id: 'committed', label: 'Committed', eur: 0.25 },
];
export const buckets = [5, 10, 20, 50];
/** Typical weighted tokens per month, in millions. */
export const profiles = [
  { label: 'A few hours a week', tokens: 20 },
  { label: 'Most workdays', tokens: 80 },
  { label: 'Every day', tokens: 200 },
  { label: 'All day, agents running', tokens: 600 },
];

const KEY = 'attention-estimate';
const defaults = { tokens: 200, rate: 'standard', bucket: 10, mix: [] };

function load() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null');
    return saved && typeof saved === 'object' ? { ...defaults, ...saved } : { ...defaults };
  } catch {
    return { ...defaults };
  }
}

export const estimate = $state(load());

$effect.root(() => {
  $effect(() => {
    try { globalThis.localStorage?.setItem(KEY, JSON.stringify(estimate)); } catch { /* private mode */ }
  });
});

export const rateOf = (id) => rates.find((r) => r.id === id) ?? rates[1];

/** Euro cents a month for the current estimate. */
export function monthlyCents() {
  const tokens = Number(estimate.tokens);
  if (!(tokens > 0)) return 0;
  return Math.round(tokens * rateOf(estimate.rate).eur * 100);
}

/** About how many days one bucket takes to fill. */
export function daysPerBucket() {
  const cents = monthlyCents();
  return cents > 0 ? Math.max(1, Math.round((30 * estimate.bucket * 100) / cents)) : null;
}

/** The plugin's setup arguments for the current choices. */
export function setupArgs() {
  const mix = estimate.mix.filter((e) => e.percent > 0);
  return [
    mix.length ? `--mix ${mix.map((e) => `${e.id}:${e.percent}`).join(',')}` : null,
    `--rate ${estimate.rate}`,
    `--bucket ${estimate.bucket}`,
    '--since month',
  ].filter(Boolean).join(' ');
}

export const setupCommand = () => `/attention:setup ${setupArgs()}`;
export const hasMix = () => estimate.mix.some((e) => e.percent > 0);
