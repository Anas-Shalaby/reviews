'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { RATING_COLORS } from '@/lib/tags';
import { fadeUp, stagger } from '@/lib/motion';
import type { FeedbackStatus } from '@/lib/types';
import { useI18n } from '@/components/providers/i18n-provider';

/* ------------------------------- Skeleton ------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton-shimmer rounded-xl', className)} aria-hidden />;
}

/* --------------------------------- Stars -------------------------------- */

export function Stars({ value, size = 13, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[2px]', className)} role="img" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={i <= value ? 'text-gold-400' : 'text-line'}
          fill="currentColor"
          aria-hidden
        >
          <path d="M12 2.6l2.86 5.93 6.5.87-4.77 4.53 1.19 6.46L12 17.3l-5.78 3.09 1.19-6.46L2.64 9.4l6.5-.87L12 2.6z" />
        </svg>
      ))}
    </span>
  );
}

/* ------------------------------ RatingBadge ----------------------------- */

export function RatingBadge({ value, className }: { value: number; className?: string }) {
  const c = RATING_COLORS[value] ?? RATING_COLORS[3];
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-bold tabular', className)}
      style={{ backgroundColor: c.soft, color: c.deep }}
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 2.6l2.86 5.93 6.5.87-4.77 4.53 1.19 6.46L12 17.3l-5.78 3.09 1.19-6.46L2.64 9.4l6.5-.87L12 2.6z" />
      </svg>
      {value}.0
    </span>
  );
}

/* ------------------------------ StatusBadge ----------------------------- */

const STATUS_STYLES: Record<FeedbackStatus, { dot: string; text: string; bg: string }> = {
  new: { dot: 'bg-info-500', text: 'text-info-600', bg: 'bg-info-50 border-info-100' },
  reviewed: { dot: 'bg-ink-faint', text: 'text-ink-soft', bg: 'bg-canvas border-line' },
  resolved: { dot: 'bg-brand-500', text: 'text-brand-700', bg: 'bg-brand-50 border-brand-100' },
  flagged: { dot: 'bg-warn-500', text: 'text-warn-600', bg: 'bg-warn-50 border-warn-100' },
};

export function StatusBadge({ status, className }: { status: FeedbackStatus; className?: string }) {
  const { t } = useI18n();
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.new;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] font-semibold',
        s.bg,
        s.text,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {t.feedback.statusLabels[status]}
    </span>
  );
}

/* ------------------------------ EmptyState ------------------------------ */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={stagger(0.08)}
      initial="hidden"
      animate="show"
      className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}
    >
      <motion.div
        variants={{
          hidden: { opacity: 0, scale: 0.8, y: 12 },
          show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 20 } },
        }}
        className="relative flex h-28 w-28 items-center justify-center"
      >
        <div className="absolute inset-1 rotate-6 rounded-[34px] bg-gradient-to-br from-brand-50 via-brand-50 to-gold-50" />
        <div className="absolute inset-3 -rotate-6 rounded-[28px] border border-dashed border-brand-200/90" />
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
          className="relative grid h-[68px] w-[68px] place-items-center rounded-[22px] bg-surface text-brand-600 shadow-card ring-1 ring-brand-100"
        >
          {icon}
        </motion.div>
        <motion.span
          className="absolute end-1 top-1 text-gold-400"
          animate={{ rotate: [0, 18, 0], scale: [1, 1.18, 1] }}
          transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
        >
          <Sparkles size={18} />
        </motion.span>
        <motion.span
          className="absolute bottom-2 start-0 h-2 w-2 rounded-full bg-brand-300"
          animate={{ y: [0, -7, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut', delay: 0.4 }}
        />
      </motion.div>
      <motion.h3 variants={fadeUp} className="mt-6 text-[17px] font-bold text-ink">
        {title}
      </motion.h3>
      {description ? (
        <motion.p variants={fadeUp} className="mt-2 max-w-[380px] text-[13.5px] leading-relaxed text-ink-muted">
          {description}
        </motion.p>
      ) : null}
      {action ? (
        <motion.div variants={fadeUp} className="mt-6">
          {action}
        </motion.div>
      ) : null}
    </motion.div>
  );
}

/* -------------------------------- Avatar -------------------------------- */

const AVATAR_PALETTES = [
  'from-[#0f8a4f] to-[#083d28]',
  'from-[#a9822b] to-[#5c4717]',
  'from-[#2b7f70] to-[#143f38]',
];

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const parts = name.replace(/^(د\.|Dr\.?)\s*/i, '').trim().split(/\s+/);
  const text = ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const palette = AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
  const dims = size === 'sm' ? 'h-8 w-8 text-[11px]' : size === 'lg' ? 'h-12 w-12 text-[15px]' : 'h-10 w-10 text-[12.5px]';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br font-bold text-white shadow-innerLight',
        palette,
        dims,
        className,
      )}
      aria-hidden
    >
      {text || '?'}
    </span>
  );
}

/* ------------------------------ Animated list ---------------------------- */

export function RevealList({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div key={String(delay)} variants={stagger(0.06, delay)} initial="hidden" animate="show" exit="exit" className={className}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
