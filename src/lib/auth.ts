import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  DatabaseNotMigratedError,
  getDb,
  queryOne,
} from "./db";
import { deleteSession, findSession, insertSession } from "./session-store";
import type { Role, SessionUser } from "./types";
export const runtime = "nodejs";
export { hashPassword, verifyPassword } from "./password";

export const SESSION_COOKIE = "sana_session";
const SESSION_DAYS = 7;

function sha256(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: number): Promise<{
  token: string;
  expiresAt: Date;
}> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await insertSession(
    sha256(token),
    userId,
    expiresAt.toISOString(),
    new Date().toISOString(),
  );
  return { token, expiresAt };
}

export async function destroySession(
  token: string | undefined | null,
): Promise<void> {
  if (!token) return;
  await deleteSession(sha256(token));
}

export async function getUserByToken(
  token: string | undefined | null,
): Promise<SessionUser | null> {
  if (!token) return null;
  const session = await findSession(sha256(token));
  if (!session) return null;

  const db = await getDb();
  const row = await queryOne<{
    id: number;
    name: string;
    email: string;
    role: Role;
    isActive: number;
  }>(
    db,
    `SELECT id, name, email, role, is_active AS isActive
     FROM users WHERE id = ?`,
    [session.userId],
  );
  if (!row?.isActive) return null;
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

/** For server components / route handlers. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  try {
    return await getUserByToken(token);
  } catch (error) {
    if (
      error instanceof DatabaseNotConfiguredError ||
      error instanceof DatabaseNotMigratedError
    ) {
      return null;
    }
    throw error;
  }
}

export function setSessionCookie(
  res: NextResponse,
  token: string,
  expiresAt: Date,
): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/** Simple in-memory brute-force guard for the login endpoint. */
const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60_000;
const MAX_ATTEMPTS = 8;

export function checkLoginThrottle(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.first > WINDOW_MS) {
    attempts.set(key, { count: 0, first: now });
    return true;
  }
  return entry.count < MAX_ATTEMPTS;
}

export function recordLoginFailure(key: string): void {
  const entry = attempts.get(key);
  if (entry) entry.count += 1;
  else attempts.set(key, { count: 1, first: Date.now() });
}

export function clearLoginFailures(key: string): void {
  attempts.delete(key);
}

export function canWrite(role: Role): boolean {
  return role === "admin" || role === "manager";
}

export function isAdmin(role: Role): boolean {
  return role === "admin";
}
