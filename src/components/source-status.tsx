"use client";

import { copy } from "@/lib/copy";
import { dateTimeWita } from "@/lib/format";
import type { SourceInfo } from "@/lib/types";
import { coverage } from "@/lib/view";
import { useData } from "./data";
import { Icon } from "./icons";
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
            Last attempt {dateTimeWita(s.lastAttemptAt)}. <OutLink href={s.url}>Open {s.label}</OutLink>
          </>
        )}
      </p>
    </li>
  );
}

/**
 * Header status data. Sumber segar cukup satu baris; sumber bermasalah mendapat kalimat penuh di bawahnya.
 * Kalimat di aria-live hanya berubah saat status berubah, bukan tiap menit.
 */
export function SourceStatus() {
  const { snapshot, sources, loading, failedAt, refresh } = useData();
  const main = sources.filter((s) => s.role === "utama");
  const word = { ok: "fresh", stale: "stale", error: "unavailable", disabled: "inactive" } as const;
  const summary = main.map((s) => `${s.label} ${word[s.status]}`).join(", ");
  const trouble = main.filter((s) => s.status === "stale" || s.status === "error");
  return (
    <section className="sources" aria-label="Data status">
      <p className="sr" role="status">
        {summary ? `Data status: ${summary}.` : loading ? copy.loading : ""}
      </p>
      <div className="source-strip">
        <b>{coverage(snapshot) || (loading ? copy.loading : "No data yet")}</b>
        {main
          .filter((s) => s.status === "ok" || s.status === "disabled")
          .map((s) => (
            <span key={s.id} className="status" data-s={s.status}>
              <Icon name={s.status} />
              {s.status === "ok" ? sourceSentence(s) : `${s.label} inactive`}
            </span>
          ))}
        <Button variant="ghost" size="sm" icon="refresh" busy={loading} onClick={refresh}>
          Refresh data
        </Button>
      </div>
      {trouble.length > 0 && (
        <ul>
          {trouble.map((s) => (
            <SourceLine key={s.id} s={s} />
          ))}
        </ul>
      )}
      {failedAt !== null && (
        <Notice status="error">
          <p>
            This site&apos;s server is not responding. Last attempt {dateTimeWita(failedAt)}.{" "}
            {snapshot ? "The numbers below are the last data read successfully." : "There are no numbers to show yet."} No user funds are involved, because this
            site never touches funds.
          </p>
          <Button size="sm" onClick={refresh} busy={loading}>
            Try again
          </Button>
        </Notice>
      )}
    </section>
  );
}
