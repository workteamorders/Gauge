import type { Metadata } from "next";
import { OutLink } from "@/components/ui";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Risiko dan disclaimer",
  description: "Risiko protokol, penerbit Stock Token, likuiditas, dan feed harga, serta data apa yang disimpan situs ini.",
  alternates: { canonical: "/risiko" },
};

/**
 * Tujuan: menjelaskan apa yang bisa salah sebelum orang bertindak. Aksi utama: membaca.
 * Pertanyaan tanpa scroll: apakah ini nasihat, siapa yang berafiliasi, apa risiko terbesarnya.
 */
export default function Page() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Risiko dan disclaimer</h1>
        <p>{copy.disclaimer}</p>
      </div>
      <div className="prose">
        <h2>Protokol bisa gagal</h2>
        <p>
          Borro menulis bahwa kontraknya belum diaudit firma luar. Kesalahan kode, salah atur, atau kerugian pinjaman bisa mengurangi dana pemasok di protokol mana
          pun. Vault USDG Borro juga bisa meminjamkan ke pasar kredit agen AI, dan kerugian di sana ditanggung semua pemasok USDG.
        </p>
        <h2>Stock Token bukan saham</h2>
        <p>
          Stock Token diterbitkan Robinhood Assets (Jersey) Limited sebagai efek utang ter-tokenisasi. Pemegangnya tidak memiliki sahamnya dan menanggung risiko
          penerbit. Token ini tidak tersedia bagi US persons, dan aturan di wilayah lain bisa berbeda.
        </p>
        <h2>Dana bisa tertahan</h2>
        <p>
          Dana yang sedang dipinjam tidak bisa ditarik sampai dikembalikan. {copy.liquidity} Pasar kecil bisa habis oleh satu penarikan.
        </p>
        <h2>Harga saham berhenti saat bursa tutup</h2>
        <p>
          Feed harga tidak bergerak pada akhir pekan dan hari libur bursa, dan bisa dijeda saat aksi korporasi. Likuidasi tetap memakai harga terakhir, lalu harga
          bisa melompat saat bursa buka.
        </p>
        <h2>Pasar kecil membuat rate menyesatkan</h2>
        <p>Rate pada pasar berisi beberapa ratus dolar bisa berubah besar karena satu setoran. Karena itu ukuran pasar selalu tampil di samping rate.</p>
        <h2>Reward tidak sama dengan bunga</h2>
        <p>{copy.reward} Reward $BORRO juga cair bertahap selama 30 hari, menurut Borro.</p>
        <h2>Hukum bisa berubah</h2>
        <p>Status hukum Stock Token dan pasar lending di atasnya belum pasti di banyak negara. Periksa aturan di tempat Anda.</p>
        <h2 id="privasi">Privasi</h2>
        <p>
          Situs ini tidak punya akun, pelacak, analitik, atau kuki. Alert dan pilihan tampilan disimpan di peramban Anda dan tidak dikirim ke server. Untuk membatasi
          laju permintaan, server membaca alamat IP dan menyimpannya di memori paling lama sekitar satu menit. Penyedia hosting bisa punya catatan sendiri.
        </p>
        <h2>Nama pihak ketiga</h2>
        <p>
          Nama Robinhood, Borro, Morpho, Sushi, dan Chainlink dipakai hanya untuk menyebut sumber data. Tidak satu pun dari mereka memiliki, mendukung, atau bermitra
          dengan situs ini. <OutLink href="https://borro.markets/terms">Ketentuan Borro</OutLink> dan{" "}
          <OutLink href="https://morpho.org/terms-of-use/">ketentuan Morpho</OutLink> berlaku saat Anda memakai protokolnya.
        </p>
      </div>
    </div>
  );
}
