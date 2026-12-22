'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useI18n } from '@/components/providers/i18n-provider';

const MIN_MS = 1650;
const EXIT_MS = 880;

/**
 * Branded launch screen shown on full page loads.
 * Progress tracks real readiness (document load + fonts) with a graceful time floor so the
 * reveal never feels abrupt or glitchy. Skipped entirely for users preferring reduced motion.
 */
export function AppLoader() {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [progress, setProgress] = useState(4);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduced) {
      setVisible(false);
      return;
    }
    const start = performance.now();
    let loaded = document.readyState === 'complete';
    let fonts = !('fonts' in document);
    const onLoad = () => {
      loaded = true;
    };
    window.addEventListener('load', onLoad);
    try {
      document.fonts.ready.then(() => {
        fonts = true;
      }).catch(() => {
        fonts = true;
      });
    } catch {
      fonts = true;
    }

    const tick = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const timePart = Math.min(1, elapsed / MIN_MS);
      const assetsReady = loaded && fonts;
      const eased = 1 - Math.pow(1 - timePart, 2.1);
      const cap = assetsReady ? 1 : 0.93;
      setProgress(Math.min(cap, Math.max(0.04, eased)) * 100);
      if (elapsed >= MIN_MS && assetsReady) {
        setProgress(100);
        setReady(true);
      }
    }, 50);

    const hardCap = window.setTimeout(() => {
      setProgress(100);
      setReady(true);
    }, 2800);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(hardCap);
      window.removeEventListener('load', onLoad);
    };
  }, [reduced]);

  useEffect(() => {
    if (!ready) return;
    const t1 = window.setTimeout(() => setLeaving(true), 240);
    const t2 = window.setTimeout(() => setVisible(false), 240 + EXIT_MS);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [ready]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="app-loader"
          role="status"
          aria-label={t.loader.preparing}
          className="fixed inset-0 z-[900] flex items-center justify-center overflow-hidden bg-deep-gradient text-white"
          initial={{ y: 0 }}
          animate={
            leaving
              ? { y: '-100%', borderBottomLeftRadius: '48px', borderBottomRightRadius: '48px' }
              : { y: 0 }
          }
          transition={{ duration: 0.86, ease: [0.76, 0, 0.24, 1] }}
        >
          {/* Ambient background */}
          <div className="pointer-events-none absolute inset-0">
            <motion.div
              className="absolute -start-24 -top-24 h-[420px] w-[420px] rounded-full bg-brand-400/25 blur-[110px]"
              animate={{ x: [0, 44, 0], y: [0, 30, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
              className="absolute -bottom-32 -end-24 h-[460px] w-[460px] rounded-full bg-gold-400/20 blur-[120px]"
              animate={{ x: [0, -44, 0], y: [0, -24, 0] }}
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: 'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
                opacity: 0.16,
                maskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
                WebkitMaskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
              }}
            />
            <motion.svg
              className="absolute start-1/2 top-1/2 h-[580px] w-[580px] -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2"
              viewBox="0 0 580 580"
              animate={{ rotate: 360 }}
              transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
              aria-hidden
            >
              <circle cx="290" cy="290" r="288" stroke="#D9B45A" strokeOpacity="0.28" strokeWidth="1" fill="none" strokeDasharray="3 11" />
              <circle cx="290" cy="290" r="236" stroke="#EEF7F1" strokeOpacity="0.12" strokeWidth="1" fill="none" strokeDasharray="1 8" />
              <circle cx="290" cy="290" r="176" stroke="#D9B45A" strokeOpacity="0.16" strokeWidth="1" fill="none" />
            </motion.svg>
            <div className="kiosk-noise absolute inset-0 opacity-[0.05] mix-blend-overlay" />
          </div>

          <motion.div
            className="relative flex flex-col items-center px-6 text-center"
            animate={leaving ? { opacity: 0, y: -30, scale: 0.96 } : { opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Official logo plaque with pulsing rings */}
            <div className="relative mb-8 flex h-[116px] w-[196px] items-center justify-center">
              {[0, 0.8].map((delay) => (
                <motion.span
                  key={delay}
                  className="absolute inset-0 rounded-[34px] border border-gold-300/40"
                  animate={{ scale: [1, 1.32], opacity: [0.7, 0] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay }}
                />
              ))}
              <motion.div
                initial={{ scale: 0.4, rotate: -14, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 240, damping: 17, delay: 0.08 }}
                className="relative flex h-[104px] w-[184px] items-center justify-center overflow-hidden rounded-[28px] border border-gold-300/55 bg-white p-2.5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.75),0_8px_26px_-12px_rgba(217,180,90,0.5)]"
              >
                <img src="/logo.jpg" alt="" draggable={false} className="h-full w-full object-contain" />
              </motion.div>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="text-[30px] font-bold leading-tight tracking-tight text-white sm:text-[34px]"
            >
              {t.common.appName}
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.42, duration: 0.5 }}
              className="mt-2 text-[11.5px] font-semibold uppercase tracking-[0.34em] text-gold-300/90"
            >
              {t.common.appNameLatin}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.5, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 h-px w-16 bg-gradient-to-r from-transparent via-gold-300/70 to-transparent"
            />
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.58, duration: 0.5 }}
              className="mt-5 text-[14px] font-medium text-white/75"
            >
              {t.loader.tagline}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.5 }}
              className="mt-10 w-[240px]"
            >
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-gold-500 via-gold-300 to-gold-200"
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-white/55">
                <span>{t.loader.preparing}</span>
                <span className="tabular">{Math.round(progress)}%</span>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
