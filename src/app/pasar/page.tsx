import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketDetail } from "@/components/market-detail";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Detail pasar",
  description: "Basis, reward, ukuran, likuiditas withdraw, riwayat, dan sumber satu pasar Stock Token di Robinhood Chain.",
};

/**
 * Tujuan: memeriksa satu pasar sampai ke sumbernya. Aksi utama: membuka protokol asal.
 * Pertanyaan tanpa scroll: berapa rate-nya, bisa ditarik berapa, dari mana dan kapan datanya.
 */
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="wrap page-head">
          <h1>Detail pasar</h1>
          <p>{copy.loading}</p>
          <p>{copy.disclaimer}</p>
        </div>
      }
    >
      <MarketDetail />
    </Suspense>
  );
}
