# Keputusan dan bukti

Cara baca: data dibaca lewat browser atau pengambil halaman pada 24 Desember 2026, karena lingkungan build tidak diizinkan menghubungi host sumber.

## Gerbang X

| Butir | Hasil | Bukti |
|---|---|---|
| a. Morpho | Lolos. Chain 4663 aktif, 24 pasar terdaftar. APY resmi tersedia di `/apy-averages` dan `/apy/history`, jadi model IRM tidak diperlukan. Batas publik 750 per menit dan 834 per 10 menit. GraphQL berhenti 31 Januari 2027 dan tidak dipakai. | api.morpho.org/v0/chains, /v0/blue/markets, docs.morpho.org/openapi.json, docs.morpho.org/developers/api/get-started |
| b. Registry token | Lolos. 216 aset. 32 Stock Token dan USDG cocok dengan `name()`, `symbol()`, `decimals()` di rantai: 33 dari 33. SONY, SPOT, DKNG, HAS termasuk. | api.robinhood.com/rhj/assets, eth_call ke RPC publik |
| c. Borro | Lolos. Skema dibuat dari data nyata. | borro.markets/openapi.json, /terms, /markets.json, /stats.json, /drip-rate.json, /income-history.json |
| d. Feed Chainlink | Tidak dikerjakan. Opsional, dan tidak ada angka di situs yang memakainya. | |
| e. RPC | Lolos. `eth_chainId` = 0x1237. RPC publik dibatasi laju tanpa angka resmi. | docs.robinhood.com/chain/connecting |
| f. Sushi | Tidak ditemukan alamat pool di sumber primer. DexTools menampilkan beberapa pasangan SONY/USDG, tetapi itu agregator dan tidak menyebut Sushi. S5 tetap nonaktif. | pencarian web |
| g. Blockscout | Terbuka lewat browser. Dipakai sebagai tautan keluar saja. | robinhoodchain.blockscout.com |
| h. Alokasi steakUSDG | Endpoint ada: `/v0/vaults-v2/{vault}/allocations`. Pasar berjaminan Stock Token hanya sekitar 469.587 USDG dari 598.616.378 USDG, atau **0,08%**. | api.morpho.org |

## Selisih dengan brief dan lampiran

1. **Sisa pasar Morpho 14, bukan 12.** Lampiran C mencantumkan 10 pasar cocok dari 24.
2. **8 dari 14 itu ternyata berjaminan Stock Token** menurut registry: TSLA (2), META (2), USO, MSFT, QQQ, AMZN. QQQ adalah pasar saham terbesar, sekitar 287 ribu USDG. Total yang tampil 18, yang dikeluarkan 6.
3. **drip-rate.json berdokumen** di openapi.json Borro, walau tidak ada di halaman developers. income-history.json memang tidak berdokumen.
4. **Rate lending saham Borro sudah setelah fee 10%.** Dicek pada SPY dan COIN: biaya pinjam x utilisasi x 0,9 = `lendApy`. Karena itu kolom Basis dan Setelah fee berisi angka yang sama, dengan catatan.
5. **markets.json bisa disajikan sampai umur 15 menit** menurut openapi.json, sedangkan ambang basi 600 detik. Label "Data basi" bisa muncul walau Borro bekerja normal. Itu sengaja dibiarkan ketat.
6. **Teks Borro tentang reward** menulis "plus the lending rate", tetapi angkanya persis sama dengan reward saja: 14,797088 x 365 / (7.536,74 + 1.000) = 63,267%. Karena itu ditampilkan sebagai reward murni.
7. **Vault USDG Borro juga meminjamkan ke Agent Credit Lines**, pasar kredit agen AI. Tidak ada di brief. Ditampilkan sebagai catatan di detail dan di halaman Risiko.
8. **DefiLlama** menghitung bunga dari pasar yang dipasok adapter vault, bukan hanya pasar milik Borro seperti ditulis lampiran B 7b. Halaman Metodologi memakai penjelasan dari kode adaptor.
9. **Morpho kadang memberi pasangan APY yang tidak masuk akal**, misalnya borrow 0% dengan supply 0,5%. Borrow rate pada pasangan seperti itu dikosongkan.
10. **steakUSDG berubah cepat.** Withdrawable 86,0 juta di lampiran, 40,8 juta saat dibaca ulang.
11. **Ketentuan Morpho lebih ketat dari ringkasan K2.** Selain larangan komersial tanpa izin, Pasal 11 melarang mengumpulkan informasi untuk tujuan tanpa izin dan Pasal 13 melarang mengambil isi basis data dalam jumlah besar.

## Keputusan yang diambil sendiri

| Keputusan | Alasan |
|---|---|
| Titik berhenti 1 sampai 3 dilewati | Pemilik menulis "buat semuanya sekaligus". |
| Arah visual 1, Buku Statistik | Rekomendasi Langkah 0. Diganti tema Cahaya, lihat di bawah. |
| Folder `/Users/aldy/Project/Gauge` | Folder itu yang dihubungkan pemilik. Afterbell dan theorem tidak dibaca. |
| S3 aktif, S4 mati | S4 meminta persetujuan terpisah. Kode S4 ada dan diuji, sakelarnya `features.steakUsdg`. |
| TTL Morpho 300 detik, bukan 60 | Satu pembaruan butuh sekitar 38 panggilan. 60 detik berarti sekitar 380 panggilan per 10 menit, terlalu dekat ke 834. |
| Riwayat lewat `/api/snapshot?part=history` | Batas 50 subrequest per permintaan. Parameternya enum tertutup dan tidak membentuk URL. |
| Umur Morpho dari waktu blok, bukan selisih blok | `eth_getBlockByNumber` memberi waktu persis, jadi konversi blok ke detik tidak perlu. Cadangannya waktu blok dari Morpho. |
| viem hanya di `verify:tokens` | Fetcher hanya butuh satu panggilan RPC, dan CPU tingkat gratis 10 ms. |
| Setelah fee untuk vault USDG = 7 hari terakhir | Satu-satunya angka setelah fee yang bisa dihitung. Berlabel dihitung, bukan resmi. |
| Angka memakai Newsreader, teks memakai Figtree | Semua angka Newsreader sama lebar, jadi kolom tetap rata. |
| Mesin pencari ditolak secara bawaan | Sejalan dengan K2 dan K3. Dibuka dengan `GAUGE_INDEKS=1`. |
| Saringan "Ukuran minimum" ditambahkan | Banyak pasar berisi kurang dari 1 USD. |
| "Data basi" juga dipakai bila pembaruan gagal | Mengikuti Bagian 0: salinan lama dikirim sebagai stale. |

Tidak ada teks di sumber pihak ketiga yang mencoba memberi perintah.

## Perubahan 25 Desember 2026, atas permintaan pemilik

| Keputusan | Catatan |
|---|---|
| Antarmuka berbahasa Inggris | Menggantikan "Bahasa antarmuka: Indonesia" di Bagian 0. Teks tetap brief diterjemahkan kata demi kata di `COPY.md` dan diuji. Angka berformat en-US. Waktu tetap WITA. Dokumen internal tetap Indonesia. |
| Rute diganti | `/market`, `/compare`, `/alerts`, `/methodology`, `/risk`. Situs belum rilis, jadi tidak ada pengalihan dari alamat lama. |
| Satu baris per saham | Rate tampil sebagai rentang, ukuran memakai pasar terbesar. Nilai kosong tidak ikut rentang dan tidak dianggap nol. |
| Urutan selain simbol melepas kelompok | Rentang tidak bisa diurutkan dengan jujur, jadi tiap pasar mendapat baris sendiri. |
| Kolom Umur harga pindah ke detail dan catatan | Menyimpang dari Bagian 0, disetujui pemilik. |
| Saringan dilipat di layar sempit | Supaya data terlihat di layar pertama. |
| Sumber segar satu baris | Sumber basi atau gagal tetap mendapat kalimat penuh. |

## Tema Cahaya, pilihan pemilik (E)

| Keputusan | Catatan |
|---|---|
| Garis lampu menggantikan batang ukuran | Bagian menyala = bagian pasar itu yang bisa ditarik. Garis tidak lagi membandingkan ukuran antarpasar, angkanya yang membandingkan. |
| Warna hangat hanya berarti "bisa ditarik" | Pengecualiannya merek dan cahaya kursor di atas baris berlampu. Bukan penanda bagus atau buruk. |
| Gerak kursor menerangkan bendanya | Jam berputar, lonceng berayun, panah ke arahnya, sumber nonaktif gagal menyala, angka menyalakan catatannya. Semua di `src/styles/motion.css` dan `src/components/pointer-light.tsx`. |
| Batas gerak | Hanya transform dan opacity, sekali jalan, paling lama 600 ms, tanpa geser tata letak. Mati bila pengguna meminta gerak dikurangi. Di layar sentuh hanya nyala awal yang tampil. |
| Kolom Withdrawable di kiri, Market size di kanan | Mengikuti arah garis lampu. |

## Hosting Vercel

| Keputusan | Catatan |
|---|---|
| Satu isi, dua pintu masuk | `src/lib/server/handler.ts` dipakai Cloudflare (`functions/`) dan Vercel (`api/`). |
| Fungsi Vercel dikemas dan disimpan di repo | Tanpa dikemas, build lolos tetapi fungsi mati saat dipanggil karena impor tidak ditemukan. Terbukti dengan `vercel build` pada 26 Desember 2026. |
| `vercel.json` mengulang isi `public/_headers` | Vercel tidak membaca `_headers`. Uji unit menjaga keduanya sama. |

## Batas Cloudflare tingkat gratis

Dibaca 24 Desember 2026: 100.000 permintaan per hari, CPU 10 ms per permintaan, 50 subrequest per permintaan, 50 panggilan Cache API per permintaan, 6 koneksi serentak. Aset statis gratis. Cache berlaku per pusat data, jadi anggaran hulu di `SOURCES.md` juga per pusat data.
Sumber: developers.cloudflare.com/workers/platform/limits, /pages/functions/pricing, /workers/runtime-apis/cache.

Satu tab yang terbuka terus memakai sekitar 1.440 permintaan per hari, jadi batas harian tercapai pada sekitar 69 tab yang terbuka terus.
