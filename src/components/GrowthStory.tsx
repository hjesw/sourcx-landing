'use client';

import { useEffect, useRef, useState } from 'react';
import { useSettings } from './Providers';
import dynamic from 'next/dynamic';

const LightRays = dynamic(() => import('./reactbits/LightRays'), { ssr: false });

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* World map, in units (1000 units = full width on desktop). Top-down view, as in the reference reel:
   light land panels, a dark road that runs right, curves and heads straight down, crosses a bridge and
   ends at the business plaza. */
const ROAD_W = 92;
const ROAD = 'M -80 300 H 380 A 120 120 0 0 1 500 420 V 2430';
const WATER = { y: 1150, h: 410 };
const BIZ = { x: 500, y: 2560, f: 150 };
const WORLD_H = 2900;
const PANELS: [number, number, number, number][] = [
  [10, -400, 980, 630],
  [10, 360, 430, 380],
  [560, 244, 430, 496],
  [10, 754, 430, 382],
  [560, 754, 430, 382],
  [10, 1574, 430, 480],
  [560, 1574, 430, 480],
  [10, 2068, 980, 900],
];
const PYLONS = [1252, 1458];
const FLOORS = 24;

// Two-tone uppercase blocks beside the road, like the reel's milestone text.
const BLOCKS = [
  { x: 60, y: 40, w: 620, dark: 'ONE AGENT.', accent: 'EVERY RIGHT PARTNER.', note: 'Scroll to follow a SourcX agent from your brief to your business.', size: 54, eyebrow: 'How SourcX works' },
  { x: 50, y: 400, w: 370, dark: 'FORGET GOOGLE', accent: 'FATIGUE', note: 'Ditch the search. Discover service providers with a simple prompt.', size: 44 },
  { x: 590, y: 470, w: 340, dark: 'AI', accent: 'MATCHMAKING', note: 'Top-rated providers, tailored to your project.', size: 44 },
  { x: 50, y: 800, w: 370, dark: 'VETTED &', accent: 'VERIFIED', note: 'We check 20+ parameters so you don’t have to.', size: 44 },
  { x: 590, y: 860, w: 340, dark: 'ACROSS 6+', accent: 'CATEGORIES', note: 'Marketing, IT, software, HR, finance and design in one place.', size: 44 },
  { x: 50, y: 1620, w: 370, dark: 'EFFORTLESS', accent: 'COLLABORATION', note: 'Chat, compare and approve providers in one place.', size: 44 },
  { x: 590, y: 1690, w: 340, dark: 'ONBOARD', accent: 'WITH EASE', note: 'RFIs, contracts and documents in one flow. Half the time.', size: 44 },
];

const METRICS = [
  { label: 'Revenue growth', to: 186, pre: '+', suf: '%', dec: 0, side: 'l', y: 0.26 },
  { label: 'New clients won', to: 1240, pre: '', suf: '', dec: 0, side: 'r', y: 0.34 },
  { label: 'Deals closed', to: 312, pre: '', suf: '', dec: 0, side: 'l', y: 0.56 },
  { label: 'Sales pipeline', to: 4.8, pre: '$', suf: 'M', dec: 1, side: 'r', y: 0.64 },
];
const ORBIT = ['+12%', '+$48K', '+38 leads', '+9.4%', '+$120K', '+21%', '+64 deals', '+$2.1M'];

/**
 * Pinned scroll story (reel 2, vertical road section): a top-down map, the camera follows an AI agent
 * in a glass bubble along the road and across the bridge to your business. The bubble pops on contact,
 * the camera tilts into 3D and the business rises into a glass tower while sales numbers circle it.
 */
export default function GrowthStory() {
  const { motionOK } = useSettings();
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<SVGPathElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const agentRef = useRef<HTMLDivElement>(null);
  const waterRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const salesRef = useRef<HTMLDivElement>(null);
  const towerRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const numRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const orbitRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const blockRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [finale, setFinale] = useState(false);
  const popped = useRef(false);

  useEffect(() => {
    const section = ref.current!;
    const stage = stageRef.current!;
    const world = worldRef.current!;
    const road = roadRef.current!;
    const L = road.getTotalLength();
    trailRef.current!.style.strokeDasharray = `${L}`;
    let W = 0;
    let H = 0;
    let s = 1;
    const measure = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      s = W >= 900 ? W / 1000 : W / 900;
      world.style.setProperty('--s', String(s));
      world.style.width = `${1000 * s}px`;
      world.style.height = `${WORLD_H * s}px`;
    };
    measure();

    let raf = 0;
    let last = -1;
    let finaleOn = false;
    const t0 = performance.now();

    // ── Flowing water: a small wave-equation simulation, drawn into a low-res canvas and scaled up ──
    const wc = waterRef.current!;
    const wctx = wc.getContext('2d')!;
    const GW = W < 700 ? 120 : 200;
    const GH = Math.round((GW * WATER.h) / 1000);
    wc.width = GW;
    wc.height = GH;
    let cur = new Float32Array(GW * GH);
    let prev = new Float32Array(GW * GH);
    const wimg = wctx.createImageData(GW, GH);
    const drop = (gx: number, gy: number, str: number, rad = 2) => {
      const cx = Math.round(gx);
      const cy = Math.round(gy);
      for (let dy = -rad; dy <= rad; dy++)
        for (let dx = -rad; dx <= rad; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 1 || y < 1 || x >= GW - 1 || y >= GH - 1) continue;
          const d = Math.hypot(dx, dy);
          if (d <= rad) cur[y * GW + x] += str * (1 - d / (rad + 1));
        }
    };
    const onWater = (e: PointerEvent) => {
      const r = wc.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      drop(((e.clientX - r.left) / r.width) * GW, ((e.clientY - r.top) / r.height) * GH, 2.2, 3);
    };
    window.addEventListener('pointermove', onWater, { passive: true });
    let lastDrop = 0;
    const stepWater = (tms: number) => {
      if (motionOK && tms - lastDrop > 260) {
        lastDrop = tms;
        drop(1 + Math.random() * (GW - 2), 1 + Math.random() * (GH - 2), 1.2, 2);
      }
      for (let y = 1; y < GH - 1; y++) {
        for (let x = 1; x < GW - 1; x++) {
          const i = y * GW + x;
          const n = (cur[i - 1] + cur[i + 1] + cur[i - GW] + cur[i + GW]) / 2 - prev[i];
          prev[i] = n * 0.984;
        }
      }
      const tmp = cur;
      cur = prev;
      prev = tmp;
      const t = tms / 1000;
      const d = wimg.data;
      for (let y = 0; y < GH; y++) {
        for (let x = 0; x < GW; x++) {
          const i = y * GW + x;
          const lx = x > 0 && x < GW - 1 ? cur[i - 1] - cur[i + 1] : 0;
          const ly = y > 0 && y < GH - 1 ? cur[i - GW] - cur[i + GW] : 0;
          const shade = lx * 0.7 + ly * 1.1;
          // the current: slow bands drifting downstream (left to right)
          const flow = Math.sin(x * 0.11 - t * 1.4 + Math.sin(y * 0.27 + t * 0.6) * 1.6) * Math.sin(y * 0.21 + x * 0.025 - t * 0.8);
          const u = x / GW;
          let r = 20 + u * 52 + flow * 9;
          let g = 44 + u * 2 + flow * 11;
          let b = 108 + u * 16 + flow * 16;
          const light = shade * 85;
          r += light;
          g += light;
          b += light * 1.1;
          if (shade > 0.55) {
            r += 70;
            g += 80;
            b += 90;
          }
          const o = i * 4;
          d[o] = r;
          d[o + 1] = g;
          d[o + 2] = b;
          d[o + 3] = 255;
        }
      }
      wctx.putImageData(wimg, 0, 0);
    };

    // ── Bubble pop: membrane fragments, droplets and a flash, played in real time on a screen canvas ──
    const fx = fxRef.current!;
    const fctx = fx.getContext('2d')!;
    let fxRaf = 0;
    const burst = (x: number, y: number, r: number) => {
      if (!motionOK) return;
      cancelAnimationFrame(fxRaf);
      const fd = Math.min(2, devicePixelRatio || 1);
      fx.width = W * fd;
      fx.height = H * fd;
      fctx.setTransform(fd, 0, 0, fd, 0, 0);
      const frags = Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
        return { a, v: 1.6 + Math.random() * 2.4, span: 0.28 + Math.random() * 0.22, rot: (Math.random() - 0.5) * 3, hue: (i * 40) % 360 };
      });
      const drops = Array.from({ length: 46 }, () => {
        const a = Math.random() * Math.PI * 2;
        const v = 2 + Math.random() * 6;
        return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, s: 1.2 + Math.random() * 2.6 };
      });
      const start = performance.now();
      const DUR = 900;
      const tick = (now: number) => {
        const e = now - start;
        const k = Math.min(1, e / DUR);
        fctx.clearRect(0, 0, W, H);
        // flash
        const fk = Math.min(1, e / 260);
        if (fk < 1) {
          const g = fctx.createRadialGradient(x, y, 0, x, y, r * (1.2 + fk * 2.4));
          g.addColorStop(0, `rgba(255,255,255,${0.75 * (1 - fk)})`);
          g.addColorStop(1, 'rgba(160,190,255,0)');
          fctx.fillStyle = g;
          fctx.beginPath();
          fctx.arc(x, y, r * (1.2 + fk * 2.4), 0, Math.PI * 2);
          fctx.fill();
        }
        // shock ring
        const rk = Math.min(1, e / 520);
        fctx.lineWidth = 3 * (1 - rk) + 0.5;
        fctx.strokeStyle = `rgba(205,222,255,${1 - rk})`;
        fctx.beginPath();
        fctx.arc(x, y, r * (1 + rk * 2.6), 0, Math.PI * 2);
        fctx.stroke();
        // torn membrane: iridescent arcs that fly out, curl and fade
        const mk = Math.min(1, e / 640);
        frags.forEach(f => {
          const dist = r * (1 + mk * f.v * 1.6);
          const cx = x + Math.cos(f.a) * (dist - r);
          const cy = y + Math.sin(f.a) * (dist - r) + mk * mk * 24;
          const span = f.span * (1 - mk * 0.7);
          const rot = f.rot * mk;
          fctx.strokeStyle = `hsla(${(f.hue + mk * 160) % 360}, 95%, 72%, ${1 - mk})`;
          fctx.lineWidth = 3.4 * (1 - mk) + 0.6;
          fctx.beginPath();
          fctx.arc(cx, cy, r * (1 - mk * 0.4), f.a - span / 2 + rot, f.a + span / 2 + rot);
          fctx.stroke();
        });
        // droplets with gravity
        drops.forEach(d => {
          d.vy += 0.22;
          d.vx *= 0.985;
          d.x += d.vx;
          d.y += d.vy;
          fctx.fillStyle = `rgba(225,236,255,${1 - k})`;
          fctx.beginPath();
          fctx.arc(d.x, d.y, d.s * (1 - k * 0.5), 0, Math.PI * 2);
          fctx.fill();
        });
        if (k < 1) fxRaf = requestAnimationFrame(tick);
        else fctx.clearRect(0, 0, W, H);
      };
      fxRaf = requestAnimationFrame(tick);
    };

    // Only animate while the story is on screen.
    let onScreen = false;
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen && !raf) raf = requestAnimationFrame(render);
    });
    io.observe(section);
    let camYNow = 0;

    const render = () => {
      raf = onScreen ? requestAnimationFrame(render) : 0;
      if (!raf) return;
      const r = section.getBoundingClientRect();
      // water runs whenever it is in view
      const wTop = (WATER.y - camYNow) * s;
      if (wTop < H && wTop + WATER.h * s > 0 && !(finaleOn)) stepWater(performance.now() - t0);
      const total = r.height - H;
      const p = clamp(-r.top / Math.max(1, total));
      const now = performance.now() - t0;
      if (Math.abs(p - last) < 0.00005 && !(p > 0.74)) return; // idle unless the finale is animating
      last = p;

      const viewW = W / s;
      const viewH = H / s;

      // A: the map starts tilted and flattens into a top-down view
      const flat = easeOut(range(p, 0, 0.06));
      // B: travel along the road
      const u = range(p, 0.04, 0.74);
      const pt = road.getPointAtLength(u * L);
      const ahead = road.getPointAtLength(Math.min(L, u * L + 4));
      const dirX = ahead.x - pt.x;
      const dirY = ahead.y - pt.y;
      // C: pop  D: finale
      const pop = range(p, 0.74, 0.8);
      const fin = easeInOut(range(p, 0.79, 0.95));
      const grow = easeOut(range(p, 0.81, 0.99));

      // Camera follows the agent, then settles on the building.
      const followX = clamp(pt.x - viewW / 2, 0, Math.max(0, 1000 - viewW));
      const followY = clamp(pt.y - viewH * 0.44, 0, WORLD_H - viewH);
      const bizCamY = BIZ.y - viewH * 0.7;
      const bizCamX = BIZ.x - viewW / 2;
      const camX = lerp(followX, bizCamX, fin);
      const camY = lerp(followY, bizCamY, fin);
      camYNow = camY;
      const tilt = lerp(42 * (1 - flat), 58, fin);
      const zoom = lerp(1, W < 700 ? 1.05 : 1.12, fin);
      world.style.transformOrigin = `${BIZ.x * s}px ${BIZ.y * s}px`;
      if (fin === 0) world.style.transformOrigin = `${(camX + viewW / 2) * s}px ${(camY + viewH * 0.2) * s}px`;
      world.style.transform = `translate3d(${-camX * s}px, ${-camY * s}px, 0) rotateX(${tilt}deg) scale(${zoom})`;
      world.style.setProperty('--fin', String(fin));
      stage.style.setProperty('--fin', String(fin));

      // Road lights up behind the agent.
      trailRef.current!.style.strokeDashoffset = String(L * (1 - u));

      // Agent bubble
      const a = agentRef.current!;
      const bob = motionOK ? Math.sin(now / 420) * 3 : 0;
      const appear = range(p, 0.005, 0.05);
      const sw = range(pop, 0, 0.35);
      const swell = 1 + 0.14 * sw + 0.05 * Math.sin(sw * Math.PI * 6) * sw;
      const gone = popped.current;
      // Pop: fires once when the bubble touches the business, then plays in real time.
      if (pop > 0.35 && !popped.current) {
        popped.current = true;
        const ar = a.getBoundingClientRect();
        const sr = stage.getBoundingClientRect();
        burst(ar.left + ar.width / 2 - sr.left, ar.top + ar.height / 2 - sr.top, ar.width / 2);
      } else if (pop <= 0.3 && popped.current) {
        popped.current = false;
      }
      a.style.transform = `translate3d(${pt.x * s}px, ${(pt.y + bob) * s}px, 0) translate(-50%, -50%) scale(${(0.6 + 0.4 * appear) * swell})`;
      a.style.opacity = gone ? '0' : String(appear);
      const look = Math.atan2(dirY, dirX);
      a.style.setProperty('--lx', `${Math.cos(look) * 5}px`);
      a.style.setProperty('--ly', `${Math.sin(look) * 5}px`);

      // Pop: ring + droplets
      // Tower rises
      const maxH = Math.min(480, (H * 0.4) / s);
      const fh = (maxH / FLOORS) * s; // floor height in px
      const floors = grow * FLOORS; // floors built so far (the newest one is still settling)
      const h = Math.max(1, floors) * fh;
      const tw = towerRef.current!;
      tw.style.setProperty('--fh', `${fh}px`);
      tw.style.setProperty('--floors', floors.toFixed(3));
      tw.style.setProperty('--h', `${h}px`);
      tw.style.setProperty('--h2', `${(10 + grow * maxH * 0.42) * s}px`);
      tw.style.setProperty('--h3', `${(10 + grow * maxH * 0.6) * s}px`);
      tw.style.setProperty('--lit', String(grow));
      tw.style.setProperty('--spin', `${fin * (motionOK ? now / 90 : 0) + fin * 25}deg`);
      tw.style.setProperty('--tilt', `${tilt}deg`);
      const built = Math.floor(floors + 0.001);
      const sales = salesRef.current!;
      sales.style.opacity = String(range(p, 0.82, 0.85));
      (sales.children[1] as HTMLElement).textContent = `$${(built * 0.2).toFixed(1)}M`;
      (sales.children[2] as HTMLElement).textContent = `${built} of ${FLOORS} floors`;
      tw.classList.toggle('is-live', pop > 0.5);

      // Text blocks reveal as the camera passes them.
      BLOCKS.forEach((b, i) => {
        const el = blockRefs.current[i];
        if (!el) return;
        const rel = (b.y - camY) / viewH; // 0 = top of view, 1 = bottom
        const k = clamp((1.05 - rel) / 0.35) * (1 - fin);
        el.style.opacity = String(k);
        el.style.transform = `translateY(${(1 - k) * 40}px)`;
      });

      // HUD (metrics and orbiting numbers) in screen space around the tower.
      const hud = hudRef.current!;
      hud.style.opacity = String(range(p, 0.84, 0.9));
      METRICS.forEach((m, i) => {
        const k = range(p, 0.84 + i * 0.025, 0.97 + i * 0.008);
        const c = cardRefs.current[i];
        if (c) {
          c.style.opacity = String(easeOut(range(p, 0.84 + i * 0.025, 0.88 + i * 0.025)));
          c.style.transform = `translateY(${(1 - easeOut(range(p, 0.84 + i * 0.025, 0.9 + i * 0.025))) * 24}px)`;
        }
        const n = numRefs.current[i];
        if (n) n.textContent = `${m.pre}${(m.to * easeOut(k)).toLocaleString('en-US', { minimumFractionDigits: m.dec, maximumFractionDigits: m.dec })}${m.suf}`;
      });
      const ocx = W / 2;
      const baseY = H * 0.7;
      const ospin = now / 5200 + p * 9;
      ORBIT.forEach((_, i) => {
        const el = orbitRefs.current[i];
        if (!el) return;
        const ang = ospin + (i / ORBIT.length) * Math.PI * 2;
        const lvl = (i % 4) / 4;
        const rx = Math.min(W * 0.36, 340);
        const y = baseY - (0.18 + lvl * 0.55) * h - Math.sin(ang) * 26;
        const depth = (Math.sin(ang) + 1) / 2; // 1 = in front
        el.style.transform = `translate3d(${ocx + Math.cos(ang) * rx}px, ${y}px, 0) translate(-50%, -50%) scale(${0.8 + depth * 0.3})`;
        el.style.opacity = String((0.25 + depth * 0.75) * range(grow, 0.15 + lvl * 0.3, 0.3 + lvl * 0.3));
        el.style.zIndex = depth > 0.5 ? '3' : '1';
      });

      barRef.current!.style.transform = `scaleY(${p})`;

      if (p > 0.72 !== finaleOn) {
        finaleOn = p > 0.72;
        setFinale(finaleOn);
      }
    };
    const onResize = () => {
      measure();
      last = -1;
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(fxRaf);
      io.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onWater);
    };
  }, [motionOK]);

  return (
    <section className="road" id="story" ref={ref} aria-label="How SourcX connects your business to the right partners">
      <div className="road__stage" ref={stageRef}>
        <div className="road__sky" aria-hidden>
          {finale && (
            <LightRays
              raysOrigin="top-center"
              raysColor="#c9a6ff"
              raysSpeed={0.6}
              lightSpread={0.9}
              rayLength={2.4}
              intensity={0.9}
              glow={0.5}
              haze={0.3}
              saturation={1.1}
              maxDevicePixelRatio={0.6}
            />
          )}
        </div>

        <div className="road__world" ref={worldRef}>
          <svg className="road__map" viewBox={`0 0 1000 ${WORLD_H}`} preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="rd-trail" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#7d9bff" />
                <stop offset="0.5" stopColor="#a98be6" />
                <stop offset="1" stopColor="#ff7cc8" />
              </linearGradient>
              <linearGradient id="rd-water" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#17306b" />
                <stop offset="0.6" stopColor="#2a3f86" />
                <stop offset="1" stopColor="#4a2f78" />
              </linearGradient>
              <pattern id="rd-waves" width="60" height="22" patternUnits="userSpaceOnUse">
                <path d="M0 11 Q15 4 30 11 T60 11" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="1.4" />
              </pattern>
              <radialGradient id="rd-plaza" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#2a2550" />
                <stop offset="1" stopColor="#0b0d17" />
              </radialGradient>
            </defs>
            <rect x="-200" y="-500" width="1400" height={WORLD_H + 800} fill="#05060b" />
            {PANELS.map(([x, y, w, h], i) => (
              <rect key={i} className="road__land" x={x} y={y} width={w} height={h} rx="26" />
            ))}
            {/* water under the bridge */}
            <rect x="-200" y={WATER.y} width="1400" height={WATER.h} fill="url(#rd-water)" />
            <rect x="-200" y={WATER.y} width="1400" height={WATER.h} fill="url(#rd-waves)" />
          </svg>
          {/* Flowing water with cursor ripples (canvas simulation) */}
          <canvas ref={waterRef} className="road__water" style={{ top: `calc(${WATER.y} * var(--s) * 1px)`, height: `calc(${WATER.h} * var(--s) * 1px)` }} />
          <svg className="road__map road__map--top" viewBox={`0 0 1000 ${WORLD_H}`} preserveAspectRatio="none" aria-hidden>
            {/* plaza around the business */}
            <circle cx={BIZ.x} cy={BIZ.y} r="190" fill="url(#rd-plaza)" />
            <circle cx={BIZ.x} cy={BIZ.y} r="190" fill="none" stroke="rgba(157,134,214,.35)" strokeWidth="1.5" strokeDasharray="3 9" />
            {/* the road */}
            <path ref={roadRef} d={ROAD} fill="none" stroke="#0b0d17" strokeWidth={ROAD_W} strokeLinejoin="round" />
            <path d={ROAD} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth={ROAD_W - 6} />
            <path d={ROAD} fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2" strokeDasharray="22 26" />
            {/* bridge deck: railings, pylons and cables over the water */}
            <g className="road__bridge">
              <rect x={500 - ROAD_W / 2 - 8} y={WATER.y - 20} width="8" height={WATER.h + 40} fill="#cfd5ea" />
              <rect x={500 + ROAD_W / 2} y={WATER.y - 20} width="8" height={WATER.h + 40} fill="#cfd5ea" />
              {PYLONS.map(py => (
                <g key={py}>
                  {[-1, 1].map(side => {
                    const px = 500 + side * (ROAD_W / 2 + 22);
                    return (
                      <g key={side}>
                        {[-90, -60, -30, 30, 60, 90].map(d => (
                          <line key={d} x1={px} y1={py} x2={500 + side * (ROAD_W / 2 + 2)} y2={py + d} stroke="rgba(230,234,250,.55)" strokeWidth="1.3" />
                        ))}
                        <rect x={px - 9} y={py - 9} width="18" height="18" rx="4" fill="#e8ebf7" />
                      </g>
                    );
                  })}
                </g>
              ))}
            </g>
            {/* glowing trail behind the agent */}
            <path ref={trailRef} d={ROAD} fill="none" stroke="url(#rd-trail)" strokeWidth="5" strokeLinecap="round" className="road__trail" />
            {/* building footprint before it grows */}
            <rect x={BIZ.x - BIZ.f / 2 - 14} y={BIZ.y - BIZ.f / 2 - 14} width={BIZ.f + 28} height={BIZ.f + 28} rx="14" fill="none" stroke="rgba(157,134,214,.5)" strokeWidth="1.5" />
          </svg>

          {BLOCKS.map((b, i) => (
            <div
              key={i}
              className={`road__block${i === 0 ? ' road__block--lead' : ''}`}
              ref={el => {
                blockRefs.current[i] = el;
              }}
              style={{ ['--x' as string]: b.x, ['--y' as string]: b.y, ['--w' as string]: b.w, ['--fs' as string]: b.size }}
            >
              {b.eyebrow && <p className="road__eyebrow">{b.eyebrow}</p>}
              <h3>
                <span>{b.dark}</span>
                <span className="road__accent">{b.accent}</span>
              </h3>
              <p className="road__note">{b.note}</p>
            </div>
          ))}

          {/* The business: a 3D tower that grows out of the plaza */}
          <div className="tower" ref={towerRef} style={{ ['--x' as string]: BIZ.x, ['--y' as string]: BIZ.y, ['--f' as string]: BIZ.f }}>
            <div className="tower__glow" />
            <div className="tower__wing tower__wing--l">
              <div className="tf tf--roof" />
              <div className="tf tf--s" />
              <div className="tf tf--e" />
              <div className="tf tf--w" />
            </div>
            <div className="tower__wing tower__wing--r">
              <div className="tf tf--roof" />
              <div className="tf tf--s" />
              <div className="tf tf--e" />
              <div className="tf tf--w" />
            </div>
            <div className="tower__main">
              {Array.from({ length: FLOORS }, (_, i) => (
                <div key={i} className="floor" style={{ ['--i' as string]: i }}>
                  <div className="tf tf--s" />
                  <div className="tf tf--n" />
                  <div className="tf tf--e" />
                  <div className="tf tf--w" />
                </div>
              ))}
              <div className="tf tf--roof tower__roof">
                <span className="tower__beacon" />
              </div>
            </div>
            <div className="tower__sales" ref={salesRef}>
              <span className="tower__sales-l">Sales</span>
              <span className="tower__sales-n">$0.0M</span>
              <span className="tower__sales-f">Floor 0</span>
            </div>
            <span className="tower__label">YOUR BUSINESS</span>
          </div>

          <div className="agent2" ref={agentRef} aria-hidden>
            <span className="agent2__shadow" />
            <span className="agent2__bubble">
              <span className="agent2__core">
                <span className="agent2__visor">
                  <i />
                  <i />
                </span>
              </span>
            </span>
          </div>
        </div>

        <canvas className="road__fx" ref={fxRef} aria-hidden />

        <div className="road__hud" ref={hudRef} aria-hidden={!finale}>
          <div className="road__headline">
            <p className="road__eyebrow">The right partner, connected</p>
            <h3>
              And your business <span className="road__accent">starts to grow.</span>
            </h3>
          </div>
          {METRICS.map((m, i) => (
            <div
              key={m.label}
              className={`road__metric road__metric--${m.side}`}
              style={{ top: `${m.y * 100}%` }}
              ref={el => {
                cardRefs.current[i] = el;
              }}
            >
              <span
                className="road__metric-n"
                ref={el => {
                  numRefs.current[i] = el;
                }}
              >
                0
              </span>
              <span className="road__metric-l">{m.label}</span>
            </div>
          ))}
          {ORBIT.map((o, i) => (
            <span
              key={o}
              className="road__orbit"
              ref={el => {
                orbitRefs.current[i] = el;
              }}
            >
              {o}
            </span>
          ))}
          <p className="road__fine">Figures are illustrative.</p>
        </div>

        <div className="road__progress" aria-hidden>
          <div ref={barRef} />
        </div>
      </div>
    </section>
  );
}
