// IBAN checks and the EPC QR payload ("GiroCode") for SEPA credit transfers.
// Spec: EPC069-12 "Quick Response Code: Guidelines to Enable Data Capture
// for the Initiation of a SEPA Credit Transfer", version 002.

export const normalizeIban = (iban) => String(iban || '').replace(/\s+/g, '').toUpperCase();

/** True if the IBAN has a valid shape and mod-97 check digits. */
export function isValidIban(iban) {
  const s = normalizeIban(iban);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const rearranged = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem === 1;
}

export const formatIban = (iban) => normalizeIban(iban).replace(/(.{4})/g, '$1 ').trim();

const utf8Length = (s) => new TextEncoder().encode(s).length;

/**
 * Build the EPC QR text. All fields are checked against the spec limits.
 * @param {{name:string, iban:string, bic?:string, amount:number, remittance?:string}} p
 */
export function buildEpcPayload({ name, iban, bic = '', amount, remittance = '' }) {
  const ibanN = normalizeIban(iban);
  if (!isValidIban(ibanN)) throw new Error(`Invalid IBAN: ${iban}`);
  if (!name || name.length > 70) throw new Error('Beneficiary name must have 1 to 70 characters.');
  if (bic && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic)) throw new Error(`Invalid BIC: ${bic}`);
  const cents = Math.round(amount * 100);
  if (!(cents >= 1 && cents <= 99999999999)) throw new Error('Amount must be between 0.01 and 999999999.99 EUR.');
  if (remittance.length > 140) throw new Error('Remittance text must have at most 140 characters.');

  const lines = [
    'BCD', // service tag
    '002', // version
    '1', // character set: UTF-8
    'SCT', // SEPA credit transfer
    bic,
    name,
    ibanN,
    `EUR${(cents / 100).toFixed(2)}`,
    '', // purpose code
    '', // structured creditor reference (not used together with remittance text)
    remittance,
  ];
  const payload = lines.join('\n');
  if (utf8Length(payload) > 331) throw new Error('EPC payload is longer than 331 bytes.');
  return payload;
}
