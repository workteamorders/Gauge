import { readFileSync } from "node:fs";
import type { FetchLike } from "../../src/lib/server/upstream";
import type { CacheLike } from "../../src/lib/server/store";

const read = (n: string) => JSON.parse(readFileSync(new URL(`../fixtures/${n}.2026-12-24.json`, import.meta.url), "utf8"));

/** Waktu asli fixture. Semua waktu digeser relatif terhadap titik ini. */
export const FIXTURE_NOW = 1798125600;

export type Fault = "http500" | "timeout" | "json" | "schema" | "negative" | "old" | "network" | "future" | "partial";
export type Target = "borro" | "drip" | "stats" | "income" | "morpho" | "rpc";
export type Faults = Partial<Record<Target, Fault>>;
/** Mengubah respons sebelum dikirim, untuk uji alert dan nilai kosong. */
export type Mutate = (target: Target, body: any) => void;

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });

export function fakeUpstream(opts: { now: () => number; faults?: () => Faults; mutate?: Mutate; log?: string[] }): FetchLike {
  const f = {
    markets: read("markets"),
    stats: read("stats"),
    drip: read("drip-rate"),
    income: read("income-history"),
    list: read("morpho-markets"),
    state: read("morpho-state"),
    apy: read("morpho-apy"),
    hist: read("morpho-apy-history"),
  };
  return async (url, init) => {
    opts.log?.push(url);
    const u = new URL(url);
    const target: Target = u.pathname.endsWith("markets.json")
      ? "borro"
      : u.pathname.endsWith("stats.json")
        ? "stats"
        : u.pathname.endsWith("drip-rate.json")
          ? "drip"
          : u.pathname.endsWith("income-history.json")
            ? "income"
            : u.host.includes("morpho")
              ? "morpho"
              : "rpc";
    const fault = opts.faults?.()[target];
    const shift = opts.now() - FIXTURE_NOW - (fault === "old" ? 400_000 : 0) + (fault === "future" ? 9000 : 0);
    if (fault === "http500") return json({ error: "x" }, 500);
    if (fault === "network") throw new TypeError("fetch failed");
    if (fault === "timeout")
      return new Promise((_, rej) => init.signal?.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError"))));
    if (fault === "json") return new Response("<html>oops", { status: 200 });

    let body: any;
    if (target === "borro") {
      body = structuredClone(f.markets);
      body.read_at = new Date(Date.parse(body.read_at) + shift * 1000).toISOString();
      if (fault === "schema") body.stocks = Object.fromEntries(body.stocks.map((s: any) => [s.symbol, s]));
      if (fault === "negative") body.stocks[0].lend.apr = -0.5;
      if (fault === "partial") delete body.stocks[1].lend;
    } else if (target === "stats" || target === "drip") {
      body = structuredClone(f[target]);
      body.updatedAt += shift;
      if (fault === "schema") body.version = 2;
    } else if (target === "income") {
      body = structuredClone(f.income);
      const days = Math.floor((opts.now() - body.days.at(-1).t) / 86400) * 86400 - (fault === "old" ? 5 * 86400 : 0);
      for (const d of body.days) d.t += days;
      if (fault === "schema") delete body.days[3].cash;
    } else if (target === "rpc") {
      return json({ jsonrpc: "2.0", id: 1, result: { timestamp: `0x${(FIXTURE_NOW - 20 + shift).toString(16)}` } });
    } else {
      const id = /4663:(0x[0-9a-f]{64})/.exec(url)?.[1] ?? "";
      if (u.pathname.endsWith("/blue/markets")) body = structuredClone(f.list);
      else if (u.pathname.endsWith("/state")) body = structuredClone(f.state[id]);
      else if (u.pathname.endsWith("/apy-averages")) body = structuredClone(f.apy[id]);
      else if (u.pathname.endsWith("/apy/history")) {
        body = structuredClone(f.hist[id]);
        if (!body) return json({ error: "not found" }, 404);
        const days = Math.floor((opts.now() - body.data.at(-1).timestamp) / 86400) * 86400;
        for (const d of body.data) d.timestamp += days;
      } else if (u.pathname.endsWith("/timestamp")) body = { data: { timestamp: FIXTURE_NOW - 20 + shift } };
      if (fault === "schema" && u.pathname.endsWith("/blue/markets")) body = { items: body.data };
      if (fault === "negative" && u.pathname.endsWith("/state")) body.data.total_supply_assets = "-5";
      if (fault === "partial" && id.startsWith("0x7508") && u.pathname.endsWith("/state")) return json({}, 500);
    }
    opts.mutate?.(target, body);
    return json(body);
  };
}

export function memoryCache(): CacheLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, get: async (k) => map.get(k) ?? null, put: async (k, v) => void map.set(k, v) };
}
