'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FEATURES } from '@/lib/features';
import { useSettings } from './Providers';
import Icon from './Icons';
import { FeatureDetail } from './FeatureDeck';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Feature showcase: the section stays pinned while the five feature cards revolve on a circular
 * 3D path as you scroll. The SourcX agent points at the card in front; its title and copy show on
 * the left. Click the front card (or "See how it works") for what it does and how to use it.
 */
export default function FeatureShowcase() {
  const { motionOK, lenis } = useSettings();
  const ref = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ringRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [tap, setTap] = useState(0);
  const n = FEATURES.length;
  const f = FEATURES[active];

  useEffect(() => {
    let raf = 0;
    let visible = false;
    let shown = 0; // eased ring position, so it glides even on jumpy scroll
    let my = 0;
    let tilt = 0;
    const onMove = (e: PointerEvent) => {
      my = clamp(e.clientY / innerHeight, 0, 1) - 0.5;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    if (ref.current) io.observe(ref.current);
    const loop = () => {
      raf = visible ? requestAnimationFrame(loop) : 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
      const target = clamp(p * n - 0.5, 0, n - 1);
      shown += (target - shown) * (motionOK ? 0.12 : 1);
      const idx = Math.round(shown);
      setActive(a => (a === idx ? a : idx));
      tilt += (my * -8 - tilt) * 0.06;
      if (ringRef.current) ringRef.current.style.transform = `rotateX(${-8 + tilt}deg)`;

      const R = Math.min(innerWidth < 860 ? innerWidth * 0.55 : innerWidth * 0.2, 320);
      FEATURES.forEach((_, i) => {
        const c = cardRefs.current[i];
        if (!c) return;
        const a = ((i - shown) / n) * Math.PI * 2;
        const x = Math.sin(a) * R;
        const z = (Math.cos(a) - 1) * R;
        const depth = (Math.cos(a) + 1) / 2; // 1 = front
        c.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${(a * 180) / Math.PI / 2}deg)`;
        c.style.opacity = String(0.25 + depth * 0.75);
        c.style.zIndex = String(Math.round(depth * 10));
        c.classList.toggle('is-front', i === idx);
      });
    };
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [n, motionOK]);

  const goTo = useCallback(
    (i: number) => {
      const el = ref.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const total = el.offsetHeight - innerHeight;
      const y = top + ((i + 0.5) / n) * total;
      if (lenis.current) lenis.current.scrollTo(y, { duration: 1.1 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    },
    [lenis, n]
  );

  const onCard = (i: number) => {
    if (i !== active) return goTo(i);
    setTap(t => t + 1);
    window.setTimeout(() => setOpen(i), motionOK ? 320 : 0);
  };

  return (
    <section className="show" id="features" ref={ref} style={{ height: `${n * 85 + 100}vh` }} aria-label="SourcX features">
      <div className="show__stage" style={{ ['--hue' as string]: f.hue }}>
        <div className="show__copy">
          <p className="show__eyebrow">
            What SourcX does <span className="show__count">{pad(active + 1)} / {pad(n)}</span>
          </p>
          <div className="show__titlebox">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h2
                key={f.id}
                className="show__title"
                initial={{ opacity: 0, y: 40, rotateX: -35 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, y: -40, rotateX: 35 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                {f.title}
              </motion.h2>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={f.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
              <p className="show__tag">{f.tagline}</p>
              <ul className="show__list">
                {f.steps.map(s => (
                  <li key={s}>
                    <Icon name="check" size={14} />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <button className="btn btn--primary show__cta" onClick={() => setOpen(active)}>
                See how it works <Icon name="arrowR" size={16} />
              </button>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="show__scene">
          <div className="show__ring" ref={ringRef}>
            <div className="show__orbit" aria-hidden />
            {FEATURES.map((c, i) => (
              <button
                key={c.id}
                className="fcard"
                style={{ ['--hue' as string]: c.hue }}
                ref={el => {
                  cardRefs.current[i] = el;
                }}
                onClick={() => onCard(i)}
                aria-label={i === active ? `Open ${c.title}: what it does and how to use it` : `Show ${c.title}`}
              >
                <span className="fcard__n">{pad(i + 1)}</span>
                <span className="fcard__icon" aria-hidden>
                  <Icon name={c.icon} size={30} />
                </span>
                <span className="fcard__title">{c.title}</span>
                <span className="fcard__tag">{c.tagline}</span>
              </button>
            ))}
          </div>

          {/* The AI agent pointing at the card in front */}
          <div className={`pointer${tap % 2 ? ' is-tap-a' : tap ? ' is-tap-b' : ''}`} aria-hidden>
            <span className="pointer__arm" />
            <span className="pointer__tip" />
            <span className="agent2 pointer__bot">
              <span className="agent2__bubble">
                <span className="agent2__core">
                  <span className="agent2__visor">
                    <i />
                    <i />
                  </span>
                </span>
              </span>
            </span>
          </div>
          <span className="show__hint">Click the front card</span>
        </div>

        <nav className="show__ticks" aria-label="Features">
          {FEATURES.map((c, i) => (
            <button key={c.id} className={i === active ? 'is-on' : ''} onClick={() => goTo(i)} aria-label={c.title} aria-current={i === active}>
              <span>{pad(i + 1)}</span>
              <i />
            </button>
          ))}
        </nav>
      </div>

      <AnimatePresence>
        {open !== null && (
          <FeatureDetail
            feature={FEATURES[open]}
            index={open}
            total={n}
            onClose={() => setOpen(null)}
            onNav={d => setOpen(o => (o === null ? o : (o + d + n) % n))}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
