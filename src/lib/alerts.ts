import type { NormalizedRow, SourceInfo } from "./types";

export type AlertMetric = "baseRate" | "netRate" | "rewardRate";
export type AlertKind = "naik" | "turun" | "ubah";
export type AlertStatus = "aktif" | "ditahan" | "terpicu";

export const metricLabel: Record<AlertMetric, string> = { baseRate: "Base rate", netRate: "After fees", rewardRate: "Reward" };

export interface AlertRule {
  id: string;
  rowId: string;
  label: string;
  metric: AlertMetric;
  kind: AlertKind;
  /** Pecahan. naik/turun: tingkat rate. ubah: selisih poin persentase. */
  threshold: number;
  /** Nilai pembanding: nilai terakhir (naik/turun) atau nilai saat alert dipasang (ubah). */
  reference: number | null;
  createdAt: number;
  status: AlertStatus;
  holdReason: string | null;
  hit: { from: number; to: number; at: number; source: string } | null;
}

export interface AlertFormInput {
  rowId: string;
  metric: AlertMetric;
  kind: AlertKind;
  threshold: string;
}

/** "3,5" atau "3.5" menjadi 0,035. Null bila tidak valid. */
export function parsePercent(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (!/^\d{1,5}(\.\d{1,4})?$/.test(t)) return null;
  const v = Number(t);
  return v > 0 && v <= 10000 ? v / 100 : null;
}

export const HELD_MISSING = "Alert on hold because this number is not available from source.";

/**
 * Evaluasi murni. Hanya data segar yang boleh memicu; data basi atau kosong menahan alert.
 * Mengembalikan daftar baru dan alert yang baru terpicu.
 */
export function evaluate(
  rules: readonly AlertRule[],
  rows: readonly NormalizedRow[],
  sources: readonly SourceInfo[],
  heldCopy: string,
  now: number,
): { rules: AlertRule[]; fired: AlertRule[] } {
  const fired: AlertRule[] = [];
  const next = rules.map((r): AlertRule => {
    if (r.status === "terpicu") return r;
    const hold = (holdReason: string): AlertRule => ({ ...r, status: "ditahan", holdReason });
    const row = rows.find((x) => x.id === r.rowId);
    const src = sources.find((s) => s.id === (row?.sourceId ?? r.rowId.split(":")[0]));
    if (src && src.status !== "ok") return hold(heldCopy);
    if (!row || !src) return hold(HELD_MISSING);
    if (r.metric === "rewardRate" && row.rewardStale) return hold(heldCopy);
    const value = row[r.metric];
    if (value === null) return hold(HELD_MISSING);
    const active: AlertRule = { ...r, status: "aktif", holdReason: null };
    if (r.reference === null) return { ...active, reference: value };
    const crossed =
      r.kind === "naik"
        ? r.reference < r.threshold && value >= r.threshold
        : r.kind === "turun"
          ? r.reference > r.threshold && value <= r.threshold
          : Math.abs(value - r.reference) >= r.threshold - 1e-12;
    if (!crossed) return r.kind === "ubah" ? active : { ...active, reference: value };
    const done: AlertRule = {
      ...active,
      status: "terpicu",
      hit: { from: r.reference, to: value, at: row.sourceReadAt ?? now, source: src.label },
    };
    fired.push(done);
    return done;
  });
  return { rules: next, fired };
}

/** Memasang ulang alert yang sudah terpicu, dengan pembanding baru. Tanpa nilai segar, alert langsung tertahan. */
export function rearm(rule: AlertRule, value: number | null, holdReason: string): AlertRule {
  return { ...rule, status: value === null ? "ditahan" : "aktif", holdReason: value === null ? holdReason : null, hit: null, reference: value };
}

/** Nilai sudah melewati ambang, jadi alert baru berbunyi setelah nilainya kembali lalu melewatinya lagi. */
export function alreadyPast(kind: AlertKind, value: number | null, threshold: number | null): boolean {
  if (value === null || threshold === null) return false;
  return kind === "naik" ? value >= threshold : kind === "turun" ? value <= threshold : false;
}

export function isAlertRule(v: unknown): v is AlertRule {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.rowId === "string" &&
    typeof r.label === "string" &&
    typeof r.threshold === "number" &&
    typeof r.createdAt === "number" &&
    ["naik", "turun", "ubah"].includes(r.kind as string) &&
    ["baseRate", "netRate", "rewardRate"].includes(r.metric as string) &&
    ["aktif", "ditahan", "terpicu"].includes(r.status as string)
  );
}
