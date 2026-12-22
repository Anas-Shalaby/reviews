'use client';

import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  FileText,
  HeartPulse,
  MessageSquareQuote,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Tag,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { branchName, useI18n } from '@/components/providers/i18n-provider';
import { RATING_COLORS, ratingColor } from '@/lib/tags';
import { cn, formatDateTime, formatNumber } from '@/lib/utils';
import type { ReportSummary, ServiceKey } from '@/lib/types';

export type ReportType = 'summary' | 'detailed' | 'branches';

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function SectionTitle({
  icon,
  children,
  aside,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-line pb-2">
      <h3 className="flex items-center gap-2 text-[13.5px] font-bold text-ink">
        <span className="text-brand-600">{icon}</span>
        {children}
      </h3>
      {aside ? <span className="text-[10.5px] font-semibold text-ink-faint">{aside}</span> : null}
    </div>
  );
}

function DeltaText({ value, unit, invert }: { value: number | null; unit?: string; invert?: boolean }) {
  if (value == null || !Number.isFinite(value)) return <span className="text-ink-faint">—</span>;
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return <span className="text-ink-muted">0{unit ? ` ${unit}` : ''}</span>;
  const good = invert ? rounded < 0 : rounded > 0;
  const Icon = rounded > 0 ? TrendingUp : TrendingDown;
  return (
    <span className={cn('inline-flex items-center gap-1 font-bold', good ? 'text-brand-700' : 'text-danger-600')}>
      <Icon size={11} />
      {formatNumber(Math.abs(rounded), Number.isInteger(Math.abs(rounded)) ? 0 : 1)}
      {unit ? ` ${unit}` : ''}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Report document (preview + print)                                   */
/* ------------------------------------------------------------------ */

export function ReportDocument({ summary, type }: { summary: ReportSummary; type: ReportType }) {
  const { t, locale } = useI18n();
  const { totals, range, branch, services, distribution, branches, tags, comments, records } = summary;

  const nameOf = (b: { nameAr: string; nameEn: string }) => branchName({ nameAr: b.nameAr, nameEn: b.nameEn }, locale);
  const branchLabel = branch ? `${nameOf(branch)} (${branch.code})` : t.common.allBranches;
  const periodLabel = `${range.from}  →  ${range.to}`;
  const generated = formatDateTime(summary.generatedAt, locale, 'long');

  const totalDeltaPct = totals.prevTotal > 0 ? ((totals.total - totals.prevTotal) / totals.prevTotal) * 100 : null;
  const avgDelta =
    totals.avg != null && totals.prevAvg != null ? Math.round((totals.avg - totals.prevAvg) * 100) / 100 : null;

  /* ------------------------------ Insights ------------------------------ */
  const insights: string[] = [];
  if (totals.total > 0 && totals.avg != null) {
    insights.push(
      t.reports.insightTotal
        .replace('{total}', formatNumber(totals.total))
        .replace('{avg}', formatNumber(totals.avg, 2)),
    );
    if (avgDelta != null && Math.abs(avgDelta) >= 0.05) {
      insights.push(
        (avgDelta > 0 ? t.reports.insightAvgUp : t.reports.insightAvgDown).replace(
          '{v}',
          formatNumber(Math.abs(avgDelta), 2),
        ),
      );
    }

    const rated = branches.filter((b) => b.avg != null && b.count > 0).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0));
    if (type !== 'detailed' && rated.length > 0) {
      const top = rated[0];
      const low = rated[rated.length - 1];
      insights.push(
        t.reports.insightTopBranch
          .replace('{branch}', nameOf(top))
          .replace('{avg}', formatNumber(top.avg ?? 0, 2)),
      );
      if (rated.length > 1 && (low.avg ?? 5) < 3.8 && (top.avg ?? 0) - (low.avg ?? 0) >= 0.4) {
        insights.push(
          t.reports.insightAttention
            .replace('{branch}', nameOf(low))
            .replace('{avg}', formatNumber(low.avg ?? 0, 2)),
        );
      }
    }

    const ratedServices = services.filter((s): s is { key: ServiceKey; avg: number } => s.avg != null);
    if (ratedServices.length > 0) {
      const sorted = [...ratedServices].sort((a, b) => b.avg - a.avg);
      insights.push(
        t.reports.insightServiceTop
          .replace('{service}', t.services[sorted[0].key])
          .replace('{avg}', formatNumber(sorted[0].avg, 2)),
      );
      const lowest = sorted[sorted.length - 1];
      if (sorted.length > 1 && sorted[0].avg - lowest.avg >= 0.2) {
        insights.push(
          t.reports.insightServiceLow
            .replace('{service}', t.services[lowest.key])
            .replace('{avg}', formatNumber(lowest.avg, 2)),
        );
      }
    }

    if (totals.negative > 0) {
      insights.push(t.reports.insightNegative.replace('{pct}', formatNumber(totals.negative, 1)));
    }
  }
  if (insights.length === 0) insights.push(t.reports.insightNone);

  const sortedDistribution = [...distribution].sort((a, b) => b.rating - a.rating);
  const maxTag = Math.max(1, ...tags.map((x) => x.count));
  const rankedBranches = [...branches].sort((a, b) => {
    const aa = a.avg ?? -1;
    const bb = b.avg ?? -1;
    return bb - aa;
  });
  const visibleComments = comments.filter((c) => c.comment && c.comment.trim()).slice(0, 6);
  const detailRecords = records ?? [];

  return (
    <article
      className="report-doc overflow-hidden rounded-3xl bg-surface text-ink shadow-card ring-1 ring-line/70 print:rounded-none print:shadow-none print:ring-0"
      style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
    >
      {/* ------------------------------ Masthead ------------------------------ */}
      <header
        className="relative overflow-hidden px-6 pb-7 pt-6 text-white sm:px-8 sm:pb-8 sm:pt-7"
        style={{ backgroundColor: '#06180f', color: '#eef7f1' }}
      >
        <div
          className="pointer-events-none absolute -end-16 -top-20 h-64 w-64 rounded-full opacity-40 blur-3xl"
          style={{ backgroundColor: '#0f8a4f' }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 start-1/3 h-56 w-56 rounded-full opacity-25 blur-3xl"
          style={{ backgroundColor: '#d9b45a' }}
          aria-hidden
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-[86px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1"
              style={{ border: '1px solid rgba(217,180,90,0.45)' }}
            >
              <img src="/logo.jpg" alt="" draggable={false} className="h-full w-full object-contain" />
            </span>
            <div>
              <p className="text-[15px] font-bold leading-tight" style={{ color: '#eef7f1' }}>
                {locale === 'ar' ? 'صيدليات HMR' : 'HMR Pharmacies'}
              </p>
              <p className="mt-0.5 text-[10.5px] font-medium" style={{ color: 'rgba(246,221,152,0.9)' }}>
                {t.reports.reportOrg}
              </p>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#f6dd98', borderColor: 'rgba(217,180,90,0.35)' }}
          >
            <ShieldCheck size={12} />
            {t.reports.confidential}
          </span>
        </div>

        <div className="relative mt-7">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em]" style={{ color: '#f6dd98' }}>
            {t.nav.reports}
          </p>
          <h1 className="mt-1.5 text-[26px] font-bold leading-tight sm:text-[30px]" style={{ color: '#eef7f1' }}>
            {t.reports.reportTitle}
          </h1>
          <p className="mt-1 text-[12.5px] font-semibold" style={{ color: 'rgba(246,221,152,0.95)' }}>
            {type === 'summary'
              ? t.reports.typeSummary
              : type === 'detailed'
                ? t.reports.typeDetailed
                : t.reports.typeBranches}
          </p>

          <div className="mt-5 grid gap-2.5 text-[11.5px] sm:grid-cols-3">
            <div className="rounded-xl px-3.5 py-2.5" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <p className="font-semibold" style={{ color: 'rgba(238,247,241,0.6)' }}>
                {t.reports.period}
              </p>
              <p className="mt-0.5 font-bold tabular" dir="ltr" style={{ color: '#eef7f1' }}>
                {periodLabel}
              </p>
            </div>
            <div className="rounded-xl px-3.5 py-2.5" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <p className="font-semibold" style={{ color: 'rgba(238,247,241,0.6)' }}>
                {t.reports.branchLabel}
              </p>
              <p className="mt-0.5 truncate font-bold" style={{ color: '#eef7f1' }}>
                {branchLabel}
              </p>
            </div>
            <div className="rounded-xl px-3.5 py-2.5" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <p className="font-semibold" style={{ color: 'rgba(238,247,241,0.6)' }}>
                {t.reports.generatedAt}
              </p>
              <p className="mt-0.5 truncate font-bold" style={{ color: '#eef7f1' }}>
                {generated}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="space-y-7 px-6 py-7 sm:px-8 sm:py-8">
        {/* ------------------------------ KPI row ------------------------------ */}
        {totals.total > 0 ? (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-line bg-canvas/40 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-muted">
                <Users size={12} className="text-brand-600" />
                {t.reports.totalResponses}
              </p>
              <p className="mt-1.5 text-[25px] font-bold leading-none tracking-tight tabular text-ink">
                {formatNumber(totals.total)}
              </p>
              <p className="mt-2 text-[10.5px] font-medium text-ink-muted">
                <DeltaText value={totalDeltaPct} unit="%" /> <span className="text-ink-faint">{t.reports.vsPrev}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-canvas/40 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-muted">
                <Star size={12} className="text-gold-600" />
                {t.reports.avgSatisfaction}
              </p>
              <p className="mt-1.5 flex items-baseline gap-1 text-[25px] font-bold leading-none tracking-tight tabular text-brand-700">
                {totals.avg != null ? formatNumber(totals.avg, 2) : '—'}
                <span className="text-[11px] font-semibold text-ink-faint">/ 5</span>
              </p>
              <p className="mt-2 text-[10.5px] font-medium text-ink-muted">
                <DeltaText value={avgDelta} unit="pt" /> <span className="text-ink-faint">{t.reports.vsPrev}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-canvas/40 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-muted">
                <CheckCircle2 size={12} className="text-brand-600" />
                {t.reports.positiveRatio}
              </p>
              <p className="mt-1.5 text-[25px] font-bold leading-none tracking-tight tabular text-brand-700">
                {formatNumber(totals.positive, 1)}
                <span className="text-[13px] font-bold">%</span>
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.07]">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, totals.positive)}%` }} />
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-canvas/40 px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink-muted">
                <TrendingDown size={12} className="text-danger-500" />
                {t.reports.negativeRatio}
              </p>
              <p className="mt-1.5 text-[25px] font-bold leading-none tracking-tight tabular text-danger-600">
                {formatNumber(totals.negative, 1)}
                <span className="text-[13px] font-bold">%</span>
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.07]">
                <div className="h-full rounded-full bg-danger-500" style={{ width: `${Math.min(100, Math.max(totals.negative > 0 ? 3 : 0, totals.negative))}%` }} />
              </div>
            </div>
          </section>
        ) : null}

        {/* ------------------------------ Insights ------------------------------ */}
        <section className="break-inside-avoid">
          <SectionTitle icon={<Sparkles size={16} />}>{t.reports.sectionSummary}</SectionTitle>
          <div className="rounded-2xl border border-brand-100/80 bg-brand-50/50 px-4 py-3.5 sm:px-5">
            <ul className="space-y-2.5">
              {insights.map((line, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[12.5px] leading-[1.85] text-ink-soft">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ------------------------------ Services + Distribution ------------------------------ */}
        {totals.total > 0 ? (
          <div className={cn('grid gap-7', type === 'summary' ? 'md:grid-cols-2' : 'md:grid-cols-2')}>
            <section className="break-inside-avoid">
              <SectionTitle icon={<BarChart3 size={16} />} aside={t.reports.avgSatisfaction}>
                {t.reports.sectionServices}
              </SectionTitle>
              <div className="space-y-3.5">
                {services.map((s) => {
                  const v = s.avg;
                  const c = ratingColor(v != null ? Math.round(v) : 3);
                  return (
                    <div key={s.key}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-ink-soft">{t.services[s.key]}</span>
                        <span className="font-bold tabular" style={{ color: c.deep }}>
                          {v != null ? `${formatNumber(v, 2)} / 5` : '—'}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-ink/[0.06]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${v != null ? Math.max(4, Math.min(100, (v / 5) * 100)) : 0}%`, backgroundColor: c.main }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="break-inside-avoid">
              <SectionTitle icon={<BarChart3 size={16} />} aside={t.reports.sectionDistribution}>
                {t.reports.sectionDistribution}
              </SectionTitle>
              <div className="space-y-2.5">
                {sortedDistribution.map((d) => {
                  const c = RATING_COLORS[d.rating] ?? RATING_COLORS[3];
                  return (
                    <div key={d.rating} className="flex items-center gap-3 text-[12px]">
                      <span className="flex w-[62px] shrink-0 items-center gap-1 font-bold tabular text-ink-soft">
                        {formatNumber(d.rating, 0)}
                        <Star size={11} style={{ color: c.main, fill: c.main }} />
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/[0.06]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, d.pct)}%`, backgroundColor: c.main }}
                        />
                      </div>
                      <span className="w-[64px] shrink-0 text-end text-[11.5px] font-semibold tabular text-ink-muted">
                        {formatNumber(d.count)} · {formatNumber(d.pct, d.pct % 1 === 0 ? 0 : 1)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : null}

        {/* ------------------------------ Branches table ------------------------------ */}
        {type !== 'detailed' && rankedBranches.length > 0 ? (
          <section className="break-inside-avoid">
            <SectionTitle icon={<Store size={16} />} aside={t.reports.sectionBranches}>
              {t.reports.sectionBranches}
            </SectionTitle>
            <div className="overflow-hidden rounded-2xl border border-line">
              <table className="w-full border-collapse text-start">
                <thead>
                  <tr className="bg-canvas text-[10.5px] font-bold text-ink-muted">
                    <th className="px-3 py-2.5 text-start font-bold">{t.reports.branchLabel}</th>
                    <th className="px-2 py-2.5 text-center font-bold">{t.reports.totalResponses}</th>
                    <th className="px-2 py-2.5 text-center font-bold">{t.reports.avgSatisfaction}</th>
                    <th className="px-2 py-2.5 text-center font-bold">{t.reports.positiveRatio}</th>
                    <th className="hidden px-2 py-2.5 text-center font-bold sm:table-cell">{t.reports.negativeRatio}</th>
                    <th className="px-3 py-2.5 text-start font-bold">{t.reports.responseRate}</th>
                  </tr>
                </thead>
                <tbody>
                  {rankedBranches.map((b, i) => {
                    const c = b.avg != null ? ratingColor(Math.round(b.avg)) : null;
                    return (
                      <tr key={b.id} className="border-t border-line/70 text-[11.5px]">
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'grid h-5 w-5 shrink-0 place-items-center rounded-md text-[9.5px] font-bold tabular',
                                i === 0 && 'bg-gold-100 text-gold-700',
                                i === 1 && 'bg-ink/[0.07] text-ink-soft',
                                i === 2 && 'bg-gold-500/15 text-gold-700',
                                i > 2 && 'bg-canvas text-ink-faint',
                              )}
                            >
                              {formatNumber(i + 1)}
                            </span>
                            <span className="font-semibold text-ink">{nameOf(b)}</span>
                            <span className="rounded bg-canvas px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide text-ink-faint" dir="ltr">
                              {b.code}
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-center font-bold tabular text-ink-soft">{formatNumber(b.count)}</td>
                        <td className="px-2 py-2.5 text-center font-bold tabular" style={{ color: c?.deep }}>
                          {b.avg != null ? formatNumber(b.avg, 2) : '—'}
                        </td>
                        <td className="px-2 py-2.5 text-center font-semibold tabular text-brand-700">
                          {b.positive != null ? `${formatNumber(b.positive, 0)}%` : '—'}
                        </td>
                        <td className="hidden px-2 py-2.5 text-center font-semibold tabular text-danger-600 sm:table-cell">
                          {b.negative != null ? `${formatNumber(b.negative, 0)}%` : '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="h-1.5 w-full min-w-[70px] overflow-hidden rounded-full bg-ink/[0.06]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${b.avg != null ? Math.max(4, Math.min(100, (b.avg / 5) * 100)) : 0}%`,
                                backgroundColor: c?.main ?? 'rgba(166, 192, 178, 0.3)',
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {/* ------------------------------ Tags ------------------------------ */}
        {tags.length > 0 ? (
          <section className="break-inside-avoid">
            <SectionTitle icon={<Tag size={16} />} aside={t.reports.topTags}>
              {t.reports.sectionTags}
            </SectionTitle>
            <div className="grid gap-x-7 gap-y-3 sm:grid-cols-2">
              {tags.map((tag) => (
                <div key={tag.tag} className="flex items-center gap-3 text-[11.5px]">
                  <span className="w-[110px] shrink-0 truncate font-semibold text-ink-soft">
                    {(t.tags as Record<string, string>)[tag.tag] ?? tag.tag}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-900 to-brand-500"
                      style={{ width: `${Math.max(5, (tag.count / maxTag) * 100)}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-end font-bold tabular text-ink-muted">{formatNumber(tag.count)}</span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* ------------------------------ Comments ------------------------------ */}
        {type !== 'detailed' && totals.total > 0 ? (
          <section className="break-inside-avoid">
            <SectionTitle icon={<MessageSquareQuote size={16} />}>{t.reports.sectionComments}</SectionTitle>
            {visibleComments.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-4 text-center text-[12px] text-ink-faint">
                {t.common.noData}
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {visibleComments.map((c) => {
                  const color = RATING_COLORS[c.overall] ?? RATING_COLORS[3];
                  return (
                    <div key={c.id} className="break-inside-avoid rounded-2xl border border-line bg-canvas/30 px-4 py-3">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="grid h-6 min-w-[26px] shrink-0 place-items-center rounded-lg px-1.5 text-[11px] font-bold tabular"
                            style={{ backgroundColor: color.soft, color: color.deep }}
                          >
                            {formatNumber(c.overall, 1)}
                          </span>
                          <span className="truncate text-[11px] font-bold text-ink-soft">
                            {nameOf({ nameAr: c.branchNameAr, nameEn: c.branchNameEn })}
                          </span>
                        </span>
                        <span className="shrink-0 text-[10px] font-medium text-ink-faint">
                          {formatDateTime(c.createdAt, locale, 'date')}
                        </span>
                      </div>
                      <p className="text-[11.5px] leading-[1.8] text-ink-soft">{c.comment}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}

        {/* ------------------------------ Detailed records ------------------------------ */}
        {type === 'detailed' ? (
          <section>
            <SectionTitle
              icon={<FileText size={16} />}
              aside={
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock size={12} />
                  {t.reports.detailCount.replace('{n}', formatNumber(totals.total))}
                </span>
              }
            >
              {t.reports.sectionFeedback}
            </SectionTitle>

            {detailRecords.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-[12px] text-ink-faint">
                {t.reports.emptyPeriod}
              </p>
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-line">
                  <table className="w-full min-w-[720px] table-fixed border-collapse text-start">
                    <colgroup>
                      <col style={{ width: '7%' }} />
                      <col style={{ width: '12%' }} />
                      <col style={{ width: '14%' }} />
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '5%' }} />
                      <col style={{ width: '31%' }} />
                      <col style={{ width: '8%' }} />
                    </colgroup>
                    <thead>
                      <tr className="bg-canvas text-[9.5px] font-bold text-ink-muted">
                        <th className="px-2 py-2 text-start font-bold">#</th>
                        <th className="px-1.5 py-2 text-start font-bold">{t.common.date}</th>
                        <th className="px-1.5 py-2 text-start font-bold">{t.common.branch}</th>
                        <th className="px-1.5 py-2 text-center font-bold">{t.feedback.colRating}</th>
                        <th className="px-1 py-2 text-center font-bold">{t.services.speedShort}</th>
                        <th className="px-1 py-2 text-center font-bold">{t.services.staffShort}</th>
                        <th className="px-1 py-2 text-center font-bold">{t.services.availabilityShort}</th>
                        <th className="px-1 py-2 text-center font-bold">{t.services.cleanlinessShort}</th>
                        <th className="px-2 py-2 text-start font-bold">{t.feedback.colComment}</th>
                        <th className="px-2 py-2 text-start font-bold">{t.common.status}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailRecords.map((r) => {
                        const c = RATING_COLORS[r.overall] ?? RATING_COLORS[3];
                        const svcColor = (v: number) => (RATING_COLORS[v] ?? RATING_COLORS[3]).deep;
                        return (
                          <tr key={r.id} className="break-inside-avoid border-t border-line/70 align-top text-[10px]">
                            <td className="px-2 py-2 font-bold tabular text-ink-faint">{r.id}</td>
                            <td className="px-1.5 py-2 tabular text-ink-muted">
                              <span className="block font-semibold text-ink-soft">{formatDateTime(r.createdAt, locale, 'date')}</span>
                              <span className="block text-[9px] text-ink-faint">{formatDateTime(r.createdAt, locale, 'time')}</span>
                            </td>
                            <td className="px-1.5 py-2">
                              <span className="block truncate font-semibold text-ink-soft">
                                {nameOf({ nameAr: r.branchNameAr, nameEn: r.branchNameEn })}
                              </span>
                              <span className="text-[9px] font-bold tracking-wide text-ink-faint" dir="ltr">
                                {r.branchCode}
                              </span>
                            </td>
                            <td className="px-1.5 py-2 text-center">
                              <span
                                className="inline-grid h-6 min-w-[30px] place-items-center rounded-lg px-1 text-[10.5px] font-bold tabular"
                                style={{ backgroundColor: c.soft, color: c.deep }}
                              >
                                {formatNumber(r.overall, 1)}
                              </span>
                            </td>
                            {[r.speed, r.staff, r.availability, r.cleanliness].map((v, idx) => (
                              <td key={idx} className="px-1 py-2 text-center font-bold tabular" style={{ color: svcColor(v) }}>
                                {v}
                              </td>
                            ))}
                            <td className="px-2 py-2">
                              {r.comment ? (
                                <p className="whitespace-pre-line break-words leading-[1.65] text-ink-soft">{r.comment}</p>
                              ) : (
                                <span className="text-ink-faint">—</span>
                              )}
                              {r.tags.length > 0 ? (
                                <p className="mt-1 text-[8.5px] font-medium leading-snug text-ink-faint">
                                  {r.tags.map((tg) => (t.tags as Record<string, string>)[tg] ?? tg).join(' · ')}
                                </p>
                              ) : null}
                            </td>
                            <td className="px-2 py-2 text-[9.5px] font-semibold text-ink-muted">
                              {t.feedback.statusLabels[r.status]}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-ink-faint">
                  <Sparkles size={12} className="mt-0.5 shrink-0 text-gold-500" />
                  {t.reports.detailNote}
                </p>
              </>
            )}
          </section>
        ) : null}

        {/* ------------------------------ Footer ------------------------------ */}
        <footer className="flex flex-col gap-1.5 border-t border-line pt-4 text-[10px] text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5">
            <HeartPulse size={12} className="text-brand-500" />
            {t.reports.footerNote}
          </p>
          <p className="shrink-0 tabular" dir="ltr">
            {generated}
          </p>
        </footer>
      </div>
    </article>
  );
}
