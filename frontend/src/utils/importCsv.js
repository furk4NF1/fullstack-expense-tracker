export const MAX_CSV_BYTES = 1024 * 1024;
export const MAX_CSV_ROWS = 500;
const headers = {
  type: ['İşlem Türü', 'Transaction type'], amount: ['Tutar (TL)', 'Amount (TRY)'],
  description: ['Açıklama', 'Description'], expenseDate: ['Tarih', 'Date'], categoryName: ['Kategori', 'Category']
};
const normalize = value => value.trim().normalize('NFC').toLocaleLowerCase('tr');

function readTable(text, delimiter) {
  const rows = []; let row = [], cell = '', quoted = false, closed = false;
  const pushCell = () => { row.push(cell); cell = ''; closed = false; };
  const pushRow = () => { pushCell(); if (row.some(value => value.trim())) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') { quoted = false; closed = true; }
      else cell += c;
    } else if (c === delimiter) pushCell();
    else if (c === '\n' || c === '\r') { pushRow(); if (c === '\r' && text[i + 1] === '\n') i++; }
    else if (c === '"' && cell === '' && !closed) quoted = true;
    else if (closed || c === '"') throw new Error('CSV tırnak yapısı geçersiz.');
    else cell += c;
    if (rows.length > MAX_CSV_ROWS + 1) throw new Error('Bir dosyada en fazla 500 işlem olabilir.');
  }
  if (quoted) throw new Error('CSV tırnak yapısı geçersiz.');
  pushRow();
  return rows;
}

export function parseImportCsv(source) {
  const text = source.replace(/^\uFEFF/, '');
  if (new TextEncoder().encode(text).length > MAX_CSV_BYTES) throw new Error('Dosya en fazla 1 MB olabilir.');
  let table, columns;
  for (const delimiter of [';', ',']) {
    try {
      const candidate = readTable(text, delimiter);
      const head = candidate[0] ?? [];
      const indices = Object.fromEntries(Object.entries(headers).map(([key, aliases]) =>
        [key, head.findIndex(value => aliases.some(alias => normalize(alias) === normalize(value)))]));
      if (head.length === 5 && Object.values(indices).every(index => index >= 0)) { table = candidate; columns = indices; break; }
    } catch (error) { if (delimiter === ',') throw error; }
  }
  if (!table) throw new Error('Başlıklar tanınmadı. Örnek CSV dosyasını kullan.');
  if (table.length < 2) throw new Error('Dosyada işlem bulunamadı.');
  if (table.length - 1 > MAX_CSV_ROWS) throw new Error('Bir dosyada en fazla 500 işlem olabilir.');
  return table.slice(1).map((cells, index) => ({
    row: index + 2, malformed: cells.length !== 5,
    ...Object.fromEntries(Object.entries(columns).map(([key, column]) => [key, (cells[column] ?? '').trim()]))
  }));
}

function validDate(value) {
  const parts = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
  const iso = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.slice(0, 4) === '0000') return null;
  const date = new Date(iso + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}
export const importFingerprint = row => JSON.stringify([
  row.type, Number(row.amount).toFixed(2), row.description.trim(), row.expenseDate, String(row.categoryId), String(row.walletId ?? '')
]);

export function previewImportRows(records, categories, existing = [], mappings = {}, walletId) {
  const seen = new Set(existing.map(importFingerprint));
  return records.map(record => {
    const errors = [];
    const type = new Map([['gelir', 'INCOME'], ['income', 'INCOME'], ['gider', 'EXPENSE'], ['expense', 'EXPENSE']]).get(record.type.toLowerCase());
    const amountText = record.amount.replace(',', '.');
    const amount = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(amountText) ? Number(amountText) : NaN;
    const expenseDate = validDate(record.expenseDate);
    const matched = categories.find(category => normalize(category.name) === normalize(record.categoryName));
    const categoryId = Object.hasOwn(mappings, record.categoryName) ? Number(mappings[record.categoryName]) : matched?.id;
    if (record.malformed) errors.push('Sütun sayısı hatalı.');
    if (!type) errors.push('Tür Gelir veya Gider olmalı.');
    if (!Number.isFinite(amount) || amount < 0.01) errors.push('Tutar pozitif ve en fazla iki ondalıklı olmalı; binlik ayırıcı kullanma.');
    if (!expenseDate) errors.push('Geçerli bir tarih yaz: YYYY-AA-GG veya GG.AA.YYYY.');
    if (!record.description || record.description.length > 120) errors.push('Açıklama 1–120 karakter olmalı.');
    if (!categories.some(category => category.id === categoryId)) errors.push('Kategori eşleştirilmeli.');
    const payload = { type, amount, description: record.description, expenseDate, categoryId, ...(walletId ? { walletId: Number(walletId) } : {}) };
    const fingerprint = importFingerprint(payload);
    const duplicate = errors.length === 0 && seen.has(fingerprint);
    if (!errors.length) seen.add(fingerprint);
    return { ...record, payload, errors, duplicate };
  });
}
