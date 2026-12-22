import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale } from "./types";
export const runtime = "nodejs";
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const APP_VERSION = "1.0.0";

const intlLocale = (locale: Locale) =>
  locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB";

export function formatNumber(n: number, digits = 0): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function compactNumber(n: number): string {
  if (Math.abs(n) >= 1000)
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(n);
  return formatNumber(n);
}

export function signedNumber(n: number, digits = 1): string {
  const abs = Math.abs(n).toFixed(digits);
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${abs}`;
}

/** Format a date key (YYYY-MM-DD, Cairo calendar) without timezone drift. */
export function formatKey(
  key: string,
  locale: Locale,
  style:
    | "dayMonth"
    | "dayMonthShort"
    | "full"
    | "monthYear"
    | "monthShort"
    | "weekdayShort"
    | "weekday"
    | "day" = "dayMonth",
): string {
  const date = new Date(key + "T12:00:00Z");
  const loc = intlLocale(locale);
  switch (style) {
    case "dayMonth":
      return new Intl.DateTimeFormat(loc, {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(date);
    case "dayMonthShort":
      return new Intl.DateTimeFormat(loc, {
        day: "2-digit",
        month: "short",
        timeZone: "UTC",
      }).format(date);
    case "full":
      return new Intl.DateTimeFormat(loc, {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
    case "monthYear":
      return new Intl.DateTimeFormat(loc, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
    case "monthShort":
      return new Intl.DateTimeFormat(loc, {
        month: "short",
        timeZone: "UTC",
      }).format(date);
    case "weekdayShort":
      return new Intl.DateTimeFormat(loc, {
        weekday: "short",
        timeZone: "UTC",
      }).format(date);
    case "weekday":
      return new Intl.DateTimeFormat(loc, {
        weekday: "long",
        timeZone: "UTC",
      }).format(date);
    case "day":
      return new Intl.DateTimeFormat(loc, {
        day: "numeric",
        timeZone: "UTC",
      }).format(date);
  }
}

export function formatMonth(
  monthKey: string,
  locale: Locale,
  withYear = true,
): string {
  const date = new Date(monthKey + "-15T12:00:00Z");
  return new Intl.DateTimeFormat(intlLocale(locale), {
    month: "short",
    ...(withYear ? { year: "2-digit" as const } : {}),
    timeZone: "UTC",
  }).format(date);
}

/** Date + time in Cairo local time. */
export function formatDateTime(
  iso: string | Date,
  locale: Locale,
  style: "datetime" | "date" | "time" | "long" = "datetime",
): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  const loc = intlLocale(locale);
  const base: Intl.DateTimeFormatOptions = { timeZone: "Africa/Cairo" };
  if (style === "date")
    return new Intl.DateTimeFormat(loc, {
      ...base,
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  if (style === "long")
    return new Intl.DateTimeFormat(loc, {
      ...base,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  if (style === "time")
    return new Intl.DateTimeFormat(loc, {
      ...base,
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  return new Intl.DateTimeFormat(loc, {
    ...base,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function timeAgo(iso: string, locale: Locale): string {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.max(0, Math.round(diff / 1000));
  const rtf = new Intl.RelativeTimeFormat(
    locale === "ar" ? "ar-EG-u-nu-latn" : "en",
    { numeric: "auto" },
  );
  if (sec < 60) return rtf.format(0, "second");
  const min = Math.round(sec / 60);
  if (min < 60) return rtf.format(-min, "minute");
  const hrs = Math.round(min / 60);
  if (hrs < 24) return rtf.format(-hrs, "hour");
  const days = Math.round(hrs / 24);
  if (days < 8) return rtf.format(-days, "day");
  return formatDateTime(iso, locale, "date");
}

export function initials(name: string): string {
  const parts = name
    .replace(/^(د\.|Dr\.?)\s*/i, "")
    .trim()
    .split(/\s+/);
  if (!parts.length) return "?";
  return (parts[0][0] ?? "") + (parts[1]?.[0] ?? "");
}

export function pluralizeCount(n: number): string {
  return formatNumber(n);
}

export function clampNumber(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Create a random token (session idempotency key) that works in every browser. */
export function createToken(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID().replace(/-/g, "");
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues)
    crypto.getRandomValues(bytes);
  else
    for (let i = 0; i < bytes.length; i++)
      bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Today's date as a YYYY-MM-DD key in Cairo (client-safe approximation via Intl). */
export function cairoTodayKey(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts;
}

export function addDaysKey(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n, 12));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function greetingKey(): "morning" | "afternoon" | "evening" {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
