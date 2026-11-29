const key = 'expense-tracker-theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');
const valid = value => ['light', 'dark', 'system'].includes(value);
let preference = 'system';
try { const saved = localStorage.getItem(key); if (valid(saved)) preference = saved; } catch {}
const listeners = new Set();
export const getTheme = () => preference;
export const subscribeTheme = listener => { listeners.add(listener); return () => listeners.delete(listener); };
function applyTheme() {
  const resolved = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#111c18' : '#f5f6f2');
}
export function setTheme(value) {
  if (!valid(value)) return;
  preference = value;
  try { localStorage.setItem(key, value); } catch {}
  applyTheme();
  listeners.forEach(listener => listener());
}
media.addEventListener('change', () => { if (preference === 'system') applyTheme(); });
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return;
  preference = valid(event.newValue) ? event.newValue : 'system';
  applyTheme();
  listeners.forEach(listener => listener());
});
applyTheme();
