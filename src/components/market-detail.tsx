"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { brand } from "@config/brand";
import { copy } from "@/lib/copy";
import { dateTimeWita, money, percent } from "@/lib/format";
import { annualisedAll, annualisedFromShare } from "@/lib/history";
import type { HistorySeries, NormalizedRow, NumericField } from "@/lib/types";
import { kindLabel } from "@/lib/view";
import { buttonClass } from "./button-class";
import { HistoryChart } from "./chart";
import { useData, useHistory } from "./data";
import { fieldLabel, Figure, MarkKey, originLabel, originSentence } from "./figure";
import { Icon } from "./icons";
import { LampSplit, shareOf } from "./lamp";
import { sourceSentence } from "./source-status";
import { Button, EmptyState, Notice, OutLink, StatusBadge } from "./ui";

const shareFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 6, maximumFractionDigits: 6 });

/** Basis lebih dulu, reward dan setelah fee di bawahnya. Tidak pernah dijumlahkan. */
function Rates({ row }: { row: NormalizedRow }) {
  const { changed } = useData();
  const item = (f: NumericField, size: "big" | "mid") => (
    <div>
      <dt>{fieldLabel[f]}{f === "baseRate" ? " per year" : ""}</dt>
      <dd>
        <Figure row={row} field={f} size={size} changed={changed.has(`${row.id}:${f}`)} />
        {row.meta[f] && (row[f] !== null || f === "rewardRate") && <span className="why">{row[f] !== null ? originSentence(row, f) : row.meta[f].note}</span>}
      </dd>
    </div>
  );
  return (
    <dl className="rates">
      {item("baseRate", "big")}
      {item("netRate", "mid")}
      {item("rewardRate", "mid")}
    </dl>
  );
}

/** Satu kalimat yang menjawab "bisa ditarik berapa", hanya bila kedua angkanya ada. */
function Exit({ row }: { row: NormalizedRow }) {
  const { sizeUsd: size, withdrawable: free, amountUnit: unit } = row;
  const share = shareOf(free, size);
  return (
    <div className="exit">
      <h2>How much can leave right now</h2>
      {share !== null ? (
        <>
          <p className="lead">
            Of {money(size, unit)} supplied, <b>{money(free, unit)} is withdrawable</b> as of this reading.
          </p>
          <LampSplit
            share={share}
            lit={`Withdrawable ${percent(share)}`}
            dim={`${row.kind === "S2" ? "Not ready to withdraw" : "On loan"} ${percent(1 - share)}`}
          />
        </>
      ) : (
        <dl>
          {(["sizeUsd", "withdrawable"] as const).map((f) => (
            <div key={f}>
              <dt>{fieldLabel[f]}</dt>
              <dd>
                <Figure row={row} field={f} size="mid" />
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="small muted">
        {row.liquidityNote} {copy.liquidity}
      </p>
    </div>
  );
}

function ShareStats({ s }: { s: HistorySeries }) {
  const days = s.points.flatMap((p) => (p.second === null ? [] : [{ t: p.t, cash: p.second }]));
  const all = annualisedAll(days);
  const items: [string, number | null][] = [
    ["7-day average", annualisedFromShare(days, 7)],
    ["30-day average", annualisedFromShare(days, 30)],
    [`Full range, ${all.spanDays} days`, all.value],
  ];
  return (
    <dl className="figures">
      {items.map(([l, v]) => (
        <div key={l}>
          <dt>{l}</dt>
          <dd>
            <span className="fig fig-mid">{v === null ? <span className="fig-missing">{copy.missing}</span> : <span className="n">{percent(v)}</span>}</span>
            <span className="why">per year, {originLabel.hitung}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function History({ row }: { row: NormalizedRow }) {
  const h = useHistory();
  if (h.state === "memuat")
    return (
      <p role="status" className="muted">
        Loading history…
      </p>
    );
  if (h.state === "galat")
    return (
      <Notice status="error">
        <p>History cannot be fetched right now. The other numbers on this page are not affected.</p>
        <Button size="sm" onClick={h.retry}>
          Try again
        </Button>
      </Notice>
    );
  if (h.data === null) return null;
  const s = h.data.series.find((x) => x.rowId === row.id);
  const values = s?.points.flatMap((p) => (p.value === null ? [] : [p.value])) ?? [];
  if (!s || values.length < 2) return <p>{copy.historyMissing}</p>;
  const lo = percent(Math.min(...values));
  const hi = percent(Math.max(...values));
  const share = s.method === "borro-share";
  return (
    <>
      {s.status === "stale" && s.sourceReadAt !== null && <Notice status="stale">{copy.stale(s.sourceReadAt)}</Notice>}
      {share && <ShareStats s={s} />}
      <HistoryChart
        title={`${share ? "The 7-day average" : "Supply rate"} ${lo === hi ? `held at ${lo}` : `moved between ${lo} and ${hi}`} per year over ${values.length} days`}
        method={
          share
            ? `Calculated by ${brand.name} from the change in daily share value. Not an official Borro figure, excludes $BORRO.`
            : "From Morpho: a daily rolling average over a window set by Morpho, excludes rewards."
        }
        points={s.points}
        label={share ? "7-day average" : "Supply rate"}
        {...(share
          ? { raw: { label: "Share value", format: (p) => (p.second === null ? "Not available" : shareFormat.format(p.second)) } }
          : { secondLabel: "Borrow rate" })}
      />
    </>
  );
}

const extras: Record<string, NumericField[]> = {
  S1: ["borrowed", "utilization", "borrowRate", "suppliedTokens", "borrowedTokens", "withdrawableTokens", "priceUsd"],
  S2: ["borrowed", "utilization"],
  S3: ["borrowed", "utilization", "borrowRate", "lltv"],
  S4: [],
};

export function MarketDetail() {
  const id = useSearchParams().get("id");
  const { snapshot, rows, sources, loading, refresh } = useData();
  const row = rows.find((r) => r.id === id);
  const source = sources.find((s) => s.id === (row?.sourceId ?? id?.split(":")[0]));

  useEffect(() => {
    if (row) document.title = `${row.symbol}, ${kindLabel[row.kind]} | ${brand.name}`;
  }, [row]);

  const back = (
    <Link href="/" className="back">
      <Icon name="back" />
      All markets
    </Link>
  );

  if (!row) {
    const waiting = !snapshot && loading;
    return (
      <div className="wrap page-head">
        {back}
        <h1>{waiting ? "Market detail" : "This market cannot be shown"}</h1>
        {waiting ? (
          <>
            <p role="status">{copy.loading}</p>
            <p>{copy.disclaimer}</p>
            <div className="figures" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="sk sk-w3" />
              ))}
            </div>
          </>
        ) : source?.status === "error" || !snapshot ? (
          <Notice status="error">
            <p>{copy.sourceError(source?.label ?? "this site's server")} No substitute numbers are shown.</p>
            <Button size="sm" onClick={refresh} busy={loading}>
              Try again
            </Button>
          </Notice>
        ) : (
          <EmptyState
            title="This market is not on the list"
            action={
              <Link href="/" className={buttonClass("primary")}>
                See all markets
              </Link>
            }
          >
            The link may be wrong, or the source no longer lists this market.
          </EmptyState>
        )}
      </div>
    );
  }

  return (
    <div className="wrap">
      <div className="detail-head">
        <div>
          {back}
          <h1>{row.symbol}</h1>
          <p className="muted">
            {row.name}. {kindLabel[row.kind]} on {row.links.protocolName}
            {row.variant && <>. {row.variant}</>}
          </p>
        </div>
        <div className="actions">
          <Link className={buttonClass("primary")} href={`/alerts?id=${encodeURIComponent(row.id)}`}>
            <Icon name="bell" />
            Set an alert
          </Link>
          <Link className={buttonClass()} href={`/compare?ids=${encodeURIComponent(row.id)}`}>
            <Icon name="sort" />
            Compare
          </Link>
          <OutLink className={buttonClass()} href={row.links.protocol}>
            <Icon name="out" />
            Open on {row.links.protocolName}
          </OutLink>
        </div>
      </div>
      {source && source.status !== "ok" && <Notice status={source.status === "error" ? "error" : "stale"}>{sourceSentence(source)}</Notice>}

      <div className="answer">
        <Rates row={row} />
        <div className="answer-main">
          <Exit row={row} />
          <section className="chart-box" aria-label="History">
            <History row={row} />
          </section>
        </div>
      </div>

      <div className="provenance">
        {source && <StatusBadge status={source.status} />}
        {source && <span>{sourceSentence(source)}</span>}
        <span>Fetched by this site {dateTimeWita(row.fetchedAt)}.</span>
        <span>
          Price age: <Figure row={row} field="feedAgeSeconds" />
        </span>
        <OutLink href={row.links.explorer}>View contract on explorer</OutLink>
      </div>

      <section className="section">
        <h2>Every number for this market</h2>
        {row.notices.map((n) => (
          <Notice key={n} status="info">
            {n}
          </Notice>
        ))}
        <MarkKey />
        <table className="tbl plain collapse">
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col" className="r">
                Full value
              </th>
              <th scope="col">Origin and method</th>
            </tr>
          </thead>
          <tbody>
            {(["baseRate", "rewardRate", "netRate", "sizeUsd", "withdrawable", ...(extras[row.kind] ?? []), "feedAgeSeconds"] as NumericField[]).map((f) => (
              <tr key={f}>
                <th scope="row">{fieldLabel[f]}</th>
                <td className="r">
                  <Figure row={row} field={f} full />
                </td>
                <td className="small muted">{row[f] === null ? (row.meta[f]?.note ?? "The source does not give this number.") : originSentence(row, f)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="prose small">
          <p>
            {copy.reward} {copy.closedMarket}
          </p>
          <p>{copy.disclaimer}</p>
        </div>
      </section>
    </div>
  );
}
