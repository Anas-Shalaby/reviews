'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  Clock,
  Eye,
  Lock,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  SearchX,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { PageHeader, RoleBadge, RoleIcon } from '@/components/admin/ui';
import { Avatar, EmptyState, Skeleton } from '@/components/ui/feedback-ui';
import { Button } from '@/components/ui/button';
import { Input, Switch } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useConfirm } from '@/components/ui/confirm';
import { useToast } from '@/components/ui/toast';
import { ApiClientError, apiRequest } from '@/lib/client-api';
import { useApi } from '@/lib/use-api';
import { EASE_OUT, springSnappy } from '@/lib/motion';
import { cn, formatDateTime, formatNumber, timeAgo } from '@/lib/utils';
import type { Role, SessionUser, TeamMember } from '@/lib/types';

const ROLES: Role[] = ['admin', 'manager', 'viewer'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ------------------------------------------------------------------ */
/* Member form modal                                                   */
/* ------------------------------------------------------------------ */

interface MemberForm {
  name: string;
  email: string;
  role: Role;
  password: string;
  isActive: boolean;
}

type MemberErrors = Partial<Record<'name' | 'email' | 'role' | 'password', string>>;

function MemberFormModal({
  open,
  member,
  currentUserId,
  onClose,
  onSaved,
}: {
  open: boolean;
  member: TeamMember | null;
  currentUserId: number;
  onClose: () => void;
  onSaved: (user: TeamMember, mode: 'create' | 'edit') => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const isEdit = !!member;
  const isSelf = !!member && member.id === currentUserId;

  const [form, setForm] = useState<MemberForm>({ name: '', email: '', role: 'viewer', password: '', isActive: true });
  const [errors, setErrors] = useState<MemberErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSaving(false);
    setForm(
      member
        ? { name: member.name, email: member.email, role: member.role, password: '', isActive: member.isActive }
        : { name: '', email: '', role: 'viewer', password: '', isActive: true },
    );
  }, [open, member]);

  const set = useCallback(<K extends keyof MemberForm>(key: K, value: MemberForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key as keyof MemberErrors] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const next: MemberErrors = {};
    if (form.name.trim().length < 2) next.name = t.team.errName;
    if (!EMAIL_RE.test(form.email.trim())) next.email = t.team.errEmail;
    if (!ROLES.includes(form.role)) next.role = t.team.errRole;
    if (!isEdit && form.password.length < 8) next.password = t.team.errPassword;
    if (isEdit && form.password.length > 0 && form.password.length < 8) next.password = t.team.errPassword;
    setErrors(next);
    if (Object.keys(next).length) {
      toast.warning(t.toasts.validationTitle, t.toasts.validationDesc);
      return;
    }

    setSaving(true);
    try {
      let res: { user: TeamMember };
      if (isEdit && member) {
        const payload: Record<string, unknown> = {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          isActive: form.isActive,
        };
        if (form.password) payload.password = form.password;
        res = await apiRequest<{ user: TeamMember }>(`/api/users/${member.id}`, { method: 'PATCH', body: payload });
      } else {
        res = await apiRequest<{ user: TeamMember }>('/api/users', {
          method: 'POST',
          body: {
            name: form.name.trim(),
            email: form.email.trim(),
            role: form.role,
            password: form.password,
          },
        });
      }
      onSaved(res.user, isEdit ? 'edit' : 'create');
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'email_exists') {
          setErrors((prev) => ({ ...prev, email: t.team.emailExists }));
          toast.error(t.toasts.validationTitle, t.team.emailExists);
        } else if (err.code === 'last_admin') {
          toast.error(t.team.lastAdmin);
        } else if (err.code === 'cannot_change_own_role') {
          toast.error(t.team.selfRole);
        } else if (err.code === 'cannot_deactivate_self') {
          toast.error(t.team.selfDeactivate);
        } else if (err.code === 'validation_error') {
          const mapped: MemberErrors = {};
          for (const key of Object.keys(err.fields ?? {})) {
            if (key === 'name') mapped.name = t.team.errName;
            else if (key === 'email') mapped.email = t.team.errEmail;
            else if (key === 'password') mapped.password = t.team.errPassword;
            else if (key === 'role') mapped.role = t.team.errRole;
          }
          setErrors(mapped);
          toast.warning(t.toasts.validationTitle, t.toasts.validationDesc);
        } else if (err.code === 'forbidden') {
          toast.error(t.toasts.forbidden);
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
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? t.team.editTitle : t.team.addTitle}
      subtitle={isEdit ? t.team.editSubtitle : t.team.addSubtitle}
      icon={isEdit ? <UserRound size={20} /> : <UserPlus size={20} />}
    >
      <form onSubmit={submit} noValidate className="pb-1">
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Input
            label={t.team.name}
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            error={errors.name}
            icon={<UserRound size={16} />}
            maxLength={80}
            autoComplete="off"
          />
          <Input
            label={t.team.email}
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            error={errors.email}
            icon={<Mail size={16} />}
            dir="ltr"
            className="text-start"
            maxLength={120}
            autoComplete="off"
          />
        </div>

        {/* Role */}
        <div className="mt-1">
          <p className="mb-2 text-[12.5px] font-semibold text-ink-soft">{t.team.role}</p>
          <div
            className="grid gap-2.5 sm:grid-cols-3"
            role="radiogroup"
            aria-label={t.team.role}
            aria-disabled={isSelf || saving}
          >
            {ROLES.map((role) => {
              const active = form.role === role;
              const disabled = isSelf || saving;
              return (
                <button
                  key={role}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  onClick={() => set('role', role)}
                  className={cn(
                    'relative flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-start outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-brand-500/40',
                    active
                      ? 'border-brand-300 bg-brand-50/70 ring-4 ring-brand-500/10'
                      : 'border-line bg-surface hover:border-brand-500/40 hover:bg-brand-50/30',
                    disabled && 'cursor-not-allowed opacity-70',
                  )}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span
                      className={cn(
                        'grid h-8 w-8 place-items-center rounded-xl transition-colors duration-200',
                        active ? 'bg-brand-600 text-white' : 'bg-canvas text-ink-muted',
                      )}
                    >
                      <RoleIcon role={role} size={15} />
                    </span>
                    <span
                      className={cn(
                        'grid h-5 w-5 place-items-center rounded-full border transition-colors duration-200',
                        active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-surface text-transparent',
                      )}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </span>
                  <span className={cn('text-[12.5px] font-bold', active ? 'text-brand-800' : 'text-ink')}>
                    {role === 'admin' ? t.roles.admin : role === 'manager' ? t.roles.manager : t.roles.viewer}
                  </span>
                  <span className="text-[10.5px] leading-relaxed text-ink-muted">
                    {role === 'admin' ? t.roles.adminDesc : role === 'manager' ? t.roles.managerDesc : t.roles.viewerDesc}
                  </span>
                </button>
              );
            })}
          </div>
          {isSelf ? (
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px] font-medium text-warn-600">
              <Lock size={12} />
              {t.team.selfRole}
            </p>
          ) : errors.role ? (
            <p className="mt-2 text-[12px] font-medium text-danger-600">{errors.role}</p>
          ) : null}
        </div>

        {/* Password */}
        <div className="mt-3">
          <Input
            label={isEdit ? t.team.passwordEdit : t.team.password}
            type="password"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            error={errors.password}
            hint={isEdit ? t.team.passwordHint : t.team.passwordRule}
            icon={<Lock size={16} />}
            dir="ltr"
            className="text-start"
            autoComplete="new-password"
            maxLength={100}
          />
        </div>

        {/* Active switch (edit only) */}
        {isEdit ? (
          <div className="mt-1 flex items-center justify-between gap-4 rounded-2xl border border-line/80 bg-canvas/60 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 transition-colors duration-200',
                  form.isActive ? 'bg-brand-50 text-brand-700 ring-brand-100' : 'bg-ink/[0.05] text-ink-faint ring-line',
                )}
              >
                <ShieldCheck size={18} />
              </span>
              <div>
                <p className="text-[13px] font-bold text-ink">{form.isActive ? t.team.active : t.team.inactive}</p>
                <p className="mt-0.5 text-[11.5px] text-ink-faint">{form.email}</p>
              </div>
            </div>
            <Switch
              checked={form.isActive}
              onChange={(v) => set('isActive', v)}
              disabled={isSelf || saving}
              label={t.team.active}
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line/70 pt-5 sm:flex-row sm:justify-end">
          <Button variant="secondary" size="md" onClick={onClose} disabled={saving}>
            {t.common.cancel}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={saving}
            loadingText={t.common.saving}
            icon={isEdit ? <Save size={16} /> : <Plus size={16} />}
          >
            {isEdit ? t.common.save : t.team.add}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Team view                                                           */
/* ------------------------------------------------------------------ */

export function TeamView({ currentUser }: { currentUser: SessionUser }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();

  const { data, loading, refreshing, error, reload, setData } = useApi<{ users: TeamMember[] }>('/api/users');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const users = useMemo(() => data?.users ?? [], [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.name, u.email, u.role, u.role === 'admin' ? t.roles.admin : u.role === 'manager' ? t.roles.manager : t.roles.viewer].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [users, search, t.roles]);

  const counts = useMemo(() => {
    const active = users.filter((u) => u.isActive).length;
    return { total: users.length, active, inactive: users.length - active };
  }, [users]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (u: TeamMember) => {
    setEditing(u);
    setModalOpen(true);
  };

  const handleSaved = (user: TeamMember, mode: 'create' | 'edit') => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        users: mode === 'create' ? [...prev.users, user] : prev.users.map((u) => (u.id === user.id ? user : u)),
      };
    });
    if (mode === 'create') toast.success(t.toasts.memberAdded, t.toasts.memberAddedDesc.replace('{name}', user.name));
    else toast.success(t.toasts.memberUpdated, t.toasts.memberUpdatedDesc);
    reload();
  };

  const toggleActive = async (u: TeamMember, next: boolean) => {
    if (busyId != null || u.id === currentUser.id) return;
    if (!next) {
      const ok = await confirm({
        title: t.team.deactivateTitle,
        description: t.team.deactivateDesc.replace('{name}', u.name),
        confirmLabel: t.team.deactivateConfirm,
        cancelLabel: t.common.cancel,
        tone: 'warning',
        icon: <UserX size={24} />,
      });
      if (!ok) return;
    }
    setBusyId(u.id);
    try {
      const res = await apiRequest<{ user: TeamMember }>(`/api/users/${u.id}`, {
        method: 'PATCH',
        body: { isActive: next },
      });
      setData((prev) => (prev ? { users: prev.users.map((x) => (x.id === u.id ? res.user : x)) } : prev));
      toast.success(t.toasts.memberUpdated, t.toasts.memberUpdatedDesc);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'last_admin') toast.error(t.team.lastAdmin);
        else if (err.code === 'cannot_deactivate_self') toast.error(t.team.selfDeactivate);
        else if (err.code === 'forbidden') toast.error(t.toasts.forbidden);
        else if (err.code === 'unauthorized') toast.error(t.toasts.unauthorized);
        else toast.error(t.toasts.errorTitle, t.toasts.networkError);
      } else {
        toast.error(t.toasts.errorTitle, t.toasts.networkError);
      }
    } finally {
      setBusyId(null);
    }
  };

  const roleLabel = (role: Role) => (role === 'admin' ? t.roles.admin : role === 'manager' ? t.roles.manager : t.roles.viewer);

  /* ------------------------------- Render ------------------------------ */
  return (
    <div className="space-y-5">
      <PageHeader
        title={t.team.title}
        subtitle={t.team.subtitle}
        eyebrow={t.nav.team}
        actions={
          <>
            <div className="relative w-full sm:w-[260px]">
              <Search size={15} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.team.searchPlaceholder}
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
            <Button variant="primary" size="md" icon={<UserPlus size={16} />} onClick={openAdd}>
              {t.team.add}
            </Button>
          </>
        }
      />

      {/* Summary strip */}
      {data ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: t.team.members, value: counts.total, icon: <Users size={18} />, tone: 'bg-brand-50 text-brand-700 ring-brand-100' },
            { label: t.team.active, value: counts.active, icon: <UserCheck size={18} />, tone: 'bg-gold-50 text-gold-700 ring-gold-300/40' },
            { label: t.team.inactive, value: counts.inactive, icon: <UserX size={18} />, tone: 'bg-ink/[0.05] text-ink-muted ring-line' },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.03 + i * 0.04, ease: EASE_OUT }}
              className="flex items-center gap-3 rounded-2xl border border-line/80 bg-surface px-4 py-3 shadow-soft"
            >
              <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1', item.tone)}>{item.icon}</span>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-semibold text-ink-muted">{item.label}</p>
                <p className="text-[20px] font-bold leading-tight tracking-tight tabular text-ink">{formatNumber(item.value)}</p>
              </div>
            </motion.div>
          ))}
        </div>
      ) : null}

      {/* Content */}
      {loading && !data ? (
        <div className="card overflow-hidden">
          <div className="border-b border-line/70 bg-canvas/40 px-5 py-4">
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="divide-y divide-line/60">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-11 w-11 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
                <Skeleton className="h-6 w-10 rounded-full" />
                <Skeleton className="hidden h-9 w-16 rounded-xl md:block" />
              </div>
            ))}
          </div>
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
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<SearchX size={28} />}
            title={t.team.emptyTitle}
            description={users.length === 0 ? t.team.emptyDesc : t.team.subtitle}
            action={
              search ? (
                <Button variant="soft" size="sm" icon={<X size={14} />} onClick={() => setSearch('')}>
                  {t.feedback.clear}
                </Button>
              ) : (
                <Button variant="primary" size="sm" icon={<UserPlus size={15} />} onClick={openAdd}>
                  {t.team.add}
                </Button>
              )
            }
          />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
          className={cn('card overflow-hidden transition-opacity duration-300', refreshing && 'opacity-70')}
        >
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px] border-collapse text-start">
              <thead>
                <tr className="border-b border-line/70 bg-canvas/50 text-[11.5px] font-semibold text-ink-muted">
                  <th className="px-5 py-3 text-start font-semibold">{t.team.members}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.team.role}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.team.active}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.team.lastLogin}</th>
                  <th className="px-3 py-3 text-start font-semibold">{t.team.joined}</th>
                  <th className="px-5 py-3 text-end font-semibold">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => {
                  const isSelf = u.id === currentUser.id;
                  const busy = busyId === u.id;
                  return (
                    <motion.tr
                      key={u.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: Math.min(i, 9) * 0.03, ease: EASE_OUT }}
                      className={cn('border-b border-line/50 align-middle transition-colors duration-200 last:border-0 hover:bg-brand-50/30', !u.isActive && 'bg-canvas/30')}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={cn('relative', !u.isActive && 'opacity-60 grayscale')}>
                            <Avatar name={u.name} size="md" />
                            <span
                              className={cn(
                                'absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-surface',
                                u.isActive ? 'bg-brand-500' : 'bg-ink-faint',
                              )}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 text-[13.5px] font-bold text-ink">
                              <span className="truncate">{u.name}</span>
                              {isSelf ? (
                                <span className="shrink-0 rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-gold-700">
                                  {t.team.you}
                                </span>
                              ) : null}
                            </p>
                            <p className="mt-0.5 truncate text-[12px] font-medium text-ink-muted" dir="ltr">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2.5">
                          {busy ? (
                            <RefreshCw size={15} className="animate-spin text-brand-600" />
                          ) : (
                            <Switch
                              checked={u.isActive}
                              onChange={(next) => void toggleActive(u, next)}
                              disabled={isSelf || (busyId != null && !busy)}
                              label={u.isActive ? t.team.active : t.team.inactive}
                            />
                          )}
                          <span className={cn('text-[11.5px] font-semibold', u.isActive ? 'text-brand-700' : 'text-ink-faint')}>
                            {u.isActive ? t.team.active : t.team.inactive}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        {u.lastLogin ? (
                          <>
                            <p className="text-[12px] font-semibold text-ink-soft">{timeAgo(u.lastLogin, locale)}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-[10.5px] font-medium text-ink-faint">
                              <Clock size={11} />
                              {formatDateTime(u.lastLogin, locale, 'datetime')}
                            </p>
                          </>
                        ) : (
                          <span className="text-[12px] font-medium text-ink-faint">{t.team.never}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[12px] font-medium text-ink-muted">
                        {formatDateTime(u.createdAt, locale, 'date')}
                      </td>
                      <td className="px-5 py-3.5 text-end">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12px] font-semibold text-ink-soft shadow-soft transition-colors duration-200 hover:border-brand-500/60 hover:bg-brand-50 hover:text-brand-700"
                        >
                          <Pencil size={13} />
                          {t.common.edit}
                        </button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 p-3 sm:p-4 md:hidden">
            <AnimatePresence initial={false}>
              {filtered.map((u, i) => {
                const isSelf = u.id === currentUser.id;
                const busy = busyId === u.id;
                return (
                  <motion.li
                    key={u.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.3, delay: Math.min(i, 6) * 0.03, ease: EASE_OUT }}
                    className={cn('rounded-2xl border border-line/80 p-4', u.isActive ? 'bg-surface' : 'bg-canvas/40')}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn('relative', !u.isActive && 'opacity-60 grayscale')}>
                        <Avatar name={u.name} size="md" />
                        <span
                          className={cn(
                            'absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-surface',
                            u.isActive ? 'bg-brand-500' : 'bg-ink-faint',
                          )}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-bold text-ink">
                          <span className="truncate">{u.name}</span>
                          {isSelf ? (
                            <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-gold-700">{t.team.you}</span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] font-medium text-ink-muted" dir="ltr">
                          {u.email}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <RoleBadge role={u.role} />
                          <span className={cn('text-[11px] font-semibold', u.isActive ? 'text-brand-700' : 'text-ink-faint')}>
                            {u.isActive ? t.team.active : t.team.inactive}
                          </span>
                        </div>
                      </div>
                      {busy ? (
                        <RefreshCw size={16} className="mt-1 shrink-0 animate-spin text-brand-600" />
                      ) : (
                        <Switch
                          checked={u.isActive}
                          onChange={(next) => void toggleActive(u, next)}
                          disabled={isSelf || (busyId != null && !busy)}
                          label={u.isActive ? t.team.active : t.team.inactive}
                        />
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/60 pt-3">
                      <p className="min-w-0 text-[11px] font-medium text-ink-faint">
                        <span className="block truncate">
                          {t.team.lastLogin}: {u.lastLogin ? timeAgo(u.lastLogin, locale) : t.team.never}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1">
                          <CalendarDays size={11} />
                          {t.team.joined}: {formatDateTime(u.createdAt, locale, 'date')}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12px] font-semibold text-ink-soft shadow-soft transition-colors hover:border-brand-500/60 hover:text-brand-700"
                      >
                        <Pencil size={13} />
                        {t.common.edit}
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </motion.div>
      )}

      <MemberFormModal
        open={modalOpen}
        member={editing}
        currentUserId={currentUser.id}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
