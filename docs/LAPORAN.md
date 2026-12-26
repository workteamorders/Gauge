# Laporan akhir

## Hasil Definisi Selesai

| Butir | Hasil |
|---|---|
| 14 kriteria brief bagian 10 | Lolos, masing-masing punya uji di `tests/e2e/situs.spec.ts` bernomor sama |
| Uji unit | 49 lolos |
| Uji alur | 45 lolos, Chromium, termasuk 14 uji fitur dan 4 uji gerak kursor |
| Aksesibilitas axe, WCAG 2.2 AA | 0 pelanggaran, 10 halaman, 390 dan 1440px |
| Gulir horizontal | Tidak ada, 10 halaman, 360 sampai 1920px |
| `guard:no-write`, `brand`, `copy`, `tokens`, `links`, `secrets` | 0 temuan |
| Peramban ke pihak ketiga | 0 permintaan, CSP `connect-src 'self'` |
| Lighthouse seluler, data contoh | Lihat tabel di bawah |
| Runtime Cloudflare lokal (wrangler) | Fungsi berjalan. Tanpa akses jaringan, semua sumber menjadi galat tanpa angka |

Lighthouse, server lokal, `GAUGE_INDEKS=1`:

| Halaman | Performance | Accessibility | Best Practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Markets | 94 | 100 | 100 | 100 | 1,1 dtk | 0,062 |
| Market detail | 100 | 100 | 100 | 100 | 0,9 dtk | 0 |
| Alerts | 99 | 100 | 100 | 100 | 0,9 dtk | 0,01 |
| Methodology | 99 | 100 | 100 | 100 | 1,1 dtk | 0,069 |

Tanpa `GAUGE_INDEKS=1` skor SEO sekitar 65, karena mesin pencari sengaja ditolak. INP belum diukur di perangkat nyata. TBT 80 sampai 260 ms.

## Belum terbukti

- **Jalur jaringan dari server ke sumber.** Pada 26 Desember 2026 jawaban asli Borro dan Morpho dibaca lewat peramban lalu dimasukkan ke fungsi ini: skema diterima, 47 pasar tampil, dan angka 33 pasar dicocokkan dengan sumber tanpa selisih. Yang belum dijalankan hanya fungsi yang mengambil sendiri lewat jaringan. Jalankan `pnpm start` sekali untuk memastikannya.
- RPC publik belum teruji dari peramban karena CORS. Bila RPC gagal, waktu blok diambil dari Morpho, dan jalur itu teruji.
- Batas CPU 10 ms di Cloudflare sungguhan.
- Pembaca layar sungguhan, Safari, Firefox, dan zoom 200% manual.
- Notifikasi peramban di perangkat nyata.

## Risiko tersisa

- Ketentuan Morpho dan Borro tidak memberi izin tertulis untuk pemakaian ulang data (K2).
- income-history.json tidak berdokumen. Bila berubah, kolom Setelah fee vault USDG dan riwayatnya kosong.
- Pembatas laju di kode hanya per instans.
- Sebagian besar pasar sangat kecil. Itu keadaan sebenarnya, bukan galat.

## Langkah untuk pemilik, berurutan

1. Setujui ambang kesegaran dan TTL di `config/freshness.ts`.
2. Minta kunci API Morpho dan konfirmasi tertulis dari Borro (K2).
3. Tinjauan hukum: copy, kata "yield", geoblock, nama pihak ketiga, status Stock Token dan US persons (K3).
4. Daftarkan RPC dan pasang `RPC_URL` di Cloudflare (K5).
5. Putuskan alert di luar halaman terbuka (K1).
6. Putuskan S4. Alokasinya kini terverifikasi: hanya 0,08% di pasar Stock Token.
7. Tinjau ulang Sushi bila alamat pool sudah ada.
8. Periksa nama dan domain (K6), lalu ubah `config/brand.ts` dan jalankan `pnpm og`.
9. Buat proyek Cloudflare Pages dan aturan Rate Limiting.
10. Putuskan snapshot riwayat sendiri (K8).
11. Tentukan kapan label "Pratinjau" dilepas.
