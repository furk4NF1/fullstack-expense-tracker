import { t, getLocale, translateMessage } from "../i18n.js";
import { formatMoney } from './ExpenseList.jsx';
function comparison(currentValue, previousValue, kind, previousMonthLabel) {
  const current = Number(currentValue ?? 0);
  const previous = Number(previousValue ?? 0);
  const difference = current - previous;
  const monthLabel = previousMonthLabel || t("önceki ay");
  if (difference === 0) {
    return {
      text: t("{0} ile aynı", [monthLabel]),
      tone: 'neutral'
    };
  }
  const isFavorable = kind === 'expense' ? difference < 0 : difference > 0;
  const arrow = difference > 0 ? '↑' : '↓';
  if (kind === 'balance') {
    const crossedZero = previous !== 0 && current !== 0 && Math.sign(previous) !== Math.sign(current);
    const canShowPercent = previous !== 0 && !crossedZero;
    if (canShowPercent) {
      const percent = Math.abs(difference / previous) * 100;
      const formattedPercent = new Intl.NumberFormat(getLocale(), {
        maximumFractionDigits: 1
      }).format(percent);
      return {
        text: t("{0} %{1} önceki aya göre ({2})", [arrow, formattedPercent, monthLabel]),
        tone: isFavorable ? 'good' : 'bad'
      };
    }
    const signChange = previous < 0 && current > 0 ? t("Artıya geçti") : previous > 0 && current < 0 ? t("Eksiye geçti") : t("{0} değişim", [formatMoney(Math.abs(difference))]);
    return {
      text: `${arrow} ${signChange} · ${monthLabel}`,
      tone: isFavorable ? 'good' : 'bad'
    };
  }
  if (previous === 0) {
    return {
      text: t("Yeni: {0} · {1}", [formatMoney(current), monthLabel]),
      tone: isFavorable ? 'good' : 'bad'
    };
  }
  const percent = Math.abs(difference / previous) * 100;
  const formattedPercent = new Intl.NumberFormat(getLocale(), {
    maximumFractionDigits: 1
  }).format(percent);
  return {
    text: t("{0} %{1} önceki aya göre ({2})", [arrow, formattedPercent, monthLabel]),
    tone: isFavorable ? 'good' : 'bad'
  };
}
function Comparison({
  current,
  previous,
  kind,
  previousMonthLabel
}) {
  if (previous == null) return null;
  const change = comparison(current, previous, kind, previousMonthLabel);
  return <span className={`summary-comparison summary-comparison-${change.tone}`}>{change.text}</span>;
}
export default function SummaryPanel({
  summary,
  previousSummary,
  previousMonthLabel
}) {
  return <>
      <section className="summary-grid" aria-label={t("Aylık finans özeti")}>
        <article className="summary-card balance-card">
          <span className="summary-icon" aria-hidden="true">↗</span>
          <p>{t("Net bakiye")}</p>
          <strong>{formatMoney(summary?.netBalance ?? 0)}</strong>
          <span className="summary-caption">{t("Seçilen ayın gelir ve gider farkı")}</span>
          <Comparison current={summary?.netBalance} previous={previousSummary?.netBalance} kind="balance" previousMonthLabel={previousMonthLabel} />
        </article>
        <article className="summary-card income-card">
          <span className="summary-icon" aria-hidden="true">＋</span>
          <p>{t("Toplam gelir")}</p>
          <strong>{formatMoney(summary?.incomeTotal ?? 0)}</strong>
          <span className="summary-caption">{t("Bu ay eklenen gelirler")}</span>
          <Comparison current={summary?.incomeTotal} previous={previousSummary?.incomeTotal} kind="income" previousMonthLabel={previousMonthLabel} />
        </article>
        <article className="summary-card spending-card">
          <span className="summary-icon" aria-hidden="true">−</span>
          <p>{t("Toplam gider")}</p>
          <strong>{formatMoney(summary?.expenseTotal ?? 0)}</strong>
          <span className="summary-caption">{summary?.transactionCount ?? 0}{" "}{t("işlem kaydı")}</span>
          <Comparison current={summary?.expenseTotal} previous={previousSummary?.expenseTotal} kind="expense" previousMonthLabel={previousMonthLabel} />
        </article>
      </section>

      <section className="panel category-panel" aria-labelledby="category-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{t("HARCAMA ALIŞKANLIĞI")}</p>
            <h2 id="category-title">{t("Gider kategorileri")}</h2>
          </div>
        </div>
        {summary?.categoryTotals?.length ? <ul className="category-list">
            {summary.categoryTotals.map(category => {
          const share = summary.expenseTotal > 0 ? Math.round(category.totalAmount / summary.expenseTotal * 100) : 0;
          return <li className="category-item" key={category.categoryId}>
                  <div className="category-label">
                    <span><i style={{
                  '--category-color': category.categoryColor
                }} />{category.categoryName}</span>
                    <strong>{formatMoney(category.totalAmount)}</strong>
                  </div>
                  <div className="progress-track" role="progressbar" aria-label={t("{0} gider oranı", [category.categoryName])} aria-valuemin="0" aria-valuemax="100" aria-valuenow={share}>
                    <span style={{
                width: `${share}%`,
                '--category-color': category.categoryColor
              }} />
                  </div>
                </li>;
        })}
          </ul> : <p className="muted-copy">{t("Gider ekledikçe kategori dağılımın burada görünür.")}</p>}
      </section>
    </>;
}
