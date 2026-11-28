export const charityCatalogPath = 'data/charities.json';
// The catalog lives in the Claude Code plugin, which ships a copy of it; the
// build copies it to `charityCatalogPath` (see vite.config.js).
export const charityCatalogSource = '../plugins/attention/data/charities.json';

const isText = value => typeof value === 'string' && value.trim().length > 0 && !/[\r\n]/.test(value);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

function isHttps(value) {
  if (!isText(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isGermanIban(value) {
  return typeof value === 'string' && /^DE\d{20}$/.test(value) && BigInt(value.slice(4) + '1314' + value.slice(2, 4)) % 97n === 1n;
}

export function validateCharityCatalog(catalog) {
  if (!isRecord(catalog) || catalog.schemaVersion !== 1) throw new Error('Unsupported charity catalog version');
  const { causes, charities } = catalog;
  if (!isRecord(causes) || !Object.keys(causes).length || Object.entries(causes).some(([id, label]) => !isId(id) || !isText(label))) {
    throw new Error('Invalid cause labels in the charity catalog');
  }
  if (!Array.isArray(charities) || !charities.length) throw new Error('Missing charities in the catalog');

  const ids = new Set();
  for (const charity of charities) {
    if (!isRecord(charity) || !isId(charity.id) || ids.has(charity.id)) throw new Error('Invalid or duplicate charity ID');
    ids.add(charity.id);
    if (!isId(charity.cause) || !Object.hasOwn(causes, charity.cause) ||
        ![charity.name, charity.description, charity.about].every(isText) || !isHttps(charity.website) ||
        (charity.shortName !== undefined && !(isText(charity.shortName) && charity.shortName.length <= 24))) {
      throw new Error(`Invalid charity profile: ${charity.id}`);
    }
    const account = charity.donation;
    if (!isRecord(account) || !isGermanIban(account.iban) || typeof account.bic !== 'string' ||
        !/^[A-Z]{4}DE[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/.test(account.bic) ||
        !isText(account.recipient) || account.recipient.length > 70 || !isText(account.bank) ||
        !isText(account.reference) || account.reference.length > 140 || !isHttps(account.source)) {
      throw new Error(`Invalid donation account: ${charity.id}`);
    }
  }
  return catalog;
}

export async function loadCharityCatalog(base) {
  const response = await fetch(`${base}${charityCatalogPath}`, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Charity catalog request failed (${response.status})`);
  return validateCharityCatalog(await response.json());
}
