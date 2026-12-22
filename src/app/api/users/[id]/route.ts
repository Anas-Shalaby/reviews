import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, queryOne } from '@/lib/db';
import { ApiError, errorResponse, parseBody, requireUser } from '@/lib/api';
import { hashPassword } from '@/lib/password';
import { listUsers, mapUser, type UserRow } from '@/lib/users-service';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(120).optional(),
  role: z.enum(['admin', 'manager', 'viewer']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(100).optional(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const me = await requireUser(['admin']);
    const id = Number(params.id);
    if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'invalid_id');
    const body = await parseBody(req, patchSchema);
    const db = await getDb();

    const target = await queryOne<UserRow>(
      db,
        'SELECT id, name, email, role, is_active AS isActive, created_at AS createdAt, last_login AS lastLogin FROM users WHERE id = ?',
      [id],
    );
    if (!target) throw new ApiError(404, 'not_found');

    const isSelf = target.id === me.id;
    if (isSelf && body.role && body.role !== target.role) throw new ApiError(400, 'cannot_change_own_role');
    if (isSelf && body.isActive === false) throw new ApiError(400, 'cannot_deactivate_self');

    const losesAdmin = target.role === 'admin' && !!target.isActive && ((body.role && body.role !== 'admin') || body.isActive === false);
    if (losesAdmin) {
      const others = await queryOne<{ c: number }>(
        db,
        "SELECT COUNT(*) AS c FROM users WHERE role = 'admin' AND is_active = 1 AND id != ?",
        [id],
      );
      if (!others || others.c === 0) throw new ApiError(400, 'last_admin');
    }

    const email = body.email ? body.email.toLowerCase() : target.email;
    if (email !== target.email) {
      const dup = await queryOne(db, 'SELECT id FROM users WHERE email = ? AND id != ?', [email, id]);
      if (dup) throw new ApiError(409, 'email_exists', undefined, { email: 'email_exists' });
    }

    await db.execute({
      sql: 'UPDATE users SET name = ?, email = ?, role = ?, is_active = ?, password_hash = COALESCE(?, password_hash) WHERE id = ?',
      args: [
        body.name ?? target.name,
        email,
        body.role ?? target.role,
        (body.isActive ?? !!target.isActive) ? 1 : 0,
        body.password ? hashPassword(body.password) : null,
        id,
      ],
    });

    // If the account was deactivated or the password changed, revoke existing sessions
    if (body.isActive === false || body.password) {
      await db.execute({
        sql: 'DELETE FROM sessions WHERE user_id = ?',
        args: [id],
      });
    }

    const updated = (await listUsers(db)).find((u) => u.id === id);
    return NextResponse.json({ user: updated ?? mapUser(target) });
  } catch (err) {
    return errorResponse(err);
  }
}
