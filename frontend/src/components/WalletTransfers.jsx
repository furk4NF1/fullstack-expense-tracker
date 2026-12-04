import { useEffect, useRef, useState } from 'react';
import { t, getLocale, translateMessage } from '../i18n.js';
import { expenseApi } from '../api/expenseApi.js';
import { formatMoney } from './ExpenseList.jsx';

const label = wallet => wallet.defaultWallet ? t('Genel hesap') : wallet.name;
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function WalletTransfers({ wallets, onChanged }) {
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState('');
  const [transfers, setTransfers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const retry = useRef(null);
  const submitting = useRef(false);
  useEffect(() => {
    let active = true;
    expenseApi.getWalletTransfers().then(rows => {
      if (active) { setTransfers(rows); setHistoryError(''); }
    }).catch(failure => { if (active) setHistoryError(failure.message); });
    return () => { active = false; };
  }, [refresh]);
  const sourceId = source || String(wallets[0]?.id || '');
  const destinationId = destination || String(wallets.find(w => String(w.id) !== sourceId)?.id || '');
  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setError(''); setSuccess(false);
    const body = { sourceWalletId: Number(sourceId), destinationWalletId: Number(destinationId), amount: Number(amount), transferDate: date, description: description.trim() };
    const signature = JSON.stringify(body);
    if (retry.current?.signature !== signature) retry.current = { signature, id: crypto.randomUUID() };
    try {
      await expenseApi.createWalletTransfer({ ...body, requestId: retry.current.id });
      setSuccess(true); setAmount(''); setDescription(''); retry.current = null;
      setRefresh(value => value + 1);
      await onChanged();
    } catch (failure) { setError(failure.message); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <div className="wallet-transfers">
    <h3>{t('Cüzdanlar arası transfer')}</h3>
    <p className="savings-note">{t('Bir cüzdandan diğerine aktar. Toplam paran ve gelir-gider raporların değişmez. Bu yalnızca bir takip kaydıdır; bankadan para göndermez.')}</p>
    {wallets.length < 2 ? <p>{t('Transfer için en az iki cüzdan oluştur.')}</p> : <form className="wallet-transfer-form" onSubmit={submit}>
      <label>{t('Kaynak cüzdan')}<select value={sourceId} disabled={busy} onChange={event => { setSource(event.target.value); setDestination(''); }}>
        {wallets.map(wallet => <option key={wallet.id} value={wallet.id}>{label(wallet)}</option>)}
      </select></label>
      <label>{t('Hedef cüzdan')}<select value={destinationId} disabled={busy} onChange={event => setDestination(event.target.value)}>
        {wallets.filter(wallet => String(wallet.id) !== sourceId).map(wallet => <option key={wallet.id} value={wallet.id}>{label(wallet)}</option>)}
      </select></label>
      <label>{t('Transfer tutarı')}<input type="number" min="0.01" max="9999999999.99" step="0.01" required value={amount} onChange={event => setAmount(event.target.value)} disabled={busy} /></label>
      <label>{t('Transfer tarihi')}<input type="date" required min="1900-01-01" max="9999-12-31" value={date} onChange={event => setDate(event.target.value)} disabled={busy} /></label>
      <label className="transfer-description">{t('Transfer açıklaması (isteğe bağlı)')}<input maxLength={200} value={description} onChange={event => setDescription(event.target.value)} disabled={busy} /></label>
      <button className="primary-button" disabled={busy || !sourceId || !destinationId || sourceId === destinationId}>{t(busy ? 'Kaydediliyor…' : 'Transferi kaydet')}</button>
    </form>}
    <p className="savings-note">{t('Eksik geçmiş kayıtları için eksi bakiyeye izin verilir. Bakiyeler, ileri tarihli kayıtlar dahil tüm transferleri içerir.')}</p>
    {success && <p role="status">{t('Transfer kaydedildi.')}</p>}
    {error && <p className="alert error-alert" role="alert">{translateMessage(error)}</p>}
    <h3>{t('Transfer geçmişi')}</h3>
    {historyError ? <div role="alert"><p>{translateMessage(historyError)}</p><button type="button" onClick={() => setRefresh(value => value + 1)}>{t('Yeniden dene')}</button></div> : transfers.length === 0 ? <p>{t('Henüz transfer yok.')}</p> :
      <ul className="transfer-history">{transfers.map(transfer => <li key={transfer.id}>
        <div><strong>{transfer.sourceDefault ? t('Genel hesap') : transfer.sourceWalletName} → {transfer.destinationDefault ? t('Genel hesap') : transfer.destinationWalletName}</strong>
          <p><time dateTime={transfer.transferDate}>{new Intl.DateTimeFormat(getLocale()).format(new Date(`${transfer.transferDate}T12:00:00`))}</time>{transfer.description && ` · ${transfer.description}`}</p></div>
        <strong>{formatMoney(transfer.amount)}</strong>
      </li>)}</ul>}
  </div>;
}
