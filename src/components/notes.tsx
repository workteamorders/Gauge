import { MISSING, dateTimeWita } from "@/lib/format";
import type { NormalizedRow, NumericField } from "@/lib/types";
import { fieldLabel, fieldText, originSentence } from "./figure";

/** Nomor kolom sama dengan baris nomor di kepala tabel. */
export const columnFields: readonly [number, NumericField][] = [
  [3, "baseRate"],
  [4, "rewardRate"],
  [5, "netRate"],
  [6, "sizeUsd"],
  [7, "withdrawable"],
  [8, "feedAgeSeconds"],
];

export function RowNotes({ row }: { row: NormalizedRow }) {
  return (
    <>
      <dl className="note-list">
        {columnFields.map(([no, f]) => {
          const m = row.meta[f];
          return (
            <div key={f}>
              <dt>
                <i>({no})</i> {fieldLabel[f]}: <span className="num">{row[f] === null ? "kosong" : fieldText(row, f)}</span>
              </dt>
              <dd>{row[f] === null ? `${MISSING} ${f === "rewardRate" && m?.note ? m.note : ""}` : originSentence(row, f)}</dd>
            </div>
          );
        })}
        <div>
          <dt>
            <i>(9)</i> Waktu
          </dt>
          <dd>
            Dibaca sumber {dateTimeWita(row.sourceReadAt)}, diambil {dateTimeWita(row.fetchedAt)}.
          </dd>
        </div>
      </dl>
      {row.notices.map((n) => (
        <p key={n} className="muted">
          {n}
        </p>
      ))}
    </>
  );
}
