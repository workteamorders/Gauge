import { dateTime } from "./format";

/** Kalimat antarmuka dari brief bagian 8, kata demi kata. Diuji di tests/unit/copy.test.ts. */
export const copy = {
  fresh: (epoch: number, source: string) => `Data diperbarui ${dateTime(epoch)} WITA dari ${source}.`,
  stale: (epoch: number) => `Data basi sejak ${dateTime(epoch)} WITA. Angka di bawah mungkin sudah berubah.`,
  sourceError: (source: string) => `Data dari ${source} tidak bisa diambil sekarang. Coba lagi, atau buka ${source} langsung.`,
  missing: "Tidak tersedia dari sumber.",
  unverified: "Sumber ini belum diverifikasi dan belum ditampilkan.",
  reward: "Reward token ditampilkan terpisah dari base rate. Nilai reward berubah mengikuti harga token reward dan jumlah deposit.",
  liquidity: "Likuiditas withdraw adalah perkiraan saat data dibaca dan bisa berubah.",
  alertHeld: "Alert ditahan karena data terakhir basi.",
  preview: "Pratinjau. Dashboard ini hanya menampilkan data dan tidak melakukan transaksi.",
  disclaimer:
    "Rate berubah-ubah dan tidak dijamin. Penarikan bergantung pada likuiditas yang tersedia dan bisa tertunda. Imbal hasil masa lalu tidak menjamin imbal hasil berikutnya. Dashboard ini bukan nasihat keuangan dan tidak berafiliasi dengan Robinhood, Borro, Sushi, atau Morpho.",
  /** Dari brief bagian 5. */
  loading: "Memuat data pasar…",
  /** Dari spesifikasi Bagian 0. */
  alertScope: "Alert hanya diperiksa saat halaman ini terbuka.",
  closedMarket: "Harga saham tidak diperbarui saat bursa tutup.",
  historyMissing: "Riwayat tidak tersedia dari sumber.",
} as const;
