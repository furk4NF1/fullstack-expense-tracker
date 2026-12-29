import { t, getLocale, translateMessage } from "./i18n.js";
import { useEffect, useState } from 'react';
import { expenseApi } from './api/expenseApi.js';
import AuthScreen from './components/AuthScreen.jsx';
import AnnualReport from './components/AnnualReport.jsx';
import BudgetPanel from './components/BudgetPanel.jsx';
import CategoryManager from './components/CategoryManager.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import RecurringTransactions from './components/RecurringTransactions.jsx';
import SummaryPanel from './components/SummaryPanel.jsx';
import SavingsGoals from './components/SavingsGoals.jsx';
import PasswordRecovery from './components/PasswordRecovery.jsx';
import { downloadMonthlyCsv } from './utils/exportCsv.js';
import CsvImport from './components/CsvImport.jsx';
import WalletPanel, { walletLabel } from './components/WalletPanel.jsx';
import { formatMoney } from './components/ExpenseList.jsx';
import FinanceIcon from './components/FinanceIcon.jsx';
const sections = [
  ['overview', 'Genel bakış', 'overview'], ['transactions', 'İşlemler', 'transactions'],
  ['wallets', 'Cüzdanlar', 'wallet'], ['planning', 'Planlama', 'planning'],
  ['reports', 'Raporlar', 'reports'], ['categories', 'Kategoriler', 'categories']
];
function sectionFromHash() {
  const hash = window.location.hash.slice(1);
  if (['budgets', 'savings', 'recurring'].includes(hash)) return 'planning';
  return sections.some(([id]) => id === hash) ? hash : 'overview';
}
function currentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
function previousMonth(value) {
  const [year, month] = value.split('-').map(Number);
  const date = new Date(year, month - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
function monthTitle(value) {
  const [year, month] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(getLocale(), {
    month: 'long',
    year: 'numeric'
  }).format(new Date(year, month - 1, 1));
}
export default function App() {
  const [resetToken, setResetToken] = useState(() => window.location.hash.startsWith('#reset-password=') ? window.location.hash.slice(16) : null);
  useEffect(() => {
    const readLink = () => {
      if (window.location.hash.startsWith('#reset-password=')) {
        setResetToken(window.location.hash.slice(16));
        window.history.replaceState(null, '', window.location.pathname + window.location.search + '#reset-password');
      }
    };
    readLink();
    window.addEventListener('hashchange', readLink);
    return () => window.removeEventListener('hashchange', readLink);
  }, []);
  const [user, setUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');
  useEffect(() => {
    let active = true;
    expenseApi.getCurrentUser().then(currentUser => {
      if (active) setUser(currentUser);
    }).catch(loadError => {
      if (active) setSessionError(loadError.message);
    }).finally(() => {
      if (active) setIsCheckingSession(false);
    });
    return () => {
      active = false;
    };
  }, []);
  if (resetToken !== null) return <PasswordRecovery token={resetToken} onBack={() => {
    setResetToken(null);
    setUser(null);
    window.location.hash = 'top';
  }} />;
  if (isCheckingSession) {
    return <main className="auth-page"><p className="auth-loading" role="status">{t("Hesap kontrol ediliyor…")}</p></main>;
  }
  if (!user) return <AuthScreen onAuthenticated={setUser} initialError={sessionError} />;
  return <Dashboard key={user.id} user={user} onLoggedOut={() => setUser(null)} />;
}
function Dashboard({
  user,
  onLoggedOut
}) {
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [categories, setCategories] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [previousSummary, setPreviousSummary] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [formKey, setFormKey] = useState(0);
  const [annualRefreshKey, setAnnualRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savingBudgetCategoryId, setSavingBudgetCategoryId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [activeSection, setActiveSection] = useState(sectionFromHash);
  const [planningSection, setPlanningSection] = useState(() => ['savings', 'recurring'].includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : 'budgets');
  useEffect(() => {
    const update = () => {
      setActiveSection(sectionFromHash());
      const hash = window.location.hash.slice(1);
      if (['budgets', 'savings', 'recurring'].includes(hash)) setPlanningSection(hash);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  function navigate(section) {
    setActiveSection(section);
    window.location.hash = section;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function newTransaction() {
    setEditingExpense(null);
    navigate('transactions');
    requestAnimationFrame(() => {
      document.getElementById('amount')?.focus();
    });
  }
  function editTransaction(expense) {
    setEditingExpense(expense);
    requestAnimationFrame(() => document.getElementById('amount')?.focus());
  }
  async function loadDashboard() {
    setIsLoading(true);
    setError('');
    try {
      const [categoryData, expenseData, summaryData, budgetData, previousSummaryData, walletData] = await Promise.all([expenseApi.getCategories(), expenseApi.getExpenses(selectedMonth), expenseApi.getSummary(selectedMonth), expenseApi.getBudgets(selectedMonth), expenseApi.getSummary(previousMonth(selectedMonth)), expenseApi.getWallets()]);
      setCategories(categoryData);
      setWallets(walletData);
      setExpenses(expenseData);
      setSummary(summaryData);
      setPreviousSummary(previousSummaryData);
      setBudgets(budgetData);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }
  useEffect(() => {
    setPreviousSummary(null);
    loadDashboard();
  }, [selectedMonth]);
  async function logout() {
    try {
      await expenseApi.logout();
      onLoggedOut();
    } catch (logoutError) {
      setError(logoutError.message);
    }
  }
  async function saveExpense(payload) {
    setIsSaving(true);
    setError('');
    setNotice('');
    try {
      if (editingExpense) {
        await expenseApi.updateExpense(editingExpense.id, payload);
      } else {
        await expenseApi.createExpense(payload);
      }
      setEditingExpense(null);
      setFormKey(key => key + 1);
      await loadDashboard();
      setAnnualRefreshKey(key => key + 1);
      setNotice(t("İşlem kaydedildi."));
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  }
  async function createCategory(payload) {
    setError('');
    setNotice('');
    const category = await expenseApi.createCategory(payload);
    setCategories(current => [...current, category].sort((first, second) => first.name.localeCompare(second.name, getLocale())));
    setNotice(t("Kategori eklendi."));
    return category;
  }
  async function updateCategory(id, payload) {
    setError('');
    setNotice('');
    const category = await expenseApi.updateCategory(id, payload);
    await loadDashboard();
    setNotice(t("Kategori güncellendi."));
    return category;
  }
  async function deleteCategory(id) {
    setError('');
    setNotice('');
    await expenseApi.deleteCategory(id);
    if (categoryFilter === String(id)) setCategoryFilter('ALL');
    await loadDashboard();
    setNotice(t("Kategori silindi."));
  }
  async function deleteExpense(expense) {
    const confirmed = window.confirm(t("“{0}” kaydını silmek istiyor musun?", [expense.description]));
    if (!confirmed) return;
    setError('');
    setNotice('');
    try {
      await expenseApi.deleteExpense(expense.id);
      if (editingExpense?.id === expense.id) setEditingExpense(null);
      await loadDashboard();
      setAnnualRefreshKey(key => key + 1);
      setNotice(t("İşlem silindi."));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }
  async function saveBudget(categoryId, amount) {
    setSavingBudgetCategoryId(categoryId);
    setError('');
    setNotice('');
    try {
      await expenseApi.saveBudget(categoryId, selectedMonth, amount);
      await loadDashboard();
      setNotice(t("Aylık bütçe kaydedildi."));
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingBudgetCategoryId(null);
    }
  }
  async function deleteBudget(budget) {
    const confirmed = window.confirm(t("{0} kategorisinin bu ayki bütçe limitini kaldırmak istiyor musun?", [budget.categoryName]));
    if (!confirmed) return;
    setSavingBudgetCategoryId(budget.categoryId);
    setError('');
    setNotice('');
    try {
      await expenseApi.deleteBudget(budget.categoryId, selectedMonth);
      await loadDashboard();
      setNotice(t("Aylık bütçe kaldırıldı."));
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setSavingBudgetCategoryId(null);
    }
  }
  const visibleExpenses = expenses.filter(expense => {
    const query = searchTerm.trim().toLocaleLowerCase(getLocale());
    const matchesSearch = !query || expense.description.toLocaleLowerCase(getLocale()).includes(query) || expense.categoryName.toLocaleLowerCase(getLocale()).includes(query);
    const matchesType = typeFilter === 'ALL' || expense.type === typeFilter;
    const matchesCategory = categoryFilter === 'ALL' || String(expense.categoryId) === categoryFilter;
    return matchesSearch && matchesType && matchesCategory;
  });
  const totalBalance = wallets.reduce((total, wallet) => total + Number(wallet.balance || 0), 0);
  const title = sections.find(([id]) => id === activeSection)?.[1] || 'Genel bakış';
  return <div className="app-shell finance-shell">
      <div className="workspace-navigation">
        <nav className="workspace-tabs" aria-label={t("Ana gezinme")}>
          {sections.map(([id, label, icon]) => <a key={id} href={`#${id}`} className={`workspace-tab ${activeSection === id ? 'is-active' : ''}`} aria-current={activeSection === id ? 'page' : undefined} onClick={event => { event.preventDefault(); navigate(id); }}>
            <FinanceIcon name={icon} /><span>{t(label)}</span>
          </a>)}
        </nav>
        <div className="workspace-account">
          <span className="account-avatar" title={user.email}>{user.email.slice(0, 1).toLocaleUpperCase(getLocale())}</span>
          <span className="workspace-email" title={user.email}>{user.email}</span>
          <button type="button" onClick={logout}>{t("Çıkış")}</button>
        </div>
      </div>
      <main className="main-content" id="top">
        <header className="page-header" id="dashboard">
          <div>
            <p className="eyebrow">{t("KİŞİSEL FİNANS")}</p>
            <h1>{t(title)}<span className="heading-dot">.</span></h1>
            <p className="page-subtitle">{t("{0} için gelir ve gider durumun.", [monthTitle(selectedMonth)])}</p>
          </div>
          <div className="header-actions">
            <button className="export-button" type="button" disabled={isLoading} aria-expanded={showImport} onClick={() => { setShowImport(value => !value); navigate('transactions'); }}>{t('CSV içe aktar')}</button>
            <label className="month-picker">
              <span>{t("Dönem")}</span>
              <input type="month" value={selectedMonth} onChange={event => { if (event.target.value) setSelectedMonth(event.target.value); }} />
            </label>
            <button className="export-button" type="button" disabled={isLoading} aria-label={t("Seçili ayın gelir ve gider kayıtlarını CSV olarak indir")} onClick={() => downloadMonthlyCsv(expenses, selectedMonth)}>{t("↓ CSV indir")}</button>
          </div>
        </header>

        {error && <div className="alert error-alert" role="alert"><span>{translateMessage(error)}</span><button type="button" onClick={loadDashboard}>{t("Yeniden dene")}</button></div>}
        {notice && <div className="alert success-alert" role="status">{translateMessage(notice)}</div>}

        <section className="workspace-view overview-view" hidden={activeSection !== 'overview'} aria-label={t('Genel bakış')}>
          <div className="finance-hero">
            <div className="hero-copy">
              <span className="hero-kicker"><span />{t('BUGÜNÜ YÖNET, YARINI PLANLA')}</span>
              <h2>{t('Parana daha')}<br /><em>{t('yakından bak.')}</em></h2>
              <p>{t('Hesapların, günlük hareketlerin ve gelecek planların. Hepsi aynı yerde.')}</p>
              <div className="hero-actions">
                <button className="primary-button" type="button" onClick={newTransaction}><FinanceIcon name="plus" />{t('Yeni işlem ekle')}</button>
                <a href="#wallets" className="hero-wallet-link" onClick={event => { event.preventDefault(); navigate('wallets'); }}>{t('Cüzdanları aç')} <span aria-hidden="true">↗</span></a>
              </div>
            </div>
            <div className="balance-scene">
              <div className="balance-backdrop" aria-hidden="true" />
              <article className="total-wallet-card">
                <div className="wallet-card-top"><span>{t('KİŞİSEL CÜZDAN')}</span><FinanceIcon name="wallet" /></div>
                <p>{t('Toplam cüzdan bakiyesi')}</p>
                <strong>{isLoading ? '…' : formatMoney(totalBalance)}</strong>
                <div className="wallet-card-bottom"><span>{t('{0} cüzdan · Tüm tarihler', [wallets.length])}</span><span className="wallet-circles" aria-hidden="true"><i /><i /></span></div>
              </article>
              <div className="balance-footnote"><FinanceIcon name="shield" />{t('Başlangıç bakiyeleri ve tüm işlemler dahil')}</div>
            </div>
          </div>
          <div className="section-caption"><span>{t('BU AYIN ÖZETİ')}</span><span>{monthTitle(selectedMonth)}</span></div>
          <div className="overview-details">
            <SummaryPanel summary={summary} previousSummary={previousSummary} previousMonthLabel={monthTitle(previousMonth(selectedMonth))} />
            <section className="panel quick-wallets" aria-labelledby="quick-wallets-title">
              <div className="panel-heading"><div><p className="eyebrow">{t('HER HESAP, TEK BAKIŞTA')}</p><h2 id="quick-wallets-title">{t('Cüzdanlar')}</h2></div><a href="#wallets" onClick={event => { event.preventDefault(); navigate('wallets'); }} aria-label={t('Cüzdanları aç')}>↗</a></div>
              {wallets.slice(0, 3).map(wallet => <div className="quick-wallet-row" key={wallet.id}><span className="quick-wallet-icon"><FinanceIcon name="wallet" /></span><span>{walletLabel(wallet)}</span><strong>{formatMoney(wallet.balance)}</strong></div>)}
              {!wallets.length && <p className="muted-copy">{isLoading ? t('Veriler yükleniyor…') : t('İlk cüzdanını oluşturarak başla.')}</p>}
              <a className="quick-wallet-footer" href="#savings" onClick={() => setPlanningSection('savings')}>{t('Birikim hedeflerine göz at')} <span aria-hidden="true">→</span></a>
            </section>
          </div>
        </section>
        <div className="workspace-view" hidden={activeSection !== 'wallets'}><WalletPanel wallets={wallets} onChanged={loadDashboard} /></div>
        <div className="workspace-view" hidden={activeSection !== 'reports'}><AnnualReport refreshKey={annualRefreshKey} /></div>
        <div className="workspace-view" hidden={activeSection !== 'planning'}>
          <nav className="planning-tabs" aria-label={t('Planlama')}>
            {[['budgets', 'Bütçeler'], ['savings', 'Birikim hedefleri'], ['recurring', 'Düzenli işlemler']].map(([id, label]) => <a key={id} href={`#${id}`} aria-current={planningSection === id ? 'page' : undefined} onClick={() => setPlanningSection(id)}>{t(label)}</a>)}
          </nav>
          <div hidden={planningSection !== 'savings'}><SavingsGoals /></div>
          <div hidden={planningSection !== 'budgets'}><BudgetPanel budgets={budgets} selectedMonth={selectedMonth} onSave={saveBudget} onDelete={deleteBudget} savingCategoryId={savingBudgetCategoryId} /></div>
          <div hidden={planningSection !== 'recurring'}><RecurringTransactions wallets={wallets} categories={categories} selectedMonth={selectedMonth} monthLabel={monthTitle(selectedMonth)} onApplied={async () => {
            await loadDashboard(); setAnnualRefreshKey(key => key + 1);
          }} /></div>
        </div>
        <div className="workspace-view" hidden={activeSection !== 'transactions'}>
          <div hidden={!showImport}><CsvImport wallets={wallets} categories={categories} onImported={async () => { await loadDashboard(); setAnnualRefreshKey(key => key + 1); }} /></div>
        <div className="content-grid">
          <ExpenseList expenses={visibleExpenses} totalCount={expenses.length} categories={categories} searchTerm={searchTerm} onSearchChange={setSearchTerm} typeFilter={typeFilter} onTypeFilterChange={setTypeFilter} categoryFilter={categoryFilter} onCategoryFilterChange={setCategoryFilter} onClearFilters={() => {
          setSearchTerm('');
          setTypeFilter('ALL');
          setCategoryFilter('ALL');
        }} onEdit={editTransaction} onDelete={deleteExpense} />
          <ExpenseForm key={formKey} wallets={wallets} categories={categories} selectedExpense={editingExpense} selectedMonth={selectedMonth} onSave={saveExpense} onCreateCategory={createCategory} onCancel={() => setEditingExpense(null)} isSaving={isSaving} />
        </div>

        </div>
        <div className="workspace-view" hidden={activeSection !== 'categories'}><CategoryManager categories={categories} onUpdate={updateCategory} onDelete={deleteCategory} isLoading={isLoading} /></div>

        {isLoading && <div className="loading-indicator" role="status">{t("Veriler yükleniyor…")}</div>}
        <footer className="page-footer">{t("Gelir ve gider takibi · Kişisel kullanım için")}</footer>
      </main>
    </div>;
}
