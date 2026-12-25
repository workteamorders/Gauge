import { z } from "zod";

const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
const marketId = z.string().regex(/^0x[0-9a-fA-F]{64}$/);
/** Angka on-chain dikirim sebagai teks. Diubah ke bigint, tidak pernah lewat float. */
const uint = z.string().regex(/^\d{1,60}$/).transform((s) => BigInt(s));
const blockNo = z.union([z.string().regex(/^\d+$/), z.number().int()]).transform((v) => Number(v));
/** Rata-rata APY bisa sedikit negatif karena pembulatan share; ditangani saat normalisasi. */
const apy = z.number().min(-1).max(100).nullable();

export const morphoMarkets = z.object({
  data: z
    .array(
      z.object({
        chain_id: z.literal(4663),
        market_id: marketId,
        loan_token: address,
        collateral_token: address,
        irm_address: address,
        lltv_wad: uint,
      }),
    )
    .max(1000),
});
export type MorphoMarket = z.output<typeof morphoMarkets>["data"][number];

export const morphoState = z.object({
  data: z.object({
    market_id: marketId,
    last_indexed_block: blockNo,
    total_supply_assets: uint,
    total_borrow_assets: uint,
    fee_wad: uint,
  }),
});
export type MorphoState = z.output<typeof morphoState>["data"];

export const morphoApy = z.object({
  data: z.object({
    market_id: marketId,
    last_indexed_block: blockNo,
    supply_apy_averages: z.object({ "6h": apy }),
    borrow_apy_averages: z.object({ "6h": apy }),
  }),
});
export type MorphoApy = z.output<typeof morphoApy>["data"];

export const morphoApyHistory = z.object({
  data: z.array(z.object({ timestamp: z.number().int().positive(), supply_apy: apy, borrow_apy: apy })).max(1000),
});
export type MorphoApyHistory = z.output<typeof morphoApyHistory>["data"];

export const morphoBlock = z.object({ data: z.object({ timestamp: z.number().int().positive() }) });

export const rpcBlock = z.object({
  result: z.object({ timestamp: z.string().regex(/^0x[0-9a-fA-F]+$/).transform((h) => Number.parseInt(h, 16)) }),
});

export const morphoVaultState = z.object({
  data: z.object({
    address,
    last_indexed_block: blockNo,
    total_assets: uint,
    withdrawable_assets: uint,
    allocated_assets: uint,
  }),
});
export const morphoVaultApy = z.object({ data: z.object({ apy, last_indexed_block: blockNo }) });
