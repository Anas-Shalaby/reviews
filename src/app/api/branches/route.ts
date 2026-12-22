import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, queryOne } from '@/lib/db';
import { ApiError, errorResponse, parseBody, requireUser } from '@/lib/api';
import { BRANCH_CODE_RE, PHONE_RE } from '@/lib/branches-service';
import { listBranchesWithStats } from '@/lib/feedback-service';

export const dynamic = 'force-dynamic';

const createSchema = z.object({
  code: z.string().trim().transform((v) => v.toUpperCase()).refine((v) => BRANCH_CODE_RE.test(v), 'invalid_code'),
  nameAr: z.string().trim().min(2, 'required').max(80),
  nameEn: z.string().trim().min(2, 'required').max(80),
  cityAr: z.string().trim().max(60).optional().default(''),
  cityEn: z.string().trim().max(60).optional().default(''),
  addressAr: z.string().trim().max(160).optional().default(''),
  addressEn: z.string().trim().max(160).optional().default(''),
  phone: z.union([z.literal(''), z.string().trim().regex(PHONE_RE, 'invalid_phone')]).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export async function GET() {
  try {
    await requireUser();
    const db = await getDb();
    return NextResponse.json({ branches: await listBranchesWithStats(db) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireUser(['admin', 'manager']);
    const body = await parseBody(req, createSchema);
    const db = await getDb();

    const existing = await queryOne(db, 'SELECT id FROM branches WHERE code = ?', [body.code]);
    if (existing) throw new ApiError(409, 'code_exists', undefined, { code: 'code_exists' });

    const now = new Date().toISOString();
    const info = await db.execute({
      sql:
        `INSERT INTO branches (code, name_ar, name_en, city_ar, city_en, address_ar, address_en, phone, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        body.code,
        body.nameAr,
        body.nameEn,
        body.cityAr ?? '',
        body.cityEn ?? '',
        body.addressAr ?? '',
        body.addressEn ?? '',
        body.phone ?? '',
        body.isActive ? 1 : 0,
        now,
        now,
      ],
    });

    const id = Number(info.lastInsertRowid);
    const branch = (await listBranchesWithStats(db)).find((b) => b.id === id);
    return NextResponse.json({ branch }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
