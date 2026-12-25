# Sengaja belum dibangun

- Push di latar belakang, email, Telegram (K1). Butuh penyimpanan data pengguna, proses terjadwal, dan tinjauan privasi.
- Snapshot riwayat milik sendiri dan komitmen hash (K8).
- S4 steakUSDG. Kode siap, sakelar `features.steakUsdg` di `config/sources.ts`. Hanya 0,08% alokasinya di pasar Stock Token.
- S5 Sushi. Menunggu alamat pool dari sumber primer.
- Riwayat rate lending saham Borro. Borro punya `/history.json`, tetapi isinya disusun per alamat dompet, jadi tidak dipakai.
- Umur feed harga untuk pasar Morpho, lewat pembacaan oracle di rantai.
- Geoblock (K3).
- Komponen dari template yang tidak dipakai: textarea, switch, slider, unggah file, stepper formulir, suara, tooltip mandiri.
