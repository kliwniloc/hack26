import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../../plugins/attention/data/charities.json' with { type: 'json' };
import { loadCharityCatalog, validateCharityCatalog } from '../src/charity-catalog.js';

const base = '/~wilk/hack26/';

test('the public catalog meets the version 1 contract', () => {
  assert.equal(validateCharityCatalog(catalog), catalog);
});

test('invalid data is rejected before it can be used for donation pages', () => {
  assert.throws(() => validateCharityCatalog({ ...catalog, schemaVersion: 2 }), /version/);
  assert.throws(() => validateCharityCatalog({ ...catalog, charities: [] }), /Missing charities/);
  const [charity] = catalog.charities;
  assert.throws(() => validateCharityCatalog({ ...catalog, charities: [charity, charity] }), /duplicate charity ID/);
  assert.throws(() => validateCharityCatalog({ ...catalog, charities: [{ ...charity, cause: 'unknown' }] }), /Invalid charity profile/);
  for (const donation of [
    { iban: 'DE00000000000000000000' }, { iban: 'FR7630006000011234567890189' },
    { bic: 'BNPAFRPPXXX' }, { reference: '' }, { source: 'http://example.org/' },
  ]) {
    const invalid = { ...charity, donation: { ...charity.donation, ...donation } };
    assert.throws(() => validateCharityCatalog({ ...catalog, charities: [invalid] }), /Invalid donation account/);
  }
});

test('the browser requests the public file below the site base and revalidates cached data', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(catalog));
  assert.deepEqual(await loadCharityCatalog(base), catalog);
  assert.deepEqual(fetch.mock.calls[0].arguments, [`${base}data/charities.json`, { cache: 'no-cache' }]);
});

test('the browser does not treat an HTTP or parsing failure as an empty catalog', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(loadCharityCatalog(base), /503/);
  fetch.mock.mockImplementation(async () => new Response('<!doctype html>'));
  await assert.rejects(loadCharityCatalog(base), SyntaxError);
});
