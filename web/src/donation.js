import { maxBudget } from './giving.js';

export const maxDonationCents = maxBudget * 100;

function isDonationAmount(cents) {
  return Number.isInteger(cents) && cents > 0 && cents <= maxDonationCents;
}

export function parseDonationAmount(params) {
  const values = params.getAll('amount');
  if (values.length !== 1) return null;
  const [amount] = values;
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(amount);
  if (!match || match[0] !== amount) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return isDonationAmount(cents) ? cents : null;
}

export function decimalAmount(cents) {
  if (!isDonationAmount(cents)) throw new RangeError('Invalid donation amount');
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export function donationPath(id, base = '/') {
  // In a subdirectory build, link directly to the static directory index.
  return `${base}donate/${encodeURIComponent(id)}${base === '/' ? '' : '/'}`;
}

export function donationHref(id, cents, base = '/') {
  return `${donationPath(id, base)}?amount=${decimalAmount(cents)}`;
}

export function charityIdFromPath(path) {
  return /^\/donate\/([a-z0-9-]+)\/?$/.exec(path)?.[1] ?? null;
}

export function transferReference(account) {
  return account.reference ?? 'Spende';
}

export function epcPayload(account, cents) {
  // EPC069-12 v3.1, payload version 002: UTF-8 SEPA Credit Transfer.
  // Leave both the four-letter purpose and structured reference blank; the
  // charity's requested reference belongs in the unstructured remittance line.
  return ['BCD', '002', '1', 'SCT', account.bic, account.recipient, account.iban,
    `EUR${decimalAmount(cents)}`, '', '', transferReference(account)].join('\n');
}
