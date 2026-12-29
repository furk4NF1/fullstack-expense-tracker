import React, { useEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './finance-design.css';
import { t, getLanguage, subscribeLanguage } from './i18n.js';
import LanguageSwitcher from './components/LanguageSwitcher.jsx';
import ThemeSwitcher from './components/ThemeSwitcher.jsx';

function LocalizedApp() {
  const language = useSyncExternalStore(subscribeLanguage, getLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = language === 'tr' ? 'Harcama Defterim | Gelir Gider Takibi' : 'Expense Tracker | Personal Finance';
    document.querySelector('meta[name="description"]')?.setAttribute('content',
      language === 'tr' ? 'Gelir ve giderlerini takip et, aylık bütçeni gör.' : 'Track income, expenses, monthly budgets and savings goals.');
  }, [language]);
  return <><div className="preferences-bar"><a className="brand finance-brand" href="#overview"><span className="brand-mark" aria-hidden="true">₺</span><span>{t("harcama")}<span>{t("defterim")}</span></span></a><div className="preference-controls"><ThemeSwitcher /><LanguageSwitcher /></div></div><App /></>;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LocalizedApp />
  </React.StrictMode>
);
