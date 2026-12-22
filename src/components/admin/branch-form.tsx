'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, Hash, MapPin, Phone, Power, Save } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input, Switch } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { ApiClientError, apiRequest } from '@/lib/client-api';
import { cn } from '@/lib/utils';

export interface BranchWithStats {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  totalCount: number;
  avg: number | null;
  positive: number | null;
  last30Count: number;
  last30Avg: number | null;
  todayCount: number;
  spark: number[];
}

interface FormState {
  code: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  isActive: boolean;
}

type FieldKey = keyof FormState;
type Errors = Partial<Record<FieldKey, string>>;

const EMPTY: FormState = {
  code: '',
  nameAr: '',
  nameEn: '',
  cityAr: '',
  cityEn: '',
  addressAr: '',
  addressEn: '',
  phone: '',
  isActive: true,
};

const CODE_RE = /^[A-Z]{3,6}$/;
const PHONE_RE = /^[0-9+\-\s()]{6,20}$/;

export function BranchFormModal({
  open,
  branch,
  onClose,
  onSaved,
}: {
  open: boolean;
  branch: BranchWithStats | null;
  onClose: () => void;
  onSaved: (branch: BranchWithStats, mode: 'create' | 'edit', name: string) => void;
}) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const isEdit = !!branch;

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSaving(false);
    setForm(
      branch
        ? {
            code: branch.code,
            nameAr: branch.nameAr,
            nameEn: branch.nameEn,
            cityAr: branch.cityAr,
            cityEn: branch.cityEn,
            addressAr: branch.addressAr,
            addressEn: branch.addressEn,
            phone: branch.phone,
            isActive: branch.isActive,
          }
        : EMPTY,
    );
  }, [open, branch]);

  const set = useCallback(<K extends FieldKey>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const validate = (values: FormState): Errors => {
    const e: Errors = {};
    if (!values.nameAr.trim() || values.nameAr.trim().length < 2) e.nameAr = t.branches.errNameAr;
    if (!values.nameEn.trim() || values.nameEn.trim().length < 2) e.nameEn = t.branches.errNameEn;
    if (!CODE_RE.test(values.code.trim())) e.code = t.branches.errCode;
    if (!values.cityAr.trim()) e.cityAr = t.branches.errCityAr;
    if (values.phone.trim() && !PHONE_RE.test(values.phone.trim())) e.phone = t.branches.errPhone;
    return e;
  };

  const serverFieldMessage = (key: string): string | undefined => {
    switch (key) {
      case 'code':
        return t.branches.errCode;
      case 'nameAr':
        return t.branches.errNameAr;
      case 'nameEn':
        return t.branches.errNameEn;
      case 'cityAr':
        return t.branches.errCityAr;
      case 'phone':
        return t.branches.errPhone;
      default:
        return undefined;
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      toast.warning(t.toasts.validationTitle, t.toasts.validationDesc);
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      nameAr: form.nameAr.trim(),
      nameEn: form.nameEn.trim(),
      cityAr: form.cityAr.trim(),
      cityEn: form.cityEn.trim() || form.cityAr.trim(),
      addressAr: form.addressAr.trim(),
      addressEn: form.addressEn.trim() || form.addressAr.trim(),
      phone: form.phone.trim(),
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      const res = isEdit
        ? await apiRequest<{ branch: BranchWithStats }>(`/api/branches/${branch!.id}`, { method: 'PATCH', body: payload })
        : await apiRequest<{ branch: BranchWithStats }>('/api/branches', { method: 'POST', body: payload });
      const name = locale === 'ar' ? res.branch.nameAr : res.branch.nameEn;
      onSaved(res.branch, isEdit ? 'edit' : 'create', name);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'code_exists') {
          setErrors((prev) => ({ ...prev, code: t.branches.codeExists }));
          toast.error(t.toasts.validationTitle, t.branches.codeExists);
        } else if (err.code === 'validation_error' && err.fields) {
          const mapped: Errors = {};
          for (const [key, msg] of Object.entries(err.fields)) {
            if (msg === 'invalid_code') mapped.code = t.branches.errCode;
            else if (msg === 'invalid_phone') mapped.phone = t.branches.errPhone;
            else if (key === 'code') mapped.code = t.branches.errCode;
            else {
              const local = serverFieldMessage(key);
              if (local) mapped[key as FieldKey] = local;
            }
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
      title={isEdit ? t.branches.editTitle : t.branches.addTitle}
      subtitle={isEdit ? t.branches.editSubtitle : t.branches.addSubtitle}
      icon={<Building2 size={20} />}
    >
      <form onSubmit={submit} noValidate className="pb-1">
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Input
            label={t.branches.code}
            value={form.code}
            onChange={(e) => set('code', e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 6))}
            error={errors.code}
            hint={!errors.code ? t.branches.codeHint : undefined}
            icon={<Hash size={16} />}
            dir="ltr"
            inputMode="text"
            autoComplete="off"
            className="font-bold tracking-[0.18em] uppercase"
            maxLength={6}
          />
          <Input
            label={t.branches.phone}
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
            error={errors.phone}
            icon={<Phone size={16} />}
            dir="ltr"
            inputMode="tel"
            autoComplete="off"
            placeholder=" "
          />

          <Input
            label={t.branches.nameAr}
            value={form.nameAr}
            onChange={(e) => set('nameAr', e.target.value)}
            error={errors.nameAr}
            maxLength={80}
            autoComplete="off"
            lang="ar"
          />
          <Input
            label={t.branches.nameEn}
            value={form.nameEn}
            onChange={(e) => set('nameEn', e.target.value)}
            error={errors.nameEn}
            maxLength={80}
            autoComplete="off"
            dir="ltr"
            lang="en"
            className="text-start"
          />

          <Input
            label={t.branches.cityAr}
            value={form.cityAr}
            onChange={(e) => set('cityAr', e.target.value)}
            error={errors.cityAr}
            icon={<MapPin size={16} />}
            maxLength={60}
            autoComplete="off"
          />
          <Input
            label={t.branches.cityEn}
            value={form.cityEn}
            onChange={(e) => set('cityEn', e.target.value)}
            icon={<MapPin size={16} />}
            maxLength={60}
            autoComplete="off"
            dir="ltr"
            lang="en"
            className="text-start"
          />

          <Input
            label={t.branches.addressAr}
            value={form.addressAr}
            onChange={(e) => set('addressAr', e.target.value)}
            maxLength={160}
            autoComplete="off"
          />
          <Input
            label={t.branches.addressEn}
            value={form.addressEn}
            onChange={(e) => set('addressEn', e.target.value)}
            maxLength={160}
            autoComplete="off"
            dir="ltr"
            lang="en"
            className="text-start"
          />
        </div>

        {/* Active toggle */}
        <div className="mt-1 flex items-center justify-between gap-4 rounded-2xl border border-line/80 bg-canvas/60 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors duration-300',
                form.isActive ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-100' : 'bg-ink/[0.05] text-ink-faint ring-1 ring-line',
              )}
            >
              <Power size={18} />
            </span>
            <div>
              <p className="text-[13px] font-bold text-ink">{form.isActive ? t.branches.activeLabel : t.branches.inactiveLabel}</p>
              <p className="mt-0.5 text-[11.5px] text-ink-faint">{t.kiosk.branchLabel}</p>
            </div>
          </div>
          <Switch checked={form.isActive} onChange={(v) => set('isActive', v)} label={t.branches.activeLabel} />
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-line/70 pt-5 sm:flex-row sm:justify-end">
          <Button variant="secondary" size="md" onClick={onClose} disabled={saving}>
            {t.common.cancel}
          </Button>
          <Button type="submit" variant="primary" size="md" loading={saving} loadingText={t.common.saving} icon={<Save size={16} />}>
            {isEdit ? t.common.save : t.branches.add}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
