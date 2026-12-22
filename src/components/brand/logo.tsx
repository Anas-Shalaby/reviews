import { cn } from '@/lib/utils';

export const BRAND_NAME_AR = 'صيدليات HMR';
export const BRAND_NAME_EN = 'HMR Pharmacies';
export const BRAND_NAME_LATIN = 'HMR PHARMACIES';
export const BRAND_TAGLINE = 'Unique Solutions, Distinct Care';
export const BRAND_LOGO_SRC = '/logo.jpg';

interface LogoMarkProps {
  size?: number;
  variant?: 'solid' | 'light' | 'gold';
  className?: string;
}

/**
 * HMR Pharmacies brand mark.
 * Uses the official logo in `/public/logo.jpg`, framed on a white plate so it
 * stays crisp on the dark emerald surfaces. The square mark is a focused crop
 * of the emblem (heart + HMR monogram) taken from the same artwork.
 */
export function LogoMark({ size = 44, variant = 'solid', className }: LogoMarkProps) {
  const ring =
    variant === 'light'
      ? 'ring-white/30 shadow-[0_10px_26px_-12px_rgba(0,0,0,0.7)]'
      : variant === 'gold'
        ? 'ring-gold-300/70 shadow-glow'
        : 'ring-gold-300/50 shadow-card';

  return (
    <span
      role="img"
      aria-label="HMR"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[26%] bg-white ring-1',
        ring,
        className,
      )}
      style={{ width: size, height: size }}
    >
      <span className="absolute inset-[7%] overflow-hidden rounded-[16%]">
        <img
          src={BRAND_LOGO_SRC}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none select-none"
          style={{ width: '297.7%', height: 'auto', left: '-100%', top: '-2.3%' }}
        />
      </span>
    </span>
  );
}

interface LogoProps {
  variant?: 'solid' | 'light' | 'gold';
  locale?: 'ar' | 'en';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  markOnly?: boolean;
}

const MARK_SIZE = { sm: 40, md: 48, lg: 60 };

export function Logo({ variant = 'solid', locale = 'ar', size = 'md', className, markOnly }: LogoProps) {
  const light = variant === 'light' || variant === 'gold';
  const name = locale === 'ar' ? BRAND_NAME_AR : BRAND_NAME_EN;
  const titleSize = size === 'lg' ? 'text-[25px]' : size === 'md' ? 'text-[20px]' : 'text-[17px]';

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark size={MARK_SIZE[size]} variant={variant} />
      {!markOnly ? (
        <div className="flex min-w-0 flex-col leading-none">
          <span
            className={cn(
              'whitespace-nowrap font-arabic font-bold tracking-tight',
              titleSize,
              light ? 'text-white' : 'text-ink',
            )}
            style={{ lineHeight: 1.1 }}
          >
            {name}
          </span>
          <span
            className={cn(
              'mt-1.5 whitespace-nowrap font-semibold uppercase max-[420px]:hidden',
              size === 'lg' ? 'text-[10px] tracking-[0.08em]' : 'text-[8.5px] tracking-[0.055em]',
              light ? 'text-gold-200/90' : 'text-gold-600',
            )}
          >
            {BRAND_TAGLINE}
          </span>
        </div>
      ) : null}
    </div>
  );
}
