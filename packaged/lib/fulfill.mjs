import { EXPECTED_AMOUNT_CENTS, EXPECTED_CURRENCY, ORDER_TTL_MS } from './config.mjs';
import { buildCategorisedCsv } from './export-csv.mjs';
import { buildSummaryPdf } from './export-pdf.mjs';
import { sendDownloadEmail } from './email.mjs';
import { signDownloadToken } from './tokens.mjs';

export function sessionLooksPaid(session) {
  return (
    session &&
    session.payment_status === 'paid' &&
    session.amount_total === EXPECTED_AMOUNT_CENTS &&
    String(session.currency || '').toLowerCase() === EXPECTED_CURRENCY
  );
}

export async function generateOutputs(rows) {
  const csv = buildCategorisedCsv(rows);
  const pdf = await buildSummaryPdf(rows);
  return {
    csvOutput: csv,
    pdfOutput: pdf.toString('base64'),
  };
}

export async function fulfillPaidOrder({ store, order, session, secret, baseUrl }) {
  if (!order || order.refunded) {
    const error = new Error('This download is no longer available.');
    error.status = 410;
    throw error;
  }

  let next = order;
  if (!order.csvOutput || !order.pdfOutput) {
    const stored = JSON.parse(order.rowsJson || '[]');
    const rows = Array.isArray(stored) ? stored : stored.rows || [];
    const outputs = await generateOutputs(rows);
    next = await store.updateOrder(order.id, {
      ...outputs,
      status: 'paid',
      stripeSessionId: session.id,
      paymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id || order.paymentIntentId,
      customerEmail: session.customer_details?.email || session.customer_email || order.customerEmail,
      expiresAt: Date.now() + ORDER_TTL_MS,
      rowsJson: null,
    });
  } else if (order.status !== 'paid') {
    next = await store.updateOrder(order.id, {
      status: 'paid',
      stripeSessionId: session.id,
      paymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id || order.paymentIntentId,
      customerEmail: session.customer_details?.email || session.customer_email || order.customerEmail,
    });
  }

  const expiresAt = next.expiresAt;
  const csvToken = signDownloadToken({ orderId: next.id, kind: 'csv', expiresAt, secret });
  const pdfToken = signDownloadToken({ orderId: next.id, kind: 'pdf', expiresAt, secret });
  const csvUrl = `${baseUrl}/download/${next.id}/csv?token=${encodeURIComponent(csvToken)}`;
  const pdfUrl = `${baseUrl}/download/${next.id}/pdf?token=${encodeURIComponent(pdfToken)}`;

  if (next.customerEmail) {
    await sendDownloadEmail({ to: next.customerEmail, csvUrl, pdfUrl }).catch(() => ({ sent: false }));
  }

  return { order: next, csvUrl, pdfUrl, csvToken, pdfToken };
}
