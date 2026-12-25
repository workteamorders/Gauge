import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/compare";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Compare",
  description: "Two or three Stock Token markets side by side, on the same rows.",
  alternates: { canonical: "/compare" },
};

/**
 * Tujuan: melihat perbedaan 2 sampai 3 pasar pada baris yang sama. Aksi utama: menambah pasar.
 * Pertanyaan tanpa scroll: apa yang dibandingkan, apa bedanya, seberapa segar datanya.
 */
export default function Page() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Compare markets</h1>
        <p>Two or three markets, the same rows, no winner.</p>
      </div>
      <Suspense fallback={<p>{copy.loading}</p>}>
        <Compare />
      </Suspense>
    </div>
  );
}
