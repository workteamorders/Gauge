import type { N } from "./numbers";
import type { HistoryPoint } from "./types";

const YEAR_DAYS = 365;

/**
 * Imbal hasil tahunan sederhana dari perubahan nilai share.
 * (nilai akhir / nilai awal - 1) / jumlah hari x 365
 */
export function annualisedFromShare(days: readonly { t: number; cash: number }[], windowDays: number): N {
  const last = days.at(-1);
  if (!last) return null;
  const targetT = last.t - windowDays * 86400;
  const first = days.find((d) => d.t === targetT);
  if (!first) return null;
  return ((last.cash / first.cash - 1) / windowDays) * YEAR_DAYS;
}

/** Seluruh rentang yang tersedia. */
export function annualisedAll(days: readonly { t: number; cash: number }[]): { value: N; spanDays: number } {
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last || first === last) return { value: null, spanDays: 0 };
  const spanDays = (last.t - first.t) / 86400;
  return { value: ((last.cash / first.cash - 1) / spanDays) * YEAR_DAYS, spanDays };
}

/** Titik grafik: rata-rata 7 hari bergulir. `second` = nilai share mentah. Hari tanpa pembanding = null. */
export function shareSeries(days: readonly { t: number; cash: number }[]): HistoryPoint[] {
  return days.map((d, i) => ({ t: d.t, value: annualisedFromShare(days.slice(0, i + 1), 7), second: d.cash }));
}

/**
 * Pasangan APY dari Morpho. Bunga peminjam tidak mungkin lebih kecil dari bunga pemasok,
 * jadi pasangan seperti itu dianggap tidak konsisten dan angka peminjamnya dikosongkan.
 */
export function sanePair(supply: N, borrow: N): { supply: N; borrow: N; inconsistent: boolean } {
  const s = supply === null || supply < 0 ? null : supply;
  const b = borrow === null || borrow < 0 ? null : borrow;
  const inconsistent = s !== null && b !== null && b < s - 1e-9;
  return { supply: s, borrow: inconsistent ? null : b, inconsistent };
}
