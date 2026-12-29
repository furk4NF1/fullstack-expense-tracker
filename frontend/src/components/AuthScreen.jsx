import { t, getLocale, translateMessage } from "../i18n.js";
import { useState } from 'react';
import { expenseApi } from '../api/expenseApi.js';
import PasswordRecovery from './PasswordRecovery.jsx';
export default function AuthScreen({
  onAuthenticated,
  initialError = ''
}) {
  const [recovering, setRecovering] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError);
  const [isSubmitting, setIsSubmitting] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const user = await (isRegistering ? expenseApi.register({
        email,
        password
      }) : expenseApi.login({
        email,
        password
      }));
      onAuthenticated(user);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  }
  if (recovering) return <PasswordRecovery onBack={() => setRecovering(false)} />;
  return <main className="auth-page finance-auth">
      <div className="auth-story"><span className="hero-kicker">{t('KİŞİSEL FİNANS')}</span><h2>{t('Küçük adımlar.')}<br /><em>{t('Daha güçlü yarınlar.')}</em></h2><p>{t('Hesapların, günlük hareketlerin ve gelecek planların. Hepsi aynı yerde.')}</p><div className="auth-orbit" aria-hidden="true"><span>₺</span><i /><i /></div><span className="auth-story-caption">{t('BUGÜNÜ YÖNET, YARINI PLANLA')}</span></div>
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="brand auth-brand" href="#top" aria-label={t("Harcama Defterim")}>
          <span className="brand-mark" aria-hidden="true">₺</span>
          <span>{t("harcama")}<span>{t("defterim")}</span></span>
        </a>
        <p className="eyebrow">{t("KİŞİSEL FİNANS")}</p>
        <h1 id="auth-title">{isRegistering ? t("Hesabını oluştur") : t("Tekrar hoş geldin")}</h1>
        <p className="auth-subtitle">
          {isRegistering ? t("Gelir ve giderlerini güvenle takip etmeye başla.") : t("Devam etmek için hesabına giriş yap.")}
        </p>

        {isRegistering && <p className="legacy-data-note">{t("Bu veritabanındaki mevcut kayıtlar ilk oluşturulan hesaba aktarılır. Sonraki hesaplar kendi verilerini görür.")}</p>}

        {error && <div className="auth-error" role="alert">{translateMessage(error)}</div>}

        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="auth-email">{t("E-posta")}</label>
          <input id="auth-email" type="email" autoComplete="email" required maxLength="254" value={email} onChange={event => setEmail(event.target.value)} />
          <label htmlFor="auth-password">{t("Şifre")}</label>
          <input id="auth-password" type="password" autoComplete={isRegistering ? 'new-password' : 'current-password'} required minLength={isRegistering ? 10 : undefined} maxLength="72" value={password} onChange={event => setPassword(event.target.value)} />
          {isRegistering && <p className="password-hint">{t("En az 10 karakter kullan.")}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Lütfen bekle…") : isRegistering ? t("Hesap oluştur") : t("Giriş yap")}
          </button>
        </form>

        {!isRegistering && <p className="auth-switch"><button type="button" disabled={isSubmitting} onClick={() => setRecovering(true)}>{t("Şifremi unuttum")}</button></p>}
        <p className="auth-switch">
          {isRegistering ? t("Zaten hesabın var mı?") : t("Henüz hesabın yok mu?")}{' '}
          <button type="button" onClick={() => {
          setIsRegistering(!isRegistering);
          setError('');
        }}>
            {isRegistering ? t("Giriş yap") : t("Hesap oluştur")}
          </button>
        </p>
      </section>
    </main>;
}
