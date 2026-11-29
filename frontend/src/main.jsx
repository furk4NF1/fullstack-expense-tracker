import React, { useEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { getLanguage, subscribeLanguage } from './i18n.js';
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
  return <><div className="preferences-bar"><ThemeSwitcher /><LanguageSwitcher /></div><App /></>;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LocalizedApp />
  </React.StrictMode>
);
