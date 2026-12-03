import { t, getLocale, translateMessage } from "../i18n.js";
function formatDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(getLocale(), {
    day: 'numeric',
    month: 'short'
  }).format(new Date(year, month - 1, day));
}
function formatMoney(value) {
  return new Intl.NumberFormat(getLocale(), {
    style: 'currency',
    currency: 'TRY'
  }).format(value);
}
export default function ExpenseList({
  expenses,
  totalCount,
  categories,
  searchTerm,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  onClearFilters,
  onEdit,
  onDelete
}) {
  const hasActiveFilters = Boolean(searchTerm.trim()) || typeFilter !== 'ALL' || categoryFilter !== 'ALL';
  return <section className="panel list-panel" aria-labelledby="list-title">
      <div className="panel-heading list-heading">
        <div>
          <p className="eyebrow">{t("HAREKETLER")}</p>
          <h2 id="list-title">{t("Son işlemler")}</h2>
        </div>
        <span className="count-pill">{expenses.length}{expenses.length !== totalCount ? ` / ${totalCount}` : ''}{" "}{t("kayıt")}</span>
      </div>

      <div className="expense-filters">
        <label className="search-filter">
          <span>{t("İşlem ara")}</span>
          <input type="search" value={searchTerm} onChange={event => onSearchChange(event.target.value)} placeholder={t("Açıklama veya kategori")} aria-label={t("Açıklama veya kategoriye göre işlemlerde ara")} />
        </label>
        <label className="type-filter">
          <span>{t("Tür")}</span>
          <select value={typeFilter} onChange={event => onTypeFilterChange(event.target.value)} aria-label={t("İşlem türüne göre filtrele")}>
            <option value="ALL">{t("Tümü")}</option>
            <option value="INCOME">{t("Gelir")}</option>
            <option value="EXPENSE">{t("Gider")}</option>
          </select>
        </label>
        <label className="category-filter">
          <span>{t("Kategori")}</span>
          <select value={categoryFilter} onChange={event => onCategoryFilterChange(event.target.value)} aria-label={t("Kategoriye göre filtrele")}>
            <option value="ALL">{t("Tüm kategoriler")}</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        {hasActiveFilters && <button className="filter-clear-button" type="button" onClick={onClearFilters}>{t("Filtreleri temizle")}</button>}
      </div>

      {expenses.length === 0 ? <div className="empty-state">
          <span className="empty-mark" aria-hidden="true">₺</span>
          <h3>{totalCount === 0 ? t("Bu ay henüz işlem yok") : t("Eşleşen işlem bulunamadı")}</h3>
          <p>{totalCount === 0 ? t("İlk gelir veya gider kaydını formdan ekleyebilirsin.") : t("Arama kelimesini ya da filtreleri değiştirebilirsin.")}</p>
        </div> : <ul className="expense-list">
          {expenses.map(expense => <li className="expense-row" key={expense.id}>
              <span className="category-dot" style={{
          '--category-color': expense.categoryColor
        }} aria-hidden="true" />
              <div className="expense-description">
                <strong>{expense.description}</strong>
                <span>{expense.categoryName} · {formatDate(expense.expenseDate)} · {expense.walletName === "Genel hesap" ? t("Genel hesap") : expense.walletName}</span>
              </div>
              <strong className={`expense-amount ${expense.type === 'INCOME' ? 'positive' : ''}`}>
                {expense.type === 'INCOME' ? '+' : '−'}{formatMoney(expense.amount)}
              </strong>
              <div className="row-actions">
                <button type="button" aria-label={t("{0} kaydını düzenle", [expense.description])} onClick={() => onEdit(expense)}>{t("Düzenle")}</button>
                <button type="button" aria-label={t("{0} kaydını sil", [expense.description])} onClick={() => onDelete(expense)}>{t("Sil")}</button>
              </div>
            </li>)}
        </ul>}
    </section>;
}
export { formatMoney };
