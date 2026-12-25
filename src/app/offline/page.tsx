import type { Metadata } from "next";
import { buttonClass } from "@/components/button-class";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "Tidak ada koneksi", robots: { index: false } };

export default function Page() {
  return (
    <div className="wrap page-head">
      <h1>Tidak ada koneksi</h1>
      <EmptyState
        title="Perangkat ini sedang offline"
        action={
          <a className={buttonClass("primary")} href="/">
            Coba buka lagi
          </a>
        }
      >
        Angka lama sengaja tidak ditampilkan, supaya tidak terbaca sebagai data terkini. Alert yang tersimpan di perangkat ini tetap ada.
      </EmptyState>
    </div>
  );
}
