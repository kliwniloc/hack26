const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
export const maxBudget = 100_000;

export function formatEuro(cents) {
  return money.format(cents / 100);
}

export function budgetToCents(amount) {
  if (!Number.isFinite(amount) || amount <= 0 || amount > maxBudget) return null;
  const cents = Math.round(amount * 100);
  return cents > 0 && cents / 100 === amount ? cents : null;
}

export function validPercent(value) {
  return Number.isInteger(value) && value >= 0 && value <= 100;
}

// Apportion whole units without losing percentage points or cents to rounding.
function apportion(total, weights) {
  if (!weights.length) return [];
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const divisor = weightSum || weights.length;
  const rows = weights.map(weight => {
    const weighted = total * (weightSum ? weight : 1);
    return { amount: Math.floor(weighted / divisor), remainder: weighted % divisor };
  });
  const leftover = total - rows.reduce((sum, row) => sum + row.amount, 0);
  [...rows].sort((a, b) => b.remainder - a.remainder).slice(0, leftover).forEach(row => row.amount++);
  return rows.map(row => row.amount);
}

export function splitEvenly(entries) {
  return rebalanceShares(entries.map(({ id }) => ({ id, percent: 1 })));
}

export function rebalanceShares(entries, total = 100) {
  const shares = apportion(total, entries.map(({ percent }) => percent));
  return entries.map(({ id }, index) => ({ id, percent: shares[index] }));
}

export function setShare(entries, targetId, value) {
  const target = entries.findIndex(({ id }) => id === targetId);
  if (target < 0 || !Number.isFinite(value)) return entries;
  if (entries.length === 1) return [{ id: targetId, percent: 100 }];

  const percent = Math.min(100, Math.max(0, Math.round(value)));
  const others = entries.filter(({ id }) => id !== targetId);
  const result = rebalanceShares(others, 100 - percent);
  result.splice(target, 0, { id: targetId, percent });
  return result;
}

export function allocateMonthly(entries, budgetCents) {
  if (!Number.isInteger(budgetCents) || budgetCents <= 0 || budgetCents > maxBudget * 100 ||
      !entries.every(({ percent }) => validPercent(percent)) ||
      entries.reduce((sum, { percent }) => sum + percent, 0) !== 100) return null;

  const amounts = apportion(budgetCents, entries.map(({ percent }) => percent));
  return entries.map(({ id, percent }, index) => ({ id, percent, cents: amounts[index] }));
}
