import { useSyncExternalStore } from 'react';
import { getTheme, setTheme, subscribeTheme } from '../theme.js';
import { t } from '../i18n.js';

export default function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme);
  return <label className="theme-switcher">
    <span>{t('Görünüm')}</span>
    <select aria-label={t('Görünüm')} value={theme} onChange={event => setTheme(event.target.value)}>
      <option value="light">{t('Açık')}</option>
      <option value="dark">{t('Koyu')}</option>
      <option value="system">{t('Sistem')}</option>
    </select>
  </label>;
}
