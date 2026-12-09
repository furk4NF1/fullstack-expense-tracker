import test from 'node:test';
import assert from 'node:assert/strict';
import { statementCsv } from './statementExport.js';

test('statement export preserves filtered real balances, quotes text and neutralizes formula cells', () => {
  const data = { walletId: 1, from: '2026-12-01', to: '2026-12-31', type: 'EXPENSE', search: '=search',
    openingBalance: 1000, closingBalance: 750, moneyIn: 0, moneyOut: 250,
    entries: [{ date: '2026-12-03', type: 'EXPENSE', description: '=SUM(1,2);"quote"\nnext', category: '@food', amount: -50.25, balance: 750, counterparty: '' }] };
  const labels = { types: { EXPENSE: 'Expense' }, walletName: '+Bank', note: 'Totals include hidden rows' };
  const csv = statementCsv(data, labels);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'+Bank"'));
  assert.ok(csv.includes('"\'=search"'));
  assert.ok(csv.includes('"\'=SUM(1,2);""quote""\nnext"'));
  assert.ok(csv.includes('"\'@food"'));
  assert.ok(csv.includes('"-50.25";"750.00"'));
  assert.ok(statementCsv(data, labels, true).includes('"-50,25";"750,00"'));
});

test('empty filtered statement still exports metadata and period totals', () => {
  const csv = statementCsv({ type: 'ALL', entries: [], openingBalance: 100, closingBalance: 200, moneyIn: 100, moneyOut: 0 }, { types: { ALL: 'All' }, all: 'All dates' });
  assert.ok(csv.includes('"All dates";"All dates"'));
  assert.ok(csv.includes('"200.00"'));
});
