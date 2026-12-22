import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SESSION_COOKIE } from '@/lib/auth';
import { ApiError, errorResponse, parseBody, requireUser } from '@/lib/api';
import { getDb, queryOne } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/password';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(120).optional(),
  currentPassword: z.string().max(100).optional(),
  newPassword: z.string().min(8).max(100).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const me = await requireUser();
    const body = await parseBody(req, patchSchema);

    const wantsPassword = body.newPassword !== undefined;
    if (body.name === undefined && body.email === undefined && !wantsPassword) {
      throw new ApiError(400, 'no_changes');
    }

    const db = await getDb();
    const transaction = await db.transaction('write');
    try {
      const row = await queryOne<{
        id: number;
        name: string;
        email: string;
        passwordHash: string;
      }>(
        transaction,
        'SELECT id, name, email, password_hash AS passwordHash FROM users WHERE id = ?',
        [me.id],
      );
    if (!row) throw new ApiError(404, 'not_found');

    let nextPasswordHash: string | null = null;
    if (wantsPassword) {
      if (!body.currentPassword || !verifyPassword(body.currentPassword, row.passwordHash)) {
        throw new ApiError(400, 'invalid_current_password', undefined, { currentPassword: 'invalid_current_password' });
      }
      nextPasswordHash = hashPassword(body.newPassword as string);
    }

    const nextName = body.name ?? row.name;
    const nextEmail = body.email ? body.email.toLowerCase() : row.email;
    if (nextEmail !== row.email) {
      const dup = await queryOne(
        transaction,
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [nextEmail, me.id],
      );
      if (dup) throw new ApiError(409, 'email_exists', undefined, { email: 'email_exists' });
    }

    await transaction.execute({
      sql: 'UPDATE users SET name = ?, email = ?, password_hash = COALESCE(?, password_hash) WHERE id = ?',
      args: [nextName, nextEmail, nextPasswordHash, me.id],
    });

    // Password change: revoke other sessions but keep the current one signed in.
    if (nextPasswordHash) {
      const token = cookies().get(SESSION_COOKIE)?.value;
      const currentHash = token ? createHash('sha256').update(token).digest('hex') : '';
      await transaction.execute({
        sql: 'DELETE FROM sessions WHERE user_id = ? AND token_hash != ?',
        args: [me.id, currentHash],
      });
    }

    await transaction.commit();
    return NextResponse.json({
      user: { id: me.id, name: nextName, email: nextEmail, role: me.role },
    });
    } finally {
      transaction.close();
    }
  } catch (err) {
    return errorResponse(err);
  }
}
