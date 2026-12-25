import type { Metadata } from "next";
import { Suspense } from "react";
import { Alerts } from "@/components/alerts";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Alert",
  description: "Pasang alert perubahan rate tanpa menghubungkan dompet. Tersimpan di perangkat, diperiksa saat halaman terbuka.",
  alternates: { canonical: "/alert" },
};

/**
 * Tujuan: diberi tahu saat rate berubah. Aksi utama: menyimpan alert.
 * Pertanyaan tanpa scroll: kapan alert diperiksa, apa yang bisa dipantau, disimpan di mana.
 */
export default function Page() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Alert perubahan rate</h1>
        <p>Tanpa dompet dan tanpa akun. Alert hanya terpicu oleh data segar.</p>
      </div>
      <Suspense fallback={<p>{copy.loading}</p>}>
        <Alerts />
      </Suspense>
    </div>
  );
}
