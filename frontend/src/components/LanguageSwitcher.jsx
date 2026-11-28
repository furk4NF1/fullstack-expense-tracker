import { getLanguage, setLanguage } from '../i18n.js';
export default function LanguageSwitcher() {
  return <label className="language-switcher">
    <span>Language / Dil</span>
    <select aria-label="Language / Dil" value={getLanguage()} onChange={event => setLanguage(event.target.value)}>
      <option value="tr">Türkçe</option><option value="en">English</option>
    </select>
  </label>;
}
