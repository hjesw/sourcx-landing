'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useSettings } from './Providers';

/**
 * 3D wrapper used across the page: the block flips up into place in 3D when it scrolls into view,
 * then tilts toward the pointer on hover.
 */
export default function Tilt3D({
  children,
  className = '',
  max = 9,
  delay = 0,
  enter = true,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  delay?: number;
  enter?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { motionOK } = useSettings();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('is-in');
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    if (!motionOK) return () => io.disconnect();
    const fine = matchMedia('(hover: hover)').matches;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.classList.add('is-hover');
      el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
    };
    const leave = () => {
      el.classList.remove('is-hover');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    };
    if (fine) {
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
    }
    return () => {
      io.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [max, motionOK]);

  return (
    <div ref={ref} className={`t3d${enter ? ' t3d--enter' : ''} ${className}`} style={{ ['--d' as string]: `${delay}s` }}>
      <div className="t3d__in">{children}</div>
    </div>
  );
}

/** Hero depth: content tilts with the pointer and swings back into the distance as you scroll away. */
export function HeroDepth({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { motionOK } = useSettings();
  useEffect(() => {
    const el = ref.current;
    if (!el || !motionOK) return;
    let mx = 0;
    let my = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    const move = (e: PointerEvent) => {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const sc = Math.min(1, Math.max(0, window.scrollY / innerHeight));
      if (sc >= 1) return;
      cx += (mx - cx) * 0.06;
      cy += (my - cy) * 0.06;
      el.style.transform = `translateZ(${-sc * 420}px) rotateX(${sc * 38 - cy * 8}deg) rotateY(${cx * 10}deg) translateY(${-sc * 60}px)`;
      el.style.opacity = String(1 - sc * 1.1);
    };
    window.addEventListener('pointermove', move, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, [motionOK]);
  return (
    <div className="hero__depth" ref={ref}>
      {children}
    </div>
  );
}
