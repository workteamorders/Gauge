import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { evaluate, parsePercent, rearm, type AlertRule } from "../../src/lib/alerts";
import { copy } from "../../src/lib/copy";
import { dateTimeWita, duration, MISSING, money, percent, percentFull, quantity } from "../../src/lib/format";
import { annualisedAll, annualisedFromShare, sanePair, shareSeries } from "../../src/lib/history";
import { divide, times, toDecimal } from "../../src/lib/numbers";
import { normalizeSteakUsdg } from "../../src/lib/normalize/morpho";
import { arrange, defaultFilter, groupBySymbol, rangeOf, recompute } from "../../src/lib/view";
import type { NormalizedRow, SourceInfo } from "../../src/lib/types";
import { readFileSync } from "node:fs";

const num = fc.double({ min: 0, max: 1e9, noNaN: true });
const maybe = fc.option(num, { nil: null });

describe("properti null", () => {
  it("aritmetika menjaga null", () => {
    fc.assert(
      fc.property(maybe, maybe, (a, b) => {
        for (const v of [times(a, b), divide(a, b)]) if (a === null || b === null) expect(v).toBeNull();
      }),
    );
  });
  it("format null selalu kalimat tetap; nilai bukan nol tidak pernah tampil sebagai 0", () => {
    for (const s of [percent(null), percentFull(null), money(null, "USD"), quantity(null, "x"), duration(null), dateTimeWita(null)]) expect(s).toBe(MISSING);
    fc.assert(
      fc.property(fc.double({ min: 1e-15, max: 1000, noNaN: true }), (v) => {
        expect(percent(v)).not.toMatch(/^0(\.0+)?%$/);
        expect(money(v, "USDG")).not.toMatch(/^0(\.0+)? /);
        expect(quantity(v, "x")).not.toMatch(/^0 /);
      }),
    );
  });
  it("pasangan APY tidak pernah mengubah null menjadi angka", () => {
    fc.assert(
      fc.property(maybe, maybe, (s, b) => {
        const p = sanePair(s, b);
        if (s === null) expect(p.supply).toBeNull();
        if (b === null) expect(p.borrow).toBeNull();
        if (p.supply !== null && p.borrow !== null) expect(p.borrow).toBeGreaterThanOrEqual(p.supply - 1e-9);
      }),
    );
  });
});

describe("format en-US", () => {
  it("rate", () => {
    expect(percent(0)).toBe("0%");
    expect(percent(0.000004)).toBe("<0.01%");
    expect(percent(0.0000499)).toBe("<0.01%");
    expect(percent(0.00005)).toBe("0.01%");
    expect(percent(0.0363339)).toBe("3.63%");
    expect(percent(0.63267)).toBe("63.27%");
    expect(percentFull(0.000004)).toBe("0.0004%");
  });
  it("jumlah, durasi, waktu WITA", () => {
    expect(money(287378.390955, "USDG")).toBe("287,378 USDG");
    expect(money(0.1, "USD")).toBe("0.10 USD");
    expect(money(0.001, "USD")).toBe("<0.01 USD");
    expect(duration(58089)).toBe("16h 8m");
    expect(dateTimeWita(1798125600)).toBe("24 Dec 2026 23:20 WITA");
  });
  it("bigint tanpa kehilangan presisi", () => {
    expect(toDecimal(97692401760n, 6)).toBe(97692.40176);
    expect(toDecimal(625000000000000000n, 18)).toBe(0.625);
    expect(toDecimal(598616378154787n, 6)).toBe(598616378.154787);
  });
});

describe("riwayat", () => {
  const { days } = JSON.parse(readFileSync(new URL("../fixtures/income-history.2026-12-24.json", import.meta.url), "utf8"));
  it("tahunan sederhana dari nilai share", () => {
    const v = annualisedFromShare(days, 7)!;
    expect(v).toBeCloseTo(((1.0015378682199756 / 1.0013883789539073 - 1) / 7) * 365, 12);
    expect(annualisedAll([{ t: 0, cash: 1 }, { t: 79 * 86400, cash: 1.0015378682199756 }]).value).toBeCloseTo(0.0071053, 6);
  });
  it("hari tanpa pembanding kosong, bukan nol", () => {
    const s = shareSeries(days);
    expect(s.slice(0, 7).every((p) => p.value === null)).toBe(true);
    expect(s[7]!.value).not.toBeNull();
    expect(annualisedFromShare(days.filter((_: unknown, i: number) => i !== days.length - 8), 7)).toBeNull();
  });
});

const row = (over: Partial<NormalizedRow>): NormalizedRow =>
  ({ id: "borro:X", sourceId: "borro", kind: "S1", symbol: "X", name: "X", baseRate: 0.02, rewardRate: null, netRate: 0.02, sizeUsd: 1, withdrawable: 1, feedAgeSeconds: 1, rewardStale: false, sourceReadAt: 100, ...over }) as NormalizedRow;
const source = (status: SourceInfo["status"]): SourceInfo =>
  ({ id: "borro", label: "Borro", url: "", role: "utama", status, sourceReadAt: 100, fetchedAt: 100, lastAttemptAt: 100, ageSeconds: 0, staleAfter: 600 }) as SourceInfo;
const rule = (over: Partial<AlertRule>): AlertRule => ({ id: "1", rowId: "borro:X", label: "X", metric: "baseRate", kind: "naik", threshold: 0.03, reference: 0.02, createdAt: 0, status: "aktif", holdReason: null, hit: null, ...over });
const run = (r: AlertRule, v: number | null, st: SourceInfo["status"] = "ok") => evaluate([r], [row({ baseRate: v })], [source(st)], copy.alertHeld, 200);

describe("alert", () => {
  it("terpicu saat melewati ambang dan memuat nilai lama, baru, waktu, sumber", () => {
    const { rules, fired } = run(rule({}), 0.031);
    expect(fired).toHaveLength(1);
    expect(rules[0]).toMatchObject({ status: "terpicu", hit: { from: 0.02, to: 0.031, at: 100, source: "Borro" } });
    expect(run(rules[0]!, 0.05).fired).toHaveLength(0);
  });
  it("tidak terpicu bila sudah di atas ambang sejak awal", () => {
    expect(run(rule({ reference: 0.04 }), 0.05).fired).toHaveLength(0);
  });
  it("turun dan ubah", () => {
    expect(run(rule({ kind: "turun", threshold: 0.01 }), 0.009).fired).toHaveLength(1);
    expect(run(rule({ kind: "ubah", threshold: 0.005 }), 0.025).fired).toHaveLength(1);
    expect(run(rule({ kind: "ubah", threshold: 0.005 }), 0.024).fired).toHaveLength(0);
  });
  it("data basi atau galat menahan alert dengan penjelasan", () => {
    for (const st of ["stale", "error"] as const) {
      const { rules, fired } = run(rule({}), 0.9, st);
      expect(fired).toHaveLength(0);
      expect(rules[0]).toMatchObject({ status: "ditahan", holdReason: copy.alertHeld, reference: 0.02 });
    }
  });
  it("properti: null tidak pernah memicu dan tidak pernah menjadi pembanding", () => {
    fc.assert(
      fc.property(fc.constantFrom("naik", "turun", "ubah"), num, (kind, reference) => {
        const { rules, fired } = run(rule({ kind: kind as AlertRule["kind"], reference }), null);
        expect(fired).toHaveLength(0);
        expect(rules[0]!.reference).toBe(reference);
      }),
    );
  });
  it("pasang ulang dan masukan persen", () => {
    expect(rearm(rule({ status: "terpicu" }), 0.05, "x")).toMatchObject({ status: "aktif", reference: 0.05, hit: null });
    expect(rearm(rule({ status: "terpicu" }), null, "x")).toMatchObject({ status: "ditahan", holdReason: "x" });
    expect(parsePercent("3,5")).toBeCloseTo(0.035);
    for (const bad of ["", "abc", "-1", "0", "1,2,3", "99999999"]) expect(parsePercent(bad)).toBeNull();
  });
});

describe("tampilan tabel", () => {
  it("urutan bawaan alfabet, nilai kosong selalu di akhir", () => {
    const rows = [row({ id: "a", symbol: "B", baseRate: null }), row({ id: "b", symbol: "C", baseRate: 0 }), row({ id: "c", symbol: "A", baseRate: 0.5 })];
    expect(arrange(rows, defaultFilter, { key: "symbol", dir: "asc" }).map((r) => r.symbol)).toEqual(["A", "B", "C"]);
    expect(arrange(rows, defaultFilter, { key: "baseRate", dir: "asc" }).map((r) => r.id)).toEqual(["b", "c", "a"]);
    expect(arrange(rows, defaultFilter, { key: "baseRate", dir: "desc" }).map((r) => r.id)).toEqual(["c", "b", "a"]);
  });
  it("rentang saham mengabaikan nilai kosong, tidak menganggapnya nol", () => {
    const g = groupBySymbol([row({ id: "a", baseRate: null, sizeUsd: 5 }), row({ id: "b", baseRate: 0.03, sizeUsd: null }), row({ id: "c", symbol: "Y", baseRate: null, sizeUsd: null })]);
    expect(g.map((x) => x.symbol)).toEqual(["X", "Y"]);
    expect(rangeOf(g[0]!.rows, "baseRate")).toEqual({ lo: 0.03, hi: 0.03 });
    expect(rangeOf(g[1]!.rows, "baseRate")).toBeNull();
    expect(g[0]!.largest?.id).toBe("a");
    expect(g[1]!.largest).toBeNull();
    fc.assert(
      fc.property(fc.array(maybe, { minLength: 1, maxLength: 6 }), (vs) => {
        const r = rangeOf(vs.map((v, i) => row({ id: String(i), baseRate: v })), "baseRate");
        if (vs.every((v) => v === null)) expect(r).toBeNull();
        else if (!vs.includes(0)) expect(r!.lo).toBeGreaterThan(0);
      }),
    );
  });
  it("status dihitung ulang dari waktu sumber", () => {
    expect(recompute([source("ok")], 701)[0]!.status).toBe("stale");
    expect(recompute([source("ok")], 700)[0]!.status).toBe("ok");
    expect(recompute([source("stale")], 101)[0]!.status).toBe("stale");
  });
});

describe("teks tetap", () => {
  const read = (n: string) => readFileSync(new URL(`../../docs/${n}`, import.meta.url), "utf8");
  const pairs = read("COPY.md").split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Brief")).map((l) => l.split(" | ").map((c) => c.replace(/^\| | \|$/g, "")));
  it("setiap teks Indonesia di padanan sama persis dengan brief", () => {
    const brief = read("BRIEF.md");
    expect(pairs).toHaveLength(11);
    for (const [id] of pairs) expect(brief).toContain(id);
  });
  it("antarmuka memakai padanan Inggrisnya kata demi kata", () => {
    const english = pairs.map((p) => p[1]);
    for (const s of [copy.missing, copy.unverified, copy.reward, copy.liquidity, copy.alertHeld, copy.preview, copy.disclaimer, copy.loading]) expect(english).toContain(s);
    const generic = (s: string) => s.replace(/\d+ \w+ \d{4} \d\d:\d\d/, "[time]").replaceAll("Borro", "[source]");
    for (const s of [copy.fresh(1798125600, "Borro"), copy.stale(1798125600), copy.sourceError("Borro")]) expect(english).toContain(generic(s));
  });
  it("S4 selalu membawa label alokasi", () => {
    const r = normalizeSteakUsdg({ total_assets: 598616378154787n, withdrawable_assets: 40753922567274n, allocated_assets: 598616378154787n }, 0.0378, 1, 1);
    expect(r.variant).toBe("Curated USDG vault. Allocation is not limited to Stock Tokens.");
  });
});
