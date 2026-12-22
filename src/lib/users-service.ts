import { getDb } from "./db";
import type { Role, TeamMember } from "./types";
export const runtime = "nodejs";
export interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: number;
  createdAt: string;
  lastLogin: string | null;
}

export function mapUser(r: UserRow): TeamMember {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    isActive: !!r.isActive,
    createdAt: r.createdAt,
    lastLogin: r.lastLogin,
  };
}

export function listUsers(db = getDb()): TeamMember[] {
  const rows = db
    .prepare(
      "SELECT id, name, email, role, is_active AS isActive, created_at AS createdAt, last_login AS lastLogin FROM users ORDER BY id ASC",
    )
    .all() as UserRow[];
  return rows.map(mapUser);
}
