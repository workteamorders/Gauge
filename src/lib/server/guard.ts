/** Batas laju sederhana per instans. Bukan pengganti aturan WAF Cloudflare; lihat README. */
const WINDOW = 60;
const LIMIT = 60;
const MAX_KEYS = 5000;
const hits = new Map<string, { start: number; count: number }>();

export function overLimit(key: string, now: number): boolean {
  const h = hits.get(key);
  if (!h || now - h.start >= WINDOW) {
    if (hits.size >= MAX_KEYS) hits.clear();
    hits.set(key, { start: now, count: 1 });
    return false;
  }
  h.count += 1;
  return h.count > LIMIT;
}

/** Hanya permintaan dari asal yang sama. Permintaan tanpa header asal (mis. curl) tetap diterima. */
export function crossOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return true;
  const o = req.headers.get("origin");
  return o !== null && o !== new URL(req.url).origin;
}
