import { useLang } from '../i18n';

export function LangSwitch() {
  const { t, toggle } = useLang();
  return (
    <button type="button" className="lang-switch" onClick={toggle} aria-label={t.switchLabel} lang={t.code === 'en' ? 'ur' : 'en'}>
      {t.switchTo}
    </button>
  );
}
