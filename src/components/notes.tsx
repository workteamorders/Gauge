import { MISSING, dateTimeWita } from "@/lib/format";
import type { NormalizedRow, NumericField } from "@/lib/types";
import { fieldLabel, fieldText, originSentence } from "./figure";

const noteFields: readonly NumericField[] = ["baseRate", "rewardRate", "netRate", "sizeUsd", "withdrawable", "feedAgeSeconds"];

export function RowNotes({ row, lit }: { row: NormalizedRow; lit?: NumericField | undefined }) {
  return (
    <>
      <dl className="note-list">
        {noteFields.map((f) => {
          const m = row.meta[f];
          return (
            <div key={f} data-lit={lit === f || undefined}>
              <dt>
                {fieldLabel[f]}: <span className="num">{row[f] === null ? "empty" : fieldText(row, f)}</span>
              </dt>
              <dd>{row[f] === null ? `${MISSING} ${f === "rewardRate" && m?.note ? m.note : ""}` : originSentence(row, f)}</dd>
            </div>
          );
        })}
        <div>
          <dt>Time</dt>
          <dd>
            Read by source {dateTimeWita(row.sourceReadAt)}, fetched {dateTimeWita(row.fetchedAt)}.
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
