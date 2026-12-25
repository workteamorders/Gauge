import type { Metadata } from "next";
import { brand } from "@config/brand";
import { ExcludedCount, SourceTable } from "@/components/source-table";
import { OutLink } from "@/components/ui";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Methodology and sources",
  description: "What each column means, the formulas, update intervals, stale thresholds, and what is still unknown.",
  alternates: { canonical: "/methodology" },
};

/**
 * Tujuan: memungkinkan siapa pun memeriksa ulang angka. Aksi utama: membuka sumber.
 * Pertanyaan tanpa scroll: dari mana datanya, seberapa sering diperbarui, kapan dianggap basi.
 */
export default function Page() {
  const n = brand.name;
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Methodology and sources</h1>
        <p>
          Numbers marked <i className="num">s</i> come from the source. Numbers marked <i className="num">c</i> are calculated by {n} with the formulas on this
          page.
        </p>
      </div>
      <SourceTable />
      <div className="prose">
        <h2>What each column means</h2>
        <ul>
          <li>
            <b>Base rate.</b> Interest paid by borrowers, per year. Rewards are never added to it. Borro: the <code>apr</code> field. Morpho: the 6-hour average
            supply APY.
          </li>
          <li>
            <b>Reward.</b> {copy.reward} For Borro, the figure is Borro&apos;s estimate for a 1,000 USD deposit with no multiplier.
          </li>
          <li>
            <b>After fees.</b> Borro stock lending and Morpho markets: same as the base rate, because the source figure is already after fees. Borro USDG vault:
            calculated by {n} from share value.
          </li>
          <li>
            <b>Market size.</b> Total supplied. Read this before the rate: many markets hold less than 1,000 USD.
          </li>
          <li>
            <b>Withdrawable.</b> {copy.liquidity}
          </li>
          <li>
            <b>Price age.</b> Time since the stock price feed last updated, shown on each market&apos;s page. {copy.closedMarket} Morpho does not provide this
            number.
          </li>
          <li>
            <b>Stock rows.</b> A stock with several markets shows the range of its rates and the size of its largest market. Markets with no figure are left
            out of the range. They are not counted as zero.
          </li>
        </ul>

        <h2>Terms</h2>
        <ul>
          <li>
            <b>Vault.</b> A contract that pools suppliers&apos; funds and lends them out. <b>Share value</b> is the price of one share of the vault.
          </li>
          <li>
            <b>Utilization.</b> The portion of funds currently on loan. The higher it is, the less can be withdrawn.
          </li>
          <li>
            <b>LLTV.</b> The limit on loan value against collateral. Above it, the collateral is liquidated.
          </li>
          <li>
            <b>Yield.</b> Return per year. Always an estimate from current or past conditions, not a promise.
          </li>
        </ul>

        <h2>Formulas used by {n}</h2>
        <ul>
          <li>
            <b>Borro stock size, loans and liquidity</b> = number of shares x Borro&apos;s reference price.
          </li>
          <li>
            <b>After fees, Borro USDG vault</b> = (latest share value / share value 7 days earlier - 1) / 7 x 365. Simple interest, not an official Borro figure,
            excludes $BORRO. Empty when the history is stale.
          </li>
          <li>
            <b>The Borro USDG vault history chart</b> uses the same formula for each day. The 30-day and full-range averages only change the number of days.
          </li>
          <li>
            <b>Morpho market liquidity</b> = USDG supplied - USDG borrowed. Morpho&apos;s site may show a larger number, because it adds liquidity that can be
            moved in from other markets.
          </li>
          <li>
            <b>Utilization</b> of the Borro USDG vault and Morpho = borrowed / supplied.
          </li>
        </ul>

        <h2>How we know Borro&apos;s figures are after fees</h2>
        <p>
          On 24 December 2026, two stocks had active loans: SPY and COIN. For both, borrow cost x utilization x 90% equals the lending rate Borro reports. The 90%
          matches the vault&apos;s 10% performance fee. This is our reading of the data, not a statement by Borro.
        </p>

        <h2>When data counts as stale</h2>
        <p>
          Age is measured from the time the source reports, not from when we fetched it. For Morpho, we use the time of the last indexed block. Data past its
          threshold, or data that failed to refresh, stays visible with a &quot;Stale&quot; label and puts every alert on hold. If there is no usable copy, the row
          is not shown. We never fill in substitute numbers.
        </p>

        <h2>Why Borro&apos;s USDG figures differ</h2>
        <p>These figures measure different things. We do not pick one as the right one.</p>
        <ul>
          <li>
            <b>Base rate on Borro</b>, about 1.11% on 24 December 2026: includes returns on USDG parked in Steakhouse USDG.
          </li>
          <li>
            <b>Base rate on DefiLlama</b>, close to 0%: counts interest from the markets the vault supplies, then divides it by everything in the vault. Funds
            parked outside those markets add no return.
          </li>
          <li>
            <b>After fees on this site</b>: the change in share value that has already happened, not the current rate.
          </li>
          <li>
            <b>Reward on Borro</b>, about 63% for a 1,000 USD deposit: divided only by deposits eligible for the reward.
          </li>
          <li>
            <b>Reward on DefiLlama</b> is much smaller: divided by everything in the vault, including deposits that are not eligible.
          </li>
        </ul>

        <h2>Markets we leave out</h2>
        <p>
          Only tokens whose address matches Robinhood&apos;s official registry are called Stock Tokens. <ExcludedCount /> left out because their collateral is not in
          that registry.
        </p>

        <h2>What we do not know yet</h2>
        <ul>
          <li>Sushi pool addresses for SONY, SPOT, DKNG and HAS from a primary source.</li>
          <li>Borro&apos;s official &quot;Proof of Yield&quot; method. Our calculation is our own derivation.</li>
          <li>Whether the Borro USDG vault&apos;s base rate is already net of fees. The source does not say.</li>
          <li>Rewards on Morpho markets. The Read API states that its APY excludes rewards.</li>
          <li>The age of the price feeds behind Morpho markets.</li>
          <li>Past lending rates for Borro stocks. {copy.historyMissing}</li>
          <li>The numeric rate limit of the public Robinhood Chain RPC.</li>
        </ul>

        <h2>Check it yourself</h2>
        <ul>
          <li>
            <OutLink href="https://borro.markets/developers">Borro data documentation</OutLink>
          </li>
          <li>
            <OutLink href="https://docs.morpho.org/developers/api/get-started/">Morpho Read API documentation</OutLink>
          </li>
          <li>
            <OutLink href="https://docs.robinhood.com/chain/contracts/">Robinhood Chain contract list</OutLink>
          </li>
          <li>
            <OutLink href="https://docs.chain.link/data-feeds/tokenized-equity-feeds/robinhood">Chainlink price feeds for Stock Tokens</OutLink>
          </li>
        </ul>
      </div>
    </div>
  );
}
