import { useTr } from '../i18n';
import { LangSwitch } from './LangSwitch';
import { useEffect, useState } from 'react';
import { contact, nav } from '../data';
import { Icon, Logo, Socials } from './ui';

export function TopBar() {
  const tr = useTr();
  return (
    <div className="topbar">
      <div className="container topbar-inner">
        <ul className="topbar-contact">
          <li>
            <a href={contact.topPhoneHref}>
              <img src="/images/icon-phone.svg" alt="" width={22} height={22} />
              {contact.topPhone}
            </a>
          </li>
          {contact.email && (
            <li>
              <a href={`mailto:${contact.email}`}>
                <img src="/images/icon-mail.svg" alt="" width={22} height={22} />
                {contact.email}
              </a>
            </li>
          )}
          <li>
            <a href="#contact">
              <img src="/images/icon-location.svg" alt="" width={22} height={22} />
              {tr(contact.address)}
            </a>
          </li>
        </ul>
        <Socials size={20} />
      </div>
    </div>
  );
}

export function Header() {
  const tr = useTr();
  const [sticky, setSticky] = useState(false);
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(false);

  useEffect(() => {
    const onScroll = () => setSticky(window.scrollY > 100);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = () => {
    setOpen(false);
    setSub(false);
  };

  return (
    <header className={`main-header ${sticky ? 'sticky' : ''}`}>
      <div className="container">
        <nav className="navbar" aria-label="Main">
          <a href="#top" className="navbar-brand" onClick={close}>
            <Logo />
          </a>

          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? 'x' : 'menu'} size={26} />
          </button>

          <div className={`nav-collapse ${open ? 'open' : ''}`}>
            <ul className="main-menu">
              {nav.map((item) => (
                <li key={item.label} className={item.children ? `has-sub ${sub ? 'sub-open' : ''}` : ''}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      if (item.children) {
                        e.preventDefault();
                        setSub((s) => !s);
                      } else {
                        close();
                      }
                    }}
                  >
                    {tr(item.label)}
                    {item.children && <Icon name="chevron-down" size={16} />}
                  </a>
                  {item.children && (
                    <ul className="submenu">
                      {item.children.map((c) => (
                        <li key={c.label}>
                          <a href={c.href} onClick={close}>
                            {tr(c.label)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <div className="header-btn">
              <LangSwitch />
              <a href={contact.headerPhoneHref} className="btn-default has-icon">
                <span>{contact.headerPhone}</span>
                <img src="/images/icon-phone-header-btn.svg" alt="" width={20} height={20} />
              </a>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
