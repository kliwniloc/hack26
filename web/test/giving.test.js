import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../../plugins/attention/data/charities.json' with { type: 'json' };
import { allocateMonthly, budgetToCents, maxBudget, rebalanceShares, setShare, splitEvenly } from '../src/giving.js';

const { causes, charities } = catalog;
const entries = (...percentages) => percentages.map((percent, index) => ({ id: String(index), percent }));

test('catalog has unique route IDs and every cause has charities', () => {
  assert.equal(new Set(charities.map(({ id }) => id)).size, charities.length);
  for (const { id, cause } of charities) {
    assert.match(id, /^[a-z0-9-]+$/);
    assert.ok(Object.hasOwn(causes, cause), id);
  }
  for (const cause of Object.keys(causes)) {
    assert.ok(charities.some(charity => charity.cause === cause), cause);
  }
});

test('every charity has an expanded profile and an HTTPS website', () => {
  for (const { name, description, about, website } of charities) {
    assert.ok(about.length > description.length, name);
    assert.equal(new URL(website).protocol, 'https:', name);
  }
});

test('equal split gives any extra percentage points to the first entries', () => {
  assert.deepEqual(splitEvenly([]), []);
  assert.deepEqual(splitEvenly(entries(0)), entries(100));
  assert.deepEqual(splitEvenly(entries(0, 0, 0)), entries(34, 33, 33));
  assert.equal(splitEvenly(charities).reduce((sum, row) => sum + row.percent, 0), 100);
});

test('moving one share preserves the other ratios as closely as whole percentages allow', () => {
  const start = entries(50, 30, 20);
  assert.deepEqual(setShare(start, '0', 75), entries(75, 15, 10));
  assert.deepEqual(setShare(start, '0', 25), entries(25, 45, 30));
  assert.deepEqual(setShare(start, '0', 66), entries(66, 20, 14));
  for (let value = 0; value <= 100; value++) {
    const result = setShare(start, '1', value);
    assert.equal(result[1].percent, value);
    assert.equal(result.reduce((sum, row) => sum + row.percent, 0), 100);
  }
});

test('redistribution handles zero shares, a sole recipient, and removal', () => {
  assert.deepEqual(setShare(entries(100, 0, 0), '0', 21), entries(21, 40, 39));
  assert.deepEqual(setShare(entries(80, 20, 0), '0', 40), entries(40, 60, 0));
  assert.deepEqual(setShare(entries(100), '0', 10), entries(100));
  assert.deepEqual(setShare(entries(50, 50), '0', 120), entries(100, 0));
  assert.deepEqual(rebalanceShares(entries(30, 20)), entries(60, 40));
});

test('largest remainders keep the preview exact, even for a single cent', () => {
  const result = allocateMonthly(entries(33, 33, 34, 0), 1001);
  assert.deepEqual(result.map(({ cents }) => cents), [330, 330, 341, 0]);
  assert.deepEqual(allocateMonthly(entries(50, 50, 0), 1).map(({ cents }) => cents), [1, 0, 0]);
});

test('incomplete, over-allocated and invalid shares do not return a breakdown', () => {
  for (const shares of [[], [80], [80, 25], [undefined, 100], [101, -1], [42.5, 57.5]]) {
    assert.equal(allocateMonthly(entries(...shares), 10_000), null);
  }
});

test('budget accepts only positive euro amounts with cent precision', () => {
  assert.equal(budgetToCents(10.01), 1001);
  assert.equal(budgetToCents(0.01), 1);
  assert.equal(budgetToCents(maxBudget), maxBudget * 100);
  for (const invalid of [undefined, 0, -1, 0.001, 1.234, NaN, Infinity, maxBudget + 1]) {
    assert.equal(budgetToCents(invalid), null);
    assert.equal(allocateMonthly(entries(100), budgetToCents(invalid)), null);
  }
});
