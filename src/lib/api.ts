import { NextResponse } from "next/server";
import type { ZodSchema } from "zod";
import { getCurrentUser } from "./auth";
import { DatabaseNotConfiguredError, DatabaseNotMigratedError } from "./db";
import type { Role, SessionUser } from "./types";
export const runtime = "nodejs";
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string,
    public fields?: Record<string, string>,
  ) {
    super(message ?? code);
  }
}

export function apiError(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: { code, message: message ?? code } },
    { status },
  );
}

export function errorResponse(err: unknown) {
  if (
    err instanceof DatabaseNotConfiguredError ||
    err instanceof DatabaseNotMigratedError
  ) {
    return NextResponse.json(
      {
        error: {
          code:
            err instanceof DatabaseNotConfiguredError
              ? "database_not_configured"
              : "database_not_migrated",
          message: err.message,
        },
      },
      { status: 503 },
    );
  }
  if (err instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          ...(err.fields ? { fields: err.fields } : {}),
        },
      },
      { status: err.status },
    );
  }
  console.error("[api] unexpected error:", err);
  return apiError(500, "internal_error");
}

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "unauthorized");
  if (roles && !roles.includes(user.role)) throw new ApiError(403, "forbidden");
  return user;
}

export async function parseBody<T>(
  req: Request,
  schema: ZodSchema<T>,
): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "invalid_json");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "form";
      if (!fields[key]) fields[key] = issue.message;
    }
    throw new ApiError(400, "validation_error", undefined, fields);
  }
  return result.data;
}

export function intParam(value: string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}
