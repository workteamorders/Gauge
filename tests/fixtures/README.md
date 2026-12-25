# Fixture

Data nyata yang dibaca 24 Desember 2026 (sekitar 15.19 sampai 15.42 UTC) lewat browser, karena lingkungan build tidak diizinkan menghubungi host sumber.

Berkas ini **subset**, bukan salinan bita demi bita:

- `markets`: 14 dari 28 saham. Field yang tidak dipakai (market id, parameter Morpho, catatan panjang) dibuang.
- `stats`: hanya `version`, `updatedAt`, `block`, dan `usdg`.
- `income-history`: 41 dari 80 hari terakhir. Nomor `block` selain yang terakhir adalah perkiraan dan tidak dipakai kode.
- `morpho-markets`: 24 pasar lengkap. Alamat oracle untuk 6 pasar yang bukan Stock Token diganti nol.
- `morpho-apy-history`: 3 pasar, dibulatkan ke 6 angka penting.

Uji menggeser semua waktu ke "sekarang", jadi angka di hasil uji adalah CONTOH, bukan data langsung.
