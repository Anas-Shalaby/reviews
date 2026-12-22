import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { errorResponse, parseBody, requireUser } from '@/lib/api';
import { getKioskSettings, saveKioskSettings } from '@/lib/analytics';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireUser();
    const db = await getDb();
    return NextResponse.json({ settings: await getKioskSettings(db) });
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
    const db = await getDb();
    await saveKioskSettings(db, body);
    return NextResponse.json({ settings: await getKioskSettings(db) });
  } catch (err) {
    return errorResponse(err);
  }
}
