export class ApiClientError extends Error {
  constructor(
    public status: number,
    public code: string,
    public fields?: Record<string, string>,
  ) {
    super(code);
  }
}
export const runtime = "nodejs";
interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: options.method ?? "GET",
      headers:
        options.body !== undefined
          ? { "Content-Type": "application/json" }
          : undefined,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw new ApiClientError(0, "network_error");
  }

  if (!res.ok) {
    let code = "unknown_error";
    let fields: Record<string, string> | undefined;
    try {
      const data = await res.json();
      code = data?.error?.code ?? code;
      fields = data?.error?.fields;
    } catch {
      // ignore parse errors
    }
    throw new ApiClientError(res.status, code, fields);
  }

  return (await res.json()) as T;
}

/** Trigger a client-side file download from an authenticated GET endpoint. */
export async function downloadFile(
  url: string,
  fallbackName: string,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
  } catch {
    throw new ApiClientError(0, "network_error");
  }
  if (!res.ok) {
    throw new ApiClientError(res.status, "export_failed");
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] ?? fallbackName;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
}
