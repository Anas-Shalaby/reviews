import { NextResponse } from 'next/server';
import { getDb, queryAll } from '@/lib/db';
import { errorResponse, intParam, requireUser } from '@/lib/api';
import { computeReportSummary } from '@/lib/analytics';
import { endOfDay, resolveRange, startOfDay } from '@/lib/dates';
import { mapFeedbackRow } from '@/lib/feedback-service';
import type { ReportSummary } from '@/lib/types';

export const dynamic = 'force-dynamic';

type FeedbackRowParam = Parameters<typeof mapFeedbackRow>[0];

export async function GET(req: Request) {
  try {
    await requireUser();
    const sp = new URL(req.url).searchParams;
    const range = resolveRange('custom', sp.get('from'), sp.get('to'));
    const branchId = intParam(sp.get('branchId'));
    const db = await getDb();
    const summary = await computeReportSummary(db, {
      from: range.from,
      to: range.to,
      branchId,
    });

    let payload: ReportSummary = summary;
    if (sp.get('type') === 'detailed') {
      const where = ['f.created_at >= ?', 'f.created_at <= ?'];
      const args: (string | number)[] = [startOfDay(range.from).toISOString(), endOfDay(range.to).toISOString()];
      if (branchId && branchId > 0) {
        where.push('f.branch_id = ?');
        args.push(branchId);
      }
      const rows = await queryAll<FeedbackRowParam>(
        db,
          `SELECT f.id, f.branch_id, f.overall, f.speed, f.staff, f.availability, f.cleanliness, f.comment, f.tags, f.status, f.created_at,
                  b.name_ar AS branchNameAr, b.name_en AS branchNameEn, b.code AS branchCode
           FROM feedback f JOIN branches b ON b.id = f.branch_id
           WHERE ${where.join(' AND ')}
           ORDER BY f.created_at DESC, f.id DESC
           LIMIT 200`,
        args,
      );
      payload = { ...summary, records: rows.map(mapFeedbackRow) };
    }

    return NextResponse.json(payload);
  } catch (err) {
    return errorResponse(err);
  }
}
