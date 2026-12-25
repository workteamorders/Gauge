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

const REWARD_NOTE = "Estimasi Borro untuk deposit 1.000 USD tanpa pengganda. Berubah mengikuti harga token reward dan deposit yang eligible.";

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
      liquidityNote: "Saham yang sedang dipinjam baru bisa ditarik setelah posisi short ditutup.",
      sourceReadAt: m.read_at,
      fetchedAt,
      meta: {
        baseRate: { origin: "sumber", note: "Angka Borro sudah dipotong performance fee 10%." },
        rewardRate: { origin: "sumber", note: REWARD_NOTE },
        netRate: { origin: "sumber", note: "Sama dengan basis, karena angka Borro sudah setelah fee." },
        borrowRate: { origin: "sumber", note: "Biaya pinjam per tahun yang dibayar pembuka short." },
        utilization: { origin: "sumber" },
        supplied: { origin: "hitung", note: "Jumlah saham dipasok x harga referensi." },
        sizeUsd: { origin: "hitung", note: "Jumlah saham dipasok x harga referensi." },
        borrowed: { origin: "hitung", note: "Jumlah saham dipinjam x harga referensi." },
        withdrawable: { origin: "hitung", note: "Saham yang bebas x harga referensi." },
        feedAgeSeconds: { origin: "sumber" },
        priceUsd: { origin: "sumber", note: "Feed Chainlink menurut Borro." },
        suppliedTokens: { origin: "sumber" },
        borrowedTokens: { origin: "sumber" },
        withdrawableTokens: { origin: "sumber" },
      },
      links: { protocol: BORRO, protocolName: "Borro", explorer: `${EXPLORER_URL}/address/${s.contracts.vault}` },
      notices: s.paused ? ["Borro menandai pasar ini dijeda: posisi short baru dihentikan."] : [],
    });
  }

  const u = m.usdg.lend;
  rows.push({
    id: "borro:usdg-vault",
    sourceId: "borro",
    kind: "S2",
    symbol: "USDG",
    name: "Vault USDG Borro (Borro Cash)",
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
    liquidityNote: "Likuiditas siap tarik saat data dibaca. Menurut Borro, dana dibayar dari USDG yang diparkir di Steakhouse USDG.",
    sourceReadAt: m.read_at,
    fetchedAt,
    meta: {
      baseRate: { origin: "sumber", note: "Termasuk hasil USDG yang diparkir di Steakhouse USDG. Sumber tidak menyatakan apakah sudah setelah fee." },
      rewardRate: { origin: "sumber", note: REWARD_NOTE },
      netRate: { origin: "hitung", note: "Perubahan nilai share harian selama 7 hari terakhir, disetahunkan. Bukan angka resmi Borro, tidak termasuk $BORRO." },
      utilization: { origin: "hitung", note: "USDG dipinjam / total USDG." },
      supplied: { origin: "sumber" },
      borrowed: { origin: "sumber" },
      withdrawable: { origin: "sumber" },
      sizeUsd: { origin: "sumber", note: "Dalam USDG." },
    },
    links: { protocol: BORRO, protocolName: "Borro", explorer: `${EXPLORER_URL}/address/${m.usdg.vault}` },
    notices: [
      "Menurut Borro, vault ini juga bisa meminjamkan ke pasar kredit agen AI (Agent Credit Lines). Kerugian di pasar itu ditanggung semua pemasok USDG.",
    ],
  });
  return { rows, excluded };
}
