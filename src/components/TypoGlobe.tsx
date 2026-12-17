'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { useSettings } from './Providers';

export const HOW_STEPS = [
  { word: 'Prompt', title: 'Describe what you need', text: 'Type your requirement as a simple prompt. No more Googling, directories or referral chains.' },
  { word: 'Match', title: 'Get AI matchmaking', text: 'Our AI recommends top-rated service providers tailored to your scope, budget and timeline.' },
  { word: 'Verify', title: 'Trust the shortlist', text: 'Every provider is vetted and verified on 20+ parameters, so you don’t have to.' },
  { word: 'Collaborate', title: 'Engage in one place', text: 'Chat, share files, compare proposals and get approvals without long email threads.' },
  { word: 'Onboard', title: 'Onboard with ease', text: 'RFIs, contracts and documents in one guided flow, to cut onboarding time in half.' },
];

const TAGS = [
  'Marketing', 'IT services', 'Software', 'HR', 'Recruitment', 'Finance', 'Legal', 'Design', 'Branding', 'Cloud', 'Security',
  'Mobile apps', 'AI teams', 'SEO', 'Payroll', 'Compliance', 'Video', 'UX', 'Data', 'DevOps', 'Content', 'Social',
  'Budget', 'Timeline', 'Reviews', 'Case studies', 'Credentials', 'Ratings', 'Quotes', 'Proposals', 'Approvals', 'Contracts',
  'RFI', 'Kick-off', 'Shortlist', 'Prompts', 'Chat', 'Documents', 'SMBs', 'Pricing', '20+ checks', 'Top-rated',
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Pt = { x: number; y: number; z: number; label: string; step: number };

/**
 * How it works as a typography globe: every word sits on a 3D sphere you can drag to rotate,
 * pinch or use the buttons to zoom (or scroll to zoom once you click the globe), and click a step
 * to bring it to the front and read what happens.
 */
export default function TypoGlobe() {
  const { motionOK } = useSettings();
  const boxRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | HTMLSpanElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const state = useRef({ yaw: 0.3, pitch: -0.25, vyaw: 0, vpitch: 0, zoom: 1, targetZoom: 1, target: null as null | { yaw: number; pitch: number }, dragging: false });

  // Points on a Fibonacci sphere; the five steps are spread evenly around the equator.
  const pts = useRef<Pt[]>([]);
  if (!pts.current.length) {
    const all: Pt[] = [];
    const n = TAGS.length;
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.39996;
      all.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r, label: TAGS[i], step: -1 });
    }
    HOW_STEPS.forEach((s, i) => {
      const th = (i / HOW_STEPS.length) * Math.PI * 2;
      const y = i % 2 ? 0.28 : -0.22;
      const r = Math.sqrt(1 - y * y);
      all.push({ x: Math.sin(th) * r, y, z: Math.cos(th) * r, label: s.word, step: i });
    });
    pts.current = all;
  }

  const focusStep = (i: number) => {
    setActive(i);
    const p = pts.current.find(q => q.step === i)!;
    // rotate so this point faces the viewer (z toward camera)
    const yaw = -Math.atan2(p.x, p.z);
    const pitch = Math.atan2(p.y, Math.hypot(p.x, p.z));
    const s = state.current;
    // take the shortest way round
    let dy = yaw - s.yaw;
    dy = ((dy + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    s.target = { yaw: s.yaw + dy, pitch };
  };

  useEffect(() => {
    const box = boxRef.current!;
    const s = state.current;
    let raf = 0;
    let visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(box);

    const loop = () => {
      raf = visible ? requestAnimationFrame(loop) : 0;
      const W = box.clientWidth;
      const R = Math.min(W, box.clientHeight) * 0.38 * s.zoom;
      if (s.target) {
        s.yaw += (s.target.yaw - s.yaw) * 0.08;
        s.pitch += (s.target.pitch - s.pitch) * 0.08;
        if (Math.abs(s.target.yaw - s.yaw) < 0.002 && Math.abs(s.target.pitch - s.pitch) < 0.002) s.target = null;
      } else if (!s.dragging) {
        s.yaw += s.vyaw;
        s.pitch = clamp(s.pitch + s.vpitch, -1.2, 1.2);
        s.vyaw *= 0.95;
        s.vpitch *= 0.95;
        if (motionOK && Math.abs(s.vyaw) < 0.0015) s.yaw += 0.0018; // idle spin
      }
      s.zoom += (s.targetZoom - s.zoom) * 0.12;
      const cy = Math.cos(s.yaw);
      const sy = Math.sin(s.yaw);
      const cp = Math.cos(s.pitch);
      const sp = Math.sin(s.pitch);
      pts.current.forEach((p, i) => {
        const el = itemRefs.current[i];
        if (!el) return;
        // yaw around Y, then pitch around X
        const x1 = p.x * cy + p.z * sy;
        const z1 = -p.x * sy + p.z * cy;
        const y2 = p.y * cp - z1 * sp;
        const z2 = p.y * sp + z1 * cp;
        const persp = 1.8 / (2.6 - z2); // z2 in [-1,1], 1 = nearest
        const depth = (z2 + 1) / 2;
        el.style.transform = `translate(-50%, -50%) translate3d(${x1 * R * persp * 1.3}px, ${y2 * R * persp * 1.3}px, 0) scale(${0.55 + persp * 0.55})`;
        el.style.opacity = String(0.18 + depth * 0.82);
        el.style.zIndex = String(Math.round(depth * 100));
        el.style.filter = depth < 0.35 ? `blur(${(0.35 - depth) * 4}px)` : 'none';
      });
    };

    // Drag to rotate, pinch to zoom.
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      s.dragging = true;
      s.target = null;
      lastX = e.clientX;
      lastY = e.clientY;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) s.targetZoom = clamp(s.targetZoom * (d / pinch), 0.6, 1.9);
        pinch = d;
        return;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4 && !box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId);
      lastX = e.clientX;
      lastY = e.clientY;
      s.yaw += dx * 0.006;
      s.pitch = clamp(s.pitch - dy * 0.006, -1.2, 1.2);
      s.vyaw = dx * 0.006;
      s.vpitch = -dy * 0.006;
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = 0;
      if (!pointers.size) s.dragging = false;
    };
    const wheel = (e: WheelEvent) => {
      if (!box.classList.contains('is-focused') && !e.ctrlKey) return;
      e.preventDefault();
      s.targetZoom = clamp(s.targetZoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.6, 1.9);
    };
    box.addEventListener('pointerdown', down);
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    box.addEventListener('wheel', wheel, { passive: false });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerup', up);
      box.removeEventListener('pointercancel', up);
      box.removeEventListener('wheel', wheel);
    };
  }, [motionOK]);

  // Click outside the globe releases scroll-to-zoom.
  useEffect(() => {
    if (!focused) return;
    const off = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setFocused(false);
    };
    window.addEventListener('mousedown', off);
    return () => window.removeEventListener('mousedown', off);
  }, [focused]);

  const zoom = (f: number) => (state.current.targetZoom = clamp(state.current.targetZoom * f, 0.6, 1.9));
  const s = HOW_STEPS[active];

  return (
    <div className="globe">
      <div
        className={`globe__box${focused ? ' is-focused' : ''}`}
        ref={boxRef}
        onClick={() => setFocused(true)}
        {...(focused ? { 'data-lenis-prevent': true } : {})}
        role="group"
        aria-label="Interactive globe of SourcX steps and services"
      >
        <div className="globe__halo" aria-hidden />
        {pts.current.map((p, i) =>
          p.step >= 0 ? (
            <button
              key={p.label}
              className={`globe__word globe__word--step${p.step === active ? ' is-on' : ''}`}
              ref={el => {
                itemRefs.current[i] = el;
              }}
              onClick={e => {
                e.stopPropagation();
                setFocused(true);
                focusStep(p.step);
              }}
            >
              <small>{String(p.step + 1).padStart(2, '0')}</small> {p.label}
            </button>
          ) : (
            <span
              key={p.label}
              className="globe__word"
              ref={el => {
                itemRefs.current[i] = el;
              }}
            >
              {p.label}
            </span>
          )
        )}
        <div className="globe__zoom">
          <button onClick={e => { e.stopPropagation(); zoom(1.15); }} aria-label="Zoom in">+</button>
          <button onClick={e => { e.stopPropagation(); zoom(1 / 1.15); }} aria-label="Zoom out">−</button>
        </div>
        <p className="globe__hint">{focused ? 'Drag to rotate · scroll or pinch to zoom' : 'Drag to rotate · click to zoom with scroll'}</p>
      </div>

      <div className="globe__side">
        <ol className="globe__steps">
          {HOW_STEPS.map((h, i) => (
            <li key={h.word}>
              <button className={i === active ? 'is-on' : ''} onClick={() => focusStep(i)}>
                <span>{String(i + 1).padStart(2, '0')}</span> {h.word}
              </button>
            </li>
          ))}
        </ol>
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            className="globe__card"
            initial={{ opacity: 0, rotateX: -30, y: 20 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: 30, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            <span className="globe__card-n">Step {active + 1} of 5</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
            <button className="link-btn" onClick={() => focusStep((active + 1) % HOW_STEPS.length)}>
              Next step <Icon name="arrowR" size={14} />
            </button>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
