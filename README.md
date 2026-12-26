# Gauge (nama kerja)

Dashboard baca-saja untuk pasar lending Stock Token di Robinhood Chain. Tidak ada dompet, transaksi, akun, pelacak, atau data pengguna di server.

Status: **Pratinjau**. Belum boleh dipublikasikan sebelum langkah pemilik di bawah selesai.

## Menjalankan

Butuh Node 22 ke atas dan pnpm 10.

```bash
pnpm install
pnpm build
pnpm start          # http://localhost:4173, data langsung dari sumber
pnpm start:contoh   # http://localhost:4173, data CONTOH dari fixture 24 Des 2026
```

`pnpm dev` hanya menjalankan antarmuka. `/api/snapshot` tidak tersedia di sana, jadi halaman menampilkan keadaan galat.

## Memeriksa

```bash
pnpm check          # tipe, uji unit, semua penjaga, build, tautan, rahasia
pnpm exec playwright install chromium
pnpm test:e2e       # 45 uji alur, aksesibilitas, dan jaringan
pnpm verify:tokens  # cocokkan config/tokens.ts dengan registry resmi dan rantai
```

## Variabel lingkungan

Pasang di Vercel (Settings, Environment Variables) atau Cloudflare Pages (Settings, Variables and Secrets). Jangan ditulis di repo dan jangan diberi awalan `NEXT_PUBLIC_`.

| Nama | Wajib | Guna | Bila kosong |
|---|---|---|---|
| `RPC_URL` | Sebelum rilis | RPC Robinhood Chain dari penyedia, harus https | RPC publik, yang menurut dokumentasi Robinhood tidak untuk produksi |
| `MORPHO_API_KEY` | Sebelum rilis | Morpho Read API lewat host privat | `api.morpho.org` tanpa kunci |

`GAUGE_INDEKS=1` adalah variabel saat **build**. Tanpa itu, mesin pencari ditolak.

## Vercel

- Pengaturan bawaan Next.js cukup. `vercel.json` mengatur build, header keamanan, dan batas waktu fungsi.
- Data dilayani `api/snapshot.js`. Berkas itu hasil kemasan `src/lib/server/vercel.ts`. Setelah mengubah apa pun di `src/lib/server`, `src/lib/schema`, `src/lib/normalize`, atau `config`, jalankan `pnpm vercel:api` lalu commit. `pnpm check` menolak bila berkasnya tertinggal.
- Salinan data terakhir hanya ada di memori instans dan CDN 20 detik, jadi instans baru membaca ulang semua sumber.

## Cloudflare Pages

- Perintah build: `pnpm build`. Direktori hasil: `out`. Fungsi terbaca otomatis dari `functions/`.
- Tambahkan aturan Rate Limiting di Cloudflare untuk `/api/snapshot`. Pembatas di kode hanya berlaku per instans.
- `_headers` memuat header keamanan. Hash skrip untuk CSP ditulis `scripts/csp.mjs` setelah build, jadi jangan menjalankan `next build` saja.

## Yang masih placeholder

- `config/brand.ts`: nama dan domain (`gauge.example`). Setelah diganti, jalankan `pnpm og` untuk gambar berbagi.
- `config/freshness.ts`: ambang basi dan umur cache masih usulan.

## Langkah pemilik

Daftar berurutan ada di `docs/LAPORAN.md`.
