=== LAMPIRAN C: CEK SILANG CLAUDE (24 DESEMBER 2026) ===

C.1 PASAR MORPHO BLUE BERJAMINAN STOCK TOKEN (dibaca Claude dari https://api.morpho.org/v0/blue/markets?chain_id=4663&listed=true pada 24 Desember 2026)
Respons: 24 pasar, semuanya chain 4663, loan token USDG 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168, IRM 0x2BD3d5965B26B51814AC95127B2b80dD6CcC0fa1, cursor null. Tidak ada simbol, supply, borrow, utilisasi, atau rate di daftar ini. Berikut pasar yang jaminannya cocok dengan alamat Stock Token di LAMPIRAN B. Cocokkan ulang di Gerbang X; yang tidak cocok dikeluarkan.

NVDA, jaminan 0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC
- 0xf5ff7d546af5e72f3912d2aa723088fd0bf66fddc158714995637714d9db6e4c | LLTV 0,625 | oracle 0x37CF511fA79B8446f1C23D6a81Df117F28240bE0 (pasar utama)
- 0x95312f02c1dae8407b2c80468a5657a9bd19c45ac277f1a61aa52c11444c5314 | LLTV 0,625 | oracle 0x418dA8bE2D981f152fd9Fc64ED42BE2Cdea52c5A
- 0x66306c087add8907752320b309934abcc354d21626de8115c79df49d9c214edc | LLTV 0,625 | oracle 0xC5b8A6C5fDF14f9744dB1C8595f49E42Ce23031a
SPCX, jaminan 0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa
- 0x10151e2ac82a820153520d9d77d56de1c84775e23b79bdc11e2e34282d9afa10 | LLTV 0,625 | oracle 0xb9BdE79161100a218D8B036CBf69cbcdFb71440a (pasar utama)
- 0x21ea2a012b888120e328775c2a7bf6fb4619cf4c4c631ad1c9b6db51f8882d5a | LLTV 0,625 | oracle 0x90805011F903b1d31CE2A3C6DBfDCCff282B30B4
SPY, jaminan 0x117cc2133c37B721F49dE2A7a74833232B3B4C0C
- 0xeb1739b2a69dd22a4285d366a06698a01018b37c24d2994fefe19cc72f313613 | LLTV 0,77 | oracle 0xae67AE490E82F186F34977Cb6ed117b2585ECf6F
AAPL, jaminan 0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9
- 0x947ae981cc823024ea00b602f6ea72d049cac05d66ef096198ceeb998651c175 | LLTV 0,625 | oracle 0xc03399C6b3179859f0104Be26AeE6F20F83589f3 (pasar utama)
- 0xcaa167af7ba0422c76424fae56167b7db25bf19f4f435215e6dd7d06a943bdac | LLTV 0,625 | oracle 0xA39F2c101bCc19aD5d0C7b83281F94a5ADe2a344
GOOGL, jaminan 0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3 (TIDAK ada di daftar XPRT; ditemukan Claude)
- 0x7408b08b03e05ffd2d21c797489a0e77a28e4bb36acb4e827c69e805d06272b4 | LLTV 0,77 | oracle 0x75e5f0E2Fa72E6633371868EC62Ddeaf534914D0
- 0xba01f6625137b692c5dd86afb8e654b4016d7b64e36dfca4124e84bef98bc4d2 | LLTV 0,625 | oracle 0xE8F50Ad9C0d52dd90c324d63Ae936681e6736B2D
Sisa 12 pasar di daftar memakai jaminan lain (LLTV 0,625 sampai 0,915) yang tidak dikenali Claude dan tidak ada di LAMPIRAN B; jangan diberi label, jangan ditampilkan sebelum jaminannya terverifikasi sebagai Stock Token kanonik lewat registry resmi.

C.2 STATE PASAR NVDA UTAMA (https://api.morpho.org/v0/blue/markets/4663:0xf5ff...6e4c/state, dibaca 24 Des 2026)
Field: chain_id, market_id, last_indexed_block 145301537, last_accrual_timestamp 1798075994 (24 Des 2026 01.33 UTC), total_supply_assets 97690380178, total_supply_shares 97353637982987763, total_borrow_assets 87987146593, total_borrow_shares 87645941500921551, fee_wad 0, rate_at_target_per_second_wad 457405823. Tidak ada field USD dan tidak ada APY. Desimal USDG 6, jadi supply sekitar 97.690,38 USDG dan borrow sekitar 87.987,15 USDG.
Turunan (hitungan Claude, BUKAN angka resmi; ujilah di Gerbang X): likuiditas = supply - borrow = 9.703,23 USDG; utilisasi = 90,07%; rate_at_target setahun = 457405823 / 1e18 x 31.536.000 = 1,442% (pada utilisasi sekitar target, borrow rate sekitar nilai ini; kurva penuh dari model IRM); supply rate perkiraan kasar = borrow x utilisasi x (1 - fee) = sekitar 1,30%.

C.3 VAULT steakUSDG (https://api.morpho.org/v1/vaults-v2/4663:0xBeEff033F34C046626B8D0A041844C5d1A5409dd/state, dibaca 24 Des 2026)
Field: chain_id, address, last_indexed_block "145301537", last_accrual_timestamp 1798076456, total_assets "597725348715718", total_supply "587614746430602081295508409", withdrawable_assets "86003939623980", allocated_assets "544764296512490", idle_assets "52961052203228", share_price_ray "1017206175213490790512347105". Tidak ada nama, simbol, USD, APY, fee, atau rincian alokasi. Dengan USDG berdesimal 6: total sekitar 597.725.348,72; withdrawable sekitar 86.003.939,62 (14,4% dari total); allocated sekitar 544.764.296,51; idle sekitar 52.961.052,20. Hubungan angka 3,50% dan 7% dari XPRT dengan vault ini BELUM dibaca ulang.

C.4 BORRO (dibaca Claude 24 Des 2026)
- /developers: lihat FAKTA nomor 4 di Bagian 0.
- /drip-rate.json: version 1; updatedAt 1798076455; block 145301542; drip 0x2bb82b74623df82135a06f737ed16323f9bc8115; startedAt 1791401581; stoppedAt 0; period 15724800; periods 4; endsAt 1854300781 (4 Okt 2028); nextHalving 1807126381 (7 Apr 2027); total 5e25 (50 juta token dengan 18 desimal); sent sekitar 1,131e25; perDay sekitar 1,4652e23; split stockLenders 6000 dan usdgLenders 4000 (basis poin); capBps 60000; price usd 0,000226334652463302 pada 1798076455; eligibleUsd stockLenders 16540,349224 dan usdgLenders 7536,618029; excluded 19; farms: satu hook dengan lent 0.
- /income-history.json: chain 4663; vault 0xF8e0ab443098c0738489B5BAFFbd32A1341F2289; days: 80 entri harian {t, block, cash}; pertama t 1791244800 (6 Okt 2026), block 81192829, cash 1; terakhir t 1798070400 (24 Des 2026 00.00 UTC), block 145247918, cash 1,0015378682199756. Catatan: ringkasan pembacaan otomatis awalnya salah menulis tanggal terakhir sebagai 29 November; konversi epoch yang benar adalah 24 Desember 2026. Selalu konversi epoch dengan kode, bukan dengan menebak.
- Turunan (hitungan Claude): +0,153787% selama 79 hari = sekitar 0,71% per tahun (bunga sederhana) atau 0,7125% (majemuk). Bandingkan dengan stats.json usdg.apy = 0,011072 (1,11%), yang menurut XPRT juga memasukkan hasil dari dana idle di Steakhouse USDG, dan dengan basis DefiLlama hampir 0 (hanya menghitung pasar Borro). Tiga angka ini mengukur hal yang berbeda; Metodologi harus menjelaskannya tanpa memilih salah satu sebagai "yang benar".

C.5 TEMUAN LAIN
- Halaman kontrak Robinhood (docs.robinhood.com/chain/contracts) tidak memuat alamat Stock Token secara statis: tabel dirender dinamis dari registry on-chain. XPRT mengambil alamat dari API resmi Robinhood dan eth_call. Alamat jaminan di 24 pasar Morpho cocok dengan alamat NVDA, SPCX, SPY, AAPL, GOOGL milik XPRT, yang menambah keyakinan tetapi bukan pengganti pencocokan dengan registry resmi di Gerbang X.
- Riset awal Claude (riset-stock-token-yield-dashboard.md) menulis bahwa "uang sebenarnya ada di Morpho" dengan merujuk TVL Morpho Blue sekitar $604 juta. Setelah state dibaca: TVL itu didominasi vault USDG (steakUSDG sekitar $598 juta), sedangkan pasar Blue berjaminan Stock Token berukuran puluhan sampai ratusan ribu dolar, atau lebih kecil. Koreksi ini sudah tercermin di FAKTA nomor 2 dan 3 dan di aturan kolom Ukuran pasar.
- XPRT tidak mencantumkan pasar GOOGL di Morpho; ada dua (lihat C.1).
- Klaim XPRT yang belum dibaca ulang Claude: alamat dan multiplier token individual selain yang dicocokkan di atas, semua alamat feed Chainlink, perilaku feed saat tutup, 7% Robinhood Earn, 3,50% dan 6,98%, rincian adaptor DefiLlama, daftar penyedia RPC, batas laju Morpho, tenggat GraphQL. Semuanya masuk Gerbang X.
