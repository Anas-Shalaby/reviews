'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Clock,
  Flame,
  Hash,
  Loader2,
  MonitorPlay,
  PieChart,
  RefreshCw,
  Sparkles,
  Star,
  Store,
  Tags,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react';
import { branchName, useI18n } from '@/components/providers/i18n-provider';
import { ChartCard, DeltaPill, PageHeader } from '@/components/admin/ui';
import {
  MonthlyTrendChart,
  ServiceByBranchTable,
  SlotsDonut,
  TagBars,
  VolumeBars,
  WeekdayChart,
  WeekdayHeatmap,
} from '@/components/admin/charts';
import { Skeleton } from '@/components/ui/feedback-ui';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/form';
import { Segmented } from '@/components/ui/segmented';
import { useApi } from '@/lib/use-api';
import { EASE_OUT } from '@/lib/motion';
import { cn, formatNumber } from '@/lib/utils';
import type { AnalyticsData } from '@/lib/types';

type RangeValue = '7' | '30' | '90' | '180';

interface BranchOption {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
}

const KPI_TONES = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-100',
  gold: 'bg-gold-50 text-gold-700 ring-gold-300/45',
  info: 'bg-info-50 text-info-600 ring-info-100',
  danger: 'bg-danger-50 text-danger-600 ring-danger-100',
} as const;

function MiniStat({
  label,
  value,
  decimals = 0,
  suffix = '',
  icon,
  tone,
  delta,
  unit,
  invert,
  delay,
}: {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  icon: React.ReactNode;
  tone: keyof typeof KPI_TONES;
  delta?: number | null;
  unit?: '%' | 'pt';
  invert?: boolean;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
      className="card card-hover flex items-center gap-3.5 p-4"
    >
      <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-2xl ring-1', KPI_TONES[tone])}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11.5px] font-semibold text-ink-muted">{label}</p>
        <p className="mt-0.5 flex items-baseline gap-1 text-[22px] font-bold leading-none tracking-tight text-ink">
          {formatNumber(value, decimals)}
          {suffix ? <span className="text-[12.5px] font-bold text-ink-muted">{suffix}</span> : null}
        </p>
      </div>
      {delta !== undefined ? <DeltaPill value={delta ?? null} unit={unit ?? '%'} invert={invert} className="self-start" /> : null}
    </motion.div>
  );
}

export function AnalyticsView() {
  const { t, locale } = useI18n();
  const [range, setRange] = useState<RangeValue>('30');
  const [branchId, setBranchId] = useState<string>('');

  const qs = useMemo(() => {
    const p = new URLSearchParams({ range });
    if (branchId) p.set('branchId', branchId);
    return p.toString();
  }, [range, branchId]);

  const { data, loading, refreshing, error, reload } = useApi<AnalyticsData>(`/api/analytics?${qs}`);
  const branchesApi = useApi<{ branches: BranchOption[] }>('/api/branches');

  const rangeOptions = (['7', '30', '90', '180'] as RangeValue[]).map((v) => ({ value: v, label: t.dash.range[v] }));

  const branchOptions = useMemo(
    () => [
      { value: '', label: t.common.allBranches, icon: <Store size={15} /> },
      ...(branchesApi.data?.branches ?? []).map((b) => ({ value: String(b.id), label: `${branchName(b, locale)} (${b.code})` })),
    ],
    [branchesApi.data, locale, t.common.allBranches],
  );

  const insights = useMemo(() => {
    if (!data) return null;
    const total = data.kpis.total.value;
    const bestDay = [...data.weekday].sort((a, b) => b.count - a.count)[0];
    const bestSlot = [...data.timeSlots].sort((a, b) => b.count - a.count)[0];
    const topService = [...data.services].filter((s) => s.avg != null).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0))[0] ?? null;
    const topTag = data.tags[0] ?? null;
    return { total, bestDay, bestSlot, topService, topTag };
  }, [data]);

  const empty = !!data && data.kpis.total.value === 0;

  /* ------------------------------ Loading ------------------------------ */
  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-9 w-60" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-11 w-[240px] rounded-xl" />
            <Skeleton className="h-11 w-[170px] rounded-xl" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="card flex items-center gap-3.5 p-4">
              <Skeleton className="h-11 w-11 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-5 h-[240px] w-full rounded-2xl" />
          </div>
          <div className="card p-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="mx-auto mt-5 h-[170px] w-[170px] rounded-full" />
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-5 h-[240px] w-full rounded-2xl" />
          </div>
          <div className="card p-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="mt-5 h-[240px] w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------- Error ------------------------------- */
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
    <div className="space-y-5">
      <PageHeader
        title={t.analytics.title}
        subtitle={t.analytics.subtitle}
        eyebrow={t.nav.analytics}
        actions={
          <>
            <div className="scrollbar-none max-w-full overflow-x-auto">
              <Segmented options={rangeOptions} value={range} onChange={setRange} ariaLabel={t.dash.range['30']} />
            </div>
            <div className="w-[180px]">
              <Select
                options={branchOptions}
                value={branchId}
                onChange={setBranchId}
                size="sm"
                aria-label={t.common.branch}
                icon={<Store size={15} />}
              />
            </div>
            <button
              type="button"
              onClick={reload}
              disabled={loading || refreshing}
              aria-label={t.common.retry}
              title={t.common.retry}
              className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-soft transition-colors hover:border-brand-500/60 hover:text-brand-700 disabled:opacity-50"
            >
              <RefreshCw size={16} className={cn(refreshing && 'animate-spin')} />
            </button>
          </>
        }
      />

      {empty ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-warn-100 bg-warn-50/70 px-5 py-4 sm:flex-row"
        >
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-surface text-warn-600 shadow-soft">
              <BarChart3 size={18} />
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

      {/* --------------------------- Compact stat strip --------------------------- */}
      {data ? (
        <div className={cn('grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-5', refreshing && 'opacity-70 transition-opacity')}>
          <MiniStat label={t.dash.kpi.total} value={data.kpis.total.value} icon={<Hash size={18} />} tone="brand" delta={data.kpis.total.delta} unit="%" delay={0.02} />
          <MiniStat label={t.dash.kpi.avg} value={data.kpis.avg.value} decimals={2} suffix="/ 5" icon={<Star size={18} />} tone="gold" delta={data.kpis.avg.delta} unit="pt" delay={0.06} />
          <MiniStat label={t.dash.kpi.positive} value={data.kpis.positive.value} decimals={1} suffix="%" icon={<ThumbsUp size={18} />} tone="brand" delta={data.kpis.positive.delta} unit="pt" delay={0.1} />
          <MiniStat label={t.dash.kpi.negative} value={data.kpis.negative.value} decimals={1} suffix="%" icon={<ThumbsDown size={18} />} tone="danger" delta={data.kpis.negative.delta} unit="pt" invert delay={0.14} />
          <MiniStat label={t.dash.kpi.today} value={data.kpis.today.value} icon={<CalendarDays size={18} />} tone="info" delta={data.kpis.today.delta} unit="%" delay={0.18} />
        </div>
      ) : null}

      {data ? (
        <div className={cn('space-y-5 transition-opacity duration-300', refreshing && 'opacity-70')}>
          {/* Volume + slots */}
          <div className="grid gap-5 lg:grid-cols-3">
            <ChartCard title={t.analytics.volumeTitle} subtitle={t.analytics.volumeSubtitle} icon={<BarChart3 size={18} />} className="lg:col-span-2" delay={0.05}>
              <VolumeBars data={data.volume} height={252} />
            </ChartCard>
            <ChartCard title={t.analytics.slotsTitle} subtitle={t.analytics.slotsSub} icon={<Clock size={18} />} delay={0.1}>
              <SlotsDonut data={data.timeSlots} height={176} />
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-canvas px-4 py-2.5 text-[12px]">
                <span className="font-semibold text-ink-muted">{t.analytics.bestSlot}</span>
                <span className="font-bold text-brand-700">
                  {insights && insights.bestSlot && insights.bestSlot.count > 0 ? t.analytics.slots[insights.bestSlot.slot] : '—'}
                </span>
              </div>
            </ChartCard>
          </div>

          {/* Monthly + weekday */}
          <div className="grid gap-5 lg:grid-cols-3">
            <ChartCard title={t.analytics.monthlyTitle} subtitle={t.analytics.monthlySubtitle} icon={<TrendingUp size={18} />} className="lg:col-span-2" delay={0.05}>
              <MonthlyTrendChart data={data.monthly} height={256} />
            </ChartCard>
            <ChartCard title={t.analytics.weekdayTitle} subtitle={t.analytics.weekdaySub} icon={<CalendarDays size={18} />} delay={0.1}>
              <WeekdayChart data={data.weekday} height={256} />
            </ChartCard>
          </div>

          {/* Heatmap + tags */}
          <div className="grid gap-5 lg:grid-cols-3">
            <ChartCard
              title={t.analytics.heatmapTitle}
              subtitle={t.analytics.heatmapSub}
              icon={<Flame size={18} />}
              className="lg:col-span-2"
              delay={0.05}
              action={
                insights && insights.bestDay && insights.bestDay.count > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-200 bg-gold-50 px-2.5 py-1 text-[11px] font-bold text-gold-700">
                    <Sparkles size={12} />
                    {t.analytics.bestDay}: {t.analytics.weekdays[insights.bestDay.weekday]}
                  </span>
                ) : null
              }
            >
              <WeekdayHeatmap data={data.weekHeatmap} />
            </ChartCard>

            <ChartCard
              title={t.analytics.tagsTitle}
              subtitle={t.analytics.tagsSub}
              icon={<Tags size={18} />}
              delay={0.1}
              action={
                insights?.topTag ? (
                  <span className="hidden items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 sm:inline-flex">
                    {(t.tags as Record<string, string>)[insights.topTag.tag] ?? insights.topTag.tag}
                  </span>
                ) : null
              }
            >
              <TagBars items={data.tags} limit={6} showNegative />
            </ChartCard>
          </div>

          {/* Service by branch table */}
          <ChartCard
            title={t.analytics.servicesByBranch}
            subtitle={t.analytics.servicesByBranchSub}
            icon={<PieChart size={18} />}
            delay={0.05}
            action={
              insights?.topService ? (
                <span className="hidden items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 sm:inline-flex">
                  <Sparkles size={12} />
                  {t.analytics.topService}: {t.services[insights.topService.key]}
                </span>
              ) : null
            }
          >
            <ServiceByBranchTable branches={data.branches} overall={data.services} />
            <p className="mt-3 flex items-center gap-1.5 px-1 text-[11.5px] text-ink-faint">
              <Activity size={13} />
              {t.dash.range[range]} · {t.dash.vsPrev}
            </p>
          </ChartCard>
        </div>
      ) : null}
    </div>
  );
}
