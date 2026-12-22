'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { dropdownVariants, springSnappy } from '@/lib/motion';

/* ------------------------------------------------------------------ */
/* Field message                                                       */
/* ------------------------------------------------------------------ */

export function FieldMessage({ error, hint, id }: { error?: string; hint?: string; id?: string }) {
  return (
    <div className="min-h-[20px] pt-1.5" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {error ? (
          <motion.p
            key={`e-${error}`}
            id={id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 2 }}
            transition={{ duration: 0.18 }}
            className="flex items-center gap-1.5 text-[12px] font-medium text-danger-600"
          >
            <AlertCircle size={13} className="shrink-0" />
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p
            key={`h-${hint}`}
            id={id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="text-[12px] leading-relaxed text-ink-faint"
          >
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Input (floating label)                                              */
/* ------------------------------------------------------------------ */

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  endAdornment?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, icon, endAdornment, className, containerClassName, id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const msgId = `${inputId}-msg`;

  return (
    <div className={cn('w-full', containerClassName)}>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute start-4 top-1/2 z-[1] -translate-y-1/2 text-ink-faint">
            {icon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? msgId : undefined}
          className={cn('peer field-input', icon && 'ps-11', endAdornment && 'pe-14', className)}
          {...rest}
        />
        <label htmlFor={inputId} className={cn('field-label', icon ? 'start-11' : 'start-4')}>
          {label}
        </label>
        {endAdornment ? (
          <div className="absolute end-2 top-1/2 z-[1] -translate-y-1/2">{endAdornment}</div>
        ) : null}
      </div>
      <FieldMessage error={error} hint={hint} id={msgId} />
    </div>
  );
});

/* ------------------------------------------------------------------ */
/* Textarea                                                            */
/* ------------------------------------------------------------------ */

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, showCount, maxLength, className, id, value, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const length = typeof value === 'string' ? value.length : 0;
  return (
    <div className="w-full">
      <div className="relative">
        <textarea
          ref={ref}
          id={inputId}
          value={value}
          maxLength={maxLength}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          className={cn(
            'field-input peer min-h-[128px] resize-y px-4 pb-6 pt-7 leading-relaxed',
            showCount && 'pb-8',
            className,
          )}
          {...rest}
        />
        <label htmlFor={inputId} className="pointer-events-none absolute start-4 top-2.5 text-[11px] font-semibold tracking-wide text-ink-muted transition-colors duration-200">
          {label}
        </label>
        {showCount && maxLength ? (
          <span className="pointer-events-none absolute bottom-2.5 end-4 text-[11px] font-medium tabular text-ink-faint">
            {length}/{maxLength}
          </span>
        ) : null}
      </div>
      <FieldMessage error={error} hint={hint} />
    </div>
  );
});

/* ------------------------------------------------------------------ */
/* Custom Select                                                       */
/* ------------------------------------------------------------------ */

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  'aria-label'?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  id?: string;
  icon?: ReactNode;
}

export function Select({
  options,
  value,
  onChange,
  label,
  placeholder,
  error,
  hint,
  size = 'md',
  disabled,
  className,
  icon,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const id = rest.id ?? autoId;
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const selectedIndex = useMemo(() => options.findIndex((o) => o.value === value), [options, value]);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const openList = () => {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 300 && rect.top > 320);
    }
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const commit = (idx: number) => {
    const opt = options[idx];
    if (opt) onChange(opt.value);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    const max = options.length - 1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(max, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(max);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (activeIndex >= 0) commit(activeIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const heights = {
    sm: 'h-11 rounded-xl px-3.5 text-[13.5px]',
    md: 'h-[56px] rounded-2xl px-4 text-[15px]',
    lg: 'h-[60px] rounded-2xl px-5 text-base',
  }[size];

  return (
    <div className={cn('w-full', className)} ref={rootRef}>
      {label ? (
        <label htmlFor={id} className="mb-1.5 block text-[12.5px] font-medium text-ink-soft">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={rest['aria-label']}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          onClick={() => (open ? setOpen(false) : openList())}
          onKeyDown={onKeyDown}
          className={cn(
            'flex w-full items-center gap-2.5 border bg-bg2 text-start font-medium outline-none transition-[border-color,box-shadow,background-color] duration-300 focus-visible:ring-4 focus-visible:ring-brand-500/15',
            heights,
            error
              ? 'border-danger-500 focus-visible:border-danger-500'
              : open
                ? 'border-brand-500 ring-4 ring-brand-500/10'
                : 'border-line hover:border-gold-300/50',
            disabled && 'cursor-not-allowed opacity-60',
            selected ? 'text-ink' : 'text-ink-faint',
          )}
        >
          {icon ? <span className="shrink-0 text-ink-faint">{icon}</span> : null}
          {selected?.icon ? <span className="shrink-0">{selected.icon}</span> : null}
          <span className="min-w-0 flex-1 truncate text-start">{selected ? selected.label : placeholder ?? ''}</span>
          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 text-ink-faint"
          >
            <ChevronDown size={17} />
          </motion.span>
        </button>

        <AnimatePresence>
          {open ? (
            <motion.ul
              role="listbox"
              aria-labelledby={label ? id : undefined}
              variants={dropdownVariants}
              initial="hidden"
              animate="show"
              exit="exit"
              style={{ transformOrigin: openUp ? 'bottom center' : 'top center' }}
              className={cn(
                'scrollbar-thin absolute inset-x-0 z-[90] max-h-[280px] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-float',
                openUp ? 'bottom-[calc(100%+8px)]' : 'top-[calc(100%+8px)]',
              )}
            >
              {options.map((opt, i) => {
                const isSelected = opt.value === value;
                const isActive = i === activeIndex;
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActiveIndex(i)}
                      onClick={() => commit(i)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-[13.5px] transition-colors duration-150',
                        isSelected ? 'bg-brand-50 font-semibold text-brand-800' : 'text-ink-soft',
                        isActive && !isSelected && 'bg-ink/[0.04]',
                        isActive && isSelected && 'bg-brand-50',
                      )}
                    >
                      {opt.icon ? <span className="shrink-0">{opt.icon}</span> : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{opt.label}</span>
                        {opt.description ? (
                          <span className="mt-0.5 block text-[11.5px] font-normal text-ink-faint">{opt.description}</span>
                        ) : null}
                      </span>
                      <AnimatePresence>
                        {isSelected ? (
                          <motion.span
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={springSnappy}
                            className="text-brand-600"
                          >
                            <Check size={15} strokeWidth={2.6} />
                          </motion.span>
                        ) : null}
                      </AnimatePresence>
                    </button>
                  </li>
                );
              })}
              {options.length === 0 ? (
                <li className="px-3 py-3 text-center text-[13px] text-ink-faint">—</li>
              ) : null}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      </div>
      {error || hint ? <FieldMessage error={error} hint={hint} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Switch                                                              */
/* ------------------------------------------------------------------ */

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  'aria-label'?: string;
}

export function Switch({ checked, onChange, label, disabled, size = 'md', ...rest }: SwitchProps) {
  const dims = size === 'sm' ? { track: 'h-5 w-9 p-[2px]', knob: 'h-4 w-4' } : { track: 'h-6 w-11 p-0.5', knob: 'h-5 w-5' };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={rest['aria-label'] ?? label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex shrink-0 items-center rounded-full outline-none transition-colors duration-300 focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50',
        dims.track,
        checked ? 'justify-end bg-brand-600' : 'justify-start bg-ink/15',
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        className={cn('block rounded-full bg-ink shadow-[0_2px_6px_rgba(0,0,0,0.35)]', dims.knob)}
      />
    </button>
  );
}
