'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  FileBarChart,
  Hash,
  Heart,
  Loader2,
  MessageSquareQuote,
  MonitorPlay,
  RefreshCw,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useI18n, branchName } from '@/components/providers/i18n-provider';
import { ChartCard, DeltaPill } from '@/components/admin/ui';
import { RatingDonut, SatisfactionTrendChart, TagBars } from '@/components/admin/charts';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { EmptyState, RatingBadge, Skeleton, Stars, StatusBadge } from '@/components/ui/feedback-ui';
import { Segmented } from '@/components/ui/segmented';
import { Button } from '@/components/ui/button';
import { useApi } from '@/lib/use-api';
import { ratingColor } from '@/lib/tags';
import { EASE_OUT } from '@/lib/motion';
import { cn, formatDateTime, formatNumber, greetingKey, timeAgo } from '@/lib/utils';
import type { AnalyticsData, FeedbackListResponse } from '@/lib/types';

type RangeValue = '7' | '30' | '90' | '180';

function useGreeting() {
  const [key] = useState(() => greetingKey());
  return key;
}

/* ------------------------------------------------------------------ */
/* KPI card                                                            */
/* ------------------------------------------------------------------ */

const KPI_TONES = {
  brand: { icon: 'bg-brand-50 text-brand-700 ring-brand-100', glow: 'from-brand-100/60' },
  gold: { icon: 'bg-gold-50 text-gold-700 ring-gold-300/40', glow: 'from-gold-100/60' },
  info: { icon: 'bg-info-50 text-info-600 ring-info-100', glow: 'from-info-100/50' },
  danger: { icon: 'bg-danger-50 text-danger-600 ring-danger-100', glow: 'from-danger-100/50' },
  ink: { icon: 'bg-ink/[0.05] text-ink-soft ring-line', glow: 'from-ink/[0.05]' },
} as const;

function KpiCard({
  label,
  value,
  decimals = 0,
  suffix = '',
  icon,
  tone,
  delta,
  deltaUnit,
  invert,
  sub,
  delay,
}: {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  icon: ReactNode;
  tone: keyof typeof KPI_TONES;
  delta: number | null;
  deltaUnit: '%' | 'pt';
  invert?: boolean;
  sub: string;
  delay: number;
}) {
  const c = KPI_TONES[tone];
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
      className="card card-hover group relative overflow-hidden p-4 sm:p-5"
    >
      <div className={cn('pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br to-transparent opacity-70 blur-2xl transition-opacity duration-500 group-hover:opacity-100', c.glow)} aria-hidden />
      <div className="relative flex items-start justify-between gap-2">
        <span className={cn('grid h-11 w-11 place-items-center rounded-2xl ring-1', c.icon)}>{icon}</span>
        <DeltaPill value={delta} unit={deltaUnit} invert={invert} />
      </div>
      <p className="relative mt-4 text-[12.5px] font-semibold text-ink-muted">{label}</p>
      <p className="relative mt-1 text-[28px] font-bold leading-none tracking-tight text-ink sm:text-[31px]">
        <AnimatedNumber value={value} decimals={decimals} duration={1.25} delay={delay + 0.1} />
        {suffix ? <span className="ms-1 text-[15px] font-bold text-ink-muted">{suffix}</span> : null}
      </p>
      <p className="relative mt-2.5 truncate text-[11.5px] font-medium text-ink-faint">{sub}</p>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/* Overview view                                                       */
/* ------------------------------------------------------------------ */

export function OverviewView({ userName, canWrite }: { userName: string; canWrite: boolean }) {
  const { t, locale } = useI18n();
  const reduced = useReducedMotion();
  const greeting = useGreeting();
  const [range, setRange] = useState<RangeValue>('30');

  const analyticsUrl = `/api/analytics?range=${range}`;
  const { data, loading, refreshing, error, reload } = useApi<AnalyticsData>(analyticsUrl);
  const latest = useApi<FeedbackListResponse>('/api/feedback?page=1&pageSize=6&sort=newest');

  const greetingText = useMemo(() => {
    if (greeting === 'morning') return t.dash.greetingMorning;
    if (greeting === 'afternoon') return t.dash.greetingAfternoon;
    return t.dash.greetingEvening;
  }, [greeting, t]);

  const todayLabel = useMemo(() => formatDateTime(new Date(), locale, 'long'), [locale]);

  const rangeOptions = (['7', '30', '90', '180'] as RangeValue[]).map((v) => ({ value: v, label: t.dash.range[v] }));

  const topBranches = useMemo(() => {
    if (!data) return [];
    const rated = data.branches.filter((b) => b.count > 0 && b.avg != null);
    const byAvg = [...rated].sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0) || b.count - a.count);
    const top = byAvg.slice(0, 6);
    const maxAvg = Math.max(5, ...top.map((b) => b.avg ?? 0));
    return top.map((b) => ({ ...b, width: Math.max(6, ((b.avg ?? 0) / maxAvg) * 100), weakest: byAvg.length > 1 && b.id === byAvg[byAvg.length - 1].id }));
  }, [data]);

  const hasData = !!data && data.kpis.total.value > 0;
  const kpis = data?.kpis;

  /* ----------------------------- Loading ----------------------------- */
  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-11 w-[330px] rounded-xl" />
        </div>
        <Skeleton className="h-[248px] w-full rounded-[32px]" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="card p-5">
              <div className="flex justify-between">
                <Skeleton className="h-11 w-11 rounded-2xl" />
                <Skeleton className="h-5 w-14 rounded-full" />
              </div>
              <Skeleton className="mt-5 h-3 w-24" />
              <Skeleton className="mt-2.5 h-8 w-28" />
              <Skeleton className="mt-3 h-3 w-32" />
            </div>
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-5 h-[260px] w-full rounded-2xl" />
          </div>
          <div className="card p-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="mx-auto mt-5 h-[200px] w-[200px] rounded-full" />
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card p-6">
              <Skeleton className="h-5 w-36" />
              <div className="mt-5 space-y-4">
                {[0, 1, 2, 3].map((j) => (
                  <Skeleton key={j} className="h-4 w-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ------------------------------ Error ------------------------------ */
  if (error && !data) {
    return (
      <div className="card mx-auto mt-10 max-w-[560px] px-6 py-12 text-center">
        <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-[22px] bg-danger-50 text-danger-600 ring-8 ring-danger-50/50">
          <RefreshCw size={26} />
        </span>
        <h2 className="text-[19px] font-bold text-ink">{t.toasts.errorTitle}</h2>
        <p className="mx-auto mt-2 max-w-[380px] text-[13.5px] leading-relaxed text-ink-muted">{t.toasts.networkError}</p>
        <div className="mt-6 flex justify-center">
          <Button variant="primary" size="md" icon={<RefreshCw size={16} />} onClick={reload}>
            {t.common.retry}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ------------------------------ Heading ------------------------------ */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
          <p className="eyebrow mb-2 flex items-center gap-2">
            <CalendarDays size={13} />
            {todayLabel}
          </p>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">
            {greetingText}، <span className="text-gradient-brand">{userName}</span>
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{t.dash.greetingSub}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
          className="flex items-center gap-3"
        >
          <div className="scrollbar-none max-w-full overflow-x-auto">
            <Segmented
              options={rangeOptions}
              value={range}
              onChange={(v) => setRange(v)}
              ariaLabel={t.dash.range['30']}
              size="md"
            />
          </div>
          <span className={cn('hidden h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-brand-600 sm:grid', refreshing && 'opacity-100')}>
            {refreshing ? <Loader2 size={15} className="animate-spin" /> : <Activity size={15} />}
          </span>
        </motion.div>
      </div>

      {/* ------------------------------- Hero ------------------------------- */}
      <motion.section
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.1, ease: EASE_OUT }}
        className="relative overflow-hidden rounded-[32px] bg-deep-gradient text-white shadow-[0_34px_80px_-40px_rgba(0,0,0,0.65)]"
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <motion.div
            className="absolute -end-16 -top-24 h-[340px] w-[340px] rounded-full bg-brand-400/25 blur-[90px]"
            animate={reduced ? undefined : { scale: [1, 1.14, 1], x: [0, -18, 0] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute -bottom-24 start-1/3 h-[300px] w-[300px] rounded-full bg-gold-400/[0.16] blur-[90px]"
            animate={reduced ? undefined : { scale: [1, 1.12, 1], y: [0, -16, 0] }}
            transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.svg
            className="absolute -end-24 -top-32 h-[440px] w-[440px] opacity-60"
            viewBox="0 0 440 440"
            animate={reduced ? undefined : { rotate: 360 }}
            transition={{ duration: 110, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="220" cy="220" r="210" stroke="#D9B45A" strokeOpacity="0.28" strokeWidth="1" fill="none" strokeDasharray="2 10" />
            <circle cx="220" cy="220" r="160" stroke="#EEF7F1" strokeOpacity="0.08" strokeWidth="1" fill="none" />
            <circle cx="220" cy="220" r="110" stroke="#D9B45A" strokeOpacity="0.2" strokeWidth="1" fill="none" strokeDasharray="1 7" />
          </motion.svg>
          <div className="kiosk-noise absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        </div>

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.45fr_1fr] lg:items-center lg:p-10">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/25 bg-gold-300/[0.09] px-3.5 py-1.5 text-[11.5px] font-semibold tracking-wide text-gold-200">
              <Sparkles size={13} />
              {t.common.appName} · {t.dash.overviewTitle}
            </span>
            <h2 className="mt-5 text-[24px] font-bold leading-[1.4] sm:text-[30px]">
              {locale === 'ar' ? (
                <>
                  نبض تجربة عملائك <span className="text-gradient-gold">في {t.dash.range[range]}</span>
                </>
              ) : (
                <>
                  Your customer experience pulse <span className="text-gradient-gold">for {t.dash.range[range].toLowerCase()}</span>
                </>
              )}
            </h2>
            <p className="mt-3 max-w-[460px] text-[13.5px] leading-relaxed text-white/65">{t.dash.trendSubtitle}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/kiosk" target="_blank" rel="noopener noreferrer">
                <Button variant="gold" size="md" icon={<MonitorPlay size={17} />}>
                  {t.dash.quickKiosk}
                </Button>
              </Link>
              {canWrite ? (
                <Link href="/admin/reports">
                  <button
                    type="button"
                    className="inline-flex h-11 items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-5 text-sm font-semibold text-white backdrop-blur transition-colors duration-300 hover:border-white/30 hover:bg-white/[0.13]"
                  >
                    <FileBarChart size={17} />
                    {t.dash.quickReport}
                  </button>
                </Link>
              ) : (
                <Link href="/admin/feedback">
                  <button
                    type="button"
                    className="inline-flex h-11 items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-5 text-sm font-semibold text-white backdrop-blur transition-colors duration-300 hover:border-white/30 hover:bg-white/[0.13]"
                  >
                    <MessageSquareQuote size={17} />
                    {t.dash.seeAll}
                  </button>
                </Link>
              )}
            </div>
          </div>

          {/* Today pulse */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.28, ease: EASE_OUT }}
            className="relative overflow-hidden rounded-[26px] border border-white/[0.12] bg-white/[0.07] p-5 backdrop-blur-xl sm:p-6"
          >
            <div className="pointer-events-none absolute -end-8 -top-10 h-32 w-32 rounded-full bg-gold-300/20 blur-2xl" aria-hidden />
            <div className="relative flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-white/70">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-500" />
                </span>
                {t.dash.liveNote}
              </span>
              <Trophy size={17} className="text-gold-300" />
            </div>
            <p className="relative mt-4 text-[12.5px] font-semibold text-white/60">{t.dash.kpi.today}</p>
            <div className="relative mt-1 flex items-end justify-between gap-3">
              <p className="text-[52px] font-bold leading-none tracking-tight text-white">
                <AnimatedNumber value={kpis?.today.value ?? 0} duration={1.5} delay={0.35} />
              </p>
              <div className="mb-1 text-end">
                <DeltaPill value={kpis?.today.delta ?? null} unit="%" className="!bg-white/10 !text-gold-200" />
                <p className="mt-1.5 text-[11px] font-medium text-white/50">{t.dash.vsYesterday}</p>
              </div>
            </div>
            <div className="relative mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, ((kpis?.today.value ?? 0) / Math.max(1, Math.ceil((kpis?.total.value ?? 0) / Math.max(1, data?.range.days ?? 30)))) * 100)}%` }}
                transition={{ duration: 1.1, delay: 0.5, ease: EASE_OUT }}
                className="h-full rounded-full bg-gradient-to-r from-gold-500 via-gold-300 to-gold-200"
              />
            </div>
            <p className="relative mt-2.5 text-[11.5px] text-white/50">
              {t.dash.kpiSub.today} · {t.dash.vsYesterday} ({formatNumber(kpis?.today.prev ?? 0)})
            </p>
          </motion.div>
        </div>
      </motion.section>

      {/* --------------------------- Empty notice --------------------------- */}
      {data && !hasData ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-warn-100 bg-warn-50/70 px-5 py-4 sm:flex-row"
        >
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-surface text-warn-600 shadow-soft">
              <MessageSquareQuote size={18} />
            </span>
            <div>
              <p className="text-[13.5px] font-bold text-ink">{t.dash.emptyTitle}</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-muted">{t.dash.emptyDesc}</p>
            </div>
          </div>
          <Link href="/kiosk" target="_blank" rel="noopener noreferrer" className="shrink-0">
            <Button variant="secondary" size="sm" icon={<MonitorPlay size={15} />}>
              {t.dash.quickKiosk}
            </Button>
          </Link>
        </motion.div>
      ) : null}

      {/* -------------------------------- KPIs ------------------------------- */}
      {kpis ? (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          <KpiCard
            label={t.dash.kpi.total}
            value={kpis.total.value}
            icon={<Hash size={19} />}
            tone="brand"
            delta={kpis.total.delta}
            deltaUnit="%"
            sub={`${t.dash.vsPrev} · ${formatNumber(kpis.total.prev)}`}
            delay={0.05}
          />
          <KpiCard
            label={t.dash.kpi.avg}
            value={kpis.avg.value}
            decimals={2}
            icon={<Star size={19} />}
            tone="gold"
            delta={kpis.avg.delta}
            deltaUnit="pt"
            sub={`${t.dash.kpiSub.outOf5} · ${t.dash.vsPrev}`}
            delay={0.1}
          />
          <KpiCard
            label={t.dash.kpi.positive}
            value={kpis.positive.value}
            decimals={1}
            suffix="%"
            icon={<ThumbsUp size={19} />}
            tone="brand"
            delta={kpis.positive.delta}
            deltaUnit="pt"
            sub={t.dash.kpiSub.positive}
            delay={0.15}
          />
          <KpiCard
            label={t.dash.kpi.negative}
            value={kpis.negative.value}
            decimals={1}
            suffix="%"
            icon={<ThumbsDown size={19} />}
            tone="danger"
            delta={kpis.negative.delta}
            deltaUnit="pt"
            invert
            sub={t.dash.kpiSub.negative}
            delay={0.2}
          />
          <KpiCard
            label={t.dash.kpi.today}
            value={kpis.today.value}
            icon={<CalendarDays size={19} />}
            tone="info"
            delta={kpis.today.delta}
            deltaUnit="%"
            sub={t.dash.kpiSub.today}
            delay={0.25}
          />
        </div>
      ) : null}

      {/* --------------------------- Trend + Donut -------------------------- */}
      {data ? (
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
          <ChartCard
            title={t.dash.trendTitle}
            subtitle={t.dash.trendSubtitle}
            icon={<TrendingUp size={18} />}
            className="lg:col-span-2"
            delay={0.08}
            action={
              <div className="hidden items-center gap-3 text-[11px] font-medium text-ink-muted sm:flex">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brand-600" />
                  {t.dash.satisfaction}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-gold-400" />
                  {t.analytics.positiveShare}
                </span>
              </div>
            }
          >
            <SatisfactionTrendChart data={data.trend} height={286} />
          </ChartCard>

          <ChartCard title={t.dash.distributionTitle} subtitle={t.dash.distributionSubtitle} icon={<Heart size={18} />} delay={0.14}>
            <RatingDonut distribution={data.distribution} total={data.kpis.total.value} height={220} />
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-canvas px-4 py-3">
              <span className="text-[12.5px] font-semibold text-ink-muted">{t.dash.avgScore}</span>
              <span className="inline-flex items-center gap-2">
                <Stars value={Math.round(data.kpis.avg.value)} size={13} />
                <span className="text-[16px] font-bold tabular text-ink">{formatNumber(data.kpis.avg.value, 2)}</span>
              </span>
            </div>
          </ChartCard>
        </div>
      ) : null}

      {/* ------------------- Services + Topics + Top branches ---------------- */}
      {data ? (
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
          {/* Service quality bars */}
          <ChartCard title={t.dash.serviceTitle} subtitle={t.dash.serviceSubtitle} icon={<Activity size={18} />} delay={0.06}>
            {hasData ? (
              <div className="space-y-5">
                {data.services.map((s, i) => {
                  const avg = s.avg ?? 0;
                  const pct = Math.max(0, Math.min(100, ((avg - 1) / 4) * 100));
                  const color = ratingColor(Math.round(avg));
                  const label = t.services[s.key];
                  return (
                    <motion.div
                      key={s.key}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, delay: 0.1 + i * 0.07, ease: EASE_OUT }}
                    >
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-[13px] font-semibold text-ink-soft">{label}</span>
                        <span className="inline-flex items-center gap-2">
                          <span className="text-[14px] font-bold tabular text-ink">{s.avg != null ? formatNumber(avg, 2) : '—'}</span>
                          <span className="text-[11px] font-medium text-ink-faint">/ 5</span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas ring-1 ring-inset ring-line/60">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.9, delay: 0.2 + i * 0.08, ease: EASE_OUT }}
                          className="h-full rounded-full"
                          style={{ background: `linear-gradient(90deg, ${color.main}CC, ${color.main})` }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
                <div className="flex items-center justify-between rounded-2xl bg-canvas px-4 py-2.5 text-[11.5px] font-medium text-ink-muted">
                  <span>{t.analytics.overall}</span>
                  <span className="font-bold tabular text-ink">{formatNumber(data.kpis.avg.value, 2)} / 5</span>
                </div>
              </div>
            ) : (
              <div className="flex h-[220px] flex-col items-center justify-center gap-2 text-center text-[12.5px] text-ink-faint">
                <Star size={22} className="text-ink-faint/60" />
                {t.dash.chartEmpty}
              </div>
            )}
          </ChartCard>

          {/* Top topics */}
          <ChartCard title={t.dash.tagsTitle} subtitle={t.dash.tagsSubtitle} icon={<MessageSquareQuote size={18} />} delay={0.12}>
            {hasData ? <TagBars items={data.tags} limit={6} showNegative /> : <div className="flex h-[220px] items-center justify-center text-center text-[12.5px] text-ink-faint">{t.dash.chartEmpty}</div>}
          </ChartCard>

          {/* Top branches */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18, ease: EASE_OUT }}
            className="card card-hover flex min-w-0 flex-col overflow-hidden"
          >
            <header className="flex items-start justify-between gap-3 px-5 pb-1 pt-5 sm:px-6 sm:pt-6">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gold-50 text-gold-700 ring-1 ring-gold-300/40">
                  <Trophy size={18} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15.5px] font-bold leading-6 text-ink">{t.dash.branchPerfTitle}</h2>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{t.dash.branchPerfSubtitle}</p>
                </div>
              </div>
            </header>
            <div className="flex-1 px-5 pb-5 pt-3 sm:px-6 sm:pb-6">
              {topBranches.length ? (
                <div className="space-y-3.5">
                  {topBranches.map((b, i) => {
                    const c = ratingColor(Math.round(b.avg ?? 3));
                    return (
                      <motion.div
                        key={b.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.22 + i * 0.05 }}
                        className="group"
                      >
                        <div className="mb-1.5 flex items-center gap-2.5">
                          <span
                            className={cn(
                              'grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-bold tabular',
                              i === 0 ? 'bg-gradient-to-br from-gold-200 to-gold-400 text-gold-900' : 'bg-canvas text-ink-muted ring-1 ring-line/70',
                            )}
                          >
                            {i + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-ink">{branchName(b, locale)}</p>
                            <p className="text-[10.5px] font-medium text-ink-faint" dir="ltr">
                              {b.code} · {t.dash.branchResponses.replace('{n}', formatNumber(b.count))}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5">
                            {b.weakest ? <span className="rounded-md bg-danger-50 px-1.5 py-0.5 text-[9.5px] font-bold text-danger-600">{t.dash.needsAttention}</span> : null}
                            <span className="text-[14px] font-bold tabular" style={{ color: c.deep }}>
                              {formatNumber(b.avg ?? 0, 2)}
                            </span>
                          </span>
                        </div>
                        <div className="ms-[38px] h-1.5 overflow-hidden rounded-full bg-canvas ring-1 ring-inset ring-line/50">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${b.width}%` }}
                            transition={{ duration: 0.85, delay: 0.3 + i * 0.05, ease: EASE_OUT }}
                            className="h-full rounded-full"
                            style={{ background: c.main }}
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                  <Link
                    href="/admin/analytics"
                    className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-brand-700 transition-colors hover:text-brand-800"
                  >
                    {t.common.viewAll}
                    <ArrowRight size={14} className="rtl:hidden" />
                    <ArrowLeft size={14} className="hidden rtl:inline" />
                  </Link>
                </div>
              ) : (
                <div className="flex h-[200px] flex-col items-center justify-center gap-2 text-center text-[12.5px] text-ink-faint">
                  <Trophy size={22} className="text-ink-faint/60" />
                  {t.dash.chartEmpty}
                </div>
              )}
            </div>
          </motion.section>
        </div>
      ) : null}

      {/* ---------------------------- Latest feedback ---------------------------- */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: EASE_OUT }}
          className="card card-hover flex min-w-0 flex-col overflow-hidden lg:col-span-2"
        >
          <header className="flex flex-wrap items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100/70">
                <MessageSquareQuote size={18} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15.5px] font-bold leading-6 text-ink">{t.dash.recentTitle}</h2>
                <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{t.dash.recentSubtitle}</p>
              </div>
            </div>
            <Link
              href="/admin/feedback"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-[12px] font-semibold text-ink-soft shadow-soft transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              {t.dash.seeAll}
              <ArrowUpRight size={14} className="rtl:-scale-x-100" />
            </Link>
          </header>

          <div className="flex-1 px-3 pb-4 pt-2 sm:px-4 sm:pb-5">
            {latest.loading && !latest.data ? (
              <div className="space-y-1 px-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-start gap-3 border-b border-line/60 py-3.5 last:border-0">
                    <Skeleton className="h-10 w-10 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-1/3" />
                      <Skeleton className="h-3 w-3/4" />
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : latest.data && latest.data.items.length > 0 ? (
              <ul className="divide-y divide-line/60">
                {latest.data.items.map((item, i) => {
                  const c = ratingColor(item.overall);
                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.06 * i, ease: EASE_OUT }}
                    >
                      <Link
                        href={`/admin/feedback?focus=${item.id}`}
                        className="group flex items-start gap-3 rounded-2xl px-2.5 py-3.5 transition-colors duration-200 hover:bg-brand-50/50"
                      >
                        <span
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-[14px] font-bold tabular ring-1"
                          style={{ backgroundColor: c.soft, color: c.deep, borderColor: c.main, boxShadow: `inset 0 0 0 1px ${c.main}22` }}
                        >
                          {item.overall}.0
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="truncate text-[13px] font-bold text-ink">
                              {branchName({ nameAr: item.branchNameAr, nameEn: item.branchNameEn }, locale)}
                            </span>
                            <span className="rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-ink-faint ring-1 ring-line/70" dir="ltr">
                              {item.branchCode}
                            </span>
                            <span className="text-[11px] font-medium text-ink-faint">· {timeAgo(item.createdAt, locale)}</span>
                          </div>
                          {item.comment ? (
                            <p className="mt-1 line-clamp-1 text-[12.5px] leading-relaxed text-ink-muted group-hover:text-ink-soft">{item.comment}</p>
                          ) : (
                            <p className="mt-1 inline-flex items-center gap-2 text-[12px] text-ink-faint">
                              <Stars value={item.overall} size={11} />
                              <span className="hidden sm:inline">{t.feedback.noComment}</span>
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <StatusBadge status={item.status} />
                          <RatingBadge value={item.overall} className="hidden sm:inline-flex" />
                        </div>
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
            ) : latest.error ? (
              <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
                <p className="text-[13px] font-medium text-ink-muted">{t.toasts.networkError}</p>
                <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={latest.reload}>
                  {t.common.retry}
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={<MessageSquareQuote size={28} />}
                title={t.feedback.emptyAllTitle}
                description={t.feedback.emptyAllDesc}
                action={
                  <Link href="/kiosk" target="_blank" rel="noopener noreferrer">
                    <Button variant="soft" size="sm" icon={<MonitorPlay size={15} />}>
                      {t.dash.quickKiosk}
                    </Button>
                  </Link>
                }
              />
            )}
          </div>
        </motion.section>

        {/* Active branches summary */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.18, ease: EASE_OUT }}
          className="card card-hover flex min-w-0 flex-col overflow-hidden"
        >
          <header className="flex items-start gap-3 px-5 pb-1 pt-5 sm:px-6 sm:pt-6">
            <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-info-50 text-info-600 ring-1 ring-info-100">
              <Sparkles size={18} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-bold leading-6 text-ink">{t.dash.kpi.activeBranches}</h2>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{t.dash.kpiSub.branchesOf.replace('{total}', formatNumber(kpis?.activeBranches.total ?? 0))}</p>
            </div>
          </header>
          <div className="flex flex-1 flex-col justify-between gap-5 px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
            <div className="flex items-end gap-3">
              <span className="text-[46px] font-bold leading-none tracking-tight text-ink">
                <AnimatedNumber value={kpis?.activeBranches.value ?? 0} duration={1.2} />
              </span>
              <span className="mb-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-bold text-brand-700">
                {t.dash.kpiSub.newInRange.replace('{n}', formatNumber(kpis?.activeBranches.newInRange ?? 0))}
              </span>
            </div>

            <div className="flex items-center gap-1.5" aria-hidden>
              {Array.from({ length: Math.max(1, kpis?.activeBranches.total ?? 0) }).map((_, i) => {
                const active = i < (kpis?.activeBranches.value ?? 0);
                return (
                  <motion.span
                    key={i}
                    initial={{ scaleY: 0.3, opacity: 0 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.15 + i * 0.05, ease: EASE_OUT }}
                    className={cn('h-9 flex-1 rounded-lg', active ? 'bg-gradient-to-t from-brand-600 to-brand-400' : 'bg-canvas ring-1 ring-inset ring-line')}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-canvas px-4 py-3">
                <p className="text-[11px] font-semibold text-ink-faint">{t.analytics.topService}</p>
                <p className="mt-1 truncate text-[13px] font-bold text-ink">
                  {data && hasData
                    ? (() => {
                        const best = [...data.services].filter((s) => s.avg != null).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0))[0];
                        return best ? t.services[best.key] : '—';
                      })()
                    : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-canvas px-4 py-3">
                <p className="text-[11px] font-semibold text-ink-faint">{t.dash.topBranch}</p>
                <p className="mt-1 truncate text-[13px] font-bold text-ink">{topBranches[0] ? branchName(topBranches[0], locale) : '—'}</p>
              </div>
            </div>

            <Link
              href="/admin/branches"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-brand-700 transition-colors hover:text-brand-800"
            >
              {t.nav.branches}
              <ArrowUpRight size={14} className="rtl:-scale-x-100" />
            </Link>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
