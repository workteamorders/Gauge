import type { Kind, NormalizedRow, Snapshot, SourceInfo } from "./types";

export const kindLabel: Record<Kind, string> = {
  S1: "Lending saham",
  S2: "Lending USDG",
  S3: "Lending USDG, jaminan saham",
  S4: "Vault USDG terkurasi",
  S5: "Likuiditas trading",
};

/** Status dihitung ulang di klien dari waktu sumber, memakai jam server sebagai acuan. */
export function recompute(sources: readonly SourceInfo[], now: number): SourceInfo[] {
  return sources.map((s) => {
    if (s.status === "disabled" || s.status === "error" || s.sourceReadAt === null) return s;
    const ageSeconds = Math.max(0, now - s.sourceReadAt);
    const old = s.staleAfter !== null && ageSeconds > s.staleAfter;
    return { ...s, ageSeconds, status: s.status === "stale" || old ? "stale" : "ok" };
  });
}

export type SortKey = "symbol" | "baseRate" | "rewardRate" | "netRate" | "sizeUsd" | "withdrawable" | "feedAgeSeconds";
export interface Sort {
  key: SortKey;
  dir: "asc" | "desc";
}
export interface Filter {
  query: string;
  kind: "semua" | Kind;
  minSize: number;
}

export const defaultSort: Sort = { key: "symbol", dir: "asc" };
export const defaultFilter: Filter = { query: "", kind: "semua", minSize: 0 };

const neutral = (a: NormalizedRow, b: NormalizedRow) =>
  a.symbol.localeCompare(b.symbol, "id") || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id);

/** Nilai kosong selalu di akhir, apa pun arah urutannya, dan tidak pernah dianggap nol. */
export function arrange(rows: readonly NormalizedRow[], filter: Filter, sort: Sort): NormalizedRow[] {
  const q = filter.query.trim().toLowerCase();
  const out = rows.filter(
    (r) =>
      (filter.kind === "semua" || r.kind === filter.kind) &&
      (filter.minSize === 0 || (r.sizeUsd !== null && r.sizeUsd >= filter.minSize)) &&
      (q === "" || r.symbol.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)),
  );
  const sign = sort.dir === "asc" ? 1 : -1;
  return out.sort((a, b) => {
    if (sort.key === "symbol") return sign * a.symbol.localeCompare(b.symbol, "id") || neutral(a, b);
    const x = a[sort.key];
    const y = b[sort.key];
    if (x === null && y === null) return neutral(a, b);
    if (x === null) return 1;
    if (y === null) return -1;
    return sign * (x - y) || neutral(a, b);
  });
}

export function coverage(snapshot: Snapshot | null): string {
  if (!snapshot) return "";
  const names = snapshot.sources.filter((s) => s.role === "utama" && s.status !== "disabled").map((s) => s.label);
  return `Cakupan: ${names.join(" dan ")}`;
}

export const rowTitle = (r: NormalizedRow) => `${r.symbol}, ${kindLabel[r.kind]}${r.variant ? `, ${r.variant}` : ""}`;

/** Pemeriksaan bentuk minimal atas respons server sendiri; server sudah memvalidasi sumber dengan zod. */
export function isSnapshot(v: unknown): v is Snapshot {
  const s = v as Snapshot;
  return typeof v === "object" && v !== null && s.version === 1 && typeof s.generatedAt === "number" && Array.isArray(s.sources) && Array.isArray(s.rows);
}
