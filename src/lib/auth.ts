import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getDb } from "./db";
import type { Role, SessionUser } from "./types";
export const runtime = "nodejs";
export { hashPassword, verifyPassword } from "./password";

export const SESSION_COOKIE = "sana_session";
const SESSION_DAYS = 7;

function sha256(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createSession(userId: number): {
  token: string;
  expiresAt: Date;
} {
  const db = getDb();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
  ).run(
    sha256(token),
    userId,
    expiresAt.toISOString(),
    new Date().toISOString(),
  );
  // opportunistic cleanup of expired sessions
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(
    new Date().toISOString(),
  );
  return { token, expiresAt };
}

export function destroySession(token: string | undefined | null): void {
  if (!token) return;
  getDb()
    .prepare("DELETE FROM sessions WHERE token_hash = ?")
    .run(sha256(token));
}

export function getUserByToken(
  token: string | undefined | null,
): SessionUser | null {
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.is_active AS isActive, s.expires_at AS expiresAt
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(sha256(token)) as
    | {
        id: number;
        name: string;
        email: string;
        role: Role;
        isActive: number;
        expiresAt: string;
      }
    | undefined;
  if (!row) return null;
  if (!row.isActive) return null;
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
    return null;
  }
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

/** For server components / route handlers. */
export function getCurrentUser(): SessionUser | null {
  try {
    const token = cookies().get(SESSION_COOKIE)?.value;
    return getUserByToken(token);
  } catch {
    return null;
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
