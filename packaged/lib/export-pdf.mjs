import PDFDocument from 'pdfkit';
import { buildSummary } from './summary.mjs';

function money(value) {
  return Number(value || 0).toLocaleString('en-SG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function buildSummaryPdf(rows) {
  const summary = buildSummary(rows);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(20).text('LedgerFlow spending summary');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10).fillColor('#475569').text(
      summary.periodStart && summary.periodEnd
        ? `Period ${summary.periodStart} to ${summary.periodEnd}`
        : 'Period not available',
    );
    doc.moveDown(0.8);

    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(12).text('Period totals');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10).fillColor('#1e293b');
    doc.text(`Transactions: ${summary.rowCount}`);
    doc.text(`Money out: ${money(summary.spendingTotal)}`);
    doc.text(`Money in: ${money(summary.incomeTotal)}`);
    doc.moveDown(0.8);

    doc.font('Helvetica-Bold').fontSize(12).text('Category breakdown');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    if (summary.categories.length === 0) {
      doc.text('No spending rows in this file.');
    } else {
      for (const category of summary.categories.slice(0, 10)) {
        const share = summary.spendingTotal > 0 ? ((category.total / summary.spendingTotal) * 100).toFixed(1) : '0.0';
        doc.text(`${category.name}: ${money(category.total)}  (${share}%, ${category.count} rows)`);
      }
    }
    doc.moveDown(0.8);

    doc.font('Helvetica-Bold').fontSize(12).text('Top merchants');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    if (summary.topMerchants.length === 0) {
      doc.text('No merchant totals to show.');
    } else {
      for (const merchant of summary.topMerchants) {
        doc.text(`${merchant.merchant}: ${money(merchant.total)}  (${merchant.count})`);
      }
    }
    doc.moveDown(0.8);

    doc.font('Helvetica-Bold').fontSize(12).text('Monthly totals');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    if (summary.months.length === 0) {
      doc.text('No monthly totals to show.');
    } else {
      for (const month of summary.months) {
        doc.text(`${month.month}: ${money(month.total)}  (${month.count} rows)`);
      }
    }

    doc.moveDown(1.2);
    doc.fontSize(8).fillColor('#64748b').text(
      'LedgerFlow groups transactions into general spending categories for personal review.',
    );

    doc.end();
  });
}
