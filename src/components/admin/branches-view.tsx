'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquareText,
  MoreVertical,
  PauseCircle,
  Pencil,
  Phone,
  Plus,
  Power,
  PowerOff,
  QrCode as QrIcon,
  RefreshCw,
  Search,
  SearchX,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { branchName, useI18n } from '@/components/providers/i18n-provider';
import { InlineNotice, PageHeader } from '@/components/admin/ui';
import { BranchFormModal, type BranchWithStats } from '@/components/admin/branch-form';
import { BranchLinkModal } from '@/components/admin/branch-link-modal';
import { Sparkline } from '@/components/admin/charts';
import { EmptyState, Skeleton } from '@/components/ui/feedback-ui';
import { Button } from '@/components/ui/button';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { useConfirm } from '@/components/ui/confirm';
import { useToast } from '@/components/ui/toast';
import { ApiClientError, apiRequest } from '@/lib/client-api';
import { useApi } from '@/lib/use-api';
import { ratingColor } from '@/lib/tags';
import { dropdownVariants, EASE_OUT, springSnappy } from '@/lib/motion';
import { cn, formatDateTime, formatNumber } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Summary pill                                                        */
/* ------------------------------------------------------------------ */

function SummaryCard({
  icon,
  label,
  value,
  tone,
  delay,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: 'brand' | 'gold' | 'ink';
  delay: number;
}) {
  const tones = {
    brand: 'bg-brand-50 text-brand-700 ring-brand-100',
    gold: 'bg-gold-50 text-gold-700 ring-gold-300/40',
    ink: 'bg-ink/[0.05] text-ink-muted ring-line',
  } as const;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: EASE_OUT }}
      className="flex items-center gap-3 rounded-2xl border border-line/80 bg-surface px-4 py-3 shadow-soft"
    >
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1', tones[tone])}>{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-[11.5px] font-semibold text-ink-muted">{label}</p>
        <p className="text-[20px] font-bold leading-tight tracking-tight text-ink">
          <AnimatedNumber value={value} duration={1.1} delay={delay + 0.1} />
        </p>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Branches view                                                       */
/* ------------------------------------------------------------------ */

export function BranchesView({ canWrite, isAdmin }: { canWrite: boolean; isAdmin: boolean }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();

  const { data, loading, refreshing, error, reload } = useApi<{ branches: BranchWithStats[] }>('/api/branches');
  const [search, setSearch] = useState('');
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BranchWithStats | null>(null);
  const [linkBranch, setLinkBranch] = useState<BranchWithStats | null>(null);

  const branches = useMemo(() => data?.branches ?? [], [data]);

  /* --------------------------- Outside click --------------------------- */
  useEffect(() => {
    if (menuFor == null) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('[data-branch-menu]')) setMenuFor(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuFor(null);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuFor]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter((b) =>
      [b.nameAr, b.nameEn, b.code, b.cityAr, b.cityEn].some((v) => (v ?? '').toLowerCase().includes(q)),
    );
  }, [branches, search]);

  const counts = useMemo(() => {
    const active = branches.filter((b) => b.isActive).length;
    return { total: branches.length, active, inactive: branches.length - active };
  }, [branches]);

  /* ------------------------------ Actions ------------------------------ */
  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (b: BranchWithStats) => {
    setMenuFor(null);
    setEditing(b);
    setFormOpen(true);
  };

  const handleSaved = (b: BranchWithStats, mode: 'create' | 'edit', name: string) => {
    if (mode === 'create') toast.success(t.toasts.branchCreated, t.toasts.branchCreatedDesc.replace('{name}', name));
    else toast.success(t.toasts.branchUpdated, t.toasts.branchUpdatedDesc.replace('{name}', name));
    reload();
  };

  const askToggle = async (b: BranchWithStats) => {
    setMenuFor(null);
    const next = !b.isActive;
    const name = branchName(b, locale);
    const ok = await confirm({
      title: next ? t.branches.activateTitle : t.branches.deactivateTitle,
      description: (next ? t.branches.activateDesc : t.branches.deactivateDesc).replace('{name}', name),
      confirmLabel: next ? t.branches.activate : t.branches.deactivate,
      cancelLabel: t.common.cancel,
      tone: next ? 'brand' : 'warning',
      icon: next ? <Power size={24} /> : <PowerOff size={24} />,
    });
    if (!ok) return;
    setBusyId(b.id);
    try {
      await apiRequest(`/api/branches/${b.id}`, { method: 'PATCH', body: { isActive: next } });
      toast.success(
        next ? t.toasts.branchActivated : t.toasts.branchDeactivated,
        (next ? t.toasts.branchActivatedDesc : t.toasts.branchDeactivatedDesc).replace('{name}', name),
      );
      reload();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'forbidden') toast.error(t.toasts.forbidden);
      else if (err instanceof ApiClientError && err.code === 'unauthorized') toast.error(t.toasts.unauthorized);
      else toast.error(t.toasts.errorTitle, t.toasts.networkError);
    } finally {
      setBusyId(null);
    }
  };

  const askDelete = async (b: BranchWithStats) => {
    setMenuFor(null);
    const name = branchName(b, locale);
    const ok = await confirm({
      title: t.branches.deleteTitle,
      description: t.branches.deleteDesc.replace('{name}', name),
      confirmLabel: t.branches.confirmDelete,
      cancelLabel: t.common.cancel,
      tone: 'danger',
      icon: <Trash2 size={24} />,
    });
    if (!ok) return;
    setBusyId(b.id);
    try {
      await apiRequest(`/api/branches/${b.id}`, { method: 'DELETE' });
      toast.success(t.toasts.branchDeleted, t.toasts.branchDeletedDesc.replace('{name}', name));
      reload();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'has_feedback') {
        const count = Number(err.fields?.count ?? 0);
        toast.error(
          t.branches.cannotDeleteTitle,
          t.branches.cannotDeleteDesc.replace('{name}', name).replace('{n}', formatNumber(count)),
          { duration: 7500 },
        );
      } else if (err instanceof ApiClientError && err.code === 'forbidden') {
        toast.error(t.toasts.forbidden);
      } else if (err instanceof ApiClientError && err.code === 'unauthorized') {
        toast.error(t.toasts.unauthorized);
      } else {
        toast.error(t.toasts.errorTitle, t.toasts.networkError);
      }
    } finally {
      setBusyId(null);
    }
  };

  /* ------------------------------ Render ------------------------------- */
  return (
    <div className="space-y-5">
      <PageHeader
        title={t.branches.title}
        subtitle={t.branches.subtitle}
        eyebrow={t.nav.branches}
        actions={
          <>
            <div className="relative w-full sm:w-[260px]">
              <Search size={15} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.branches.searchPlaceholder}
                aria-label={t.common.search}
                className="h-11 w-full rounded-xl border border-line bg-bg2 ps-10 pe-9 text-[13px] font-medium text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:font-normal placeholder:text-ink-faint hover:border-gold-300/50 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label={t.common.reset}
                  className="absolute end-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-ink/5 hover:text-ink"
                >
                  <X size={14} />
                </button>
              ) : null}
            </div>
            {canWrite ? (
              <Button variant="primary" size="md" icon={<Plus size={17} />} onClick={openAdd}>
                {t.branches.add}
              </Button>
            ) : null}
          </>
        }
      />

      {!canWrite ? (
        <InlineNotice tone="info" icon={<Building2 size={19} />} title={t.roles.viewer} description={t.roles.viewerDesc} />
      ) : null}

      {/* Summary strip */}
      {data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <SummaryCard icon={<Store size={18} />} label={t.branches.totalBranches} value={counts.total} tone="brand" delay={0.02} />
          <SummaryCard icon={<CheckCircle2 size={18} />} label={t.branches.activeBadge} value={counts.active} tone="gold" delay={0.06} />
          <SummaryCard icon={<PauseCircle size={18} />} label={t.branches.inactiveBadge} value={counts.inactive} tone="ink" delay={0.1} />
        </div>
      ) : null}

      {/* Content */}
      {loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card overflow-hidden p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {[0, 1, 2].map((j) => (
                  <Skeleton key={j} className="h-[62px] rounded-2xl" />
                ))}
              </div>
              <Skeleton className="mt-4 h-[76px] rounded-2xl" />
              <Skeleton className="mt-4 h-4 w-2/3" />
              <Skeleton className="mt-2 h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : error && !data ? (
        <div className="card mx-auto max-w-[560px] px-6 py-12 text-center">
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
      ) : branches.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Building2 size={28} />}
            title={t.branches.emptyTitle}
            description={t.branches.emptyDesc}
            action={
              canWrite ? (
                <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={openAdd}>
                  {t.branches.add}
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<SearchX size={28} />}
            title={t.branches.emptyList}
            description={t.branches.emptyListDesc}
            action={
              <Button variant="soft" size="sm" icon={<X size={14} />} onClick={() => setSearch('')}>
                {t.feedback.clear}
              </Button>
            }
          />
        </div>
      ) : (
        <div className={cn('grid gap-4 transition-opacity duration-300 md:grid-cols-2 xl:grid-cols-3', refreshing && 'opacity-70')}>
          <AnimatePresence initial={false}>
            {filtered.map((b, i) => {
              const name = branchName(b, locale);
              const otherName = locale === 'ar' ? b.nameEn : b.nameAr;
              const city = locale === 'ar' ? b.cityAr || b.cityEn : b.cityEn || b.cityAr;
              const address = locale === 'ar' ? b.addressAr || b.addressEn : b.addressEn || b.addressAr;
              const tone = b.avg != null ? ratingColor(Math.round(b.avg)) : null;
              const busy = busyId === b.id;
              const menuOpen = menuFor === b.id;
              return (
                <motion.article
                  key={b.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.45, delay: Math.min(i, 8) * 0.045, ease: EASE_OUT }}
                  className={cn(
                    'card card-hover relative flex flex-col overflow-visible',
                    !b.isActive && 'bg-canvas/50',
                    menuOpen && 'z-30',
                  )}
                >
                  {/* top accent */}
                  <span
                    className={cn(
                      'block h-1 w-full rounded-t-3xl',
                      b.isActive ? 'bg-gradient-to-r from-brand-600 via-brand-400 to-gold-300' : 'bg-gradient-to-r from-ink/20 via-ink/10 to-transparent',
                    )}
                    aria-hidden
                  />

                  {busy ? (
                    <div className="absolute inset-0 z-20 grid place-items-center rounded-3xl bg-surface/70 backdrop-blur-[2px]">
                      <Loader2 size={24} className="animate-spin text-brand-600" />
                    </div>
                  ) : null}

                  <div className="flex flex-1 flex-col p-5">
                    {/* Header */}
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          'grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-deep-gradient text-[12px] font-bold tracking-[0.08em] text-gold-200 ring-1 ring-gold-300/25 shadow-[0_10px_22px_-12px_rgba(0,0,0,0.55)]',
                          !b.isActive && 'opacity-55',
                        )}
                        dir="ltr"
                      >
                        {b.code}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-[15px] font-bold leading-6 text-ink">{name}</h3>
                        <p className="truncate text-[11.5px] font-medium text-ink-faint" dir={locale === 'ar' ? 'ltr' : 'rtl'}>
                          {otherName}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold',
                            b.isActive
                              ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-100'
                              : 'bg-ink/[0.05] text-ink-muted ring-1 ring-line',
                          )}
                        >
                          <span className={cn('h-1.5 w-1.5 rounded-full', b.isActive ? 'bg-brand-500' : 'bg-ink-faint')} />
                          {b.isActive ? t.branches.activeBadge : t.branches.inactiveBadge}
                        </span>

                        {canWrite ? (
                          <div className="relative" data-branch-menu>
                            <button
                              type="button"
                              onClick={() => setMenuFor(menuOpen ? null : b.id)}
                              aria-label={t.common.actions}
                              aria-haspopup="menu"
                              aria-expanded={menuOpen}
                              className={cn(
                                'grid h-8 w-8 place-items-center rounded-xl text-ink-faint transition-colors hover:bg-ink/[0.05] hover:text-ink',
                                menuOpen && 'bg-brand-50 text-brand-700',
                              )}
                            >
                              <MoreVertical size={16} />
                            </button>
                            <AnimatePresence>
                              {menuOpen ? (
                                <motion.div
                                  role="menu"
                                  variants={dropdownVariants}
                                  initial="hidden"
                                  animate="show"
                                  exit="exit"
                                  style={{ transformOrigin: locale === 'ar' ? 'top left' : 'top right' }}
                                  className="absolute end-0 top-[calc(100%+6px)] z-40 w-[196px] rounded-2xl border border-line bg-surface p-1.5 shadow-float"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setMenuFor(null);
                                      setLinkBranch(b);
                                    }}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                                  >
                                    <QrIcon size={14} className="text-ink-faint" />
                                    {t.branches.qrMenu}
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => openEdit(b)}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                                  >
                                    <Pencil size={14} className="text-ink-faint" />
                                    {t.branches.editTitle}
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => void askToggle(b)}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                                  >
                                    {b.isActive ? <PowerOff size={14} className="text-warn-600" /> : <Power size={14} className="text-brand-600" />}
                                    {b.isActive ? t.branches.deactivate : t.branches.activate}
                                  </button>
                                  {isAdmin ? (
                                    <>
                                      <div className="my-1 h-px bg-line/70" />
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => void askDelete(b)}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-semibold text-danger-600 transition-colors hover:bg-danger-50"
                                      >
                                        <Trash2 size={14} />
                                        {t.common.delete}
                                      </button>
                                    </>
                                  ) : null}
                                </motion.div>
                              ) : null}
                            </AnimatePresence>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="mt-5 grid grid-cols-3 gap-2">
                      <div className="rounded-2xl bg-canvas/80 px-3 py-2.5 ring-1 ring-inset ring-line/50">
                        <p className="truncate text-[10.5px] font-semibold text-ink-faint">{t.branches.responses}</p>
                        <p className="mt-1 text-[19px] font-bold leading-none tabular text-ink">{formatNumber(b.totalCount)}</p>
                      </div>
                      <div className="rounded-2xl bg-canvas/80 px-3 py-2.5 ring-1 ring-inset ring-line/50">
                        <p className="truncate text-[10.5px] font-semibold text-ink-faint">{t.branches.avgRating}</p>
                        <p className="mt-1 flex items-baseline gap-1 text-[19px] font-bold leading-none tabular" style={{ color: tone?.deep ?? undefined }}>
                          {b.avg != null ? formatNumber(b.avg, 2) : '—'}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-canvas/80 px-3 py-2.5 ring-1 ring-inset ring-line/50">
                        <p className="truncate text-[10.5px] font-semibold text-ink-faint">{t.branches.positiveRate}</p>
                        <p className="mt-1 text-[19px] font-bold leading-none tabular text-brand-700">
                          {b.positive != null ? `${formatNumber(b.positive, 0)}%` : '—'}
                        </p>
                      </div>
                    </div>

                    {/* Sparkline */}
                    <div className="mt-3 rounded-2xl border border-line/70 bg-surface px-3.5 pb-1.5 pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-ink-muted">{t.branches.last30}</span>
                        <span className="inline-flex items-center gap-2 text-[11px] font-medium text-ink-faint">
                          {b.todayCount > 0 ? (
                            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">
                              +{formatNumber(b.todayCount)} {t.common.today}
                            </span>
                          ) : null}
                          <span className="font-bold tabular text-ink-soft">{b.last30Avg != null ? `${formatNumber(b.last30Avg, 2)} / 5` : '—'}</span>
                        </span>
                      </div>
                      {b.totalCount > 0 ? (
                        <Sparkline values={b.spark} stroke={tone?.main ?? '#2fcf85'} className="mt-1.5 h-10" />
                      ) : (
                        <div className="flex h-10 items-center justify-center text-[11px] font-medium text-ink-faint">{t.branches.noRating}</div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="mt-4 flex-1 space-y-2 text-[12px] leading-relaxed text-ink-muted">
                      {city || address ? (
                        <p className="flex items-start gap-2">
                          <MapPin size={14} className="mt-0.5 shrink-0 text-ink-faint" />
                          <span className="min-w-0">{[city, address].filter(Boolean).join(' · ')}</span>
                        </p>
                      ) : null}
                      {b.phone ? (
                        <p className="flex items-center gap-2">
                          <Phone size={14} className="shrink-0 text-ink-faint" />
                          <span dir="ltr" className="font-semibold tabular text-ink-soft">
                            {b.phone}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    {/* Footer */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-faint">
                        <CalendarClock size={13} />
                        {t.branches.since.replace('{date}', formatDateTime(b.createdAt, locale, 'date'))}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLinkBranch(b)}
                          title={t.branches.linkTitle}
                          aria-label={`${t.branches.linkTitle} — ${name}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-gold-300/60 bg-gold-50 px-2.5 text-[11.5px] font-bold text-gold-700 transition-colors hover:border-gold-400 hover:bg-gold-100"
                        >
                          <QrIcon size={13} />
                          {t.branches.qrShort}
                        </button>
                        <Link
                          href={`/admin/feedback?branchId=${b.id}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-100 bg-brand-50 px-2.5 text-[11.5px] font-bold text-brand-700 transition-colors hover:border-brand-300/60 hover:bg-brand-100"
                        >
                          <MessageSquareText size={13} />
                          {t.branches.viewFeedback}
                          <ArrowUpLeft size={13} className="rtl:-scale-x-100" />
                        </Link>
                      </span>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <BranchFormModal open={formOpen} branch={editing} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
      <BranchLinkModal branch={linkBranch} onClose={() => setLinkBranch(null)} />
    </div>
  );
}
