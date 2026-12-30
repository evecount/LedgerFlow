import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCategorisedCsv } from '../lib/export-csv.mjs';
import { buildSummaryPdf } from '../lib/export-pdf.mjs';
import { categoriseTransaction } from '../lib/categorize.mjs';
import { materialiseRows, parseCsvText } from '../lib/csv.mjs';
import { SAMPLE_CSV } from '../lib/sample.mjs';

function sampleRows() {
  const parsed = parseCsvText(SAMPLE_CSV);
  return materialiseRows(parsed.rows, parsed.mapping).map((row) => {
    const classified = categoriseTransaction(row.description, row.direction);
    return { ...row, ...classified };
  });
}

test('exports a categorised CSV with quoted descriptions', () => {
  const csv = buildCategorisedCsv(sampleRows());
  assert.match(csv, /Groceries & household/);
  assert.match(csv, /"NTUC FairPrice, Jurong East"/);
  assert.match(csv, /Income/);
});

test('exports a one-page PDF summary', async () => {
  const pdf = await buildSummaryPdf(sampleRows());
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
  assert.ok(pdf.length > 500);
});
