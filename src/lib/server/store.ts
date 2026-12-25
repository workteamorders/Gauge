import { freshness, KEEP_LAST_GOOD, RETRY_AFTER_FAIL, type DatasetId } from "../../../config/freshness";
import type { SourceStatus } from "../types";
import { UpstreamError } from "./upstream";

export interface CacheLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, ttlSeconds: number): Promise<void>;
}

/** Isi cache: salinan valid terakhir, ditambah catatan percobaan terakhir. */
interface Entry<T> {
  data: T | null;
  sourceReadAt: number | null;
  fetchedAt: number | null;
  lastAttemptAt: number;
  error: string | null;
}

export interface Loaded<T> {
  data: T | null;
  status: SourceStatus;
  sourceReadAt: number | null;
  fetchedAt: number | null;
  lastAttemptAt: number | null;
  ageSeconds: number | null;
  message?: string;
}

const FUTURE_TOLERANCE = 120;

/**
 * Membaca satu dataset lewat cache.
 * Gagal tertutup: gagal + ada salinan = "stale", gagal tanpa salinan = "error" dan data null.
 */
export async function load<T>(
  id: DatasetId,
  cache: CacheLike,
  now: number,
  fetcher: () => Promise<{ data: T; sourceReadAt: number }>,
): Promise<Loaded<T>> {
  const { ttl, staleAfter } = freshness[id];
  let entry = parse<T>(await cache.get(id).catch(() => null));
  const fresh = entry?.error === null && entry.fetchedAt !== null && now - entry.fetchedAt < ttl;
  const backoff = entry !== null && entry.error !== null && now - entry.lastAttemptAt < RETRY_AFTER_FAIL;

  if (!fresh && !backoff) {
    try {
      const got = await fetcher();
      if (got.sourceReadAt > now + FUTURE_TOLERANCE) throw new UpstreamError("source time is in the future");
      entry = { ...got, fetchedAt: now, lastAttemptAt: now, error: null };
    } catch (e) {
      const keep = entry && entry.fetchedAt !== null && now - entry.fetchedAt < KEEP_LAST_GOOD ? entry : null;
      entry = {
        data: keep?.data ?? null,
        sourceReadAt: keep?.sourceReadAt ?? null,
        fetchedAt: keep?.fetchedAt ?? null,
        lastAttemptAt: now,
        error: e instanceof UpstreamError ? e.message : "could not be processed",
      };
    }
    await cache.put(id, JSON.stringify(entry), KEEP_LAST_GOOD).catch(() => undefined);
  }

  if (!entry || entry.data === null || entry.sourceReadAt === null) {
    return {
      data: null,
      status: "error",
      sourceReadAt: null,
      fetchedAt: null,
      lastAttemptAt: entry?.lastAttemptAt ?? null,
      ageSeconds: null,
      message: entry?.error ?? "no data yet",
    };
  }
  const ageSeconds = Math.max(0, now - entry.sourceReadAt);
  const stale = entry.error !== null || ageSeconds > staleAfter;
  return {
    data: entry.data,
    status: stale ? "stale" : "ok",
    sourceReadAt: entry.sourceReadAt,
    fetchedAt: entry.fetchedAt,
    lastAttemptAt: entry.lastAttemptAt,
    ageSeconds,
    ...(entry.error ? { message: entry.error } : {}),
  };
}

function parse<T>(text: string | null): Entry<T> | null {
  if (!text) return null;
  try {
    return JSON.parse(text) as Entry<T>;
  } catch {
    return null;
  }
}
