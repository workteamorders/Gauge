import { crossOrigin, overLimit } from "./guard";
import { buildHistory, buildSnapshot } from "./service";
import type { CacheLike } from "./store";
import type { Env } from "./upstream";

const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

const reply = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, ...extra } });

interface Host {
  env: Env;
  /** Alamat pengunjung menurut penyedia hosting, hanya untuk pembatas laju. */
  ip: string | null;
  cache: () => CacheLike;
  /** Header tambahan untuk jawaban berhasil. */
  okHeaders?: Record<string, string>;
}

/** Isi /api/snapshot, sama untuk Cloudflare, Vercel, dan server lokal. */
export async function handleSnapshot(request: Request, { env, ip, cache, okHeaders }: Host): Promise<Response> {
  if (request.method !== "GET") return reply(405, { error: "GET only." }, { allow: "GET" });
  if (crossOrigin(request)) return reply(403, { error: "Origin not allowed." });
  const now = Math.floor(Date.now() / 1000);
  if (overLimit(ip ?? "local", now)) {
    return reply(429, { error: "Too many requests." }, { "retry-after": "60" });
  }
  /** Satu-satunya parameter: enum tertutup yang memilih bagian, tidak membentuk URL hulu. */
  const params = new URL(request.url).searchParams;
  const part = params.get("part");
  if ([...params.keys()].some((k) => k !== "part") || (part !== null && part !== "history")) {
    return reply(400, { error: "Unknown parameter." });
  }
  const deps = { fetch: (u: string, i: RequestInit) => fetch(u, i), now: () => now, env };
  try {
    const store = cache();
    return reply(200, part === "history" ? await buildHistory(deps, store) : await buildSnapshot(deps, store), okHeaders);
  } catch {
    return reply(500, { error: "Data cannot be assembled right now." });
  }
}
