"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest, ApiClientError } from "./client-api";
export const runtime = "nodejs";
interface ApiState<T> {
  data: T | null;
  error: ApiClientError | null;
  loading: boolean;
  refreshing: boolean;
}

/**
 * Small data-fetching hook with stale-while-revalidate behaviour:
 * - initial load → `loading`
 * - subsequent URL changes / reloads → `refreshing` while previous data stays visible
 */
export function useApi<T>(url: string | null) {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    error: null,
    loading: !!url,
    refreshing: false,
  });
  const seq = useRef(0);
  const hasData = useRef(false);
  const lastUrl = useRef<string | null>(null);

  const run = useCallback(async (target: string, silent: boolean) => {
    const mySeq = ++seq.current;
    setState((prev) => ({
      ...prev,
      error: silent ? prev.error : null,
      loading: !silent && !hasData.current,
      refreshing: silent || hasData.current,
    }));
    try {
      const data = await apiRequest<T>(target);
      if (mySeq !== seq.current) return;
      hasData.current = true;
      setState({ data, error: null, loading: false, refreshing: false });
    } catch (err) {
      if (mySeq !== seq.current) return;
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError(0, "unknown_error");
      if (
        apiErr.status === 401 &&
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/login")
      ) {
        const next = encodeURIComponent(
          window.location.pathname + window.location.search,
        );
        window.location.href = `/login?next=${next}`;
        return;
      }
      setState((prev) => ({
        ...prev,
        error: apiErr,
        loading: false,
        refreshing: false,
      }));
    }
  }, []);

  useEffect(() => {
    if (!url) {
      seq.current++;
      hasData.current = false;
      setState({ data: null, error: null, loading: false, refreshing: false });
      return;
    }
    if (lastUrl.current !== url) {
      lastUrl.current = url;
    }
    // If the URL changed, treat existing data as stale but keep it on screen while refreshing
    const silent = hasData.current;
    void run(url, silent);
  }, [url, run]);

  const reload = useCallback(() => {
    const target = lastUrl.current;
    if (target) void run(target, hasData.current);
  }, [run]);

  const setData = useCallback((updater: T | ((prev: T | null) => T | null)) => {
    setState((prev) => {
      const nextData =
        typeof updater === "function"
          ? (updater as (p: T | null) => T | null)(prev.data)
          : updater;
      if (nextData != null) hasData.current = true;
      return { ...prev, data: nextData };
    });
  }, []);

  return { ...state, reload, setData };
}
