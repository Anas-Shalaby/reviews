import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { errorResponse, parseBody, requireUser } from '@/lib/api';
import { getKioskSettings, saveKioskSettings } from '@/lib/analytics';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireUser();
    return NextResponse.json({ settings: getKioskSettings(getDb()) });
  } catch (err) {
    return errorResponse(err);
  }
}

const schema = z.object({
  inactivitySeconds: z.number().int().min(15).max(180),
  thankYouSeconds: z.number().int().min(4).max(20),
});

export async function PATCH(req: Request) {
  try {
    await requireUser(['admin', 'manager']);
    const body = await parseBody(req, schema);
    const db = getDb();
    saveKioskSettings(db, body);
    return NextResponse.json({ settings: getKioskSettings(db) });
  } catch (err) {
    return errorResponse(err);
  }
}
