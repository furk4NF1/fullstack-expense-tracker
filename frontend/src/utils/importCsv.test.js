import test from 'node:test';
import assert from 'node:assert/strict';
import { parseImportCsv, previewImportRows } from './importCsv.js';
const header = 'İşlem Türü;Tutar (TL);Açıklama;Tarih;Kategori\r\n';
const categories = [{ id: 1, name: 'Gıda' }];

test('Turkish export quoting, UTF-8 BOM, decimal comma and multiline description', () => {
  const parsed = parseImportCsv('\uFEFF' + header + 'Gider;12,50;"Ekmek; \"\"süt\"\"\npeynir";29.02.2024;Gıda');
  const [row] = previewImportRows(parsed, categories);
  assert.deepEqual(row.errors, []);
  assert.equal(row.payload.amount, 12.5);
  assert.equal(row.payload.expenseDate, '2024-02-29');
  assert.equal(row.payload.description, 'Ekmek; "süt"\npeynir');
});
test('English CSV and categories mapped without creating new categories', () => {
  const parsed = parseImportCsv('Transaction type,Amount (TRY),Description,Date,Category\nIncome,150.25,Refund,2026-11-01,Food');
  assert.ok(previewImportRows(parsed, categories)[0].errors.includes('Kategori eşleştirilmeli.'));
  assert.deepEqual(previewImportRows(parsed, categories, [], { Food: '1' })[0].errors, []);
});
test('rejects impossible dates, ambiguous amounts, bad type and extra columns', () => {
  const parsed = parseImportCsv(header + 'unknown;1.234;Test;2026-02-29;Gıda;extra');
  assert.equal(previewImportRows(parsed, categories)[0].errors.length, 4);
});
test('detects repeats in file and saved data using normalized numeric amounts', () => {
  const parsed = parseImportCsv(header + 'Gider;12,50;Test;2026-11-01;Gıda\nGider;12.5;Test;01.11.2026;Gıda');
  const rows = previewImportRows(parsed, categories);
  assert.equal(rows[0].duplicate, false);
  assert.equal(rows[1].duplicate, true);
  assert.ok(previewImportRows(parsed, categories, [rows[0].payload]).every(row => row.duplicate));
});
test('rejects malformed quote, annual export, header-only file and too many rows', () => {
  assert.throws(() => parseImportCsv(header + 'Gider;1;"unclosed;2026-11-01;Gıda'));
  assert.throws(() => parseImportCsv('Month;Income;Expenses;Net\nNovember;1;2;-1'));
  assert.throws(() => parseImportCsv(header));
  assert.throws(() => parseImportCsv(header + 'Gider;1;Test;2026-11-01;Gıda\n'.repeat(501)));
});

test('CSV repeat detection is scoped to the destination wallet', () => {
  const parsed = parseImportCsv(header + 'Gider;12,50;Test;2026-11-01;Gıda');
  const existing = previewImportRows(parsed, categories, [], {}, 10)[0].payload;
  assert.equal(previewImportRows(parsed, categories, [existing], {}, 10)[0].duplicate, true);
  assert.equal(previewImportRows(parsed, categories, [existing], {}, 11)[0].duplicate, false);
  assert.equal(previewImportRows(parsed, categories, [], {}, 11)[0].payload.walletId, 11);
});
