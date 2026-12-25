export type SourceId = "borro" | "borro-drip" | "borro-stats" | "borro-income" | "morpho" | "sushi";
export type SourceStatus = "ok" | "stale" | "error" | "disabled";
export type Kind = "S1" | "S2" | "S3" | "S4" | "S5";
/** "sumber" = dibaca langsung dari sumber. "hitung" = dihitung situs ini, rumus di Metodologi. */
export type Origin = "sumber" | "hitung";

export interface SourceInfo {
  id: SourceId;
  label: string;
  url: string;
  role: "utama" | "pendukung";
  status: SourceStatus;
  /** Epoch detik UTC. */
  sourceReadAt: number | null;
  fetchedAt: number | null;
  lastAttemptAt: number | null;
  ageSeconds: number | null;
  staleAfter: number | null;
  message?: string;
}

export const numericFields = [
  "baseRate",
  "rewardRate",
  "netRate",
  "borrowRate",
  "utilization",
  "supplied",
  "borrowed",
  "withdrawable",
  "sizeUsd",
  "feedAgeSeconds",
  "priceUsd",
  "lltv",
  "suppliedTokens",
  "borrowedTokens",
  "withdrawableTokens",
] as const;
export type NumericField = (typeof numericFields)[number];

export interface FieldMeta {
  origin: Origin;
  note?: string;
}

export type RowNumbers = Record<NumericField, number | null>;

export interface NormalizedRow extends RowNumbers {
  id: string;
  sourceId: SourceId;
  kind: Kind;
  symbol: string;
  name: string;
  /** Pembeda bila satu simbol punya beberapa pasar. */
  variant: string | null;
  amountUnit: "USD" | "USDG";
  rewardToken: string | null;
  /** Reward berasal dari dataset yang basi. */
  rewardStale: boolean;
  liquidityNote: string | null;
  sourceReadAt: number | null;
  fetchedAt: number | null;
  meta: Partial<Record<NumericField, FieldMeta>>;
  links: { protocol: string; protocolName: string; explorer: string };
  notices: string[];
}

export interface Snapshot {
  version: 1;
  generatedAt: number;
  sources: SourceInfo[];
  rows: NormalizedRow[];
  /** Pasar yang ada di sumber tetapi token jaminannya tidak ada di registry. */
  excluded: { borro: number; morpho: number };
}

export interface HistoryPoint {
  t: number;
  value: number | null;
  second: number | null;
}

export interface HistorySeries {
  rowId: string;
  method: "borro-share" | "morpho-apy";
  status: SourceStatus;
  sourceReadAt: number | null;
  points: HistoryPoint[];
}

export interface HistoryPayload {
  version: 1;
  generatedAt: number;
  series: HistorySeries[];
}
