'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { RATING_COLORS } from '@/lib/tags';

const GRADIENTS: Record<number, [string, string, string]> = {
  1: ['#ff8b92', '#e23b44', '#a8232b'],
  2: ['#ffb07a', '#e98a55', '#b35f33'],
  3: ['#f6dd98', '#d9b45a', '#a9822b'],
  4: ['#b9f7dc', '#3fd693', '#1f9c6a'],
  5: ['#8ff0c0', '#1fbf75', '#0f8a4f'],
};

const FEATURE = '#3B2417';

/** Expressive, glossy rating face built as pure SVG (1 = very bad … 5 = excellent). */
export function RatingFace({ level, size = 120, className }: { level: number; size?: number; className?: string }) {
  const [light, main, deep] = GRADIENTS[level] ?? GRADIENTS[3];
  const gid = `sana-face-${level}`;
  const fid = `sana-face-shine-${level}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={cn('h-auto', className)}
      role="img"
      aria-hidden
    >
      <defs>
        <radialGradient id={gid} cx="34%" cy="24%" r="88%">
          <stop offset="0" stopColor={light} />
          <stop offset="0.52" stopColor={main} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
        <linearGradient id={fid} x1="20" y1="8" x2="80" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* face */}
      <circle cx="60" cy="61" r="52" fill="rgba(0,0,0,0.18)" />
      <circle cx="60" cy="60" r="51" fill={`url(#${gid})`} stroke="rgba(255,255,255,0.38)" strokeWidth="1.6" />
      {/* glossy highlights */}
      <ellipse cx="43" cy="30" rx="22" ry="12" fill={`url(#${fid})`} transform="rotate(-24 43 30)" opacity="0.55" />
      <circle cx="88" cy="36" r="3.2" fill="#FFFFFF" opacity="0.35" />

      {level === 1 ? (
        <g stroke={FEATURE} strokeLinecap="round" fill="none">
          <path d="M34 42 L51 49" strokeWidth="5" />
          <path d="M86 42 L69 49" strokeWidth="5" />
          <circle cx="43.5" cy="55" r="4.6" fill={FEATURE} stroke="none" />
          <circle cx="76.5" cy="55" r="4.6" fill={FEATURE} stroke="none" />
          <path d="M40 86 Q60 67 80 86" strokeWidth="5.5" />
        </g>
      ) : null}

      {level === 2 ? (
        <g fill={FEATURE}>
          <circle cx="43" cy="52" r="5.2" />
          <circle cx="77" cy="52" r="5.2" />
          <circle cx="44.8" cy="50.2" r="1.7" fill="#fff" opacity="0.85" />
          <circle cx="78.8" cy="50.2" r="1.7" fill="#fff" opacity="0.85" />
          <path d="M35 41 Q43 38 51 41" stroke={FEATURE} strokeWidth="4.4" strokeLinecap="round" fill="none" />
          <path d="M85 41 Q77 38 69 41" stroke={FEATURE} strokeWidth="4.4" strokeLinecap="round" fill="none" />
          <path d="M43 83 Q60 71 77 83" stroke={FEATURE} strokeWidth="5.4" strokeLinecap="round" fill="none" />
        </g>
      ) : null}

      {level === 3 ? (
        <g fill={FEATURE}>
          <circle cx="43" cy="52" r="5.6" />
          <circle cx="77" cy="52" r="5.6" />
          <circle cx="44.8" cy="50.2" r="1.8" fill="#fff" opacity="0.85" />
          <circle cx="78.8" cy="50.2" r="1.8" fill="#fff" opacity="0.85" />
          <path d="M44 80 H76" stroke={FEATURE} strokeWidth="5.4" strokeLinecap="round" />
        </g>
      ) : null}

      {level === 4 ? (
        <g fill={FEATURE}>
          <circle cx="43" cy="51" r="5.8" />
          <circle cx="77" cy="51" r="5.8" />
          <circle cx="44.9" cy="49.1" r="1.9" fill="#fff" opacity="0.85" />
          <circle cx="78.9" cy="49.1" r="1.9" fill="#fff" opacity="0.85" />
          <path d="M40 73 Q60 92 80 73" stroke={FEATURE} strokeWidth="5.6" strokeLinecap="round" fill="none" />
          <circle cx="29" cy="67" r="6" fill="#fff" opacity="0.2" />
          <circle cx="91" cy="67" r="6" fill="#fff" opacity="0.2" />
        </g>
      ) : null}

      {level === 5 ? (
        <g>
          <path d="M34 53 Q43 42 52 53" stroke={FEATURE} strokeWidth="5.4" strokeLinecap="round" fill="none" />
          <path d="M68 53 Q77 42 86 53" stroke={FEATURE} strokeWidth="5.4" strokeLinecap="round" fill="none" />
          <circle cx="28" cy="68" r="6.5" fill="#fff" opacity="0.26" />
          <circle cx="92" cy="68" r="6.5" fill="#fff" opacity="0.26" />
          <path d="M38 70 Q60 98 82 70 Z" fill={FEATURE} />
          <path d="M45 77 Q60 81 75 77 L72 81 Q60 84 48 81 Z" fill="#FFFFFF" opacity="0.9" />
          <motion.g
            animate={{ rotate: [0, 12, 0], scale: [1, 1.08, 1] }}
            transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
            style={{ transformOrigin: '60px 60px' }}
          >
            <path d="M98 16 l1.9 5 5 1.9 -5 1.9 -1.9 5 -1.9 -5 -5 -1.9 5 -1.9 1.9 -5Z" fill="#FFE7A6" />
          </motion.g>
        </g>
      ) : null}
    </svg>
  );
}

/** Small static helper to expose rating colors when needed outside the SVG. */
export function ratingColor(level: number) {
  return RATING_COLORS[level] ?? RATING_COLORS[3];
}
