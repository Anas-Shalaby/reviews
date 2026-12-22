export const DAY_MS = 86_400_000;
export const TZ = "Africa/Cairo";
export const runtime = "nodejs";
const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export interface TzParts {
  y: number;
  m: number;
  d: number;
  h: number;
  mi: number;
  s: number;
}

export function tzParts(date: Date): TzParts {
  const out: Record<string, number> = {};
  for (const p of partsFmt.formatToParts(date)) {
    if (p.type !== "literal") out[p.type] = parseInt(p.value, 10);
  }
  return {
    y: out.year,
    m: out.month,
    d: out.day,
    h: out.hour,
    mi: out.minute,
    s: out.second,
  };
}

/** Local (Cairo) calendar day key: YYYY-MM-DD */
export function dateKey(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const p = tzParts(d);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

function offsetMs(utcGuess: number): number {
  const p = tzParts(new Date(utcGuess));
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s);
  return asUtc - utcGuess;
}

/** UTC instant corresponding to 00:00 Cairo local time on the given day key. */
export function startOfDay(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, 0, 0);
  let result = guess - offsetMs(guess);
  // refine once in case the guess sat on the other side of a DST switch
  result = guess - offsetMs(result);
  return new Date(result);
}

/** UTC instant for a Cairo-local date + hour + minute. */
export function cairoInstant(key: string, hour: number, minute = 0): Date {
  return new Date(
    startOfDay(key).getTime() + hour * 3_600_000 + minute * 60_000,
  );
}

export function endOfDay(key: string): Date {
  return new Date(startOfDay(key).getTime() + DAY_MS - 1);
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n, 12));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
    dt.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function diffDays(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / DAY_MS,
  );
}

export function todayKey(now: Date = new Date()): string {
  return dateKey(now);
}

export function monthKeyOf(key: string): string {
  return key.slice(0, 7);
}

export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  let cur = from;
  let guard = 0;
  while (cur <= to && guard < 800) {
    out.push(cur);
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
}

export function isValidKey(v: unknown): v is string {
  return (
    typeof v === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    !Number.isNaN(Date.parse(v + "T12:00:00Z"))
  );
}

/** Noon UTC on a date key — safe to format in UTC without timezone drift. */
export function keyToUtcDate(key: string): Date {
  return new Date(key + "T12:00:00Z");
}

export type RangeValue = "7" | "30" | "90" | "180" | "custom";

export interface ResolvedRange {
  from: string;
  to: string;
  days: number;
  prevFrom: string;
  prevTo: string;
  value: RangeValue;
}

export function resolveRange(
  value: string | null | undefined,
  from?: string | null,
  to?: string | null,
): ResolvedRange {
  const today = todayKey();
  let v: RangeValue = "30";
  if (
    value === "7" ||
    value === "30" ||
    value === "90" ||
    value === "180" ||
    value === "custom"
  )
    v = value;

  let toKey = today;
  let fromKey = addDays(today, -29);

  if (v === "custom") {
    toKey = isValidKey(to) ? (to as string) : today;
    if (toKey > today) toKey = today;
    fromKey = isValidKey(from) ? (from as string) : addDays(toKey, -29);
  } else if (v !== "30") {
    fromKey = addDays(today, -(Number(v) - 1));
  }
  if (fromKey > toKey) [fromKey, toKey] = [toKey, fromKey];
  // Limit custom spans to one year for performance & sane reports
  const maxFrom = addDays(toKey, -365);
  if (fromKey < maxFrom) fromKey = maxFrom;

  const days = diffDays(fromKey, toKey) + 1;
  const prevTo = addDays(fromKey, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  return { from: fromKey, to: toKey, days, prevFrom, prevTo, value: v };
}
