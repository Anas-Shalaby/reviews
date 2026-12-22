'use client';

import { forwardRef, type ReactNode } from 'react';
import { AnimatePresence, motion, type HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'soft'
  | 'danger'
  | 'dangerGhost'
  | 'gold'
  | 'dark'
  | 'white';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'icon' | 'iconSm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border border-gold-500/60 bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 text-brand-950 shadow-[0_12px_28px_-12px_rgba(217,180,90,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] hover:from-gold-200 hover:via-gold-200 hover:to-gold-400 hover:shadow-[0_16px_34px_-12px_rgba(217,180,90,0.75),inset_0_1px_0_rgba(255,255,255,0.5)]',
  secondary:
    'border border-line bg-surface2 text-ink shadow-soft hover:border-gold-300/50 hover:bg-brand-50 hover:text-ink',
  ghost: 'border border-transparent text-ink-soft hover:bg-ink/[0.05] hover:text-ink',
  soft: 'border border-brand-100 bg-brand-50 text-brand-700 hover:border-brand-200 hover:bg-brand-100',
  danger:
    'border border-danger-700/60 bg-gradient-to-b from-danger-500 to-danger-700 text-white shadow-[0_10px_24px_-10px_rgba(226,59,68,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] hover:from-danger-500 hover:to-danger-700',
  dangerGhost: 'border border-transparent text-danger-600 hover:border-danger-100 hover:bg-danger-50',
  gold: 'border border-gold-500/60 bg-gradient-to-b from-gold-200 via-gold-300 to-gold-500 text-brand-950 shadow-[0_12px_28px_-12px_rgba(217,180,90,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] hover:from-gold-200 hover:via-gold-200 hover:to-gold-400',
  dark: 'border border-white/10 bg-canvas text-ink shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)] hover:border-gold-300/40 hover:bg-surface2',
  white:
    'border border-white/15 bg-white/[0.08] text-ink backdrop-blur hover:border-gold-300/40 hover:bg-white/[0.14]',
};

const SIZES: Record<ButtonSize, string> = {
  xs: 'h-8 gap-1.5 rounded-lg px-3 text-xs',
  sm: 'h-9 gap-1.5 rounded-xl px-3.5 text-[13px]',
  md: 'h-11 gap-2 rounded-2xl px-5 text-sm',
  lg: 'h-[52px] gap-2.5 rounded-2xl px-6 text-[15px]',
  xl: 'h-[60px] gap-3 rounded-[22px] px-8 text-base',
  icon: 'h-11 w-11 justify-center rounded-2xl',
  iconSm: 'h-9 w-9 justify-center rounded-xl',
};

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
  iconEnd?: ReactNode;
  children?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingText,
    icon,
    iconEnd,
    children,
    fullWidth,
    className,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  const inactive = disabled || loading;
  const iconOnly = size === 'icon' || size === 'iconSm';

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={inactive}
      aria-busy={loading || undefined}
      whileHover={inactive ? undefined : { y: -1.5 }}
      whileTap={inactive ? undefined : { scale: 0.965, y: 0 }}
      transition={{ type: 'spring', stiffness: 480, damping: 26, mass: 0.6 }}
      className={cn(
        'relative inline-flex select-none items-center justify-center whitespace-nowrap font-semibold outline-none transition-[background,box-shadow,border-color,color,opacity] duration-300 focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-2"
          >
            <Loader2 size={size === 'lg' || size === 'xl' ? 19 : 16} className="animate-spin" />
            {!iconOnly ? <span>{loadingText ?? children}</span> : null}
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-2"
          >
            {icon ? <span className="inline-flex shrink-0 items-center">{icon}</span> : null}
            {children}
            {iconEnd ? <span className="inline-flex shrink-0 items-center">{iconEnd}</span> : null}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
});
