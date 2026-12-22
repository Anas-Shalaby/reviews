import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { ApiError, errorResponse, parseBody, requireUser } from '@/lib/api';
import { getFeedbackById } from '@/lib/feedback-service';
import { STATUSES } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    await requireUser();
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'invalid_id');
    const item = getFeedbackById(getDb(), id);
    if (!item) throw new ApiError(404, 'not_found');
    return NextResponse.json({ item });
  } catch (err) {
    return errorResponse(err);
  }
}

const patchSchema = z
  .object({
    status: z.enum(STATUSES as [string, ...string[]]).optional(),
    /** Free-text action taken by the team for this feedback (not a fixed list). */
    actionTaken: z.string().max(1000).nullable().optional(),
  })
  .refine((d) => d.status !== undefined || d.actionTaken !== undefined, { message: 'no_changes' });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(['admin', 'manager']);
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'invalid_id');
    const body = await parseBody(req, patchSchema);

    const db = getDb();
    const existing = db.prepare('SELECT id FROM feedback WHERE id = ?').get(id);
    if (!existing) throw new ApiError(404, 'not_found');

    if (body.status !== undefined) {
      db.prepare('UPDATE feedback SET status = ? WHERE id = ?').run(body.status, id);
    }
    if (body.actionTaken !== undefined) {
      const text = body.actionTaken?.trim() ? body.actionTaken.trim().slice(0, 1000) : null;
      db.prepare('UPDATE feedback SET action_taken = ?, action_at = ?, action_by = ? WHERE id = ?').run(
        text,
        text ? new Date().toISOString() : null,
        text ? user.name : null,
        id,
      );
    }
    return NextResponse.json({ item: getFeedbackById(db, id) });
  } catch (err) {
    return errorResponse(err);
  }
}
