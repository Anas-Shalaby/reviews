import type { Client } from "@libsql/client";
import { queryOne } from "./db";
import type { Branch } from "./types";

export const BRANCH_CODE_RE = /^[A-Z]{3,6}$/;
export const PHONE_RE = /^[0-9+\-\s()]{6,20}$/;
export const runtime = "nodejs";
interface BranchRow {
  id: number;
  code: string;
  name_ar: string;
  name_en: string;
  city_ar: string;
  city_en: string;
  address_ar: string;
  address_en: string;
  phone: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export function mapBranch(r: BranchRow): Branch {
  return {
    id: r.id,
    code: r.code,
    nameAr: r.name_ar,
    nameEn: r.name_en,
    cityAr: r.city_ar,
    cityEn: r.city_en,
    addressAr: r.address_ar,
    addressEn: r.address_en,
    phone: r.phone,
    isActive: !!r.is_active,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getBranchById(
  db: Client,
  id: number,
): Promise<Branch | null> {
  const row = await queryOne<BranchRow>(
    db,
    "SELECT * FROM branches WHERE id = ?",
    [id],
  );
  return row ? mapBranch(row) : null;
}
