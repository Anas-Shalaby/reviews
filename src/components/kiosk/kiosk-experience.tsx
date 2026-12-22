'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  HeartHandshake,
  Loader2,
  LockKeyhole,
  MapPin,
  Maximize2,
  Minimize2,
  Phone,
  Pill,
  QrCode as QrIcon,
  RefreshCw,
  Send,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Star,
  Timer,
  UserRound,
  WifiOff,
} from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { useI18n } from '@/components/providers/i18n-provider';
import { ThemeSync } from '@/components/providers/theme-sync';
import { Textarea } from '@/components/ui/form';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { QrCode } from '@/components/ui/qr-code';
import { useToast } from '@/components/ui/toast';
import { RatingFace, ratingColor } from './faces';
import {
  BranchChip,
  IdleOverlay,
  KioskBackground,
  KioskBoot,
  StepProgress,
  SuccessBurst,
  type KioskStep,
} from './kiosk-chrome';
import type { KioskConfig, PublicBranch } from './types';
import { ApiClientError, apiRequest } from '@/lib/client-api';
import { EASE_OUT, kioskStep, springBouncy, springSnappy, springSoft, stagger } from '@/lib/motion';
import { useLightMotion } from '@/lib/use-light-motion';
import { KIOSK_SUGGESTIONS, RATING_COLORS } from '@/lib/tags';
import { SERVICE_KEYS, type ServiceKey, type TagKey } from '@/lib/types';
import { cn, createToken, formatNumber } from '@/lib/utils';

const IDLE_PROMPT_SECONDS = 10;
const AUTO_ADVANCE_MS = 820;
const COMMENT_MAX = 400;
const JOURNEY = ['rating', 'services', 'comment'] as const;

const SERVICE_ICONS: Record<ServiceKey, typeof Timer> = {
  speed: Timer,
  staff: HeartHandshake,
  availability: Pill,
  cleanliness: Sparkles,
};

type Phase = 'loading' | 'ready' | 'error' | 'missing';

/** Frosted white card that keeps content legible on the green gradient background. */
const KIOSK_PANEL =
  'rounded-[32px] border border-white/50 bg-white/95 shadow-[0_30px_80px_-32px_rgba(4,41,26,0.6)] sm:rounded-[36px] sm:bg-white/[0.92] sm:backdrop-blur-xl';

/** على الموبايل: أوپاسيتي بس من غير تحريك y/scale علشان الصفحة ما تهتزمش */
const LIGHT_STEP_VARIANTS = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.16 } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};

function stepNumber(step: KioskStep): number {
  return JOURNEY.indexOf(step as (typeof JOURNEY)[number]);
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function BackButton({ onClick, label, disabled }: { onClick: () => void; label: string; disabled?: boolean }) {
  const { isRTL } = useI18n();
  const Icon = isRTL ? ArrowRight : ArrowLeft;
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { x: isRTL ? 3 : -3 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface/85 px-4 text-[12.5px] font-semibold text-ink-soft shadow-soft outline-none backdrop-blur-md transition-colors hover:border-gold-300/70 hover:bg-gold-50 hover:text-ink focus-visible:ring-2 focus-visible:ring-gold-400/50 disabled:opacity-40"
    >
      <Icon size={15} />
      {label}
    </motion.button>
  );
}

function StepTag({ step }: { step: KioskStep }) {
  const { t } = useI18n();
  const idx = stepNumber(step);
  if (idx < 0) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/85 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-muted shadow-soft backdrop-blur-md">
      <span className="tabular text-gold-700">
        {formatNumber(idx + 1)} / {formatNumber(3)}
      </span>
      <span className="h-3 w-px bg-line" />
      {t.kiosk.steps[step as (typeof JOURNEY)[number]]}
    </span>
  );
}

function GoldCta({
  children,
  onClick,
  loading,
  icon,
  type = 'button',
  className,
  shine = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  loading?: boolean;
  icon?: React.ReactNode;
  type?: 'button' | 'submit';
  className?: string;
  shine?: boolean;
}) {
  const light = useLightMotion();
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={loading}
      whileHover={loading ? undefined : { y: -2.5 }}
      whileTap={loading ? undefined : { scale: 0.97 }}
      transition={springSnappy}
      className={cn(
        'group relative inline-flex h-[56px] select-none items-center justify-center gap-2.5 overflow-hidden rounded-[22px] border border-gold-200/55 bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 px-7 text-[15.5px] font-bold text-brand-950 shadow-[0_22px_44px_-18px_rgba(217,180,90,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] outline-none transition-[box-shadow,filter] duration-300 hover:brightness-[1.04] focus-visible:ring-4 focus-visible:ring-gold-200/40 disabled:cursor-wait disabled:opacity-80 sm:h-[60px] sm:px-9 sm:text-[16.5px]',
        className,
      )}
    >
      {shine && !light ? (
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]">
          <motion.span
            className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent"
            initial={{ x: '-180%' }}
            animate={{ x: '420%' }}
            transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.3, ease: 'easeInOut' }}
          />
        </span>
      ) : null}
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="relative inline-flex items-center gap-2.5"
          >
            <Loader2 size={18} className="animate-spin" />
            {children}
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16 }}
            className="relative inline-flex items-center gap-2.5"
          >
            {icon}
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/** Primary welcome CTA: the pharmacy logo as the button backdrop with the “Your feedback matters” copy. */
function StartCta({
  onClick,
  label,
  sublabel,
  icon,
}: {
  onClick: () => void;
  label: string;
  sublabel: string;
  icon: React.ReactNode;
}) {
  const light = useLightMotion();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -3, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      transition={springSnappy}
      className="group relative inline-flex h-[82px] min-w-[262px] select-none items-center justify-center gap-3 overflow-hidden rounded-[26px] border-2 border-gold-300/80 px-7 shadow-[0_28px_55px_-20px_rgba(4,41,26,0.7),inset_0_1px_0_rgba(255,255,255,0.35)] outline-none focus-visible:ring-4 focus-visible:ring-gold-200/60 sm:h-[96px] sm:min-w-[330px] sm:gap-4 sm:rounded-[30px] sm:px-9"
    >
      {/* Logo artwork as the button background */}
      <span
        aria-hidden
        className="absolute inset-0 bg-[url('/logo.jpg')] bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-105"
      />
      {/* Emerald wash so the logo reads clearly behind the copy */}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#06281a]/[0.92] via-[#0e7a44]/70 to-[#06281a]/[0.92]" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/25" />
      {/* moving shine */}
      {!light ? (
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]">
          <motion.span
            className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            initial={{ x: '-180%' }}
            animate={{ x: '420%' }}
            transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }}
          />
        </span>
      ) : null}
      <span className="relative flex flex-col items-center leading-tight text-white">
        <span className="text-[21px] font-extrabold tracking-tight drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)] sm:text-[27px]">
          {label}
        </span>
        <span className="mt-1 text-[11.5px] font-semibold text-gold-200 sm:text-[13px]">{sublabel}</span>
      </span>
      <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/35 backdrop-blur-sm transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 sm:h-11 sm:w-11">
        {icon}
      </span>
    </motion.button>
  );
}

function CenterNotice({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={springSoft}
      className="relative z-10 m-auto w-full max-w-[440px] rounded-[32px] border border-line bg-surface p-8 text-center shadow-card sm:bg-surface/90 sm:backdrop-blur-xl"
    >
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-gold-100 text-gold-700 ring-1 ring-gold-300/50">{icon}</div>
      <h2 className="mt-5 text-[20px] font-bold leading-relaxed text-ink">{title}</h2>
      {description ? <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">{description}</p> : null}
      <button
        type="button"
        onClick={onAction}
        className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 px-6 text-[14px] font-bold text-brand-950 shadow-[0_16px_32px_-14px_rgba(217,180,90,0.7)] outline-none transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-gold-200/40 active:scale-95"
      >
        <RefreshCw size={15} />
        {actionLabel}
      </button>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Welcome                                                             */
/* ------------------------------------------------------------------ */

function WelcomeDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden xl:block" aria-hidden>
      <motion.div
        className="absolute start-0 top-[14%]"
        animate={{ y: [0, -16, 0], rotate: [-10, -5, -10] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      >
        <RatingFace level={4} size={120} className="h-auto w-[96px] opacity-90 drop-shadow-[0_26px_36px_rgba(0,0,0,0.4)]" />
      </motion.div>
      <motion.div
        className="absolute end-0 top-[22%]"
        animate={{ y: [0, 14, 0], rotate: [9, 4, 9] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
      >
        <RatingFace level={5} size={120} className="h-auto w-[112px] opacity-95 drop-shadow-[0_26px_36px_rgba(0,0,0,0.4)]" />
      </motion.div>
      <motion.div
        className="absolute bottom-[8%] start-[7%]"
        animate={{ y: [0, -10, 0], rotate: [6, 12, 6], scale: [1, 1.08, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
      >
        <RatingFace level={3} size={120} className="h-auto w-[66px] opacity-70 drop-shadow-[0_18px_28px_rgba(0,0,0,0.4)]" />
      </motion.div>
      <motion.span
        className="absolute end-[12%] bottom-[14%] text-gold-300/70"
        animate={{ rotate: [0, 22, 0], scale: [1, 1.2, 1], opacity: [0.5, 0.95, 0.5] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Sparkles size={22} />
      </motion.span>
      <motion.span
        className="absolute start-[16%] top-[6%] text-gold-400/60"
        animate={{ rotate: [0, -18, 0], scale: [1, 1.15, 1], opacity: [0.4, 0.9, 0.4] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
      >
        <Sparkles size={16} />
      </motion.span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rating faces step                                                   */
/* ------------------------------------------------------------------ */

function FaceOption({
  level,
  index,
  selected,
  dimmed,
  onSelect,
}: {
  level: number;
  index: number;
  selected: boolean;
  dimmed: boolean;
  onSelect: (level: number) => void;
}) {
  const { t } = useI18n();
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(level)}
      aria-pressed={selected}
      aria-label={`${t.kiosk.ratingLabels[level as 1 | 2 | 3 | 4 | 5]} (${level}/5)`}
      initial={{ opacity: 0, y: 30, scale: 0.8 }}
      animate={{
        opacity: dimmed ? 0.48 : 1,
        y: 0,
        scale: selected ? 1.05 : dimmed ? 0.92 : 1,
        transition: selected
          ? { type: 'spring', stiffness: 420, damping: 24 }
          : { ...springSoft, delay: dimmed ? 0 : 0.1 + index * 0.07 },
      }}
      whileHover={{ y: -8, scale: selected ? 1.05 : 1.02 }}
      whileTap={{ scale: 0.93 }}
      className="group relative flex w-full flex-col items-center gap-2 rounded-[24px] px-0.5 pb-3.5 pt-4 outline-none focus-visible:ring-2 focus-visible:ring-gold-300/70 sm:gap-3.5 sm:rounded-[32px] sm:px-2 sm:pb-6 sm:pt-6"
    >
      {selected ? (
        <motion.span
          layoutId="face-selected"
          transition={springSnappy}
          className="absolute inset-0 rounded-[24px] border border-gold-300/70 bg-gradient-to-b from-gold-50 to-white shadow-[0_20px_44px_-24px_rgba(169,130,43,0.55)] sm:rounded-[32px]"
        />
      ) : null}
      <span className="relative block">
        <AnimatePresence>
          {selected ? (
            <motion.span
              key="spark"
              initial={{ scale: 0, opacity: 0, rotate: -40 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={springBouncy}
              className="absolute -end-1 -top-2 z-10 text-gold-500 drop-shadow-[0_2px_8px_rgba(217,180,90,0.45)] sm:-end-2 sm:-top-3"
            >
              <Sparkles size={18} />
            </motion.span>
          ) : null}
        </AnimatePresence>
        <motion.span
          className="block"
          animate={{ scale: selected ? [1, 1.12, 1] : 1 }}
          transition={{ duration: 0.48, ease: EASE_OUT }}
        >
          <RatingFace
            level={level}
            size={120}
            className="h-auto w-[50px] drop-shadow-[0_14px_22px_rgba(8,55,32,0.2)] sm:w-[86px] lg:w-[104px]"
          />
        </motion.span>
      </span>
      <span
        className={cn(
          'relative z-10 whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-bold transition-colors duration-300 sm:px-3.5 sm:py-1.5 sm:text-[13px]',
          selected
            ? 'bg-gradient-to-b from-gold-200 to-gold-400 text-brand-950 shadow-[0_8px_18px_-8px_rgba(169,130,43,0.55)]'
            : 'text-ink-muted group-hover:text-ink',
        )}
      >
        {t.kiosk.ratingLabels[level as 1 | 2 | 3 | 4 | 5]}
      </span>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */
/* Service rating card                                                 */
/* ------------------------------------------------------------------ */

function ServiceCard({
  serviceKey,
  index,
  value,
  onChange,
}: {
  serviceKey: ServiceKey;
  index: number;
  value: number;
  onChange: (serviceKey: ServiceKey, n: number) => void;
}) {
  const { t } = useI18n();
  const Icon = SERVICE_ICONS[serviceKey];
  const tone = value > 0 ? ratingColor(value) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 + index * 0.07, duration: 0.5, ease: EASE_OUT }}
      className={cn(
        'relative overflow-hidden rounded-[26px] border p-4 text-start shadow-soft transition-colors duration-300 sm:p-5',
        value > 0 ? 'border-gold-300/70 bg-surface' : 'border-line bg-surface/75',
      )}
    >
      <div
        className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full blur-2xl transition-colors duration-500"
        style={{ backgroundColor: tone ? `${tone.main}26` : 'rgba(15, 60, 40, 0.04)' }}
        aria-hidden
      />
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              'grid h-11 w-11 shrink-0 place-items-center rounded-2xl border transition-colors duration-300',
              value > 0
                ? 'border-gold-300/70 bg-gold-50 text-gold-700'
                : 'border-line bg-canvas text-ink-muted',
            )}
          >
            <Icon size={20} />
          </span>
          <p className="text-[14.5px] font-bold leading-snug text-ink sm:text-[16.5px]">{t.services[serviceKey]}</p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {value > 0 && tone ? (
            <motion.span
              key={value}
              initial={{ opacity: 0, scale: 0.55, y: 5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.55 }}
              transition={springSnappy}
              className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ backgroundColor: `${tone.main}26`, color: tone.main }}
            >
              {t.kiosk.ratingLabels[value as 1 | 2 | 3 | 4 | 5]}
            </motion.span>
          ) : (
            <motion.span
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="shrink-0 whitespace-nowrap rounded-full border border-dashed border-line px-2.5 py-1 text-[11px] font-medium text-ink-faint"
            >
              — / 5
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="relative mt-3 flex items-center gap-0.5 sm:gap-1" role="group" aria-label={t.services[serviceKey]}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value > 0 && n <= value;
          return (
            <motion.button
              key={n}
              type="button"
              whileTap={{ scale: 0.76 }}
              whileHover={{ y: -2 }}
              onClick={() => onChange(serviceKey, n)}
              aria-label={`${t.services[serviceKey]} — ${t.kiosk.starAria.replace('{n}', String(n))}`}
              aria-pressed={active}
              className="group grid h-10 w-10 place-items-center rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gold-300/70 sm:h-11 sm:w-11"
            >
              <motion.span
                key={active ? 'on' : 'off'}
                initial={{ scale: active ? 0.4 : 1, rotate: active ? -28 : 0, opacity: active ? 0.6 : 1 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={springBouncy}
                className={cn(
                  'flex',
                  active
                    ? 'text-gold-500 drop-shadow-[0_0_10px_rgba(217,180,90,0.45)]'
                    : 'text-ink/[0.16] group-hover:text-ink/35',
                )}
              >
                <Star size={27} strokeWidth={1.8} fill={active ? 'currentColor' : 'none'} />
              </motion.span>
            </motion.button>
          );
        })}
        <span className="ms-auto text-[11px] font-medium text-ink-faint tabular">
          {value > 0 ? `${formatNumber(value)}.0` : ''}
        </span>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Main experience                                                     */
/* ------------------------------------------------------------------ */

export function KioskExperience({ initialBranchCode }: { initialBranchCode?: string | null }) {
  const { t, locale, dir, isRTL } = useI18n();
  const toast = useToast();
  const light = useLightMotion();

  /** When a branch link (`/b/CODE` or `/kiosk?branch=CODE`) is used, the branch is fixed. */
  const fixedBranchCode = (initialBranchCode ?? '').trim();
  const lockedBranch = fixedBranchCode.length > 0;

  const [phase, setPhase] = useState<Phase>('loading');
  const [config, setConfig] = useState<KioskConfig | null>(null);
  const [step, setStep] = useState<KioskStep>('welcome');
  const [branchId, setBranchId] = useState<number | null>(null);

  const [overall, setOverall] = useState<number | null>(null);
  const [services, setServices] = useState<Partial<Record<ServiceKey, number>>>({});
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<TagKey[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [touchedContinue, setTouchedContinue] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [origin, setOrigin] = useState('');

  const [idleOpen, setIdleOpen] = useState(false);
  const [idleLeft, setIdleLeft] = useState(IDLE_PROMPT_SECONDS);
  const [thanksLeft, setThanksLeft] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const tokenRef = useRef<string>(createToken());
  const overallTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivity = useRef<number>(Date.now());

  const forwardIcon = isRTL ? <ArrowLeft size={17} /> : <ArrowRight size={17} />;

  const branches = useMemo<PublicBranch[]>(() => config?.branches ?? [], [config]);
  const hasBranches = branches.length > 0;
  const branch = useMemo(() => branches.find((b) => b.id === branchId) ?? null, [branches, branchId]);
  const settings = config?.settings ?? { inactivitySeconds: 45, thankYouSeconds: 8 };

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  /** Public rating link for the current branch (encoded in the welcome QR code). */
  const rateUrl = branch && origin ? `${origin}/b/${encodeURIComponent(branch.code)}` : '';

  /* ----------------------------- config ----------------------------- */

  const loadConfig = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      const { silent = false } = opts;
      if (!silent) setPhase('loading');
      try {
        const data = await apiRequest<KioskConfig>('/api/kiosk/config');
        setConfig(data);
        if (lockedBranch) {
          const match = data.branches.find((b) => b.code.toUpperCase() === fixedBranchCode.toUpperCase());
          if (!match) {
            setBranchId(null);
            setPhase('missing');
            return;
          }
          setBranchId(match.id);
        } else {
          setBranchId((prev) => (prev && data.branches.some((b) => b.id === prev) ? prev : data.branches[0]?.id ?? null));
        }
        setPhase('ready');
      } catch {
        setPhase('error');
      }
    },
    [fixedBranchCode, lockedBranch],
  );

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  /* ----------------------------- reset ------------------------------ */

  const resetAll = useCallback(() => {
    if (overallTimer.current) {
      clearTimeout(overallTimer.current);
      overallTimer.current = null;
    }
    tokenRef.current = createToken();
    setOverall(null);
    setServices({});
    setComment('');
    setSelectedTags([]);
    setCustomerName('');
    setCustomerPhone('');
    setContactError(null);
    setTouchedContinue(false);
    setSubmitting(false);
    setStep('welcome');
    setIdleOpen(false);
    setIdleLeft(IDLE_PROMPT_SECONDS);
    setThanksLeft(0);
    lastActivity.current = Date.now();
  }, []);

  useEffect(() => {
    return () => {
      if (overallTimer.current) clearTimeout(overallTimer.current);
    };
  }, []);

  /* --------------------------- fullscreen --------------------------- */

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    onChange();
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen may be blocked by the browser or unsupported on this device.
    }
  };

  const startSession = () => {
    lastActivity.current = Date.now();
    if (!isFullscreen) {
      try {
        const p = document.documentElement.requestFullscreen?.();
        if (p && typeof p.catch === 'function') p.catch(() => { });
      } catch {
        // ignore
      }
    }
    setStep('rating');
  };

  /* ----------------------------- idle ------------------------------- */

  useEffect(() => {
    if (phase !== 'ready' || !hasBranches || step === 'thanks' || idleOpen || submitting) return;
    lastActivity.current = Date.now();
    const threshold = settings.inactivitySeconds * 1000;
    const onActivity = () => {
      lastActivity.current = Date.now();
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));
    const iv = setInterval(() => {
      if (Date.now() - lastActivity.current >= threshold) {
        setIdleLeft(IDLE_PROMPT_SECONDS);
        setIdleOpen(true);
      }
    }, 500);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      clearInterval(iv);
    };
  }, [phase, hasBranches, step, idleOpen, submitting, settings.inactivitySeconds]);

  useEffect(() => {
    if (!idleOpen) return;
    const started = Date.now();
    const iv = setInterval(() => {
      const left = Math.max(0, IDLE_PROMPT_SECONDS - Math.floor((Date.now() - started) / 1000));
      setIdleLeft(left);
      if (left <= 0) {
        clearInterval(iv);
        resetAll();
      }
    }, 200);
    return () => clearInterval(iv);
  }, [idleOpen, resetAll]);

  const continueSession = () => {
    lastActivity.current = Date.now();
    setIdleOpen(false);
    setIdleLeft(IDLE_PROMPT_SECONDS);
  };

  /* ----------------------------- thanks ----------------------------- */

  const thanksTotal = settings.thankYouSeconds;

  useEffect(() => {
    if (step !== 'thanks' || phase !== 'ready') return;
    setThanksLeft(thanksTotal);
    const started = Date.now();
    const iv = setInterval(() => {
      const remaining = Math.max(0, Math.ceil(thanksTotal - (Date.now() - started) / 1000));
      setThanksLeft(remaining);
      if (Date.now() - started >= thanksTotal * 1000) {
        clearInterval(iv);
        resetAll();
      }
    }, 100);
    return () => clearInterval(iv);
  }, [step, phase, thanksTotal, resetAll]);

  /* --------------------------- handlers ----------------------------- */

  const selectOverall = (level: number) => {
    lastActivity.current = Date.now();
    setOverall(level);
    if (overallTimer.current) clearTimeout(overallTimer.current);
    overallTimer.current = setTimeout(() => {
      overallTimer.current = null;
      setStep('services');
    }, AUTO_ADVANCE_MS);
  };

  const setService = (key: ServiceKey, n: number) => {
    lastActivity.current = Date.now();
    setServices((prev) => {
      const next = { ...prev, [key]: n };
      if (SERVICE_KEYS.every((k) => !!next[k])) setTouchedContinue(false);
      return next;
    });
  };

  const allServicesRated = SERVICE_KEYS.every((k) => !!services[k]);
  const remainingServices = SERVICE_KEYS.filter((k) => !services[k]).length;

  const goToComment = () => {
    if (!allServicesRated) {
      setTouchedContinue(true);
      setShakeKey((k) => k + 1);
      return;
    }
    setTouchedContinue(false);
    setStep('comment');
  };

  /**
   * Suggestion copy adapts to the ratings: low ratings surface constructive,
   * issue-focused suggestions; good ratings surface positive ones.
   */
  const suggestionFor = useCallback(
    (tag: TagKey): { text: string; negative: boolean } => {
      const isServiceTag = (SERVICE_KEYS as readonly string[]).includes(tag);
      const serviceValue = isServiceTag ? services[tag as ServiceKey] : undefined;
      const negative = serviceValue ? serviceValue <= 3 : (overall ?? 5) <= 3;
      return {
        text: negative ? t.kiosk.suggestions.neg[tag] : t.kiosk.suggestions.pos[tag],
        negative,
      };
    },
    [services, overall, t],
  );

  const suggestionChips = useMemo(
    () =>
      KIOSK_SUGGESTIONS.map((s) => ({ tag: s.tag, ...suggestionFor(s.tag) })).sort(
        (a, b) => Number(b.negative) - Number(a.negative),
      ),
    [suggestionFor],
  );
  const hasNegativeSuggestion = suggestionChips.some((s) => s.negative);

  const onCommentChange = (value: string) => {
    const next = value.slice(0, COMMENT_MAX);
    setComment(next);
    setSelectedTags((prev) => prev.filter((tag) => next.includes(suggestionFor(tag).text)));
  };

  const toggleSuggestion = (tag: TagKey) => {
    const { text } = suggestionFor(tag);
    if (selectedTags.includes(tag)) {
      setSelectedTags((prev) => prev.filter((x) => x !== tag));
      setComment((prev) =>
        prev
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line && line !== text)
          .join('\n'),
      );
      return;
    }
    const next = comment.trim() ? `${comment.trimEnd()}\n${text}` : text;
    if (next.length > COMMENT_MAX) {
      toast.warning(
        t.kiosk.suggestionsTitle,
        locale === 'ar'
          ? 'لا يمكن إضافة المزيد — تم بلوغ الحد الأقصى لطول الملاحظة.'
          : 'Cannot add more — the comment length limit has been reached.',
      );
      return;
    }
    setSelectedTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
    setComment(next);
  };

  const submit = async (skip = false) => {
    if (submitting || !branch || !overall) return;
    if (!allServicesRated) {
      setStep('services');
      setTouchedContinue(true);
      setShakeKey((k) => k + 1);
      return;
    }
    const name = customerName.trim().slice(0, 80);
    const phone = customerPhone.trim().slice(0, 30);
    if (phone && !/^\+?[0-9][0-9\s-]{6,18}$/.test(phone)) {
      setContactError(t.kiosk.contactInvalidPhone);
      return;
    }
    setContactError(null);

    const text = skip ? '' : comment.trim().slice(0, COMMENT_MAX);
    const payload = {
      branchId: branch.id,
      overall,
      speed: services.speed as number,
      staff: services.staff as number,
      availability: services.availability as number,
      cleanliness: services.cleanliness as number,
      comment: text ? text : null,
      tags: text ? selectedTags : [],
      customerName: name ? name : null,
      customerPhone: phone ? phone : null,
      sessionToken: tokenRef.current,
    };

    setSubmitting(true);
    try {
      await apiRequest<{ id: number; duplicate: boolean }>('/api/feedback', { method: 'POST', body: payload });
      setSubmitting(false);
      setThanksLeft(settings.thankYouSeconds);
      toast.success(t.toasts.feedbackSubmitted, t.toasts.feedbackSubmittedDesc);
      setStep('thanks');
    } catch (err) {
      setSubmitting(false);
      const code = err instanceof ApiClientError ? err.code : 'unknown_error';
      if (code === 'branch_inactive' || code === 'branch_not_found') {
        toast.error(t.kiosk.submitErrorTitle, t.kiosk.branchInactive);
        await loadConfig({ silent: true });
        resetAll();
        return;
      }
      toast.error(t.kiosk.submitErrorTitle, t.kiosk.submitErrorDesc);
    }
  };

  /* ----------------------------- render ----------------------------- */

  const journeyActive = step !== 'welcome' && step !== 'thanks';
  const journeyIndex = stepNumber(step);

  return (
    <div dir={dir} className="theme-light kiosk-green-bg relative flex h-[100dvh] w-full flex-col overflow-hidden text-ink" data-kiosk>
      <ThemeSync />
      <KioskBackground />

      {phase === 'loading' ? (
        <KioskBoot label={t.kiosk.bootLabel} />
      ) : (
        <>
          {/* ----------------------------- Header ----------------------------- */}
          <header className="relative z-20 mx-3 mt-3 flex items-center justify-between gap-3 rounded-[22px] border border-white/45 bg-white/95 px-3 py-2 shadow-[0_16px_40px_-24px_rgba(4,41,26,0.55)] sm:mx-6 sm:bg-white/90 sm:px-4 sm:backdrop-blur-xl lg:mx-10">
            <div className="flex min-w-0 items-center gap-3">
              <Logo variant="solid" locale={locale} size="sm" />
            </div>

            <div className="hidden items-center gap-2.5 lg:flex">
              {phase === 'ready' && hasBranches && branch ? (
                <BranchChip branch={branch} className="hidden md:inline-flex" />
              ) : null}
              {phase === 'ready' && hasBranches && journeyActive ? (
                <StepProgress step={step} />
              ) : (
                <span className="text-[12px] font-medium tracking-wide text-ink-faint">{t.common.tagline}</span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {step !== 'thanks' ? (
                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label={t.kiosk.fullscreen}
                  title={t.kiosk.fullscreen}
                  className="hidden h-10 w-10 place-items-center rounded-2xl border border-line bg-surface/85 text-ink-soft shadow-soft outline-none backdrop-blur-md transition-colors hover:border-gold-300/70 hover:bg-gold-50 hover:text-ink focus-visible:ring-2 focus-visible:ring-gold-400/50 sm:grid"
                >
                  {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
              ) : null}
              <LanguageToggle tone="light" className="h-10 rounded-2xl" />
              <Link
                href="/login"
                aria-label={t.login.submit}
                title={t.login.submit}
                className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface/85 text-ink-muted shadow-soft outline-none backdrop-blur-md transition-colors hover:border-gold-300/70 hover:bg-gold-50 hover:text-ink focus-visible:ring-2 focus-visible:ring-gold-400/50"
              >
                <LockKeyhole size={15} />
              </Link>
            </div>
          </header>

          {/* ---------------------- Mobile slim progress ---------------------- */}
          {phase === 'ready' && hasBranches && journeyActive ? (
            <div className="relative z-20 mx-auto mt-2.5 flex w-full max-w-[440px] items-center gap-1.5 px-5 md:hidden" aria-hidden>
              {JOURNEY.map((s, i) => (
                <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
                  <motion.span
                    initial={false}
                    animate={{ scaleX: i <= journeyIndex ? 1 : 0 }}
                    transition={springSnappy}
                    style={{ transformOrigin: isRTL ? 'right center' : 'left center' }}
                    className={cn(
                      'block h-full w-full rounded-full',
                      i === journeyIndex ? 'bg-gradient-to-r from-gold-200 to-gold-400' : 'bg-white/70',
                    )}
                  />
                </span>
              ))}
            </div>
          ) : null}

          {/* ------------------------------ Main ------------------------------ */}
          <main className="scrollbar-none relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-3 pt-2.5 sm:px-6 lg:px-10">
            {phase === 'error' ? (
              <CenterNotice
                icon={<WifiOff size={28} />}
                title={t.kiosk.loadErrorTitle}
                description={t.kiosk.loadErrorDesc}
                actionLabel={t.common.retry}
                onAction={() => void loadConfig()}
              />
            ) : phase === 'missing' ? (
              <CenterNotice
                icon={<MapPin size={28} />}
                title={t.kiosk.branchNotFound}
                actionLabel={t.common.retry}
                onAction={() => void loadConfig()}
              />
            ) : phase === 'ready' && !hasBranches ? (
              <CenterNotice
                icon={<MapPin size={28} />}
                title={t.kiosk.noBranches}
                actionLabel={t.common.retry}
                onAction={() => void loadConfig({ silent: true })}
              />
            ) : phase === 'ready' ? (
              <AnimatePresence mode="wait">
                {/* ============================== WELCOME ============================== */}
                {step === 'welcome' ? (
                  <motion.section
                    key="welcome"
                    variants={light ? LIGHT_STEP_VARIANTS : kioskStep}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className="relative m-auto w-full max-w-[1200px] py-2 text-center sm:py-4"
                  >
                    <WelcomeDecor />
                    <motion.div
                      variants={stagger(0.09, 0.08)}
                      initial="hidden"
                      animate="show"
                      className={cn(KIOSK_PANEL, 'relative mx-auto flex max-w-[760px] flex-col items-center px-5 py-8 sm:px-10 sm:py-10')}
                    >
                     

                      

                     

                      {branch ? (
                        <motion.span
                          variants={{
                            hidden: { opacity: 0, y: 14 },
                            show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
                          }}
                          className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-canvas/80 px-4 py-2 text-[13px] font-semibold text-ink-soft"
                        >
                          <MapPin size={14} className="text-gold-600" />
                          <span className="text-[10.5px] font-medium text-ink-faint">{t.kiosk.branchLabel}:</span>
                          {locale === 'ar' ? branch.nameAr : branch.nameEn}
                        </motion.span>
                      ) : null}

                      <motion.div
                        variants={{
                          hidden: { opacity: 0, y: 20, scale: 0.94 },
                          show: { opacity: 1, y: 0, scale: 1, transition: springSoft },
                        }}
                        className="relative mt-7 sm:mt-9"
                      >
                        <span className="absolute -inset-4 -z-10 rounded-[34px] bg-gold-400/25 blur-2xl" aria-hidden />
                        <StartCta
                          onClick={startSession}
                          label={t.kiosk.startCta}
                          sublabel={t.kiosk.start}
                          icon={forwardIcon}
                        />
                      </motion.div>

                      <motion.p
                        variants={{
                          hidden: { opacity: 0 },
                          show: { opacity: 1, transition: { duration: 0.6, delay: 0.1 } },
                        }}
                        className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11.5px] font-medium leading-relaxed text-ink-muted sm:text-[12.5px]"
                      >
                        <ShieldCheck size={14} className="shrink-0 text-brand-600" />
                        {t.kiosk.startHint}
                      </motion.p>

                      {rateUrl ? (
                        <motion.div
                          variants={{
                            hidden: { opacity: 0, y: 14 },
                            show: { opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.05, ease: EASE_OUT } },
                          }}
                          className="mt-6 inline-flex flex-col items-center gap-3 rounded-[24px] border border-line bg-canvas/80 p-4 text-center sm:flex-row sm:gap-4 sm:p-3 sm:pe-6 sm:text-start"
                        >
                          <span className="relative block shrink-0 rounded-2xl bg-white p-1.5 shadow-soft ring-1 ring-line">
                            <QrCode value={rateUrl} size={94} alt={t.kiosk.qrTitle} className="rounded-xl" />
                          </span>
                          <span className="flex max-w-[240px] flex-col items-center sm:items-start">
                            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink">
                              <QrIcon size={14} className="text-brand-600" />
                              {t.kiosk.qrTitle}
                            </span>
                            <span className="mt-1 text-[11.5px] leading-relaxed text-ink-muted">{t.kiosk.qrSubtitle}</span>
                            <span dir="ltr" className="mt-2 max-w-full truncate rounded-lg bg-white px-2 py-1 text-[10px] font-medium text-ink-faint ring-1 ring-line">
                              {rateUrl.replace(/^https?:\/\//, '')}
                            </span>
                          </span>
                        </motion.div>
                      ) : null}
                    </motion.div>
                  </motion.section>
                ) : null}

                {/* ============================== RATING ============================== */}
                {step === 'rating' ? (
                  <motion.section
                    key="rating"
                    variants={light ? LIGHT_STEP_VARIANTS : kioskStep}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className={cn(KIOSK_PANEL, 'm-auto w-full max-w-[920px] p-4 sm:p-8')}
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <BackButton onClick={() => setStep('welcome')} label={t.kiosk.back} />
                      <StepTag step="rating" />
                    </div>

                    <div className="mx-auto mt-5 max-w-[720px] text-center sm:mt-8">
                      <h2 className="text-[25px] font-bold leading-[1.4] tracking-tight text-ink sm:text-[36px] lg:text-[40px]">
                        {t.kiosk.overallTitle}
                      </h2>
                      <p className="mt-2 text-[13px] leading-relaxed text-ink-muted sm:mt-3 sm:text-[15.5px]">
                        {t.kiosk.overallSubtitle}
                      </p>
                    </div>

                    <div className="mx-auto mt-6 grid w-full max-w-[800px] grid-cols-5 items-center gap-1 sm:mt-10 sm:gap-3">
                      {[1, 2, 3, 4, 5].map((level, i) => (
                        <FaceOption
                          key={level}
                          level={level}
                          index={i}
                          selected={overall === level}
                          dimmed={overall !== null && overall !== level}
                          onSelect={selectOverall}
                        />
                      ))}
                    </div>

                    <div className="mt-6 flex h-6 items-center justify-center sm:mt-8">
                      <AnimatePresence mode="wait">
                        {overall ? (
                          <motion.p
                            key={`chosen-${overall}`}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.25, ease: EASE_OUT }}
                            className="inline-flex items-center gap-2 text-[12.5px] font-medium text-ink-muted"
                          >
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: RATING_COLORS[overall]?.main }}
                            />
                            {t.kiosk.ratingOf}:{' '}
                            <span className="font-bold" style={{ color: RATING_COLORS[overall]?.main }}>
                              {t.kiosk.ratingLabels[overall as 1 | 2 | 3 | 4 | 5]}
                            </span>
                          </motion.p>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  </motion.section>
                ) : null}

                {/* ============================== SERVICES ============================== */}
                {step === 'services' ? (
                  <motion.section
                    key="services"
                    variants={light ? LIGHT_STEP_VARIANTS : kioskStep}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className={cn(KIOSK_PANEL, 'm-auto w-full max-w-[920px] p-4 sm:p-8')}
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <BackButton
                        onClick={() => {
                          if (overallTimer.current) {
                            clearTimeout(overallTimer.current);
                            overallTimer.current = null;
                          }
                          setStep('rating');
                        }}
                        label={t.kiosk.back}
                      />
                      <StepTag step="services" />
                    </div>

                    <div className="mx-auto mt-5 max-w-[700px] text-center sm:mt-7">
                      <h2 className="text-[25px] font-bold leading-[1.4] tracking-tight text-ink sm:text-[35px] lg:text-[39px]">
                        {t.kiosk.servicesTitle}
                      </h2>
                      <p className="mt-2 text-[13px] leading-relaxed text-ink-muted sm:mt-3 sm:text-[15.5px]">
                        {t.kiosk.servicesSubtitle}
                      </p>
                    </div>

                    <div className="mx-auto mt-6 grid max-w-[840px] gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-3.5">
                      {SERVICE_KEYS.map((key, i) => (
                        <ServiceCard
                          key={key}
                          serviceKey={key}
                          index={i}
                          value={services[key] ?? 0}
                          onChange={setService}
                        />
                      ))}
                    </div>

                    <div className="mx-auto mt-6 flex max-w-[840px] flex-col gap-3 sm:mt-7 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-h-[24px] sm:flex-1">
                        <AnimatePresence mode="wait">
                          {touchedContinue && remainingServices > 0 ? (
                            <motion.p
                              key={`warn-${shakeKey}`}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0, x: [0, -7, 7, -4, 4, 0] }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.42, ease: EASE_OUT }}
                              role="alert"
                              className="flex items-center justify-center gap-2 rounded-2xl border border-danger-500/30 bg-danger-500/10 px-4 py-2.5 text-[12.5px] font-semibold text-danger-600 sm:justify-start sm:border-0 sm:bg-transparent sm:px-0"
                            >
                              <AlertTriangle size={15} className="shrink-0" />
                              {t.kiosk.servicesIncomplete}
                              <span className="rounded-full bg-danger-500/20 px-2 py-0.5 text-[11px] font-bold tabular">
                                {t.kiosk.remServices.replace('{n}', formatNumber(remainingServices))}
                              </span>
                            </motion.p>
                          ) : null}
                        </AnimatePresence>
                      </div>

                      <motion.button
                        type="button"
                        key={allServicesRated ? 'ready' : 'pending'}
                        initial={{ scale: allServicesRated ? 0.96 : 1 }}
                        animate={{ scale: 1 }}
                        whileHover={{ y: -2.5 }}
                        whileTap={{ scale: 0.97 }}
                        transition={springSnappy}
                        onClick={goToComment}
                        aria-disabled={!allServicesRated}
                        className={cn(
                          'relative inline-flex h-[54px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-[20px] px-7 text-[15px] font-bold outline-none transition-[background-color,border-color,color,box-shadow] duration-300 focus-visible:ring-4 focus-visible:ring-gold-200/40 sm:w-auto sm:min-w-[220px]',
                          allServicesRated
                            ? 'border border-gold-200/55 bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 text-brand-950 shadow-[0_22px_44px_-18px_rgba(217,180,90,0.75),inset_0_1px_0_rgba(255,255,255,0.55)]'
                            : 'border border-line bg-surface text-ink-soft shadow-soft hover:border-gold-300/70 hover:bg-gold-50 hover:text-ink',
                        )}
                      >
                        {allServicesRated ? (
                          <>
                            <Check size={18} strokeWidth={3} />
                            {t.kiosk.continue}
                          </>
                        ) : (
                          <>
                            <span className="tabular">{t.kiosk.remServices.replace('{n}', formatNumber(remainingServices))}</span>
                            {forwardIcon}
                          </>
                        )}
                      </motion.button>
                    </div>
                  </motion.section>
                ) : null}

                {/* ============================== COMMENT ============================== */}
                {step === 'comment' ? (
                  <motion.section
                    key="comment"
                    variants={light ? LIGHT_STEP_VARIANTS : kioskStep}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className={cn(KIOSK_PANEL, 'm-auto w-full max-w-[780px] p-4 sm:p-8')}
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <BackButton onClick={() => setStep('services')} label={t.kiosk.back} disabled={submitting} />
                      <StepTag step="comment" />
                    </div>

                    <div className="mx-auto mt-4 max-w-[640px] text-center sm:mt-6">
                      <h2 className="text-[23px] font-bold leading-[1.4] tracking-tight text-ink sm:text-[32px]">
                        {t.kiosk.commentTitle}
                      </h2>
                      <p className="mt-2 text-[13px] leading-relaxed text-ink-muted sm:text-[14.5px]">
                        {t.kiosk.commentSubtitle}
                      </p>
                    </div>

                    <div className="mt-5 rounded-[28px] border border-line bg-surface p-1.5 shadow-soft sm:mt-6 sm:bg-surface/80 sm:backdrop-blur-xl">
                      <div className="rounded-[23px] bg-surface">
                        <Textarea
                          label={t.feedback.commentLabel}
                          placeholder={t.kiosk.commentPlaceholder}
                          value={comment}
                          onChange={(e) => onCommentChange(e.target.value)}
                          maxLength={COMMENT_MAX}
                          showCount
                          rows={4}
                          disabled={submitting}
                          className="min-h-[128px] border-transparent bg-surface pb-9 pt-8 focus:ring-brand-500/10 sm:min-h-[140px]"
                        />
                      </div>
                    </div>

                    <div className="mt-5">
                      <p className="flex items-center gap-2 text-[12px] font-semibold text-ink-muted">
                        <Sparkles size={13} className="text-gold-600" />
                        {hasNegativeSuggestion ? t.kiosk.suggestionsTitleNegative : t.kiosk.suggestionsTitlePositive}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {suggestionChips.map((s) => {
                          const active = selectedTags.includes(s.tag);
                          return (
                            <motion.button
                              key={s.tag}
                              type="button"
                              disabled={submitting}
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.95 }}
                              transition={springSnappy}
                              onClick={() => toggleSuggestion(s.tag)}
                              aria-pressed={active}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-semibold leading-none outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-gold-300/60 disabled:opacity-50 sm:text-[12.5px]',
                                active
                                  ? 'border-gold-300 bg-gradient-to-b from-gold-200 to-gold-400 text-brand-950 shadow-[0_10px_20px_-10px_rgba(169,130,43,0.55)]'
                                  : s.negative
                                    ? 'border-danger-200 bg-danger-50/70 text-danger-700 shadow-soft hover:border-danger-500/50 hover:bg-danger-50'
                                    : 'border-line bg-surface text-ink-soft shadow-soft hover:border-gold-300/70 hover:bg-gold-50 hover:text-ink',
                              )}
                            >
                              <AnimatePresence mode="wait" initial={false}>
                                {active ? (
                                  <motion.span
                                    key="on"
                                    initial={{ scale: 0, rotate: -40 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    exit={{ scale: 0 }}
                                    transition={springSnappy}
                                    className="flex"
                                  >
                                    <Check size={13} strokeWidth={3.2} />
                                  </motion.span>
                                ) : (
                                  <motion.span
                                    key="off"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    exit={{ scale: 0 }}
                                    className="flex"
                                  >
                                    <Sparkles size={12} className={s.negative ? 'text-danger-500' : 'text-gold-500'} />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                              {s.text}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional contact details so the team can follow up on this rating */}
                    <div className="mt-5 rounded-[24px] border border-line bg-canvas/60 p-4">
                      <div className="flex items-start gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                          <Phone size={15} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-bold text-ink">{t.kiosk.contactTitle}</p>
                          <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-muted">{t.kiosk.contactSubtitle}</p>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-soft">
                            <UserRound size={12} className="text-ink-faint" />
                            {t.kiosk.nameLabel}
                          </span>
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value.slice(0, 80))}
                            placeholder={t.kiosk.namePlaceholder}
                            disabled={submitting}
                            autoComplete="name"
                            className="h-12 w-full rounded-2xl border border-line bg-white px-3.5 text-[13.5px] font-medium text-ink outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-ink-faint focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:opacity-60"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-soft">
                            <Phone size={12} className="text-ink-faint" />
                            {t.kiosk.phoneLabel}
                          </span>
                          <input
                            type="tel"
                            dir="ltr"
                            inputMode="tel"
                            value={customerPhone}
                            onChange={(e) => {
                              setCustomerPhone(e.target.value.replace(/[^\d+\s-]/g, '').slice(0, 30));
                              if (contactError) setContactError(null);
                            }}
                            placeholder={t.kiosk.phonePlaceholder}
                            disabled={submitting}
                            autoComplete="tel"
                            aria-invalid={contactError ? true : undefined}
                            className={cn(
                              'h-12 w-full rounded-2xl border bg-white px-3.5 text-[13.5px] font-medium text-ink outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-ink-faint focus:ring-4 disabled:opacity-60',
                              contactError
                                ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/10'
                                : 'border-line focus:border-brand-500 focus:ring-brand-500/10',
                            )}
                          />
                        </label>
                      </div>
                      {contactError ? (
                        <p role="alert" className="mt-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-danger-600">
                          <AlertTriangle size={13} />
                          {contactError}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-6 flex flex-col-reverse items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void submit(true)}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-4 text-[13px] font-semibold text-ink-muted outline-none transition-colors hover:bg-ink/[0.05] hover:text-ink focus-visible:ring-2 focus-visible:ring-gold-400/50 disabled:opacity-40"
                      >
                        <SkipForward size={15} />
                        {t.kiosk.skip}
                      </button>
                      <GoldCta
                        onClick={() => void submit(false)}
                        loading={submitting}
                        icon={submitting ? undefined : <Send size={17} />}
                        className="min-w-[240px]"
                      >
                        {submitting ? t.kiosk.submitting : t.kiosk.submit}
                      </GoldCta>
                    </div>
                  </motion.section>
                ) : null}

                {/* ============================== THANKS ============================== */}
                {step === 'thanks' ? (
                  <motion.section
                    key="thanks"
                    variants={light ? LIGHT_STEP_VARIANTS : kioskStep}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className={cn(KIOSK_PANEL, 'relative m-auto w-full max-w-[680px] px-5 py-8 text-center sm:px-8 sm:py-10')}
                  >
                    <div className="relative mx-auto flex h-[172px] w-[172px] items-center justify-center">
                      <SuccessBurst />
                      {!light
                        ? [0, 0.75].map((delay) => (
                            <motion.span
                              key={delay}
                              className="absolute h-[112px] w-[112px] rounded-[36px] border border-gold-300/45"
                              animate={{ scale: [1, 1.55], opacity: [0.75, 0] }}
                              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay }}
                              aria-hidden
                            />
                          ))
                        : null}
                      <motion.div
                        initial={light ? false : { scale: 0.2, rotate: -24, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        transition={light ? { duration: 0.16 } : { type: 'spring', stiffness: 220, damping: 15, delay: 0.1 }}
                        className="relative grid h-[112px] w-[112px] place-items-center rounded-[36px] bg-gradient-to-br from-gold-200 via-gold-300 to-gold-500 text-brand-950 shadow-[0_30px_60px_-20px_rgba(217,180,90,0.85),inset_0_2px_0_rgba(255,255,255,0.55)]"
                      >
                        <motion.span
                          animate={light ? undefined : { scale: [1, 1.14, 1] }}
                          transition={light ? undefined : { duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
                          className="flex drop-shadow-[0_8px_14px_rgba(135,90,41,0.45)]"
                        >
                          <Heart size={54} fill="currentColor" strokeWidth={0} />
                        </motion.span>
                      </motion.div>
                    </div>

                    <motion.h2
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3, duration: 0.55, ease: EASE_OUT }}
                      className="mt-5 text-[29px] font-bold leading-[1.4] tracking-tight text-ink sm:text-[40px]"
                    >
                      {t.kiosk.thankYouTitle} <span className="inline-block">❤️</span>
                    </motion.h2>
                    <motion.p
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.42, duration: 0.5, ease: EASE_OUT }}
                      className="mt-2 text-[15px] text-ink-muted sm:text-[18px]"
                    >
                      {t.kiosk.thankYouSubtitle}
                    </motion.p>

                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.54, duration: 0.5, ease: EASE_OUT }}
                      className="mx-auto mt-8 w-full max-w-[320px]"
                    >
                      <p className="flex items-center justify-center gap-2 text-[13px] font-medium text-ink-muted">
                        {t.kiosk.thankYouHint}
                        <span className="inline-flex min-w-[24px] justify-center text-[22px] font-bold leading-none text-gold-700 tabular">
                          {formatNumber(thanksLeft)}
                        </span>
                        <span>{t.common.seconds}</span>
                      </p>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                        <motion.div
                          initial={{ scaleX: 1 }}
                          animate={{ scaleX: 0 }}
                          transition={{ duration: thanksTotal, ease: 'linear' }}
                          style={{ transformOrigin: isRTL ? 'right center' : 'left center' }}
                          className="h-full w-full rounded-full bg-gradient-to-r from-gold-500 via-gold-300 to-gold-200"
                        />
                      </div>
                    </motion.div>

                    <motion.button
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.66, duration: 0.45, ease: EASE_OUT }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={resetAll}
                      className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-6 text-[14px] font-semibold text-ink-soft shadow-soft outline-none backdrop-blur-md transition-colors hover:border-gold-300/70 hover:bg-gold-50 focus-visible:ring-2 focus-visible:ring-gold-400/50"
                    >
                      <RefreshCw size={15} className="text-gold-600" />
                      {t.kiosk.newFeedback}
                    </motion.button>
                  </motion.section>
                ) : null}
              </AnimatePresence>
            ) : null}
          </main>

          {phase === 'ready' && hasBranches ? (
            <footer className="relative z-10 flex items-center justify-center gap-2 px-4 pb-3.5 pt-1 text-center text-[10.5px] font-medium leading-relaxed text-white/85 sm:pb-4 sm:text-[11.5px]">
              <ShieldCheck size={13} className="shrink-0 text-gold-200" />
              {t.kiosk.secureNote}
            </footer>
          ) : null}

          {phase === 'ready' && hasBranches ? (
            <IdleOverlay open={idleOpen} seconds={idleLeft} onContinue={continueSession} />
          ) : null}
        </>
      )}
    </div>
  );
}
