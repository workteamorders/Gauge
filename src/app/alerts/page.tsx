import type { Metadata } from "next";
import { Suspense } from "react";
import { Alerts } from "@/components/alerts";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Alerts",
  description: "Set rate change alerts without connecting a wallet. Stored on your device, checked while the page is open.",
  alternates: { canonical: "/alerts" },
};

/**
 * Tujuan: diberi tahu saat rate berubah. Aksi utama: menyimpan alert.
 * Pertanyaan tanpa scroll: kapan alert diperiksa, apa yang bisa dipantau, disimpan di mana.
 */
export default function Page() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Rate change alerts</h1>
        <p>No wallet and no account. Only fresh data can trigger an alert.</p>
      </div>
      <Suspense fallback={<p>{copy.loading}</p>}>
        <Alerts />
      </Suspense>
    </div>
  );
}
