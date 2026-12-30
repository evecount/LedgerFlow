import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../lib/app.mjs';
import { createStore } from '../lib/db.mjs';
import { SAMPLE_CSV } from '../lib/sample.mjs';

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

async function withApp(stripe, fn) {
  const sqlitePath = path.join(os.tmpdir(), `ledgerflow-${Date.now()}-${Math.random()}.db`);
  const store = await createStore({ sqlitePath, tursoUrl: '', databaseUrl: '' });
  const app = await createApp({ store, stripe });
  const { server, url } = await listen(app);
  try {
    await fn({ url, store });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await store.close();
    fs.rmSync(sqlitePath, { force: true });
  }
}

function mockStripe(state) {
  return {
    checkout: {
      sessions: {
        create: async (params) => {
          state.created = params;
          return { id: 'cs_test_123', url: 'https://checkout.stripe.test/pay/cs_test_123' };
        },
        retrieve: async (id) => state.sessions[id],
      },
    },
    webhooks: {
      constructEvent: (body, signature, secret) => {
        if (signature !== 'valid' || secret !== 'whsec_test') {
          throw new Error('bad signature');
        }
        return JSON.parse(Buffer.isBuffer(body) ? body.toString('utf8') : String(body));
      },
    },
  };
}

async function parseSample(url) {
  const body = new FormData();
  body.set('sample', '1');
  const response = await fetch(`${url}/api/parse`, { method: 'POST', body });
  const payload = await response.json();
  assert.equal(response.status, 200);
  return payload;
}

test('checkout uses the server-side price and success verifies payment', async () => {
  const state = { sessions: {} };
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  process.env.DOWNLOAD_TOKEN_SECRET = 'test-download-secret';
  await withApp(mockStripe(state), async ({ url }) => {
    const preview = await parseSample(url);
    assert.equal(preview.previewRows.length, 10);
    assert.ok(preview.summary.categories.length > 0);
    assert.match(preview.privacy, /not permanently stored/);

    const checkout = await fetch(`${url}/api/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draftId: preview.draftId, overrides: { row_1: 'shopping' } }),
    });
    const checkoutPayload = await checkout.json();
    assert.equal(checkout.status, 200);
    assert.equal(state.created.mode, 'payment');
    assert.equal(state.created.line_items[0].price, 'price_1UsGpKJX7P4FcFtY4MFeBgZO');
    assert.equal(state.created.metadata.orderId, preview.draftId);
    assert.equal(Object.keys(state.created.metadata).length, 1);
    assert.match(state.created.success_url, /\/success\?session_id=\{CHECKOUT_SESSION_ID\}/);
    assert.match(checkoutPayload.url, /checkout\.stripe\.test/);

    state.sessions.cs_test_123 = {
      id: 'cs_test_123',
      payment_status: 'paid',
      amount_total: 900,
      currency: 'usd',
      metadata: { orderId: preview.draftId },
      payment_intent: 'pi_123',
      customer_details: { email: 'buyer@example.com' },
    };

    const success = await fetch(`${url}/success?session_id=cs_test_123`);
    const html = await success.text();
    assert.equal(success.status, 200);
    assert.match(html, /Download categorised CSV/);
    assert.match(html, /Download spending summary PDF/);

    const csvHref = html.match(/href="([^"]+\/download\/[^"]+\/csv[^"]*)"/)[1].replace(/&amp;/g, '&');
    const pdfHref = html.match(/href="([^"]+\/download\/[^"]+\/pdf[^"]*)"/)[1].replace(/&amp;/g, '&');
    const csv = await fetch(csvHref);
    const pdf = await fetch(pdfHref);
    assert.equal(csv.status, 200);
    assert.match(await csv.text(), /Shopping/);
    assert.equal(pdf.status, 200);
    const pdfBytes = Buffer.from(await pdf.arrayBuffer());
    assert.equal(pdfBytes.subarray(0, 4).toString(), '%PDF');
  });
});

test('success rejects unpaid or wrong-amount sessions', async () => {
  const state = {
    sessions: {
      cs_bad: {
        id: 'cs_bad',
        payment_status: 'unpaid',
        amount_total: 900,
        currency: 'usd',
        metadata: { orderId: 'missing' },
      },
    },
  };
  await withApp(mockStripe(state), async ({ url }) => {
    const response = await fetch(`${url}/success?session_id=cs_bad`);
    assert.equal(response.status, 402);
  });
});

test('webhook is idempotent and full refunds revoke downloads', async () => {
  const state = { sessions: {} };
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  process.env.DOWNLOAD_TOKEN_SECRET = 'test-download-secret';
  await withApp(mockStripe(state), async ({ url }) => {
    const preview = await parseSample(url);
    await fetch(`${url}/api/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draftId: preview.draftId }),
    });

    const paidEvent = {
      id: 'evt_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_123',
          payment_status: 'paid',
          amount_total: 900,
          currency: 'usd',
          metadata: { orderId: preview.draftId },
          payment_intent: 'pi_123',
          customer_details: { email: 'buyer@example.com' },
        },
      },
    };

    const first = await fetch(`${url}/api/stripe/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'valid' },
      body: JSON.stringify(paidEvent),
    });
    assert.equal(first.status, 200);

    const second = await fetch(`${url}/api/stripe/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'valid' },
      body: JSON.stringify(paidEvent),
    });
    const secondPayload = await second.json();
    assert.equal(secondPayload.duplicate, true);

    state.sessions.cs_test_123 = paidEvent.data.object;
    const success = await fetch(`${url}/success?session_id=cs_test_123`);
    const html = await success.text();
    const csvHref = html.match(/href="([^"]+\/download\/[^"]+\/csv[^"]*)"/)[1].replace(/&amp;/g, '&');

    const refund = await fetch(`${url}/api/stripe/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': 'valid' },
      body: JSON.stringify({
        id: 'evt_refund',
        type: 'charge.refunded',
        data: { object: { refunded: true, amount: 900, amount_refunded: 900, payment_intent: 'pi_123' } },
      }),
    });
    assert.equal(refund.status, 200);

    const revoked = await fetch(csvHref);
    assert.equal(revoked.status, 410);
  });
});

test('sample CSV constant stays labelled as sample data', () => {
  assert.match(SAMPLE_CSV, /NTUC FairPrice/);
});
