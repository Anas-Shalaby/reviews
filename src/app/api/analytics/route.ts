import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { errorResponse, intParam, requireUser } from '@/lib/api';
import { computeAnalytics } from '@/lib/analytics';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await requireUser();
    const db = await getDb();
    const sp = new URL(req.url).searchParams;
    const data = await computeAnalytics(db, {
      range: sp.get('range'),
      from: sp.get('from'),
      to: sp.get('to'),
      branchId: intParam(sp.get('branchId')),
    });
    const res = NextResponse.json(data);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}
