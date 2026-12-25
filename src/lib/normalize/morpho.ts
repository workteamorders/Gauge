import { tokenByAddress, USDG } from "../../../config/tokens";
import { EXPLORER_URL, MORPHO_APP, MORPHO_IRM, STEAK_USDG } from "../../../config/sources";
import { sanePair } from "../history";
import { toDecimal } from "../numbers";
import type { MorphoApy, MorphoMarket, MorphoState } from "../schema/morpho";
import type { NormalizedRow } from "../types";

const eq = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Hanya pasar yang jaminannya ada di registry Stock Token, pinjamannya USDG, dan IRM-nya dikenal. */
export function selectMarkets(all: readonly MorphoMarket[]): { selected: MorphoMarket[]; excluded: number } {
  const selected = all.filter(
    (m) => tokenByAddress(m.collateral_token) && eq(m.loan_token, USDG.address) && eq(m.irm_address, MORPHO_IRM),
  );
  return { selected, excluded: all.length - selected.length };
}

export function shortId(id: string): string {
  return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

export function normalizeMorphoMarket(
  market: MorphoMarket,
  state: MorphoState | null,
  apy: MorphoApy | null,
  sourceReadAt: number | null,
  fetchedAt: number,
): NormalizedRow {
  const token = tokenByAddress(market.collateral_token);
  if (!token) throw new Error("jaminan di luar registry");
  const pair = sanePair(apy?.supply_apy_averages["6h"] ?? null, apy?.borrow_apy_averages["6h"] ?? null);
  const supply = state?.total_supply_assets ?? null;
  const borrow = state?.total_borrow_assets ?? null;
  const usdg = (v: bigint | null) => (v === null ? null : toDecimal(v, USDG.decimals));
  /** Pinjaman tidak mungkin melebihi pasokan; bila terjadi, likuiditas tidak ditampilkan. */
  const free = supply === null || borrow === null || borrow > supply ? null : supply - borrow;
  const utilization = supply === null || borrow === null || supply === 0n ? null : Number((borrow * 1_000_000n) / supply) / 1_000_000;
  const feePct = state ? toDecimal(state.fee_wad, 18) * 100 : null;

  const notices: string[] = [];
  if (!state || !apy) notices.push("Sebagian data pasar ini gagal diambil dari Morpho.");
  if (pair.inconsistent) notices.push("Rata-rata borrow rate dari Morpho lebih kecil dari supply rate, jadi tidak ditampilkan.");

  return {
    id: `morpho:4663:${market.market_id}`,
    sourceId: "morpho",
    kind: "S3",
    symbol: token.symbol,
    name: token.name,
    variant: `LLTV ${(toDecimal(market.lltv_wad, 18) * 100).toLocaleString("id-ID")}%, ${shortId(market.market_id)}`,
    amountUnit: "USDG",
    baseRate: pair.supply,
    rewardRate: null,
    netRate: pair.supply,
    borrowRate: pair.borrow,
    utilization,
    supplied: usdg(supply),
    borrowed: usdg(borrow),
    withdrawable: usdg(free),
    sizeUsd: usdg(supply),
    feedAgeSeconds: null,
    priceUsd: null,
    lltv: toDecimal(market.lltv_wad, 18),
    suppliedTokens: null,
    borrowedTokens: null,
    withdrawableTokens: null,
    rewardToken: null,
    rewardStale: false,
    liquidityNote: "USDG yang belum dipinjam di pasar ini. Morpho bisa menampilkan angka lebih besar karena menghitung likuiditas dari pasar lain.",
    sourceReadAt,
    fetchedAt,
    meta: {
      baseRate: { origin: "sumber", note: "Supply APY rata-rata 6 jam, tidak termasuk reward." },
      netRate: {
        origin: "sumber",
        note: `Sama dengan basis: APY Morpho dihitung dari nilai share, jadi sudah setelah fee pasar${feePct === null ? "" : ` (${feePct.toLocaleString("id-ID")}%)`}.`,
      },
      rewardRate: { origin: "sumber", note: "Morpho menyatakan APY ini tidak termasuk reward dan tidak memberi angka reward per pasar." },
      borrowRate: { origin: "sumber", note: "Borrow APY rata-rata 6 jam." },
      utilization: { origin: "hitung", note: "USDG dipinjam / USDG dipasok." },
      supplied: { origin: "sumber" },
      sizeUsd: { origin: "sumber", note: "Dalam USDG." },
      borrowed: { origin: "sumber" },
      withdrawable: { origin: "hitung", note: "USDG dipasok dikurangi USDG dipinjam." },
      lltv: { origin: "sumber" },
    },
    links: {
      protocol: `${MORPHO_APP}/${market.market_id}`,
      protocolName: "Morpho",
      explorer: `${EXPLORER_URL}/address/${token.address}`,
    },
    notices,
  };
}

/** S4. Hanya dipanggil bila `features.steakUsdg` dinyalakan pemilik. */
export function normalizeSteakUsdg(
  state: { total_assets: bigint; withdrawable_assets: bigint; allocated_assets: bigint },
  apy: number | null,
  sourceReadAt: number | null,
  fetchedAt: number,
): NormalizedRow {
  const usdg = (v: bigint) => toDecimal(v, USDG.decimals);
  return {
    id: "morpho:steakusdg",
    sourceId: "morpho",
    kind: "S4",
    symbol: "USDG",
    name: "Steakhouse USDG (steakUSDG)",
    variant: "Vault USDG terkurasi. Alokasi tidak terbatas pada Stock Token.",
    amountUnit: "USDG",
    baseRate: apy !== null && apy < 0 ? null : apy,
    rewardRate: null,
    netRate: apy !== null && apy < 0 ? null : apy,
    borrowRate: null,
    utilization: null,
    supplied: usdg(state.total_assets),
    borrowed: null,
    withdrawable: usdg(state.withdrawable_assets),
    sizeUsd: usdg(state.total_assets),
    feedAgeSeconds: null,
    priceUsd: null,
    lltv: null,
    suppliedTokens: null,
    borrowedTokens: null,
    withdrawableTokens: null,
    rewardToken: null,
    rewardStale: false,
    liquidityNote: "Aset yang bisa ditarik saat data dibaca, menurut Morpho.",
    sourceReadAt,
    fetchedAt,
    meta: {
      baseRate: { origin: "sumber", note: "APY 6 jam setelah fee, tidak termasuk reward." },
      netRate: { origin: "sumber", note: "Morpho menyatakan APY vault sudah setelah fee." },
      supplied: { origin: "sumber" },
      sizeUsd: { origin: "sumber", note: "Dalam USDG." },
      withdrawable: { origin: "sumber" },
    },
    links: {
      protocol: "https://app.morpho.org/robinhood-chain",
      protocolName: "Morpho",
      explorer: `${EXPLORER_URL}/address/${STEAK_USDG}`,
    },
    notices: ["Vault USDG terkurasi. Alokasi tidak terbatas pada Stock Token."],
  };
}
