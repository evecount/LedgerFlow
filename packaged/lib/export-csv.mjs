import Papa from 'papaparse';
import { categoryName } from './categories.mjs';

export function buildCategorisedCsv(rows) {
  const data = rows.map((row) => ({
    Date: row.date,
    Description: row.description,
    Merchant: row.merchant,
    Amount: row.amount.toFixed(2),
    Direction: row.direction === 'in' ? 'In' : 'Out',
    Category: categoryName(row.category),
  }));

  return Papa.unparse(data, {
    quotes: true,
    header: true,
  });
}
