import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, queryOne } from '@/lib/db';
import {
  checkLoginThrottle,
  clearLoginFailures,
  createSession,
  recordLoginFailure,
  setSessionCookie,
  verifyPassword,
} from '@/lib/auth';
import { ApiError, errorResponse, parseBody } from '@/lib/api';
import type { Role } from '@/lib/types';

export const dynamic = 'force-dynamic';

const schema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  try {
    const body = await parseBody(req, schema);
    const key = body.email.toLowerCase();
    if (!checkLoginThrottle(key)) throw new ApiError(429, 'too_many_attempts');

    const db = await getDb();
    const user = await queryOne<{
      id: number;
      name: string;
      email: string;
      role: Role;
      passwordHash: string;
      isActive: number;
    }>(
      db,
      'SELECT id, name, email, role, password_hash AS passwordHash, is_active AS isActive FROM users WHERE email = ?',
      [key],
    );

    if (!user || !user.isActive || !verifyPassword(body.password, user.passwordHash)) {
      recordLoginFailure(key);
      throw new ApiError(401, 'invalid_credentials');
    }

    clearLoginFailures(key);
    await db.execute({
      sql: 'UPDATE users SET last_login = ? WHERE id = ?',
      args: [new Date().toISOString(), user.id],
    });
    const { token, expiresAt } = await createSession(user.id);

    const res = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}
