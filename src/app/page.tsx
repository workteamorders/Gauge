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
        <h1>Stock Token markets, with a source for every number</h1>
        <p>Rates, size and withdrawable liquidity from lending markets on Robinhood Chain. Transactions stay with the original protocol.</p>
      </div>
      <SourceStatus />
      <MarketTable />
    </div>
  );
}
