import { z } from "zod";

/** Rate tahunan sebagai pecahan. Batas atas 100 = 10.000%, di atas itu data dianggap rusak. */
const rate = z.number().min(0).max(100);
const amount = z.number().min(0).max(1e15);
const share = z.number().min(0).max(1.000001);
const isoSeconds = z.iso.datetime({ offset: true }).transform((s) => Math.floor(Date.parse(s) / 1000));
const epoch = z.number().int().min(1_700_000_000).max(4_000_000_000);
const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/);

export const borroStock = z.object({
  symbol: z.string().min(1).max(12),
  price_usd: z.number().positive().max(1e9).nullable(),
  paused: z.boolean(),
  lend: z.object({
    apr: rate.nullable(),
    lent: amount.nullable(),
    borrowed: amount.nullable(),
    free_to_short: amount.nullable(),
    utilization: share.nullable(),
  }),
  short: z.object({ rent_alone: rate.nullable() }).nullable(),
  contracts: z.object({ token: address, vault: address, feed: address }),
  feed_age_seconds: z.number().int().min(0).nullable(),
});

export const borroMarkets = z.object({
  chain: z.object({ id: z.literal(4663) }),
  read_at: isoSeconds,
  stocks: z.array(borroStock).min(1).max(500),
  usdg: z.object({
    vault: address,
    lend: z.object({
      apr: rate.nullable(),
      total: amount.nullable(),
      borrowed: amount.nullable(),
      ready_to_withdraw: amount.nullable(),
      estimated_combined_liquidity: amount.nullable(),
      withdrawals_paid_from: z.string().max(300).nullable(),
    }),
  }),
  drip: z.object({
    running: z.boolean(),
    your_apr_on_1000_usd: z.object({ stock_lenders: rate.nullable(), usdg_lenders: rate.nullable() }),
  }),
});
export type BorroMarkets = z.output<typeof borroMarkets>;

export const borroStats = z.object({
  version: z.literal(1),
  updatedAt: epoch,
  usdg: z.object({ apy: rate.nullable(), fee: share.nullable() }),
});
export type BorroStats = z.output<typeof borroStats>;

export const borroDrip = z.object({
  version: z.literal(1),
  updatedAt: epoch,
  price: z.object({ usd: z.string().regex(/^\d+(\.\d+)?$/), at: epoch }),
  split: z.object({ stockLenders: z.number().int().min(0).max(10000), usdgLenders: z.number().int().min(0).max(10000) }),
});
export type BorroDrip = z.output<typeof borroDrip>;

export const borroIncome = z
  .object({
    chain: z.literal(4663),
    vault: address,
    days: z.array(z.object({ t: epoch, cash: z.number().positive().max(1000) })).min(1).max(5000),
  })
  .refine((v) => v.days.every((d, i) => i === 0 || d.t > v.days[i - 1]!.t), "urutan hari tidak naik");
export type BorroIncome = z.output<typeof borroIncome>;
