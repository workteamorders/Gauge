import type { ZodType, output } from "zod";
import { UPSTREAM_TIMEOUT_MS } from "../../../config/freshness";
import { BORRO, MORPHO_PRIVATE, MORPHO_PUBLIC, RPC_PUBLIC } from "../../../config/sources";

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface Env {
  RPC_URL?: string;
  MORPHO_API_KEY?: string;
}

export interface Deps {
  fetch: FetchLike;
  now: () => number;
  env: Env;
  timeoutMs?: number;
}

const MAX_CHARS = 2_000_000;

export class UpstreamError extends Error {}

/** RPC dari variabel lingkungan hanya diterima bila https. */
export function rpcUrl(env: Env): string {
  const v = env.RPC_URL?.trim();
  if (!v) return RPC_PUBLIC;
  const u = new URL(v);
  if (u.protocol !== "https:") throw new UpstreamError("RPC_URL harus https");
  return u.href;
}

function allowed(url: string, env: Env): boolean {
  const host = new URL(url).origin;
  return [BORRO, MORPHO_PUBLIC, MORPHO_PRIVATE, new URL(rpcUrl(env)).origin].includes(host);
}

/** Satu pintu untuk semua panggilan ke hulu: allowlist, batas waktu, batas ukuran, validasi skema. */
export async function readJson<S extends ZodType>(deps: Deps, url: string, schema: S, init: RequestInit = {}): Promise<output<S>> {
  if (!allowed(url, deps.env)) throw new UpstreamError("host di luar allowlist");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), deps.timeoutMs ?? UPSTREAM_TIMEOUT_MS);
  try {
    const res = await deps.fetch(url, {
      method: "GET",
      ...init,
      headers: { accept: "application/json", ...(init.headers as Record<string, string> | undefined) },
      redirect: "manual",
      signal: ctl.signal,
    });
    if (res.status !== 200) throw new UpstreamError(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.length > MAX_CHARS) throw new UpstreamError("respons terlalu besar");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new UpstreamError("JSON tidak valid");
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new UpstreamError("format tidak dikenal");
    return parsed.data;
  } catch (e) {
    if (e instanceof UpstreamError) throw e;
    if (ctl.signal.aborted) throw new UpstreamError("tidak menjawab dalam batas waktu");
    throw new UpstreamError("tidak bisa dihubungi");
  } finally {
    clearTimeout(timer);
  }
}
