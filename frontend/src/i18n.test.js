import test from 'node:test';
import assert from 'node:assert/strict';
import messages from './locales/en.json' with { type: 'json' };

const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
globalThis.window = {
  location: new URL('http://localhost:4173/?lang=en'),
  history: { replaceState: (_, __, url) => { window.location = new URL(url, window.location); } }
};
const { t, getLanguage, setLanguage, getLocale, subscribeLanguage } = await import('./i18n.js');

test('catalog preserves every interpolation placeholder', () => {
  const placeholders = text => [...text.matchAll(/\{\d+\}/g)].map(match => match[0]).sort();
  for (const [key, value] of Object.entries(messages)) {
    assert.ok(value.trim(), key);
    assert.deepEqual(placeholders(value), placeholders(key), key);
  }
});

test('switching languages updates subscribers, persistence and link locale without translating user text', () => {
  assert.equal(getLanguage(), 'en');
  assert.equal(t('Genel bakış'), 'Overview');
  const userText = 'Türkçe hedef {1}';
  assert.equal(t('{0} kaydını sil', [userText]), 'Delete ' + userText);
  let updates = 0;
  const unsubscribe = subscribeLanguage(() => updates++);
  setLanguage('tr');
  assert.equal(getLocale(), 'tr-TR');
  assert.equal(t('Genel bakış'), 'Genel bakış');
  assert.equal(storage.get('expense-tracker-language'), 'tr');
  assert.equal(window.location.search, '?lang=tr');
  setLanguage('invalid');
  assert.equal(updates, 1);
  setLanguage('en');
  assert.equal(getLocale(), 'en-GB');
  assert.equal(updates, 2);
  unsubscribe();
});

test('CSV uses localized headers and amounts, retains user content and escapes formula cells', async () => {
  const { downloadMonthlyCsv } = await import('./utils/exportCsv.js');
  let exported;
  const originalCreate = URL.createObjectURL, originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = blob => { exported = blob; return 'blob:test'; };
  URL.revokeObjectURL = () => {};
  globalThis.document = { createElement: () => ({ click() {}, remove() {} }), body: { append() {} } };
  try {
    const records = [{ type: 'EXPENSE', amount: 1234.5, description: '=SUM(A1)', expenseDate: '2026-11-28', categoryName: 'Gıda' }];
    setLanguage('en');
    downloadMonthlyCsv(records, '2026-11');
    const english = await exported.text();
    assert.ok(english.includes('"Transaction type";"Amount (TRY)"'));
    assert.ok(english.includes('"1234.50"'));
    assert.ok(english.includes('"2026-11-28"'));
    assert.ok(english.includes('"Gıda"'));
    assert.ok(english.includes("\"'=SUM(A1)\""));
    setLanguage('tr');
    downloadMonthlyCsv(records, '2026-11');
    const turkish = await exported.text();
    assert.ok(turkish.includes('"İşlem Türü";"Tutar (TL)"'));
    assert.ok(turkish.includes('"1234,50"'));
    assert.ok(turkish.includes('"28.11.2026"'));
  } finally {
    URL.createObjectURL = originalCreate; URL.revokeObjectURL = originalRevoke;
  }
});
