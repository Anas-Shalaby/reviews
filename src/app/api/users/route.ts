import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, queryOne } from '@/lib/db';
import { ApiError, errorResponse, parseBody, requireUser } from '@/lib/api';
import { hashPassword } from '@/lib/password';
import { listUsers } from '@/lib/users-service';

export const dynamic = 'force-dynamic';

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  role: z.enum(['admin', 'manager', 'viewer']),
  password: z.string().min(8).max(100),
});

export async function GET() {
  try {
    await requireUser(['admin']);
    return NextResponse.json({ users: await listUsers() });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireUser(['admin']);
    const body = await parseBody(req, createSchema);
    const db = await getDb();
    const email = body.email.toLowerCase();
    const existing = await queryOne(db, 'SELECT id FROM users WHERE email = ?', [email]);
    if (existing) throw new ApiError(409, 'email_exists', undefined, { email: 'email_exists' });

    const info = await db.execute({
      sql: 'INSERT INTO users (name, email, password_hash, role, is_active, last_login, created_at) VALUES (?, ?, ?, ?, 1, NULL, ?)',
      args: [body.name, email, hashPassword(body.password), body.role, new Date().toISOString()],
    });

    const member = (await listUsers(db)).find((u) => u.id === Number(info.lastInsertRowid));
    return NextResponse.json({ user: member }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
