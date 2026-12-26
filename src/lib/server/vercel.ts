import { handleSnapshot } from "./handler";
import type { CacheLike } from "./store";

/**
 * Pintu masuk Vercel. Dikemas menjadi api/snapshot.js oleh `pnpm vercel:api`, karena Vercel tidak menggabungkan impor sendiri.
 * Cloudflare memakai functions/api/snapshot.ts.
 * Vercel tidak punya Cache API, jadi salinan terakhir disimpan di memori instans,
 * dan CDN menahan jawaban sebentar supaya sumber tidak dihubungi untuk setiap pengunjung.
 */
const memory = new Map<string, { value: string; until: number }>();
const cache: CacheLike = {
  async get(id) {
    const hit = memory.get(id);
    return hit && hit.until > Date.now() ? hit.value : null;
  },
  async put(id, value, ttl) {
    memory.set(id, { value, until: Date.now() + ttl * 1000 });
  },
};

export default {
  fetch(request: Request): Promise<Response> {
    const { RPC_URL, MORPHO_API_KEY } = process.env;
    return handleSnapshot(request, {
      env: { ...(RPC_URL ? { RPC_URL } : {}), ...(MORPHO_API_KEY ? { MORPHO_API_KEY } : {}) },
      ip: request.headers.get("x-real-ip"),
      cache: () => cache,
      okHeaders: { "vercel-cdn-cache-control": "max-age=20" },
    });
  },
};
