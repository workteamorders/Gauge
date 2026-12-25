"use client";

import { copy } from "@/lib/copy";
import { dateTimeWita } from "@/lib/format";
import type { SourceInfo } from "@/lib/types";
import { coverage } from "@/lib/view";
import { useData } from "./data";
import { Button, Notice, OutLink, StatusBadge } from "./ui";

export function sourceSentence(s: SourceInfo): string {
  if (s.status === "disabled") return copy.unverified;
  if (s.status === "error" || s.sourceReadAt === null) return copy.sourceError(s.label);
  return s.status === "stale" ? copy.stale(s.sourceReadAt) : copy.fresh(s.sourceReadAt, s.label);
}

export function SourceLine({ s }: { s: SourceInfo }) {
  return (
    <li className="source" data-s={s.status}>
      <b>{s.label}</b>
      <StatusBadge status={s.status} />
      <p>
        {sourceSentence(s)}
        {s.status === "error" && (
          <>
            {" "}
            Percobaan terakhir {dateTimeWita(s.lastAttemptAt)}. <OutLink href={s.url}>Buka {s.label}</OutLink>
          </>
        )}
      </p>
    </li>
  );
}

/** Header status data. Kalimat ringkas di aria-live hanya berubah saat status berubah, bukan tiap menit. */
export function SourceStatus() {
  const { snapshot, sources, loading, failedAt, refresh } = useData();
  const main = sources.filter((s) => s.role === "utama");
  const word = { ok: "segar", stale: "basi", error: "tidak tersedia", disabled: "nonaktif" } as const;
  const summary = main.map((s) => `${s.label} ${word[s.status]}`).join(", ");
  return (
    <section className="sources" aria-labelledby="status-judul">
      <div className="sources-head">
        <h2 id="status-judul">{coverage(snapshot) || "Status data"}</h2>
        <Button variant="ghost" size="sm" icon="refresh" busy={loading} onClick={refresh}>
          Perbarui data
        </Button>
      </div>
      <p className="sr" role="status">
        {summary ? `Status data: ${summary}.` : loading ? copy.loading : ""}
      </p>
      {main.length > 0 ? (
        <ul>
          {main.map((s) => (
            <SourceLine key={s.id} s={s} />
          ))}
        </ul>
      ) : (
        <p className="source">
          <span className="sk sk-w3" />
          <span className="sk sk-w3" />
          <span>{loading ? copy.loading : "Belum ada data."}</span>
        </p>
      )}
      {failedAt !== null && (
        <Notice status="error">
          <p>
            Server situs ini tidak menjawab. Percobaan terakhir {dateTimeWita(failedAt)}.{" "}
            {snapshot ? "Angka di bawah adalah data terakhir yang berhasil dibaca." : "Belum ada angka yang bisa ditampilkan."} Tidak ada dana pengguna
            yang terlibat, karena situs ini tidak menyentuh dana.
          </p>
          <Button size="sm" onClick={refresh} busy={loading}>
            Coba lagi
          </Button>
        </Notice>
      )}
    </section>
  );
}
