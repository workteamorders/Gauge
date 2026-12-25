"use client";

import { freshness } from "@config/freshness";
import { copy } from "@/lib/copy";
import { dateTimeWita, duration } from "@/lib/format";
import { useData } from "./data";
import { StatusBadge } from "./ui";

const rows = [
  ["borro", "borro-markets", "Borro, markets.json", "Verified readable. Documented.", 60],
  ["borro-stats", "borro-stats", "Borro, stats.json", "Verified readable. Documented.", 300],
  ["borro-drip", "borro-drip", "Borro, drip-rate.json", "Verified readable. In openapi.json, not on the developers page.", null],
  ["borro-income", "borro-income", "Borro, income-history.json", "Verified readable. Undocumented, more likely to change.", 86400],
  ["morpho", "morpho", "Morpho Read API", "Verified readable. Documented.", null],
] as const;

export function SourceTable() {
  const { sources, loading } = useData();
  return (
    <table className="tbl plain collapse">
      <caption>
        <b>Table 3. Data sources</b>
        <span>Stale thresholds are proposals awaiting owner approval.</span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Source</th>
          <th scope="col">Checked 24 December 2026</th>
          <th scope="col" className="r">
            Source updates
          </th>
          <th scope="col" className="r">
            Fetched every
          </th>
          <th scope="col" className="r">
            Stale after
          </th>
          <th scope="col">Status now</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([id, set, label, verified, every]) => {
          const s = sources.find((x) => x.id === id);
          return (
            <tr key={id}>
              <th scope="row">{label}</th>
              <td>{verified}</td>
              <td className="r num" data-label="Source updates">
                {every === null ? "Not stated" : duration(every)}
              </td>
              <td className="r num" data-label="Fetched every">
                {duration(freshness[set].ttl)}
              </td>
              <td className="r num" data-label="Stale after">
                {duration(freshness[set].staleAfter)}
              </td>
              <td>
                {s ? (
                  <>
                    <StatusBadge status={s.status} />
                    <br />
                    <span className="small muted">{s.sourceReadAt === null ? "Not read yet" : dateTimeWita(s.sourceReadAt)}</span>
                  </>
                ) : loading ? (
                  "Loading…"
                ) : (
                  "Not read yet"
                )}
              </td>
            </tr>
          );
        })}
        <tr>
          <th scope="row">Sushi</th>
          <td colSpan={4}>{copy.unverified} Pool addresses for SONY, SPOT, DKNG and HAS were not found in a primary source.</td>
          <td>
            <StatusBadge status="disabled" />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function ExcludedCount() {
  const { snapshot } = useData();
  if (!snapshot) return <>Some markets are</>;
  return (
    <>
      Right now {snapshot.excluded.morpho} Morpho markets and {snapshot.excluded.borro} Borro markets are
    </>
  );
}
