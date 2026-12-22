import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { ApiError, errorResponse, intParam, parseBody, requireUser } from '@/lib/api';
import { TAG_KEYS } from '@/lib/types';
import {
  FeedbackValidationError,
  createFeedback,
  getAttentionFeed,
  listFeedback,
} from '@/lib/feedback-service';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await requireUser();
    const db = await getDb();
    const sp = new URL(req.url).searchParams;

    if (sp.get('attention') === '1' && sp.get('mode') === 'feed') {
      const limit = Math.min(20, Math.max(1, intParam(sp.get('limit')) ?? 6));
      return NextResponse.json({ items: await getAttentionFeed(db, limit) });
    }

    const bandRaw = sp.get('band');
    const band = bandRaw === 'positive' || bandRaw === 'neutral' || bandRaw === 'negative' ? bandRaw : null;
    const sortRaw = sp.get('sort');
    const sort = sortRaw === 'oldest' || sortRaw === 'lowest' || sortRaw === 'highest' ? sortRaw : 'newest';

    const data = await listFeedback(db, {
      search: sp.get('search'),
      branchId: intParam(sp.get('branchId')),
      rating: intParam(sp.get('rating')),
      maxRating: intParam(sp.get('maxRating')),
      band,
      status: sp.get('status'),
      tag: sp.get('tag'),
      range: sp.get('range'),
      from: sp.get('from'),
      to: sp.get('to'),
      sort,
      page: intParam(sp.get('page')),
      pageSize: intParam(sp.get('pageSize')),
      attention: sp.get('attention') === '1',
    });
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}

const rating = z.number().int().min(1).max(5);

const createSchema = z.object({
  branchId: z.number().int().positive(),
  overall: rating,
  speed: rating,
  staff: rating,
  availability: rating,
  cleanliness: rating,
  comment: z.string().max(400).optional().nullable(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  customerName: z.string().max(80).optional().nullable(),
  customerPhone: z.string().max(30).optional().nullable(),
  sessionToken: z.string().min(8).max(80).regex(/^[a-zA-Z0-9_-]+$/),
});

/** Public endpoint used by the kiosk. Collects no personal information. */
export async function POST(req: Request) {
  try {
    const body = await parseBody(req, createSchema);
    const db = await getDb();
    try {
      const { item, duplicate } = await createFeedback(db, {
        branchId: body.branchId,
        overall: body.overall,
        speed: body.speed,
        staff: body.staff,
        availability: body.availability,
        cleanliness: body.cleanliness,
        comment: body.comment,
        tags: body.tags as string[] | undefined,
        customerName: body.customerName,
        customerPhone: body.customerPhone,
        sessionToken: body.sessionToken,
      });
      return NextResponse.json({ id: item.id, duplicate }, { status: duplicate ? 200 : 201 });
    } catch (err) {
      if (err instanceof FeedbackValidationError) {
        throw new ApiError(400, err.message);
      }
      throw err;
    }
  } catch (err) {
    return errorResponse(err);
  }
}
