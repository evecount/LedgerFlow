import test from 'node:test';
import assert from 'node:assert/strict';
import { categoriseTransaction } from '../lib/categorize.mjs';
import { categoryName } from '../lib/categories.mjs';

test('assigns general spending categories without tax labels', () => {
  assert.equal(categoriseTransaction('NTUC FairPrice, Jurong East', 'out').category, 'groceries');
  assert.equal(categoriseTransaction('GrabFood *Lunch set', 'out').category, 'dining');
  assert.equal(categoriseTransaction('Grab ride, CBD to office', 'out').category, 'transport');
  assert.equal(categoriseTransaction('AWS Cloud hosting', 'out').category, 'software');
  assert.equal(categoriseTransaction('Salary credit', 'in').category, 'income');
  assert.equal(categoryName('groceries'), 'Groceries & household');
  assert.doesNotMatch(categoryName('dining'), /IRS|Schedule C|deduct/i);
  assert.doesNotMatch(categoryName('software'), /tax/i);
});
