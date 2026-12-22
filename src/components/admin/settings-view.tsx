'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Check,
  Clock,
  Copy,
  Database,
  ExternalLink,
  Eye,
  Heart,
  Info,
  KeyRound,
  Lock,
  Mail,
  Minus,
  MonitorPlay,
  PartyPopper,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  Settings2,
  ShieldCheck,
  Tag,
  Timer,
  UserRound,
} from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { InlineNotice, PageHeader, RoleBadge, RoleIcon } from '@/components/admin/ui';
import { Skeleton } from '@/components/ui/feedback-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { useApi } from '@/lib/use-api';
import { ApiClientError, apiRequest } from '@/lib/client-api';
import { EASE_OUT } from '@/lib/motion';
import { APP_VERSION, cn, formatNumber } from '@/lib/utils';
import type { KioskSettings, Role, SessionUser } from '@/lib/types';

const ROLES: Role[] = ['admin', 'manager', 'viewer'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SLIDER_CLASSES =
  'h-2 w-full flex-1 cursor-pointer appearance-none rounded-full outline-none transition-opacity disabled:cursor-not-allowed disabled:opacity-60 ' +
  '[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-canvas [&::-webkit-slider-thumb]:bg-brand-600 [&::-webkit-slider-thumb]:shadow-[0_2px_10px_rgba(0,0,0,0.45)] [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 hover:[&::-webkit-slider-thumb]:scale-110 focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-brand-500/25 ' +
  '[&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-canvas [&::-moz-range-thumb]:bg-brand-600 [&::-moz-range-thumb]:shadow-[0_2px_10px_rgba(0,0,0,0.45)]';

/* ------------------------------------------------------------------ */
/* Slider field                                                        */
/* ------------------------------------------------------------------ */

function SliderField({
  label,
  hint,
  value,
  min,
  max,
  step,
  unit,
  rangeLabel,
  icon,
  disabled,
  onChange,
  delay,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  rangeLabel: string;
  icon: React.ReactNode;
  disabled?: boolean;
  onChange: (v: number) => void;
  delay: number;
}) {
  const { isRTL } = useI18n();
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const stops = `#2fcf85 0%, #8ff0c0 ${pct}%, rgba(238,247,241,0.12) ${pct}%, rgba(238,247,241,0.12) 100%`;
  const track = isRTL ? `linear-gradient(to left, ${stops})` : `linear-gradient(to right, ${stops})`;
  const clamp = (n: number) => Math.max(min, Math.min(max, n));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: EASE_OUT }}
      className={cn('rounded-2xl border border-line/80 bg-canvas/40 p-4 sm:p-5', disabled && 'opacity-85')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-brand-700 shadow-soft ring-1 ring-line/70">
            {icon}
          </span>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold text-ink">{label}</p>
            <p className="mt-0.5 max-w-[480px] text-[12px] leading-relaxed text-ink-muted">{hint}</p>
          </div>
        </div>
        <div className="inline-flex shrink-0 items-baseline gap-1 rounded-xl bg-brand-50 px-3 py-1.5 ring-1 ring-inset ring-brand-100">
          <span className="text-[22px] font-bold leading-none tabular text-brand-800">{formatNumber(value)}</span>
          <span className="text-[11px] font-semibold text-brand-700">{unit}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(clamp(value - step))}
          disabled={disabled || value <= min}
          aria-label={`- ${step}`}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-soft transition-colors duration-200 hover:border-brand-500/60 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus size={15} />
        </button>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          aria-label={label}
          aria-valuetext={`${value} ${unit}`}
          className={SLIDER_CLASSES}
          style={{ background: track }}
        />
        <button
          type="button"
          onClick={() => onChange(clamp(value + step))}
          disabled={disabled || value >= max}
          aria-label={`+ ${step}`}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-soft transition-colors duration-200 hover:border-brand-500/60 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="mt-2.5 flex items-center justify-between px-0.5 text-[10.5px] font-semibold tabular text-ink-faint">
        <span>
          {formatNumber(min)} {unit}
        </span>
        <span className="text-ink-muted">{rangeLabel}</span>
        <span>
          {formatNumber(max)} {unit}
        </span>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Profile card (self-service account editing)                         */
/* ------------------------------------------------------------------ */

type ProfileErrors = Partial<Record<'name' | 'email' | 'currentPassword' | 'newPassword', string>>;

function ProfileCard({ user }: { user: SessionUser }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [baseline, setBaseline] = useState({ name: user.name, email: user.email });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saving, setSaving] = useState(false);

  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const dirty = trimmedName !== baseline.name || trimmedEmail !== baseline.email || newPassword.length > 0;

  const clearError = (key: keyof ProfileErrors) => {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !dirty) return;

    const next: ProfileErrors = {};
    if (trimmedName.length < 2) next.name = t.settings.errName;
    if (!EMAIL_RE.test(trimmedEmail)) next.email = t.settings.errEmail;
    if (newPassword.length > 0 && newPassword.length < 8) next.newPassword = t.settings.errPassword;
    if (newPassword.length > 0 && currentPassword.length === 0) next.currentPassword = t.settings.errCurrentPassword;
    setErrors(next);
    if (Object.keys(next).length) {
      toast.warning(t.toasts.validationTitle, t.toasts.validationDesc);
      return;
    }

    const payload: { name?: string; email?: string; currentPassword?: string; newPassword?: string } = {};
    if (trimmedName !== baseline.name) payload.name = trimmedName;
    if (trimmedEmail !== baseline.email) payload.email = trimmedEmail;
    if (newPassword.length > 0) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }
    if (Object.keys(payload).length === 0) return;

    setSaving(true);
    try {
      const res = await apiRequest<{ user: SessionUser }>('/api/auth/me', { method: 'PATCH', body: payload });
      const saved = { name: res.user.name, email: res.user.email };
      setBaseline(saved);
      setName(saved.name);
      setEmail(saved.email);
      setCurrentPassword('');
      setNewPassword('');
      setErrors({});
      toast.success(t.settings.profileSaved, t.settings.profileSavedDesc);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'invalid_current_password') {
          setErrors((prev) => ({ ...prev, currentPassword: t.settings.invalidCurrentPassword }));
          toast.error(t.settings.invalidCurrentPassword);
        } else if (err.code === 'email_exists') {
          setErrors((prev) => ({ ...prev, email: t.settings.emailExists }));
          toast.error(t.toasts.validationTitle, t.settings.emailExists);
        } else if (err.code === 'validation_error') {
          const mapped: ProfileErrors = {};
          for (const key of Object.keys(err.fields ?? {})) {
            if (key === 'name') mapped.name = t.settings.errName;
            else if (key === 'email') mapped.email = t.settings.errEmail;
            else if (key === 'currentPassword') mapped.currentPassword = t.settings.errCurrentPassword;
            else if (key === 'newPassword') mapped.newPassword = t.settings.errPassword;
          }
          setErrors(mapped);
          toast.warning(t.toasts.validationTitle, t.toasts.validationDesc);
        } else if (err.code === 'unauthorized') {
          toast.error(t.toasts.unauthorized);
        } else {
          toast.error(t.toasts.errorTitle, t.toasts.networkError);
        }
      } else {
        toast.error(t.toasts.errorTitle, t.toasts.networkError);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.02, ease: EASE_OUT }}
      className="card p-5 sm:p-6"
    >
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
          <UserRound size={19} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-ink">{t.settings.profileTitle}</h2>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-muted">{t.settings.profileDesc}</p>
        </div>
        <span className="ms-auto hidden shrink-0 sm:inline-flex">
          <RoleBadge role={user.role} />
        </span>
      </div>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Input
            label={t.settings.profileName}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearError('name');
            }}
            error={errors.name}
            icon={<UserRound size={16} />}
            maxLength={80}
            autoComplete="name"
          />
          <Input
            label={t.settings.profileEmail}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError('email');
            }}
            error={errors.email}
            icon={<Mail size={16} />}
            dir="ltr"
            className="text-start"
            maxLength={120}
            autoComplete="email"
          />
        </div>

        <div className="mt-1 grid gap-x-4 sm:grid-cols-2">
          <Input
            label={t.settings.currentPassword}
            type="password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              clearError('currentPassword');
            }}
            error={errors.currentPassword}
            icon={<Lock size={16} />}
            dir="ltr"
            className="text-start"
            autoComplete="current-password"
            maxLength={100}
          />
          <Input
            label={t.settings.newPassword}
            type="password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              clearError('newPassword');
            }}
            error={errors.newPassword}
            hint={t.settings.newPasswordHint}
            icon={<KeyRound size={16} />}
            dir="ltr"
            className="text-start"
            autoComplete="new-password"
            maxLength={100}
          />
        </div>

        <div className="mt-1 flex items-center justify-end border-t border-line/70 pt-4">
          <Button
            type="submit"
            variant="primary"
            size="md"
            icon={<Save size={16} />}
            loading={saving}
            loadingText={t.common.saving}
            disabled={!dirty || saving}
          >
            {t.settings.profileSave}
          </Button>
        </div>
      </form>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Settings view                                                       */
/* ------------------------------------------------------------------ */

export function SettingsView({ canWrite, user }: { canWrite: boolean; user: SessionUser }) {
  const { t } = useI18n();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi<{ settings: KioskSettings }>('/api/settings');

  const [saved, setSaved] = useState<KioskSettings | null>(null);
  const [values, setValues] = useState<KioskSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => setOrigin(window.location.origin), []);

  useEffect(() => {
    if (data?.settings) {
      setSaved(data.settings);
      setValues(data.settings);
    }
  }, [data]);

  const dirty = useMemo(() => {
    if (!saved || !values) return false;
    return saved.inactivitySeconds !== values.inactivitySeconds || saved.thankYouSeconds !== values.thankYouSeconds;
  }, [saved, values]);

  const setField = useCallback((key: keyof KioskSettings, value: number) => {
    setValues((prev) => (prev ? { ...prev, [key]: value } : prev));
  }, []);

  const reset = () => {
    if (saved) setValues(saved);
  };

  const save = async () => {
    if (!values || !dirty || saving || !canWrite) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: KioskSettings }>('/api/settings', {
        method: 'PATCH',
        body: values,
      });
      setData({ settings: res.settings });
      toast.success(t.settings.saved, t.settings.savedDesc);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'forbidden') toast.error(t.toasts.forbidden);
      else if (err instanceof ApiClientError && err.code === 'unauthorized') toast.error(t.toasts.unauthorized);
      else toast.error(t.toasts.errorTitle, t.toasts.networkError);
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------ Kiosk URL ------------------------------ */
  const kioskUrl = `${origin}/kiosk`;
  const copyUrl = async () => {
    const text = origin ? kioskUrl : '/kiosk';
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.settings.copied, text);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast.success(t.settings.copied, text);
      } catch {
        toast.info(text);
      }
    }
  };

  /* ------------------------------- Loading ------------------------------- */
  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="space-y-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <div className="card space-y-4 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <Skeleton className="h-11 w-11 rounded-2xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-60" />
                </div>
              </div>
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-[186px] rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-[168px] rounded-3xl" />
          </div>
          <div className="space-y-5">
            <Skeleton className="h-[260px] rounded-3xl" />
            <Skeleton className="h-[300px] rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-5">
        <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} eyebrow={t.nav.settings} />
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
      </div>
    );
  }

  const v = values ?? { inactivitySeconds: 60, thankYouSeconds: 10 };

  return (
    <div className="space-y-5">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} eyebrow={t.nav.settings} />

      {!canWrite ? (
        <InlineNotice tone="info" icon={<Lock size={19} />} title={t.roles.viewer} description={t.settings.readOnly} />
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* ------------------------------ Main column ------------------------------ */}
        <div className="space-y-5">
          <ProfileCard user={user} />

          {/* Kiosk settings card */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.04, ease: EASE_OUT }}
            className="card p-5 sm:p-6"
          >
            <div className="mb-5 flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                <Settings2 size={19} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-ink">{t.settings.kioskTitle}</h2>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-muted">{t.settings.kioskDesc}</p>
              </div>
              <span className="ms-auto hidden shrink-0 items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 text-[10.5px] font-bold text-ink-muted sm:inline-flex">
                <MonitorPlay size={12} className="text-brand-600" />
                {t.nav.kiosk}
              </span>
            </div>

            <div className="space-y-4">
              <SliderField
                label={t.settings.inactivityLabel}
                hint={t.settings.inactivityHint}
                value={v.inactivitySeconds}
                min={15}
                max={180}
                step={5}
                unit={t.settings.min}
                rangeLabel={t.settings.rangeInactivity}
                icon={<Timer size={19} />}
                disabled={!canWrite}
                onChange={(n) => setField('inactivitySeconds', n)}
                delay={0.06}
              />
              <SliderField
                label={t.settings.thankYouLabel}
                hint={t.settings.thankYouHint}
                value={v.thankYouSeconds}
                min={4}
                max={20}
                step={1}
                unit={t.settings.min}
                rangeLabel={t.settings.rangeThankYou}
                icon={<PartyPopper size={19} />}
                disabled={!canWrite}
                onChange={(n) => setField('thankYouSeconds', n)}
                delay={0.12}
              />
            </div>

            <div className="mt-5 flex flex-col-reverse items-stretch gap-3 border-t border-line/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-[12px] font-medium" aria-live="polite">
                {dirty ? (
                  <>
                    <span className="h-2 w-2 animate-pulse rounded-full bg-warn-500" aria-hidden />
                    <span className="font-semibold text-warn-600">
                      {formatNumber(v.inactivitySeconds)} / {formatNumber(v.thankYouSeconds)} {t.settings.min}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-brand-100 text-brand-700">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span className="text-ink-muted">{t.settings.kioskTitle}</span>
                  </>
                )}
              </div>
              {canWrite ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="md"
                    icon={<RotateCcw size={15} />}
                    onClick={reset}
                    disabled={!dirty || saving}
                  >
                    {t.common.reset}
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    icon={<Save size={16} />}
                    loading={saving}
                    loadingText={t.common.saving}
                    onClick={() => void save()}
                    disabled={!dirty || saving}
                  >
                    {t.settings.save}
                  </Button>
                </div>
              ) : null}
            </div>
          </motion.section>

          {/* Security & roles */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: EASE_OUT }}
            className="card p-5 sm:p-6"
          >
            <div className="mb-4 flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold-50 text-gold-700 ring-1 ring-gold-300/40">
                <ShieldCheck size={19} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-ink">{t.settings.securityTitle}</h2>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-muted">{t.settings.securityDesc}</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {ROLES.map((role) => (
                <div key={role} className="flex flex-col rounded-2xl border border-line/80 bg-canvas/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface text-brand-700 shadow-soft ring-1 ring-line/70">
                      <RoleIcon role={role} size={16} />
                    </span>
                    <RoleBadge role={role} />
                  </div>
                  <p className="mt-3 text-[11.5px] leading-relaxed text-ink-muted">
                    {role === 'admin' ? t.roles.adminDesc : role === 'manager' ? t.roles.managerDesc : t.roles.viewerDesc}
                  </p>
                </div>
              ))}
            </div>
          </motion.section>
        </div>

        {/* ------------------------------ Side column ------------------------------ */}
        <div className="space-y-5">
          {/* Behaviour preview */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
            className="relative overflow-hidden rounded-3xl bg-deep-gradient p-5 text-white shadow-card sm:p-6"
          >
            <div className="kiosk-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" aria-hidden />
            <div className="pointer-events-none absolute -end-14 -top-16 h-48 w-48 rounded-full bg-brand-500/30 blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-20 -start-10 h-44 w-44 rounded-full bg-gold-500/20 blur-3xl" aria-hidden />

            <div className="relative flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[14px] font-bold text-white">
                <Eye size={16} className="text-gold-300" />
                {t.settings.previewTitle}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-2.5 py-1 text-[10px] font-bold text-white/75">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-500" />
                </span>
                {t.nav.kiosk}
              </span>
            </div>

            <div className="relative mt-5 space-y-3">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-sm">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-gold-300">
                  <Clock size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-medium leading-snug text-white/65">{t.settings.previewInactivity}</p>
                  <p className="mt-0.5 flex items-baseline gap-1">
                    <span className="text-[23px] font-bold leading-none tabular text-white">
                      {formatNumber(v.inactivitySeconds)}
                    </span>
                    <span className="text-[11.5px] font-semibold text-gold-200">{t.settings.min}</span>
                  </p>
                </div>
                <Timer size={18} className="shrink-0 text-white/25" />
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-sm">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-400/15 text-gold-300">
                  <Heart size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-medium leading-snug text-white/65">{t.settings.previewThankYou}</p>
                  <p className="mt-0.5 flex items-baseline gap-1">
                    <span className="text-[23px] font-bold leading-none tabular text-white">
                      {formatNumber(v.thankYouSeconds)}
                    </span>
                    <span className="text-[11.5px] font-semibold text-gold-200">{t.settings.min}</span>
                  </p>
                </div>
                <PartyPopper size={18} className="shrink-0 text-white/25" />
              </div>
            </div>

            {/* Flow illustration */}
            <div className="relative mt-5 flex items-center gap-1.5" aria-hidden>
              {['bg-brand-500', 'bg-white/25', 'bg-white/25', 'bg-white/25', 'bg-gold-300'].map((c, i) => (
                <span key={i} className={cn('h-1.5 flex-1 rounded-full', c)} />
              ))}
            </div>
          </motion.section>

          {/* About */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: EASE_OUT }}
            className="card p-5 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-canvas text-ink-soft ring-1 ring-line/70">
                <Info size={19} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-ink">{t.settings.aboutTitle}</h2>
                <p className="mt-1 text-[12px] leading-[1.85] text-ink-muted">{t.settings.aboutDesc}</p>
              </div>
            </div>

            <dl className="mt-4 divide-y divide-line/70 border-y border-line/70 text-[12.5px]">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="flex items-center gap-2 font-medium text-ink-muted">
                  <Tag size={14} className="text-ink-faint" />
                  {t.settings.version}
                </dt>
                <dd className="rounded-md bg-canvas px-2 py-0.5 font-bold tabular text-ink-soft ring-1 ring-line/70" dir="ltr">
                  v{APP_VERSION}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="flex items-center gap-2 font-medium text-ink-muted">
                  <Server size={14} className="text-ink-faint" />
                  {t.settings.environment}
                </dt>
                <dd className="font-semibold text-ink-soft">{t.settings.production}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="flex items-center gap-2 font-medium text-ink-muted">
                  <Database size={14} className="text-ink-faint" />
                  {t.settings.database}
                </dt>
                <dd className="text-end font-semibold text-ink-soft">{t.settings.databaseValue}</dd>
              </div>
            </dl>

            <div className="mt-4">
              <p className="mb-1.5 text-[11.5px] font-bold text-ink-muted">{t.settings.kioskUrl}</p>
              <div className="flex items-center gap-2">
                <code
                  className="h-10 min-w-0 flex-1 truncate rounded-xl border border-line bg-canvas px-3 py-0 text-[12px] font-semibold leading-10 text-ink-soft"
                  dir="ltr"
                >
                  {origin ? kioskUrl : '/kiosk'}
                </code>
                <button
                  type="button"
                  onClick={() => void copyUrl()}
                  aria-label={t.settings.copy}
                  title={t.settings.copy}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-soft transition-colors duration-200 hover:border-brand-500/60 hover:text-brand-700 active:scale-95"
                >
                  <Copy size={15} />
                </button>
                <a
                  href="/kiosk"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.nav.kiosk}
                  title={t.nav.kiosk}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-soft transition-colors duration-200 hover:border-brand-500/60 hover:text-brand-700 active:scale-95"
                >
                  <ExternalLink size={15} />
                </a>
              </div>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
