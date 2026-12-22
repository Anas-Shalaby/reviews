import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, queryOne } from '@/lib/db';
import { ApiError, errorResponse, parseBody, requireUser } from '@/lib/api';
import { BRANCH_CODE_RE, PHONE_RE, getBranchById } from '@/lib/branches-service';
import { listBranchesWithStats } from '@/lib/feedback-service';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  code: z.string().trim().transform((v) => v.toUpperCase()).refine((v) => BRANCH_CODE_RE.test(v), 'invalid_code').optional(),
  nameAr: z.string().trim().min(2, 'required').max(80).optional(),
  nameEn: z.string().trim().min(2, 'required').max(80).optional(),
  cityAr: z.string().trim().max(60).optional(),
  cityEn: z.string().trim().max(60).optional(),
  addressAr: z.string().trim().max(160).optional(),
  addressEn: z.string().trim().max(160).optional(),
  phone: z.union([z.literal(''), z.string().trim().regex(PHONE_RE, 'invalid_phone')]).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    await requireUser(['admin', 'manager']);
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'invalid_id');
    const body = await parseBody(req, patchSchema);
    const db = await getDb();
    const current = await getBranchById(db, id);
    if (!current) throw new ApiError(404, 'not_found');

    if (body.code && body.code !== current.code) {
      const dup = await queryOne(db, 'SELECT id FROM branches WHERE code = ? AND id != ?', [body.code, id]);
      if (dup) throw new ApiError(409, 'code_exists', undefined, { code: 'code_exists' });
    }

    const next = {
      code: body.code ?? current.code,
      nameAr: body.nameAr ?? current.nameAr,
      nameEn: body.nameEn ?? current.nameEn,
      cityAr: body.cityAr ?? current.cityAr,
      cityEn: body.cityEn ?? current.cityEn,
      addressAr: body.addressAr ?? current.addressAr,
      addressEn: body.addressEn ?? current.addressEn,
      phone: body.phone ?? current.phone,
      isActive: body.isActive ?? current.isActive,
    };

    await db.execute({
      sql: `UPDATE branches SET code = ?, name_ar = ?, name_en = ?, city_ar = ?, city_en = ?, address_ar = ?, address_en = ?, phone = ?, is_active = ?, updated_at = ? WHERE id = ?`,
      args: [
        next.code,
        next.nameAr,
        next.nameEn,
        next.cityAr,
        next.cityEn,
        next.addressAr,
        next.addressEn,
        next.phone,
        next.isActive ? 1 : 0,
        new Date().toISOString(),
        id,
      ],
    });

    const branch = (await listBranchesWithStats(db)).find((b) => b.id === id);
    return NextResponse.json({ branch });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    await requireUser(['admin']);
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'invalid_id');
    const db = await getDb();
    const current = await getBranchById(db, id);
    if (!current) throw new ApiError(404, 'not_found');

    const result = await queryOne<{ c: number }>(
      db,
      'SELECT COUNT(*) AS c FROM feedback WHERE branch_id = ?',
      [id],
    );
    if ((result?.c ?? 0) > 0) {
      throw new ApiError(409, 'has_feedback', undefined, { count: String(result?.c) });
    }
    await db.execute({ sql: 'DELETE FROM branches WHERE id = ?', args: [id] });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
