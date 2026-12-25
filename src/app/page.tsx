import type { Metadata } from "next";
import { MarketTable } from "@/components/market-table";
import { SourceStatus } from "@/components/source-status";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * Tujuan: membandingkan pasar Stock Token dalam satu tabel. Aksi utama: membuka satu pasar.
 * Pertanyaan tanpa scroll: seberapa segar datanya, pasar apa saja yang ada, bagaimana mencarinya.
 */
export default function Page() {
  return (
    <div className="wrap stack">
      <div className="page-head">
        <h1>Pasar Stock Token, dengan sumber di setiap angka</h1>
        <p>
          Rate, ukuran, dan likuiditas withdraw dari pasar lending di Robinhood Chain, untuk pemegang Stock Token dan trader. Bertransaksi tetap di protokol
          asalnya.
        </p>
      </div>
      <SourceStatus />
      <MarketTable />
    </div>
  );
}
