import { useLang } from '../i18n';
import { business } from '../site/facts';

/** Top bar of the app screens (cancel, staff documents). */
export function AppBar() {
  const { t, toggle } = useLang();
  return (
    <header className="appbar">
      <a href="/"><img src="/brand/logo.svg" alt={business.name} width={168} height={50} /></a>
      <button type="button" onClick={toggle} aria-label={t.switchLabel} lang={t.code === 'en' ? 'ur' : 'en'}>{t.switchTo}</button>
    </header>
  );
}
