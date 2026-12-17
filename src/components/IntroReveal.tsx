'use client';

import { useEffect, useRef, useState } from 'react';
import logo from '@/assets/sourcx-logo.png';
import { useSettings } from './Providers';

// Timeline (ms)
const LOGO_IN = 200; // black screen, then the logo appears small in the centre
const GROW = 850; // the logo enlarges
const SEAMS = 1550; // puzzle seams draw across the logo and the blocks lift apart in 3D
const BREAK = 2250; // the puzzle breaks: blocks fly out toward the camera
const END = 3350;

const COLS = 6;
const ROWS = 6;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t: number) => {
  const k = clamp(t);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};

// Deterministic pseudo-random, so every visit shows the same puzzle.
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Jigsaw edge from (x0,y0) to (x1,y1) walking clockwise; dir 1 bulges out of the piece, -1 in, 0 flat. */
function edge(path: Path2D, x0: number, y0: number, x1: number, y1: number, dir: number) {
  if (dir === 0) {
    path.lineTo(x1, y1);
    return;
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  const nx = dy * dir;
  const ny = -dx * dir;
  const P = (t: number, n: number) => [x0 + dx * t + nx * n, y0 + dy * t + ny * n] as const;
  const a = P(0.36, 0);
  const b1 = P(0.42, 0.02);
  const b2 = P(0.3, 0.24);
  const c = P(0.5, 0.24);
  const d1 = P(0.7, 0.24);
  const d2 = P(0.58, 0.02);
  const e = P(0.64, 0);
  path.lineTo(a[0], a[1]);
  path.bezierCurveTo(b1[0], b1[1], b2[0], b2[1], c[0], c[1]);
  path.bezierCurveTo(d1[0], d1[1], d2[0], d2[1], e[0], e[1]);
  path.lineTo(x1, y1);
}

type Piece = { path: Path2D; cx: number; cy: number; vx: number; vy: number; vz: number; spin: number; tilt: number; delay: number };

/**
 * Opening sequence: black screen → SourcX logo in the centre → the logo enlarges → puzzle seams appear
 * and it lifts apart into jigsaw blocks in 3D → the puzzle breaks and the blocks fly past the camera,
 * revealing the page.
 */
export default function IntroReveal() {
  const { motionOK, settings, ready } = useSettings();
  const [done, setDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const skip = useRef(false);

  useEffect(() => {
    if (!ready) return;
    if (!motionOK || !settings.intro) {
      setDone(true);
      document.documentElement.classList.add('intro-done');
      return;
    }
    window.scrollTo(0, 0);
    const cv = canvasRef.current!;
    const ctx = cv.getContext('2d')!;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.scale(dpr, dpr);
    document.documentElement.classList.add('is-locked');

    const S = Math.round(Math.min(W, H) * (W < 700 ? 0.78 : 0.62));
    const S0 = Math.min(140, S * 0.3);
    const cw = S / COLS;
    const ch = S / ROWS;
    // Shared edges: h(r,c) between rows r-1 and r (positive bulges down), v(r,c) between cols c-1 and c (positive bulges right).
    const h = (r: number, c: number) => (r === 0 || r === ROWS ? 0 : rnd(r * 31 + c * 7) > 0.5 ? 1 : -1);
    const v = (r: number, c: number) => (c === 0 || c === COLS ? 0 : rnd(r * 13 + c * 53 + 5) > 0.5 ? 1 : -1);

    const pieces: Piece[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x0 = c * cw;
        const y0 = r * ch;
        const x1 = x0 + cw;
        const y1 = y0 + ch;
        const p = new Path2D();
        p.moveTo(x0, y0);
        edge(p, x0, y0, x1, y0, -h(r, c));
        edge(p, x1, y0, x1, y1, v(r, c + 1));
        edge(p, x1, y1, x0, y1, h(r + 1, c));
        edge(p, x0, y1, x0, y0, -v(r, c));
        p.closePath();
        const ccx = x0 + cw / 2;
        const ccy = y0 + ch / 2;
        const ox = (ccx - S / 2) / (S / 2);
        const oy = (ccy - S / 2) / (S / 2);
        const i = r * COLS + c;
        pieces.push({
          path: p,
          cx: ccx,
          cy: ccy,
          vx: ox * (0.7 + rnd(i + 1) * 0.8) + (rnd(i + 9) - 0.5) * 0.4,
          vy: oy * (0.7 + rnd(i + 2) * 0.8) + (rnd(i + 19) - 0.5) * 0.4,
          vz: 0.5 + rnd(i + 3) * 1.1,
          spin: (rnd(i + 4) - 0.5) * 2.6,
          tilt: (rnd(i + 5) - 0.5) * 2,
          delay: (Math.hypot(ox, oy) / 1.42) * 0.25 + rnd(i + 6) * 0.12,
        });
      }
    }

    const img = new Image();
    img.src = logo.src;
    const off = document.createElement('canvas');
    off.width = Math.round(S * dpr);
    off.height = Math.round(S * dpr);
    const octx = off.getContext('2d')!;
    let imgReady = false;
    img.onload = () => {
      octx.drawImage(img, 0, 0, off.width, off.height);
      imgReady = true;
    };

    const t0 = performance.now();
    let raf = 0;
    const F = 900; // focal length for the perspective

    const frame = (now: number) => {
      const t = skip.current ? END : now - t0;
      ctx.clearRect(0, 0, W, H);
      const curtain = 1 - ease((t - BREAK - 250) / 750);
      if (rootRef.current) rootRef.current.style.background = `rgba(5,6,11,${curtain})`;

      if (imgReady && t >= LOGO_IN) {
        const kIn = ease((t - LOGO_IN) / 500);
        const kGrow = easeInOut((t - GROW) / 700);
        const scale = (S0 + (S - S0) * kGrow) / S;
        const seam = ease((t - SEAMS) / 450);
        const lift = easeInOut((t - SEAMS - 150) / 550);
        const br = t - BREAK;

        ctx.save();
        ctx.translate(W / 2, H / 2);
        if (seam <= 0) {
          ctx.globalAlpha = kIn;
          ctx.shadowColor = 'rgba(113,84,148,0.6)';
          ctx.shadowBlur = 60 * kGrow;
          ctx.drawImage(off, (-S / 2) * scale, (-S / 2) * scale, S * scale, S * scale);
        } else {
          for (let i = 0; i < pieces.length; i++) {
            const p = pieces[i];
            const k = br > 0 ? clamp((br / 1000 - p.delay) / 0.75) : 0;
            const kk = k * k;
            const gx = (p.cx - S / 2) * (1 + lift * 0.06);
            const gy = (p.cy - S / 2) * (1 + lift * 0.06);
            const z = lift * 30 * (0.5 + rnd(i)) + kk * F * 0.95 * p.vz;
            const persp = F / Math.max(40, F - z);
            const x = (gx * scale + p.vx * kk * W * 0.9) * persp;
            const y = (gy * scale + p.vy * kk * H * 0.9) * persp;
            const rot = p.spin * kk * 2 + lift * p.tilt * 0.04;
            const flip = Math.cos(p.tilt * kk * 3);
            const alpha = kIn * (1 - clamp((k - 0.55) / 0.45));
            if (alpha <= 0.01) continue;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x, y);
            ctx.rotate(rot);
            ctx.scale(scale * persp, scale * persp * flip);
            ctx.translate(-p.cx, -p.cy);
            if (lift > 0) {
              ctx.shadowColor = 'rgba(0,0,0,0.55)';
              ctx.shadowBlur = 18 * lift;
              ctx.shadowOffsetY = 10 * lift;
              ctx.fillStyle = '#4b3d86';
              ctx.fill(p.path);
              ctx.shadowColor = 'transparent';
            }
            ctx.save();
            ctx.clip(p.path);
            ctx.drawImage(off, 0, 0, S, S);
            if (lift > 0) {
              const g = ctx.createLinearGradient(p.cx - cw / 2, p.cy - ch / 2, p.cx + cw / 2, p.cy + ch / 2);
              g.addColorStop(0, `rgba(255,255,255,${0.2 * lift})`);
              g.addColorStop(0.5, 'rgba(255,255,255,0)');
              g.addColorStop(1, `rgba(5,6,30,${0.28 * lift})`);
              ctx.fillStyle = g;
              ctx.fillRect(p.cx - cw, p.cy - ch, cw * 2, ch * 2);
            }
            ctx.restore();
            ctx.lineWidth = 1.4 / (scale * persp);
            ctx.strokeStyle = `rgba(255,255,255,${0.55 * seam})`;
            ctx.stroke(p.path);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      if (t < END) raf = requestAnimationFrame(frame);
      else {
        document.documentElement.classList.remove('is-locked');
        document.documentElement.classList.add('intro-done');
        setDone(true);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('is-locked');
    };
  }, [ready, motionOK, settings.intro]);

  if (done) return null;
  return (
    <div className="intro" ref={rootRef} aria-hidden="true" onClick={() => (skip.current = true)}>
      <canvas ref={canvasRef} className="intro__canvas" />
      <button className="intro__skip" onClick={() => (skip.current = true)} tabIndex={-1}>
        Skip
      </button>
    </div>
  );
}
