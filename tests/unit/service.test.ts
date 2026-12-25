import { describe, expect, it } from "vitest";
import { buildHistory, buildSnapshot } from "../../src/lib/server/service";
import { fakeUpstream, FIXTURE_NOW, memoryCache, type Fault, type Faults, type Mutate, type Target } from "../support/upstream";
import { numericFields } from "../../src/lib/types";

function setup(faults: Faults = {}, mutate?: Mutate) {
  const s = { now: FIXTURE_NOW, faults, log: [] as string[] };
  const cache = memoryCache();
  const fetch = fakeUpstream({ now: () => s.now, faults: () => s.faults, log: s.log, ...(mutate ? { mutate } : {}) });
  const deps = { fetch, now: () => s.now, env: {}, timeoutMs: 30 };
  return { s, cache, deps, run: () => buildSnapshot(deps, cache), history: () => buildHistory(deps, cache) };
}
const src = (snap: Awaited<ReturnType<typeof buildSnapshot>>, id: string) => snap.sources.find((x) => x.id === id)!;

describe("snapshot normal", () => {
  it("menormalkan Borro dan Morpho dengan angka sumber", async () => {
    const snap = await setup().run();
    expect(src(snap, "borro").status).toBe("ok");
    expect(src(snap, "morpho").status).toBe("ok");
    expect(src(snap, "sushi").status).toBe("disabled");
    expect(snap.rows.filter((r) => r.kind === "S1")).toHaveLength(14);
    expect(snap.rows.filter((r) => r.kind === "S3")).toHaveLength(18);
    expect(snap.rows.some((r) => r.kind === "S4" || r.kind === "S5")).toBe(false);
    expect(snap.excluded).toEqual({ borro: 0, morpho: 6 });
    const nvda = snap.rows.find((r) => r.id.includes("0xf5ff7d54"))!;
    expect(nvda.supplied).toBeCloseTo(97692.40176, 5);
    expect(nvda.withdrawable).toBeCloseTo(9703.233585, 5);
    expect(nvda.utilization).toBeCloseTo(0.900675, 5);
    const spy = snap.rows.find((r) => r.id === "borro:SPY")!;
    expect(spy.baseRate).toBe(0.000004);
    expect(spy.supplied).toBeCloseTo(4.636986 * 739.33956869, 6);
  });

  it("reward tidak pernah dijumlahkan ke basis", async () => {
    const v = (await setup().run()).rows.find((r) => r.kind === "S2")!;
    expect(v.baseRate).toBe(0.011072);
    expect(v.rewardRate).toBe(0.63267);
    expect(v.netRate).toBeLessThan(0.02);
    expect(v.meta.netRate?.origin).toBe("hitung");
  });

  it("tetap di bawah 50 subrequest per permintaan", async () => {
    const t = setup();
    await t.run();
    expect(t.s.log.length).toBeLessThan(50);
    t.s.log.length = 0;
    await t.history();
    expect(t.s.log.length).toBeLessThan(50);
  });

  it("melayani dari cache sampai TTL habis", async () => {
    const t = setup();
    await t.run();
    const n = t.s.log.length;
    t.s.now += 30;
    await t.run();
    expect(t.s.log.length).toBe(n);
    t.s.now += 40;
    await t.run();
    expect(t.s.log.slice(n)).toEqual(["https://borro.markets/markets.json"]);
  });

  it("tidak pernah memanggil endpoint berbayar atau endpoint dompet", async () => {
    const t = setup();
    await t.run();
    await t.history();
    expect(t.s.log.filter((u) => /paid|health|player|graphql/.test(u))).toEqual([]);
    expect(new Set(t.s.log.map((u) => new URL(u).host))).toEqual(
      new Set(["borro.markets", "api.morpho.org", "rpc.mainnet.chain.robinhood.com"]),
    );
  });

  it("mengeluarkan token beralamat lain walau simbolnya sama", async () => {
    const snap = await setup({}, (t, b) => {
      if (t === "borro") b.stocks[2].contracts.token = "0x" + "1".repeat(40);
    }).run();
    expect(snap.rows.some((r) => r.id === "borro:NVDA")).toBe(false);
    expect(snap.excluded.borro).toBe(1);
  });
});

describe("gagal tertutup", () => {
  const faults: Fault[] = ["http500", "timeout", "json", "schema", "negative", "network", "partial", "future"];
  it.each(faults)("Borro %s tanpa salinan: galat, tanpa baris, sumber lain tetap ada", async (f) => {
    const snap = await setup({ borro: f }).run();
    expect(src(snap, "borro").status).toBe("error");
    expect(src(snap, "borro").sourceReadAt).toBeNull();
    expect(snap.rows.some((r) => r.sourceId === "borro")).toBe(false);
    expect(snap.rows.filter((r) => r.sourceId === "morpho")).toHaveLength(18);
  });

  it.each(["http500", "timeout", "json", "schema", "network", "negative"] as Fault[])("Morpho %s tidak menjatuhkan Borro", async (f) => {
    const snap = await setup({ morpho: f }).run();
    if (f === "negative") expect(src(snap, "morpho").status).toBe("error");
    expect(src(snap, "morpho").status).toBe("error");
    expect(snap.rows.some((r) => r.sourceId === "morpho")).toBe(false);
    expect(src(snap, "borro").status).toBe("ok");
  });

  it("data lebih tua dari ambang menjadi basi", async () => {
    const snap = await setup({ borro: "old" }).run();
    expect(src(snap, "borro").status).toBe("stale");
    expect(src(snap, "borro").ageSeconds).toBeGreaterThan(600);
  });

  it("gagal setelah berhasil: salinan lama dikirim sebagai basi dengan waktu aslinya, lalu pulih", async () => {
    const t = setup();
    const a = await t.run();
    t.s.now += 120;
    t.s.faults = { borro: "http500" };
    const b = await t.run();
    expect(src(b, "borro").status).toBe("stale");
    expect(src(b, "borro").sourceReadAt).toBe(src(a, "borro").sourceReadAt);
    expect(b.rows.find((r) => r.id === "borro:SPY")).toEqual(a.rows.find((r) => r.id === "borro:SPY"));
    t.s.faults = {};
    t.s.now += 31;
    expect(src(await t.run(), "borro").status).toBe("ok");
  });

  it("setelah gagal ada jeda sebelum mencoba lagi", async () => {
    const t = setup({ borro: "http500" });
    await t.run();
    const n = t.s.log.filter((u) => u.endsWith("markets.json")).length;
    t.s.now += 10;
    await t.run();
    expect(t.s.log.filter((u) => u.endsWith("markets.json")).length).toBe(n);
  });

  it("satu pasar Morpho gagal: barisnya kosong, bukan nol", async () => {
    const row = (await setup({ morpho: "partial" }).run()).rows.find((r) => r.id.includes("0x7508bd22"))!;
    expect(row.supplied).toBeNull();
    expect(row.withdrawable).toBeNull();
    expect(row.sizeUsd).toBeNull();
    expect(row.notices.length).toBeGreaterThan(0);
  });

  it("RPC gagal: waktu blok diambil dari Morpho; keduanya basi: data basi", async () => {
    expect(src(await setup({ rpc: "http500" }).run(), "morpho").status).toBe("ok");
    expect(src(await setup({ rpc: "old" }).run(), "morpho").status).toBe("stale");
  });

  it("reward: file drip gagal berarti kosong, file drip basi berarti berlabel basi", async () => {
    const gone = await setup({ drip: "http500" }).run();
    expect(gone.rows.filter((r) => r.sourceId === "borro").every((r) => r.rewardRate === null)).toBe(true);
    const old = await setup({ drip: "old" }).run();
    expect(old.rows.find((r) => r.id === "borro:SPY")!.rewardStale).toBe(true);
  });

  it("riwayat basi tidak dipakai untuk angka setelah fee", async () => {
    const snap = await setup({ income: "old" }).run();
    expect(snap.rows.find((r) => r.kind === "S2")!.netRate).toBeNull();
  });
});

describe("null tidak pernah menjadi nol", () => {
  it("field Borro yang dikosongkan tetap null", async () => {
    const snap = await setup({}, (t, b) => {
      if (t !== "borro") return;
      for (const s of b.stocks) {
        s.lend = { ...s.lend, apr: null, lent: null, borrowed: null, free_to_short: null, utilization: null };
        s.price_usd = null;
        s.feed_age_seconds = null;
        s.short = null;
      }
      b.usdg.lend = { ...b.usdg.lend, apr: null, total: null, borrowed: null, ready_to_withdraw: null };
      b.drip.your_apr_on_1000_usd = { stock_lenders: null, usdg_lenders: null };
    }).run();
    for (const r of snap.rows.filter((x) => x.kind === "S1")) for (const f of numericFields) expect(r[f]).toBeNull();
    const v = snap.rows.find((x) => x.kind === "S2")!;
    for (const f of numericFields) if (f !== "netRate") expect(v[f]).toBeNull();
  });

  it("pasangan APY Morpho yang tidak konsisten dikosongkan di riwayat", async () => {
    const h = await setup().history();
    const s = h.series.find((x) => x.rowId.includes("0x21ea2a01"))!;
    expect(s.points[12]).toMatchObject({ value: 0.00500112, second: null });
    expect(h.series.find((x) => x.rowId === "borro:usdg-vault")!.points[0]!.value).toBeNull();
  });
});
