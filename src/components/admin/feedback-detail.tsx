'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Eye,
  Flag,
  Gauge,
  HeartHandshake,
  Inbox,
  Loader2,
  Lock,
  MessageSquareQuote,
  Phone,
  Pill,
  RefreshCw,
  Save,
  Sparkles,
  Store,
  UserRound,
} from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { StatusBadge, Stars } from '@/components/ui/feedback-ui';
import { TagPill } from '@/components/admin/ui';
import { RatingFace } from '@/components/kiosk/faces';
import { useToast } from '@/components/ui/toast';
import { apiRequest, ApiClientError } from '@/lib/client-api';
import { useApi } from '@/lib/use-api';
import { RATING_COLORS } from '@/lib/tags';
import { EASE_OUT, springSnappy } from '@/lib/motion';
import { cn, formatDateTime, formatNumber } from '@/lib/utils';
import type { FeedbackItem, FeedbackStatus, ServiceKey } from '@/lib/types';

const SERVICE_META: { key: ServiceKey; icon: typeof Gauge }[] = [
  { key: 'speed', icon: Gauge },
  { key: 'staff', icon: HeartHandshake },
  { key: 'availability', icon: Pill },
  { key: 'cleanliness', icon: Sparkles },
];

const STATUS_OPTIONS: {
  value: FeedbackStatus;
  icon: typeof Inbox;
  active: string;
  iconWrap: string;
}[] = [
  { value: 'new', icon: Inbox, active: 'border-info-500 bg-info-50 ring-info-500/15', iconWrap: 'bg-info-100 text-info-600' },
  { value: 'reviewed', icon: Eye, active: 'border-ink-faint bg-ink/[0.04] ring-ink-faint/15', iconWrap: 'bg-ink/10 text-ink-soft' },
  { value: 'resolved', icon: CheckCircle2, active: 'border-brand-500 bg-brand-50 ring-brand-500/15', iconWrap: 'bg-brand-100 text-brand-700' },
  { value: 'flagged', icon: Flag, active: 'border-warn-500 bg-warn-50 ring-warn-500/15', iconWrap: 'bg-warn-100 text-warn-600' },
];

export function FeedbackDetailModal({
  feedbackId,
  onClose,
  canWrite,
  onChanged,
}: {
  feedbackId: number | null;
  onClose: () => void;
  canWrite: boolean;
  onChanged?: (item: FeedbackItem) => void;
}) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const { data, loading, error, reload } = useApi<{ item: FeedbackItem }>(feedbackId ? `/api/feedback/${feedbackId}` : null);
  const [item, setItem] = useState<FeedbackItem | null>(null);
  const [saving, setSaving] = useState<FeedbackStatus | null>(null);
  const [actionDraft, setActionDraft] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  // Sync local copy with the fetched record when the modal opens a new id
  useEffect(() => {
    if (data?.item && feedbackId != null && data.item.id === feedbackId) setItem(data.item);
  }, [data, feedbackId]);

  useEffect(() => {
    setItem(null);
    setSaving(null);
    setSavingAction(false);
  }, [feedbackId]);

  // Keep the free-text action draft in sync with the loaded/updated record
  const actionTaken = item?.actionTaken ?? null;
  const itemId = item?.id ?? null;
  useEffect(() => {
    setActionDraft(actionTaken ?? '');
  }, [itemId, actionTaken]);

  const current = item && feedbackId != null && item.id === feedbackId ? item : null;

  const saveAction = async () => {
    if (!current || !canWrite || savingAction) return;
    const next = actionDraft.trim().slice(0, 1000);
    if (next === (current.actionTaken ?? '')) return;
    setSavingAction(true);
    try {
      const res = await apiRequest<{ item: FeedbackItem }>(`/api/feedback/${current.id}`, {
        method: 'PATCH',
        body: { actionTaken: next ? next : null },
      });
      setItem(res.item);
      onChanged?.(res.item);
      toast.success(t.feedback.actionSaved, t.feedback.actionSavedDesc);
    } catch (err) {
      const code = err instanceof ApiClientError ? err.code : 'unknown_error';
      if (code === 'forbidden') toast.error(t.toasts.forbidden);
      else if (code === 'unauthorized') toast.error(t.toasts.unauthorized);
      else toast.error(t.toasts.errorTitle, t.toasts.networkError);
    } finally {
      setSavingAction(false);
    }
  };

  const updateStatus = async (status: FeedbackStatus) => {
    if (!current || !canWrite || saving || status === current.status) return;
    setSaving(status);
    try {
      const res = await apiRequest<{ item: FeedbackItem }>(`/api/feedback/${current.id}`, {
        method: 'PATCH',
        body: { status },
      });
      setItem(res.item);
      onChanged?.(res.item);
      toast.success(t.toasts.statusUpdated, t.toasts.statusUpdatedDesc);
    } catch (err) {
      const code = err instanceof ApiClientError ? err.code : 'unknown_error';
      if (code === 'forbidden') toast.error(t.toasts.forbidden);
      else if (code === 'unauthorized') toast.error(t.toasts.unauthorized);
      else toast.error(t.toasts.errorTitle, t.toasts.networkError);
    } finally {
      setSaving(null);
    }
  };

  const tone = current ? RATING_COLORS[current.overall] ?? RATING_COLORS[3] : RATING_COLORS[3];
  const loadingState = !current && (loading || !!feedbackId);

  return (
    <Modal
      open={feedbackId != null}
      onClose={onClose}
      size="lg"
      title={t.feedback.detailTitle}
      subtitle={feedbackId != null ? t.feedback.detailSubtitle.replace('{id}', String(feedbackId)) : undefined}
      icon={<MessageSquareQuote size={20} />}
      footer={
        <>
          <Button variant="secondary" size="md" onClick={onClose}>
            {t.common.close}
          </Button>
        </>
      }
    >
      {error && !current ? (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-danger-50 text-danger-600">
            <RefreshCw size={22} />
          </span>
          <p className="text-[13.5px] font-semibold text-ink">{t.toasts.networkError}</p>
          <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={reload}>
            {t.common.retry}
          </Button>
        </div>
      ) : loadingState || !current ? (
        <div className="space-y-4 py-1">
          <div className="skeleton-shimmer h-[118px] rounded-3xl" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton-shimmer h-[72px] rounded-2xl" />
            ))}
          </div>
          <div className="skeleton-shimmer h-[92px] rounded-2xl" />
          <div className="skeleton-shimmer h-[86px] rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-5 pb-1">
          {/* Summary hero */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="relative overflow-hidden rounded-3xl bg-deep-gradient p-5 text-white sm:p-6"
          >
            <div className="pointer-events-none absolute -end-10 -top-14 h-44 w-44 rounded-full blur-3xl" style={{ backgroundColor: `${tone.main}45` }} aria-hidden />
            <div className="kiosk-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" aria-hidden />
            <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[26px] bg-white/10 ring-1 ring-white/15">
                <RatingFace level={current.overall} size={62} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-gold-200/85">{t.feedback.overallRating}</p>
                <div className="mt-1 flex items-end gap-2.5">
                  <span className="text-[38px] font-bold leading-none tabular" style={{ color: tone.main }}>
                    {formatNumber(current.overall, 1)}
                  </span>
                  <span className="mb-1 text-[13px] font-medium text-white/55">/ 5</span>
                  <span className="mb-[7px] ms-1">
                    <Stars value={current.overall} size={15} />
                  </span>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-white/65">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white/90">
                    <Store size={13} className="text-gold-300" />
                    {locale === 'ar' ? current.branchNameAr : current.branchNameEn}
                  </span>
                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide" dir="ltr">
                    {current.branchCode}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock size={13} className="text-gold-300" />
                    {formatDateTime(current.createdAt, locale, 'datetime')}
                  </span>
                </p>
              </div>
              <div className="shrink-0">
                <StatusBadge status={current.status} className="border-white/15 bg-white/10 !text-white" />
              </div>
            </div>
          </motion.div>

          {/* Services */}
          <section>
            <h3 className="mb-2.5 text-[13px] font-bold text-ink">{t.feedback.servicesRating}</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SERVICE_META.map(({ key, icon: Icon }, i) => {
                const value = current[key];
                const c = RATING_COLORS[value] ?? RATING_COLORS[3];
                return (
                  <motion.div
                    key={key}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.05 + i * 0.05 }}
                    className="flex items-center gap-3 rounded-2xl border border-line/80 bg-canvas/50 px-3.5 py-3"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-brand-700 shadow-soft ring-1 ring-line/70">
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink-soft">{t.services[key]}</p>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.06]">
                        <motion.span
                          initial={{ width: 0 }}
                          animate={{ width: `${(value / 5) * 100}%` }}
                          transition={{ duration: 0.6, delay: 0.12 + i * 0.05, ease: EASE_OUT }}
                          className="block h-full rounded-full"
                          style={{ backgroundColor: c.main }}
                        />
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-bold tabular" style={{ backgroundColor: c.soft, color: c.deep }}>
                      {formatNumber(value, 1)}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Comment */}
          <section>
            <h3 className="mb-2.5 text-[13px] font-bold text-ink">{t.feedback.commentLabel}</h3>
            {current.comment ? (
              <div className="relative overflow-hidden rounded-2xl border border-brand-100/80 bg-gradient-to-br from-brand-50/70 via-surface to-surface p-4 pt-5">
                <MessageSquareQuote size={34} className="pointer-events-none absolute -top-1 end-3 text-brand-300/35" aria-hidden />
                <p className="relative whitespace-pre-line text-[13.5px] leading-[1.9] text-ink-soft">{current.comment}</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-canvas/40 px-4 py-4 text-center text-[12.5px] font-medium text-ink-faint">
                {t.feedback.noComment}
              </div>
            )}
          </section>

          {/* Tags */}
          {current.tags.length > 0 ? (
            <section>
              <h3 className="mb-2.5 text-[13px] font-bold text-ink">{t.feedback.tagsLabel}</h3>
              <div className="flex flex-wrap gap-2">
                {current.tags.map((tag) => (
                  <TagPill key={tag} tag={tag} negative={current.overall <= 2} />
                ))}
              </div>
            </section>
          ) : null}

          {/* Customer contact details (optional, left on the kiosk) */}
          <section className="rounded-2xl border border-line/80 p-4">
            <h3 className="flex items-center gap-2 text-[13px] font-bold text-ink">
              <Phone size={14} className="text-brand-600" />
              {t.feedback.contactTitle}
            </h3>
            {current.customerName || current.customerPhone ? (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {current.customerName ? (
                  <span className="inline-flex items-center gap-2 rounded-xl bg-canvas px-3 py-2 text-[12.5px] font-semibold text-ink-soft ring-1 ring-line/70">
                    <UserRound size={14} className="text-ink-faint" />
                    {current.customerName}
                  </span>
                ) : null}
                {current.customerPhone ? (
                  <a
                    href={`tel:${current.customerPhone.replace(/[^\d+]/g, '')}`}
                    dir="ltr"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-[12.5px] font-bold text-brand-700 ring-1 ring-brand-100 transition-colors hover:bg-brand-100"
                  >
                    <Phone size={14} />
                    {current.customerPhone}
                  </a>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-[12px] font-medium text-ink-faint">{t.feedback.contactNone}</p>
            )}
          </section>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl bg-canvas px-4 py-3 text-[12px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquareQuote size={13} className="text-ink-faint" />
              {t.feedback.source}: <span className="font-semibold text-ink-soft">{t.feedback.sourceKiosk}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock size={13} className="text-ink-faint" />
              {t.feedback.submittedAt}: <span className="font-semibold text-ink-soft">{formatDateTime(current.createdAt, locale, 'long')}</span>
            </span>
          </div>

          {/* Status update */}
          <section className="rounded-2xl border border-line/80 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-[13px] font-bold text-ink">{t.feedback.updateStatus}</h3>
              {!canWrite ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-info-50 px-2.5 py-1 text-[11px] font-semibold text-info-600">
                  <Lock size={11} />
                  {t.roles.viewer}
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STATUS_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = current.status === opt.value;
                const busy = saving === opt.value;
                return (
                  <motion.button
                    key={opt.value}
                    type="button"
                    whileHover={canWrite && !active ? { y: -2 } : undefined}
                    whileTap={canWrite && !active ? { scale: 0.97 } : undefined}
                    transition={springSnappy}
                    disabled={!canWrite || !!saving}
                    aria-pressed={active}
                    onClick={() => updateStatus(opt.value)}
                    className={cn(
                      'relative flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-start text-[12.5px] font-semibold transition-colors duration-200 disabled:cursor-not-allowed',
                      active
                        ? cn(opt.active, 'ring-4')
                        : 'border-line bg-surface text-ink-soft hover:border-brand-500/50 hover:bg-brand-50/40',
                      !canWrite && !active && 'opacity-55',
                    )}
                  >
                    <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-xl', active ? opt.iconWrap : 'bg-canvas text-ink-faint')}>
                      {busy ? <RefreshCw size={14} className="animate-spin" /> : <Icon size={15} />}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">{t.feedback.statusLabels[opt.value]}</span>
                    {active ? (
                      <motion.span
                        layoutId="status-check"
                        transition={springSnappy}
                        className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-brand-950"
                      >
                        <Check size={12} strokeWidth={3} />
                      </motion.span>
                    ) : null}
                  </motion.button>
                );
              })}
            </div>
            {!canWrite ? (
              <p className="mt-3 text-[11.5px] leading-relaxed text-ink-faint">{t.settings.readOnly}</p>
            ) : null}
          </section>

          {/* Free-text action taken — written by the team, no forced options */}
          <section className="rounded-2xl border border-line/80 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-[13px] font-bold text-ink">
                <ClipboardList size={14} className="text-gold-600" />
                {t.feedback.actionTitle}
              </h3>
              {current.actionAt ? (
                <span className="inline-flex flex-wrap items-center gap-1 text-[11px] font-medium text-ink-faint">
                  {t.feedback.actionLastUpdated}: {formatDateTime(current.actionAt, locale, 'datetime')}
                  {current.actionBy ? ` · ${t.feedback.actionBy} ${current.actionBy}` : ''}
                </span>
              ) : null}
            </div>
            <textarea
              value={actionDraft}
              onChange={(e) => setActionDraft(e.target.value.slice(0, 1000))}
              disabled={!canWrite || savingAction}
              rows={3}
              maxLength={1000}
              placeholder={t.feedback.actionPlaceholder}
              aria-label={t.feedback.actionTitle}
              className="input-base min-h-[92px] resize-y py-3 text-[13px] leading-relaxed disabled:cursor-not-allowed disabled:opacity-70"
            />
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11.5px] leading-relaxed text-ink-faint">{t.feedback.actionHint}</p>
              {canWrite ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void saveAction()}
                  disabled={savingAction || actionDraft.trim() === (current.actionTaken ?? '')}
                  icon={savingAction ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  className="shrink-0"
                >
                  {t.feedback.actionSave}
                </Button>
              ) : null}
            </div>
          </section>
        </div>
      )}
    </Modal>
  );
}
