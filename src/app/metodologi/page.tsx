import type { Metadata } from "next";
import { brand } from "@config/brand";
import { ExcludedCount, SourceTable } from "@/components/source-table";
import { OutLink } from "@/components/ui";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Metodologi dan sumber",
  description: "Arti setiap kolom, rumus, jeda pembaruan, ambang data basi, dan hal yang belum diketahui.",
  alternates: { canonical: "/metodologi" },
};

/**
 * Tujuan: memungkinkan siapa pun memeriksa ulang angka. Aksi utama: membuka sumber.
 * Pertanyaan tanpa scroll: dari mana datanya, seberapa sering diperbarui, kapan dianggap basi.
 */
export default function Page() {
  const n = brand.name;
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Metodologi dan sumber</h1>
        <p>
          Angka bertanda <i className="num">s</i> diambil dari sumber. Angka bertanda <i className="num">h</i> dihitung {n} dengan rumus di halaman ini.
        </p>
      </div>
      <SourceTable />
      <div className="prose">
        <h2>Arti setiap kolom</h2>
        <ul>
          <li>
            <b>Basis.</b> Bunga dari peminjam, per tahun. Tidak pernah ditambah reward. Borro: field <code>apr</code>. Morpho: rata-rata supply APY 6 jam.
          </li>
          <li>
            <b>Reward.</b> {copy.reward} Untuk Borro, angkanya adalah estimasi Borro bagi deposit 1.000 USD tanpa pengganda.
          </li>
          <li>
            <b>Setelah fee.</b> Lending saham Borro dan pasar Morpho: sama dengan basis, karena angka sumbernya sudah setelah fee. Vault USDG Borro: dihitung {n}{" "}
            dari nilai share.
          </li>
          <li>
            <b>Ukuran pasar.</b> Total yang dipasok. Lihat kolom ini sebelum membaca rate: banyak pasar berisi kurang dari 1.000 USD.
          </li>
          <li>
            <b>Likuiditas withdraw.</b> {copy.liquidity}
          </li>
          <li>
            <b>Umur harga.</b> Waktu sejak feed harga saham terakhir diperbarui. {copy.closedMarket} Morpho tidak memberi angka ini.
          </li>
        </ul>

        <h2>Istilah</h2>
        <ul>
          <li>
            <b>Vault.</b> Kontrak yang mengumpulkan dana pemasok lalu meminjamkannya. <b>Nilai share</b> adalah harga satu bagian vault.
          </li>
          <li>
            <b>Utilisasi.</b> Bagian dana yang sedang dipinjam. Makin tinggi, makin sedikit yang bisa ditarik.
          </li>
          <li>
            <b>LLTV.</b> Batas nilai pinjaman terhadap jaminan. Di atasnya, jaminan dilikuidasi.
          </li>
          <li>
            <b>Yield.</b> Imbal hasil per tahun. Selalu perkiraan dari keadaan sekarang atau masa lalu, bukan janji.
          </li>
        </ul>

        <h2>Rumus yang dihitung {n}</h2>
        <ul>
          <li>
            <b>Ukuran, pinjaman, dan likuiditas saham Borro</b> = jumlah saham x harga referensi dari Borro.
          </li>
          <li>
            <b>Setelah fee, vault USDG Borro</b> = (nilai share terakhir / nilai share 7 hari sebelumnya - 1) / 7 x 365. Bunga sederhana, bukan angka resmi Borro,
            tidak termasuk $BORRO. Kosong bila riwayatnya basi.
          </li>
          <li>
            <b>Grafik riwayat vault USDG Borro</b> memakai rumus yang sama untuk setiap hari. Rata-rata 30 hari dan seluruh rentang hanya mengganti jumlah hari.
          </li>
          <li>
            <b>Likuiditas pasar Morpho</b> = USDG dipasok - USDG dipinjam. Situs Morpho bisa menampilkan angka lebih besar, karena menambahkan likuiditas yang bisa
            dipindahkan dari pasar lain.
          </li>
          <li>
            <b>Utilisasi</b> vault USDG Borro dan Morpho = dipinjam / dipasok.
          </li>
        </ul>

        <h2>Bagaimana kami tahu angka Borro sudah setelah fee</h2>
        <p>
          Pada 24 Desember 2026, dua saham punya pinjaman aktif: SPY dan COIN. Untuk keduanya, biaya pinjam x utilisasi x 90% sama dengan rate lending yang
          ditulis Borro. Faktor 90% cocok dengan performance fee vault 10%. Ini kesimpulan dari data, bukan pernyataan Borro.
        </p>

        <h2>Kapan data disebut basi</h2>
        <p>
          Umur dihitung dari waktu yang ditulis sumber, bukan dari waktu kami mengambilnya. Untuk Morpho, kami memakai waktu blok terakhir yang diindeks. Data yang
          lewat ambang, atau yang gagal diperbarui, tetap tampil dengan label &quot;Data basi&quot; dan menahan semua alert. Bila tidak ada salinan yang bisa
          dipakai, baris itu tidak tampil. Kami tidak pernah mengisi angka pengganti.
        </p>

        <h2>Mengapa angka USDG Borro berbeda-beda</h2>
        <p>Angka berikut mengukur hal yang berbeda. Kami tidak memilih salah satu sebagai yang benar.</p>
        <ul>
          <li>
            <b>Basis di Borro</b>, sekitar 1,11% pada 24 Desember 2026: termasuk hasil USDG yang diparkir di Steakhouse USDG.
          </li>
          <li>
            <b>Basis di DefiLlama</b>, hampir 0%: menghitung bunga dari pasar yang dipasok vault, lalu membaginya dengan seluruh isi vault. Dana yang diparkir di
            luar pasar itu tidak menambah hasil.
          </li>
          <li>
            <b>Setelah fee di sini</b>: perubahan nilai share yang sudah terjadi, bukan rate saat ini.
          </li>
          <li>
            <b>Reward di Borro</b>, sekitar 63% untuk deposit 1.000 USD: pembaginya hanya deposit yang berhak menerima reward.
          </li>
          <li>
            <b>Reward di DefiLlama</b> jauh lebih kecil: pembaginya seluruh isi vault, termasuk yang tidak berhak.
          </li>
        </ul>

        <h2>Pasar yang tidak ditampilkan</h2>
        <p>
          Hanya token yang alamatnya cocok dengan registry resmi Robinhood yang disebut Stock Token. <ExcludedCount /> tidak ditampilkan karena jaminannya di luar
          registry itu.
        </p>

        <h2>Yang belum kami ketahui</h2>
        <ul>
          <li>Alamat pool Sushi untuk SONY, SPOT, DKNG, dan HAS dari sumber primer.</li>
          <li>Metode resmi &quot;Proof of Yield&quot; Borro. Perhitungan kami adalah turunan sendiri.</li>
          <li>Apakah basis vault USDG Borro sudah dipotong fee. Sumber tidak menyatakannya.</li>
          <li>Reward pada pasar Morpho. Read API menyatakan APY-nya tidak termasuk reward.</li>
          <li>Umur feed harga di balik pasar Morpho.</li>
          <li>Riwayat rate lending saham Borro. {copy.historyMissing}</li>
          <li>Angka batas laju RPC publik Robinhood Chain.</li>
        </ul>

        <h2>Periksa sendiri</h2>
        <ul>
          <li>
            <OutLink href="https://borro.markets/developers">Dokumentasi data Borro</OutLink>
          </li>
          <li>
            <OutLink href="https://docs.morpho.org/developers/api/get-started/">Dokumentasi Morpho Read API</OutLink>
          </li>
          <li>
            <OutLink href="https://docs.robinhood.com/chain/contracts/">Daftar kontrak Robinhood Chain</OutLink>
          </li>
          <li>
            <OutLink href="https://docs.chain.link/data-feeds/tokenized-equity-feeds/robinhood">Feed harga Chainlink untuk Stock Token</OutLink>
          </li>
        </ul>
      </div>
    </div>
  );
}
