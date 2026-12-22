'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, LockKeyhole, MapPin, RefreshCw, Sparkles, Store, WifiOff } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { useI18n } from '@/components/providers/i18n-provider';
import { ThemeSync } from '@/components/providers/theme-sync';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { QrCode } from '@/components/ui/qr-code';
import { KioskBackground } from '@/components/kiosk/kiosk-chrome';
import type { KioskConfig, PublicBranch } from '@/components/kiosk/types';
import { EASE_OUT, springSnappy, stagger } from '@/lib/motion';

/**
 * Public branch directory shown on `/kiosk` when no branch is selected.
 * Each branch has its own rating page (`/b/CODE`) and QR code, so the rating
 * flow itself stays focused on a single branch instead of listing all of them.
 */
export function BranchDirectory() {
  const { t, locale, dir, isRTL } = useI18n();
  const [branches, setBranches] = useState<PublicBranch[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [origin, setOrigin] = useState('');
  const forwardIcon = isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />;

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  const load = useCallback(async () => {
    setFailed(false);
    setBranches(null);
    try {
      const res = await fetch('/api/kiosk/config', { cache: 'no-store', credentials: 'same-origin' });
      if (!res.ok) throw new Error('failed');
      const data = (await res.json()) as KioskConfig;
      setBranches(data.branches ?? []);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div dir={dir} className="theme-light kiosk-green-bg relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden text-ink" data-kiosk>
      <ThemeSync />
      <KioskBackground />

      <header className="relative z-20 mx-3 mt-3 flex items-center justify-between gap-3 rounded-[22px] border border-white/45 bg-white/95 px-3 py-2 shadow-[0_16px_40px_-24px_rgba(4,41,26,0.55)] sm:mx-6 sm:bg-white/90 sm:px-4 sm:backdrop-blur-xl lg:mx-10">
        <Logo variant="solid" locale={locale} size="sm" />
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LanguageToggle tone="light" className="h-10 rounded-2xl" />
          <Link
            href="/login"
            aria-label={t.login.submit}
            title={t.login.submit}
            className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface/85 text-ink-muted shadow-soft outline-none backdrop-blur-md transition-colors hover:border-gold-300/70 hover:bg-gold-50 hover:text-ink focus-visible:ring-2 focus-visible:ring-gold-400/50"
          >
            <LockKeyhole size={15} />
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[1080px] flex-1 flex-col px-3 py-4 sm:px-6 sm:py-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="relative overflow-hidden rounded-[32px] border border-white/50 bg-white/95 px-5 py-8 text-center shadow-[0_30px_80px_-32px_rgba(4,41,26,0.6)] sm:rounded-[36px] sm:bg-white/[0.92] sm:px-10 sm:py-10 sm:backdrop-blur-xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/60 bg-gold-50 px-4 py-1.5 text-[11.5px] font-semibold tracking-[0.08em] text-gold-700 sm:text-[12.5px]">
            <Sparkles size={14} />
            {t.directory.eyebrow}
          </span>
          <h1 className="mt-4 text-[26px] font-bold leading-[1.35] tracking-tight text-ink sm:text-[38px]">
            {t.directory.title}
          </h1>
          <p className="mx-auto mt-2 max-w-[620px] text-[13.5px] leading-relaxed text-ink-muted sm:text-[15.5px]">
            {t.directory.subtitle}
          </p>

          {failed ? (
            <div className="mx-auto mt-8 flex max-w-[420px] flex-col items-center gap-3 rounded-3xl border border-line bg-canvas/60 px-5 py-7">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-danger-50 text-danger-600">
                <WifiOff size={24} />
              </span>
              <p className="text-[14px] font-bold text-ink">{t.kiosk.loadErrorTitle}</p>
              <p className="text-[12.5px] text-ink-muted">{t.kiosk.loadErrorDesc}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-1 inline-flex h-11 items-center gap-2 rounded-2xl bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 px-5 text-[13.5px] font-bold text-brand-950 shadow-[0_16px_32px_-14px_rgba(217,180,90,0.7)] outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-gold-200/40 active:scale-95"
              >
                <RefreshCw size={15} />
                {t.common.retry}
              </button>
            </div>
          ) : branches === null ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-[132px] rounded-3xl" />
              ))}
            </div>
          ) : branches.length === 0 ? (
            <div className="mx-auto mt-8 flex max-w-[420px] flex-col items-center gap-3 rounded-3xl border border-line bg-canvas/60 px-5 py-7">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gold-100 text-gold-700">
                <Store size={24} />
              </span>
              <p className="text-[13.5px] font-semibold text-ink-muted">{t.directory.empty}</p>
            </div>
          ) : (
            <motion.div
              variants={stagger(0.06, 0.07)}
              initial="hidden"
              animate="show"
              className="mt-7 grid gap-3.5 text-start sm:mt-9 sm:grid-cols-2 sm:gap-4"
            >
              {branches.map((b) => {
                const rateUrl = origin ? `${origin}/b/${encodeURIComponent(b.code)}` : '';
                const primary = locale === 'ar' ? b.nameAr : b.nameEn;
                const secondary = locale === 'ar' ? b.nameEn : b.nameAr;
                return (
                  <motion.div
                    key={b.id}
                    variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                    whileHover={{ y: -3 }}
                    transition={springSnappy}
                  >
                    <Link
                      href={`/b/${encodeURIComponent(b.code)}`}
                      className="group flex items-center gap-4 rounded-[26px] border border-line bg-surface p-4 shadow-soft outline-none transition-[border-color,box-shadow] duration-300 hover:border-gold-300/80 hover:shadow-cardHover focus-visible:ring-4 focus-visible:ring-gold-300/50 sm:p-5"
                    >
                      {rateUrl ? (
                        <span className="hidden shrink-0 rounded-2xl bg-white p-1.5 ring-1 ring-line sm:block">
                          <QrCode value={rateUrl} size={78} alt={primary} className="rounded-xl" />
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="inline-flex items-center rounded-lg bg-brand-50 px-2 py-1 text-[10.5px] font-bold tracking-[0.08em] text-brand-700 ring-1 ring-brand-100" dir="ltr">
                            {b.code}
                          </span>
                          <MapPin size={13} className="text-gold-600" />
                        </span>
                        <span className="mt-2 block truncate text-[16px] font-bold text-ink sm:text-[17px]">{primary}</span>
                        <span className="mt-0.5 block truncate text-[11.5px] font-medium text-ink-faint">{secondary}</span>
                        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 px-3.5 py-1.5 text-[12px] font-bold text-brand-950 shadow-[0_10px_22px_-12px_rgba(169,130,43,0.7)]">
                          {t.directory.rate}
                          {forwardIcon}
                        </span>
                      </span>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </motion.div>

        <p className="mt-4 text-center text-[11px] font-medium text-white/85 sm:text-[12px]">
          {t.kiosk.secureNote}
        </p>
      </main>
    </div>
  );
}
