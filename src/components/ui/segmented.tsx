'use client';

import { useId, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { springSnappy } from '@/lib/motion';

interface SegmentedProps<T extends string> {
  options: { value: T; label: ReactNode; icon?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
  ariaLabel?: string;
}

/** Pill-style segmented control with a sliding active indicator. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  className,
  ariaLabel,
}: SegmentedProps<T>) {
  const id = useId();
  const height = size === 'sm' ? 'h-8 px-3 text-[12px]' : 'h-9 px-3.5 text-[12.5px]';
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('inline-flex items-center rounded-xl bg-canvas/70 p-1 ring-1 ring-inset ring-line', className)}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-[9px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-500/40',
              height,
              active ? 'text-brand-800' : 'text-ink-muted hover:text-ink',
            )}
          >
            {active ? (
              <motion.span
                layoutId={`seg-${id}`}
                transition={springSnappy}
                className="absolute inset-0 rounded-[9px] bg-surface2 shadow-[0_4px_12px_-4px_rgba(0,0,0,0.55)] ring-1 ring-gold-300/25"
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
