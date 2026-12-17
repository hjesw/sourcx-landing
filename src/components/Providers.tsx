'use client';

import Lenis from 'lenis';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DICTS, type Lang } from '@/lib/i18n';

export type Settings = {
  theme: 'dark' | 'light' | 'system';
  lang: Lang;
  textSize: 'sm' | 'md' | 'lg';
  smoothScroll: boolean;
  reduceMotion: boolean;
  intro: boolean;
  notifyEmail: boolean;
  notifyPush: boolean;
  notifyProduct: boolean;
  notifyDigest: 'off' | 'daily' | 'weekly';
  analytics: boolean;
  name: string;
  email: string;
  company: string;
  role: string;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  lang: 'en',
  textSize: 'md',
  smoothScroll: true,
  reduceMotion: false,
  intro: true,
  notifyEmail: true,
  notifyPush: false,
  notifyProduct: true,
  notifyDigest: 'weekly',
  analytics: false,
  name: '',
  email: '',
  company: '',
  role: '',
};

const KEY = 'sourcx:settings:v1';

type Ctx = {
  settings: Settings;
  update: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  reset: () => void;
  t: (typeof DICTS)['en'];
  motionOK: boolean;
  ready: boolean;
  scrollTo: (target: string | number) => void;
  lenis: React.RefObject<Lenis | null>;
};

const SettingsContext = createContext<Ctx | null>(null);

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <Providers>');
  return ctx;
}

export default function Providers({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [systemReduced, setSystemReduced] = useState(false);
  const [systemDark, setSystemDark] = useState(true);
  const [ready, setReady] = useState(false);
  const lenis = useRef<Lenis | null>(null);

  // Load saved settings after hydration (the static HTML always renders the defaults).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setSettings(s => ({ ...s, ...JSON.parse(saved) }));
    } catch {}
    const rm = matchMedia('(prefers-reduced-motion: reduce)');
    const dk = matchMedia('(prefers-color-scheme: dark)');
    setSystemReduced(rm.matches);
    setSystemDark(dk.matches);
    setReady(true);
    const onRm = (e: MediaQueryListEvent) => setSystemReduced(e.matches);
    const onDk = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    rm.addEventListener('change', onRm);
    dk.addEventListener('change', onDk);
    return () => {
      rm.removeEventListener('change', onRm);
      dk.removeEventListener('change', onDk);
    };
  }, []);

  const update = useCallback<Ctx['update']>((key, value) => {
    setSettings(s => {
      const next = { ...s, [key]: value };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem('sourcx:notifications:v1');
    } catch {}
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const motionOK = !settings.reduceMotion && !systemReduced;
  const resolvedTheme = settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;

  // Reflect settings onto <html> so plain CSS can react to them.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.text = settings.textSize;
    root.dataset.motion = motionOK ? 'on' : 'off';
    root.lang = settings.lang;
  }, [resolvedTheme, settings.textSize, settings.lang, motionOK]);

  // Lenis smooth scrolling.
  useEffect(() => {
    if (!settings.smoothScroll || !motionOK) return;
    const l = new Lenis({ duration: 1.15, smoothWheel: true, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.current = l;
    let raf = 0;
    const loop = (time: number) => {
      l.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      l.destroy();
      lenis.current = null;
    };
  }, [settings.smoothScroll, motionOK]);

  const scrollTo = useCallback((target: string | number) => {
    if (lenis.current) {
      lenis.current.scrollTo(target as string, { offset: -72 });
      return;
    }
    if (typeof target === 'number') window.scrollTo({ top: target });
    else document.querySelector(target)?.scrollIntoView();
  }, []);

  const value = useMemo<Ctx>(
    () => ({ settings, update, reset, t: DICTS[settings.lang] ?? DICTS.en, motionOK, ready, scrollTo, lenis }),
    [settings, update, reset, motionOK, ready, scrollTo],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
