import Link from "next/link";
import { buttonClass } from "@/components/button-class";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="wrap page-head">
      <h1>Halaman ini tidak tersedia dari sumber</h1>
      <EmptyState
        title="Galat 404"
        action={
          <Link className={buttonClass("primary")} href="/">
            Lihat semua pasar
          </Link>
        }
      >
        Alamatnya mungkin salah ketik atau sudah dipindahkan. Seperti angka yang kosong, kami tidak menggantinya dengan perkiraan.
      </EmptyState>
    </div>
  );
}
