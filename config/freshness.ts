/** Ambang kesegaran dan umur cache, dalam detik. USULAN: menunggu persetujuan pemilik. */
export const freshness = {
  "borro-markets": { label: "Borro, markets.json", staleAfter: 600, ttl: 60 },
  "borro-stats": { label: "Borro, stats.json", staleAfter: 1800, ttl: 300 },
  "borro-drip": { label: "Borro, drip-rate.json", staleAfter: 3600, ttl: 300 },
  "borro-income": { label: "Borro, income-history.json", staleAfter: 36 * 3600, ttl: 3600 },
  /** ttl 300, bukan 60 seperti usulan awal: satu pembaruan butuh sekitar 38 panggilan. Lihat docs/DECISIONS.md. */
  morpho: { label: "Morpho Read API", staleAfter: 600, ttl: 300 },
  "morpho-history": { label: "Morpho, riwayat APY", staleAfter: 36 * 3600, ttl: 3600 },
} as const;

export type DatasetId = keyof typeof freshness;

/** Batas waktu satu panggilan ke hulu. */
export const UPSTREAM_TIMEOUT_MS = 8000;
/** Setelah gagal, sumber tidak dicoba lagi sebelum jeda ini. */
export const RETRY_AFTER_FAIL = 30;
/** Salinan terakhir yang valid disimpan paling lama sekian detik. */
export const KEEP_LAST_GOOD = 24 * 3600;
/** Jeda polling klien saat tab terlihat. */
export const POLL_SECONDS = 60;
