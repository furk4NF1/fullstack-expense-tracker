import { useEffect, useMemo, useRef, useState } from 'react';
import { t, translateMessage } from '../i18n.js';
import { walletLabel } from './WalletPanel.jsx';
import { expenseApi } from '../api/expenseApi.js';
import { MAX_CSV_BYTES, parseImportCsv, previewImportRows } from '../utils/importCsv.js';

export default function CsvImport({ categories, wallets, onImported }) {
  const [destination, setDestination] = useState('');
  const walletId = Number(destination || wallets.find(wallet => wallet.defaultWallet)?.id);
  const [records, setRecords] = useState([]);
  const [existing, setExisting] = useState([]);
  const [mappings, setMappings] = useState({});
  const [selected, setSelected] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState('');
  const generation = useRef(0);
  const input = useRef(null);
  useEffect(() => () => { generation.current++; }, []);
  const rows = useMemo(() => previewImportRows(records, categories, existing, mappings, walletId), [records, categories, existing, mappings, walletId]);
  const eligible = rows.filter(row => !row.errors.length && !row.duplicate);
  const chosen = eligible.filter(row => selected.has(row.row));
  const categoryNames = [...new Set(records.map(row => row.categoryName))];

  async function readFile(file) {
    const id = ++generation.current;
    setRecords([]); setMappings({}); setSelected(new Set()); setResult(null); setError(''); setFileName('');
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > MAX_CSV_BYTES) throw new Error('Dosya en fazla 1 MB olabilir.');
      const bytes = await file.arrayBuffer();
      let text;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
      catch { throw new Error('Dosyayı UTF-8 CSV biçiminde kaydet.'); }
      const parsed = parseImportCsv(text);
      const saved = await expenseApi.getAllExpenses();
      if (id !== generation.current) return;
      const preview = previewImportRows(parsed, categories, saved, {}, walletId);
      setExisting(saved); setRecords(parsed); setFileName(file.name);
      setSelected(new Set(preview.filter(row => !row.errors.length && !row.duplicate).map(row => row.row)));
    } catch (failure) { if (id === generation.current) setError(failure.message); }
    finally { if (id === generation.current) { setBusy(false); if (input.current) input.current.value = ''; } }
  }
  function mapCategory(name, value) {
    const next = { ...mappings, [name]: value };
    setMappings(next);
    const preview = previewImportRows(records, categories, existing, next, walletId);
    setSelected(new Set(preview.filter(row => !row.errors.length && !row.duplicate).map(row => row.row)));
  }
  async function importSelected() {
    if (busy || !chosen.length) return;
    setBusy(true); setError('');
    try {
      const response = await expenseApi.importExpenses(chosen.map(row => row.payload));
      setResult(response); setRecords([]); setSelected(new Set());
      await onImported();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  function sample() {
    const rows = [
      [t('İşlem Türü'), t('Tutar (TL)'), t('Açıklama'), t('Tarih'), t('Kategori')],
      [t('Gider'), '125.50', t('Örnek işlem'), '2026-11-01', categories[0]?.name || t('Diğer')]
    ];
    const cell = value => {
      const safe = /^[\u0000-\u0020]*[=+@-]/.test(value) ? `'${value}` : value;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const blob = new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = 'expense-import-example.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="panel csv-import" aria-labelledby="csv-import-title" aria-busy={busy}>
    <div className="panel-heading"><h2 id="csv-import-title">{t('CSV içe aktar')}</h2>
      <button type="button" className="text-button" onClick={sample}>{t('Örnek CSV indir')}</button></div>
    <p className="savings-note">{t('UTF-8 CSV, en fazla 1 MB ve 500 işlem. Türkçe veya İngilizce aylık dışa aktarma dosyaları desteklenir. Excel dosyanı CSV olarak kaydet.')}</p>
    <p className="savings-note">{t('Kayıtlar dosyadaki tarihlere eklenir. Önizleme kayıt oluşturmaz; yalnızca seçip onayladığın satırlar aktarılır.')}</p>
    <label className="csv-file-label">{t("Aktarılacak cüzdan")}<select disabled={busy} value={walletId || ""} onChange={e => { setDestination(e.target.value); setSelected(new Set()); }}>
      {wallets.map(wallet => <option key={wallet.id} value={wallet.id}>{walletLabel(wallet)}</option>)}
    </select></label>
    <p className="savings-note">{t("Tüm seçili satırlar bu cüzdana aktarılır. Cüzdanı değiştirirsen satırları yeniden seç.")}</p>
    <label className="csv-file-label">{t('CSV dosyası seç')}
      <input ref={input} type="file" accept=".csv,text/csv" disabled={busy} onChange={event => readFile(event.target.files?.[0])} />
    </label>
    {busy && <p role="status">{t('İşlem yapılıyor…')}</p>}
    {error && <p className="alert error-alert" role="alert">{translateMessage(error)}</p>}
    {result && <p className="alert success-alert" role="status">{t('{0} işlem eklendi; {1} tekrar atlandı.', [result.imported, result.skipped])}</p>}
    {rows.length > 0 && <>
      <p className="savings-note">{fileName} · {t('{0} satır, {1} hatalı, {2} olası tekrar.', [rows.length, rows.filter(row => row.errors.length).length, rows.filter(row => row.duplicate).length])}</p>
      <details className="csv-mappings" open={rows.some(row => row.errors.includes('Kategori eşleştirilmeli.'))}>
        <summary>{t('Kategorileri eşleştir')}</summary>
        <p className="savings-note">{t('Dosyadaki kategorileri hesabındaki kategorilerle eşleştir. Eşleştirme değişince geçerli satırlar yeniden seçilir.')}</p>
        <div className="csv-mapping-grid">{categoryNames.map(name => {
          const row = rows.find(row => row.categoryName === name);
          return <label key={name}><span>{name || t('Boş kategori')}</span>
            <select disabled={busy} value={row?.payload.categoryId || ''} onChange={event => mapCategory(name, event.target.value)}>
              <option value="">{t('Kategori seç')}</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select></label>;
        })}</div>
      </details>
      <p className="savings-note">{t('Aynı tür, tutar, açıklama, tarih ve kategoriye sahip kayıtlar tekrar sayılır ve aktarılmaz.')}</p>
      <div className="csv-actions">
        <button type="button" className="text-button" disabled={busy} onClick={() => setSelected(new Set(eligible.map(row => row.row)))}>{t('Geçerli satırları seç')}</button>
        <button type="button" className="text-button" disabled={busy} onClick={() => setSelected(new Set())}>{t('Seçimi temizle')}</button>
      </div>
      <div className="csv-table-scroll" tabIndex="0" aria-label={t('CSV önizleme')}><table className="csv-table">
        <thead><tr>{['Seç', 'Satır', 'İşlem Türü', 'Tutar (TL)', 'Açıklama', 'Tarih', 'Kategori', 'Durum'].map(label => <th key={label} scope="col">{t(label)}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.row}>
          <td><input type="checkbox" aria-label={t('{0}. satırı seç', [row.row])} disabled={busy || row.errors.length > 0 || row.duplicate} checked={selected.has(row.row) && !row.errors.length && !row.duplicate} onChange={event => setSelected(current => { const next = new Set(current); event.target.checked ? next.add(row.row) : next.delete(row.row); return next; })} /></td>
          <td>{row.row}</td><td>{row.type}</td><td>{row.amount}</td><td>{row.description}</td><td>{row.expenseDate}</td>
          <td>{categories.find(category => category.id === row.payload.categoryId)?.name || row.categoryName}</td>
          <td>{row.errors.length ? row.errors.map(message => t(message)).join(' ') : row.duplicate ? t('Olası tekrar — atlanacak') : t('Hazır')}</td>
        </tr>)}</tbody>
      </table></div>
      <button type="button" className="primary-button csv-confirm" disabled={busy || !chosen.length} onClick={importSelected}>{t('{0} işlemi onayla ve aktar', [chosen.length])}</button>
    </>}
  </section>;
}
