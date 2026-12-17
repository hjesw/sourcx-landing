'use client';

import { motion } from 'motion/react';
import { useEffect } from 'react';
import FeatureDeck from './FeatureDeck';
import Icon from './Icons';
import Logo from './Logo';
import { useSettings } from './Providers';

/** Full-screen About view opened from the sidebar: what SourcX is, plus the shuffling feature deck. */
export default function AboutPanel({ onClose }: { onClose: () => void }) {
  const { t } = useSettings();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.detail')) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="about"
      role="dialog"
      aria-modal="true"
      aria-label={t.about}
      initial={{ opacity: 0, clipPath: 'circle(0% at 32px 32px)' }}
      animate={{ opacity: 1, clipPath: 'circle(150% at 32px 32px)' }}
      exit={{ opacity: 0, clipPath: 'circle(0% at 32px 32px)' }}
      transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}
      data-lenis-prevent
    >
      <div className="about__bar">
        <Logo size={30} withWordmark />
        <button className="icon-btn" onClick={onClose} aria-label="Close About">
          <Icon name="x" size={18} />
        </button>
      </div>
      <div className="about__intro">
        <p className="eyebrow">{t.about} SourcX</p>
        <h2>
          The one-stop platform for finding and choosing the right service partners.
        </h2>
        <p>
          Sourcx.ai helps businesses discover and select the best service providers across marketing, IT, software development, HR
          and more. You describe what you need; our AI agents find verified partners, rank the best matches, collect proposals and
          set up the first meetings. Service providers, in turn, get found by the businesses that need them. The SourcX agent will
          walk you through every feature below.
        </p>
      </div>
      <FeatureDeck trigger="mount" />
    </motion.div>
  );
}
