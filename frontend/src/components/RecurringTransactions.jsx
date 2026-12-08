import { t, getLocale, translateMessage } from "../i18n.js";
import { useEffect, useState } from 'react';
import { expenseApi } from '../api/expenseApi.js';
import { formatMoney } from './ExpenseList.jsx';
const emptyForm = () => ({
  type: 'EXPENSE',
  description: '',
  amount: '',
  categoryId: '',
  walletId: '',
  dayOfMonth: '1'
});
export default function RecurringTransactions({
  categories,
  wallets = [],
  selectedMonth,
  monthLabel,
  onApplied
}) {
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function loadTemplates() {
    const data = await expenseApi.getRecurringTransactions();
    setTemplates(data);
  }
  useEffect(() => {
    let active = true;
    expenseApi.getRecurringTransactions().then(data => {
      if (active) setTemplates(data);
    }).catch(loadError => {
      if (active) setError(loadError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);
  function updateField(event) {
    const {
      name,
      value
    } = event.target;
    setForm(current => ({
      ...current,
      [name]: value
    }));
  }
  function edit(template) {
    setForm({
      type: template.type,
      description: template.description,
      amount: String(template.amount),
      categoryId: String(template.categoryId),
      walletId: String(template.walletId),
      dayOfMonth: String(template.dayOfMonth)
    });
    setEditingId(template.id);
    setShowForm(true);
    setError('');
    setNotice('');
  }
  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
    setError('');
  }
  async function save(event) {
    event.preventDefault();
    const description = form.description.trim();
    if (!description) {
      setError(t("Açıklamayı yaz."));
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        type: form.type,
        description,
        amount: Number(form.amount),
        categoryId: Number(form.categoryId),
        walletId: Number(form.walletId || wallets.find(wallet => wallet.defaultWallet)?.id),
        dayOfMonth: Number(form.dayOfMonth)
      };
      if (editingId === null) await expenseApi.createRecurringTransaction(payload);else await expenseApi.updateRecurringTransaction(editingId, payload);
      await loadTemplates();
      setNotice(editingId === null ? t("Düzenli işlem eklendi.") : t("Düzenli işlem güncellendi."));
      closeForm();
    } catch (saveError) {
      setError(saveError.message || t("Düzenli işlem kaydedilemedi."));
    } finally {
      setBusy(false);
    }
  }
  async function remove(template) {
    if (!window.confirm(t("“{0}” düzenli işlemi silinsin mi? Daha önce oluşturulan işlemler korunur.", [template.description]))) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await expenseApi.deleteRecurringTransaction(template.id);
      await loadTemplates();
      if (editingId === template.id) closeForm();
      setNotice(t("Düzenli işlem silindi."));
    } catch (deleteError) {
      setError(deleteError.message || t("Düzenli işlem silinemedi."));
    } finally {
      setBusy(false);
    }
  }
  async function apply() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await expenseApi.applyRecurringTransactions(selectedMonth);
      await onApplied();
      setNotice(t("{0} için {1} işlem eklendi, {2} işlem zaten eklendiği için atlandı.", [monthLabel, result.createdCount, result.skippedCount]));
    } catch (applyError) {
      setError(applyError.message || t("İşlemler eklenemedi."));
    } finally {
      setBusy(false);
    }
  }
  return <section className="panel recurring-panel" id="recurring" aria-labelledby="recurring-title">
      <div className="panel-heading recurring-heading">
        <div>
          <p className="eyebrow">{t("AYLIK DÜZEN")}</p>
          <h2 id="recurring-title">{t("Düzenli işlemler")}</h2>
          <p className="recurring-copy">{t("Kira, maaş ve abonelik gibi işlemlerini kaydet; istediğin ay tek tıkla ekle.")}</p>
        </div>
        <span className="count-pill">{templates.length}{" "}{t("düzenli işlem")}</span>
      </div>

      <div className="recurring-info">
        <p>{t("İşlemler yalnızca sen uyguladığında eklenir. Aynı işlem aynı aya ikinci kez eklenmez. Ayın son gününü aşan tarihler, o ayın son gününe kaydedilir.")}</p>
        <button className="primary-button recurring-apply" type="button" disabled={busy || loading || templates.length === 0 || !selectedMonth} onClick={apply}>
          {busy ? t("Lütfen bekle…") : t("{0} ayına uygula", [monthLabel])}
        </button>
      </div>

      {error && <p className="recurring-error" role="alert">{translateMessage(error)}</p>}
      {notice && <p className="recurring-notice" role="status">{translateMessage(notice)}</p>}
      {loading ? <p className="muted-copy" role="status">{t("Düzenli işlemler yükleniyor…")}</p> : templates.length === 0 ? <p className="muted-copy recurring-empty">{t("Henüz düzenli işlem eklenmedi.")}</p> : <ul className="recurring-list">
            {templates.map(template => {
        const category = categories.find(item => item.id === template.categoryId);
        return <li className="recurring-item" key={template.id}>
                <span className="recurring-dot" style={{
            '--category-color': category?.color ?? template.categoryColor
          }} aria-hidden="true" />
                <div className="recurring-item-detail">
                  <strong>{template.description}</strong>
                  <span>{t("Cüzdan")}: {template.defaultWallet ? t("Genel hesap") : template.walletName}</span>
                  <span>{t("{0} · Her ayın {1}. günü · {2}", [category?.name ?? template.categoryName, template.dayOfMonth, template.type === "INCOME" ? t("Gelir") : t("Gider")])}</span>
                </div>
                <strong className={template.type === 'INCOME' ? 'recurring-amount income' : 'recurring-amount'}>
                  {template.type === 'INCOME' ? '+' : '−'}{formatMoney(Number(template.amount))}
                </strong>
                <div className="recurring-actions">
                  <button className="text-button" type="button" disabled={busy} onClick={() => edit(template)} aria-label={t("{0} düzenli işlemini düzenle", [template.description])}>{t("Düzenle")}</button>
                  <button className="text-button category-delete-button" type="button" disabled={busy} onClick={() => remove(template)} aria-label={t("{0} düzenli işlemini sil", [template.description])}>{t("Sil")}</button>
                </div>
              </li>;
      })}
          </ul>}

      {!showForm ? <button className="recurring-new" type="button" disabled={busy} onClick={() => {
      setShowForm(true);
      setError('');
      setNotice('');
    }}>{t("+ Düzenli işlem ekle")}</button> : <form className="recurring-form" onSubmit={save}>
          <h3>{editingId === null ? t("Yeni düzenli işlem") : t("Düzenli işlemi düzenle")}</h3>
          <p className="recurring-copy">{t("Cüzdan değişikliği yalnızca bundan sonra oluşturulacak işlemleri etkiler. Önceki kayıtlar değişmez.")}</p>
          <div className="recurring-form-grid">
            <label>{t("Cüzdan")}<select name="walletId" value={form.walletId || String(wallets.find(wallet => wallet.defaultWallet)?.id || '')} onChange={updateField} required disabled={busy}>
              {wallets.map(wallet => <option key={wallet.id} value={wallet.id}>{wallet.defaultWallet ? t("Genel hesap") : wallet.name}</option>)}
            </select></label>
            <label>{t("İşlem türü")}<select name="type" value={form.type} onChange={updateField} required>
                <option value="EXPENSE">{t("Gider")}</option><option value="INCOME">{t("Gelir")}</option>
              </select>
            </label>
            <label>{t("Açıklama")}<input name="description" type="text" maxLength="120" placeholder={t("Örn. Kira")} value={form.description} onChange={updateField} required />
            </label>
            <label>{t("Tutar (₺)")}<input name="amount" type="number" min="0.01" max="9999999999.99" step="0.01" inputMode="decimal" value={form.amount} onChange={updateField} required />
            </label>
            <label>{t("Kategori")}<select name="categoryId" value={form.categoryId} onChange={updateField} required>
                <option value="" disabled>{t("Kategori seç")}</option>
                {categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label>{t("Her ayın günü")}<input name="dayOfMonth" type="number" min="1" max="31" step="1" value={form.dayOfMonth} onChange={updateField} required />
            </label>
          </div>
          {categories.length === 0 && <p className="recurring-error">{t("Önce bir kategori oluştur.")}</p>}
          <div className="recurring-form-actions">
            <button className="primary-button" type="submit" disabled={busy || categories.length === 0 || wallets.length === 0}>
              {busy ? t("Kaydediliyor…") : editingId === null ? t("Ekle") : t("Kaydet")}
            </button>
            <button className="text-button" type="button" disabled={busy} onClick={closeForm}>{t("Vazgeç")}</button>
          </div>
        </form>}
    </section>;
}
