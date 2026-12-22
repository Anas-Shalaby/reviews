'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Star } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { EASE_OUT } from '@/lib/motion';
import { RATING_COLORS, ratingColor } from '@/lib/tags';
import type { AnalyticsData, BranchAnalytics, ServiceKey, TrendPoint } from '@/lib/types';
import { cn, formatKey, formatMonth, formatNumber } from '@/lib/utils';

const GRID = 'rgba(24, 96, 64, 0.12)';
const TICK = { fill: '#5d7a6a', fontSize: 11, fontWeight: 500 } as const;
const EMERALD = '#0f8a4f';
const MINT = '#14a76a';
const GOLD = '#b8892e';
const GOLD_LIGHT = '#d9b45a';
const GOLD_DEEP = '#8a6b23';
const CHART_INK = '#ffffff';
const CHART_BG = '#ffffff';
const AXIS_LINE = { axisLine: false, tickLine: false } as const;

/* ------------------------------------------------------------------ */
/* Chart frame (client mount + empty state)                            */
/* ------------------------------------------------------------------ */

export function ChartFrame({ height, children, empty }: { height: number; children?: ReactNode; empty?: boolean }) {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (empty) {
    return (
      <div style={{ height }} className="flex flex-col items-center justify-center gap-2.5 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-canvas text-ink-faint">
          <BarChart3 size={20} />
        </span>
        <p className="max-w-[260px] text-[12.5px] font-medium leading-relaxed text-ink-faint">{t.analytics.empty}</p>
      </div>
    );
  }
  if (!mounted) return <div style={{ height }} className="skeleton-shimmer rounded-2xl" aria-hidden />;
  return (
    <div style={{ height }} className="w-full">
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Custom tooltip                                                      */
/* ------------------------------------------------------------------ */

interface TipEntry {
  name?: string | number;
  value?: number | string | null;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

interface ChartTipProps {
  active?: boolean;
  payload?: TipEntry[];
  label?: string | number;
  kind?: 'trend' | 'volume' | 'monthly' | 'weekday';
}

function ChartTip({ active, payload, label, kind = 'trend' }: ChartTipProps) {
  const { t, locale } = useI18n();
  if (!active || !payload || !payload.length) return null;

  const title =
    kind === 'volume'
      ? formatKey(String(label), locale, 'full')
      : kind === 'monthly'
        ? formatMonth(String(label), locale, true)
        : kind === 'weekday'
          ? t.analytics.weekdays[Number(label)] ?? String(label)
          : formatKey(String(label), locale, 'full');

  return (
    <div className="min-w-[160px] rounded-2xl border border-line/80 bg-surface/95 px-3.5 py-2.5 shadow-float backdrop-blur">
      <p className="text-[12px] font-bold text-ink">{title}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry, i) => {
          if (entry.value == null) return null;
          const isCount = entry.dataKey === 'count';
          return (
            <div key={i} className="flex items-center justify-between gap-5 text-[12px]">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: entry.color ?? EMERALD }} />
                {entry.name}
              </span>
              <span className="font-bold text-ink tabular">
                {formatNumber(Number(entry.value), isCount ? 0 : 2)}
                {entry.dataKey === 'positive' ? '%' : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Satisfaction trend (area + positive share line)                     */
/* ------------------------------------------------------------------ */

export function SatisfactionTrendChart({ data, height = 280 }: { data: TrendPoint[]; height?: number }) {
  const { t, locale } = useI18n();
  const hasData = data.some((d) => d.avg != null);
  return (
    <ChartFrame height={height} empty={!hasData}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="ov-avg-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={EMERALD} stopOpacity={0.34} />
              <stop offset="100%" stopColor={EMERALD} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="ov-avg-stroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f8a4f" />
              <stop offset="100%" stopColor={MINT} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 6" stroke={GRID} vertical={false} />
          <XAxis
            dataKey="date"
            tick={TICK}
            {...AXIS_LINE}
            tickFormatter={(v: string) => formatKey(v, locale, 'dayMonthShort')}
            minTickGap={30}
            dy={6}
          />
          <YAxis yAxisId="avg" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={40} tick={TICK} {...AXIS_LINE} />
          <YAxis yAxisId="pos" orientation="right" domain={[0, 100]} hide />
          <Tooltip content={<ChartTip kind="trend" />} cursor={{ stroke: EMERALD, strokeOpacity: 0.3, strokeWidth: 1.5 }} />
          <Area
            yAxisId="avg"
            type="monotone"
            dataKey="avg"
            name={t.analytics.avgLabel}
            stroke="url(#ov-avg-stroke)"
            strokeWidth={2.6}
            fill="url(#ov-avg-fill)"
            connectNulls
            dot={false}
            activeDot={{ r: 5, fill: EMERALD, stroke: CHART_INK, strokeWidth: 2.5 }}
            animationDuration={1100}
          />
          <Line
            yAxisId="pos"
            type="monotone"
            dataKey="positive"
            name={`${t.analytics.positiveShare} %`}
            stroke={GOLD}
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
            connectNulls
            activeDot={{ r: 4, fill: GOLD, stroke: CHART_INK, strokeWidth: 2 }}
            animationDuration={1300}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Rating distribution donut                                           */
/* ------------------------------------------------------------------ */

export function RatingDonut({
  distribution,
  total,
  height = 200,
}: {
  distribution: { rating: number; count: number }[];
  total: number;
  height?: number;
}) {
  const { t } = useI18n();
  const empty = total === 0;
  const data = distribution.map((d) => ({
    name: t.kiosk.ratingLabels[d.rating as 1 | 2 | 3 | 4 | 5],
    rating: d.rating,
    value: d.count,
  }));

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-5">
      <div className="relative shrink-0" style={{ width: height, height }}>
        {empty ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-full border-[14px] border-canvas text-ink-faint">
            <Star size={22} />
          </div>
        ) : (
          <>
            <ChartFrame height={height}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="66%"
                    outerRadius="96%"
                    paddingAngle={2.5}
                    cornerRadius={7}
                    stroke="none"
                    startAngle={90}
                    endAngle={-270}
                    animationDuration={1000}
                  >
                    {data.map((d) => (
                      <Cell key={d.rating} fill={RATING_COLORS[d.rating]?.main ?? EMERALD} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTip />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartFrame>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[28px] font-bold leading-none text-ink tabular">{formatNumber(total)}</span>
              <span className="mt-1.5 text-[11px] font-medium text-ink-muted">{t.branches.responses}</span>
            </div>
          </>
        )}
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {[5, 4, 3, 2, 1].map((rating) => {
          const count = distribution.find((d) => d.rating === rating)?.count ?? 0;
          const pct = total > 0 ? (count / total) * 100 : 0;
          const c = RATING_COLORS[rating];
          return (
            <div key={rating} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.main }} />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink-soft">
                {t.kiosk.ratingLabels[rating as 1 | 2 | 3 | 4 | 5]}
              </span>
              <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-faint tabular">
                {formatNumber(count)}
                <Star size={10} className="text-gold-400" fill="currentColor" />
              </span>
              <span className="w-12 text-end text-[12.5px] font-bold text-ink tabular">{formatNumber(pct, 1)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Daily volume bars                                                   */
/* ------------------------------------------------------------------ */

export function VolumeBars({ data, height = 250 }: { data: AnalyticsData['volume']; height?: number }) {
  const { t, locale } = useI18n();
  const hasData = data.some((d) => d.count > 0);
  return (
    <ChartFrame height={height} empty={!hasData}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barCategoryGap="22%">
          <defs>
            <linearGradient id="vol-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={GOLD_LIGHT} />
              <stop offset="55%" stopColor={GOLD} />
              <stop offset="100%" stopColor={GOLD_DEEP} stopOpacity={0.9} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 6" stroke={GRID} vertical={false} />
          <XAxis
            dataKey="date"
            tick={TICK}
            {...AXIS_LINE}
            tickFormatter={(v: string) => formatKey(v, locale, 'dayMonthShort')}
            minTickGap={28}
            dy={6}
          />
          <YAxis allowDecimals={false} width={40} tick={TICK} {...AXIS_LINE} />
          <Tooltip content={<ChartTip kind="volume" />} cursor={{ fill: 'rgba(15, 138, 79, 0.06)', radius: 8 }} />
          <Bar
            dataKey="count"
            name={t.analytics.countLabel}
            fill="url(#vol-gold)"
            radius={[6, 6, 2, 2]}
            maxBarSize={26}
            animationDuration={900}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Monthly trend (area + positive line)                                */
/* ------------------------------------------------------------------ */

export function MonthlyTrendChart({ data, height = 250 }: { data: AnalyticsData['monthly']; height?: number }) {
  const { t, locale } = useI18n();
  const hasData = data.some((d) => d.avg != null);
  return (
    <ChartFrame height={height} empty={!hasData}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="month-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={EMERALD} stopOpacity={0.3} />
              <stop offset="100%" stopColor={EMERALD} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 6" stroke={GRID} vertical={false} />
          <XAxis
            dataKey="month"
            tick={TICK}
            {...AXIS_LINE}
            tickFormatter={(v: string) => formatMonth(v, locale, false)}
            dy={6}
          />
          <YAxis yAxisId="avg" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={40} tick={TICK} {...AXIS_LINE} />
          <YAxis yAxisId="pos" orientation="right" domain={[0, 100]} hide />
          <Tooltip content={<ChartTip kind="monthly" />} cursor={{ stroke: EMERALD, strokeOpacity: 0.3, strokeWidth: 1.5 }} />
          <Area
            yAxisId="avg"
            type="monotone"
            dataKey="avg"
            name={t.analytics.avgLabel}
            stroke={EMERALD}
            strokeWidth={2.6}
            fill="url(#month-fill)"
            dot={{ r: 3.5, fill: CHART_BG, stroke: EMERALD, strokeWidth: 2 }}
            activeDot={{ r: 5.5, fill: EMERALD, stroke: CHART_INK, strokeWidth: 2.5 }}
            animationDuration={1000}
          />
          <Line
            yAxisId="pos"
            type="monotone"
            dataKey="positive"
            name={`${t.analytics.positiveShare} %`}
            stroke={GOLD}
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ r: 3, fill: CHART_BG, stroke: GOLD, strokeWidth: 2 }}
            activeDot={{ r: 4.5, fill: GOLD, stroke: CHART_INK, strokeWidth: 2 }}
            animationDuration={1200}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Weekday activity (bars + avg line)                                  */
/* ------------------------------------------------------------------ */

export function WeekdayChart({ data, height = 250 }: { data: AnalyticsData['weekday']; height?: number }) {
  const { t } = useI18n();
  const hasData = data.some((d) => d.count > 0);
  return (
    <ChartFrame height={height} empty={!hasData}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 0, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="weekday-bar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={EMERALD} />
              <stop offset="100%" stopColor="#0f8a4f" stopOpacity={0.9} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 6" stroke={GRID} vertical={false} />
          <XAxis
            dataKey="weekday"
            tick={TICK}
            {...AXIS_LINE}
            tickFormatter={(v: number) => t.analytics.weekdaysShort[v] ?? ''}
            dy={6}
          />
          <YAxis yAxisId="count" allowDecimals={false} width={40} tick={TICK} {...AXIS_LINE} />
          <YAxis yAxisId="avg" orientation="right" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={28} tick={TICK} {...AXIS_LINE} />
          <Tooltip content={<ChartTip kind="weekday" />} cursor={{ fill: 'rgba(15, 138, 79, 0.06)', radius: 8 }} />
          <Bar
            yAxisId="count"
            dataKey="count"
            name={t.analytics.countLabel}
            fill="url(#weekday-bar)"
            radius={[8, 8, 2, 2]}
            maxBarSize={36}
            animationDuration={900}
          />
          <Line
            yAxisId="avg"
            type="monotone"
            dataKey="avg"
            name={t.analytics.avgLabel}
            stroke={GOLD}
            strokeWidth={2.4}
            dot={{ r: 3.5, fill: CHART_BG, stroke: GOLD, strokeWidth: 2 }}
            activeDot={{ r: 5.5, fill: GOLD, stroke: CHART_INK, strokeWidth: 2.5 }}
            connectNulls
            animationDuration={1100}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Peak hours donut                                                    */
/* ------------------------------------------------------------------ */

const SLOT_COLORS: Record<'morning' | 'afternoon' | 'evening', string> = {
  morning: GOLD,
  afternoon: EMERALD,
  evening: '#4fb8a4',
};

export function SlotsDonut({ data, height = 170 }: { data: AnalyticsData['timeSlots']; height?: number }) {
  const { t } = useI18n();
  const total = data.reduce((s, d) => s + d.count, 0);
  const best = [...data].sort((a, b) => b.count - a.count)[0];
  const chartData = data.map((d) => ({ name: t.analytics.slots[d.slot], value: d.count, slot: d.slot }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-5">
        <div className="relative shrink-0" style={{ width: height, height }}>
          {total === 0 ? (
            <div className="flex h-full w-full items-center justify-center rounded-full border-[12px] border-canvas text-[11px] font-medium text-ink-faint">
              —
            </div>
          ) : (
            <>
              <ChartFrame height={height}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="64%"
                      outerRadius="96%"
                      paddingAngle={3}
                      cornerRadius={6}
                      stroke="none"
                      startAngle={90}
                      endAngle={-270}
                      animationDuration={950}
                    >
                      {chartData.map((d) => (
                        <Cell key={d.slot} fill={SLOT_COLORS[d.slot]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTip kind="volume" />} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartFrame>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[22px] font-bold leading-none text-ink tabular">{formatNumber(total)}</span>
                <span className="mt-1 text-[10.5px] font-medium text-ink-muted">{t.analytics.countLabel}</span>
              </div>
            </>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2.5">
          {data.map((d) => {
            const pct = total > 0 ? (d.count / total) * 100 : 0;
            return (
              <div key={d.slot} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SLOT_COLORS[d.slot] }} />
                <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-ink-soft">{t.analytics.slots[d.slot]}</span>
                <span className="text-[11.5px] text-ink-faint tabular">{formatNumber(d.count)}</span>
                <span className="w-11 text-end text-[12.5px] font-bold text-ink tabular">{formatNumber(pct, 0)}%</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {data.map((d) => (
          <div key={d.slot} className="rounded-xl bg-canvas px-2.5 py-2 text-center">
            <p className="text-[11px] font-semibold text-ink-soft">{t.analytics.slots[d.slot]}</p>
            <p className="mt-0.5 text-[10px] text-ink-faint" dir="ltr">
              {t.analytics.slotsRange[d.slot]}
            </p>
          </div>
        ))}
      </div>
      {total > 0 && best ? (
        <p className="text-center text-[11.5px] text-ink-muted">
          {t.analytics.bestSlot}: <span className="font-bold text-ink">{t.analytics.slots[best.slot]}</span>
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Weekly activity heatmap                                             */
/* ------------------------------------------------------------------ */

export function WeekdayHeatmap({ data }: { data: AnalyticsData['weekHeatmap'] }) {
  const { t } = useI18n();
  const slots: ('morning' | 'afternoon' | 'evening')[] = ['morning', 'afternoon', 'evening'];
  const max = Math.max(1, ...data.map((d) => d.count));
  if (data.every((d) => d.count === 0)) {
    return <ChartFrame height={200} empty />;
  }
  const get = (weekday: number, slot: string) => data.find((d) => d.weekday === weekday && d.slot === slot)?.count ?? 0;

  return (
    <div>
      <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] gap-1.5 sm:grid-cols-[76px_repeat(7,minmax(0,1fr))] sm:gap-2">
        <span />
        {t.analytics.weekdaysShort.map((w) => (
          <span key={w} className="pb-1 text-center text-[10.5px] font-semibold text-ink-muted sm:text-[11.5px]">
            {w}
          </span>
        ))}
        {slots.map((slot, row) => (
          <div key={slot} className="contents">
            <span className="flex items-center text-[11px] font-semibold text-ink-soft sm:text-[12px]">
              {t.analytics.slots[slot]}
            </span>
            {[0, 1, 2, 3, 4, 5, 6].map((wd) => {
              const count = get(wd, slot);
              const intensity = count / max;
              const strong = intensity > 0.5;
              return (
                <motion.div
                  key={`${slot}-${wd}`}
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.03 * (row * 7 + wd), ease: EASE_OUT }}
                  whileHover={{ scale: 1.06 }}
                  title={`${t.analytics.weekdays[wd]} · ${t.analytics.slots[slot]} — ${formatNumber(count)}`}
                  className="flex h-10 items-center justify-center rounded-xl text-[11.5px] font-bold tabular transition-shadow hover:shadow-soft sm:h-12 sm:text-[12.5px]"
                  style={{
                    backgroundColor: count === 0 ? 'rgba(15, 36, 25, 0.05)' : `rgba(20, 167, 106, ${0.12 + intensity * 0.72})`,
                    color: count === 0 ? 'rgba(15, 36, 25, 0.3)' : strong ? '#ffffff' : '#0f2419',
                  }}
                >
                  {count === 0 ? '·' : formatNumber(count)}
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-end gap-2 text-[10.5px] font-medium text-ink-faint">
        <span>{t.analytics.weekdaysShort[5]}</span>
        <span className="h-2.5 w-2.5 rounded-[4px] bg-ink/10" />
        <span className="h-2.5 w-2.5 rounded-[4px] bg-brand-500/35" />
        <span className="h-2.5 w-2.5 rounded-[4px] bg-brand-500/60" />
        <span className="h-2.5 w-2.5 rounded-[4px] bg-brand-500" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tag bars (stacked negative / other)                                 */
/* ------------------------------------------------------------------ */

export function TagBars({
  items,
  limit = 8,
  showNegative = true,
}: {
  items: { tag: string; count: number; negative?: number }[];
  limit?: number;
  showNegative?: boolean;
}) {
  const { t } = useI18n();
  const list = items.slice(0, limit);
  if (!list.length) {
    return <p className="flex h-full min-h-[140px] items-center justify-center text-[12.5px] font-medium text-ink-faint">{t.analytics.empty}</p>;
  }
  const max = Math.max(1, list[0].count);
  return (
    <div className="space-y-3.5">
      {list.map((item, i) => {
        const neg = showNegative ? item.negative ?? 0 : 0;
        const label = (t.tags as Record<string, string>)[item.tag] ?? item.tag;
        const width = (item.count / max) * 100;
        return (
          <div key={item.tag}>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="truncate text-[12.5px] font-semibold text-ink-soft">{label}</span>
              <span className="shrink-0 text-[11.5px] text-ink-muted tabular">
                <span className="font-bold text-ink">{formatNumber(item.count)}</span> {t.dash.mentions}
                {showNegative && neg > 0 ? (
                  <span className="ms-2 font-semibold text-danger-600">
                    {formatNumber((neg / item.count) * 100, 0)}% {t.analytics.negativeShare}
                  </span>
                ) : null}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ink/[0.05]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${width}%` }}
                transition={{ duration: 0.8, delay: 0.04 * i, ease: EASE_OUT }}
                className="flex h-full overflow-hidden rounded-full"
              >
                {neg > 0 ? (
                  <span
                    className="h-full bg-gradient-to-r from-danger-500 to-danger-600"
                    style={{ width: `${(neg / item.count) * 100}%` }}
                  />
                ) : null}
                <span className="h-full flex-1 bg-gradient-to-r from-brand-900 to-brand-500" />
              </motion.div>
            </div>
          </div>
        );
      })}
      {showNegative && list.some((x) => (x.negative ?? 0) > 0) ? (
        <div className="flex items-center gap-4 pt-1 text-[10.5px] font-medium text-ink-faint">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            {t.dash.kpi.total}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-danger-500" />
            {t.analytics.negativeShare}
          </span>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Service quality by branch (table)                                   */
/* ------------------------------------------------------------------ */

const SERVICE_ORDER: ServiceKey[] = ['speed', 'staff', 'availability', 'cleanliness'];

export function ServiceByBranchTable({
  branches,
  overall,
}: {
  branches: BranchAnalytics[];
  overall: { key: ServiceKey; avg: number | null }[];
}) {
  const { t, locale } = useI18n();
  const rows = [...branches].sort((a, b) => {
    if (a.count === 0 && b.count === 0) return 0;
    if (a.count === 0) return 1;
    if (b.count === 0) return -1;
    return (b.avg ?? 0) - (a.avg ?? 0);
  });
  if (!rows.length) {
    return <p className="py-10 text-center text-[12.5px] font-medium text-ink-faint">{t.analytics.empty}</p>;
  }
  const overallMap = new Map(overall.map((s) => [s.key, s.avg]));

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <table className="w-full min-w-[680px] border-separate border-spacing-y-1.5 text-start">
        <thead>
          <tr className="text-[11.5px] font-semibold text-ink-muted">
            <th className="px-3 pb-1 text-start font-semibold">{t.common.branch}</th>
            {SERVICE_ORDER.map((key) => (
              <th key={key} className="px-3 pb-1 text-center font-semibold">
                {t.dash.serviceShort[key]}
              </th>
            ))}
            <th className="px-3 pb-1 text-end font-semibold">{t.analytics.avgLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b, i) => {
            const tone = b.avg != null ? ratingColor(Math.round(b.avg)) : null;
            return (
              <motion.tr
                key={b.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.03 * i, ease: EASE_OUT }}
                className="bg-canvas/70 [&>td]:bg-canvas/70 [&>td:first-child]:rounded-s-xl [&>td:last-child]:rounded-e-xl"
              >
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface text-[10px] font-bold text-brand-700 ring-1 ring-line">
                      {b.code}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-bold text-ink">
                        {locale === 'ar' ? b.nameAr : b.nameEn}
                      </p>
                      <p className="text-[10.5px] text-ink-faint">{t.branches.responses}: {formatNumber(b.count)}</p>
                    </div>
                  </div>
                </td>
                {SERVICE_ORDER.map((key) => {
                  const v = b.services[key];
                  const c = v != null ? ratingColor(Math.round(v)) : null;
                  return (
                    <td key={key} className="px-3 py-2.5">
                      <div className="mx-auto flex w-[104px] items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[0.06]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${v != null ? (v / 5) * 100 : 0}%` }}
                            transition={{ duration: 0.7, delay: 0.05 + i * 0.03, ease: EASE_OUT }}
                            className="h-full rounded-full"
                            style={{ background: c?.main ?? 'rgba(93, 122, 106, 0.25)' }}
                          />
                        </div>
                        <span className="w-8 text-[12px] font-bold text-ink tabular">{v != null ? formatNumber(v, 2) : '—'}</span>
                      </div>
                    </td>
                  );
                })}
                <td className="px-3 py-2.5 text-end">
                  {b.avg != null && tone ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-bold tabular"
                      style={{ backgroundColor: tone.soft, color: tone.deep }}
                    >
                      <Star size={10} fill="currentColor" />
                      {formatNumber(b.avg, 2)}
                    </span>
                  ) : (
                    <span className="text-[12px] font-semibold text-ink-faint">—</span>
                  )}
                </td>
              </motion.tr>
            );
          })}
          <tr className="[&>td]:bg-brand-950 [&>td]:text-gold-200 [&>td:first-child]:rounded-s-xl [&>td:last-child]:rounded-e-xl">
            <td className="px-3 py-2.5 text-[12.5px] font-bold">{t.analytics.overall}</td>
            {SERVICE_ORDER.map((key) => {
              const v = overallMap.get(key) ?? null;
              return (
                <td key={key} className="px-3 py-2.5 text-center text-[12.5px] font-bold text-gold-200 tabular">
                  {v != null ? formatNumber(v, 2) : '—'}
                </td>
              );
            })}
            <td className="px-3 py-2.5 text-end text-[12.5px] font-bold text-gold-200 tabular">
              {(() => {
                const vals = overall.map((s) => s.avg).filter((v): v is number => v != null);
                return vals.length ? formatNumber(vals.reduce((a, b) => a + b, 0) / vals.length, 2) : '—';
              })()}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sparkline                                                           */
/* ------------------------------------------------------------------ */

export function Sparkline({
  values,
  className,
  stroke = EMERALD,
}: {
  values: number[];
  className?: string;
  stroke?: string;
}) {
  const id = `spark-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const pts = values.length ? values : [0];
  const w = 100;
  const h = 32;
  const padX = 2;
  const padY = 4;
  const x = (i: number) => (pts.length <= 1 ? w / 2 : padX + (i / (pts.length - 1)) * (w - padX * 2));
  const y = (v: number) => h - padY - ((Math.min(5, Math.max(1, v)) - 1) / 4) * (h - padY * 2 - 2);

  const segments: { x: number; y: number; i: number }[][] = [];
  let cur: { x: number; y: number; i: number }[] = [];
  pts.forEach((v, i) => {
    if (v > 0) cur.push({ x: x(i), y: y(v), i });
    else if (cur.length) {
      segments.push(cur);
      cur = [];
    }
  });
  if (cur.length) segments.push(cur);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn('h-8 w-full overflow-visible', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.26} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      {segments.map((seg, idx) => {
        const d = seg.map((p, j) => `${j === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const lastSeg = idx === segments.length - 1;
        return (
          <g key={idx}>
            {lastSeg && seg.length > 1 ? (
              <path
                d={`${d} L${seg[seg.length - 1].x.toFixed(1)} ${h} L${seg[0].x.toFixed(1)} ${h} Z`}
                fill={`url(#${id})`}
              />
            ) : null}
            {seg.length > 1 ? (
              <path
                d={d}
                fill="none"
                stroke={stroke}
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ) : (
              <circle cx={seg[0].x} cy={seg[0].y} r="1.7" fill={stroke} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Compact legend chip used next to chart headers. */
export function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
