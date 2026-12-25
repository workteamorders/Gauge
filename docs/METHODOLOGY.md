# Metodologi

Versi untuk pengguna ada di `/methodology` dan menjadi acuan. Berkas ini menunjuk letak rumus di kode.

| Angka | Rumus | Kode |
|---|---|---|
| Ukuran, pinjaman, likuiditas S1 | saham x harga referensi | `normalize/borro.ts` |
| Setelah fee S2 | (share akhir / share 7 hari lalu - 1) / 7 x 365 | `history.ts`, `annualisedFromShare` |
| Likuiditas S3 | supply - borrow, dalam bigint | `normalize/morpho.ts` |
| Utilisasi S2 dan S3 | borrow / supply | sama |
| Pasangan APY | borrow lebih kecil dari supply berarti borrow kosong | `history.ts`, `sanePair` |

Aturan null: `numbers.ts` meneruskan null, `format.ts` menulis "Tidak tersedia dari sumber.", grafik memutus garis. Ketiganya diuji dengan property test.
