import type { Metadata } from "next";
import { OutLink } from "@/components/ui";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Risk and disclaimer",
  description: "Protocol, Stock Token issuer, liquidity and price feed risks, plus what data this site keeps.",
  alternates: { canonical: "/risk" },
};

/**
 * Tujuan: menjelaskan apa yang bisa salah sebelum orang bertindak. Aksi utama: membaca.
 * Pertanyaan tanpa scroll: apakah ini nasihat, siapa yang berafiliasi, apa risiko terbesarnya.
 */
export default function Page() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Risk and disclaimer</h1>
        <p>{copy.disclaimer}</p>
      </div>
      <div className="prose">
        <h2>Protocols can fail</h2>
        <p>
          Borro states that no outside firm has audited its contracts. Code errors, bad configuration or loan losses can reduce suppliers&apos; funds on any
          protocol. The Borro USDG vault can also lend to AI agent credit markets, and losses there fall on every USDG supplier.
        </p>
        <h2>Stock Tokens are not shares</h2>
        <p>
          Stock Tokens are issued by Robinhood Assets (Jersey) Limited as tokenized debt securities. Holders do not own the underlying shares and carry the
          issuer&apos;s risk. The tokens are not available to US persons, and rules elsewhere may differ.
        </p>
        <h2>Funds can get stuck</h2>
        <p>
          Funds on loan cannot be withdrawn until they are returned. {copy.liquidity} A single withdrawal can empty a small market.
        </p>
        <h2>Stock prices stop when the exchange closes</h2>
        <p>
          Price feeds do not move on weekends and exchange holidays, and can be paused during corporate actions. Liquidations still use the last price, and the
          price can jump when the exchange opens.
        </p>
        <h2>Small markets make rates misleading</h2>
        <p>The rate on a market holding a few hundred dollars can swing on a single deposit. That is why market size always sits next to the rate.</p>
        <h2>Rewards are not interest</h2>
        <p>{copy.reward} According to Borro, $BORRO rewards also vest over 30 days.</p>
        <h2>The law can change</h2>
        <p>The legal status of Stock Tokens, and of the lending markets built on them, is unsettled in many countries. Check the rules where you live.</p>
        <h2 id="privacy">Privacy</h2>
        <p>
          This site has no accounts, trackers, analytics or cookies. Alerts and display choices are stored in your browser and are not sent to a server. To limit
          request rates, the server reads your IP address and keeps it in memory for about a minute. The hosting provider may keep its own logs.
        </p>
        <h2>Third-party names</h2>
        <p>
          The names Robinhood, Borro, Morpho, Sushi and Chainlink are used only to identify data sources. None of them owns, endorses or partners with this site.{" "}
          <OutLink href="https://borro.markets/terms">Borro&apos;s terms</OutLink> and <OutLink href="https://morpho.org/terms-of-use/">Morpho&apos;s terms</OutLink>{" "}
          apply when you use their protocols.
        </p>
      </div>
    </div>
  );
}
