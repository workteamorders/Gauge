import { handleSnapshot } from "../../src/lib/server/handler";
import type { CacheLike } from "../../src/lib/server/store";
import type { Env } from "../../src/lib/server/upstream";

/** Pintu masuk Cloudflare Pages. Vercel memakai api/snapshot.ts. */
interface Context {
  request: Request;
  env: Env;
}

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

export const onRequest = ({ request, env }: Context): Promise<Response> =>
  handleSnapshot(request, { env, ip: request.headers.get("cf-connecting-ip"), cache: () => edgeCache(request.url) });
