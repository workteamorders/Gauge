import type { Kind, NormalizedRow, Snapshot, SourceInfo } from "./types";

export const kindLabel: Record<Kind, string> = {
  S1: "Stock lending",
  S2: "USDG lending",
  S3: "USDG lending, stock collateral",
  S4: "Curated USDG vault",
  S5: "Trading liquidity",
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
  a.symbol.localeCompare(b.symbol, "en") || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id);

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
    if (sort.key === "symbol") return sign * a.symbol.localeCompare(b.symbol, "en") || neutral(a, b);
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
  return `Coverage: ${names.join(" and ")}`;
}

export const rowTitle = (r: NormalizedRow) => `${r.symbol}, ${kindLabel[r.kind]}${r.variant ? `, ${r.variant}` : ""}`;

/** Pemeriksaan bentuk minimal atas respons server sendiri; server sudah memvalidasi sumber dengan zod. */
export function isSnapshot(v: unknown): v is Snapshot {
  const s = v as Snapshot;
  return typeof v === "object" && v !== null && s.version === 1 && typeof s.generatedAt === "number" && Array.isArray(s.sources) && Array.isArray(s.rows);
}

export interface Range {
  lo: number;
  hi: number;
}

/** Rentang nilai yang ada. Null bila tidak satu pun pasar punya angka; nilai kosong tidak dihitung sebagai nol. */
export function rangeOf(rows: readonly NormalizedRow[], field: "baseRate" | "netRate" | "rewardRate"): Range | null {
  const v = rows.flatMap((r) => (r[field] === null ? [] : [r[field]]));
  return v.length ? { lo: Math.min(...v), hi: Math.max(...v) } : null;
}

export interface Group {
  symbol: string;
  name: string;
  rows: NormalizedRow[];
  /** Pasar terbesar; dipakai untuk batang ukuran. Null bila semua ukuran kosong. */
  largest: NormalizedRow | null;
}

/** Mengelompokkan baris berurutan menurut simbol. Urutan masukan dipertahankan. */
export function groupBySymbol(rows: readonly NormalizedRow[]): Group[] {
  const map = new Map<string, NormalizedRow[]>();
  for (const r of rows) map.set(r.symbol, [...(map.get(r.symbol) ?? []), r]);
  return [...map].map(([symbol, list]) => ({
    symbol,
    name: list[0]!.name,
    rows: list,
    largest: list.reduce<NormalizedRow | null>((a, b) => (b.sizeUsd !== null && (a === null || b.sizeUsd > (a.sizeUsd ?? -1)) ? b : a), null),
  }));
}
