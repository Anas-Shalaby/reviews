'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Hourglass, MapPin, Sparkles, X } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { backdropVariants, dialogVariants, modalVariants, springSnappy, stagger } from '@/lib/motion';
import { useLightMotion } from '@/lib/use-light-motion';
import { cn } from '@/lib/utils';
import type { PublicBranch } from './types';

export type KioskStep = 'welcome' | 'rating' | 'services' | 'comment' | 'thanks';

/* ------------------------------------------------------------------ */
/* Ambient background                                                  */
/* ------------------------------------------------------------------ */

export function KioskBackground() {
  // على الموبايل نخلي الخلفية ثابتة: تحريك طبقات blur كبيرة باستمرار بيحمّل GPU ويعمل اهتزاز
  const light = useLightMotion();
  const loop = (transition: Record<string, unknown>) => (light ? undefined : transition);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* soft light bloom so the green gradient behind stays vivid but calm */}
      <div className="absolute inset-0 bg-[radial-gradient(70%_58%_at_50%_42%,rgba(255,255,255,0.24)_0%,rgba(255,255,255,0)_68%)]" />
      {/* aurora orbs */}
      <motion.div
        className="absolute -start-32 -top-32 h-[520px] w-[520px] rounded-full bg-white/15 blur-[72px] sm:blur-[120px]"
        animate={light ? undefined : { x: [0, 60, 0], y: [0, 40, 0], scale: [1, 1.12, 1] }}
        transition={loop({ duration: 16, repeat: Infinity, ease: 'easeInOut' })}
      />
      <motion.div
        className="absolute -bottom-40 -end-24 h-[560px] w-[560px] rounded-full bg-[#a8f0c6]/30 blur-[78px] sm:blur-[130px]"
        animate={light ? undefined : { x: [0, -50, 0], y: [0, -36, 0], scale: [1, 1.15, 1] }}
        transition={loop({ duration: 19, repeat: Infinity, ease: 'easeInOut' })}
      />
      <motion.div
        className="absolute start-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-white/15 blur-[68px] rtl:translate-x-1/2 sm:blur-[110px]"
        animate={light ? undefined : { opacity: [0.55, 0.95, 0.55], scale: [0.95, 1.08, 0.95] }}
        transition={loop({ duration: 12, repeat: Infinity, ease: 'easeInOut' })}
      />
      {/* dot grid */}
      <div
        className="absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.35) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
          maskImage: 'radial-gradient(ellipse at 50% 40%, black 0%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 40%, black 0%, transparent 72%)',
        }}
      />
      {/* slow rotating ornament rings */}
      <motion.svg
        className="absolute start-1/2 top-1/2 h-[860px] w-[860px] -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2"
        viewBox="0 0 860 860"
        animate={light ? undefined : { rotate: 360 }}
        transition={loop({ duration: 180, repeat: Infinity, ease: 'linear' })}
      >
        <circle cx="430" cy="430" r="428" stroke="#f6dd98" strokeOpacity="0.3" strokeWidth="1" fill="none" strokeDasharray="2 12" />
        <circle cx="430" cy="430" r="336" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1" fill="none" />
        <circle cx="430" cy="430" r="250" stroke="#f6dd98" strokeOpacity="0.22" strokeWidth="1" fill="none" strokeDasharray="1 9" />
      </motion.svg>
      {/* falling light specks */}
      {[
        { left: '12%', top: '22%', dur: 9, delay: 0 },
        { left: '84%', top: '18%', dur: 11, delay: 1.4 },
        { left: '72%', top: '72%', dur: 10, delay: 0.6 },
        { left: '22%', top: '78%', dur: 12, delay: 2.1 },
        { left: '50%', top: '12%', dur: 13, delay: 1.1 },
      ].map((p, i) => (
        <motion.span
          key={i}
          className="absolute h-1.5 w-1.5 rounded-full bg-white/70"
          style={{ left: p.left, top: p.top }}
          animate={light ? undefined : { y: [0, -26, 0], opacity: [0.15, 0.7, 0.15], scale: [0.8, 1.25, 0.8] }}
          transition={loop({ duration: p.dur, repeat: Infinity, ease: 'easeInOut', delay: p.delay })}
        />
      ))}
      {/* film grain */}
      <div className="kiosk-noise absolute inset-0 opacity-[0.025] mix-blend-overlay" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step progress                                                       */
/* ------------------------------------------------------------------ */

const STEP_ORDER: ('rating' | 'services' | 'comment')[] = ['rating', 'services', 'comment'];

export function StepProgress({ step }: { step: KioskStep }) {
  const { t } = useI18n();
  const activeIndex = STEP_ORDER.indexOf(step as (typeof STEP_ORDER)[number]);
  if (activeIndex < 0) return null;

  return (
    <div className="hidden items-center gap-1 rounded-full border border-line bg-surface/85 p-1.5 shadow-soft backdrop-blur-md md:flex">
      {STEP_ORDER.map((s, i) => {
        const done = i < activeIndex;
        const active = i === activeIndex;
        return (
          <motion.div
            layout
            key={s}
            transition={springSnappy}
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-full px-2 text-[11.5px] font-semibold transition-colors duration-300',
              active ? 'bg-gradient-to-b from-gold-200 to-gold-400 px-3.5 text-brand-950' : done ? 'text-gold-700' : 'text-ink-faint',
            )}
          >
            {done ? (
              <Check size={13} strokeWidth={3.2} />
            ) : (
              <span
                className={cn(
                  'grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold',
                  active ? 'bg-brand-950/10' : 'bg-ink/[0.07]',
                )}
              >
                {i + 1}
              </span>
            )}
            <AnimatePresence initial={false}>
              {active ? (
                <motion.span
                  key="label"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 'auto', opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {t.kiosk.steps[s]}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Branch chip + selector sheet                                        */
/* ------------------------------------------------------------------ */

export function BranchChip({
  branch,
  onClick,
  className,
}: {
  branch: PublicBranch | null;
  onClick?: () => void;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const label = branch ? (locale === 'ar' ? branch.nameAr : branch.nameEn) : t.kiosk.chooseBranch;
  if (!onClick) {
    return (
      <span
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-2xl border border-line bg-surface/85 px-3.5 text-[13px] font-semibold text-ink-soft shadow-soft backdrop-blur-md',
          className,
        )}
      >
        <MapPin size={15} className="text-gold-600" />
        <span className="max-w-[190px] truncate">{label}</span>
      </span>
    );
  }
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-2xl border border-line bg-surface/85 px-3.5 text-[13px] font-semibold text-ink-soft shadow-soft backdrop-blur-md transition-colors hover:border-gold-300/70 hover:bg-gold-50',
        className,
      )}
    >
      <MapPin size={15} className="text-gold-600" />
      <span className="max-w-[170px] truncate">{label}</span>
      <ChevronDown size={14} className="text-ink-faint" />
    </motion.button>
  );
}

export function BranchSheet({
  open,
  onClose,
  branches,
  selectedId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  branches: PublicBranch[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const { t, locale } = useI18n();
  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            onClick={onClose}
            className="absolute inset-0 bg-brand-950/35 backdrop-blur-md"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.kiosk.selectingBranch}
            initial={{ opacity: 0, y: 60, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 28 } }}
            exit={{ opacity: 0, y: 50, scale: 0.97, transition: { duration: 0.22, ease: [0.65, 0, 0.35, 1] } }}
            className="relative w-full max-w-md overflow-hidden rounded-t-[32px] border border-line bg-surface/95 p-6 text-ink shadow-float backdrop-blur-2xl sm:rounded-[32px]"
          >
            <div className="pointer-events-none absolute -top-20 start-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-gold-200/40 blur-3xl rtl:translate-x-1/2" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-700/90">{t.kiosk.branchLabel}</p>
                <h3 className="mt-1.5 text-[22px] font-bold leading-snug text-ink">{t.kiosk.selectingBranch}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.close}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>
            <motion.div variants={stagger(0.05, 0.08)} initial="hidden" animate="show" className="relative mt-5 grid max-h-[52vh] gap-2.5 overflow-y-auto scrollbar-none">
              {branches.map((b) => {
                const selected = b.id === selectedId;
                return (
                  <motion.button
                    key={b.id}
                    type="button"
                    variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelect(b.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-4 text-start transition-colors duration-200',
                      selected
                        ? 'border-gold-400/70 bg-gold-50'
                        : 'border-line bg-canvas/60 hover:border-gold-300/60 hover:bg-gold-50/50',
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span className={cn('grid h-10 w-10 place-items-center rounded-xl text-[12px] font-bold', selected ? 'bg-gold-300 text-brand-950' : 'bg-surface text-gold-700 ring-1 ring-line')}>
                        {b.code.slice(0, 3)}
                      </span>
                      <span>
                        <span className="block text-[15px] font-semibold text-ink">{locale === 'ar' ? b.nameAr : b.nameEn}</span>
                        <span className="mt-0.5 block text-[11.5px] text-ink-muted">{locale === 'ar' ? b.nameEn : b.nameAr}</span>
                      </span>
                    </span>
                    <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-all', selected ? 'border-gold-300 bg-gold-300 text-brand-950' : 'border-line text-transparent')}>
                      <Check size={14} strokeWidth={3} />
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Idle prompt                                                         */
/* ------------------------------------------------------------------ */

export function IdleOverlay({
  open,
  seconds,
  onContinue,
}: {
  open: boolean;
  seconds: number;
  onContinue: () => void;
}) {
  const { t } = useI18n();
  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-5">
          <motion.div variants={backdropVariants} initial="hidden" animate="show" exit="exit" className="absolute inset-0 bg-brand-950/40 backdrop-blur-lg" />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            variants={modalVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-line bg-surface p-8 text-center text-ink shadow-float"
          >
            <div className="pointer-events-none absolute -top-16 start-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-gold-200/45 blur-3xl rtl:translate-x-1/2" />
            <motion.div
              animate={{ rotate: [0, -12, 12, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="relative mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-gold-100 text-gold-700 ring-1 ring-gold-300/50"
            >
              <Hourglass size={28} />
            </motion.div>
            <h3 className="relative mt-5 text-[24px] font-bold">{t.kiosk.idleTitle}</h3>
            <p className="relative mt-2 text-[14px] leading-relaxed text-ink-muted">{t.kiosk.idleSubtitle}</p>
            <p className="relative mt-1 text-[52px] font-bold leading-tight text-gradient-gold tabular">{seconds}</p>
            <motion.button
              type="button"
              onClick={onContinue}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={springSnappy}
              className="relative mt-6 inline-flex h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-gold-200/50 bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 text-[16px] font-bold text-brand-950 shadow-[0_18px_36px_-14px_rgba(217,180,90,0.55),inset_0_1px_0_rgba(255,255,255,0.45)] outline-none focus-visible:ring-4 focus-visible:ring-gold-200/40"
            >
              {t.kiosk.idleContinue}
            </motion.button>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Success burst (thank-you screen)                                    */
/* ------------------------------------------------------------------ */

const PARTICLE_COLORS = ['#f6dd98', '#8ff0c0', '#eef7f1', '#d9b45a', '#2fcf85'];
const PARTICLES = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2 + (i % 3) * 0.22;
  const dist = 128 + (i % 4) * 30;
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist * 0.9,
    size: 6 + (i % 3) * 3,
    color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
    delay: 0.04 + (i % 5) * 0.035,
    round: i % 2 === 0,
    spin: i % 3 === 0 ? 220 : 0,
  };
});

export function SuccessBurst() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      {[0, 0.18, 0.36].map((delay) => (
        <motion.span
          key={delay}
          className="absolute h-28 w-28 rounded-full border-2 border-gold-300/60"
          initial={{ scale: 0.7, opacity: 0.9 }}
          animate={{ scale: [0.8, 2.5], opacity: [0.75, 0] }}
          transition={{ duration: 1.7, delay, ease: 'easeOut' }}
        />
      ))}
      {PARTICLES.map((p, i) => (
        <motion.span
          key={i}
          className="absolute"
          style={{ width: p.size, height: p.size, borderRadius: p.round ? '50%' : '2px', background: p.color }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0, rotate: 0 }}
          animate={{ x: p.x, y: p.y + 26, opacity: [0, 1, 0], scale: [0.4, 1, 0.55], rotate: p.spin }}
          transition={{ duration: 1.55, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Boot / loading state                                                */
/* ------------------------------------------------------------------ */

export function KioskBoot({ label }: { label: string }) {
  const { t } = useI18n();
  const light = useLightMotion();
  const loop = (transition: Record<string, unknown>) => (light ? undefined : transition);
  return (
    <div className="relative z-10 flex flex-1 items-center justify-center px-4">
      <div className="flex w-full max-w-[420px] flex-col items-center gap-6 rounded-[36px] border border-white/45 bg-white/90 px-6 py-10 text-center shadow-[0_30px_80px_-30px_rgba(4,41,26,0.55)] sm:backdrop-blur-xl">
        <div className="relative flex h-32 w-32 items-center justify-center">
          <motion.span
            className="absolute inset-0 rounded-[40px] border border-gold-400/50"
            animate={light ? undefined : { scale: [1, 1.38], opacity: [0.7, 0] }}
            transition={loop({ duration: 2.2, repeat: Infinity, ease: 'easeOut' })}
          />
          <motion.span
            className="absolute inset-0 rounded-[40px] border border-gold-400/40"
            animate={light ? undefined : { scale: [1, 1.38], opacity: [0.7, 0] }}
            transition={loop({ duration: 2.2, repeat: Infinity, ease: 'easeOut', delay: 1.1 })}
          />
          <motion.div
            animate={light ? undefined : { scale: [1, 1.04, 1] }}
            transition={loop({ duration: 2.2, repeat: Infinity, ease: 'easeInOut' })}
            className="relative flex h-[92px] w-[124px] items-center justify-center overflow-hidden rounded-[26px] bg-white p-2 shadow-float ring-1 ring-gold-300/55"
          >
            <img src="/logo.jpg" alt="" draggable={false} className="h-full w-full object-contain" />
          </motion.div>
        </div>
        <div>
          <p className="flex items-center justify-center gap-2 text-xl font-bold text-ink">
            <Sparkles size={16} className="text-gold-600" />
            {t.common.appName}
          </p>
          <p className="mt-2 text-sm text-ink-muted">{label}</p>
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-gold-400"
              animate={light ? undefined : { opacity: [0.25, 1, 0.25], y: [0, -4, 0] }}
              transition={loop({ duration: 1.1, repeat: Infinity, delay: i * 0.18 })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
