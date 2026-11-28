import assert from 'node:assert/strict';
import { test } from 'node:test';
import { create } from 'qrcode';
import { charities } from '../src/charities.js';
import { donationAccounts } from '../src/donation-accounts.js';
import { charityIdFromPath, donationHref, epcPayload, parseDonationAmount } from '../src/donation.js';

const parse = query => parseDonationAmount(new URLSearchParams(query));

test('donation links accept exactly one decimal euro amount and preserve whole cents', () => {
  for (const [input, expected] of [['0.01', 1], ['12', 1200], ['12.5', 1250], ['12.50', 1250], ['100000.00', 10000000]]) {
    assert.equal(parse('amount=' + input), expected, input);
  }
  for (const input of ['', '0', '-1', '+1', '12,50', '1e2', '0x10', '1.001', '1.00\n', ' 1', '1.', '.5', '100000.01', 'Infinity', '€12']) {
    assert.equal(parse('amount=' + encodeURIComponent(input)), null, input);
  }
  assert.equal(parse('amount=1&amount=2'), null);
  assert.equal(parse(''), null);
  assert.equal(donationHref('nabu', 1250), '/donate/nabu?amount=12.50');
  assert.equal(donationHref('nabu', 1250, '/~wilk/hack26/'), '/~wilk/hack26/donate/nabu/?amount=12.50');
  assert.throws(() => donationHref('nabu', 0), RangeError);
  assert.throws(() => donationHref('nabu', 1.5), RangeError);
});

test('each supported charity has a route and an EPC-compatible donation account', () => {
  assert.deepEqual(Object.keys(donationAccounts).sort(), charities.map(({ id }) => id).sort());
  for (const { id } of charities) {
    const account = donationAccounts[id];
    assert.equal(charityIdFromPath(new URL(donationHref(id, 1), 'https://example.org').pathname), id);
    assert.match(account.iban, /^DE\d{20}$/);
    const rearranged = account.iban.slice(4) + account.iban.slice(0, 4).replace('DE', '1314');
    assert.equal(BigInt(rearranged) % 97n, 1n, id);
    assert.match(account.bic, /^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/);
    assert.ok(account.recipient.length <= 70 && !/[\r\n]/.test(account.recipient));
    assert.match(account.source, /^https:\/\//);
    const payload = epcPayload(account, 10000000);
    assert.ok(Buffer.byteLength(payload) <= 331);
    assert.ok(create(payload, { errorCorrectionLevel: 'M' }).version <= 13);
  }
  assert.equal(charityIdFromPath('/donate/nabu/extra'), null);
});

test('EPC QR payload keeps requested references and never takes bank details from the URL', () => {
  const cents = parse('amount=12.50&iban=DE00000000000000000000&recipient=Other&reference=Other');
  assert.deepEqual(epcPayload(donationAccounts.nabu, cents).split('\n'), [
    'BCD', '002', '1', 'SCT', 'BFSWDE33XXX', 'NABU e.V.', 'DE65370205000008051805', 'EUR12.50', '', '', 'Naturschutz',
  ]);
  assert.match(epcPayload(donationAccounts.msf, cents), /Ärzte ohne Grenzen e\.V\./u);
});
