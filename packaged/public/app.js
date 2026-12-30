const state = {
  draftId: null,
  headers: [],
  mapping: null,
  categories: [],
  overrides: {},
};

const statusEl = document.getElementById('status');
const payStatusEl = document.getElementById('pay-status');
const uploadForm = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const dropzone = document.getElementById('dropzone');

function setStatus(message, target = statusEl) {
  statusEl.hidden = true;
  statusEl.textContent = '';
  if (payStatusEl) {
    payStatusEl.hidden = true;
    payStatusEl.textContent = '';
  }
  if (!message) return;
  target.hidden = false;
  target.textContent = message;
}

function show(id) {
  document.getElementById(id).classList.remove('hidden');
}

function money(value) {
  return Number(value || 0).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function optionList(selected) {
  const blank = `<option value="">Not in this file</option>`;
  return blank + state.headers.map((header) => {
    const isSelected = header === selected ? ' selected' : '';
    return `<option value="${escapeHtml(header)}"${isSelected}>${escapeHtml(header)}</option>`;
  }).join('');
}

function renderMapping() {
  const mapping = state.mapping || {};
  document.getElementById('mapping-fields').innerHTML = `
    <label class="field">Date<select id="map-date">${optionList(mapping.date)}</select></label>
    <label class="field">Description<select id="map-description">${optionList(mapping.description)}</select></label>
    <label class="field">Amount mode
      <select id="map-mode">
        <option value="amount"${mapping.amountMode === 'amount' ? ' selected' : ''}>Single amount column</option>
        <option value="debit_credit"${mapping.amountMode === 'debit_credit' ? ' selected' : ''}>Debit and credit columns</option>
      </select>
    </label>
    <label class="field">Amount<select id="map-amount">${optionList(mapping.amount)}</select></label>
    <label class="field">Debit<select id="map-debit">${optionList(mapping.debit)}</select></label>
    <label class="field">Credit<select id="map-credit">${optionList(mapping.credit)}</select></label>
  `;
}

function renderPreview(payload) {
  state.categories = payload.categories || state.categories;
  const summary = payload.summary;
  const sampleBanner = document.getElementById('sample-banner');
  if (sampleBanner) sampleBanner.classList.toggle('hidden', !state.sample);
  document.getElementById('preview-note').textContent =
    `Showing the first ${payload.previewRows.length} of ${summary.rowCount} categorised rows. Category totals cover the whole file.`;

  document.getElementById('totals').innerHTML = `
    <div><span>Money out</span><strong>${money(summary.spendingTotal)}</strong></div>
    <div><span>Money in</span><strong>${money(summary.incomeTotal)}</strong></div>
    <div><span>Rows</span><strong>${summary.rowCount}</strong></div>
    ${summary.categories.slice(0, 3).map((category) => `<div><span>${escapeHtml(category.name)}</span><strong>${money(category.total)}</strong></div>`).join('')}
  `;

  document.getElementById('preview-body').innerHTML = payload.previewRows.map((row) => {
    const options = state.categories.map((category) => {
      const selected = category.id === row.category ? ' selected' : '';
      return `<option value="${escapeHtml(category.id)}"${selected}>${escapeHtml(category.name)}</option>`;
    }).join('');
    const sign = row.direction === 'in' ? '+' : '−';
    return `<tr>
      <td>${escapeHtml(row.date)}</td>
      <td>${escapeHtml(row.description)}</td>
      <td>${sign}${money(row.amount)}</td>
      <td><select data-row="${escapeHtml(row.id)}">${options}</select></td>
    </tr>`;
  }).join('');

  document.querySelectorAll('#preview-body select').forEach((select) => {
    select.addEventListener('change', async () => {
      state.overrides[select.dataset.row] = select.value;
      await refreshPreview();
    });
  });
}

async function parseUpload({ file, sample }) {
  setStatus('');
  const body = new FormData();
  if (sample) body.set('sample', '1');
  if (file) body.set('file', file);
  const response = await fetch('/api/parse', { method: 'POST', body });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Could not read that CSV.');
  state.draftId = payload.draftId;
  state.headers = payload.headers;
  state.mapping = payload.mapping;
  state.overrides = {};
  state.sample = Boolean(sample);
  payload.sample = sample;
  renderMapping();
  renderPreview(payload);
  show('map-card');
  show('preview-card');
}

async function refreshPreview() {
  const response = await fetch('/api/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draftId: state.draftId, overrides: state.overrides }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Could not refresh the preview.');
  renderPreview(payload);
}

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await parseUpload({ file: fileInput.files[0], sample: false });
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById('sample-btn').addEventListener('click', async () => {
  try {
    await parseUpload({ sample: true });
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById('remap-btn').addEventListener('click', async () => {
  try {
    const mapping = {
      date: document.getElementById('map-date').value,
      description: document.getElementById('map-description').value,
      amountMode: document.getElementById('map-mode').value,
      amount: document.getElementById('map-amount').value,
      debit: document.getElementById('map-debit').value,
      credit: document.getElementById('map-credit').value,
    };
    const response = await fetch('/api/remap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draftId: state.draftId, mapping }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Could not apply that mapping.');
    state.mapping = payload.mapping;
    state.headers = payload.headers;
    renderMapping();
    renderPreview(payload);
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById('pay-btn').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draftId: state.draftId, overrides: state.overrides }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Could not start checkout.');
    window.location.href = payload.url;
  } catch (error) {
    setStatus(error.message, payStatusEl);
    payStatusEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});

dropzone.addEventListener('dragover', (event) => event.preventDefault());
dropzone.addEventListener('drop', (event) => {
  event.preventDefault();
  if (event.dataTransfer.files[0]) {
    fileInput.files = event.dataTransfer.files;
  }
});

if (new URLSearchParams(location.search).get('canceled') === '1') {
  setStatus('Checkout was cancelled. Your preview is still here if you want to try again.');
}
