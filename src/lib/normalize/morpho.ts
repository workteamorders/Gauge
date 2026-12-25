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
  if (!state || !apy) notices.push("Some data for this market could not be fetched from Morpho.");
  if (pair.inconsistent) notices.push("Morpho's average borrow rate is lower than the supply rate, so it is not shown.");

  return {
    id: `morpho:4663:${market.market_id}`,
    sourceId: "morpho",
    kind: "S3",
    symbol: token.symbol,
    name: token.name,
    variant: `LLTV ${(toDecimal(market.lltv_wad, 18) * 100).toLocaleString("en-US")}%, ${shortId(market.market_id)}`,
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
    liquidityNote: "USDG not on loan in this market. Morpho may show a larger number because it counts liquidity from other markets.",
    sourceReadAt,
    fetchedAt,
    meta: {
      baseRate: { origin: "sumber", note: "6-hour average supply APY, excludes rewards." },
      netRate: {
        origin: "sumber",
        note: `Same as the base rate: Morpho derives APY from share value, so the market fee is already deducted${feePct === null ? "" : ` (${feePct.toLocaleString("en-US")}%)`}.`,
      },
      rewardRate: { origin: "sumber", note: "Morpho states that this APY excludes rewards and gives no reward figure per market." },
      borrowRate: { origin: "sumber", note: "6-hour average borrow APY." },
      utilization: { origin: "hitung", note: "USDG borrowed / USDG supplied." },
      supplied: { origin: "sumber" },
      sizeUsd: { origin: "sumber", note: "In USDG." },
      borrowed: { origin: "sumber" },
      withdrawable: { origin: "hitung", note: "USDG supplied minus USDG borrowed." },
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
    variant: "Curated USDG vault. Allocation is not limited to Stock Tokens.",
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
    liquidityNote: "Assets withdrawable when the data was read, according to Morpho.",
    sourceReadAt,
    fetchedAt,
    meta: {
      baseRate: { origin: "sumber", note: "6-hour APY after fees, excludes rewards." },
      netRate: { origin: "sumber", note: "Morpho states that vault APY is already after fees." },
      supplied: { origin: "sumber" },
      sizeUsd: { origin: "sumber", note: "In USDG." },
      withdrawable: { origin: "sumber" },
    },
    links: {
      protocol: "https://app.morpho.org/robinhood-chain",
      protocolName: "Morpho",
      explorer: `${EXPLORER_URL}/address/${STEAK_USDG}`,
    },
    notices: ["Curated USDG vault. Allocation is not limited to Stock Tokens."],
  };
}
