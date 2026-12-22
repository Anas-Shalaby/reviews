'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useI18n } from '@/components/providers/i18n-provider';
import { backdropVariants, modalVariants } from '@/lib/motion';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'sm:max-w-[440px]',
  md: 'sm:max-w-[560px]',
  lg: 'sm:max-w-[720px]',
  xl: 'sm:max-w-[920px]',
};

const MODAL_Z_INDEX = 400;
const CLOSED_MODAL_Z_INDEX = 0; // أقل من body (z-index: 1 في globals.css)

// أنيميشن خفيف للموبايل (وبالنسبة للي يفضّلوا تقليل الحركة): أوپاسيتي بس من غير تحريك أو spring
const SIMPLE_VARIANTS = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.14, ease: 'linear' as const } },
};

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof SIZES;
  bodyClassName?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

let openModalCount = 0;
let bodyOverflowBeforeModal: string | null = null;

function lockBodyScroll(): () => void {
  if (openModalCount === 0) bodyOverflowBeforeModal = document.body.style.overflow;
  openModalCount += 1;
  document.body.style.overflow = 'hidden';

  return () => {
    openModalCount = Math.max(0, openModalCount - 1);
    if (openModalCount === 0) {
      document.body.style.overflow = bodyOverflowBeforeModal ?? '';
      bodyOverflowBeforeModal = null;
    }
  };
}

export function Modal({ open, onClose, title, subtitle, icon, children, footer, size = 'md', bodyClassName }: ModalProps) {
  const { t } = useI18n();
  const prefersReducedMotion = useReducedMotion();
  const [viewport, setViewport] = useState({ mounted: false, isMobile: false });
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useRef(`modal-title-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setViewport({ mounted: true, isMobile: mq.matches });
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const unlockBodyScroll = lockBodyScroll();
    const focusTimer = setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => el.offsetParent !== null,
        );
        if (!nodes.length) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === panelRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      unlockBodyScroll();
    };
  }, [open]);

  if (!viewport.mounted || !open) return null;

  const compactMotion = viewport.isMobile || !!prefersReducedMotion;
  const enterVariants = compactMotion ? SIMPLE_VARIANTS : undefined;

  // لما open يبقى false المودل بيتشال من الـ DOM فورًا، فمفيش أي div فاضي يغطي الصفحة
  return createPortal(
    <motion.div
      key="modal-root"
      initial={false}
      animate={{ opacity: 1 }}
      style={{
        zIndex: open ? MODAL_Z_INDEX : CLOSED_MODAL_Z_INDEX,
        pointerEvents: open ? 'auto' : 'none',
      }}
      className="fixed inset-0 flex items-end justify-center overflow-y-auto sm:items-center sm:p-6"
    >
      <motion.div
        variants={enterVariants ?? backdropVariants}
        initial="hidden"
        animate="show"
        onClick={onClose}
        className={cn('fixed inset-0 bg-brand-950/50', !compactMotion && 'backdrop-blur-md')}
        aria-hidden
      />
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId.current : undefined}
        variants={enterVariants ?? modalVariants}
        initial="hidden"
        animate="show"
        className={cn(
          'relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-surface shadow-float outline-none sm:my-auto sm:rounded-[28px]',
          SIZES[size],
        )}
      >
        {title ? (
          <div className="flex items-start gap-3.5 px-6 pb-4 pt-6 sm:px-7">
            {icon ? (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                {icon}
              </span>
            ) : null}
            <div className="min-w-0 flex-1 pt-0.5">
              <h2 id={titleId.current} className="text-[18px] font-bold leading-7 text-ink">
                {title}
              </h2>
              {subtitle ? <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{subtitle}</p> : null}
            </div>
            <button
              type="button"
              aria-label={t.common.close}
              onClick={onClose}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink-faint transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label={t.common.close}
            onClick={onClose}
            className="absolute end-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-xl bg-surface/80 text-ink-faint backdrop-blur transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <X size={18} />
          </button>
        )}
        <div className={cn('scrollbar-thin min-h-0 flex-1 overflow-y-auto px-6 pb-6 sm:px-7', bodyClassName)}>
          {children}
        </div>
        {footer ? (
          <div className="flex flex-col-reverse gap-2.5 border-t border-line/70 bg-canvas/70 px-6 py-4 sm:flex-row sm:justify-end sm:px-7">
            {footer}
          </div>
        ) : null}
      </motion.div>
    </motion.div>,
    document.body,
  );
}
