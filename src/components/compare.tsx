"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { copy } from "@/lib/copy";
import { dateTimeWita } from "@/lib/format";
import type { NormalizedRow, NumericField } from "@/lib/types";
import { arrange, defaultFilter, defaultSort, kindLabel, rowTitle } from "@/lib/view";
import { useData } from "./data";
import { fieldLabel, Figure, MarkKey } from "./figure";
import { detailHref, MAX_PICK } from "./market-table";
import { Button, EmptyState, Notice, SelectField, StatusBadge } from "./ui";

const fields: NumericField[] = ["baseRate", "rewardRate", "netRate", "sizeUsd", "withdrawable", "borrowed", "utilization", "borrowRate", "lltv", "feedAgeSeconds"];

export function CompareTable({ rows, onRemove, status }: { rows: NormalizedRow[]; onRemove?: (id: string) => void; status: (r: NormalizedRow) => React.ReactNode }) {
  return (
    <table className="tbl plain compare" data-cols={rows.length}>
      <caption>
        <b>Tabel 2. Perbandingan berdampingan</b>
        <span>Urutan mengikuti pilihan, bukan peringkat.</span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Atribut</th>
          {rows.map((r) => (
            <th key={r.id} scope="col" className="market-row">
              <Link href={detailHref(r.id)} prefetch={false}>
                <span className="sym">{r.symbol}</span>
                <span className="desc">
                  {kindLabel[r.kind]}
                  {r.variant && `. ${r.variant}`}
                </span>
              </Link>
              {onRemove && (
                <Button variant="ghost" size="sm" icon="close" onClick={() => onRemove(r.id)} aria-label={`Keluarkan ${rowTitle(r)}`}>
                  Keluarkan
                </Button>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {fields.map((f) => (
          <tr key={f}>
            <th scope="row">{fieldLabel[f]}</th>
            {rows.map((r) => (
              <td key={r.id}>
                <Figure row={r} field={f} />
              </td>
            ))}
          </tr>
        ))}
        <tr>
          <th scope="row">Sumber dan waktu</th>
          {rows.map((r) => (
            <td key={r.id} className="small">
              {status(r)}
              <br />
              {dateTimeWita(r.sourceReadAt)}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

export function Compare() {
  const params = useSearchParams();
  const router = useRouter();
  const { rows, sources, snapshot, loading, refresh } = useData();
  const ids = [...new Set((params.get("ids") ?? "").split(",").filter(Boolean))].slice(0, MAX_PICK);
  const chosen = ids.flatMap((id) => rows.find((r) => r.id === id) ?? []);
  const go = (next: string[]) => router.replace(next.length ? `/bandingkan?ids=${next.map(encodeURIComponent).join(",")}` : "/bandingkan", { scroll: false });
  const options = arrange(rows, defaultFilter, defaultSort).filter((r) => !ids.includes(r.id));

  if (!snapshot)
    return loading ? (
      <p role="status">{copy.loading}</p>
    ) : (
      <Notice status="error">
        <p>Data pasar belum bisa diambil. Tidak ada angka pengganti yang ditampilkan.</p>
        <Button size="sm" onClick={refresh}>
          Coba lagi
        </Button>
      </Notice>
    );

  return (
    <div className="stack">
      <div className="tools">
        <SelectField
          className="wide"
          label="Tambah pasar"
          value=""
          disabled={ids.length >= MAX_PICK}
          help={ids.length >= MAX_PICK ? `Paling banyak ${MAX_PICK} pasar. Keluarkan satu untuk mengganti.` : `${ids.length} dari ${MAX_PICK} terisi.`}
          onChange={(e) => e.target.value && go([...ids, e.target.value])}
        >
          <option value="">Pilih pasar</option>
          {options.map((r) => (
            <option key={r.id} value={r.id}>
              {rowTitle(r)}
            </option>
          ))}
        </SelectField>
      </div>
      {ids.length > chosen.length && <Notice status="error">Sebagian pasar yang dipilih sedang tidak tersedia dari sumbernya, jadi tidak ditampilkan.</Notice>}
      {chosen.length === 0 ? (
        <EmptyState title="Belum ada pasar yang dipilih">Pilih dua sampai tiga pasar dari daftar di atas, atau centang barisnya di tabel Pasar.</EmptyState>
      ) : (
        <>
          <MarkKey />
          <CompareTable
            rows={chosen}
            onRemove={(id) => go(ids.filter((x) => x !== id))}
            status={(r) => {
              const s = sources.find((x) => x.id === r.sourceId);
              return s ? (
                <>
                  {s.label} <StatusBadge status={s.status} />
                </>
              ) : null;
            }}
          />
          {chosen.length === 1 && <p>Pilih satu pasar lagi untuk membandingkan.</p>}
          <p className="small muted">
            {copy.reward} {copy.liquidity}
          </p>
        </>
      )}
    </div>
  );
}
