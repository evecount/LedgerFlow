import Papa from 'papaparse';

const DATE_HEADERS = [
  'date',
  'transaction date',
  'trans date',
  'txn date',
  'posted date',
  'posting date',
  'value date',
  'booking date',
];

const DESCRIPTION_HEADERS = [
  'description',
  'memo',
  'narrative',
  'details',
  'detail',
  'payee',
  'merchant',
  'particulars',
  'transaction description',
  'reference',
  'remarks',
  'transaction details',
];

const AMOUNT_HEADERS = ['amount', 'value', 'transaction amount', 'amt'];
const DEBIT_HEADERS = ['debit', 'withdrawal', 'withdrawals', 'money out', 'paid out', 'debit amount', 'outflow'];
const CREDIT_HEADERS = ['credit', 'deposit', 'deposits', 'money in', 'paid in', 'credit amount', 'inflow'];

function normaliseHeader(value) {
  return String(value || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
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

export function detectColumns(headers) {
  const date = findHeader(headers, DATE_HEADERS);
  const description = findHeader(headers, DESCRIPTION_HEADERS);
  const amount = findHeader(headers, AMOUNT_HEADERS);
  const debit = findHeader(headers, DEBIT_HEADERS);
  const credit = findHeader(headers, CREDIT_HEADERS);
  const amountMode = !amount && (debit || credit) ? 'debit_credit' : 'amount';
  return {
    date,
    description,
    amount,
    debit,
    credit,
    amountMode,
    confident: Boolean(date && description && (amount || debit || credit)),
  };
}

export function parseAmount(raw) {
  if (raw == null) return null;
  let text = String(raw).trim();
  if (!text) return null;
  const negative = /^\(.*\)$/.test(text) || text.startsWith('-') || /dr$/i.test(text);
  text = text.replace(/[()]/g, '').replace(/[^0-9.,-]/g, '');
  if (!text) return null;
  if (text.includes(',') && text.includes('.')) {
    text = text.replace(/,/g, '');
  } else if (text.includes(',') && !text.includes('.')) {
    const parts = text.split(',');
    text = parts[1] && parts[1].length === 2 ? `${parts[0]}.${parts[1]}` : text.replace(/,/g, '');
  }
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value)) return null;
  return negative ? -Math.abs(value) : value;
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function validDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function parseDate(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;

  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    return validDate(year, month, day) ? `${iso[1]}-${iso[2]}-${iso[3]}` : null;
  }

  const slash = text.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if (slash) {
    const day = Number(slash[1]);
    const month = Number(slash[2]);
    let year = Number(slash[3]);
    if (year < 100) year += 2000;
    if (validDate(year, month, day)) {
      return `${year}-${pad(month)}-${pad(day)}`;
    }
  }

  return null;
}

export function parseCsvText(text) {
  const parsed = Papa.parse(String(text || '').replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => String(header || '').replace(/^\uFEFF/, '').trim(),
  });

  const headers = (parsed.meta.fields || []).filter(Boolean);
  if (headers.length === 0) {
    throw new Error('This CSV has no header row.');
  }

  return {
    headers,
    rows: parsed.data.filter((row) => Object.values(row).some((value) => String(value || '').trim() !== '')),
    errors: parsed.errors || [],
    mapping: detectColumns(headers),
  };
}

function cell(row, key) {
  if (!key) return '';
  return row[key] == null ? '' : String(row[key]).trim();
}

export function inferAmountSign(parsedRows, mapping) {
  if (mapping.amountMode !== 'amount' || !mapping.amount) return 'positive_out';
  let negative = 0;
  let positive = 0;
  for (const row of parsedRows.slice(0, 40)) {
    const amount = parseAmount(cell(row, mapping.amount));
    if (amount == null || amount === 0) continue;
    if (amount < 0) negative += 1;
    else positive += 1;
  }
  if (negative > 0) return 'negative_out';
  return 'positive_out';
}

export function materialiseRows(parsedRows, mapping) {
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
      if (debit && debit !== 0) {
        signed = Math.abs(debit);
        direction = 'out';
      } else if (credit && credit !== 0) {
        signed = Math.abs(credit);
        direction = 'in';
      }
    } else {
      const amount = parseAmount(cell(raw, mapping.amount));
      if (amount == null || amount === 0) return;
      signed = Math.abs(amount);
      if (amountSign === 'negative_out') {
        direction = amount < 0 ? 'out' : 'in';
      } else {
        direction = amount > 0 ? 'out' : 'in';
      }
    }

    if (signed == null || signed === 0) return;

    rows.push({
      id: `row_${index + 1}`,
      date,
      description,
      amount: Number(signed.toFixed(2)),
      direction,
    });
  });

  return rows;
}
