Spesifikasi MVP: Dashboard Yield & Lending Stock Tokens (Robinhood Chain)
Disusun oleh XPRT untuk dev Aldi, atas permintaan Fabio. Tanggal riset: 23 Desember 2026 (WITA).
Status: draf spesifikasi. Belum ada yang dibangun. Semua angka dan alamat di dokumen ini hanya dicantumkan bila ditemukan di sumber publik, dan tetap harus dicek ulang oleh dev sebelum build.

1. Ringkasan Riset & Verifikasi Sumber
1.1 Dua post X yang dirujuk
Post Borro (
x.com/Borromarkets/status/2135437519336690153), dibaca lewat alat X publik. Diposting 23 Des 2026 pukul 02.09 WITA. Isi lengkap:

"Make your stocks earn. Borro is the stock lending market for Robinhood Chain. Today we're launching Borro Income. Lend USDG through Borro Cash and track returns after fees with Proof of Yield. Rates vary. Withdrawals depend on liquidity."
Tautan: 
borro.markets

Yang terverifikasi dari post ini:

Borro menyebut dirinya "the stock lending market for Robinhood Chain".
Produk baru: Borro Income. Pengguna meminjamkan (lend) USDG melalui Borro Cash, lalu bisa melacak imbal hasil setelah fee dengan Proof of Yield.
Borro sendiri menulis disclaimer: "Rates vary. Withdrawals depend on liquidity."
Post HOOD Insider (
x.com/HoodInsiderHB/status/2135301315861352812), teks panjang dibaca dari note_tweet.text. Diposting 22 Des 2026 pukul 17.08 WITA. Judul: "Top 10 Robinhood Chain Lunches To Watch This Week" (tertulis "Lunches", kemungkinan maksudnya "Launches"). Butir yang relevan:

Butir 2: "@sushiswap adds tokenized stocks: Four tokenized-stock assets are now live and tradable on Sushi's Robinhood Chain deployment."
Butir lain di daftar yang sama: Longbow menerima $NVDA, $SPY, dan $SGOV sebagai jaminan; FablesFi menyediakan reward Merkl di pool QQQ/USDG, META/USDG, dan ANT/USDG; Clutch Markets memasukkan token saham Anthropic dan token saham lain ke reward harian.
Catatan penting: Sushi adalah tempat trading (DEX), bukan pasar lending. Post ini tidak menyebut yield atau lending. Pool Sushi relevan sebagai sumber likuiditas trading/keluar, bukan sebagai sumber yield lending.
1.2 Sumber publik lain yang dicek
Topik	Fakta terverifikasi	Sumber
Empat token saham baru di Sushi	Gambar resmi post Sushi menampilkan SONY (Sony Group), SPOT (Spotify), DKNG (DraftKings), HAS (Hasbro). Post Sushi asli 18 Des 2026 pukul 05.44 WITA: "4 new assets are live and tradable on Sushi."	
x.com/SushiSwap/status/2133679871297491142 ; 
aped.fi/app/news/four-tokenized-stocks-go-live-on-robinhood-chain-and-become-tradable-on-sushi-evt_d3a8786b54883651d76bfeea3f9043f5
Empat token yang sama menurut media	Spotify, Sony, DraftKings, Hasbro; total listing Stock Token di Robinhood Chain disebut lebih dari 200; Stock Token diterbitkan Robinhood Assets (Jersey) Limited sebagai efek utang ter-tokenisasi, tanpa hak kepemilikan saham.	
cryptobriefing.com/robinhood-chain-adds-four-stock-tokens
Cara kerja Borro	Setiap saham punya Morpho Vault V2 sendiri (contoh bNVDA, bSPY); tiap saham punya dua pasar Morpho Blue terisolasi (short meminjam saham; holder meminjam USDG dengan menjaminkan share vault). Harga memakai feed Chainlink, yang berhenti dari Jumat 20.00 sampai Minggu 20.00 waktu New York.	
borro.markets/insights/how-borro-runs-a-stock-market
Model fee Borro	Vault Borro menahan performance fee 10% dari yang dihasilkan lender; pembuka short membayar 0,10% dari nilai jual.	
borro.markets/contracts.json (bagian fees); 
borro.markets/insights/why-lend-or-borrow-on-borro
Likuiditas withdraw	"Stock on loan cannot be withdrawn until the short closes, so a fully lent vault makes you wait." Halaman utama: "Withdrawals depend on available liquidity. Borrowing and vault pauses can delay access."	
borro.markets/insights/why-lend-or-borrow-on-borro ; 
borro.markets
Reward $BORRO Drip	Reward terpisah dari fee lending, dibayar dalam $BORRO, dibagi 60% ke lender saham dan 40% ke lender USDG, vesting 30 hari, turun setengah tiap periode tertentu, dan nilainya berubah mengikuti harga $BORRO dan jumlah deposit.	
borro.markets/markets.json (bagian drip) ; 
borro.markets
Borro Income & Proof of Yield	Halaman utama: "You can also lend USDG through Borro Cash to fund stock-backed loans. Verify the vault's returns after fees with Proof of Yield." Skrip halaman membandingkan nilai share bUSDG antar snapshot harian, sudah termasuk fee vault dan kerugian, dan tidak termasuk $BORRO. Label likuiditas di tampilan: "Standard withdrawal (est.)" dan "Combined liquidity (est.)", dengan catatan estimasi bisa berubah.	
borro.markets ; 
borro.markets/income.js ; 
borro.markets/income-history.json
Data publik Borro untuk integrator	Halaman integrator menyebut /contracts.json (alamat, ABI, market id), /markets.json (harga, rate, yang bebas dipinjam), /prices.json. Saat dicek, /markets.json, /contracts.json, /stats.json, /drip-rate.json, dan /income-history.json menjawab HTTP 200; /caps.json menjawab 404.	
borro.markets/developers
Pasar Borro saat dicek	/markets.json memuat 28 simbol saham/ETF (antara lain SPY, QQQ, NVDA, TSLA, AAPL, META, SGOV, TSM). /contracts.json hanya memuat 12 simbol dan dibuat 4 Nov 2026, jadi registry itu lebih lama. Jumlah pasar bisa berubah.	
borro.markets/markets.json ; 
borro.markets/contracts.json
Status audit Borro	Registry menulis "No outside audit yet. Internal adversarial reviews only."	
borro.markets/contracts.json (bagian audit)
Jaringan	Chain ID 4663 (hex 0x1237); gas ETH; explorer Blockscout di robinhoodchain.blockscout.com; RPC publik 
rpc.mainnet.chain.robinhood.com. Dicek langsung: RPC publik menjawab eth_chainId = 0x1237, explorer menjawab HTTP 200.	Cuplikan hasil pencarian "Connecting to Robinhood Chain" dari dokumentasi Robinhood Chain; 
blockhash.xyz/docs/network
Batas RPC publik	Menurut Blockhash, dokumentasi Robinhood menyebut RPC publik dibatasi lajunya (rate-limited) dan tidak untuk produksi.	
blockhash.xyz/docs/network


1.3 Yang belum terverifikasi (wajib dicek dev sebelum build)
Alamat kontrak pool Sushi untuk SONY, SPOT, DKNG, HAS, dan API publik Sushi untuk membaca likuiditas pool. Belum ditemukan di sumber yang dibuka.
Alamat resmi Stock Token SONY, SPOT, DKNG, HAS. Belum ditemukan.
Pasar lending untuk SONY, SPOT, DKNG, HAS: tidak ada di daftar 28 simbol Borro saat dicek. Jangan diasumsikan ada.
Definisi resmi "Borro Cash" dan metode rinci "Proof of Yield": hanya deskripsi tampilan yang ditemukan; dokumentasi metode belum ditemukan.
Batas rate limit RPC publik dan API JSON Borro, serta izin pemakaian ulang data Borro oleh pihak ketiga. Belum ditemukan.
Data lending publik dari protokol lain (Longbow, dan lainnya): disebut di post ekosistem, tetapi endpoint-nya belum dicek.
Halaman dokumentasi resmi Robinhood Chain (docs.chain.robinhood.com) gagal dimuat dari sini; data jaringan di atas berasal dari cuplikan hasil pencarian dan sumber pihak ketiga, lalu dicocokkan dengan panggilan RPC langsung.

2. Tujuan Fitur & Pengguna
Dashboard read-only yang mengumpulkan pasar lending dan likuiditas Stock Token publik di Robinhood Chain dalam satu tampilan, sehingga pengguna bisa membandingkan rate setelah fee dan likuiditas withdraw tanpa membuka tiap protokol satu per satu, lengkap dengan alert saat rate berubah. Pengguna yang terbantu: holder Stock Token yang ingin mencari tempat mendapat yield, dan trader yang membandingkan rate serta kemudahan keluar antar pasar.

3. Sudut Pembeda vs Borro
Lintas protokol, bukan satu protokol. Borro hanya menampilkan pasar Borro. Dashboard ini dirancang untuk menampilkan Borro berdampingan dengan sumber lain begitu datanya terverifikasi (misalnya likuiditas trading di Sushi sebagai jalur keluar). Pada MVP, bila hanya Borro yang terverifikasi, tampilan tetap jujur menyebut cakupan sumbernya.
Perbandingan setelah fee dengan definisi yang sama. Tiap sumber bisa menghitung rate berbeda (base fee, reward token, metode pihak ketiga). Dashboard menampilkan base rate dan reward secara terpisah, dan menjelaskan definisi tiap angka, sehingga perbandingan tidak menyesatkan.
Riwayat, bukan hanya angka saat ini. Menampilkan riwayat rate dan riwayat imbal hasil setelah fee (misalnya dari snapshot Borro Income) supaya pengguna melihat seberapa sering rate berubah.
Likuiditas withdraw sebagai kolom utama. Pengguna melihat berapa yang bisa ditarik saat data dibaca, bukan hanya rate tertinggi.
Alert tanpa login dompet. Pengguna memasang ambang perubahan rate tanpa menghubungkan dompet.
Bukan pesaing untuk transaksi: dashboard tidak menerima deposit dan selalu menautkan ke protokol asal untuk bertransaksi.
4. Skenario Pengguna & Alur Langkah demi Langkah
Landing. Pengguna membuka dashboard dan melihat daftar pasar Stock Token yang tercakup, waktu pembaruan terakhir (WITA), status kesegaran data, dan disclaimer rate berubah-ubah.
Bandingkan pasar/pool. Pengguna mencari simbol (misalnya NVDA) atau menyaring berdasarkan jenis: lending saham, lending USDG (Borro Income/Borro Cash), atau likuiditas trading. Tabel bisa diurutkan menurut base rate, reward, atau likuiditas withdraw.
Lihat detail. Pengguna membuka satu pasar dan melihat: base rate, reward token (terpisah), estimasi rate setelah fee, riwayat, jumlah yang dipinjamkan/dipinjam, likuiditas yang tersedia untuk withdraw, sumber data, dan tautan ke protokol asal serta explorer.
Bandingkan berdampingan. Pengguna memilih dua sampai tiga pasar untuk dibandingkan dalam satu tabel.
Pasang alert. Pengguna memilih pasar, jenis perubahan (naik/turun melewati ambang, atau berubah lebih dari sekian poin), dan kanal notifikasi yang tidak memerlukan dompet. Alert tersimpan di perangkat pengguna.
Terima alert. Saat data baru melewati ambang, pengguna melihat notifikasi berisi nilai lama, nilai baru, waktu, dan sumber. Bila data basi, alert tidak dikirim dan status alert menjelaskan alasannya.
5. Semua State Layar & Komponen Utama
Komponen utama: header status data, kolom cari/saring, tabel perbandingan, kartu detail pasar, grafik riwayat, panel perbandingan, formulir alert, daftar alert, footer disclaimer.

State	Yang dilihat pengguna	Yang bisa dilakukan pengguna
Kosong	Belum ada pasar yang cocok dengan pencarian/saringan, atau belum ada alert tersimpan. Teks menjelaskan kenapa kosong dan apa langkah berikutnya.	Menghapus saringan, mencoba simbol lain, atau membuat alert pertama.
Memuat	Kerangka tabel dan kartu dengan teks "Memuat data pasar…"; angka lama tidak ditampilkan sebagai angka baru.	Menunggu; navigasi lain tetap bisa dipakai.
Galat	Pesan sumber mana yang gagal dan waktu percobaan terakhir. Tidak ada angka pengganti atau angka nol.	Menekan "Coba lagi", atau membuka sumber asli lewat tautan.
Sukses	Tabel dan detail terisi, dengan waktu pembaruan, label sumber tiap angka, dan penanda "data segar".	Menyaring, mengurutkan, membuka detail, membandingkan, memasang alert.
Nonaktif	Tombol atau kolom yang belum tersedia (misalnya sumber yang belum terverifikasi, kanal alert yang belum didukung) tampil redup dengan alasan tertulis, bukan disembunyikan tanpa penjelasan.	Membaca alasan; memakai fitur lain yang aktif.


State tambahan yang wajib ada:

Data basi: data terakhir yang berhasil dibaca tetap tampil, tetapi diberi label jelas "Data basi sejak [waktu] WITA", warna/ikon peringatan, dan tidak dipakai untuk memicu alert.
Sebagian sumber gagal: baris dari sumber yang gagal ditandai "tidak tersedia", sementara sumber lain tetap tampil.
6. Data & Sumbernya
Data	Sumber	Status verifikasi
Daftar pasar saham Borro, base rate lending, borrow fee, jumlah dipinjamkan/dipinjam, utilisasi, yang bebas dipinjam	
borro.markets/markets.json	Terverifikasi bisa dibaca (HTTP 200 saat dicek)
Vault USDG Borro (Borro Cash/Borro Income): rate, total, borrowed, ready_to_withdraw, estimated_combined_liquidity, keterangan sumber withdraw	
borro.markets/markets.json (bagian usdg)	Terverifikasi ada; arti tiap field harus dicocokkan dev dengan tampilan Borro
Riwayat nilai share vault untuk imbal hasil setelah fee	
borro.markets/income-history.json	Terverifikasi ada (snapshot harian)
Reward $BORRO Drip	
borro.markets/drip-rate.json	Terverifikasi ada; tampilkan terpisah dari base rate
Alamat kontrak dan market id	
borro.markets/contracts.json	Ada, tetapi lebih lama dari markets.json; cocokkan dengan on-chain
Pembacaan langsung on-chain (cadangan/pembanding)	RPC Robinhood Chain, chain ID 4663	RPC publik terverifikasi menjawab; batas lajunya harus dicek dev
Tautan explorer	
robinhoodchain.blockscout.com	Terverifikasi menjawab
Likuiditas pool trading Sushi untuk SONY, SPOT, DKNG, HAS	API/subgraph Sushi atau pembacaan pool on-chain	Perlu dicek dev; alamat pool belum ditemukan
Pasar lending protokol lain	Endpoint masing-masing	Perlu dicek dev


Aturan data:

Pisahkan angka: base rate (fee/bunga), reward token, dan estimasi setelah fee ditampilkan di kolom berbeda. Jangan menjumlahkan reward token ke base rate tanpa label.
Timestamp: setiap angka menyimpan waktu sumber (misalnya read_at dari Borro) dan waktu pengambilan oleh dashboard, ditampilkan dalam WITA.
Fail-closed: bila RPC/API gagal, menjawab format tak dikenal, atau data lebih tua dari ambang kesegaran yang ditetapkan dev dan disetujui pemilik, dashboard tidak menampilkan angka sebagai terkini. Ia menampilkan state galat atau data basi berlabel, dan alert ditahan.
Tanpa data karangan: bila sebuah field tidak ada di sumber, tampilkan "tidak tersedia", bukan nol atau perkiraan.
Perubahan skema: bila struktur JSON sumber berubah, data dari sumber itu dianggap gagal sampai pemetaan diperbarui.

7. Arsitektur Sistem & Batasan MVP Read-Only
Situs statis untuk antarmuka, ditambah satu fetcher/relay baca di sisi server yang mengambil data dari JSON publik Borro dan, bila perlu, membaca on-chain lewat RPC. Browser pengguna tidak memanggil RPC atau API pihak ketiga secara langsung.
Fetcher hanya membaca. Tidak menyimpan kunci privat, tidak menandatangani, tidak mengirim transaksi.
Caching dengan penanda kesegaran: hasil fetch disimpan sementara dengan waktu ambil; semua pengunjung dilayani dari cache yang sama supaya jumlah panggilan ke sumber tetap kecil dan berada dalam batas free-tier. Lama cache dan ambang "basi" ditetapkan dev setelah mengecek batas laju sumber, lalu disetujui pemilik.
RPC: RPC publik tidak untuk produksi menurut sumber pihak ketiga yang mengutip dokumentasi Robinhood; dev perlu memilih penyedia RPC dan mencatat batas free-tier-nya sebelum build.
Alert ringan tanpa login dompet:
Aturan alert (pasar, ambang, arah) disimpan di perangkat pengguna.
Pemeriksaan dilakukan oleh fetcher terjadwal terhadap data cache; bila data segar dan ambang terlewati, notifikasi dikirim lewat kanal yang tidak butuh dompet (misalnya notifikasi browser). Kanal lain (email, Telegram) hanya bila disetujui pemilik dan setelah biaya free-tier-nya dicek.
Bila alert disimpan hanya di perangkat, alert hanya bisa diperiksa saat ada proses latar yang diizinkan; batasan ini ditulis jujur di antarmuka.
Biaya: dijaga dalam free-tier hosting dan RPC; tidak ada komponen berbayar tanpa persetujuan pemilik.
Batasan akses: tidak ada input dompet, tidak ada formulir dana, tidak ada data pribadi selain yang dibutuhkan kanal alert (bila kanal itu dipilih).
8. Copy Antarmuka Jujur
Status segar: "Data diperbarui [waktu] WITA dari [nama sumber]."
Status basi: "Data basi sejak [waktu] WITA. Angka di bawah mungkin sudah berubah."
Galat sumber: "Data dari [nama sumber] tidak bisa diambil sekarang. Coba lagi, atau buka [nama sumber] langsung."
Field kosong: "Tidak tersedia dari sumber."
Sumber belum terverifikasi: "Sumber ini belum diverifikasi dan belum ditampilkan."
Reward: "Reward token ditampilkan terpisah dari base rate. Nilai reward berubah mengikuti harga token reward dan jumlah deposit."
Likuiditas: "Likuiditas withdraw adalah perkiraan saat data dibaca dan bisa berubah."
Alert tertahan: "Alert ditahan karena data terakhir basi."
Label status situs: "Pratinjau. Dashboard ini hanya menampilkan data dan tidak melakukan transaksi."
Disclaimer tetap (footer dan halaman detail): "Rate berubah-ubah dan tidak dijamin. Penarikan bergantung pada likuiditas yang tersedia dan bisa tertunda. Imbal hasil masa lalu tidak menjamin imbal hasil berikutnya. Dashboard ini bukan nasihat keuangan dan tidak berafiliasi dengan Robinhood, Borro, Sushi, atau Morpho."
9. Aksesibilitas & Responsif
Semua fungsi (cari, saring, urutkan, buka detail, bandingkan, pasang alert) bisa dijalankan hanya dengan keyboard; urutan Tab mengikuti urutan baca.
Fokus keyboard terlihat jelas di semua elemen interaktif.
Perubahan status (memuat, galat, basi, alert tersimpan) diumumkan ke pembaca layar lewat area status yang sesuai.
Status tidak disampaikan lewat warna saja; selalu ada teks atau ikon berlabel.
Tabel di lebar HP sekitar 390 px berubah menjadi kartu per pasar, tanpa gulir horizontal untuk isi utama.
Area sentuh minimal 44 x 44 px untuk tombol, saringan, dan kontrol alert.
Teks isi minimal 16 px; grafik riwayat punya ringkasan teks atau tabel pendamping.
10. Kriteria Selesai yang Bisa Diuji
Bila pengguna membuka landing dan data berhasil diambil, maka tabel pasar tampil bersama waktu pembaruan dalam WITA dan nama sumber.
Bila sumber data tidak menjawab atau menjawab format tak dikenal, maka dashboard menampilkan state galat untuk sumber itu tanpa angka pengganti.
Bila data terakhir lebih tua dari ambang kesegaran, maka data diberi label "Data basi sejak [waktu] WITA" dan tidak ditampilkan sebagai data terkini.
Bila satu sumber gagal dan sumber lain berhasil, maka baris sumber yang gagal ditandai "tidak tersedia" dan sumber lain tetap tampil.
Bila sebuah field tidak ada di sumber, maka ditampilkan "Tidak tersedia dari sumber", bukan nol.
Bila pasar memiliki reward token, maka base rate dan reward tampil di kolom terpisah.
Bila pengguna membuka detail pasar, maka likuiditas withdraw, riwayat, sumber data, dan tautan ke protokol asal serta explorer tampil.
Bila pengguna memasang alert tanpa menghubungkan dompet, maka alert tersimpan dan muncul di daftar alert.
Bila data segar melewati ambang alert, maka notifikasi memuat nilai lama, nilai baru, waktu WITA, dan sumber.
Bila data basi saat alert seharusnya diperiksa, maka alert tidak dikirim dan status alert menjelaskan bahwa alert ditahan karena data basi.
Bila pengguna hanya memakai keyboard, maka semua alur utama bisa diselesaikan dan fokus selalu terlihat.
Bila halaman dibuka di lebar sekitar 390 px, maka tidak ada gulir horizontal pada isi utama dan semua kontrol punya area sentuh minimal 44 x 44 px.
Bila halaman mana pun dibuka, maka disclaimer rate berubah-ubah, withdraw bergantung likuiditas, dan tidak ada jaminan yield tetap terlihat.
Bila dashboard berjalan, maka tidak ada tombol atau alur yang menghubungkan dompet, menandatangani, deposit, atau withdraw.
11. Di Luar Lingkup MVP
Eksekusi deposit, withdraw, borrow, short, atau swap.
Koneksi dompet, penandatanganan transaksi, atau pembacaan saldo dompet.
Kustodi dana dalam bentuk apa pun.
Janji atau proyeksi yield tetap, kalkulator keuntungan yang menyiratkan kepastian.
Peringkat "terbaik" antar protokol.
Sumber data yang belum terverifikasi (pool Sushi, protokol lending lain) sampai dev memverifikasinya.
Akun pengguna dan sinkronisasi alert antar perangkat.
12. Risiko & Hal Terbuka
Ketergantungan pihak ketiga: data utama bergantung pada JSON publik Borro, RPC, dan nantinya Sushi. Perubahan format, pembatasan akses, atau penghentian endpoint bisa membuat dashboard kosong. Perlu dicek apakah Borro mengizinkan pemakaian ulang datanya.
Data basi atau tidak konsisten: registry kontrak Borro lebih lama dari data pasar; rate berubah cepat. Penanda kesegaran dan fail-closed wajib.
Definisi rate berbeda: base APY, reward $BORRO, dan metode pihak ketiga menghasilkan angka berbeda; salah label bisa menyesatkan pengguna.
Risiko protokol asal: Borro menyatakan kontraknya belum diaudit pihak luar; Stock Token adalah efek utang ter-tokenisasi dengan risiko penerbit. Dashboard tidak boleh memberi kesan pasar tertentu bebas risiko.
Merek: nama dan logo Borro, Sushi, Robinhood hanya dipakai untuk menyebut sumber data secara faktual; jangan memberi kesan afiliasi atau dukungan.
Sushi bukan lending: menampilkan pool Sushi sebagai "yield" akan salah; bila ditampilkan, beri label likuiditas trading.
Batas free-tier: batas laju RPC publik dan API sumber belum diketahui; perlu dicek dev.
PERLU TINJAUAN HUKUM bila ke depan ditambah transaksi (deposit/withdraw lewat dashboard), tautan referral, atau insentif; juga terkait pembatasan Stock Token untuk pengguna tertentu (media menyebut rollout tidak mencakup pelanggan AS).
13. Kalimat Siap Tempel untuk Claude
"Susun prompt build sebagai penambahan fitur ini pada proyek Dashboard Yield & Lending Stock Tokens (Robinhood Chain), memakai standar Bagian 1 sampai 7 dari template milikku, dengan Bagian 0 dan Bagian 8 yang menang bila bertentangan, dan titik berhenti persetujuan setelah tiap tahap."
