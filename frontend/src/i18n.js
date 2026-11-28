import messages from './locales/en.json' with { type: 'json' };
const key = 'expense-tracker-language';
function initialLanguage() {
  const linked = new URLSearchParams(window.location.search).get('lang');
  if (linked === 'en' || linked === 'tr') return linked;
  try { const saved = localStorage.getItem(key); if (saved === 'en' || saved === 'tr') return saved; } catch {}
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}
let language = initialLanguage();
const listeners = new Set();
export const getLanguage = () => language;
export const getLocale = () => language === 'tr' ? 'tr-TR' : 'en-GB';
export const subscribeLanguage = callback => { listeners.add(callback); return () => listeners.delete(callback); };
export function setLanguage(value) {
  if (!['tr', 'en'].includes(value) || value === language) return;
  language = value;
  const url = new URL(window.location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', value);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  try { localStorage.setItem(key, value); } catch {}
  listeners.forEach(callback => callback());
}
// Keys are the original Turkish copy; values are interpolated without translating user data.
export function t(message, values = []) {
  const text = language === 'en' ? messages[message] ?? message : message;
  return text.replace(/\{(\d+)\}/g, (match, index) => values[index] == null ? match : String(values[index]));
}
export function translateMessage(message) {
  if (language === 'en') return messages[message] ?? message;
  return Object.keys(messages).find(key => messages[key] === message) ?? message;
}
