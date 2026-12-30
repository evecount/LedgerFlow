import test from 'node:test';
import assert from 'node:assert/strict';
import { detectColumns, materialiseRows, parseCsvText, parseDate } from '../lib/csv.mjs';
import { SAMPLE_CSV, SAMPLE_CSV_ISO } from '../lib/sample.mjs';

test('parses quoted fields and commas inside descriptions', () => {
  const parsed = parseCsvText(SAMPLE_CSV);
  assert.equal(parsed.mapping.amountMode, 'debit_credit');
  const rows = materialiseRows(parsed.rows, parsed.mapping);
  const fairprice = rows.find((row) => row.description.includes('NTUC FairPrice'));
  assert.ok(fairprice);
  assert.equal(fairprice.description, 'NTUC FairPrice, Jurong East');
  assert.equal(fairprice.amount, 86.4);
  assert.equal(fairprice.direction, 'out');
});

test('parses DD/MM/YYYY and YYYY-MM-DD dates', () => {
  assert.equal(parseDate('02/10/2026'), '2026-10-02');
  assert.equal(parseDate('2026-10-02'), '2026-10-02');
  const parsed = parseCsvText(SAMPLE_CSV_ISO);
  const rows = materialiseRows(parsed.rows, { ...parsed.mapping, amountSign: 'negative_out' });
  assert.equal(rows[0].date, '2026-10-02');
  assert.equal(rows[0].description, 'Coffee Bean, "Orchard" outlet');
  assert.equal(rows[0].direction, 'out');
  assert.equal(rows[2].direction, 'in');
});

test('auto-detects debit and credit columns', () => {
  const mapping = detectColumns(['Date', 'Description', 'Debit', 'Credit']);
  assert.equal(mapping.date, 'Date');
  assert.equal(mapping.description, 'Description');
  assert.equal(mapping.debit, 'Debit');
  assert.equal(mapping.credit, 'Credit');
  assert.equal(mapping.confident, true);
});
