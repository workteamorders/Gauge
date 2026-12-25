"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { brand } from "@config/brand";
import { copy } from "@/lib/copy";
import { dateTimeWita, percent } from "@/lib/format";
import { annualisedAll, annualisedFromShare } from "@/lib/history";
import type { HistorySeries, NormalizedRow, NumericField } from "@/lib/types";
import { kindLabel } from "@/lib/view";
import { HistoryChart } from "./chart";
import { useData, useHistory } from "./data";
import { fieldLabel, Figure, originLabel, originSentence } from "./figure";
import { Icon } from "./icons";
import { sourceSentence } from "./source-status";
import { buttonClass } from "./button-class";
import { Button, EmptyState, Notice, OutLink, StatusBadge } from "./ui";

const shareFormat = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 6, maximumFractionDigits: 6 });

function Big({ row, fields, size }: { row: NormalizedRow; fields: NumericField[]; size: "big" | "mid" }) {
  const { changed } = useData();
  return (
    <dl className="figures">
      {fields.map((f) => (
        <div key={f}>
          <dt>{fieldLabel[f]}</dt>
          <dd>
            <Figure row={row} field={f} size={size} changed={changed.has(`${row.id}:${f}`)} />
            {row.meta[f] && (row[f] !== null || f === "rewardRate") && (
              <span className="why">
                {row[f] !== null ? originSentence(row, f) : row.meta[f].note}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ShareStats({ s }: { s: HistorySeries }) {
  const days = s.points.flatMap((p) => (p.second === null ? [] : [{ t: p.t, cash: p.second }]));
  const all = annualisedAll(days);
  const items: [string, number | null][] = [
    ["Rata-rata 7 hari", annualisedFromShare(days, 7)],
    ["Rata-rata 30 hari", annualisedFromShare(days, 30)],
    [`Seluruh rentang, ${all.spanDays} hari`, all.value],
  ];
  return (
    <dl className="figures">
      {items.map(([l, v]) => (
        <div key={l}>
          <dt>{l}</dt>
          <dd>
            <span className="fig fig-mid">{v === null ? <span className="fig-missing">{copy.missing}</span> : <span className="n">{percent(v)}</span>}</span>
            <span className="why">per tahun, {originLabel.hitung}</span>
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
        Memuat riwayat…
      </p>
    );
  if (h.state === "galat")
    return (
      <Notice status="error">
        <p>Riwayat tidak bisa diambil sekarang. Angka lain di halaman ini tidak terpengaruh.</p>
        <Button size="sm" onClick={h.retry}>
          Coba lagi
        </Button>
      </Notice>
    );
  if (h.data === null) return null;
  const s = h.data.series.find((x) => x.rowId === row.id);
  const values = s?.points.flatMap((p) => (p.value === null ? [] : [p.value])) ?? [];
  if (!s || values.length < 2) return <p>{copy.historyMissing}</p>;
  const lo = percent(Math.min(...values));
  const hi = percent(Math.max(...values));
  const same = lo === hi;
  const share = s.method === "borro-share";
  return (
    <>
      {s.status === "stale" && s.sourceReadAt !== null && <Notice status="stale">{copy.stale(s.sourceReadAt)}</Notice>}
      {share && <ShareStats s={s} />}
      <HistoryChart
        title={`${share ? "Rata-rata 7 hari" : "Supply rate"} ${same ? `tetap di ${lo}` : `bergerak antara ${lo} dan ${hi}`} per tahun selama ${values.length} hari`}
        method={
          share
            ? `Dihitung ${brand.name} dari perubahan nilai share harian, bukan angka resmi Borro, tidak termasuk $BORRO.`
            : "Dari Morpho: rata-rata bergulir harian yang jendelanya ditetapkan Morpho, tidak termasuk reward."
        }
        points={s.points}
        label={share ? "Rata-rata 7 hari" : "Supply rate"}
        {...(share
          ? { raw: { label: "Nilai share", format: (p) => (p.second === null ? "Tidak tersedia" : shareFormat.format(p.second)) } }
          : { secondLabel: "Borrow rate" })}
      />
    </>
  );
}

const extras: Record<string, NumericField[]> = {
  S1: ["supplied", "borrowed", "utilization", "borrowRate", "suppliedTokens", "borrowedTokens", "withdrawableTokens", "priceUsd"],
  S2: ["supplied", "borrowed", "utilization"],
  S3: ["supplied", "borrowed", "utilization", "borrowRate", "lltv"],
  S4: ["supplied"],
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
      Semua pasar
    </Link>
  );

  if (!row) {
    const waiting = !snapshot && loading;
    return (
      <div className="wrap page-head">
        {back}
        <h1>{waiting ? "Detail pasar" : "Pasar tidak bisa ditampilkan"}</h1>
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
            <p>{copy.sourceError(source?.label ?? "server situs ini")} Tidak ada angka pengganti yang ditampilkan.</p>
            <Button size="sm" onClick={refresh} busy={loading}>
              Coba lagi
            </Button>
          </Notice>
        ) : (
          <EmptyState
            title="Pasar ini tidak ada di daftar"
            action={
              <Link href="/" className={buttonClass("primary")}>
                Lihat semua pasar
              </Link>
            }
          >
            Tautan mungkin salah, atau sumber tidak lagi mencantumkan pasar ini.
          </EmptyState>
        )}
      </div>
    );
  }

  return (
    <div className="wrap">
      <div className="page-head">
        {back}
        <h1>{row.symbol}</h1>
        <p>
          {row.name}. {kindLabel[row.kind]}
          {row.variant && <>. {row.variant}</>}
        </p>
        {source && source.status !== "ok" && <Notice status={source.status === "error" ? "error" : "stale"}>{sourceSentence(source)}</Notice>}
      </div>
      <div className="detail">
        <div>
          <Big row={row} fields={["baseRate", "rewardRate", "netRate"]} size="big" />
          <Big row={row} fields={["sizeUsd", "withdrawable", "feedAgeSeconds"]} size="mid" />
        </div>
        <aside className="side" aria-label="Sumber dan tautan">
          {source && <StatusBadge status={source.status} />}
          {source && <p>{sourceSentence(source)}</p>}
          <p>Diambil situs ini {dateTimeWita(row.fetchedAt)}.</p>
          <p>{row.liquidityNote}</p>
          <OutLink className={buttonClass()} href={row.links.protocol}>
            <Icon name="out" />
            Buka di {row.links.protocolName}
          </OutLink>
          <OutLink className={buttonClass()} href={row.links.explorer}>
            <Icon name="out" />
            Lihat kontrak di explorer
          </OutLink>
          <Link className={buttonClass()} href={`/alert?id=${encodeURIComponent(row.id)}`}>
            <Icon name="bell" />
            Pasang alert
          </Link>
          <Link className={buttonClass()} href={`/bandingkan?ids=${encodeURIComponent(row.id)}`}>
            <Icon name="sort" />
            Bandingkan pasar ini
          </Link>
        </aside>
        <section className="section flush">
          <h2>Riwayat</h2>
          <History row={row} />
        </section>
      </div>

      <section className="section">
        <h2>Semua angka pasar ini</h2>
        {row.notices.map((n) => (
          <Notice key={n} status="info">
            {n}
          </Notice>
        ))}
        <table className="tbl plain collapse">
          <thead>
            <tr>
              <th scope="col">Angka</th>
              <th scope="col" className="r">
                Nilai penuh
              </th>
              <th scope="col">Asal dan metode</th>
            </tr>
          </thead>
          <tbody>
            {(["baseRate", "rewardRate", "netRate", ...(extras[row.kind] ?? []), "withdrawable", "feedAgeSeconds"] as NumericField[]).map((f) => (
              <tr key={f}>
                <th scope="row">{fieldLabel[f]}</th>
                <td className="r">
                  <Figure row={row} field={f} full />
                </td>
                <td className="small muted">
                  {row[f] === null ? (row.meta[f]?.note ?? "Sumber tidak memberi angka ini.") : originSentence(row, f)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="prose small">
          <p>{copy.reward}</p>
          <p>
            {copy.liquidity} {copy.closedMarket}
          </p>
          <p>{copy.disclaimer}</p>
        </div>
      </section>
    </div>
  );
}
