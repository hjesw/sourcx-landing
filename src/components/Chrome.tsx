'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import Logo from './Logo';
import { useSettings } from './Providers';
import SettingsPanel from './SettingsPanel';
import AboutPanel from './AboutPanel';


const NOTIF_KEY = 'sourcx:notifications:v1';
const SEED_NOTIFS = [
  { id: 'n1', icon: 'info', title: 'Welcome to SourcX', text: 'Click Explore features for a guided tour of every feature.', time: 'Just now', unread: true },
  { id: 'n2', icon: 'proposal', title: 'New: Effortless Collaboration', text: 'Chat with and manage all your providers in one place.', time: '2h ago', unread: true },
  { id: 'n3', icon: 'shield', title: 'Vetted on 20+ parameters', text: 'Every provider shows which checks have been completed.', time: '1d ago', unread: false },
];

export default function Chrome() {
  const { t, settings, scrollTo } = useSettings();
  const [open, setOpen] = useState(false);
  const [about, setAbout] = useState(false);
  const [pop, setPop] = useState<'none' | 'notif' | 'profile'>('none');
  const [notifs, setNotifs] = useState(SEED_NOTIFS);
  const [scrolled, setScrolled] = useState(false);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTIF_KEY);
      if (saved) {
        const read: string[] = JSON.parse(saved);
        setNotifs(ns => ns.map(n => ({ ...n, unread: n.unread && !read.includes(n.id) })));
      }
    } catch {}
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const openAbout = () => setAbout(true);
    window.addEventListener('sourcx:open-about', openAbout);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('sourcx:open-about', openAbout);
    };
  }, []);

  // Esc closes whatever is open; clicking outside closes popovers.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pop !== 'none') setPop('none');
      else if (open) setOpen(false);
    };
    const onDown = (e: MouseEvent) => {
      if (pop !== 'none' && barRef.current && !barRef.current.contains(e.target as Node)) setPop('none');
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, [pop, open]);

  // Lock page scroll while the sidebar or About is open.
  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', open || about);
  }, [open, about]);

  const unread = notifs.filter(n => n.unread).length;
  const markAll = () => {
    setNotifs(ns => ns.map(n => ({ ...n, unread: false })));
    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs.map(n => n.id)));
    } catch {}
  };

  const go = (hash: string) => {
    setOpen(false);
    window.setTimeout(() => scrollTo(hash), 250);
  };

  const initials =
    settings.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0]?.toUpperCase())
      .join('') || '';

  const menu = [
    { label: 'Why SourcX', action: () => go('#problem') },
    { label: t.features, action: () => go('#features') },
    { label: t.howItWorks, action: () => go('#how') },
    { label: t.audiences, action: () => go('#categories') },
    { label: t.contact, action: () => go('#join') },
  ];

  return (
    <>
      <header ref={barRef} className={`topbar ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="topbar__left">
          <a href="#top" className="topbar__brand" onClick={e => { e.preventDefault(); scrollTo(0); }}>
            <Logo size={32} withWordmark />
          </a>
        </div>

        <nav className="topbar__nav" aria-label="Sections">
          {menu.map(m => (
            <button key={m.label} onClick={m.action}>
              {m.label}
            </button>
          ))}
        </nav>

        <div className="topbar__right">
          <div className="pop-wrap">
            <button
              className="icon-btn"
              aria-label={`${t.notifications}${unread ? ` (${unread} unread)` : ''}`}
              aria-expanded={pop === 'notif'}
              onClick={() => setPop(p => (p === 'notif' ? 'none' : 'notif'))}
            >
              <Icon name="bell" size={20} />
              {unread > 0 && <span className="badge">{unread}</span>}
            </button>
            <AnimatePresence>
              {pop === 'notif' && (
                <motion.div className="popover" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }}>
                  <div className="popover__head">
                    <strong>{t.notifications}</strong>
                    <button className="link-btn" onClick={markAll} disabled={!unread}>
                      {t.markAllRead}
                    </button>
                  </div>
                  <ul className="notifs">
                    {notifs.map(n => (
                      <li key={n.id} className={n.unread ? 'is-unread' : ''}>
                        <span className="notifs__icon">
                          <Icon name={n.icon} size={18} />
                        </span>
                        <div>
                          <p className="notifs__title">{n.title}</p>
                          <p className="notifs__text">{n.text}</p>
                          <p className="notifs__time">{n.time}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <button className="popover__foot link-btn" onClick={() => { setPop('none'); setOpen(true); }}>
                    Notification settings
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="pop-wrap">
            <button
              className="avatar"
              aria-label={t.profile}
              aria-expanded={pop === 'profile'}
              onClick={() => setPop(p => (p === 'profile' ? 'none' : 'profile'))}
            >
              {initials || <Icon name="user" size={18} />}
            </button>
            <AnimatePresence>
              {pop === 'profile' && (
                <motion.div className="popover popover--profile" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }}>
                  <div className="profile">
                    <span className="avatar avatar--lg">{initials || <Icon name="user" size={18} />}</span>
                    <div>
                      <p className="profile__name">{settings.name || 'Guest'}</p>
                      <p className="profile__mail">{settings.email || 'Not signed in'}</p>
                    </div>
                  </div>
                  <div className="profile__actions">
                    <button className="btn btn--primary btn--sm" onClick={() => { setPop('none'); scrollTo('#login'); }}>
                      {t.login}
                    </button>
                    <button className="btn btn--ghost btn--sm" onClick={() => { setPop('none'); window.dispatchEvent(new CustomEvent('sourcx:auth-tab', { detail: 'signup' })); scrollTo('#login'); }}>
                      {t.signup}
                    </button>
                  </div>
                  <ul className="profile__links">
                    <li><button onClick={() => { setPop('none'); setOpen(true); }}><Icon name="user" size={16} /> Edit profile</button></li>
                    <li><button onClick={() => { setPop('none'); setOpen(true); }}><Icon name="gear" size={16} /> {t.settings}</button></li>
                    <li><button onClick={() => { setPop('none'); setAbout(true); }}><Icon name="info" size={16} /> {t.about}</button></li>
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div className="dialog" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} data-lenis-prevent>
            <motion.div
              className="dialog__card"
              role="dialog"
              aria-modal="true"
              aria-label={t.settings}
              initial={{ opacity: 0, y: 30, rotateX: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="dialog__head">
                <strong>{t.settings}</strong>
                <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close settings">
                  <Icon name="x" size={18} />
                </button>
              </div>
              <SettingsPanel />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{about && <AboutPanel onClose={() => setAbout(false)} />}</AnimatePresence>
    </>
  );
}
