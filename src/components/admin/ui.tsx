'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  BriefcaseBusiness,
  Eye,
  Minus,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { EASE_OUT, fadeUp, stagger } from '@/lib/motion';
import type { Role, TagKey } from '@/lib/types';
import { cn, signedNumber } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Page header                                                         */
/* ------------------------------------------------------------------ */

export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:mb-7 lg:flex-row lg:items-end lg:justify-between">
      <motion.div variants={fadeUp} initial="hidden" animate="show" className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="text-[25px] font-bold leading-tight tracking-tight text-ink sm:text-[29px]">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-[640px] text-[13.5px] leading-relaxed text-ink-muted">{subtitle}</p> : null}
      </motion.div>
      {actions ? (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="show"
          transition={{ delay: 0.08 }}
          className="flex flex-wrap items-center gap-2.5"
        >
          {actions}
        </motion.div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Card primitives                                                     */
/* ------------------------------------------------------------------ */

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('card', className)}>{children}</div>;
}

export function ChartCard({
  title,
  subtitle,
  icon,
  action,
  children,
  className,
  bodyClassName,
  delay = 0,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
      className={cn('card card-hover flex min-w-0 flex-col overflow-hidden', className)}
    >
      <header className="flex items-start justify-between gap-3 px-5 pb-1 pt-5 sm:px-6 sm:pt-6">
        <div className="flex min-w-0 items-start gap-3">
          {icon ? (
            <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100/70">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="text-[15.5px] font-bold leading-6 text-ink">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{subtitle}</p> : null}
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      <div className={cn('flex-1 px-5 pb-5 pt-3 sm:px-6 sm:pb-6', bodyClassName)}>{children}</div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Delta pill                                                          */
/* ------------------------------------------------------------------ */

export function DeltaPill({
  value,
  unit = '%',
  decimals,
  invert = false,
  className,
  showZero = true,
}: {
  value: number | null | undefined;
  unit?: '%' | 'pt' | '';
  decimals?: number;
  invert?: boolean;
  className?: string;
  showZero?: boolean;
}) {
  if (value == null) {
    return (
      <span className={cn('inline-flex items-center gap-1 rounded-full bg-ink/[0.045] px-2 py-0.5 text-[11px] font-semibold text-ink-muted', className)}>
        <Minus size={12} />
        —
      </span>
    );
  }
  const zero = Math.abs(value) < 0.005;
  if (zero && !showZero) return null;
  const digits = decimals ?? (unit === '%' ? 1 : 2);
  const good = invert ? value < 0 : value > 0;
  const bad = invert ? value > 0 : value < 0;
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold tabular',
        zero && 'bg-ink/[0.045] text-ink-muted',
        good && 'bg-brand-50 text-brand-700',
        bad && 'bg-danger-50 text-danger-600',
        className,
      )}
      dir="ltr"
    >
      <Icon size={12} strokeWidth={2.6} />
      {zero ? '0.0' : signedNumber(value, digits)}
      {unit === '%' ? '%' : unit === 'pt' ? ' pt' : ''}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Role badge                                                          */
/* ------------------------------------------------------------------ */

const ROLE_STYLES: Record<Role, string> = {
  admin: 'border-gold-300/50 bg-gold-50 text-gold-700',
  manager: 'border-brand-100 bg-brand-50 text-brand-700',
  viewer: 'border-info-100 bg-info-50 text-info-600',
};

export function RoleIcon({ role, size = 13 }: { role: Role; size?: number }) {
  if (role === 'admin') return <ShieldCheck size={size} />;
  if (role === 'manager') return <BriefcaseBusiness size={size} />;
  return <Eye size={size} />;
}

export function RoleBadge({ role, className, withIcon = true }: { role: Role; className?: string; withIcon?: boolean }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] font-semibold',
        ROLE_STYLES[role],
        className,
      )}
    >
      {withIcon ? <RoleIcon role={role} /> : null}
      {t.roles[role]}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Tag pill                                                            */
/* ------------------------------------------------------------------ */

export function TagPill({ tag, negative = false, className }: { tag: string; negative?: boolean; className?: string }) {
  const { t } = useI18n();
  const label = (t.tags as Record<string, string>)[tag] ?? tag;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-0.5 text-[11px] font-medium',
        negative ? 'border-danger-100 bg-danger-50/70 text-danger-600' : 'border-line bg-canvas text-ink-soft',
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', negative ? 'bg-danger-500' : 'bg-brand-400')} />
      {label}
    </span>
  );
}

export function TagLabel({ tag }: { tag: string }) {
  const { t } = useI18n();
  return <>{(t.tags as Record<string, string>)[tag as TagKey] ?? tag}</>;
}

/* ------------------------------------------------------------------ */
/* Page-wide stagger container                                         */
/* ------------------------------------------------------------------ */

export function Stagger({ children, className, delay = 0.05 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div variants={stagger(0.06, delay)} initial="hidden" animate="show" className={className}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={fadeUp} className={className}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Small empty chart / compact notice                                  */
/* ------------------------------------------------------------------ */

export function InlineNotice({
  icon,
  title,
  description,
  action,
  tone = 'brand',
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: 'brand' | 'warn' | 'info';
  className?: string;
}) {
  const tones = {
    brand: 'border-brand-100 bg-brand-50/70 text-brand-700',
    warn: 'border-warn-100 bg-warn-50 text-warn-600',
    info: 'border-info-100 bg-info-50 text-info-600',
  } as const;
  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between', tones[tone], className)}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div>
          <p className="text-[13px] font-bold text-ink">{title}</p>
          {description ? <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
