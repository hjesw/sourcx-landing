'use client';

import { useState, type ReactNode } from 'react';
import { LANGS, type Lang } from '@/lib/i18n';
import { useSettings, type Settings } from './Providers';

export default function SettingsPanel() {
  const { settings: s, update, reset, t } = useSettings();
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="settings">
      <h2 className="settings__title">{t.settings}</h2>

      <Group title={t.account}>
        <Field label="Full name">
          <input value={s.name} onChange={e => update('name', e.target.value)} placeholder="Your name" autoComplete="name" />
        </Field>
        <Field label="Work email">
          <input type="email" value={s.email} onChange={e => update('email', e.target.value)} placeholder="you@company.com" autoComplete="email" />
        </Field>
        <Field label="Company">
          <input value={s.company} onChange={e => update('company', e.target.value)} placeholder="Company name" autoComplete="organization" />
        </Field>
        <Field label="Role">
          <select value={s.role} onChange={e => update('role', e.target.value)}>
            <option value="">Select your role</option>
            <option>Founder / CEO</option>
            <option>Procurement</option>
            <option>Operations</option>
            <option>Marketing</option>
            <option>HR</option>
            <option>Service provider</option>
            <option>Other</option>
          </select>
        </Field>
        <button
          className="btn btn--primary btn--sm"
          onClick={() => {
            setSaved(true);
            window.setTimeout(() => setSaved(false), 1800);
          }}
        >
          {saved ? 'Saved on this device' : 'Save profile'}
        </button>
      </Group>

      <Group title={t.theme}>
        <Segmented<Settings['theme']>
          value={s.theme}
          onChange={v => update('theme', v)}
          options={[
            { v: 'dark', l: 'Dark' },
            { v: 'light', l: 'Light' },
            { v: 'system', l: 'System' },
          ]}
        />
      </Group>

      <Group title={t.language}>
        <select value={s.lang} onChange={e => update('lang', e.target.value as Lang)} aria-label={t.language}>
          {LANGS.map(l => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </Group>

      <Group title={t.notifications}>
        <Toggle label="Email notifications" checked={s.notifyEmail} onChange={v => update('notifyEmail', v)} />
        <Toggle label="Browser push notifications" checked={s.notifyPush} onChange={v => update('notifyPush', v)} />
        <Toggle label="Product updates & new features" checked={s.notifyProduct} onChange={v => update('notifyProduct', v)} />
        <Field label="Activity digest">
          <Segmented<Settings['notifyDigest']>
            value={s.notifyDigest}
            onChange={v => update('notifyDigest', v)}
            options={[
              { v: 'off', l: 'Off' },
              { v: 'daily', l: 'Daily' },
              { v: 'weekly', l: 'Weekly' },
            ]}
          />
        </Field>
      </Group>

      <Group title={t.accessibility}>
        <Field label="Text size">
          <Segmented<Settings['textSize']>
            value={s.textSize}
            onChange={v => update('textSize', v)}
            options={[
              { v: 'sm', l: 'A−' },
              { v: 'md', l: 'A' },
              { v: 'lg', l: 'A+' },
            ]}
          />
        </Field>
        <Toggle label="Play intro animation" checked={s.intro} onChange={v => update('intro', v)} />
        <Toggle label="Smooth scrolling" checked={s.smoothScroll} onChange={v => update('smoothScroll', v)} />
        <Toggle label="Reduce motion" hint="Turns off the intro, shuffles and background animation." checked={s.reduceMotion} onChange={v => update('reduceMotion', v)} />
      </Group>

      <Group title={t.privacy}>
        <Toggle label="Allow anonymous analytics" checked={s.analytics} onChange={v => update('analytics', v)} />
        <p className="settings__note">Settings are stored only in this browser.</p>
        {confirmReset ? (
          <div className="settings__row">
            <span>Reset all settings?</span>
            <button className="btn btn--danger btn--sm" onClick={() => { reset(); setConfirmReset(false); }}>
              Reset
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(true)}>
            Reset to defaults
          </button>
        )}
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="settings__group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} />
      <i aria-hidden />
    </label>
  );
}

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[] }) {
  return (
    <div className="seg" role="radiogroup">
      {options.map(o => (
        <button key={o.v} role="radio" aria-checked={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)} type="button">
          {o.l}
        </button>
      ))}
    </div>
  );
}
