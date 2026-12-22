import type { Client, Transaction } from "@libsql/client";
import { queryAll, queryOne } from "./db";
import {
  addDays,
  dateKey,
  endOfDay,
  resolveRange,
  startOfDay,
  todayKey,
} from "./dates";
import { parseTags } from "./analytics";
import { STATUSES, TAG_KEYS } from "./types";
import type {
  FeedbackItem,
  FeedbackListResponse,
  FeedbackStatus,
  TagKey,
} from "./types";
export const runtime = "nodejs";
const SORTS: Record<string, string> = {
  newest: "f.created_at DESC, f.id DESC",
  oldest: "f.created_at ASC, f.id ASC",
  lowest: "f.overall ASC, f.created_at DESC",
  highest: "f.overall DESC, f.created_at DESC",
};

export interface ListFeedbackParams {
  search?: string | null;
  branchId?: number | null;
  rating?: number | null;
  band?: "positive" | "neutral" | "negative" | null;
  status?: string | null;
  tag?: string | null;
  range?: string | null;
  from?: string | null;
  to?: string | null;
  sort?: string | null;
  page?: number | null;
  pageSize?: number | null;
  attention?: boolean;
  maxRating?: number | null;
}

interface JoinedRow {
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
  customer_name: string | null;
  customer_phone: string | null;
  action_taken: string | null;
  action_at: string | null;
  action_by: string | null;
  created_at: string;
  branchNameAr: string;
  branchNameEn: string;
  branchCode: string;
}

const SELECT_BASE = `
  SELECT f.id, f.branch_id, f.overall, f.speed, f.staff, f.availability, f.cleanliness, f.comment, f.tags, f.status,
         f.customer_name, f.customer_phone, f.action_taken, f.action_at, f.action_by, f.created_at,
         b.name_ar AS branchNameAr, b.name_en AS branchNameEn, b.code AS branchCode
  FROM feedback f JOIN branches b ON b.id = f.branch_id
`;

export function mapFeedbackRow(r: JoinedRow): FeedbackItem {
  return {
    id: r.id,
    branchId: r.branch_id,
    branchNameAr: r.branchNameAr,
    branchNameEn: r.branchNameEn,
    branchCode: r.branchCode,
    overall: r.overall,
    speed: r.speed,
    staff: r.staff,
    availability: r.availability,
    cleanliness: r.cleanliness,
    comment: r.comment,
    tags: parseTags(r.tags),
    status: r.status as FeedbackStatus,
    customerName: r.customer_name ?? null,
    customerPhone: r.customer_phone ?? null,
    actionTaken: r.action_taken ?? null,
    actionAt: r.action_at ?? null,
    actionBy: r.action_by ?? null,
    createdAt: r.created_at,
  };
}

export async function listFeedback(
  db: Client,
  params: ListFeedbackParams,
): Promise<FeedbackListResponse> {
  const where: string[] = [];
  const args: unknown[] = [];

  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim().replace(/[%_]/g, (m) => "\\" + m)}%`;
    where.push(
      "(f.comment LIKE ? ESCAPE '\\' OR b.name_ar LIKE ? ESCAPE '\\' OR b.name_en LIKE ? ESCAPE '\\' OR b.code LIKE ? ESCAPE '\\' OR f.customer_name LIKE ? ESCAPE '\\' OR f.customer_phone LIKE ? ESCAPE '\\')",
    );
    args.push(q, q, q, q, q, q);
  }
  if (params.branchId && params.branchId > 0) {
    where.push("f.branch_id = ?");
    args.push(params.branchId);
  }
  if (params.rating && params.rating >= 1 && params.rating <= 5) {
    where.push("f.overall = ?");
    args.push(params.rating);
  }
  if (params.maxRating && params.maxRating >= 1 && params.maxRating <= 5) {
    where.push("f.overall <= ?");
    args.push(params.maxRating);
  }
  if (params.band === "positive") where.push("f.overall >= 4");
  else if (params.band === "negative") where.push("f.overall <= 2");
  else if (params.band === "neutral") where.push("f.overall = 3");

  if (params.tag && (TAG_KEYS as readonly string[]).includes(params.tag)) {
    where.push("f.tags LIKE ? ESCAPE '\\'");
    args.push(`%"${params.tag}"%`);
  }

  // Date filtering — 'all' or empty means no date restriction
  const hasRange = params.range && params.range !== "all";
  if (hasRange) {
    const r = resolveRange(params.range, params.from, params.to);
    where.push("f.created_at >= ? AND f.created_at <= ?");
    args.push(startOfDay(r.from).toISOString(), endOfDay(r.to).toISOString());
  } else if (params.from || params.to) {
    const r = resolveRange("custom", params.from, params.to);
    where.push("f.created_at >= ? AND f.created_at <= ?");
    args.push(startOfDay(r.from).toISOString(), endOfDay(r.to).toISOString());
  }

  if (params.attention) {
    where.push("(f.status = 'flagged' OR f.overall <= 2)");
  }

  // The status filter is applied after computing status counts so tabs keep their totals
  const baseWhere = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const summaryRows = await queryAll<{ overall: number; status: string }>(
    db,
      `SELECT f.overall AS overall, f.status AS status FROM feedback f JOIN branches b ON b.id = f.branch_id ${baseWhere}`,
    args as (string | number | null)[],
  );

  const statusCounts = STATUSES.reduce(
    (acc, s) => ({ ...acc, [s]: 0 }),
    {} as Record<FeedbackStatus, number>,
  );
  let sum = 0;
  let positive = 0;
  let negative = 0;
  for (const row of summaryRows) {
    sum += row.overall;
    if (row.overall >= 4) positive += 1;
    if (row.overall <= 2) negative += 1;
    if (row.status in statusCounts)
      statusCounts[row.status as FeedbackStatus] += 1;
  }

  const finalWhere = [...where];
  const finalArgs = [...args];
  if (params.status && (STATUSES as string[]).includes(params.status)) {
    finalWhere.push("f.status = ?");
    finalArgs.push(params.status);
  }
  const whereSql = finalWhere.length ? `WHERE ${finalWhere.join(" AND ")}` : "";
  const totalFiltered = params.status
    ? ((statusCounts as Record<string, number>)[params.status] ?? 0)
    : summaryRows.length;

  const pageSize = Math.min(50, Math.max(5, params.pageSize ?? 10));
  // attention feed mode returns a simple first page
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const page = Math.min(totalPages, Math.max(1, params.page ?? 1));
  const order = SORTS[params.sort ?? "newest"] ?? SORTS.newest;

  const items = (
    await queryAll<JoinedRow>(
      db,
      `${SELECT_BASE} ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`,
      [...finalArgs, pageSize, (page - 1) * pageSize] as (
        | string
        | number
        | null
      )[],
    )
  ).map(mapFeedbackRow);

  return {
    items,
    total: totalFiltered,
    page,
    pageSize,
    totalPages,
    summary: {
      total: summaryRows.length,
      avg: summaryRows.length
        ? Math.round((sum / summaryRows.length) * 100) / 100
        : null,
      positive,
      negative,
    },
    statusCounts,
  };
}

export async function getAttentionFeed(
  db: Client,
  limit = 6,
): Promise<FeedbackItem[]> {
  const rows = await queryAll<JoinedRow>(
    db,
      `${SELECT_BASE} WHERE (f.status = 'flagged' OR f.overall <= 2) ORDER BY f.created_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map(mapFeedbackRow);
}

export async function getFeedbackById(
  db: Client | Transaction,
  id: number,
): Promise<FeedbackItem | null> {
  const row = await queryOne<JoinedRow>(
    db,
    `${SELECT_BASE} WHERE f.id = ?`,
    [id],
  );
  return row ? mapFeedbackRow(row) : null;
}

export interface CreateFeedbackInput {
  branchId: number;
  overall: number;
  speed: number;
  staff: number;
  availability: number;
  cleanliness: number;
  comment?: string | null;
  tags?: string[];
  customerName?: string | null;
  customerPhone?: string | null;
  sessionToken: string;
}

export async function createFeedback(
  db: Client,
  input: CreateFeedbackInput,
): Promise<{ item: FeedbackItem; duplicate: boolean }> {
  const transaction = await db.transaction("write");
  try {
    const existing = await queryOne<{ id: number }>(
      transaction,
      "SELECT id FROM feedback WHERE session_token = ?",
      [input.sessionToken],
    );
    if (existing) {
      const item = await getFeedbackById(transaction, existing.id);
      if (item) {
        await transaction.commit();
        return { item, duplicate: true };
      }
    }

    const branch = await queryOne<{ id: number; isActive: number }>(
      transaction,
      "SELECT id, is_active AS isActive FROM branches WHERE id = ?",
      [input.branchId],
    );
    if (!branch) throw new FeedbackValidationError("branch_not_found");
    if (!branch.isActive) throw new FeedbackValidationError("branch_inactive");

  const cleanTags = (input.tags ?? []).filter(
    (t, i, arr) =>
      (TAG_KEYS as readonly string[]).includes(t) && arr.indexOf(t) === i,
  );
  const comment = input.comment?.trim()
    ? input.comment.trim().slice(0, 400)
    : null;
  const customerName = input.customerName?.trim()
    ? input.customerName.trim().slice(0, 80)
    : null;
  const customerPhone = input.customerPhone?.trim()
    ? input.customerPhone.trim().slice(0, 30)
    : null;

  // Only keep tags when there is a comment (topics are derived from customer notes)
  const tags = comment ? cleanTags : [];

    const info = await transaction.execute({
      sql:
      `INSERT INTO feedback (branch_id, overall, speed, staff, availability, cleanliness, comment, tags, status, source, session_token, customer_name, customer_phone, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', 'kiosk', ?, ?, ?, ?)`,
      args: [
        input.branchId,
        input.overall,
        input.speed,
        input.staff,
        input.availability,
        input.cleanliness,
        comment,
        JSON.stringify(tags),
        input.sessionToken,
        customerName,
        customerPhone,
        new Date().toISOString(),
      ],
    });

    const item = await getFeedbackById(
      transaction,
      Number(info.lastInsertRowid),
    );
    if (!item) throw new Error("Failed to load created feedback");
    await transaction.commit();
    return { item, duplicate: false };
  } finally {
    transaction.close();
  }
}

export class FeedbackValidationError extends Error {}

export async function getPublicBranches(
  db: Client,
): Promise<{ id: number; code: string; nameAr: string; nameEn: string }[]> {
  return queryAll(
    db,
      "SELECT id, code, name_ar AS nameAr, name_en AS nameEn FROM branches WHERE is_active = 1 ORDER BY id ASC",
  );
}

// ---------------------------------------------------------------------------
// Branch statistics for the branches page
// ---------------------------------------------------------------------------

export interface BranchWithStats {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  totalCount: number;
  avg: number | null;
  positive: number | null;
  last30Count: number;
  last30Avg: number | null;
  todayCount: number;
  spark: number[];
}

export async function listBranchesWithStats(
  db: Client,
): Promise<BranchWithStats[]> {
  const branches = await queryAll<Record<string, unknown>>(
    db,
    "SELECT * FROM branches ORDER BY id ASC",
  );
  const agg = await queryAll<{
    branchId: number;
    count: number;
    avg: number;
    positive: number;
  }>(
    db,
      `SELECT branch_id AS branchId, COUNT(*) AS count, AVG(overall) AS avg,
              SUM(CASE WHEN overall >= 4 THEN 1 ELSE 0 END) AS positive
       FROM feedback GROUP BY branch_id`,
  );
  const aggMap = new Map(agg.map((a) => [a.branchId, a]));

  const today = todayKey();
  const d30 = addDays(today, -29);
  const d13 = addDays(today, -13);
  const recent = await queryAll<{
    branchId: number;
    overall: number;
    createdAt: string;
  }>(
    db,
      "SELECT branch_id AS branchId, overall, created_at AS createdAt FROM feedback WHERE created_at >= ? ORDER BY created_at ASC",
    [startOfDay(d13).toISOString()],
  );

  const recentMap = new Map<
    number,
    { branchId: number; overall: number; createdAt: string }[]
  >();
  for (const r of recent) {
    const list = recentMap.get(r.branchId);
    if (list) list.push(r);
    else recentMap.set(r.branchId, [r]);
  }

  const sparkDays: string[] = [];
  for (let i = 13; i >= 0; i--) sparkDays.push(addDays(today, -i));

  return branches.map((b) => {
    const id = b.id as number;
    const a = aggMap.get(id);
    const rows = recentMap.get(id) ?? [];
    const last30 = rows.filter((r) => dateKey(r.createdAt) >= d30);
    const last30Avg = last30.length
      ? Math.round(
          (last30.reduce((s, r) => s + r.overall, 0) / last30.length) * 100,
        ) / 100
      : null;
    const todayCount = rows.filter(
      (r) => dateKey(r.createdAt) === today,
    ).length;
    const spark = sparkDays.map((d) => {
      const dayRows = rows.filter((r) => dateKey(r.createdAt) === d);
      return dayRows.length
        ? Math.round(
            (dayRows.reduce((s, r) => s + r.overall, 0) / dayRows.length) * 100,
          ) / 100
        : 0;
    });
    return {
      id,
      code: b.code as string,
      nameAr: b.name_ar as string,
      nameEn: b.name_en as string,
      cityAr: (b.city_ar as string) ?? "",
      cityEn: (b.city_en as string) ?? "",
      addressAr: (b.address_ar as string) ?? "",
      addressEn: (b.address_en as string) ?? "",
      phone: (b.phone as string) ?? "",
      isActive: !!b.is_active,
      createdAt: b.created_at as string,
      updatedAt: b.updated_at as string,
      totalCount: a?.count ?? 0,
      avg: a?.avg != null ? Math.round(a.avg * 100) / 100 : null,
      positive:
        a && a.count ? Math.round((a.positive / a.count) * 1000) / 10 : null,
      last30Count: last30.length,
      last30Avg,
      todayCount,
      spark,
    };
  });
}
