import { categoryName } from './categories.mjs';

export function buildSummary(rows) {
  const spending = rows.filter((row) => row.direction !== 'in' && row.category !== 'income');
  const income = rows.filter((row) => row.direction === 'in' || row.category === 'income');

  const categoryMap = new Map();
  for (const row of spending) {
    const current = categoryMap.get(row.category) || { id: row.category, name: categoryName(row.category), total: 0, count: 0 };
    current.total += row.amount;
    current.count += 1;
    categoryMap.set(row.category, current);
  }

  const categories = [...categoryMap.values()]
    .map((item) => ({ ...item, total: Number(item.total.toFixed(2)) }))
    .sort((a, b) => b.total - a.total);

  const merchantMap = new Map();
  for (const row of spending) {
    const key = row.merchant || row.description;
    const current = merchantMap.get(key) || { merchant: key, total: 0, count: 0 };
    current.total += row.amount;
    current.count += 1;
    merchantMap.set(key, current);
  }

  const topMerchants = [...merchantMap.values()]
    .map((item) => ({ ...item, total: Number(item.total.toFixed(2)) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  const monthMap = new Map();
  for (const row of spending) {
    const month = row.date.slice(0, 7);
    const current = monthMap.get(month) || { month, total: 0, count: 0 };
    current.total += row.amount;
    current.count += 1;
    monthMap.set(month, current);
  }

  const months = [...monthMap.values()]
    .map((item) => ({ ...item, total: Number(item.total.toFixed(2)) }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const dates = rows.map((row) => row.date).sort();
  const spendingTotal = Number(spending.reduce((sum, row) => sum + row.amount, 0).toFixed(2));
  const incomeTotal = Number(income.reduce((sum, row) => sum + row.amount, 0).toFixed(2));

  return {
    rowCount: rows.length,
    spendingCount: spending.length,
    incomeCount: income.length,
    spendingTotal,
    incomeTotal,
    periodStart: dates[0] || null,
    periodEnd: dates[dates.length - 1] || null,
    categories,
    topMerchants,
    months,
  };
}
