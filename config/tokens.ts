/**
 * Registry Stock Token. Dibaca 24 Desember 2026 dari API resmi Robinhood
 * (https://api.robinhood.com/rhj/assets, 216 aset, semua baris di bawah berstatus ACTIVE)
 * lalu dicocokkan di rantai dengan eth_call name(), symbol(), decimals(): 33 dari 33 cocok.
 * Alamat yang tidak ada di sini tidak pernah tampil sebagai Stock Token.
 * Cara memeriksa ulang: `pnpm verify:tokens`.
 */
export const registryReadAt = "2026-12-24";

export interface StockToken {
  symbol: string;
  name: string;
  address: `0x${string}`;
  decimals: 18;
}

export const stockTokens: readonly StockToken[] = [
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", address: "0x117cc2133c37B721F49dE2A7a74833232B3B4C0C", decimals: 18 },
  { symbol: "QQQ", name: "Invesco QQQ", address: "0xD5f3879160bc7c32ebb4dC785F8a4F505888de68", decimals: 18 },
  { symbol: "NVDA", name: "NVIDIA", address: "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC", decimals: 18 },
  { symbol: "TSLA", name: "Tesla", address: "0x322F0929c4625eD5bAd873c95208D54E1c003b2d", decimals: 18 },
  { symbol: "MSTR", name: "Strategy Inc.", address: "0xec262a75e413fAfD0dF80480274532C79D42da09", decimals: 18 },
  { symbol: "COIN", name: "Coinbase", address: "0x6330D8C3178a418788dF01a47479c0ce7CCF450b", decimals: 18 },
  { symbol: "PLTR", name: "Palantir Technologies", address: "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A", decimals: 18 },
  { symbol: "SPCX", name: "Space Exploration Technologies Corp. Class A Common Stock", address: "0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa", decimals: 18 },
  { symbol: "GME", name: "GameStop", address: "0x1b0E319c6A659F002271B69dB8A7df2F911c153E", decimals: 18 },
  { symbol: "AAPL", name: "Apple", address: "0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9", decimals: 18 },
  { symbol: "GOOGL", name: "Alphabet Class A", address: "0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3", decimals: 18 },
  { symbol: "MSFT", name: "Microsoft", address: "0xe93237C50D904957Cf27E7B1133b510C669c2e74", decimals: 18 },
  { symbol: "CRCL", name: "Circle Internet Group", address: "0xdF0992E440dD0be65BD8439b609d6D4366bf1CB5", decimals: 18 },
  { symbol: "USO", name: "United States Oil Fund", address: "0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344", decimals: 18 },
  { symbol: "GLD", name: "SPDR Gold Trust", address: "0xC9a981FEE1F9DEc688bb123ccDeCc63D0deBFC4e", decimals: 18 },
  { symbol: "META", name: "Meta Platforms", address: "0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35", decimals: 18 },
  { symbol: "MU", name: "Micron Technology", address: "0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD", decimals: 18 },
  { symbol: "AMZN", name: "Amazon", address: "0x12f190a9F9d7D37a250758b26824B97CE941bF54", decimals: 18 },
  { symbol: "SGOV", name: "iShares 0-3 Month Treasury Bond", address: "0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5", decimals: 18 },
  { symbol: "INTC", name: "Intel", address: "0xc72b96e0E48ecd4DC75E1e45396e26300BC39681", decimals: 18 },
  { symbol: "AMD", name: "AMD", address: "0x86923f96303D656E4aa86D9d42D1e57ad2023fdC", decimals: 18 },
  { symbol: "DELL", name: "Dell", address: "0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd", decimals: 18 },
  { symbol: "SNDK", name: "Sandisk Corporation", address: "0xB90A19fF0Af67f7779afF50A882A9CfF42446400", decimals: 18 },
  { symbol: "SLV", name: "iShares Silver Trust", address: "0x411eFb0E7f985935DAec3D4C3ebaEa0d0AD7D89f", decimals: 18 },
  { symbol: "CRWV", name: "CoreWeave", address: "0x5f10A1C971B69e47e059e1dC91901B59b3fB49C3", decimals: 18 },
  { symbol: "ORCL", name: "Oracle", address: "0xb0992820E760d836549ba69BC7598b4af75dEE03", decimals: 18 },
  { symbol: "NBIS", name: "Nebius Group", address: "0x9D9c6684F596F66a64C030B93A886D51Fd4D7931", decimals: 18 },
  { symbol: "TSM", name: "Taiwan Semiconductor Manufacturing", address: "0x58FfE4a942d3885bAa22D7520691F611EF09e7AA", decimals: 18 },
  { symbol: "SONY", name: "Sony", address: "0x8B8dAa9d27741528F567221eD724aBB963D9aB26", decimals: 18 },
  { symbol: "SPOT", name: "Spotify", address: "0x94e1c8e6009F4E4717388c02Bed4C08f1Fce7407", decimals: 18 },
  { symbol: "DKNG", name: "DraftKings", address: "0x0ef754390Ff70Ee1F2326B3be86f3E51BD0e425c", decimals: 18 },
  { symbol: "HAS", name: "Hasbro", address: "0x4CB1967BF60DEeb4BE4D3274dC319958EFF2f0AA", decimals: 18 },
];

export const USDG = {
  symbol: "USDG",
  name: "Global Dollar",
  address: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
  decimals: 6,
} as const;

const byAddress = new Map(stockTokens.map((t) => [t.address.toLowerCase(), t]));

export function tokenByAddress(address: string): StockToken | undefined {
  return byAddress.get(address.toLowerCase());
}
