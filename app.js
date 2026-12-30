'use strict';

const PAYMENT_LINK = 'https://buy.stripe.com/28E3cw3uJalO8K2cxsefC08';
const UNLOCK_TOKEN = 'lf9-7p3x2k';
const STORE_KEY = 'ledgerflow.static.draft';
const UNLOCK_KEY = 'ledgerflow.static.unlocked';
const PREVIEW_ROWS = 10;
const MAX_CSV_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 5000;

const CATEGORIES = [
  { id: 'groceries', name: 'Groceries & household' },
  { id: 'dining', name: 'Dining & cafes' },
  { id: 'transport', name: 'Transport' },
  { id: 'travel', name: 'Travel' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'housing', name: 'Housing & utilities' },
  { id: 'telecom', name: 'Phone & internet' },
  { id: 'software', name: 'Software & subscriptions' },
  { id: 'health', name: 'Health & fitness' },
  { id: 'education', name: 'Education' },
  { id: 'entertainment', name: 'Entertainment' },
  { id: 'insurance', name: 'Insurance' },
  { id: 'fees', name: 'Bank fees & charges' },
  { id: 'transfers', name: 'Transfers' },
  { id: 'income', name: 'Income' },
  { id: 'other', name: 'Other' },
  { id: 'uncategorised', name: 'Uncategorised' },
];
const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
function categoryName(id) { return CATEGORY_BY_ID[id]?.name || CATEGORY_BY_ID.uncategorised.name; }
function isCategoryId(id) { return Boolean(CATEGORY_BY_ID[id]); }

const RULES = [
  { pattern: /\b(salary|payroll|giro salary|pay credit|direct deposit)\b/i, category: 'income' },
  { pattern: /\b(ntuc|fairprice|cold storage|sheng siong|giant hyper|don don donki|donki|little farms|redmart)\b/i, category: 'groceries' },
  { pattern: /\b(trader joe|whole foods|safeway|tesco|sainsbury|aldi|lidl|costco)\b/i, category: 'groceries' },
  { pattern: /\b(grabfood|foodpanda|deliveroo|oddle|starbucks|coffee|cafe|toast box|ya kun|mcdonald|kfc|subway|chipotle|sweetgreen)\b/i, category: 'dining' },
  { pattern: /\b(grab(?!food)|gojek|uber|lyft|comfort delgro|citycab|smrt|transit|mrt|ez-link|simplygo|tfl)\b/i, category: 'transport' },
  { pattern: /\b(singapore airlines|scoot|jetstar|airasia|cathay|emirates|delta|united|hotel|airbnb|booking\.com|agoda|expedia)\b/i, category: 'travel' },
  { pattern: /\b(shopee|lazada|amazon(?! web)|qoo10|taobao|uniqlo|zara|ikea|courts|challenger)\b/i, category: 'shopping' },
  { pattern: /\b(sp group|sp services|city energy|utilities|electric|water bill|town council|conservancy)\b/i, category: 'housing' },
  { pattern: /\b(singtel|starhub|m1 limited|circles\.life|simba|verizon|broadband)\b/i, category: 'telecom' },
  { pattern: /\b(aws|amazon web services|google workspace|google cloud|github|figma|slack|zoom|notion|dropbox|microsoft 365|adobe|openai)\b/i, category: 'software' },
  { pattern: /\b(netflix|spotify|disney\+|youtube premium|apple music|viu)\b/i, category: 'entertainment' },
  { pattern: /\b(guardian|watsons|unity pharmacy|clinic|hospital|dental|gym|fitness first|anytime fitness|activesg)\b/i, category: 'health' },
  { pattern: /\b(coursera|udemy|tuition|university|popular bookstore)\b/i, category: 'education' },
  { pattern: /\b(aia|prudential|great eastern|income insurance|ntuc income|manulife|insurance)\b/i, category: 'insurance' },
  { pattern: /\b(stripe|bank fee|service charge|annual fee|fx fee|interest charge|late fee|atm fee)\b/i, category: 'fees' },
  { pattern: /\b(paynow|fast transfer|giro|fund transfer|wise\.com)\b/i, category: 'transfers' },
];

function cleanMerchant(raw) {
  return String(raw || '').replace(/^SQ\s*\*\s*/i, '').replace(/^TST\s*\*\s*/i, '').replace(/\s+/g, ' ').trim() || 'Transaction';
}

function categoriseTransaction(description, direction) {
  const text = String(description || '');
  if (direction === 'in') return { merchant: cleanMerchant(text), category: 'income' };
  for (const rule of RULES) {
    if (rule.pattern.test(text)) return { merchant: cleanMerchant(text), category: rule.category };
  }
  return { merchant: cleanMerchant(text), category: 'uncategorised' };
}

const DATE_HEADERS = ['date','transaction date','trans date','txn date','posted date','posting date','value date','booking date'];
const DESCRIPTION_HEADERS = ['description','memo','narrative','details','detail','payee','merchant','particulars','transaction description','reference','remarks','transaction details'];
const AMOUNT_HEADERS = ['amount','value','transaction amount','amt'];
const DEBIT_HEADERS = ['debit','withdrawal','withdrawals','money out','paid out','debit amount','outflow'];
const CREDIT_HEADERS = ['credit','deposit','deposits','money in','paid in','credit amount','inflow'];

function normaliseHeader(value) {
  return String(value || '').replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}
function findHeader(headers, candidates) {
  const normalised = headers.map((header) => ({ raw: header, key: normaliseHeader(header) }));
  for (const candidate of candidates) {
    const match = normalised.find((header) => header.key === candidate);
    if (match) return match.raw;
  }
  for (const candidate of candidates) {
    const match = normalised.find((header) => header.key.includes(candidate));
    if (match) return match.raw;
  }
  return '';
}
function detectColumns(headers) {
  const date = findHeader(headers, DATE_HEADERS);
  const description = findHeader(headers, DESCRIPTION_HEADERS);
  const amount = findHeader(headers, AMOUNT_HEADERS);
  const debit = findHeader(headers, DEBIT_HEADERS);
  const credit = findHeader(headers, CREDIT_HEADERS);
  const amountMode = !amount && (debit || credit) ? 'debit_credit' : 'amount';
  return { date, description, amount, debit, credit, amountMode, confident: Boolean(date && description && (amount || debit || credit)) };
}

function parseAmount(raw) {
  if (raw == null) return null;
  let text = String(raw).trim();
  if (!text) return null;
  const negative = /^\(.*\)$/.test(text) || text.startsWith('-') || /dr$/i.test(text);
  text = text.replace(/[()]/g, '').replace(/[^0-9.,-]/g, '');
  if (!text) return null;
  if (text.includes(',') && text.includes('.')) text = text.replace(/,/g, '');
  else if (text.includes(',') && !text.includes('.')) {
    const parts = text.split(',');
    text = parts[1] && parts[1].length === 2 ? parts[0] + '.' + parts[1] : text.replace(/,/g, '');
  }
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value)) return null;
  return negative ? -Math.abs(value) : value;
}
function pad(value) { return String(value).padStart(2, '0'); }
function validDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
function parseDate(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const year = Number(iso[1]), month = Number(iso[2]), day = Number(iso[3]);
    return validDate(year, month, day) ? iso[1] + '-' + iso[2] + '-' + iso[3] : null;
  }
  const slash = text.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if (slash) {
    const day = Number(slash[1]);
    const month = Number(slash[2]);
    let year = Number(slash[3]);
    if (year < 100) year += 2000;
    if (validDate(year, month, day)) return year + '-' + pad(month) + '-' + pad(day);
  }
  return null;
}

function parseCsvRecords(text) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let i = 0;
  let inQuotes = false;
  while (i < src.length) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i += 1; continue;
      }
      field += ch; i += 1; continue;
    }
    if (ch === '"') { inQuotes = true; i += 1; continue; }
    if (ch === ',') { row.push(field); field = ''; i += 1; continue; }
    if (ch === '\n' || ch === '\r') {
      row.push(field); field = '';
      rows.push(row); row = [];
      if (ch === '\r' && src[i + 1] === '\n') i += 2; else i += 1;
      continue;
    }
    field += ch; i += 1;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => String(v || '').trim() !== ''));
}

function parseCsvText(text) {
  const records = parseCsvRecords(text);
  if (!records.length) throw new Error('This CSV has no header row.');
  const headers = records[0].map((h) => String(h || '').replace(/^\uFEFF/, '').trim()).filter(Boolean);
  if (!headers.length) throw new Error('This CSV has no header row.');
  const rows = records.slice(1).map((rec) => {
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = rec[idx] == null ? '' : rec[idx]; });
    return obj;
  }).filter((row) => Object.values(row).some((value) => String(value || '').trim() !== ''));
  return { headers, rows, mapping: detectColumns(headers) };
}

function cell(row, key) {
  if (!key) return '';
  return row[key] == null ? '' : String(row[key]).trim();
}
function inferAmountSign(parsedRows, mapping) {
  if (mapping.amountMode !== 'amount' || !mapping.amount) return 'positive_out';
  let negative = 0;
  for (const row of parsedRows.slice(0, 40)) {
    const amount = parseAmount(cell(row, mapping.amount));
    if (amount == null || amount === 0) continue;
    if (amount < 0) negative += 1;
  }
  return negative > 0 ? 'negative_out' : 'positive_out';
}
function materialiseRows(parsedRows, mapping) {
  const amountSign = mapping.amountSign || inferAmountSign(parsedRows, mapping);
  const rows = [];
  parsedRows.forEach((raw, index) => {
    const date = parseDate(cell(raw, mapping.date));
    const description = cell(raw, mapping.description);
    if (!date || !description) return;
    let signed = null;
    let direction = 'out';
    if (mapping.amountMode === 'debit_credit') {
      const debit = parseAmount(cell(raw, mapping.debit));
      const credit = parseAmount(cell(raw, mapping.credit));
      if (debit && debit !== 0) { signed = Math.abs(debit); direction = 'out'; }
      else if (credit && credit !== 0) { signed = Math.abs(credit); direction = 'in'; }
    } else {
      const amount = parseAmount(cell(raw, mapping.amount));
      if (amount == null || amount === 0) return;
      signed = Math.abs(amount);
      direction = amountSign === 'negative_out' ? (amount < 0 ? 'out' : 'in') : (amount > 0 ? 'out' : 'in');
    }
    if (signed == null || signed === 0) return;
    const cat = categoriseTransaction(description, direction);
    rows.push({
      id: 'row_' + (index + 1),
      date,
      description,
      amount: Number(signed.toFixed(2)),
      direction,
      merchant: cat.merchant,
      category: cat.category,
    });
  });
  return rows;
}

function applyOverrides(rows, overrides) {
  return rows.map((row) => {
    const next = overrides[row.id];
    if (next && isCategoryId(next)) return { ...row, category: next };
    return row;
  });
}

function buildSummary(rows) {
  const spending = rows.filter((row) => row.direction !== 'in' && row.category !== 'income');
  const income = rows.filter((row) => row.direction === 'in' || row.category === 'income');
  const categoryMap = new Map();
  for (const row of spending) {
    const current = categoryMap.get(row.category) || { id: row.category, name: categoryName(row.category), total: 0, count: 0 };
    current.total += row.amount;
    current.count += 1;
    categoryMap.set(row.category, current);
  }
  const categories = [...categoryMap.values()].map((item) => ({ ...item, total: Number(item.total.toFixed(2)) })).sort((a, b) => b.total - a.total);
  const merchantMap = new Map();
  for (const row of spending) {
    const key = row.merchant || row.description;
    const current = merchantMap.get(key) || { merchant: key, total: 0, count: 0 };
    current.total += row.amount;
    current.count += 1;
    merchantMap.set(key, current);
  }
  const topMerchants = [...merchantMap.values()].map((item) => ({ ...item, total: Number(item.total.toFixed(2)) })).sort((a, b) => b.total - a.total).slice(0, 8);
  const monthMap = new Map();
  for (const row of spending) {
    const month = row.date.slice(0, 7);
    const current = monthMap.get(month) || { month, total: 0, count: 0 };
    current.total += row.amount;
    current.count += 1;
    monthMap.set(month, current);
  }
  const months = [...monthMap.values()].map((item) => ({ ...item, total: Number(item.total.toFixed(2)) })).sort((a, b) => a.month.localeCompare(b.month));
  const dates = rows.map((row) => row.date).sort();
  return {
    rowCount: rows.length,
    spendingCount: spending.length,
    incomeCount: income.length,
    spendingTotal: Number(spending.reduce((sum, row) => sum + row.amount, 0).toFixed(2)),
    incomeTotal: Number(income.reduce((sum, row) => sum + row.amount, 0).toFixed(2)),
    periodStart: dates[0] || null,
    periodEnd: dates[dates.length - 1] || null,
    categories, topMerchants, months,
  };
}

function csvEscape(value) {
  const text = String(value == null ? '' : value);
  return '"' + text.replace(/"/g, '""') + '"';
}
function buildCategorisedCsv(rows) {
  const header = ['Date', 'Description', 'Merchant', 'Amount', 'Direction', 'Category'].map(csvEscape).join(',');
  const lines = rows.map((row) => [
    row.date, row.description, row.merchant, row.amount.toFixed(2), row.direction === 'in' ? 'In' : 'Out', categoryName(row.category),
  ].map(csvEscape).join(','));
  return [header, ...lines].join('\r\n') + '\r\n';
}

function money(value) {
  return Number(value || 0).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pdfEscape(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
function buildSummaryPdf(rows) {
  const summary = buildSummary(rows);
  const lines = [];
  const add = (text, size, bold) => lines.push({ text: String(text), size: size || 10, bold: Boolean(bold) });
  add('LedgerFlow spending summary', 20, true);
  add(summary.periodStart && summary.periodEnd ? 'Period ' + summary.periodStart + ' to ' + summary.periodEnd : 'Period not available', 10, false);
  add('', 10, false);
  add('Period totals', 12, true);
  add('Transactions: ' + summary.rowCount, 10, false);
  add('Money out: ' + money(summary.spendingTotal), 10, false);
  add('Money in: ' + money(summary.incomeTotal), 10, false);
  add('', 10, false);
  add('Category breakdown', 12, true);
  if (!summary.categories.length) add('No spending rows in this file.', 10, false);
  else summary.categories.slice(0, 10).forEach((category) => {
    const share = summary.spendingTotal > 0 ? ((category.total / summary.spendingTotal) * 100).toFixed(1) : '0.0';
    add(category.name + ': ' + money(category.total) + '  (' + share + '%, ' + category.count + ' rows)', 10, false);
  });
  add('', 10, false);
  add('Top merchants', 12, true);
  if (!summary.topMerchants.length) add('No merchant totals to show.', 10, false);
  else summary.topMerchants.forEach((merchant) => add(merchant.merchant + ': ' + money(merchant.total) + '  (' + merchant.count + ')', 10, false));
  add('', 10, false);
  add('Monthly totals', 12, true);
  if (!summary.months.length) add('No monthly totals to show.', 10, false);
  else summary.months.slice(0, 12).forEach((month) => add(month.month + ': ' + money(month.total) + '  (' + month.count + ' rows)', 10, false));
  add('', 8, false);
  add('LedgerFlow groups transactions into general spending categories for personal review.', 8, false);

  let y = 794;
  const ops = [];
  for (const line of lines) {
    y -= line.size + 6;
    if (y < 48) break;
    const font = line.bold ? '/F2' : '/F1';
    ops.push('BT ' + font + ' ' + line.size + ' Tf 48 ' + y.toFixed(1) + ' Td (' + pdfEscape(line.text) + ') Tj ET');
  }
  const stream = ops.join('\n');
  const objects = [];
  objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n');
  objects.push('2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n');
  objects.push('3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj\n');
  objects.push('4 0 obj << /Length ' + stream.length + ' >> stream\n' + stream + '\nendstream endobj\n');
  objects.push('5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n');
  objects.push('6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n');
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xref = pdf.length;
  pdf += 'xref\n0 ' + (objects.length + 1) + '\n';
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer << /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return pdf;
}

const state = { headers: [], mapping: null, parsedRows: [], rows: [], overrides: {}, sample: false, csvText: '' };

const statusEl = document.getElementById('status');
const payStatusEl = document.getElementById('pay-status');
const uploadForm = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const dropzone = document.getElementById('dropzone');

function setStatus(message, target) {
  statusEl.hidden = true;
  statusEl.textContent = '';
  payStatusEl.hidden = true;
  payStatusEl.textContent = '';
  if (!message) return;
  const el = target || statusEl;
  el.hidden = false;
  el.textContent = message;
}
function show(id) { document.getElementById(id).classList.remove('hidden'); }
function escapeHtml(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function optionList(selected) {
  return '<option value="">Not in this file</option>' + state.headers.map((header) => {
    const isSelected = header === selected ? ' selected' : '';
    return '<option value="' + escapeHtml(header) + '"' + isSelected + '>' + escapeHtml(header) + '</option>';
  }).join('');
}
function renderMapping() {
  const mapping = state.mapping || {};
  document.getElementById('mapping-fields').innerHTML =
    '<label class="field">Date<select id="map-date">' + optionList(mapping.date) + '</select></label>' +
    '<label class="field">Description<select id="map-description">' + optionList(mapping.description) + '</select></label>' +
    '<label class="field">Amount mode<select id="map-mode">' +
      '<option value="amount"' + (mapping.amountMode === 'amount' ? ' selected' : '') + '>Single amount column</option>' +
      '<option value="debit_credit"' + (mapping.amountMode === 'debit_credit' ? ' selected' : '') + '>Debit and credit columns</option>' +
    '</select></label>' +
    '<label class="field">Amount<select id="map-amount">' + optionList(mapping.amount) + '</select></label>' +
    '<label class="field">Debit<select id="map-debit">' + optionList(mapping.debit) + '</select></label>' +
    '<label class="field">Credit<select id="map-credit">' + optionList(mapping.credit) + '</select></label>';
}
function currentRows() { return applyOverrides(state.rows, state.overrides); }
function renderPreview() {
  const rows = currentRows();
  const summary = buildSummary(rows);
  const previewRows = rows.slice(0, PREVIEW_ROWS);
  document.getElementById('sample-banner').classList.toggle('hidden', !state.sample);
  document.getElementById('preview-note').textContent =
    'Showing the first ' + previewRows.length + ' of ' + summary.rowCount + ' categorised rows. Category totals cover the whole file.';
  document.getElementById('totals').innerHTML =
    '<div><span>Money out</span><strong>' + money(summary.spendingTotal) + '</strong></div>' +
    '<div><span>Money in</span><strong>' + money(summary.incomeTotal) + '</strong></div>' +
    '<div><span>Rows</span><strong>' + summary.rowCount + '</strong></div>' +
    summary.categories.slice(0, 3).map((category) => '<div><span>' + escapeHtml(category.name) + '</span><strong>' + money(category.total) + '</strong></div>').join('');
  document.getElementById('preview-body').innerHTML = previewRows.map((row) => {
    const options = CATEGORIES.map((category) => '<option value="' + category.id + '"' + (category.id === row.category ? ' selected' : '') + '>' + escapeHtml(category.name) + '</option>').join('');
    const sign = row.direction === 'in' ? '+' : '−';
    return '<tr><td>' + escapeHtml(row.date) + '</td><td>' + escapeHtml(row.description) + '</td><td>' + sign + money(row.amount) + '</td><td><select data-row="' + escapeHtml(row.id) + '">' + options + '</select></td></tr>';
  }).join('');
  document.querySelectorAll('#preview-body select').forEach((select) => {
    select.addEventListener('change', () => {
      state.overrides[select.dataset.row] = select.value;
      saveDraft();
      renderPreview();
    });
  });
}
function saveDraft() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      csvText: state.csvText,
      mapping: state.mapping,
      overrides: state.overrides,
      sample: state.sample,
    }));
  } catch (error) {
    setStatus('This browser could not save the CSV for the return from Stripe. Keep this tab open, or allow site storage.');
  }
}
function loadDraft() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) { return null; }
}
function isUnlocked() {
  try { return localStorage.getItem(UNLOCK_KEY) === '1'; } catch (error) { return false; }
}
function setUnlocked() {
  try { localStorage.setItem(UNLOCK_KEY, '1'); } catch (error) {}
}
function rebuildFromText(text, mapping, overrides, sample) {
  const parsed = parseCsvText(text);
  state.csvText = text;
  state.headers = parsed.headers;
  state.mapping = mapping || parsed.mapping;
  state.parsedRows = parsed.rows;
  state.rows = materialiseRows(parsed.rows, state.mapping);
  state.overrides = overrides || {};
  state.sample = Boolean(sample);
  if (!state.rows.length) throw new Error('No transactions could be read. Check the column mapping and date format.');
  if (state.rows.length > MAX_ROWS) throw new Error('This CSV has more than ' + MAX_ROWS + ' transactions.');
  renderMapping();
  renderPreview();
  show('map-card');
  show('preview-card');
  if (isUnlocked()) showDownloads();
}
function showDownloads() {
  show('download-card');
  const note = document.getElementById('download-note');
  if (!state.rows.length) {
    note.textContent = 'This browser does not have the CSV from before payment. Upload the same CSV again to download the full categorised file.';
  } else {
    note.textContent = 'Unlocked. Download the full categorised CSV and the one-page summary. The file stayed in this browser.';
  }
}
function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const file = fileInput.files[0];
    if (!file) throw new Error('Choose a CSV file first.');
    if (file.size > MAX_CSV_BYTES) throw new Error('That CSV is larger than 2 MB.');
    const text = await file.text();
    rebuildFromText(text, null, {}, false);
    saveDraft();
    setStatus('');
  } catch (error) { setStatus(error.message); }
});
document.getElementById('sample-btn').addEventListener('click', async () => {
  try {
    const response = await fetch('./sample.csv');
    if (!response.ok) throw new Error('Could not load the sample CSV.');
    rebuildFromText(await response.text(), null, {}, true);
    saveDraft();
    setStatus('');
  } catch (error) { setStatus(error.message); }
});
document.getElementById('remap-btn').addEventListener('click', () => {
  try {
    const mapping = {
      date: document.getElementById('map-date').value,
      description: document.getElementById('map-description').value,
      amountMode: document.getElementById('map-mode').value,
      amount: document.getElementById('map-amount').value,
      debit: document.getElementById('map-debit').value,
      credit: document.getElementById('map-credit').value,
    };
    rebuildFromText(state.csvText, mapping, {}, state.sample);
    saveDraft();
  } catch (error) { setStatus(error.message); }
});
document.getElementById('pay-btn').addEventListener('click', () => {
  saveDraft();
});
document.getElementById('csv-btn').addEventListener('click', () => {
  if (!isUnlocked() || !state.rows.length) return;
  downloadBlob('ledgerflow-categorised.csv', new Blob([buildCategorisedCsv(currentRows())], { type: 'text/csv' }));
});
document.getElementById('pdf-btn').addEventListener('click', () => {
  if (!isUnlocked() || !state.rows.length) return;
  downloadBlob('ledgerflow-summary.pdf', new Blob([buildSummaryPdf(currentRows())], { type: 'application/pdf' }));
});
document.getElementById('print-btn').addEventListener('click', () => {
  if (!isUnlocked() || !state.rows.length) return;
  const summary = buildSummary(currentRows());
  const box = document.getElementById('print-summary');
  box.classList.remove('hidden');
  box.innerHTML = '<h3>LedgerFlow spending summary</h3><p>' +
    (summary.periodStart ? 'Period ' + summary.periodStart + ' to ' + summary.periodEnd : '') +
    '</p><p>Money out: ' + money(summary.spendingTotal) + '<br>Money in: ' + money(summary.incomeTotal) + '</p><ul>' +
    summary.categories.map((c) => '<li>' + escapeHtml(c.name) + ': ' + money(c.total) + '</li>').join('') + '</ul>';
  window.print();
});
dropzone.addEventListener('dragover', (event) => event.preventDefault());
dropzone.addEventListener('drop', (event) => {
  event.preventDefault();
  if (event.dataTransfer.files[0]) fileInput.files = event.dataTransfer.files;
});

const params = new URLSearchParams(location.search);
if (params.get('unlock') === UNLOCK_TOKEN) {
  setUnlocked();
  history.replaceState({}, '', location.pathname);
}
const draft = loadDraft();
if (draft && draft.csvText) {
  try { rebuildFromText(draft.csvText, draft.mapping, draft.overrides || {}, draft.sample); }
  catch (error) { setStatus(error.message); }
}
if (isUnlocked()) showDownloads();
if (params.get('canceled') === '1') setStatus('Checkout was cancelled. Your preview is still here if you want to try again.');
