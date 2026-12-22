'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Flag,
  Inbox,
  Loader2,
  Lock,
  MessageSquareQuote,
  MonitorPlay,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  Star,
  Store,
  X,
} from 'lucide-react';
import { branchName, useI18n } from '@/components/providers/i18n-provider';
import { InlineNotice, PageHeader, TagPill } from '@/components/admin/ui';
import { EmptyState, RatingBadge, Skeleton, Stars, StatusBadge } from '@/components/ui/feedback-ui';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/form';
import { FeedbackDetailModal } from '@/components/admin/feedback-detail';
import { useToast } from '@/components/ui/toast';
import { useApi } from '@/lib/use-api';
import { downloadFile } from '@/lib/client-api';
import { RATING_COLORS } from '@/lib/tags';
import { EASE_OUT } from '@/lib/motion';
import { addDaysKey, cairoTodayKey, cn, formatDateTime, formatNumber } from '@/lib/utils';
import type { FeedbackItem, FeedbackListResponse, FeedbackStatus } from '@/lib/types';

type StatusFilter = 'all' | FeedbackStatus;
type SortValue = 'newest' | 'oldest' | 'lowest' | 'highest';
type PageSize = 10 | 20 | 50;

interface BranchOption {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
}

const PAGE_SIZES: PageSize[] = [10, 20, 50];
const SERVICE_COLS = ['speed', 'staff', 'availability', 'cleanliness'] as const;

const STATUS_TABS: { value: StatusFilter; icon: typeof Inbox }[] = [
  { value: 'all', icon: MessageSquareQuote },
  { value: 'new', icon: Inbox },
  { value: 'reviewed', icon: Eye },
  { value: 'resolved', icon: CheckCircle2 },
  { value: 'flagged', icon: Flag },
];

function getPageList(page: number, totalPages: number): (number | 'dots')[] {
  if (totalPages <= 7) return Array.from({ length: Math.max(1, totalPages) }, (_, i) => i + 1);
  const set = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  const sorted = [...set].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out: (number | 'dots')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('dots');
    out.push(p);
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Main view                                                          */
/* ------------------------------------------------------------------ */

export function FeedbackView({ canWrite }: { canWrite: boolean }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  /* ------------------------------ State ------------------------------ */
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>(() => {
    const s = searchParams.get('status');
    return s === 'new' || s === 'reviewed' || s === 'resolved' || s === 'flagged' ? s : 'all';
  });
  const [branchFilter, setBranchFilter] = useState<number | null>(() => {
    const n = Number(searchParams.get('branchId'));
    return Number.isInteger(n) && n > 0 ? n : null;
  });
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [sort, setSort] = useState<SortValue>('newest');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [attentionOnly, setAttentionOnly] = useState(() => searchParams.get('attention') === '1');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [focusId, setFocusId] = useState<number | null>(() => {
    const n = Number(searchParams.get('focus'));
    return Number.isInteger(n) && n > 0 ? n : null;
  });
  const [exporting, setExporting] = useState(false);

  /* ----------------------------- Debounce ---------------------------- */
  useEffect(() => {
    const tm = window.setTimeout(() => setSearch(searchInput.trim()), 380);
    return () => window.clearTimeout(tm);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  /* ------------------------------- Data ------------------------------ */
  const query = useMemo(() => {
    const p = new URLSearchParams();
    p.set('page', String(page));
    p.set('pageSize', String(pageSize));
    p.set('sort', sort);
    if (search) p.set('search', search);
    if (status !== 'all') p.set('status', status);
    if (branchFilter) p.set('branchId', String(branchFilter));
    if (ratingFilter) p.set('rating', String(ratingFilter));
    if (attentionOnly) p.set('attention', '1');
    if (from || to) {
      p.set('range', 'custom');
      if (from) p.set('from', from);
      if (to) p.set('to', to);
    }
    return p.toString();
  }, [page, pageSize, sort, search, status, branchFilter, ratingFilter, attentionOnly, from, to]);

  const { data, loading, refreshing, error, reload, setData } = useApi<FeedbackListResponse>(`/api/feedback?${query}`);
  const branchesApi = useApi<{ branches: BranchOption[] }>('/api/branches');

  /* --------------------------- Filter helpers ------------------------ */
  const resetFilters = useCallback(() => {
    setSearchInput('');
    setSearch('');
    setStatus('all');
    setBranchFilter(null);
    setRatingFilter(null);
    setSort('newest');
    setFrom('');
    setTo('');
    setAttentionOnly(false);
    setPage(1);
  }, []);

  const hasFilters = !!(search || status !== 'all' || branchFilter || ratingFilter || from || to || attentionOnly);

  const closeDetail = useCallback(() => {
    setFocusId(null);
    if (searchParams.get('focus')) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete('focus');
      const qs = next.toString();
      router.replace(qs ? `/admin/feedback?${qs}` : '/admin/feedback', { scroll: false });
    }
  }, [router, searchParams]);

  /* --------------------------- Status change ------------------------- */
  const handleChanged = useCallback(
    (updated: FeedbackItem) => {
      setData((prev) => {
        if (!prev) return prev;
        const old = prev.items.find((i) => i.id === updated.id);
        const counts = { ...prev.statusCounts };
        if (old && old.status !== updated.status) {
          counts[old.status] = Math.max(0, counts[old.status] - 1);
          counts[updated.status] = (counts[updated.status] ?? 0) + 1;
        }
        const stillMatches =
          (status === 'all' || updated.status === status) &&
          (!attentionOnly || updated.status === 'flagged' || updated.overall <= 2) &&
          (!ratingFilter || updated.overall === ratingFilter);

        if (!stillMatches) {
          const items = prev.items.filter((i) => i.id !== updated.id);
          return { ...prev, items, total: Math.max(0, prev.total - 1), statusCounts: counts };
        }
        return {
          ...prev,
          items: prev.items.map((i) => (i.id === updated.id ? updated : i)),
          statusCounts: counts,
        };
      });
      // Re-sync with the server so pagination and ordering stay authoritative
      reload();
    },
    [setData, reload, status, attentionOnly, ratingFilter],
  );

  /* ------------------------------- Export ---------------------------- */
  const exportCsv = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const today = cairoTodayKey();
      const expTo = to || today;
      const expFrom = from || addDaysKey(expTo, -29);
      const qs = new URLSearchParams({ format: 'csv', type: 'detailed', from: expFrom, to: expTo, locale });
      if (branchFilter) qs.set('branchId', String(branchFilter));
      await downloadFile(`/api/reports/export?${qs.toString()}`, `hmr-feedback-${expFrom}_${expTo}.csv`);
      toast.success(t.reports.exportDone, t.reports.exportDoneDesc);
    } catch {
      toast.error(t.reports.exportFailed, t.reports.exportFailedDesc);
    } finally {
      setExporting(false);
    }
  }, [exporting, from, to, locale, branchFilter, toast, t]);

  /* ------------------------------ Options ---------------------------- */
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

  const ratingOptions = useMemo(
    () => [
      { value: '', label: t.common.allRatings, icon: <Star size={15} /> },
      ...[5, 4, 3, 2, 1].map((n) => ({
        value: String(n),
        label: `${n}.0 — ${t.kiosk.ratingLabels[n as 1 | 2 | 3 | 4 | 5]}`,
        icon: <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: RATING_COLORS[n].main }} />,
      })),
    ],
    [t],
  );

  const sortOptions = useMemo(
    () => [
      { value: 'newest', label: t.feedback.sortNewest },
      { value: 'oldest', label: t.feedback.sortOldest },
      { value: 'lowest', label: t.feedback.sortLowest },
      { value: 'highest', label: t.feedback.sortHighest },
    ],
    [t],
  );

  const pageSizeOptions = useMemo(() => PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) })), []);

  const tabCount = (value: StatusFilter): number => {
    if (!data) return 0;
    if (value === 'all') return data.summary.total;
    return data.statusCounts[value] ?? 0;
  };

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const currentPage = data?.page ?? page;
  const showInitialSkeleton = loading && !data;

  /* ------------------------------ Render ----------------------------- */
  return (
    <div className="space-y-5">
      <PageHeader
        title={t.feedback.title}
        subtitle={t.feedback.subtitle}
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              icon={<RefreshCw size={15} className={cn(refreshing && 'animate-spin')} />}
              onClick={reload}
              disabled={loading || refreshing}
              aria-label={t.common.retry}
              className="!px-4"
            >
              <span className="hidden sm:inline">{t.common.retry}</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              icon={exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              onClick={exportCsv}
              loading={exporting}
              loadingText={t.reports.exporting}
            >
              {t.feedback.exportFiltered}
            </Button>
          </>
        }
      />

      {!canWrite ? (
        <InlineNotice
          tone="info"
          icon={<Lock size={19} />}
          title={t.roles.viewer}
          description={t.roles.viewerDesc}
        />
      ) : null}

      {/* ------------------------------ Filters ------------------------------ */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.05, ease: EASE_OUT }}
        className="card p-4 sm:p-5"
        aria-label={t.feedback.filters}
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1.15fr_1fr_1.05fr]">
          {/* Search */}
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.feedback.searchPlaceholder}
              aria-label={t.common.search}
              className="h-11 w-full rounded-xl border border-line bg-bg2 ps-10 pe-10 text-[13.5px] font-medium text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:font-normal placeholder:text-ink-faint hover:border-brand-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label={t.common.reset}
                className="absolute end-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <X size={15} />
              </button>
            ) : null}
          </div>

          <Select
            options={branchOptions}
            value={branchFilter ? String(branchFilter) : ''}
            onChange={(v) => {
              setBranchFilter(v ? Number(v) : null);
              setPage(1);
            }}
            size="sm"
            aria-label={t.common.branch}
            icon={<Store size={15} />}
          />

          <Select
            options={ratingOptions}
            value={ratingFilter ? String(ratingFilter) : ''}
            onChange={(v) => {
              setRatingFilter(v ? Number(v) : null);
              setPage(1);
            }}
            size="sm"
            aria-label={t.common.rating}
            icon={<Star size={15} />}
          />

          <Select
            options={sortOptions}
            value={sort}
            onChange={(v) => {
              setSort(v as SortValue);
              setPage(1);
            }}
            size="sm"
            aria-label={t.feedback.sortLabel}
            icon={<ArrowUpDown size={15} />}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="fb-from" className="mb-1 block text-[11px] font-semibold text-ink-muted">
              {t.feedback.fromDate}
            </label>
            <input
              id="fb-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-xl border border-line bg-bg2 px-3 text-[13px] font-medium text-ink-soft outline-none transition-[border-color,box-shadow] duration-200 hover:border-gold-300/50 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
            />
          </div>
          <div>
            <label htmlFor="fb-to" className="mb-1 block text-[11px] font-semibold text-ink-muted">
              {t.feedback.toDate}
            </label>
            <input
              id="fb-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-xl border border-line bg-bg2 px-3 text-[13px] font-medium text-ink-soft outline-none transition-[border-color,box-shadow] duration-200 hover:border-gold-300/50 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
            />
          </div>

          {hasFilters ? (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters} className="!h-11 !rounded-xl">
              {t.feedback.clear}
            </Button>
          ) : null}

          <div className="ms-auto flex flex-wrap items-center gap-2.5">
            {attentionOnly ? (
              <button
                type="button"
                onClick={() => {
                  setAttentionOnly(false);
                  setPage(1);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-warn-100 bg-warn-50 px-3 text-[11.5px] font-bold text-warn-600 transition-colors hover:border-warn-500/40 hover:bg-warn-100"
              >
                <Flag size={12} />
                {t.topbar.notificationsHint}
                <X size={12} />
              </button>
            ) : null}
            <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-ink-muted">
              {refreshing ? <Loader2 size={13} className="animate-spin text-brand-600" /> : null}
              {t.feedback.resultsCount.replace('{n}', formatNumber(total))}
            </span>
          </div>
        </div>
      </motion.section>

      {/* ------------------------------- List -------------------------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.1, ease: EASE_OUT }}
        className="card overflow-hidden"
      >
        {/* Status tabs */}
        <div className="flex flex-col gap-3 border-b border-line/70 px-4 pb-4 pt-5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="scrollbar-none -mx-1 flex items-center gap-1 overflow-x-auto rounded-2xl bg-canvas p-1.5 ring-1 ring-line/60">
            {STATUS_TABS.map((tab) => {
              const active = status === tab.value;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatus(tab.value);
                    setPage(1);
                  }}
                  className={cn(
                    'relative inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-500/40',
                    active ? 'text-brand-800' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="fb-status-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-surface2 shadow-[0_4px_12px_-4px_rgba(0,0,0,0.55)] ring-1 ring-gold-300/25"
                    />
                  ) : null}
                  <Icon size={14} className={cn('relative z-10', active ? 'text-brand-600' : 'text-ink-faint')} />
                  <span className="relative z-10 whitespace-nowrap">
                    {tab.value === 'all' ? t.feedback.allStatuses : t.feedback.statusLabels[tab.value]}
                  </span>
                  {showInitialSkeleton ? (
                    <span className="skeleton-shimmer relative z-10 h-5 w-7 rounded-full" />
                  ) : (
                    <span
                      className={cn(
                        'relative z-10 inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold tabular transition-colors',
                        active ? 'bg-brand-600 text-white' : 'bg-surface text-ink-muted ring-1 ring-line/70',
                      )}
                    >
                      {tabCount(tab.value) > 999 ? '999+' : formatNumber(tabCount(tab.value))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[12px] font-medium text-ink-muted">
            <span className="hidden sm:inline">{t.feedback.perPage}</span>
            <div className="w-[78px]">
              <Select
                options={pageSizeOptions}
                value={String(pageSize)}
                onChange={(v) => {
                  setPageSize(Number(v) as PageSize);
                  setPage(1);
                }}
                size="sm"
                aria-label={t.feedback.perPage}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        {showInitialSkeleton ? (
          <div className="space-y-3 p-4 sm:p-5">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex items-center gap-4 rounded-2xl border border-line/60 px-4 py-3.5">
                <Skeleton className="h-9 w-12 rounded-xl" />
                <div className="hidden flex-1 space-y-2 sm:block">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="hidden h-8 w-40 rounded-xl md:block" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-full max-w-[280px]" />
                  <Skeleton className="h-3 w-2/3 max-w-[180px]" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : error && !data ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-[22px] bg-danger-50 text-danger-600 ring-8 ring-danger-50/50">
              <RefreshCw size={24} />
            </span>
            <p className="mt-1 text-[16px] font-bold text-ink">{t.toasts.errorTitle}</p>
            <p className="max-w-[340px] text-[13px] leading-relaxed text-ink-muted">{t.toasts.networkError}</p>
            <Button variant="primary" size="sm" icon={<RefreshCw size={14} />} onClick={reload} className="mt-2">
              {t.common.retry}
            </Button>
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={<SearchX size={28} />}
              title={t.feedback.emptyTitle}
              description={t.feedback.emptyDesc}
              action={
                <Button variant="soft" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters}>
                  {t.feedback.resetFilters}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<MessageSquareQuote size={28} />}
              title={t.feedback.emptyAllTitle}
              description={t.feedback.emptyAllDesc}
              action={
                <Link href="/kiosk" target="_blank" rel="noopener noreferrer">
                  <Button variant="primary" size="sm" icon={<MonitorPlay size={15} />}>
                    {t.dash.quickKiosk}
                  </Button>
                </Link>
              }
            />
          )
        ) : (
          <div className={cn('transition-opacity duration-300', refreshing && 'opacity-60')}>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1020px] border-collapse text-start">
                <thead>
                  <tr className="border-b border-line/70 bg-canvas/50 text-[11.5px] font-semibold text-ink-muted">
                    <th className="px-5 py-3 text-start font-semibold">{t.feedback.colRating}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.feedback.colBranch}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.feedback.colServices}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.feedback.colComment}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.feedback.colStatus}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.feedback.colDate}</th>
                    <th className="px-5 py-3 text-end font-semibold">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <motion.tr
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: Math.min(i, 9) * 0.03, ease: EASE_OUT }}
                      onClick={() => setFocusId(item.id)}
                      className="group cursor-pointer border-b border-line/50 align-top transition-colors duration-200 last:border-0 hover:bg-brand-50/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <RatingBadge value={item.overall} />
                          <Stars value={item.overall} size={11} />
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <p className="max-w-[170px] truncate text-[13px] font-bold text-ink">
                          {branchName({ nameAr: item.branchNameAr, nameEn: item.branchNameEn }, locale)}
                        </p>
                        <p className="mt-1 inline-flex rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-ink-faint ring-1 ring-line/70" dir="ltr">
                          {item.branchCode}
                        </p>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2.5">
                          {SERVICE_COLS.map((key) => {
                            const v = item[key];
                            const c = RATING_COLORS[v] ?? RATING_COLORS[3];
                            return (
                              <div key={key} className="flex flex-col items-center gap-0.5" title={t.services[key]}>
                                <span
                                  className="grid h-7 w-8 place-items-center rounded-lg text-[11.5px] font-bold tabular"
                                  style={{ backgroundColor: c.soft, color: c.deep }}
                                >
                                  {v}
                                </span>
                                <span className="text-[9.5px] font-semibold text-ink-faint">{t.services[`${key}Short` as const]}</span>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <div className="max-w-[300px]">
                          {item.comment ? (
                            <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">{item.comment}</p>
                          ) : (
                            <p className="text-[12px] font-medium text-ink-faint">{t.feedback.noComment}</p>
                          )}
                          {item.tags.length > 0 ? (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {item.tags.slice(0, 2).map((tag) => (
                                <TagPill key={tag} tag={tag} negative={item.overall <= 2} className="!py-0 !text-[10px]" />
                              ))}
                              {item.tags.length > 2 ? (
                                <span className="rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-ink-faint ring-1 ring-line/70">
                                  +{item.tags.length - 2}
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <p className="text-[12px] font-semibold text-ink-soft">{formatDateTime(item.createdAt, locale, 'date')}</p>
                        <p className="mt-0.5 text-[11px] font-medium text-ink-faint">{formatDateTime(item.createdAt, locale, 'time')}</p>
                      </td>
                      <td className="px-5 py-4 text-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFocusId(item.id);
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12px] font-semibold text-ink-soft shadow-soft transition-colors duration-200 group-hover:border-gold-300/50 group-hover:text-brand-700 hover:bg-brand-50"
                        >
                          <Eye size={14} />
                          {t.feedback.view}
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet cards */}
            <ul className="space-y-3 p-3 sm:p-4 lg:hidden">
              {items.map((item, i) => (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.32, delay: Math.min(i, 8) * 0.035, ease: EASE_OUT }}
                >
                  <button
                    type="button"
                    onClick={() => setFocusId(item.id)}
                    className="block w-full rounded-2xl border border-line/80 bg-surface p-4 text-start shadow-soft transition-all duration-200 hover:border-brand-200 hover:shadow-card active:scale-[0.995]"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-3">
                        <RatingBadge value={item.overall} />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-bold text-ink">
                            {branchName({ nameAr: item.branchNameAr, nameEn: item.branchNameEn }, locale)}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-ink-faint">
                            <span className="rounded bg-canvas px-1.5 py-0.5 font-bold ring-1 ring-line/70" dir="ltr">
                              {item.branchCode}
                            </span>
                            · {formatDateTime(item.createdAt, locale, 'datetime')}
                          </span>
                        </span>
                      </span>
                      <StatusBadge status={item.status} />
                    </span>

                    <span className="mt-3 flex items-center gap-2">
                      {SERVICE_COLS.map((key) => {
                        const v = item[key];
                        const c = RATING_COLORS[v] ?? RATING_COLORS[3];
                        return (
                          <span
                            key={key}
                            className="flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5"
                            style={{ backgroundColor: c.soft }}
                          >
                            <span className="text-[12.5px] font-bold tabular" style={{ color: c.deep }}>
                              {v}
                            </span>
                            <span className="text-[9.5px] font-semibold text-ink-muted">{t.services[`${key}Short` as const]}</span>
                          </span>
                        );
                      })}
                    </span>

                    {item.comment ? (
                      <span className="mt-3 line-clamp-2 block text-[12.5px] leading-relaxed text-ink-soft">{item.comment}</span>
                    ) : (
                      <span className="mt-3 block text-[12px] font-medium text-ink-faint">{t.feedback.noComment}</span>
                    )}

                    {item.tags.length > 0 ? (
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        {item.tags.slice(0, 3).map((tag) => (
                          <TagPill key={tag} tag={tag} negative={item.overall <= 2} className="!py-0 !text-[10px]" />
                        ))}
                      </span>
                    ) : null}

                    <span className="mt-3 flex items-center justify-between border-t border-line/60 pt-3">
                      <Stars value={item.overall} size={12} />
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-brand-700">
                        {t.feedback.view}
                        <ChevronLeft size={14} className="rtl:hidden" />
                        <ChevronRight size={14} className="hidden rtl:inline" />
                      </span>
                    </span>
                  </button>
                </motion.li>
              ))}
            </ul>

            {/* Pagination */}
            <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-line/70 px-4 py-4 sm:flex-row sm:px-5">
              <p className="text-[12px] font-medium text-ink-muted">{t.feedback.pageInfo.replace('{page}', String(currentPage)).replace('{total}', String(totalPages))}</p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                  aria-label={t.feedback.prevPage}
                  title={t.feedback.prevPage}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} className="rtl:hidden" />
                  <ChevronRight size={16} className="hidden rtl:block" />
                </button>

                {getPageList(currentPage, totalPages).map((p, idx) =>
                  p === 'dots' ? (
                    <span key={`dots-${idx}`} className="px-1 text-[12px] font-bold text-ink-faint">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      aria-current={p === currentPage ? 'page' : undefined}
                      className={cn(
                        'grid h-9 min-w-[36px] place-items-center rounded-xl px-2 text-[12.5px] font-bold tabular transition-all duration-200',
                        p === currentPage
                          ? 'bg-gradient-to-b from-gold-300 to-gold-500 text-brand-950 shadow-[0_8px_18px_-8px_rgba(217,180,90,0.55)]'
                          : 'border border-line bg-surface text-ink-soft hover:border-brand-300 hover:text-brand-700',
                      )}
                    >
                      {formatNumber(p)}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage >= totalPages}
                  aria-label={t.feedback.nextPage}
                  title={t.feedback.nextPage}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={16} className="rtl:hidden" />
                  <ChevronLeft size={16} className="hidden rtl:block" />
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.section>

      {/* Hint about date coverage */}
      <p className="flex items-center gap-1.5 px-1 text-[11.5px] text-ink-faint">
        <CalendarDays size={13} />
        {t.feedback.exportFiltered}: CSV · {t.feedback.dateRange}
      </p>

      <FeedbackDetailModal feedbackId={focusId} onClose={closeDetail} canWrite={canWrite} onChanged={handleChanged} />
    </div>
  );
}
