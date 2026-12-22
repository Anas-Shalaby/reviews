'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, HelpCircle, Trash2 } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { backdropVariants, dialogVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { Button } from './button';

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'brand';
  icon?: ReactNode;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface ConfirmState extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

const TONES = {
  danger: {
    medallion: 'bg-danger-50 text-danger-600 ring-danger-100',
    button: 'danger' as const,
    defaultIcon: <Trash2 size={24} strokeWidth={2} />,
  },
  warning: {
    medallion: 'bg-warn-50 text-warn-600 ring-warn-100',
    button: 'primary' as const,
    defaultIcon: <AlertTriangle size={24} strokeWidth={2} />,
  },
  brand: {
    medallion: 'bg-brand-50 text-brand-700 ring-brand-100',
    button: 'primary' as const,
    defaultIcon: <HelpCircle size={24} strokeWidth={2} />,
  },
};

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<ConfirmState | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  const confirm = useCallback<ConfirmFn>((options) => {
    return new Promise<boolean>((resolve) => {
      setState({ ...options, resolve });
    });
  }, []);

  const close = useCallback(
    (ok: boolean) => {
      setState((prev) => {
        if (prev) prev.resolve(ok);
        return null;
      });
    },
    [],
  );

  useEffect(() => {
    if (!state) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tone = state.tone ?? 'danger';
    const focusTimer = setTimeout(() => {
      if (tone === 'danger') cancelRef.current?.focus();
      else confirmRef.current?.focus();
    }, 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
      }
      if (e.key === 'Tab') {
        const a = cancelRef.current;
        const b = confirmRef.current;
        if (!a || !b) return;
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [state, close]);

  const tone = TONES[state?.tone ?? 'danger'];

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {mounted
        ? createPortal(
            <AnimatePresence>
              {state ? (
                <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
                  <motion.div
                    variants={backdropVariants}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    onClick={() => close(false)}
                    className="fixed inset-0 bg-brand-950/55 backdrop-blur-md"
                    aria-hidden
                  />
                  <motion.div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="confirm-title"
                    aria-describedby={state.description ? 'confirm-desc' : undefined}
                    variants={dialogVariants}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className="relative z-10 w-full max-w-[430px] overflow-hidden rounded-[30px] border border-line bg-surface p-7 text-center shadow-float"
                  >
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-canvas to-transparent" />
                    <motion.div
                      initial={{ scale: 0.5, rotate: -12, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 18, delay: 0.05 }}
                      className={cn(
                        'relative mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] ring-8',
                        tone.medallion,
                      )}
                    >
                      {state.icon ?? tone.defaultIcon}
                    </motion.div>
                    <h2 id="confirm-title" className="relative mt-5 text-xl font-bold leading-8 text-ink">
                      {state.title}
                    </h2>
                    {state.description ? (
                      <p id="confirm-desc" className="relative mx-auto mt-2 max-w-[330px] text-[13.5px] leading-relaxed text-ink-muted">
                        {state.description}
                      </p>
                    ) : null}
                    <div className="relative mt-7 grid grid-cols-2 gap-3">
                      <Button ref={cancelRef} variant="secondary" size="md" fullWidth onClick={() => close(false)}>
                        {state.cancelLabel ?? t.common.cancel}
                      </Button>
                      <Button
                        ref={confirmRef}
                        variant={tone.button}
                        size="md"
                        fullWidth
                        onClick={() => close(true)}
                      >
                        {state.confirmLabel ?? t.common.confirm}
                      </Button>
                    </div>
                  </motion.div>
                </div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
}
