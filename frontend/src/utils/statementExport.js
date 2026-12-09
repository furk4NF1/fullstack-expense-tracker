const textCell = value => {
  const text = String(value ?? '');
  const safe = /^[\u0000-\u0020]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};
const numberCell = (value, decimalComma) => `"${Number(value).toFixed(2).replace('.', decimalComma ? ',' : '.')}"`;

export function statementCsv(data, labels, decimalComma = false) {
  const lines = [
    [labels.title, labels.walletName],
    [labels.period, data.from || labels.all, data.to || labels.all],
    [labels.filter, labels.types[data.type], data.search],
    [labels.opening, Number(data.openingBalance)],
    [labels.moneyIn, Number(data.moneyIn)],
    [labels.moneyOut, Number(data.moneyOut)],
    [labels.closing, Number(data.closingBalance)],
    [labels.note],
    [labels.date, labels.kind, labels.description, labels.category, labels.counterparty, labels.amount, labels.balance],
    ...data.entries.map(e => [e.date, labels.types[e.type], e.description, e.category || '',
      e.counterpartyDefault ? labels.general : e.counterparty || '', Number(e.amount), Number(e.balance)])
  ];
  return '\uFEFF' + lines.map(row => row.map(value => typeof value === 'number' ? numberCell(value, decimalComma) : textCell(value)).join(';')).join('\r\n');
}

export function downloadStatementCsv(data, labels, decimalComma) {
  const url = URL.createObjectURL(new Blob([statementCsv(data, labels, decimalComma)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = `wallet-${data.walletId}-statement.csv`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
