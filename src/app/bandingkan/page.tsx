import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/compare";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Bandingkan",
  description: "Dua sampai tiga pasar Stock Token berdampingan, dengan baris atribut yang sama.",
  alternates: { canonical: "/bandingkan" },
};

/**
 * Tujuan: melihat perbedaan 2 sampai 3 pasar pada baris yang sama. Aksi utama: menambah pasar.
 * Pertanyaan tanpa scroll: apa yang dibandingkan, apa bedanya, seberapa segar datanya.
 */
export default function Page() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Bandingkan pasar</h1>
        <p>Dua sampai tiga pasar, baris yang sama, tanpa pemenang.</p>
      </div>
      <Suspense fallback={<p>{copy.loading}</p>}>
        <Compare />
      </Suspense>
    </div>
  );
}
