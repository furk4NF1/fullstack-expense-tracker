import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { t, getLocale, translateMessage } from '../i18n.js';
import { expenseApi } from '../api/expenseApi.js';
import { formatMoney } from './ExpenseList.jsx';
import { downloadStatementCsv } from '../utils/statementExport.js';

const empty = { from: '', to: '', type: 'ALL', search: '' };
const typeLabels = () => ({ ALL: t('Tümü'), INCOME: t('Gelir'), EXPENSE: t('Gider'), TRANSFER_IN: t('Gelen transfer'), TRANSFER_OUT: t('Giden transfer') });
const dateLabel = date => date ? new Intl.DateTimeFormat(getLocale()).format(new Date(`${date}T12:00:00`)) : t('Tüm tarihler');
const balanceNote = 'Özet tarih aralığının tamamını kapsar; tür ve arama filtreleri yalnızca listeyi daraltır. Satır bakiyeleri gizlenen hareketleri de içerir.';
function StatementBody({ data, name }) {
  const types = typeLabels();
  return <>
    <h3>{name} · {t('Hesap ekstresi')}</h3>
    <p>{dateLabel(data.from)} — {dateLabel(data.to)}</p>
    <p>{t('Uygulanan filtre')}: {types[data.type]}{data.search && ` · ${t('Açıklama')}: ${data.search}`}</p>
    <div className="statement-summary">
      {[[t('Dönem başı bakiyesi'), data.openingBalance], [t('Para girişi'), data.moneyIn], [t('Para çıkışı'), data.moneyOut], [t('Dönem sonu bakiyesi'), data.closingBalance]].map(([title, value]) => <div key={title}><span>{title}</span><strong>{formatMoney(value)}</strong></div>)}
    </div>
    <p className="savings-note">{t(balanceNote)}</p>
    <p className="savings-note">{t('Para girişi ve çıkışı transferleri de kapsar; gelir-gider raporu değildir. Tarih sınırı yoksa gelecek tarihli kayıtlar da dahildir.')}</p>
    <p>{t('{0} / {1} hareket gösteriliyor', [data.entries.length, data.periodCount])}</p>
    {data.entries.length === 0 ? <p>{t('Bu filtrelere uygun hareket bulunamadı.')}</p> : <div className="statement-table-wrap"><table className="statement-table">
      <thead><tr>{['Tarih', 'İşlem türü', 'Açıklama', 'Kategori / diğer cüzdan', 'Tutar (₺)', 'İşlem sonrası bakiye'].map(title => <th key={title} scope="col">{t(title)}</th>)}</tr></thead>
      <tbody>{data.entries.map(entry => <tr key={entry.key}>
        <td><time dateTime={entry.date}>{dateLabel(entry.date)}</time></td><td>{types[entry.type]}</td><td>{entry.description || '—'}</td>
        <td>{entry.category || (entry.counterpartyDefault ? t('Genel hesap') : entry.counterparty) || '—'}</td>
        <td className="statement-number">{entry.amount > 0 ? '+' : ''}{formatMoney(entry.amount)}</td><td className="statement-number">{formatMoney(entry.balance)}</td>
      </tr>)}</tbody>
    </table></div>}
    <p className="savings-note">{t('Aynı tarihte önce gelir/gider, sonra transferler kayıt numarasına göre sıralanır. Bu sıra gün içi işlem saatini göstermez.')}</p>
  </>;
}

export default function WalletStatement({ wallet, onBack }) {
  const [draft, setDraft] = useState(empty);
  const [filters, setFilters] = useState(empty);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const heading = useRef(null);
  const key = JSON.stringify([wallet.id, filters, refresh]);
  const ready = result?.key === key && !error;
  const name = wallet.defaultWallet ? t('Genel hesap') : wallet.name;
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => {
    let active = true;
    setError('');
    expenseApi.getWalletStatement(wallet.id, filters).then(data => {
      if (active) setResult({ key, data });
    }).catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [key, wallet]);
  function field(event) { setDraft(value => ({ ...value, [event.target.name]: event.target.value })); }
  function exportCsv() {
    const labels = { title: t('Hesap ekstresi'), walletName: name, period: t('Tarih aralığı'), all: t('Tüm tarihler'),
      filter: t('Uygulanan filtre'), opening: t('Dönem başı bakiyesi'), closing: t('Dönem sonu bakiyesi'),
      moneyIn: t('Para girişi'), moneyOut: t('Para çıkışı'), note: t(balanceNote), date: t('Tarih'), kind: t('İşlem türü'),
      description: t('Açıklama'), category: t('Kategori'), counterparty: t('Diğer cüzdan'), amount: t('Tutar (₺)'),
      balance: t('İşlem sonrası bakiye'), general: t('Genel hesap'), types: typeLabels() };
    downloadStatementCsv(result.data, labels, getLocale() === 'tr-TR');
  }
  return <section className="panel wallet-statement" aria-labelledby="statement-title" id="wallets">
    <button type="button" className="text-button" onClick={onBack}>← {t('Cüzdanlara dön')}</button>
    <h2 id="statement-title" ref={heading} tabIndex={-1}>{t('Cüzdan detayı')}</h2>
    <form className="statement-filters" onSubmit={event => { event.preventDefault(); setFilters({ ...draft, search: draft.search.trim() }); }}>
      <label>{t('Başlangıç tarihi')}<input type="date" name="from" min="1900-01-01" max={draft.to || '9999-12-31'} value={draft.from} onChange={field} /></label>
      <label>{t('Bitiş tarihi')}<input type="date" name="to" min={draft.from || '1900-01-01'} max="9999-12-31" value={draft.to} onChange={field} /></label>
      <label>{t('İşlem türü')}<select name="type" value={draft.type} onChange={field}>{Object.entries(typeLabels()).map(([value, title]) => <option value={value} key={value}>{title}</option>)}</select></label>
      <label>{t('Açıklamada ara')}<input type="search" name="search" maxLength={200} value={draft.search} onChange={field} /></label>
      <div className="statement-actions"><button className="primary-button" type="submit">{t('Filtrele')}</button><button className="text-button" type="button" onClick={() => { setDraft(empty); setFilters(empty); }}>{t('Filtreleri temizle')}</button></div>
    </form>
    <div className="statement-actions">
      <button type="button" disabled={!ready} onClick={exportCsv}>{t('Ekstreyi CSV indir')}</button>
      <button type="button" disabled={!ready} onClick={() => window.print()}>{t('PDF / Yazdır')}</button>
      <button type="button" onClick={() => setRefresh(value => value + 1)}>{t('Yenile')}</button>
    </div>
    <p className="savings-note">{t('PDF için yazdırma penceresinde “PDF olarak kaydet” seç. Çıktılar uygulanan filtrelerdeki tüm satırları içerir.')}</p>
    {error ? <p className="alert error-alert" role="alert">{translateMessage(error)}</p> : !ready ? <p role="status">{t('Ekstre yükleniyor…')}</p> : <StatementBody data={result.data} name={name} />}
    {ready && createPortal(<div className="statement-print"><h1>{t('Harcama Defterim')}</h1><StatementBody data={result.data} name={name} /></div>, document.body)}
  </section>;
}
