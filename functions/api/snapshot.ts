import { overLimit, crossOrigin } from "../../src/lib/server/guard";
import { buildHistory, buildSnapshot } from "../../src/lib/server/service";
import type { CacheLike } from "../../src/lib/server/store";
import type { Env } from "../../src/lib/server/upstream";

interface Context {
  request: Request;
  env: Env;
}

const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

const reply = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, ...extra } });

/** Cache API Cloudflare. Kunci adalah nama dataset tetap, tidak pernah dari input pengguna. */
function edgeCache(requestUrl: string): CacheLike {
  const store = (globalThis as unknown as { caches: { default: Cache } }).caches.default;
  const key = (id: string) => new URL(`/__cache/v1/${id}`, requestUrl).href;
  return {
    async get(id) {
      const hit = await store.match(key(id));
      return hit ? hit.text() : null;
    },
    async put(id, value, ttl) {
      await store.put(
        key(id),
        new Response(value, { headers: { "content-type": "application/json", "cache-control": `public, max-age=${ttl}` } }),
      );
    },
  };
}

export async function onRequest({ request, env }: Context): Promise<Response> {
  if (request.method !== "GET") return reply(405, { error: "Hanya GET." }, { allow: "GET" });
  if (crossOrigin(request)) return reply(403, { error: "Asal tidak diizinkan." });
  const now = Math.floor(Date.now() / 1000);
  if (overLimit(request.headers.get("cf-connecting-ip") ?? "lokal", now)) {
    return reply(429, { error: "Terlalu banyak permintaan." }, { "retry-after": "60" });
  }
  /** Satu-satunya parameter: enum tertutup yang memilih bagian, tidak membentuk URL hulu. */
  const params = new URL(request.url).searchParams;
  const part = params.get("bagian");
  if ([...params.keys()].some((k) => k !== "bagian") || (part !== null && part !== "riwayat")) {
    return reply(400, { error: "Parameter tidak dikenal." });
  }
  const deps = { fetch: (u: string, i: RequestInit) => fetch(u, i), now: () => now, env };
  try {
    const cache = edgeCache(request.url);
    return reply(200, part === "riwayat" ? await buildHistory(deps, cache) : await buildSnapshot(deps, cache));
  } catch {
    return reply(500, { error: "Data tidak bisa disusun sekarang." });
  }
}
