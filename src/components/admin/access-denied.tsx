'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { Button } from '@/components/ui/button';
import { EASE_OUT } from '@/lib/motion';

export function AccessDenied() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[64vh] items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: EASE_OUT }}
        className="card relative w-full max-w-[520px] overflow-hidden px-7 py-10 text-center sm:px-10"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-gold-50 via-canvas to-transparent" aria-hidden />
        <div className="relative mx-auto mb-6 grid h-20 w-20 place-items-center">
          <motion.span
            className="absolute inset-0 rounded-[26px] border border-gold-300/50"
            animate={{ scale: [1, 1.25, 1], opacity: [0.8, 0, 0.8] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.span
            initial={{ rotate: -10, scale: 0.7 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
            className="relative grid h-[72px] w-[72px] place-items-center rounded-[24px] bg-gradient-to-br from-gold-50 to-gold-100 text-gold-700 shadow-card ring-1 ring-gold-300/40"
          >
            <ShieldAlert size={32} />
          </motion.span>
        </div>
        <h1 className="relative text-[21px] font-bold leading-8 text-ink">{t.team.accessDeniedTitle}</h1>
        <p className="relative mx-auto mt-2.5 max-w-[380px] text-[13.5px] leading-relaxed text-ink-muted">{t.team.accessDeniedDesc}</p>
        <div className="relative mt-7 flex justify-center">
          <Link href="/admin">
            <Button variant="primary" size="md" iconEnd={<ArrowRight size={16} className="rtl:rotate-180" />}>
              {t.team.accessDeniedBack}
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
