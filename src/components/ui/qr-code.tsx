'use client';

import { cn } from '@/lib/utils';

/** Build the public URL of the QR image endpoint for a given value. */
export function qrSrc(value: string, size = 320): string {
  return `/api/qr?size=${Math.round(size)}&data=${encodeURIComponent(value)}`;
}

/** QR code image rendered by the local `/api/qr` endpoint (works fully offline). */
export function QrCode({
  value,
  size = 140,
  alt = 'QR',
  className,
}: {
  value: string;
  size?: number;
  alt?: string;
  className?: string;
}) {
  if (!value) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={qrSrc(value, size * 2)}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      className={cn('rounded-xl bg-white', className)}
      style={{ width: size, height: size }}
    />
  );
}
