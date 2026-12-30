export async function sendDownloadEmail({ to, csvUrl, pdfUrl }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey || !to) return { sent: false, reason: 'not_configured' };

  const from = (process.env.RESEND_FROM_EMAIL || 'LedgerFlow <gwen@evecount.com>').trim();
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Your LedgerFlow downloads',
      text: [
        'Thanks for buying LedgerFlow.',
        '',
        `Categorised spreadsheet (CSV): ${csvUrl}`,
        `Spending summary PDF: ${pdfUrl}`,
        '',
        'These links expire automatically.',
        '',
        "Digital downloads are non-refundable once delivered, except in cases of technical error or duplicate charge—email gwen@evecount.com and we'll make it right.",
      ].join('\n'),
    }),
  });

  if (!response.ok) {
    return { sent: false, reason: 'resend_error' };
  }
  return { sent: true };
}
