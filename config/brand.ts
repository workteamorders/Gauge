/** Satu-satunya tempat nama produk, domain, dan tagline ditulis. Diperiksa oleh `pnpm brand:check`. */
export const brand = {
  name: "Gauge",
  tagline: "Buku data pasar Stock Token di Robinhood Chain",
  /** Placeholder. Pemilik mengganti setelah nama dan domain diperiksa (K6). */
  domain: "gauge.example",
  description:
    "Rate, ukuran pasar, dan likuiditas withdraw pasar Stock Token di Robinhood Chain. Hanya data: sumber, waktu, dan metode tertulis di setiap angka.",
  storagePrefix: "gauge",
} as const;

export const origin = `https://${brand.domain}`;

/** Situs berstatus Pratinjau, jadi mesin pencari ditolak kecuali pemilik membukanya saat build (K2, K3). */
export const indexable = process.env.GAUGE_INDEKS === "1";
