# Sumber dan anggaran panggilan

Per pusat data Cloudflare, karena cache tidak direplikasi.

| Dataset | URL | TTL | Basi | Panggilan per 10 menit | Batas sumber |
|---|---|---|---|---|---|
| borro-markets | borro.markets/markets.json | 60 dtk | 600 dtk | 10 | 250 unit per 10 detik |
| borro-stats | borro.markets/stats.json | 300 dtk | 1.800 dtk | 2 | sama |
| borro-drip | borro.markets/drip-rate.json | 300 dtk | 3.600 dtk | 2 | sama |
| borro-income | borro.markets/income-history.json | 3.600 dtk | 36 jam | kurang dari 1 | sama |
| morpho | daftar, 18 state, 18 apy-averages | 300 dtk | 600 dtk | 74 | 834 per 10 menit, 750 per menit |
| morpho-history | daftar, 18 apy/history | 3.600 dtk | 36 jam | sekitar 3 | sama |
| RPC | eth_getBlockByNumber | ikut morpho | | 2 | tidak ada angka resmi |

Setelah gagal, sumber dicoba lagi paling cepat 30 detik kemudian.

Host yang diizinkan adalah konstanta di `config/sources.ts` dan diperiksa di `src/lib/server/upstream.ts`.
Tidak pernah dipanggil: `/paid/*`, `/health/*`, `/player/*`, GraphQL Morpho.

Menambah sumber (K4): alamat terverifikasi di rantai, skema zod, fixture bertanggal, uji gagal tertutup, dan penjelasan di `/methodology`.
