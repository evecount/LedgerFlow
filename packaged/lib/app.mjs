import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Stripe from 'stripe';
import { CATEGORIES, isCategoryId } from './categories.mjs';
import { applyCategoryOverrides, categoriseTransaction } from './categorize.mjs';
import {
  EXPECTED_AMOUNT_CENTS,
  EXPECTED_CURRENCY,
  MAX_CSV_BYTES,
  MAX_ROWS,
  ORDER_TTL_MS,
  PREVIEW_ROWS,
  getBaseUrl,
  getPriceId,
  randomLetters,
} from './config.mjs';
import { inferAmountSign, materialiseRows, parseCsvText } from './csv.mjs';
import { getDownloadSecret } from './db.mjs';
import { fulfillPaidOrder, sessionLooksPaid } from './fulfill.mjs';
import { SAMPLE_CSV } from './sample.mjs';
import { buildSummary } from './summary.mjs';
import { verifyDownloadToken } from './tokens.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CSV_BYTES, files: 1 },
});

function createStripeClient(secretKey) {
  if (!secretKey) return null;
  return new Stripe(secretKey, { apiVersion: '2026-12-16.endive' });
}

function categoriseRows(rows) {
  return rows.map((row) => {
    const classified = categoriseTransaction(row.description, row.direction);
    return { ...row, merchant: classified.merchant, category: classified.category };
  });
}

function publicPreview(rows) {
  return {
    previewRows: rows.slice(0, PREVIEW_ROWS),
    remainingCount: Math.max(0, rows.length - PREVIEW_ROWS),
    summary: buildSummary(rows),
    categories: CATEGORIES,
  };
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function createApp({ store, stripe, stripeSecret } = {}) {
  const app = express();
  const stripeClient = stripe || createStripeClient(stripeSecret ?? process.env.STRIPE_SECRET_KEY);
  const downloadSecret = await getDownloadSecret(store);

  app.disable('x-powered-by');

  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
    if (!webhookSecret) {
      return res.status(503).json({ error: 'Webhook secret is not configured.' });
    }
    if (!stripeClient) {
      return res.status(503).json({ error: 'Stripe is not configured.' });
    }

    let event;
    try {
      event = stripeClient.webhooks.constructEvent(req.body, req.get('stripe-signature'), webhookSecret);
    } catch {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    const fresh = await store.rememberEvent(event.id);
    if (!fresh) {
      return res.json({ received: true, duplicate: true });
    }

    try {
      if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
        const session = event.data.object;
        if (sessionLooksPaid(session) || (event.type === 'checkout.session.async_payment_succeeded' && session.payment_status === 'paid')) {
          if (!sessionLooksPaid(session)) {
            return res.json({ received: true, ignored: true });
          }
          const orderId = session.metadata?.orderId;
          const order = (orderId && (await store.getOrder(orderId))) || (await store.getOrderBySession(session.id));
          if (order) {
            await fulfillPaidOrder({
              store,
              order,
              session,
              secret: downloadSecret,
              baseUrl: getBaseUrl(req),
            });
          }
        }
      }

      if (event.type === 'charge.refunded') {
        const charge = event.data.object;
        const fullRefund = charge.refunded === true || charge.amount_refunded === charge.amount;
        if (fullRefund) {
          const paymentIntentId = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
          const order = paymentIntentId ? await store.getOrderByPaymentIntent(paymentIntentId) : null;
          if (order) {
            await store.updateOrder(order.id, {
              refunded: true,
              status: 'refunded',
              csvOutput: null,
              pdfOutput: null,
              rowsJson: null,
            });
          }
        }
      }

      return res.json({ received: true });
    } catch (error) {
      console.error('webhook processing failed', error?.message || error);
      return res.status(500).json({ error: 'Webhook processing failed.' });
    }
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false }));
  app.use(express.static(PUBLIC_DIR));

  app.get('/api/health', async (_req, res) => {
    await store.cleanupExpired();
    res.json({ ok: true, storage: store.kind });
  });

  app.get('/api/categories', (_req, res) => {
    res.json({ categories: CATEGORIES });
  });

  app.get('/api/sample.csv', (_req, res) => {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ledgerflow-sample.csv"');
    res.send(SAMPLE_CSV);
  });

  app.post('/api/parse', upload.single('file'), async (req, res) => {
    try {
      await store.cleanupExpired();
      const sample = req.body?.sample === '1' || req.body?.sample === 'true';
      const csvText = sample ? SAMPLE_CSV : req.file?.buffer?.toString('utf8');
      if (!csvText) {
        return res.status(400).json({ error: 'Upload a CSV file to continue.' });
      }
      if (req.file && !/\.csv$/i.test(req.file.originalname || '') && req.file.mimetype !== 'text/csv' && req.file.mimetype !== 'application/vnd.ms-excel') {
        return res.status(400).json({ error: 'LedgerFlow accepts CSV files only.' });
      }

      const parsed = parseCsvText(csvText);
      const mapping = {
        ...parsed.mapping,
        amountSign: inferAmountSign(parsed.rows, parsed.mapping),
      };
      const materialised = materialiseRows(parsed.rows, mapping);
      if (materialised.length > MAX_ROWS) {
        return res.status(400).json({ error: `This file has more than ${MAX_ROWS} rows.` });
      }

      const rows = categoriseRows(materialised);
      const draftId = crypto.randomUUID();
      await store.createOrder({
        id: draftId,
        status: 'draft',
        rowsJson: JSON.stringify({ csvText, rows, mapping, headers: parsed.headers, sample }),
        createdAt: Date.now(),
        expiresAt: Date.now() + ORDER_TTL_MS,
        refunded: false,
      });

      res.json({
        draftId,
        headers: parsed.headers,
        mapping,
        sample: Boolean(sample),
        privacy: 'Uploaded bank files are processed in memory and are not permanently stored.',
        ...publicPreview(rows),
      });
    } catch (error) {
      res.status(400).json({ error: error.message || 'Could not read that CSV.' });
    }
  });

  app.post('/api/remap', async (req, res) => {
    try {
      const { draftId, mapping } = req.body || {};
      const order = await store.getOrder(draftId);
      if (!order || order.status !== 'draft') {
        return res.status(404).json({ error: 'This preview has expired. Upload the CSV again.' });
      }
      const stored = JSON.parse(order.rowsJson || '{}');
      if (!stored.csvText) {
        return res.status(400).json({ error: 'Upload the CSV again to apply a new column mapping.' });
      }
      const parsed = parseCsvText(stored.csvText);
      const nextMapping = {
        ...parsed.mapping,
        ...mapping,
        amountSign: mapping?.amountSign || inferAmountSign(parsed.rows, { ...parsed.mapping, ...mapping }),
      };
      const materialised = materialiseRows(parsed.rows, nextMapping);
      if (materialised.length === 0) {
        return res.status(400).json({ error: 'No transactions could be read with that column mapping.' });
      }
      const rows = categoriseRows(materialised);
      await store.updateOrder(order.id, {
        rowsJson: JSON.stringify({ ...stored, rows, mapping: nextMapping, headers: parsed.headers }),
      });
      res.json({
        draftId,
        headers: parsed.headers,
        mapping: nextMapping,
        ...publicPreview(rows),
      });
    } catch {
      res.status(400).json({ error: 'Could not update the preview.' });
    }
  });

  app.post('/api/preview', async (req, res) => {
    try {
      const { draftId, overrides } = req.body || {};
      const order = await store.getOrder(draftId);
      if (!order || order.status !== 'draft') {
        return res.status(404).json({ error: 'This preview has expired. Upload the CSV again.' });
      }
      const stored = JSON.parse(order.rowsJson || '{}');
      const rows = applyCategoryOverrides(stored.rows || [], overrides || {});
      await store.updateOrder(order.id, {
        rowsJson: JSON.stringify({ ...stored, rows }),
      });
      res.json({ draftId, ...publicPreview(rows) });
    } catch {
      res.status(400).json({ error: 'Could not refresh the preview.' });
    }
  });

  app.post('/api/checkout', async (req, res) => {
    try {
      await store.cleanupExpired();
      if (!stripeClient) {
        return res.status(503).json({ error: 'Checkout is temporarily unavailable. Please try again shortly or email gwen@evecount.com.' });
      }
      const { draftId, overrides } = req.body || {};
      const order = await store.getOrder(draftId);
      if (!order || order.status !== 'draft') {
        return res.status(404).json({ error: 'This preview has expired. Upload the CSV again.' });
      }

      const stored = JSON.parse(order.rowsJson || '{}');
      const rows = applyCategoryOverrides(stored.rows || [], overrides || {});
      if (!rows.length) {
        return res.status(400).json({ error: 'There are no transactions to export.' });
      }
      for (const row of rows) {
        if (!isCategoryId(row.category)) {
          return res.status(400).json({ error: 'One or more categories are invalid.' });
        }
      }

      await store.updateOrder(order.id, {
        rowsJson: JSON.stringify({ ...stored, rows }),
        status: 'pending',
      });

      const baseUrl = getBaseUrl(req);
      const session = await stripeClient.checkout.sessions.create({
        mode: 'payment',
        line_items: [{ price: getPriceId(), quantity: 1 }],
        success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/?canceled=1`,
        metadata: { orderId: order.id },
        integration_identifier: `ledgerflow_checkout_${randomLetters(8)}`,
      });

      await store.updateOrder(order.id, { stripeSessionId: session.id, status: 'pending' });
      res.json({ url: session.url, orderId: order.id });
    } catch (error) {
      res.status(500).json({ error: 'Could not start checkout. Please try again or email gwen@evecount.com.' });
    }
  });

  app.get('/success', async (req, res) => {
    const sessionId = String(req.query.session_id || '');
    if (!sessionId) {
      return res.status(400).send(renderMessage('Missing payment session', 'Return to LedgerFlow and try the download again.'));
    }
    if (!stripeClient) {
      return res.status(503).send(renderMessage('Checkout is not configured', 'Payment verification needs STRIPE_SECRET_KEY.'));
    }

    try {
      const session = await stripeClient.checkout.sessions.retrieve(sessionId);
      if (!sessionLooksPaid(session)) {
        return res.status(402).send(renderMessage('Payment not confirmed', 'This Checkout Session is not a completed US$9 payment.'));
      }
      const orderId = session.metadata?.orderId;
      const order = (orderId && (await store.getOrder(orderId))) || (await store.getOrderBySession(session.id));
      if (!order) {
        return res.status(404).send(renderMessage('Order not found', 'The payment was verified, but the categorised file is no longer available. Email gwen@evecount.com.'));
      }
      if (order.refunded) {
        return res.status(410).send(renderMessage('Download revoked', 'This order was refunded, so the files are no longer available.'));
      }

      const fulfilled = await fulfillPaidOrder({
        store,
        order,
        session,
        secret: downloadSecret,
        baseUrl: getBaseUrl(req),
      });

      res.send(renderSuccess(fulfilled));
    } catch (error) {
      console.error('success verification failed', error?.message || error);
      res.status(500).send(renderMessage('Could not verify payment', 'Please refresh this page or email gwen@evecount.com.'));
    }
  });

  app.get('/download/:orderId/:kind', async (req, res) => {
    const { orderId, kind } = req.params;
    if (kind !== 'csv' && kind !== 'pdf') {
      return res.status(404).json({ error: 'Unknown file.' });
    }
    const order = await store.getOrder(orderId);
    if (!order || order.refunded || order.status !== 'paid') {
      return res.status(410).json({ error: 'This download is no longer available.' });
    }
    const ok = verifyDownloadToken({
      orderId,
      kind,
      token: String(req.query.token || ''),
      secret: downloadSecret,
    });
    if (!ok) {
      return res.status(403).json({ error: 'This download link is invalid or has expired.' });
    }

    if (kind === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="ledgerflow-categorised.csv"');
      return res.send(order.csvOutput || '');
    }

    const pdf = Buffer.from(order.pdfOutput || '', 'base64');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="ledgerflow-summary.pdf"');
    return res.send(pdf);
  });

  app.get('/cancel', (_req, res) => {
    res.redirect('/?canceled=1');
  });

  return app;
}

function renderMessage(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · LedgerFlow</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="shell">
    <section class="card">
      <p class="eyebrow">LedgerFlow</p>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(body)}</p>
      <p><a class="button" href="/">Back to LedgerFlow</a></p>
    </section>
  </main>
</body>
</html>`;
}

function renderSuccess({ csvUrl, pdfUrl }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Your LedgerFlow downloads</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="shell">
    <section class="card">
      <p class="eyebrow">Payment confirmed</p>
      <h1>Your files are ready</h1>
      <p>Download the full categorised spreadsheet and the one-page spending summary. These links expire automatically. Uploaded bank files are not permanently stored.</p>
      <div class="actions">
        <a class="button" href="${escapeHtml(csvUrl)}">Download categorised CSV</a>
        <a class="button secondary" href="${escapeHtml(pdfUrl)}">Download spending summary PDF</a>
      </div>
      <p class="fineprint">Digital downloads are non-refundable once delivered, except in cases of technical error or duplicate charge—email gwen@evecount.com and we'll make it right.</p>
    </section>
  </main>
</body>
</html>`;
}
