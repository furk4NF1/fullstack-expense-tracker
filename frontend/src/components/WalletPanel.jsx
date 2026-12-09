import { useState } from 'react';
import { t, translateMessage } from '../i18n.js';
import { expenseApi } from '../api/expenseApi.js';
import { formatMoney } from './ExpenseList.jsx';
import WalletTransfers from './WalletTransfers.jsx';
import WalletStatement from './WalletStatement.jsx';
export const walletLabel = wallet => wallet.defaultWallet ? t('Genel hesap') : wallet.name;

export default function WalletPanel({ wallets, onChanged }) {
  const [selectedId, setSelectedId] = useState(null);
  const [name, setName] = useState('');
  const [opening, setOpening] = useState('0');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await expenseApi.createWallet({ name: name.trim(), openingBalance: Number(opening) });
      setName(''); setOpening('0'); await onChanged();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  const selected = wallets.find(wallet => wallet.id === selectedId);
  if (selected) return <WalletStatement key={selected.id} wallet={selected} onBack={() => setSelectedId(null)} />;
  return <section className="panel wallet-panel" id="wallets" aria-labelledby="wallet-title">
    <h2 id="wallet-title">{t('Hesaplar ve cüzdanlar')}</h2>
    <p className="savings-note">{t('Bakiye, başlangıç tutarı ve tüm tarihlerdeki kayıtların toplamıdır. Başlangıç tutarı aylık gelir sayılmaz. Düzenli işlemler seçtiğin cüzdana eklenir.')}</p>
    <div className="wallet-grid">{wallets.map(wallet => <article className="wallet-card" key={wallet.id}>
      <h3>{walletLabel(wallet)}</h3><strong>{formatMoney(wallet.balance)}</strong>
      <p>{t('Başlangıç bakiyesi')}: {formatMoney(wallet.openingBalance)}</p>
      <button type="button" className="text-button wallet-detail-button" onClick={() => setSelectedId(wallet.id)} aria-label={t('{0} hesap ekstresini aç', [walletLabel(wallet)])}>{t('Hareketler ve ekstre')} →</button>
    </article>)}</div>
    <form className="wallet-form" onSubmit={submit}>
      <label>{t('Cüzdan adı')}<input required maxLength={80} value={name} placeholder={t('Örn. Nakit veya banka hesabı')} onChange={e => setName(e.target.value)} disabled={busy} /></label>
      <label>{t('Başlangıç bakiyesi')}<input required type="number" min="0" max="9999999999.99" step="0.01" value={opening} onChange={e => setOpening(e.target.value)} disabled={busy} /></label>
      <button className="primary-button" disabled={busy || !name.trim()}>{t('Cüzdan oluştur')}</button>
    </form>
    {error && <p className="alert error-alert" role="alert">{translateMessage(error)}</p>}
    <WalletTransfers wallets={wallets} onChanged={onChanged} />
  </section>;
}
