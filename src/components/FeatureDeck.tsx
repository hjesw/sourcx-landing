'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FEATURES, type Feature } from '@/lib/features';
import { useSettings } from './Providers';
import Icon from './Icons';
import SpotlightCard from './reactbits/SpotlightCard';

const CARD_W = 260;
const GAP = 28;
const STEP = CARD_W + GAP;
const ROUNDS = 3;
const ROUND_MS = 820;


type Phase = 'stacked' | 'shuffling' | 'spread';

/**
 * Deck of 3D feature cards.
 * 1. Cards sit in a pile, then riffle-shuffle like a deck being shuffled.
 * 2. They pop out into a horizontal row you can scroll, drag or arrow through (cover-flow 3D tilt).
 * 3. Selecting a card flips open a detail view: what the feature does and how to use it.
 */
export default function FeatureDeck({ trigger = 'view', id }: { trigger?: 'view' | 'mount'; id?: string }) {
  const { motionOK } = useSettings();
  const features = FEATURES;
  const n = features.length;
  const mid = Math.floor((n - 1) / 2); // the pile sits on the middle slot, so cards pop out to both sides
  const [phase, setPhase] = useState<Phase>('stacked');
  const [round, setRound] = useState(0);
  const [order, setOrder] = useState<number[]>(() => features.map((_, i) => n - i));
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [tapping, setTapping] = useState(false);
  const [agentPos, setAgentPos] = useState<{ x: number; y: number } | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(Math.floor((FEATURES.length - 1) / 2));
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tiltRefs = useRef<(HTMLDivElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const started = useRef(false);

  const clearTimers = () => {
    timers.current.forEach(t => window.clearTimeout(t));
    timers.current = [];
  };

  const shuffle = useCallback(() => {
    clearTimers();
    if (!motionOK) {
      setPhase('spread');
      return;
    }
    if (scrollerRef.current) scrollerRef.current.scrollLeft = mid * STEP;
    setSelected(null);
    setPhase('stacked');
    timers.current.push(
      window.setTimeout(() => {
        setPhase('shuffling');
        for (let r = 1; r <= ROUNDS; r++) {
          timers.current.push(
            window.setTimeout(() => {
              setRound(x => x + 1);
              // New random pile order each riffle, so the top card changes like a real shuffle.
              setOrder(() => {
                const z = features.map((_, i) => i + 1);
                for (let i = z.length - 1; i > 0; i--) {
                  const j = Math.floor(Math.random() * (i + 1));
                  [z[i], z[j]] = [z[j], z[i]];
                }
                return z;
              });
            }, (r - 1) * ROUND_MS),
          );
        }
        timers.current.push(window.setTimeout(() => setPhase('spread'), ROUNDS * ROUND_MS + 150));
      }, 350),
    );
  }, [features, motionOK, mid]);

  useEffect(() => {
    if (scrollerRef.current) scrollerRef.current.scrollLeft = mid * STEP;
  }, [mid]);

  // Start the shuffle on mount, or when the deck scrolls into view.
  useEffect(() => {
    if (!motionOK) {
      setPhase('spread');
      return;
    }
    const el = stageRef.current;
    if (!el) return;
    if (trigger === 'mount') {
      started.current = true;
      shuffle();
      return clearTimers;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          shuffle();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimers();
    };
  }, [trigger, shuffle, motionOK]);

  const hoverRef = useRef<number | null>(null);
  // The AI agent hovers above the card it is pointing at (the hovered card, otherwise the centred one).
  const placeAgent = useCallback((i: number) => {
    const stage = stageRef.current;
    const card = cardRefs.current[i];
    if (!stage || !card) return;
    const s = stage.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    setAgentPos({ x: c.left - s.left + c.width / 2, y: c.top - s.top });
  }, []);

  useEffect(() => {
    hoverRef.current = hovered;
    const id = requestAnimationFrame(() => placeAgent(hovered ?? active));
    // re-measure once the card's 3D tilt transition has settled
    const late = window.setTimeout(() => placeAgent(hoverRef.current ?? active), 520);
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(late);
    };
  }, [hovered, active, placeAgent, phase]);

  // Cover-flow: tilt each card in 3D by its distance from the centre of the scroller.
  const applyTilt = useCallback(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const center = sc.scrollLeft + sc.clientWidth / 2;
    let nearest = 0;
    let best = Infinity;
    tiltRefs.current.forEach((el, i) => {
      if (!el) return;
      const slotCenter = sc.clientWidth / 2 + i * STEP;
      const d = (slotCenter - center) / STEP;
      if (Math.abs(d) < best) {
        best = Math.abs(d);
        nearest = i;
      }
      if (phase !== 'spread') {
        el.style.transform = 'rotateX(14deg)';
        el.style.opacity = '1';
        return;
      }
      const ad = Math.min(Math.abs(d), 3);
      const rot = Math.max(-48, Math.min(48, -d * 24));
      el.style.transform = `rotateY(${rot}deg) translateZ(${-ad * 70}px) scale(${1 - ad * 0.05})`;
      el.style.opacity = String(1 - Math.max(0, ad - 1.6) * 0.35);
    });
    setActive(nearest);
    placeAgent(hoverRef.current ?? nearest);
  }, [phase, placeAgent]);

  useEffect(() => {
    applyTilt();
    const sc = scrollerRef.current;
    if (!sc) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(applyTilt);
    };
    sc.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      sc.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [applyTilt]);

  // Vertical wheel scrolls the row horizontally while the pointer is over it.
  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc || phase !== 'spread') return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = sc.scrollWidth - sc.clientWidth;
      const atStart = sc.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = sc.scrollLeft >= max - 1 && e.deltaY > 0;
      if (atStart || atEnd) return; // let the page continue scrolling at the ends
      e.preventDefault();
      sc.scrollLeft += e.deltaY;
    };
    sc.addEventListener('wheel', onWheel, { passive: false });
    return () => sc.removeEventListener('wheel', onWheel);
  }, [phase]);

  // Mouse drag to scroll.
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !scrollerRef.current) return;
    drag.current = { down: true, x: e.clientX, left: scrollerRef.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down || !scrollerRef.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    scrollerRef.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    drag.current.down = false;
  };

  const goTo = (i: number) => {
    const idx = Math.max(0, Math.min(n - 1, i));
    scrollerRef.current?.scrollTo({ left: idx * STEP, behavior: motionOK ? 'smooth' : 'auto' });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (phase !== 'spread') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(active + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(active - 1);
    }
  };

  const open = (i: number) => {
    if (drag.current.moved) return;
    if (phase !== 'spread') return;
    if (i !== active) goTo(i);
    // the agent glides to the card and taps it, then the card opens
    setHovered(i);
    setTapping(true);
    window.setTimeout(() => {
      setTapping(false);
      setSelected(i);
    }, motionOK ? 380 : 0);
  };

  return (
    <div className="deck" id={id} ref={stageRef}>
      <div className="deck__controls">
        <button className="chip" onClick={() => goTo(active - 1)} disabled={phase !== 'spread' || active === 0} aria-label="Previous feature">
          <Icon name="arrowL" size={16} />
        </button>
        <span className="deck__count" aria-live="polite">
          {phase === 'spread' ? `${active + 1} / ${n} · ${features[active].title}` : 'Shuffling…'}
        </span>
        <button className="chip" onClick={() => goTo(active + 1)} disabled={phase !== 'spread' || active === n - 1} aria-label="Next feature">
          <Icon name="arrowR" size={16} />
        </button>
        <button className="chip chip--accent" onClick={shuffle} disabled={phase === 'shuffling'}>
          <Icon name="shuffle" size={15} /> Shuffle again
        </button>
      </div>

      <div
        className={`deck__scroller deck__scroller--${phase}`}
        ref={scrollerRef}
        data-lenis-prevent
        tabIndex={0}
        role="listbox"
        aria-label="SourcX features"
        onKeyDown={onKey}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        style={{ ['--card-w' as string]: `${CARD_W}px`, ['--gap' as string]: `${GAP}px` }}
      >
        {features.map((f, i) => {
          const side = (i + round) % 2 === 0 ? -1 : 1;
          const pileX = (mid - i) * STEP;
          const restRot = (i - n / 2) * 0.8;
          const animate =
            phase === 'spread'
              ? { x: 0, y: 0, rotate: 0, zIndex: n - i }
              : phase === 'shuffling'
                ? {
                    x: [pileX, pileX + side * 150, pileX + side * 150, pileX],
                    y: [-i * 1.5, -24, -24 + i * 2, -i * 1.5],
                    rotate: [restRot, side * 14, side * 8, restRot],
                    zIndex: [order[i], order[i], order[(i + 3) % n], order[(i + 3) % n]],
                  }
                : { x: pileX, y: -i * 1.5, rotate: restRot, zIndex: order[i] };
          const transition =
            phase === 'spread'
              ? { type: 'spring' as const, stiffness: 120, damping: 16, delay: 0.08 * i }
              : phase === 'shuffling'
                ? { duration: ROUND_MS / 1000 - 0.05, times: [0, 0.35, 0.62, 1], ease: 'easeInOut' as const, delay: i * 0.025 }
                : { duration: 0.5 };
          return (
            <div
              className="deck__slot"
              key={f.id}
              role="option"
              aria-selected={active === i}
              onPointerEnter={() => phase === 'spread' && setHovered(i)}
              onPointerLeave={() => setHovered(h => (h === i ? null : h))}
            >
              <motion.div
                className="deck__pos"
                initial={false}
                animate={animate}
                transition={transition}
                onAnimationComplete={() => i === n - 1 && placeAgent(hoverRef.current ?? active)}
              >
                <div className="deck__tilt" ref={el => void (tiltRefs.current[i] = el)}>
                  <div
                    ref={el => void (cardRefs.current[i] = el)}
                    role="button"
                    className={`deck__card ${active === i && phase === 'spread' ? 'is-active' : ''} ${(hovered ?? active) === i && phase === 'spread' ? 'is-pointed' : ''}`}
                    style={{ ['--hue' as string]: f.hue }}
                    onClick={() => open(i)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        open(i);
                      }
                    }}
                    tabIndex={phase === 'spread' ? 0 : -1}
                    aria-label={`${f.title}: ${f.tagline}. Open details`}
                  >
                    <SpotlightCard className="deck__face" spotlightColor="rgba(160, 140, 255, 0.35)">
                      <span className="deck__num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="deck__icon" aria-hidden>
                        <Icon name={f.icon} size={26} />
                      </span>
                      <span className="deck__title">{f.title}</span>
                      <span className="deck__tag">{f.tagline}</span>
                      <span className="deck__more">
                        See how it works <Icon name="arrowR" size={14} />
                      </span>
                    </SpotlightCard>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      {agentPos && (
        <motion.div
          className={`agent ${tapping ? 'is-tapping' : ''}`}
          aria-hidden
          initial={false}
          animate={{ x: agentPos.x, y: agentPos.y }}
          transition={{ type: 'spring', stiffness: 170, damping: 22 }}
        >
          <div className="agent__bob">
            <span className="agent__orb">
              <span className="agent__core" />
              <span className="agent__eye" />
              <span className="agent__eye" />
            </span>
            <span className="agent__beam" />
            <span className="agent__say">
              {phase === 'spread'
                ? tapping
                  ? 'Opening…'
                  : `${features[hovered ?? active].title}: select to see how it works`
                : 'Shuffling the features for you'}
            </span>
          </div>
        </motion.div>
      )}

      <div className="deck__dots" aria-hidden>
        {features.map((f, i) => (
          <button key={f.id} className={`deck__dot ${i === active ? 'on' : ''}`} onClick={() => goTo(i)} tabIndex={-1} />
        ))}
      </div>

      <AnimatePresence>
        {selected !== null && (
          <FeatureDetail
            key="detail"
            feature={features[selected]}
            index={selected}
            total={n}
            onClose={() => setSelected(null)}
            onNav={d => {
              const next = (selected + d + n) % n;
              setSelected(next);
              goTo(next);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export function FeatureDetail({
  feature: f,
  index,
  total,
  onClose,
  onNav,
}: {
  feature: Feature;
  index: number;
  total: number;
  onClose: () => void;
  onNav: (d: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNav(1);
      if (e.key === 'ArrowLeft') onNav(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onNav]);

  return (
    <motion.div
      className="detail"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`detail-${f.id}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      data-lenis-prevent
    >
      <AnimatePresence mode="wait">
        <motion.article
          key={f.id}
          className="detail__card"
          style={{ ['--hue' as string]: f.hue }}
          initial={{ rotateY: -80, scale: 0.8, opacity: 0 }}
          animate={{ rotateY: 0, scale: 1, opacity: 1 }}
          exit={{ rotateY: 80, scale: 0.85, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 20 }}
          onClick={e => e.stopPropagation()}
        >
          <header className="detail__head">
            <span className="detail__icon" aria-hidden>
              <Icon name={f.icon} size={30} />
            </span>
            <div>
              <p className="eyebrow">
                Feature {index + 1} of {total}
              </p>
              <h3 id={`detail-${f.id}`}>{f.title}</h3>
              <p className="detail__tag">{f.tagline}</p>
            </div>
            <button ref={closeRef} className="icon-btn detail__close" onClick={onClose} aria-label="Close">
              <Icon name="x" size={18} />
            </button>
          </header>

          <section>
            <h4>What it does</h4>
            <p>{f.what}</p>
          </section>

          <section>
            <h4>How to use it</h4>
            <ol className="steps">
              {f.steps.map((s, i) => (
                <motion.li
                  key={s}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.09 }}
                >
                  <span className="steps__n">{i + 1}</span>
                  <span>{s}</span>
                </motion.li>
              ))}
            </ol>
          </section>

          <p className="detail__tip">
            <strong>Tip:</strong> {f.tip}
          </p>

          <footer className="detail__nav">
            <button className="chip" onClick={() => onNav(-1)}>
              <Icon name="arrowL" size={14} /> Previous
            </button>
            <button className="chip" onClick={() => onNav(1)}>
              Next <Icon name="arrowR" size={14} />
            </button>
          </footer>
        </motion.article>
      </AnimatePresence>
    </motion.div>
  );
}
