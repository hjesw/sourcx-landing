'use client';

import { useEffect, useRef } from 'react';
import { CATEGORIES } from '@/lib/features';
import Icon from './Icons';
import { useSettings } from './Providers';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * Categories with a matte rise: soft matte tiles lie flat in 3D and rise into place one after
 * another as you scroll, and lift further under the cursor.
 */
export default function MatteRise() {
  const { motionOK } = useSettings();
  const gridRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const grid = gridRef.current!;
    if (!motionOK) {
      cardRefs.current.forEach(c => c?.style.setProperty('--rise', '1'));
      return;
    }
    let raf = 0;
    let visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(grid);
    const loop = () => {
      raf = visible ? requestAnimationFrame(loop) : 0;
      const vh = innerHeight;
      cardRefs.current.forEach((c, i) => {
        if (!c) return;
        const r = c.getBoundingClientRect();
        // 0 while the card's top is near the bottom of the screen, 1 once it reaches 55% of the height
        const k = clamp((vh - r.top - (i % 3) * 40) / (vh * 0.45));
        c.style.setProperty('--rise', k.toFixed(3));
      });
    };
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [motionOK]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    c.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    c.style.setProperty('--tx', `${((e.clientY - r.top) / r.height - 0.5) * -8}deg`);
    c.style.setProperty('--ty', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
  };
  const onLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--tx', '0deg');
    e.currentTarget.style.setProperty('--ty', '0deg');
  };

  return (
    <div className="matte" ref={gridRef}>
      {CATEGORIES.map((c, i) => (
        <div
          key={c.title}
          className="matte__card"
          ref={el => {
            cardRefs.current[i] = el;
          }}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
        >
          <div className="matte__face">
            <span className="matte__icon" aria-hidden>
              <Icon name={c.icon} size={24} />
            </span>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
            <span className="matte__n" aria-hidden>
              {String(i + 1).padStart(2, '0')}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
