import { tokenByAddress } from "../../../config/tokens";
import { BORRO, EXPLORER_URL } from "../../../config/sources";
import { times } from "../numbers";
import type { BorroMarkets } from "../schema/borro";
import type { NormalizedRow } from "../types";

export interface RewardGate {
  /** false = drip-rate.json gagal, reward tidak ditampilkan. */
  available: boolean;
  stale: boolean;
}

const REWARD_NOTE = "Borro's estimate for a 1,000 USD deposit with no multiplier. Changes with the reward token price and eligible deposits.";

export function normalizeBorro(
  m: BorroMarkets,
  fetchedAt: number,
  gate: RewardGate,
  usdgNet7d: number | null,
): { rows: NormalizedRow[]; excluded: number } {
  let excluded = 0;
  const rows: NormalizedRow[] = [];
  const reward = (v: number | null) => (gate.available && m.drip.running ? v : null);

  for (const s of m.stocks) {
    const token = tokenByAddress(s.contracts.token);
    if (!token || token.symbol !== s.symbol) {
      excluded += 1;
      continue;
    }
    const supplied = times(s.lend.lent, s.price_usd);
    rows.push({
      id: `borro:${token.symbol}`,
      sourceId: "borro",
      kind: "S1",
      symbol: token.symbol,
      name: token.name,
      variant: null,
      amountUnit: "USD",
      baseRate: s.lend.apr,
      rewardRate: reward(m.drip.your_apr_on_1000_usd.stock_lenders),
      netRate: s.lend.apr,
      borrowRate: s.short?.rent_alone ?? null,
      utilization: s.lend.utilization,
      supplied,
      borrowed: times(s.lend.borrowed, s.price_usd),
      withdrawable: times(s.lend.free_to_short, s.price_usd),
      sizeUsd: supplied,
      feedAgeSeconds: s.feed_age_seconds,
      priceUsd: s.price_usd,
      lltv: null,
      suppliedTokens: s.lend.lent,
      borrowedTokens: s.lend.borrowed,
      withdrawableTokens: s.lend.free_to_short,
      rewardToken: "$BORRO",
      rewardStale: gate.stale,
      liquidityNote: "Shares out on loan can only be withdrawn after the short is closed.",
      sourceReadAt: m.read_at,
      fetchedAt,
      meta: {
        baseRate: { origin: "sumber", note: "Borro's figure is already net of its 10% performance fee." },
        rewardRate: { origin: "sumber", note: REWARD_NOTE },
        netRate: { origin: "sumber", note: "Same as the base rate, because Borro's figure is already after fees." },
        borrowRate: { origin: "sumber", note: "Yearly borrow cost paid by short sellers." },
        utilization: { origin: "sumber" },
        supplied: { origin: "hitung", note: "Shares supplied x reference price." },
        sizeUsd: { origin: "hitung", note: "Shares supplied x reference price." },
        borrowed: { origin: "hitung", note: "Shares borrowed x reference price." },
        withdrawable: { origin: "hitung", note: "Free shares x reference price." },
        feedAgeSeconds: { origin: "sumber" },
        priceUsd: { origin: "sumber", note: "Chainlink feed, as reported by Borro." },
        suppliedTokens: { origin: "sumber" },
        borrowedTokens: { origin: "sumber" },
        withdrawableTokens: { origin: "sumber" },
      },
      links: { protocol: BORRO, protocolName: "Borro", explorer: `${EXPLORER_URL}/address/${s.contracts.vault}` },
      notices: s.paused ? ["Borro marks this market as paused: no new shorts."] : [],
    });
  }

  const u = m.usdg.lend;
  rows.push({
    id: "borro:usdg-vault",
    sourceId: "borro",
    kind: "S2",
    symbol: "USDG",
    name: "Borro USDG vault (Borro Cash)",
    variant: null,
    amountUnit: "USDG",
    baseRate: u.apr,
    rewardRate: reward(m.drip.your_apr_on_1000_usd.usdg_lenders),
    netRate: usdgNet7d,
    borrowRate: null,
    utilization: u.total === null || u.borrowed === null || u.total === 0 ? null : u.borrowed / u.total,
    supplied: u.total,
    borrowed: u.borrowed,
    withdrawable: u.ready_to_withdraw,
    sizeUsd: u.total,
    feedAgeSeconds: null,
    priceUsd: null,
    lltv: null,
    suppliedTokens: null,
    borrowedTokens: null,
    withdrawableTokens: null,
    rewardToken: "$BORRO",
    rewardStale: gate.stale,
    liquidityNote: "Ready to withdraw when the data was read. According to Borro, withdrawals are paid from USDG parked in Steakhouse USDG.",
    sourceReadAt: m.read_at,
    fetchedAt,
    meta: {
      baseRate: { origin: "sumber", note: "Includes returns on USDG parked in Steakhouse USDG. The source does not say whether fees are already deducted." },
      rewardRate: { origin: "sumber", note: REWARD_NOTE },
      netRate: { origin: "hitung", note: "Change in daily share value over the last 7 days, annualised. Not an official Borro figure, excludes $BORRO." },
      utilization: { origin: "hitung", note: "USDG borrowed / total USDG." },
      supplied: { origin: "sumber" },
      borrowed: { origin: "sumber" },
      withdrawable: { origin: "sumber" },
      sizeUsd: { origin: "sumber", note: "In USDG." },
    },
    links: { protocol: BORRO, protocolName: "Borro", explorer: `${EXPLORER_URL}/address/${m.usdg.vault}` },
    notices: [
      "According to Borro, this vault can also lend to AI agent credit markets (Agent Credit Lines). Losses there fall on every USDG supplier.",
    ],
  });
  return { rows, excluded };
}
