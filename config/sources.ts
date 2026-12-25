/** Host hulu adalah konstanta. Tidak ada input pengguna yang ikut membentuk URL. */
export const BORRO = "https://borro.markets";
export const MORPHO_PUBLIC = "https://api.morpho.org";
export const MORPHO_PRIVATE = "https://private.api.morpho.org";
export const RPC_PUBLIC = "https://rpc.mainnet.chain.robinhood.com";
export const EXPLORER_URL = "https://robinhoodchain.blockscout.com";
export const CHAIN_ID = 4663;

export const MORPHO_APP = "https://app.morpho.org/robinhood-chain/market";
export const STEAK_USDG = "0xBeEff033F34C046626B8D0A041844C5d1A5409dd";
export const BORRO_USDG_VAULT = "0xF8e0ab443098c0738489B5BAFFbd32A1341F2289";
export const MORPHO_IRM = "0x2BD3d5965B26B51814AC95127B2b80dD6CcC0fa1";

/** Paling banyak pasar Morpho per pembaruan, agar tetap di bawah 50 subrequest tingkat gratis Cloudflare. */
export const MORPHO_MAX_MARKETS = 21;

export const features = {
  /** S3: pasar Morpho Blue berjaminan Stock Token. */
  morpho: true,
  /** S4: vault steakUSDG. Tetap mati sampai pemilik menyetujui secara terpisah. */
  steakUsdg: false,
} as const;

/** S5: nonaktif sampai alamat pool terverifikasi dari sumber primer. */
export const sushiPending = ["DKNG", "HAS", "SONY", "SPOT"] as const;
