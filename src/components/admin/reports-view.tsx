'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  BarChart3,
  CalendarRange,
  Check,
  FileSpreadsheet,
  FileText,
  ListChecks,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
  Store,
} from 'lucide-react';
import { branchName, useI18n } from '@/components/providers/i18n-provider';
import { PageHeader } from '@/components/admin/ui';
import { ReportDocument, type ReportType } from '@/components/admin/report-document';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/form';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/feedback-ui';
import { useToast } from '@/components/ui/toast';
import { useApi } from '@/lib/use-api';
import { downloadFile } from '@/lib/client-api';
import { EASE_OUT, springSnappy } from '@/lib/motion';
import { addDaysKey, cairoTodayKey, cn, formatNumber } from '@/lib/utils';
import type { ReportSummary } from '@/lib/types';

type Preset = '7' | '30' | '90' | 'custom';

interface Applied {
  type: ReportType;
  from: string;
  to: string;
  branchId: string;
}

interface BranchOption {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
}

const TYPE_META: { value: ReportType; icon: typeof BarChart3; titleKey: 'typeSummary' | 'typeDetailed' | 'typeBranches'; descKey: 'typeSummaryDesc' | 'typeDetailedDesc' | 'typeBranchesDesc' }[] = [
  { value: 'summary', icon: BarChart3, titleKey: 'typeSummary', descKey: 'typeSummaryDesc' },
  { value: 'detailed', icon: ListChecks, titleKey: 'typeDetailed', descKey: 'typeDetailedDesc' },
  { value: 'branches', icon: Store, titleKey: 'typeBranches', descKey: 'typeBranchesDesc' },
];

/* ------------------------------------------------------------------ */
/* Preview skeleton                                                    */
/* ------------------------------------------------------------------ */

function ReportSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line/70">
      <div className="bg-canvas/70 px-6 py-7 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-2.5 w-36" />
            </div>
          </div>
          <Skeleton className="h-6 w-32 rounded-full" />
        </div>
        <Skeleton className="mt-7 h-3 w-20" />
        <Skeleton className="mt-2 h-8 w-64 max-w-full" />
        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[58px] rounded-xl" />
          ))}
        </div>
      </div>
      <div className="space-y-6 px-6 py-7 sm:px-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[96px] rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-[104px] rounded-2xl" />
        <div className="grid gap-7 md:grid-cols-2">
          <div className="space-y-4">
            <Skeleton className="h-4 w-40" />
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-8 w-full rounded-lg" />
            ))}
          </div>
          <div className="space-y-4">
            <Skeleton className="h-4 w-36" />
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-6 w-full rounded-lg" />
            ))}
          </div>
        </div>
        <Skeleton className="h-[220px] rounded-2xl" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reports view                                                        */
/* ------------------------------------------------------------------ */

export function ReportsView() {
  const { t, locale } = useI18n();
  const toast = useToast();

  const [type, setType] = useState<ReportType>('summary');
  const [preset, setPreset] = useState<Preset>('30');
  const [fromDate, setFromDate] = useState(() => addDaysKey(cairoTodayKey(), -29));
  const [toDate, setToDate] = useState(() => cairoTodayKey());
  const [branchId, setBranchId] = useState('');
  const [applied, setApplied] = useState<Applied>(() => ({
    type: 'summary',
    from: addDaysKey(cairoTodayKey(), -29),
    to: cairoTodayKey(),
    branchId: '',
  }));
  const [pending, setPending] = useState(true);
  const [shown, setShown] = useState<{ summary: ReportSummary; applied: Applied } | null>(null);
  const [exporting, setExporting] = useState<'xlsx' | 'csv' | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  /* ------------------------------- Data ------------------------------- */
  const url = useMemo(() => {
    const p = new URLSearchParams({ type: 'detailed', from: applied.from, to: applied.to });
    if (applied.branchId) p.set('branchId', applied.branchId);
    return `/api/reports/summary?${p.toString()}`;
  }, [applied]);

  const { data, loading, refreshing, error, reload } = useApi<ReportSummary>(url);
  const branchesApi = useApi<{ branches: BranchOption[] }>('/api/branches');

  // Which data object has already been committed to the preview (guards against stale flashes)
  const committedRef = useRef<ReportSummary | null>(null);

  useEffect(() => {
    if (!data) return;
    if (data !== committedRef.current) {
      if (loading || refreshing) return;
      committedRef.current = data;
      setShown({ summary: data, applied });
      setPending(false);
      return;
    }
    // Same response object: only the report type changed (no refetch needed)
    if (!shown) return;
    if (shown.applied.type !== applied.type) {
      setShown({ ...shown, applied: { ...shown.applied, type: applied.type } });
    }
  }, [data, loading, refreshing, applied, shown]);

  const busy = pending || (loading && !data) || refreshing;
  const view = shown;

  /* ------------------------------ Builder ----------------------------- */
  const range = useMemo(() => {
    if (preset === 'custom') {
      let f = fromDate || addDaysKey(toDate || cairoTodayKey(), -29);
      let to = toDate || cairoTodayKey();
      if (f > to) [f, to] = [to, f];
      return { from: f, to: to };
    }
    const days = Number(preset);
    const to = cairoTodayKey();
    return { from: addDaysKey(to, -(days - 1)), to };
  }, [preset, fromDate, toDate]);

  const dirty =
    type !== applied.type ||
    range.from !== applied.from ||
    range.to !== applied.to ||
    branchId !== applied.branchId;

  const requestReport = useCallback(
    (next: Applied) => {
      const sameRange = next.from === applied.from && next.to === applied.to && next.branchId === applied.branchId;
      if (sameRange) {
        // Only the report type changed — it reuses the same response, no refetch
        if (next.type !== applied.type) setApplied(next);
        return;
      }
      setShown(null);
      setPending(true);
      setApplied(next);
    },
    [applied],
  );

  const generate = () => {
    requestReport({ type, from: range.from, to: range.to, branchId });
  };

  const widenRange = () => {
    const to = cairoTodayKey();
    const from = addDaysKey(to, -89);
    setPreset('90');
    requestReport({ type, from, to, branchId });
  };

  /* ------------------------------- Export ----------------------------- */
  const doExport = async (format: 'xlsx' | 'csv') => {
    if (!shown || exporting) return;
    const a = shown.applied;
    setExporting(format);
    try {
      const qs = new URLSearchParams({
        format,
        type: a.type,
        from: a.from,
        to: a.to,
        locale,
      });
      if (a.branchId) qs.set('branchId', a.branchId);
      await downloadFile(`/api/reports/export?${qs.toString()}`, `hmr-report-${a.type}-${a.from}_${a.to}.${format}`);
      toast.success(t.reports.exportDone, t.reports.exportDoneDesc);
    } catch {
      toast.error(t.reports.exportFailed, t.reports.exportFailedDesc);
    } finally {
      setExporting(null);
    }
  };

  const handlePrint = () => {
    if (!shown) return;
    window.setTimeout(() => window.print(), 60);
  };

  /* ------------------------------ Options ----------------------------- */
  const presetOptions = useMemo(
    () =>
      (['7', '30', '90', 'custom'] as Preset[]).map((v) => ({
        value: v,
        label: t.reports.presets[v],
      })),
    [t],
  );

  const branchOptions = useMemo(
    () => [
      { value: '', label: t.common.allBranches, icon: <Store size={15} /> },
      ...(branchesApi.data?.branches ?? []).map((b) => ({
        value: String(b.id),
        label: `${branchName(b, locale)} (${b.code})`,
      })),
    ],
    [branchesApi.data, locale, t.common.allBranches],
  );

  const appliedMeta = useMemo(() => {
    if (!view) return null;
    const a = view.applied;
    const typeTitle =
      a.type === 'summary' ? t.reports.typeSummary : a.type === 'detailed' ? t.reports.typeDetailed : t.reports.typeBranches;
    const branch = a.branchId
      ? (branchesApi.data?.branches ?? []).find((b) => String(b.id) === a.branchId)
      : null;
    return {
      typeTitle,
      period: `${a.from}  →  ${a.to}`,
      branchLabel: branch ? branchName(branch, locale) : t.common.allBranches,
    };
  }, [view, branchesApi.data, locale, t]);

  const shownEmpty = !!view && view.summary.totals.total === 0;
  const showError = !view && !!error && !data;
  const exportDisabled = !view || shownEmpty || busy || !!exporting;

  /* ------------------------------- Render ----------------------------- */
  return (
    <div className="space-y-5">
      <PageHeader title={t.reports.title} subtitle={t.reports.subtitle} eyebrow={t.nav.reports} />

      <div className="grid items-start gap-5 xl:grid-cols-[350px_minmax(0,1fr)]">
        {/* ------------------------------ Builder ------------------------------ */}
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.04, ease: EASE_OUT }}
          className="card p-5 xl:sticky xl:top-24"
          aria-label={t.reports.builderTitle}
        >
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              <Sparkles size={18} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-ink">{t.reports.builderTitle}</h2>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{t.reports.builderSubtitle}</p>
            </div>
          </div>

          {/* Type */}
          <div className="mt-5">
            <p className="mb-2.5 text-[12px] font-bold text-ink-soft">{t.reports.typeLabel}</p>
            <div className="space-y-2" role="radiogroup" aria-label={t.reports.typeLabel}>
              {TYPE_META.map((opt) => {
                const active = type === opt.value;
                const Icon = opt.icon;
                return (
                  <motion.button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    whileTap={{ scale: 0.985 }}
                    transition={springSnappy}
                    onClick={() => setType(opt.value)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-start outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-500/40',
                      active
                        ? 'border-brand-300 bg-brand-50/70 ring-4 ring-brand-500/10'
                        : 'border-line bg-surface hover:border-brand-500/40 hover:bg-brand-50/30',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors duration-200',
                        active ? 'bg-brand-600 text-white shadow-[0_8px_16px_-8px_rgba(15,138,79,0.55)]' : 'bg-canvas text-ink-muted',
                      )}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-[13px] font-bold', active ? 'text-brand-800' : 'text-ink')}>
                        {t.reports[opt.titleKey]}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink-muted">{t.reports[opt.descKey]}</span>
                    </span>
                    <span
                      className={cn(
                        'mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors duration-200',
                        active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-surface text-transparent',
                      )}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Period */}
          <div className="mt-5">
            <p className="mb-2.5 flex items-center gap-1.5 text-[12px] font-bold text-ink-soft">
              <CalendarRange size={14} className="text-brand-600" />
              {t.reports.periodLabel}
            </p>
            <Segmented options={presetOptions} value={preset} onChange={setPreset} ariaLabel={t.reports.periodLabel} />
            {preset === 'custom' ? (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="report-from" className="mb-1 block text-[11px] font-semibold text-ink-muted">
                    {t.reports.from}
                  </label>
                  <input
                    id="report-from"
                    type="date"
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-11 w-full rounded-xl border border-line bg-bg2 px-2.5 text-[12.5px] font-medium text-ink-soft outline-none transition-[border-color,box-shadow] duration-200 hover:border-gold-300/50 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
                  />
                </div>
                <div>
                  <label htmlFor="report-to" className="mb-1 block text-[11px] font-semibold text-ink-muted">
                    {t.reports.to}
                  </label>
                  <input
                    id="report-to"
                    type="date"
                    value={toDate}
                    min={fromDate || undefined}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-11 w-full rounded-xl border border-line bg-bg2 px-2.5 text-[12.5px] font-medium text-ink-soft outline-none transition-[border-color,box-shadow] duration-200 hover:border-gold-300/50 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
                  />
                </div>
              </div>
            ) : (
              <p className="mt-2.5 flex items-center justify-between rounded-xl bg-canvas px-3 py-2 text-[11.5px] font-medium text-ink-muted">
                <span>{t.reports.period}</span>
                <span className="font-bold tabular text-ink-soft" dir="ltr">
                  {range.from} → {range.to}
                </span>
              </p>
            )}
          </div>

          {/* Branch */}
          <div className="mt-5">
            <p className="mb-2 text-[12px] font-bold text-ink-soft">{t.reports.branchLabel}</p>
            <Select options={branchOptions} value={branchId} onChange={setBranchId} size="sm" aria-label={t.reports.branchLabel} icon={<Store size={15} />} />
          </div>

          <Button
            variant="primary"
            size="lg"
            className="mt-6 w-full"
            icon={busy ? <Loader2 size={17} className="animate-spin" /> : <Sparkles size={17} />}
            loading={busy}
            loadingText={view ? t.reports.updating : t.reports.generating}
            onClick={generate}
            disabled={busy}
          >
            {t.reports.generate}
            {dirty && !busy ? <span className="ms-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-gold-300" aria-hidden /> : null}
          </Button>
        </motion.aside>

        {/* ------------------------------ Preview ------------------------------ */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: EASE_OUT }}
          className="min-w-0 space-y-4"
          aria-label={t.reports.title}
        >
          {/* Toolbar */}
          <div className="card no-print flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-deep-gradient text-gold-200">
                <FileText size={19} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold text-ink">{appliedMeta?.typeTitle ?? t.reports.reportTitle}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] font-medium text-ink-muted">
                  {appliedMeta ? (
                    <>
                      <span className="tabular" dir="ltr">
                        {appliedMeta.period}
                      </span>
                      <span className="text-ink-faint">·</span>
                      <span className="truncate">{appliedMeta.branchLabel}</span>
                    </>
                  ) : (
                    <span>{t.reports.previewEmptyDesc}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                icon={exporting === 'xlsx' ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}
                onClick={() => void doExport('xlsx')}
                disabled={exportDisabled}
                className="!bg-gradient-to-b !from-brand-600 !to-brand-700"
              >
                {t.reports.exportExcel}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={exporting === 'csv' ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}
                onClick={() => void doExport('csv')}
                disabled={exportDisabled}
              >
                {t.reports.exportCsv}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Printer size={15} />}
                onClick={handlePrint}
                disabled={exportDisabled}
              >
                {t.reports.print}
              </Button>
            </div>
          </div>

          {/* Paper */}
          <div className="relative">
            {showError ? (
              <div className="card px-6 py-14 text-center">
                <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-[22px] bg-danger-50 text-danger-600 ring-8 ring-danger-50/50">
                  <RefreshCw size={26} />
                </span>
                <h2 className="text-[18px] font-bold text-ink">{t.toasts.errorTitle}</h2>
                <p className="mx-auto mt-2 max-w-[360px] text-[13px] leading-relaxed text-ink-muted">{t.toasts.networkError}</p>
                <div className="mt-6 flex justify-center">
                  <Button variant="primary" size="md" icon={<RefreshCw size={16} />} onClick={reload}>
                    {t.common.retry}
                  </Button>
                </div>
              </div>
            ) : !view ? (
              <ReportSkeleton />
            ) : shownEmpty ? (
              <div className="overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line/70">
                <div className="bg-deep-gradient px-6 py-8 text-center text-white sm:px-8">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-[20px] bg-white/10 text-gold-200 ring-1 ring-white/15">
                    <FileText size={24} />
                  </span>
                  <h2 className="mt-4 text-[20px] font-bold">{t.reports.emptyPeriod}</h2>
                  <p className="mx-auto mt-1.5 max-w-[380px] text-[13px] leading-relaxed text-white/70">{t.reports.emptyPeriodDesc}</p>
                </div>
                <div className="flex flex-col items-center gap-3 px-6 py-7 text-center">
                  <p className="text-[12.5px] text-ink-muted">
                    {appliedMeta?.period} · {appliedMeta?.branchLabel}
                  </p>
                  <Button variant="soft" size="sm" icon={<Sparkles size={15} />} onClick={widenRange}>
                    {t.reports.presets['90']}
                  </Button>
                </div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
              >
                <ReportDocument summary={view.summary} type={view.applied.type} />
              </motion.div>
            )}

          </div>

          <p className="no-print flex items-center gap-1.5 px-1 text-[11.5px] text-ink-faint">
            <Sparkles size={13} className="text-gold-500" />
            {t.reports.detailNote} · {formatNumber(view?.summary.totals.total ?? 0)} {t.reports.totalResponses}
          </p>
        </motion.section>
      </div>

      {/* Print-only copy (portal to body so the print CSS can isolate it) */}
      {mounted && view && !shownEmpty
        ? createPortal(
            <div id="report-print-area" className="hidden print:block">
              <ReportDocument summary={view.summary} type={view.applied.type} />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
