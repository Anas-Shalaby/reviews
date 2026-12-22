'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
} from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Lock,
  Mail,
  MonitorPlay,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { Logo, LogoMark } from '@/components/brand/logo';
import { ApiClientError, apiRequest } from '@/lib/client-api';
import { EASE_OUT, fadeUp, stagger } from '@/lib/motion';
import { cn, formatNumber } from '@/lib/utils';

interface LoginViewProps {
  stats: { total: number; avg: number; activeBranches: number };
  databaseError?: 'database_not_configured' | 'database_not_migrated';
}

const DEMO_EMAIL = 'admin@sana-pharmacy.com';
const DEMO_PASSWORD = 'Sana@2026';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function databaseErrorMessage(
  code: 'database_not_configured' | 'database_not_migrated',
  locale: string,
): string {
  if (code === 'database_not_configured') {
    return locale === 'ar'
      ? 'قاعدة البيانات غير مهيأة. أضف إعدادات Turso إلى Vercel ثم أعد النشر.'
      : 'Database is not configured. Add the Turso settings to Vercel and redeploy.';
  }
  return locale === 'ar'
    ? 'لم يتم نقل بيانات التطبيق إلى قاعدة Turso بعد.'
    : 'Application data has not been imported into Turso yet.';
}

export function LoginView({ stats, databaseError }: LoginViewProps) {
  const { t, locale, isRTL } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const reduced = useReducedMotion();
  const shake = useAnimationControls();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(() =>
    databaseError ? databaseErrorMessage(databaseError, locale) : null,
  );
  const [loading, setLoading] = useState(false);

  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const triggerShake = () => {
    if (reduced) return;
    void shake.start({ x: [0, -9, 9, -6, 6, -3, 3, 0], transition: { duration: 0.45, ease: 'easeInOut' } });
  };

  const fillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrors({});
    setFormError(null);
    toast.info(t.login.demoTitle, `${DEMO_EMAIL} · ${DEMO_PASSWORD}`, { duration: 3200 });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = locale === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email is required';
    else if (!EMAIL_RE.test(email.trim())) nextErrors.email = locale === 'ar' ? 'أدخل بريدًا إلكترونيًا صحيحًا' : 'Enter a valid email address';
    if (!password) nextErrors.password = locale === 'ar' ? 'كلمة المرور مطلوبة' : 'Password is required';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      triggerShake();
      return;
    }

    setLoading(true);
    setFormError(null);
    try {
      await apiRequest('/api/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      toast.success(t.login.welcomeToast, locale === 'ar' ? 'تم تسجيل الدخول بنجاح.' : 'You are signed in successfully.');
      const nextParam = searchParams.get('next');
      const target = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/admin';
      router.replace(target);
      router.refresh();
    } catch (err) {
      const code = err instanceof ApiClientError ? err.code : 'unknown_error';
      const message =
        code === 'invalid_credentials'
          ? t.login.invalid
          : code === 'too_many_attempts'
            ? t.login.locked
            : code === 'database_not_configured' || code === 'database_not_migrated'
              ? databaseErrorMessage(code, locale)
            : t.toasts.networkError;
      setFormError(message);
      setLoading(false);
      triggerShake();
    }
  };

  const features = [
    { icon: <Timer size={16} />, text: t.login.brandPoint1 },
    { icon: <BarChart3 size={16} />, text: t.login.brandPoint2 },
    { icon: <FileSpreadsheet size={16} />, text: t.login.brandPoint3 },
  ];

  return (
    <div className="relative grid min-h-screen bg-canvas lg:grid-cols-[1.02fr_1fr]">
      {/* ---------------------------------------------------------- Brand panel */}
      <motion.aside
        variants={stagger(0.09, 0.15)}
        initial="hidden"
        animate="show"
        className="relative hidden overflow-hidden bg-deep-gradient p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16"
      >
        {/* decor */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <motion.div
            className="absolute -end-24 -top-24 h-[460px] w-[460px] rounded-full bg-brand-400/25 blur-[110px]"
            animate={{ scale: [1, 1.12, 1], x: [0, -24, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute -bottom-32 -start-24 h-[480px] w-[480px] rounded-full bg-gold-400/[0.17] blur-[120px]"
            animate={{ scale: [1, 1.15, 1], y: [0, -24, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div
            className="absolute inset-0 opacity-[0.13]"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)',
              backgroundSize: '30px 30px',
              maskImage: 'radial-gradient(ellipse at 30% 30%, black 0%, transparent 70%)',
              WebkitMaskImage: 'radial-gradient(ellipse at 30% 30%, black 0%, transparent 70%)',
            }}
          />
          <motion.svg
            className="absolute -bottom-40 -end-40 h-[560px] w-[560px] opacity-[0.5]"
            viewBox="0 0 560 560"
            animate={{ rotate: 360 }}
            transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="280" cy="280" r="270" stroke="#D9B45A" strokeOpacity="0.3" strokeWidth="1" fill="none" strokeDasharray="2 10" />
            <circle cx="280" cy="280" r="210" stroke="#EEF7F1" strokeOpacity="0.1" strokeWidth="1" fill="none" />
            <circle cx="280" cy="280" r="150" stroke="#D9B45A" strokeOpacity="0.18" strokeWidth="1" fill="none" strokeDasharray="1 7" />
          </motion.svg>
          <div className="kiosk-noise absolute inset-0 opacity-[0.05] mix-blend-overlay" />
        </div>

        <motion.div variants={fadeUp} className="relative">
          <Logo variant="light" locale={locale} size="lg" />
        </motion.div>

        <div className="relative max-w-[520px]">
          <motion.div variants={fadeUp} className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-300/25 bg-gold-300/[0.08] px-4 py-1.5 text-[11.5px] font-semibold tracking-[0.14em] text-gold-200">
            <Sparkles size={13} />
            {t.login.eyebrow}
          </motion.div>
          <motion.h1
            variants={fadeUp}
            className="text-[34px] font-bold leading-[1.32] tracking-tight text-white xl:text-[42px]"
          >
            {t.login.brandTitle}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-5 text-[15px] leading-[1.9] text-white/65">
            {t.login.brandSub}
          </motion.p>
          <motion.ul variants={stagger(0.08, 0.1)} className="mt-8 space-y-3.5">
            {features.map((f) => (
              <motion.li key={f.text} variants={fadeUp} className="flex items-center gap-3 text-[14px] text-white/85">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-gold-300/25 bg-gold-300/10 text-gold-200">
                  {f.icon}
                </span>
                {f.text}
              </motion.li>
            ))}
          </motion.ul>
        </div>

        <motion.div variants={fadeUp} className="relative">
          <div className="grid grid-cols-3 gap-6 border-t border-white/10 pt-7">
            {[
              { value: formatNumber(stats.total), label: t.login.statFeedback },
              { value: stats.avg ? stats.avg.toFixed(2) : '—', label: t.login.statAvg },
              { value: formatNumber(stats.activeBranches), label: t.login.statBranches },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-[28px] font-bold leading-none tracking-tight text-white tabular">{s.value}</p>
                <p className="mt-2 text-[12px] text-white/55">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[11px] text-white/35">
            © {new Date().getFullYear()} {t.common.appName}. {t.login.copyright}
          </p>
        </motion.div>
      </motion.aside>

      {/* ----------------------------------------------------------- Form panel */}
      <section className="relative flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-24">
        {/* top bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 lg:hidden">
            <LogoMark size={40} />
            <div className="leading-tight">
              <p className="text-[16px] font-bold text-ink">{t.common.appName}</p>
              <p className="text-[10.5px] font-semibold tracking-[0.16em] text-ink-faint">{t.common.appNameLatin}</p>
            </div>
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Link
              href="/kiosk"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-[12.5px] font-semibold text-ink-soft transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              <MonitorPlay size={15} className="text-brand-600" />
              <span className="hidden sm:inline">{t.login.kioskLink}</span>
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <motion.div
            variants={stagger(0.07, 0.05)}
            initial="hidden"
            animate="show"
            className="w-full max-w-[420px]"
          >
            <motion.div variants={fadeUp}>
              <p className="eyebrow">{t.login.eyebrow}</p>
              <h2 className="mt-3 text-[30px] font-bold leading-tight tracking-tight text-ink sm:text-[34px]">
                {t.login.title}
              </h2>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-ink-muted">{t.login.subtitle}</p>
            </motion.div>

            <motion.form
              variants={fadeUp}
              onSubmit={onSubmit}
              noValidate
              animate={shake}
              className="mt-8 space-y-1"
            >
              <Input
                label={t.login.email}
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                  if (formError) setFormError(null);
                }}
                error={errors.email}
                icon={<Mail size={17} />}
                className="text-start"
              />
              <Input
                label={t.login.password}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                dir="ltr"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                  if (formError) setFormError(null);
                }}
                error={errors.password}
                icon={<Lock size={17} />}
                className="text-start"
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? t.login.hidePassword : t.login.showPassword}
                    className="grid h-9 w-9 place-items-center rounded-xl text-ink-faint transition-colors hover:bg-ink/5 hover:text-ink"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={showPassword ? 'on' : 'off'}
                        initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
                        transition={{ duration: 0.16 }}
                        className="flex"
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                }
              />

              <div className="-mt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => toast.info(t.login.forgot, t.login.forgotToast)}
                  className="text-[12.5px] font-semibold text-brand-700 underline-offset-4 transition-colors hover:text-brand-800 hover:underline"
                >
                  {t.login.forgot}
                </button>
              </div>

              <AnimatePresence initial={false}>
                {formError ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 flex items-start gap-2.5 rounded-2xl border border-danger-100 bg-danger-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-danger-600">
                      <AlertCircle size={17} className="mt-0.5 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <div className="pt-3">
                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                  loading={loading}
                  loadingText={t.login.submitting}
                  iconEnd={loading ? undefined : <Arrow size={17} />}
                  className="group"
                >
                  {t.login.submit}
                </Button>
              </div>
            </motion.form>

            {/* demo account */}
            <motion.div
              variants={fadeUp}
              className="relative mt-7 overflow-hidden rounded-2xl border border-dashed border-brand-200 bg-gradient-to-br from-brand-50/70 via-surface to-gold-50/60 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-brand-600 shadow-soft">
                    <ShieldCheck size={17} />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold text-ink">{t.login.demoTitle}</p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-muted">{t.login.demoHint}</p>
                  </div>
                </div>
                <Button
                  size="xs"
                  variant="soft"
                  icon={<Sparkles size={13} />}
                  onClick={fillDemo}
                  className="shrink-0"
                >
                  {t.login.demoFill}
                </Button>
              </div>
              <div className="mt-3 flex flex-col gap-1.5 rounded-xl bg-surface/80 px-3 py-2.5 text-[12px] text-ink-soft ring-1 ring-brand-100/80" dir="ltr">
                <span className="flex items-center gap-2 truncate">
                  <Mail size={13} className="shrink-0 text-brand-600" />
                  <span className="font-medium tabular">{DEMO_EMAIL}</span>
                </span>
                <span className="flex items-center gap-2">
                  <Lock size={13} className="shrink-0 text-brand-600" />
                  <span className="font-medium tabular">{DEMO_PASSWORD}</span>
                </span>
              </div>
            </motion.div>

            <motion.p variants={fadeUp} className="mt-6 flex items-center justify-center gap-2 text-[11.5px] text-ink-faint">
              <CheckCircle2 size={13} className="text-brand-500" />
              {locale === 'ar' ? 'اتصال مشفّر وجلسة آمنة بصلاحيات حسب الدور' : 'Encrypted connection & secure, role-based access'}
            </motion.p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
