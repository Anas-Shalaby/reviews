'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Compass } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { EASE_OUT } from '@/lib/motion';

export default function NotFound() {
  const { t, locale } = useI18n();
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-deep-gradient px-5 text-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -start-24 -top-24 h-[420px] w-[420px] rounded-full bg-brand-400/25 blur-[110px]" />
        <div className="absolute -bottom-28 -end-20 h-[420px] w-[420px] rounded-full bg-gold-400/[0.16] blur-[110px]" />
        <div className="kiosk-noise absolute inset-0 opacity-[0.05] mix-blend-overlay" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: EASE_OUT }}
        className="relative w-full max-w-[560px] text-center"
      >
        <div className="mx-auto mb-7 flex justify-center">
          <span className="flex h-[88px] w-[156px] items-center justify-center overflow-hidden rounded-[24px] bg-white p-2 shadow-[0_22px_48px_-18px_rgba(0,0,0,0.7),0_0_0_1px_rgba(217,180,90,0.55)]">
            <img src="/logo.jpg" alt="HMR" className="h-full w-full object-contain" draggable={false} />
          </span>
        </div>
        <p className="text-gradient-gold text-[76px] font-bold leading-none tracking-tight sm:text-[96px]">404</p>
        <h1 className="mt-4 text-[24px] font-bold leading-9 sm:text-[28px]">{t.notFound.title}</h1>
        <p className="mx-auto mt-3 max-w-[400px] text-[14px] leading-relaxed text-white/65">{t.notFound.desc}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-12 items-center gap-2 rounded-2xl bg-gradient-to-b from-gold-200 to-gold-500 px-6 text-[14px] font-bold text-brand-950 shadow-[0_14px_30px_-12px_rgba(217,180,90,0.55)] transition-transform duration-300 hover:-translate-y-0.5"
          >
            <Compass size={17} />
            {t.notFound.home}
            <ArrowRight size={16} className="rtl:rotate-180" />
          </Link>
          <Link
            href="/admin"
            className="inline-flex h-12 items-center rounded-2xl border border-white/15 bg-white/[0.06] px-6 text-[14px] font-semibold text-white/85 backdrop-blur transition-colors duration-300 hover:border-white/30 hover:bg-white/[0.12]"
          >
            {locale === 'ar' ? 'لوحة الإدارة' : 'Admin dashboard'}
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
