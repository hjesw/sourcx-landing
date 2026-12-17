'use client';

import { useEffect, useRef, useState } from 'react';
import { CATEGORIES } from '@/lib/features';
import { AUDIENCE_WORDS } from '@/lib/i18n';
import FeatureShowcase from './FeatureShowcase';
import MatteRise from './MatteRise';
import TypoGlobe from './TypoGlobe';
import WhyBetter from './WhyBetter';
import GrowthStory from './GrowthStory';
import Icon from './Icons';
import Tilt3D, { HeroDepth } from './Tilt3D';
import { useSettings } from './Providers';
import AnimatedContent from './reactbits/AnimatedContent';
import BlurText from './reactbits/BlurText';
import CountUp from './reactbits/CountUp';
import Magnet from './reactbits/Magnet';
import RotatingText from './reactbits/RotatingText';
import ShinyText from './reactbits/ShinyText';


export default function Landing() {
  const { t, settings, motionOK, scrollTo } = useSettings();
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Keep the rotating box one size: as wide as the longest word, so it never jumps.
  useEffect(() => {
    const h = titleRef.current;
    if (!h) return;
    const fit = () => {
      const cs = getComputedStyle(h);
      const c = document.createElement('canvas').getContext('2d')!;
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const w = Math.max(...AUDIENCE_WORDS[settings.lang].map(x => c.measureText(x).width));
      h.style.setProperty('--rw', `${Math.ceil(w + parseFloat(cs.fontSize) * 1.3)}px`);
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [settings.lang]);

  return (
    <main id="top">
      {/* ───────────── HERO: what SourcX is ───────────── */}
      <section className="hero">
        <div className="hero__glow" aria-hidden />
        <div className="hero__floor" aria-hidden />
        <div className="hero__fade" aria-hidden />

        <HeroDepth>
        <div className="hero__inner">
          <AnimatedContent trigger="mount" distance={16} duration={0.8} delay={0.2}>
            <span className="pill">
              <span className="pill__dot" />
              <ShinyText text={t.heroBadge} speed={4} color="rgba(255,255,255,0.78)" shineColor="#ffffff" />
            </span>
          </AnimatedContent>

          <h1 className="hero__title" ref={titleRef}>
            <span className="hero__line">{t.heroTitle}</span>
            <RotatingText
              key={settings.lang}
              texts={AUDIENCE_WORDS[settings.lang]}
              mainClassName="hero__rotate"
              staggerFrom="last"
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '-120%', opacity: 0 }}
              staggerDuration={0.012}
              splitLevelClassName="hero__rotate-split"
              transition={{ type: 'spring', damping: 30, stiffness: 400 }}
              rotationInterval={3000}
              auto={motionOK}
            />
          </h1>

          <div className="hero__sub">
            <BlurText key={settings.lang} text={t.heroSub} delay={25} animateBy="words" direction="bottom" trigger="load" />
          </div>

          <AnimatedContent trigger="mount" delay={0.4} distance={20} className="hero__cta">
            <Magnet padding={40} magnetStrength={6}>
              <button className="btn btn--primary btn--lg" onClick={() => scrollTo('#login')}>
                {t.ctaPrimary} <Icon name="arrowR" size={16} />
              </button>
            </Magnet>
            <button className="btn btn--ghost btn--lg" onClick={() => window.dispatchEvent(new Event('sourcx:open-about'))}>
              {t.ctaSecondary}
            </button>
          </AnimatedContent>

          <AnimatedContent trigger="mount" delay={0.7} className="hero__who">
            <span>Providers across</span>
            <ul>
              {CATEGORIES.map(c => (
                <li key={c.title}>
                  <Icon name={c.icon} size={15} /> {c.title}
                </li>
              ))}
            </ul>
          </AnimatedContent>
        </div>
        </HeroDepth>
        <div className="hero__scroll" aria-hidden>
          <span />
        </div>
      </section>

      {/* ───────────── CORE PROPOSITION: the bridge story ───────────── */}
      <GrowthStory />

      {/* ───────────── LOGIN / GET STARTED (moved up from the end) ───────────── */}
      <AuthSection />

      {/* ───────────── WHY SOURCX: comparison ───────────── */}
      <WhyBetter />

      {/* ───────────── CATEGORIES ───────────── */}
      <section className="section" id="categories">
        <div className="wrap">
          <p className="eyebrow">{t.audiences}</p>
          <h2 className="h2">{t.audTitle}</h2>
          <MatteRise />
          <p className="aud__note">
            Are you a service provider? Create a profile and let SourcX agents bring you the businesses that are looking for exactly what you
            offer.
          </p>
        </div>
      </section>

      {/* ───────────── HOW IT WORKS ───────────── */}
      <section className="section" id="how">
        <div className="wrap">
          <p className="eyebrow">{t.howItWorks}</p>
          <h2 className="h2">{t.howTitle}</h2>
          <p className="lead">Five steps from a simple prompt to an onboarded partner. Drag the globe to explore, or pick a step.</p>
          <TypoGlobe />
        </div>
      </section>

      {/* ───────────── FEATURES DECK ───────────── */}
      <FeatureShowcase />

      {/* ───────────── NUMBERS ───────────── */}
      <section className="section section--tight">
        <div className="wrap stats">
          {[
            { to: 20, suffix: '+', label: 'Parameters every provider is vetted on' },
            { to: 50, suffix: '%', label: 'Less time spent onboarding' },
            { to: 6, suffix: '+', label: 'Service categories in one place' },
            { to: 5, suffix: '', label: 'Steps from prompt to onboarded partner' },
          ].map(s => (
            <Tilt3D className="stat" key={s.label} max={10}>
              <span className="stat__n">
                <CountUp to={s.to} duration={2} />
                {s.suffix}
              </span>
              <span className="stat__l">{s.label}</span>
            </Tilt3D>
          ))}
        </div>
      </section>

      {/* ───────────── FINAL CTA ───────────── */}
      <section className="section join" id="join">
        <div className="wrap join__inner">
          <h2 className="h2">{t.finalTitle}</h2>
          <p className="lead">{t.finalSub}</p>
          <div className="join__actions">
            <button className="btn btn--primary btn--lg" onClick={() => scrollTo('#login')}>
              {t.ctaPrimary} <Icon name="arrowR" size={16} />
            </button>
            <a className="btn btn--ghost btn--lg" href="mailto:info@sourcx.ai">
              info@sourcx.ai
            </a>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap footer__inner">
          <span>© {new Date().getFullYear()} SourcX. The one-stop platform for finding the right service providers.</span>
          <nav>
            <a href="https://www.linkedin.com/company/sourcxai/" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href="https://www.sourcx.ai/" target="_blank" rel="noreferrer">
              sourcx.ai
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}

function AuthSection() {
  const { t, settings, update } = useSettings();
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [intent, setIntent] = useState<'hire' | 'offer'>('hire');
  const [done, setDone] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');

  useEffect(() => {
    const onTab = (e: Event) => setTab(((e as CustomEvent).detail as 'login' | 'signup') ?? 'login');
    window.addEventListener('sourcx:auth-tab', onTab);
    return () => window.removeEventListener('sourcx:auth-tab', onTab);
  }, []);

  const mail = email || settings.email;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Front-end only for now: connect to the SourcX auth API when it is ready. The password is never stored.
    if (tab === 'signup') {
      if (name) update('name', name);
      if (company) update('company', company);
    }
    update('email', mail);
    setDone(
      tab === 'signup'
        ? `Thanks${name ? `, ${name.split(' ')[0]}` : ''}. Your account request is in. We will email ${mail} when your workspace is ready.`
        : `Accounts are opening soon. We will email ${mail} as soon as you can sign in.`,
    );
  };

  return (
    <section className="section auth" id="login">
      <div className="wrap auth__grid">
        <AnimatedContent distance={30} className="auth__copy">
          <p className="eyebrow">{t.login}</p>
          <h2 className="h2">{t.loginTitle}</h2>
          <p className="lead">{t.loginSub}</p>
          <ul className="ticks auth__ticks">
            <li>Discover providers with a simple prompt</li>
            <li>Every provider vetted on 20+ parameters</li>
            <li>Free for businesses to get started</li>
          </ul>
        </AnimatedContent>

        <Tilt3D max={4} delay={0.1}>
          <div className="auth__card">
            <div className="seg auth__tabs" role="tablist">
              <button role="tab" aria-selected={tab === 'login'} className={tab === 'login' ? 'on' : ''} onClick={() => { setTab('login'); setDone(null); }}>
                {t.login}
              </button>
              <button role="tab" aria-selected={tab === 'signup'} className={tab === 'signup' ? 'on' : ''} onClick={() => { setTab('signup'); setDone(null); }}>
                {t.signup}
              </button>
            </div>

            {done ? (
              <div className="auth__done" role="status">
                <Icon name="check" size={22} />
                <p>{done}</p>
                <button className="link-btn" onClick={() => setDone(null)}>
                  Back
                </button>
              </div>
            ) : (
              <form className="auth__form" onSubmit={submit}>
                <div className="auth__social">
                  <button type="button" className="btn btn--ghost" onClick={() => setDone('Google sign-in will be available when accounts open.')}>
                    <GoogleMark /> Continue with Google
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => setDone('LinkedIn sign-in will be available when accounts open.')}>
                    <LinkedInMark /> Continue with LinkedIn
                  </button>
                </div>
                <div className="auth__or">
                  <span>or with email</span>
                </div>

                {tab === 'signup' && (
                  <>
                    <div className="seg" role="radiogroup" aria-label="I want to">
                      <button type="button" role="radio" aria-checked={intent === 'hire'} className={intent === 'hire' ? 'on' : ''} onClick={() => setIntent('hire')}>
                        Hire providers
                      </button>
                      <button type="button" role="radio" aria-checked={intent === 'offer'} className={intent === 'offer' ? 'on' : ''} onClick={() => setIntent('offer')}>
                        Offer services
                      </button>
                    </div>
                    <div className="auth__row">
                      <label className="field">
                        <span>Full name</span>
                        <input id="auth-name" required value={name} onChange={e => setName(e.target.value)} autoComplete="name" />
                      </label>
                      <label className="field">
                        <span>Company</span>
                        <input id="auth-company" value={company} onChange={e => setCompany(e.target.value)} autoComplete="organization" />
                      </label>
                    </div>
                  </>
                )}
                <label className="field">
                  <span>Work email</span>
                  <input id="auth-email" type="email" required value={mail} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" />
                </label>
                <label className="field">
                  <span className="auth__pw">
                    Password
                    {tab === 'login' && (
                      <button type="button" className="link-btn" onClick={() => setDone('Password reset will be available when accounts open.')}>
                        Forgot password?
                      </button>
                    )}
                  </span>
                  <input type="password" required minLength={8} autoComplete={tab === 'login' ? 'current-password' : 'new-password'} />
                </label>
                <button className="btn btn--primary btn--lg auth__submit" type="submit">
                  {tab === 'login' ? t.login : t.signup}
                </button>
                <p className="auth__fine">By continuing you agree to the SourcX Terms and Privacy Policy.</p>
              </form>
            )}
          </div>
        </Tilt3D>
      </div>
    </section>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

function LinkedInMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path fill="#fff" d="M7.1 9.6h2.5V18H7.1zM8.4 5.8a1.4 1.4 0 1 1 0 2.9 1.4 1.4 0 0 1 0-2.9zM11.3 9.6h2.4v1.1c.4-.7 1.2-1.3 2.5-1.3 2.6 0 3 1.7 3 3.9V18h-2.5v-4.1c0-1 0-2.2-1.4-2.2s-1.6 1.1-1.6 2.2V18h-2.4z" />
    </svg>
  );
}
