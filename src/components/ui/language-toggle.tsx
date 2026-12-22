'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Globe2 } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { cn } from '@/lib/utils';

export function LanguageToggle({ tone = 'light', className }: { tone?: 'light' | 'dark'; className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const next = locale === 'ar' ? 'en' : 'ar';
  const label = next === 'ar' ? 'العربية' : 'English';

  return (
    <motion.button
      type="button"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      onClick={() => setLocale(next)}
      aria-label={`${t.topbar.language}: ${label}`}
      className={cn(
        'inline-flex h-9 items-center gap-2 overflow-hidden rounded-xl border px-3 text-[12.5px] font-semibold outline-none transition-colors duration-300 focus-visible:ring-4 focus-visible:ring-brand-500/25',
        tone === 'dark'
          ? 'border-white/15 bg-white/[0.07] text-white hover:border-white/30 hover:bg-white/[0.14]'
          : 'border-line bg-surface text-ink-soft hover:border-gold-300/50 hover:bg-surface2 hover:text-ink',
        className,
      )}
    >
      <Globe2 size={15} className={tone === 'dark' ? 'text-gold-300' : 'text-brand-600'} />
      <span className="relative inline-block h-[18px] min-w-[44px] overflow-hidden text-start">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={locale}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 flex items-center justify-center leading-none"
          >
            {label}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}
