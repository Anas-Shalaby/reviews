import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getKioskSettings } from '@/lib/analytics';
import { getPublicBranches } from '@/lib/feedback-service';

export const dynamic = 'force-dynamic';

/** Public configuration for the customer kiosk (no personal or administrative data). */
export async function GET() {
  const db = await getDb();
  const res = NextResponse.json({
    branches: await getPublicBranches(db),
    settings: await getKioskSettings(db),
  });
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
