/** Satu-satunya tempat nama produk, domain, dan tagline ditulis. Diperiksa oleh `pnpm brand:check`. */
export const brand = {
  name: "Gauge",
  tagline: "The data book of Stock Token markets on Robinhood Chain",
  /** Placeholder. Pemilik mengganti setelah nama dan domain diperiksa (K6). */
  domain: "gauge.example",
  description:
    "Rates, market size and withdrawable liquidity of Stock Token markets on Robinhood Chain. Data only: every number shows its source, time and method.",
  storagePrefix: "gauge",
} as const;

export const origin = `https://${brand.domain}`;

/** Situs berstatus Pratinjau, jadi mesin pencari ditolak kecuali pemilik membukanya saat build (K2, K3). */
export const indexable = process.env.GAUGE_INDEKS === "1";
