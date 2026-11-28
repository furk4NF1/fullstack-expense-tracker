import { t, getLocale, translateMessage } from "../i18n.js";
import { useState } from 'react';
export default function CategoryManager({
  categories,
  onUpdate,
  onDelete,
  isLoading
}) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({
    name: '',
    color: '#527a68'
  });
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  function startEditing(category) {
    setEditingId(category.id);
    setDraft({
      name: category.name,
      color: category.color
    });
    setError('');
  }
  async function save(event, category) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setError(t("Kategori adı boş olamaz."));
      return;
    }
    setBusyId(category.id);
    setError('');
    try {
      await onUpdate(category.id, {
        name,
        color: draft.color
      });
      setEditingId(null);
    } catch (saveError) {
      setError(saveError.message || t("Kategori güncellenemedi."));
    } finally {
      setBusyId(null);
    }
  }
  async function remove(category) {
    const confirmed = window.confirm(t("“{0}” kategorisini silmek istiyor musun? Harcama veya bütçede kullanılıyorsa silinemez.", [category.name]));
    if (!confirmed) return;
    setBusyId(category.id);
    setError('');
    try {
      await onDelete(category.id);
      if (editingId === category.id) setEditingId(null);
    } catch (deleteError) {
      setError(deleteError.message || t("Kategori silinemedi."));
    } finally {
      setBusyId(null);
    }
  }
  return <section className="panel category-management-panel" aria-labelledby="category-management-title">
      <div className="panel-heading category-management-heading">
        <div>
          <p className="eyebrow">{t("KİŞİSELLEŞTİR")}</p>
          <h2 id="category-management-title">{t("Kategorileri yönet")}</h2>
          <p className="category-management-copy">{t("Adı veya rengi değiştirebilir, kullanılmayan kategorileri silebilirsin.")}</p>
        </div>
        <span className="count-pill">{categories.length}{" "}{t("kategori")}</span>
      </div>

      {error && <p className="category-manager-error" role="alert">{translateMessage(error)}</p>}
      {categories.length === 0 && !isLoading ? <p className="muted-copy">{t("Henüz kategori yok.")}</p> : <ul className="category-manager-list">
          {categories.map(category => <li className="category-manager-item" key={category.id}>
              {editingId === category.id ? <form className="category-edit-form" onSubmit={event => save(event, category)}>
                  <label className="category-edit-name" htmlFor={`category-name-${category.id}`}>
                    <span>{t("Ad")}</span>
                    <input id={`category-name-${category.id}`} type="text" maxLength="80" value={draft.name} onChange={event => setDraft(current => ({
              ...current,
              name: event.target.value
            }))} autoFocus required />
                  </label>
                  <label className="category-edit-color" htmlFor={`category-color-${category.id}`}>
                    <span>{t("Renk")}</span>
                    <input id={`category-color-${category.id}`} type="color" value={draft.color} onChange={event => setDraft(current => ({
              ...current,
              color: event.target.value
            }))} />
                  </label>
                  <div className="category-manager-actions">
                    <button className="primary-button category-save-button" type="submit" disabled={busyId === category.id}>
                      {busyId === category.id ? t("Kaydediliyor…") : t("Kaydet")}
                    </button>
                    <button className="text-button" type="button" onClick={() => {
              setEditingId(null);
              setError('');
            }}>{t("Vazgeç")}</button>
                  </div>
                </form> : <>
                  <span className="category-manager-name">
                    <i style={{
              '--category-color': category.color
            }} aria-hidden="true" />
                    <strong>{category.name}</strong>
                  </span>
                  <div className="category-manager-actions">
                    <button className="text-button" type="button" onClick={() => startEditing(category)} disabled={busyId !== null} aria-label={t("{0} kategorisini düzenle", [category.name])}>{t("Düzenle")}</button>
                    <button className="text-button category-delete-button" type="button" onClick={() => remove(category)} disabled={busyId !== null} aria-label={t("{0} kategorisini sil", [category.name])}>
                      {busyId === category.id ? t("Siliniyor…") : t("Sil")}
                    </button>
                  </div>
                </>}
            </li>)}
        </ul>}
    </section>;
}
