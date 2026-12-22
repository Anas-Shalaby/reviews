'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { cn } from '@/lib/utils';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  action?: { label: string; onClick: () => void };
}

interface ToastItem extends Required<Omit<ToastOptions, 'action'>> {
  id: string;
  action?: ToastOptions['action'];
  duration: number;
}

interface ToastApi {
  push: (opts: ToastOptions) => string;
  success: (title: string, description?: string, opts?: Partial<ToastOptions>) => string;
  error: (title: string, description?: string, opts?: Partial<ToastOptions>) => string;
  warning: (title: string, description?: string, opts?: Partial<ToastOptions>) => string;
  info: (title: string, description?: string, opts?: Partial<ToastOptions>) => string;
  loading: (title: string, description?: string) => string;
  update: (id: string, opts: Partial<ToastOptions>) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const TONE: Record<ToastVariant, { iconWrap: string; bar: string; icon: ReactNode }> = {
  success: {
    iconWrap: 'bg-brand-50 text-brand-600',
    bar: 'bg-brand-500',
    icon: <CheckCircle2 size={20} strokeWidth={2.2} />,
  },
  error: {
    iconWrap: 'bg-danger-50 text-danger-600',
    bar: 'bg-danger-500',
    icon: <AlertCircle size={20} strokeWidth={2.2} />,
  },
  warning: {
    iconWrap: 'bg-warn-50 text-warn-600',
    bar: 'bg-warn-500',
    icon: <AlertTriangle size={20} strokeWidth={2.2} />,
  },
  info: {
    iconWrap: 'bg-info-50 text-info-600',
    bar: 'bg-info-500',
    icon: <Info size={20} strokeWidth={2.2} />,
  },
  loading: {
    iconWrap: 'bg-brand-50 text-brand-600',
    bar: 'bg-brand-500',
    icon: <Loader2 size={20} strokeWidth={2.4} className="animate-spin" />,
  },
};

const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 4500,
  error: 6500,
  warning: 5500,
  info: 5000,
  loading: 0,
};

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const { t, isRTL } = useI18n();
  const tone = TONE[toast.variant];
  const direction = isRTL ? -1 : 1;

  return (
    <motion.li
      layout
      custom={direction}
      initial={{ opacity: 0, y: -22, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 380, damping: 28, mass: 0.8 } }}
      exit={{ opacity: 0, x: 56 * direction, scale: 0.94, transition: { duration: 0.24, ease: [0.65, 0, 0.35, 1] } }}
      transition={{ layout: { type: 'spring', stiffness: 380, damping: 32 } }}
      className="pointer-events-auto relative w-full max-w-[400px] overflow-hidden rounded-2xl border border-line bg-surface/95 shadow-float ring-1 ring-white/5 backdrop-blur-xl"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3 p-4 pe-10">
        <span className={cn('relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tone.iconWrap)}>
          <motion.span
            key={toast.variant}
            initial={{ scale: 0.3, rotate: -25, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 460, damping: 17 }}
            className="flex"
          >
            {tone.icon}
          </motion.span>
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[14.5px] font-semibold leading-6 text-ink">{toast.title}</p>
          {toast.description ? (
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{toast.description}</p>
          ) : null}
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                onDismiss(toast.id);
              }}
              className="mt-2 text-[12.5px] font-semibold text-brand-700 underline-offset-4 transition-colors hover:text-brand-800 hover:underline"
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        aria-label={t.common.close}
        onClick={() => onDismiss(toast.id)}
        className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <X size={15} />
      </button>
      {toast.duration > 0 ? (
        <motion.span
          key={`${toast.variant}-${toast.duration}`}
          className={cn('absolute bottom-0 h-[3px]', tone.bar)}
          style={{
            insetInlineStart: 0,
            width: '100%',
            transformOrigin: isRTL ? 'right center' : 'left center',
          }}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: toast.duration / 1000, ease: 'linear' }}
        />
      ) : (
        <span className="absolute inset-x-0 bottom-0 h-[3px] overflow-hidden bg-brand-100">
          <motion.span
            className="block h-full w-1/3 rounded-full bg-brand-500"
            animate={{ x: ['-120%', '320%'] }}
            transition={{ repeat: Infinity, duration: 1.25, ease: 'easeInOut' }}
          />
        </span>
      )}
    </motion.li>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const counter = useRef(0);

  useEffect(() => {
    setMounted(true);
    const map = timers.current;
    return () => {
      map.forEach((tm) => clearTimeout(tm));
      map.clear();
    };
  }, []);

  const clearTimer = useCallback((id: string) => {
    const tm = timers.current.get(id);
    if (tm) {
      clearTimeout(tm);
      timers.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((x) => x.id !== id));
    },
    [clearTimer],
  );

  const schedule = useCallback(
    (id: string, duration: number) => {
      clearTimer(id);
      if (duration > 0) {
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), duration + 150),
        );
      }
    },
    [clearTimer, dismiss],
  );

  const push = useCallback(
    (opts: ToastOptions): string => {
      counter.current += 1;
      const id = `toast-${Date.now()}-${counter.current}`;
      const variant = opts.variant ?? 'info';
      const duration = opts.duration ?? DEFAULT_DURATION[variant];
      const item: ToastItem = {
        id,
        variant,
        title: opts.title,
        description: opts.description ?? '',
        duration,
        action: opts.action,
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      schedule(id, duration);
      return id;
    },
    [schedule],
  );

  const update = useCallback(
    (id: string, opts: Partial<ToastOptions>) => {
      setToasts((prev) => {
        const target = prev.find((x) => x.id === id);
        if (!target) return prev;
        const variant = opts.variant ?? target.variant;
        const duration = opts.duration ?? (opts.variant ? DEFAULT_DURATION[variant] : target.duration);
        const next = prev.map((x) =>
          x.id === id
            ? {
                ...x,
                ...opts,
                variant,
                duration,
                description: opts.description ?? x.description,
                action: opts.action ?? x.action,
              }
            : x,
        );
        schedule(id, duration);
        return next;
      });
    },
    [schedule],
  );

  const api = useMemo<ToastApi>(
    () => ({
      push,
      dismiss,
      update,
      success: (title, description, opts) => push({ ...opts, title, description, variant: 'success' }),
      error: (title, description, opts) => push({ ...opts, title, description, variant: 'error' }),
      warning: (title, description, opts) => push({ ...opts, title, description, variant: 'warning' }),
      info: (title, description, opts) => push({ ...opts, title, description, variant: 'info' }),
      loading: (title, description) => push({ title, description, variant: 'loading', duration: 0 }),
    }),
    [push, dismiss, update],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {mounted
        ? createPortal(
            <ul
              aria-label="Notifications"
              className="pointer-events-none fixed inset-x-0 top-4 z-[600] flex flex-col items-center gap-3 px-4 sm:inset-x-auto sm:end-6 sm:top-6 sm:items-end sm:px-0"
            >
              <AnimatePresence initial={false}>
                {toasts.map((toast) => (
                  <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
                ))}
              </AnimatePresence>
            </ul>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
