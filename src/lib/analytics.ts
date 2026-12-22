import type { Client } from "@libsql/client";
import { getDb, queryAll, queryOne } from "./db";
import {
  addDays,
  dateKey,
  eachDay,
  endOfDay,
  resolveRange,
  startOfDay,
  todayKey,
  tzParts,
  type ResolvedRange,
} from "./dates";
import { SERVICE_KEYS } from "./types";
import type {
  AnalyticsData,
  BranchAnalytics,
  KioskSettings,
  RangeMeta,
  ReportSummary,
  ServiceKey,
  TagKey,
  TrendPoint,
} from "./types";
export const runtime = "nodejs";
export interface FeedbackRow {
  id: number;
  branch_id: number;
  overall: number;
  speed: number;
  staff: number;
  availability: number;
  cleanliness: number;
  comment: string | null;
  tags: string;
  status: string;
  source: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  action_taken?: string | null;
  action_at?: string | null;
  action_by?: string | null;
  created_at: string;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function mean(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function deltaPct(value: number, prev: number): number | null {
  if (!prev) return null;
  return r1(((value - prev) / prev) * 100);
}

async function fetchRows(
  db: Client,
  fromIso: string,
  toIso: string,
  branchId?: number | null,
): Promise<FeedbackRow[]> {
  if (branchId) {
    return queryAll<FeedbackRow>(
      db,
        `SELECT id, branch_id, overall, speed, staff, availability, cleanliness, comment, tags, status, source, created_at
         FROM feedback WHERE created_at >= ? AND created_at <= ? AND branch_id = ? ORDER BY created_at ASC`,
      [fromIso, toIso, branchId],
    );
  }
  return queryAll<FeedbackRow>(
    db,
      `SELECT id, branch_id, overall, speed, staff, availability, cleanliness, comment, tags, status, source, created_at
       FROM feedback WHERE created_at >= ? AND created_at <= ? ORDER BY created_at ASC`,
    [fromIso, toIso],
  );
}

function slotOfHour(h: number): "morning" | "afternoon" | "evening" {
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export function resolveRangeMeta(
  value: string | null | undefined,
  from?: string | null,
  to?: string | null,
): RangeMeta {
  const r = resolveRange(value, from, to);
  return { ...r, value: r.value };
}

export async function computeAnalytics(
  db: Client,
  opts: {
    range?: string | null;
    from?: string | null;
    to?: string | null;
    branchId?: number | null;
  },
): Promise<AnalyticsData> {
  const range = resolveRange(opts.range, opts.from, opts.to);
  const branchId = opts.branchId && opts.branchId > 0 ? opts.branchId : null;

  const [rows, prevRows, todayRows, yesterdayRows, allBranches] =
    await Promise.all([
      fetchRows(
    db,
    startOfDay(range.from).toISOString(),
    endOfDay(range.to).toISOString(),
    branchId,
      ),
      fetchRows(
    db,
    startOfDay(range.prevFrom).toISOString(),
    endOfDay(range.prevTo).toISOString(),
    branchId,
      ),
      fetchRows(
        db,
        startOfDay(todayKey()).toISOString(),
        endOfDay(todayKey()).toISOString(),
        branchId,
      ),
      fetchRows(
        db,
        startOfDay(addDays(todayKey(), -1)).toISOString(),
        endOfDay(addDays(todayKey(), -1)).toISOString(),
        branchId,
      ),
      queryAll<{
        id: number;
        code: string;
        nameAr: string;
        nameEn: string;
        cityAr: string;
        cityEn: string;
        isActive: number;
        createdAt: string;
      }>(
        db,
        `SELECT id, code, name_ar AS nameAr, name_en AS nameEn, city_ar AS cityAr, city_en AS cityEn, is_active AS isActive, created_at AS createdAt
         FROM branches ORDER BY id ASC`,
      ),
    ]);

  const today = todayKey();
  const yesterday = addDays(today, -1);

  // ---------- KPIs ----------
  const total = rows.length;
  const avg = mean(rows.map((r) => r.overall));
  const prevAvg = mean(prevRows.map((r) => r.overall));
  const positiveCount = rows.filter((r) => r.overall >= 4).length;
  const negativeCount = rows.filter((r) => r.overall <= 2).length;
  const prevPositive = prevRows.length
    ? (prevRows.filter((r) => r.overall >= 4).length / prevRows.length) * 100
    : null;
  const prevNegative = prevRows.length
    ? (prevRows.filter((r) => r.overall <= 2).length / prevRows.length) * 100
    : null;
  const positivePct = total ? (positiveCount / total) * 100 : 0;
  const negativePct = total ? (negativeCount / total) * 100 : 0;

  const fromIso = startOfDay(range.from).toISOString();
  const toIso = endOfDay(range.to).toISOString();
  const newInRange = allBranches.filter(
    (b) => b.createdAt >= fromIso && b.createdAt <= toIso,
  ).length;

  // ---------- Trend / volume ----------
  const dayAgg = new Map<string, { sum: number; count: number; pos: number }>();
  for (const d of eachDay(range.from, range.to))
    dayAgg.set(d, { sum: 0, count: 0, pos: 0 });
  for (const row of rows) {
    const key = dateKey(row.created_at);
    const agg = dayAgg.get(key);
    if (!agg) continue;
    agg.sum += row.overall;
    agg.count += 1;
    if (row.overall >= 4) agg.pos += 1;
  }
  const trend: TrendPoint[] = [];
  const volume: { date: string; count: number }[] = [];
  for (const [date, agg] of dayAgg) {
    trend.push({
      date,
      avg: agg.count ? r2(agg.sum / agg.count) : null,
      count: agg.count,
      positive: agg.count ? Math.round((agg.pos / agg.count) * 100) : null,
    });
    volume.push({ date, count: agg.count });
  }

  // ---------- Distribution ----------
  const distribution = [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    count: rows.filter((r) => r.overall === rating).length,
  }));

  // ---------- Services ----------
  const services = SERVICE_KEYS.map((key) => ({
    key,
    avg: mean(rows.map((r) => r[key])),
  }));

  // ---------- Branch analytics ----------
  const visibleBranches = branchId
    ? allBranches.filter((b) => b.id === branchId)
    : allBranches;
  const byBranch = new Map<number, FeedbackRow[]>();
  for (const row of rows) {
    const list = byBranch.get(row.branch_id);
    if (list) list.push(row);
    else byBranch.set(row.branch_id, [row]);
  }
  const prevByBranch = new Map<number, FeedbackRow[]>();
  for (const row of prevRows) {
    const list = prevByBranch.get(row.branch_id);
    if (list) list.push(row);
    else prevByBranch.set(row.branch_id, [row]);
  }
  const sparkDays = eachDay(addDays(range.to, -13), range.to);

  const branches: BranchAnalytics[] = visibleBranches.map((b) => {
    const bRows = byBranch.get(b.id) ?? [];
    const bPrev = prevByBranch.get(b.id) ?? [];
    const bAvg = mean(bRows.map((r) => r.overall));
    const bPrevAvg = mean(bPrev.map((r) => r.overall));
    const bServices = {} as Record<ServiceKey, number | null>;
    for (const key of SERVICE_KEYS)
      bServices[key] = mean(bRows.map((r) => r[key]));

    const daySums = new Map<string, { sum: number; count: number }>();
    for (const row of bRows) {
      const k = dateKey(row.created_at);
      const cur = daySums.get(k) ?? { sum: 0, count: 0 };
      cur.sum += row.overall;
      cur.count += 1;
      daySums.set(k, cur);
    }
    const spark = sparkDays.map((d) => {
      const agg = daySums.get(d);
      return agg && agg.count ? r2(agg.sum / agg.count) : 0;
    });

    return {
      id: b.id,
      code: b.code,
      nameAr: b.nameAr,
      nameEn: b.nameEn,
      cityAr: b.cityAr,
      cityEn: b.cityEn,
      isActive: !!b.isActive,
      avg: bAvg,
      count: bRows.length,
      prevCount: bPrev.length,
      positive: bRows.length
        ? r1((bRows.filter((r) => r.overall >= 4).length / bRows.length) * 100)
        : null,
      negative: bRows.length
        ? r1((bRows.filter((r) => r.overall <= 2).length / bRows.length) * 100)
        : null,
      avgDelta: bAvg != null && bPrevAvg != null ? r2(bAvg - bPrevAvg) : null,
      services: bServices,
      spark,
    };
  });

  // ---------- Tags ----------
  const tagMap = new Map<string, { count: number; negative: number }>();
  for (const row of rows) {
    for (const tag of parseTags(row.tags)) {
      const cur = tagMap.get(tag) ?? { count: 0, negative: 0 };
      cur.count += 1;
      if (row.overall <= 2) cur.negative += 1;
      tagMap.set(tag, cur);
    }
  }
  const tags = [...tagMap.entries()]
    .map(([tag, v]) => ({ tag, count: v.count, negative: v.negative }))
    .sort((a, b) => b.count - a.count);

  // ---------- Monthly (last 6 months, independent of the selected range) ----------
  const nowParts = tzParts(new Date());
  const monthKeys: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(nowParts.y, nowParts.m - 1 - i, 1));
    monthKeys.push(
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
    );
  }
  const monthlyFromIso = startOfDay(monthKeys[0] + "-01").toISOString();
  const monthlyRows = await fetchRows(
    db,
    monthlyFromIso,
    endOfDay(today).toISOString(),
    branchId,
  );
  const monthly = monthKeys.map((m) => {
    const mRows = monthlyRows.filter(
      (r) => dateKey(r.created_at).slice(0, 7) === m,
    );
    return {
      month: m,
      avg:
        mean(mRows.map((r) => r.overall)) != null
          ? r2(mean(mRows.map((r) => r.overall)) as number)
          : null,
      count: mRows.length,
      positive: mRows.length
        ? Math.round(
            (mRows.filter((r) => r.overall >= 4).length / mRows.length) * 100,
          )
        : null,
    };
  });

  // ---------- Weekday & time slots ----------
  const wdAgg = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));
  const slotAgg: Record<"morning" | "afternoon" | "evening", number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
  };
  const heatAgg = new Map<string, number>();
  for (const row of rows) {
    const key = dateKey(row.created_at);
    const wd = new Date(key + "T12:00:00Z").getUTCDay();
    wdAgg[wd].sum += row.overall;
    wdAgg[wd].count += 1;
    const slot = slotOfHour(tzParts(new Date(row.created_at)).h);
    slotAgg[slot] += 1;
    const hk = `${wd}:${slot}`;
    heatAgg.set(hk, (heatAgg.get(hk) ?? 0) + 1);
  }
  const weekday = wdAgg.map((a, i) => ({
    weekday: i,
    count: a.count,
    avg: a.count ? r2(a.sum / a.count) : null,
  }));
  const timeSlots = (["morning", "afternoon", "evening"] as const).map(
    (slot) => ({ slot, count: slotAgg[slot] }),
  );
  const weekHeatmap: AnalyticsData["weekHeatmap"] = [];
  for (let wd = 0; wd < 7; wd++) {
    for (const slot of ["morning", "afternoon", "evening"] as const) {
      weekHeatmap.push({
        weekday: wd,
        slot,
        count: heatAgg.get(`${wd}:${slot}`) ?? 0,
      });
    }
  }

  return {
    range: { ...range, value: range.value },
    kpis: {
      total: {
        value: total,
        prev: prevRows.length,
        delta: deltaPct(total, prevRows.length),
      },
      avg: {
        value: avg != null ? r2(avg) : 0,
        prev: prevAvg != null ? r2(prevAvg) : 0,
        delta: avg != null && prevAvg != null ? r2(avg - prevAvg) : null,
      },
      positive: {
        value: r1(positivePct),
        prev: prevPositive != null ? r1(prevPositive) : 0,
        delta: prevPositive != null ? r1(positivePct - prevPositive) : null,
      },
      negative: {
        value: r1(negativePct),
        prev: prevNegative != null ? r1(prevNegative) : 0,
        delta: prevNegative != null ? r1(negativePct - prevNegative) : null,
      },
      today: {
        value: todayRows.length,
        prev: yesterdayRows.length,
        delta: deltaPct(todayRows.length, yesterdayRows.length),
      },
      activeBranches: {
        value: allBranches.filter((b) => b.isActive).length,
        total: allBranches.length,
        newInRange,
      },
    },
    trend,
    volume,
    distribution,
    services,
    branches,
    tags,
    monthly,
    weekday,
    timeSlots,
    weekHeatmap,
  };
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const DEFAULT_SETTINGS: KioskSettings = {
  inactivitySeconds: 45,
  thankYouSeconds: 8,
};

export async function getKioskSettings(db?: Client): Promise<KioskSettings> {
  const client = db ?? (await getDb());
  const rows = await queryAll<{ key: string; value: string }>(
    client,
    "SELECT key, value FROM settings",
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const clampNum = (
    v: string | undefined,
    fallback: number,
    lo: number,
    hi: number,
  ) => {
    const n = Number(v);
    return Number.isFinite(n)
      ? Math.min(hi, Math.max(lo, Math.round(n)))
      : fallback;
  };
  return {
    inactivitySeconds: clampNum(
      map.get("kiosk_inactivity_seconds"),
      DEFAULT_SETTINGS.inactivitySeconds,
      15,
      180,
    ),
    thankYouSeconds: clampNum(
      map.get("kiosk_thankyou_seconds"),
      DEFAULT_SETTINGS.thankYouSeconds,
      4,
      20,
    ),
  };
}

export async function saveKioskSettings(
  db: Client,
  settings: KioskSettings,
): Promise<void> {
  const sql =
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value";
  await db.batch(
    [
      {
        sql,
        args: ["kiosk_inactivity_seconds", String(settings.inactivitySeconds)],
      },
      {
        sql,
        args: ["kiosk_thankyou_seconds", String(settings.thankYouSeconds)],
      },
    ],
    "write",
  );
}

// ---------------------------------------------------------------------------
// Public stats (login screen)
// ---------------------------------------------------------------------------

export async function getPublicStats(db?: Client): Promise<{
  total: number;
  avg: number;
  activeBranches: number;
}> {
  const client = db ?? (await getDb());
  const [row, b] = await Promise.all([
    queryOne<{ total: number; avg: number | null }>(
      client,
      "SELECT COUNT(*) AS total, AVG(overall) AS avg FROM feedback",
    ),
    queryOne<{ c: number }>(
      client,
      "SELECT COUNT(*) AS c FROM branches WHERE is_active = 1",
    ),
  ]);
  return {
    total: row?.total ?? 0,
    avg: row?.avg ? r2(row.avg) : 0,
    activeBranches: b?.c ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Report summary
// ---------------------------------------------------------------------------

export async function computeReportSummary(
  db: Client,
  opts: { from: string; to: string; branchId?: number | null },
): Promise<ReportSummary> {
  const range = resolveRange("custom", opts.from, opts.to);
  const branchId = opts.branchId && opts.branchId > 0 ? opts.branchId : null;
  const fromIso = startOfDay(range.from).toISOString();
  const toIso = endOfDay(range.to).toISOString();

  const rows = await fetchRows(db, fromIso, toIso, branchId);
  const branchRows = await queryOne<{
    id: number;
    code: string;
    nameAr: string;
    nameEn: string;
  }>(
    db,
      "SELECT id, code, name_ar AS nameAr, name_en AS nameEn FROM branches WHERE id = ?",
    [branchId],
  );
  const total = rows.length;
  const avg = mean(rows.map((r) => r.overall));

  // previous period (same length, immediately before `from`)
  const prevTo = addDays(range.from, -1);
  const prevFrom = addDays(prevTo, -(range.days - 1));
  const prevRows = await fetchRows(
    db,
    startOfDay(prevFrom).toISOString(),
    endOfDay(prevTo).toISOString(),
    branchId,
  );

  const distribution = [5, 4, 3, 2, 1].map((rating) => {
    const count = rows.filter((r) => r.overall === rating).length;
    return { rating, count, pct: total ? r1((count / total) * 100) : 0 };
  });

  const services = SERVICE_KEYS.map((key) => ({
    key,
    avg: mean(rows.map((r) => r[key])),
  }));

  // Branches: all branches when no filter, otherwise only the selected branch
  const branchList = await queryAll<{
    id: number;
    code: string;
    nameAr: string;
    nameEn: string;
  }>(
    db,
    branchId
      ? "SELECT id, code, name_ar AS nameAr, name_en AS nameEn FROM branches WHERE id = ?"
      : "SELECT id, code, name_ar AS nameAr, name_en AS nameEn FROM branches ORDER BY id ASC",
    branchId ? [branchId] : [],
  );

  const branches = branchList
    .map((b) => {
      const bRows = rows.filter((r) => r.branch_id === b.id);
      return {
        id: b.id,
        code: b.code,
        nameAr: b.nameAr,
        nameEn: b.nameEn,
        count: bRows.length,
        avg: mean(bRows.map((r) => r.overall)),
        positive: bRows.length
          ? r1(
              (bRows.filter((r) => r.overall >= 4).length / bRows.length) * 100,
            )
          : null,
        negative: bRows.length
          ? r1(
              (bRows.filter((r) => r.overall <= 2).length / bRows.length) * 100,
            )
          : null,
      };
    })
    .filter((b) => (branchId ? true : b.count > 0))
    .sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0));

  const tagMap = new Map<string, number>();
  for (const row of rows) {
    for (const tag of parseTags(row.tags))
      tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
  }
  const tags = [...tagMap.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  const branchJoin = await queryAll<{
    id: number;
    nameAr: string;
    nameEn: string;
    code: string;
  }>(
    db,
      "SELECT id, name_ar AS nameAr, name_en AS nameEn, code FROM branches",
  );
  const branchMap = new Map(branchJoin.map((b) => [b.id, b]));

  const commentRows = rows
    .filter((r) => r.comment && r.comment.trim().length > 0)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 8)
    .map((r) => {
      const b = branchMap.get(r.branch_id);
      return {
        id: r.id,
        branchId: r.branch_id,
        branchNameAr: b?.nameAr ?? "",
        branchNameEn: b?.nameEn ?? "",
        branchCode: b?.code ?? "",
        overall: r.overall,
        speed: r.speed,
        staff: r.staff,
        availability: r.availability,
        cleanliness: r.cleanliness,
        comment: r.comment,
        tags: parseTags(r.tags),
        status: r.status as ReportSummary["comments"][number]["status"],
        customerName: r.customer_name ?? null,
        customerPhone: r.customer_phone ?? null,
        actionTaken: r.action_taken ?? null,
        actionAt: r.action_at ?? null,
        actionBy: r.action_by ?? null,
        createdAt: r.created_at,
      };
    });

  return {
    range: { from: range.from, to: range.to, days: range.days },
    branch: branchRows
      ? {
          id: branchRows.id,
          nameAr: branchRows.nameAr,
          nameEn: branchRows.nameEn,
          code: branchRows.code,
        }
      : null,
    totals: {
      total,
      avg: avg != null ? r2(avg) : null,
      positive: total
        ? r1((rows.filter((r) => r.overall >= 4).length / total) * 100)
        : 0,
      negative: total
        ? r1((rows.filter((r) => r.overall <= 2).length / total) * 100)
        : 0,
      neutral: total
        ? r1((rows.filter((r) => r.overall === 3).length / total) * 100)
        : 0,
      prevTotal: prevRows.length,
      prevAvg:
        mean(prevRows.map((r) => r.overall)) != null
          ? r2(mean(prevRows.map((r) => r.overall)) as number)
          : null,
    },
    distribution,
    services,
    branches,
    tags,
    comments: commentRows,
    generatedAt: new Date().toISOString(),
  };
}

export type { FeedbackRow as AnalyticsFeedbackRow, TagKey, ResolvedRange };
