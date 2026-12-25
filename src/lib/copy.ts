import { dateTime } from "./format";

/** Kalimat antarmuka. Terjemahan Inggris dari brief bagian 8; padanannya ada di docs/COPY.md dan diuji. */
export const copy = {
  fresh: (epoch: number, source: string) => `Data updated ${dateTime(epoch)} WITA from ${source}.`,
  stale: (epoch: number) => `Data stale since ${dateTime(epoch)} WITA. The numbers below may have changed.`,
  sourceError: (source: string) => `Data from ${source} cannot be fetched right now. Try again, or open ${source} directly.`,
  missing: "Not available from source.",
  unverified: "This source has not been verified and is not shown yet.",
  reward: "Token rewards are shown separately from the base rate. Their value changes with the reward token price and the amount deposited.",
  liquidity: "Withdrawable liquidity is an estimate at the time the data was read and can change.",
  alertHeld: "Alert on hold because the latest data is stale.",
  preview: "Preview. This dashboard only displays data and does not make transactions.",
  disclaimer:
    "Rates vary and are not guaranteed. Withdrawals depend on available liquidity and can be delayed. Past returns do not guarantee future returns. This dashboard is not financial advice and is not affiliated with Robinhood, Borro, Sushi, or Morpho.",
  loading: "Loading market data…",
  alertScope: "Alerts are only checked while this page is open.",
  closedMarket: "Stock prices do not update while the exchange is closed.",
  historyMissing: "History is not available from source.",
} as const;
