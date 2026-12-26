import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeUpstream } from "../support/upstream";
import bundled from "../../api/snapshot.js";

/** Menguji berkas yang benar-benar dijalankan Vercel, bukan kode sumbernya. */
const get = (q = "", init: RequestInit = {}) =>
  bundled.fetch(new Request(`https://contoh.test/api/snapshot${q}`, { ...init, headers: { "x-real-ip": String(Math.random()), ...init.headers } })) as Promise<Response>;

afterEach(() => vi.unstubAllGlobals());

describe("fungsi Vercel", () => {
  it("menyusun data dan menyimpannya, jadi sumber tidak dihubungi lagi", async () => {
    const log: string[] = [];
    const up = fakeUpstream({ now: () => Math.floor(Date.now() / 1000), log });
    vi.stubGlobal("fetch", (u: string, i?: RequestInit) => up(String(u), i ?? {}));
    const r = await get();
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(r.headers.get("vercel-cdn-cache-control")).toBe("max-age=20");
    const body = (await r.json()) as { rows: unknown[] };
    expect(body.rows).toHaveLength(33);
    const calls = log.length;
    expect(calls).toBeGreaterThan(5);
    await get();
    expect(log).toHaveLength(calls);
    expect(((await (await get("?part=history")).json()) as { series: unknown[] }).series.length).toBeGreaterThan(0);
  });

  it("menolak metode, asal, dan parameter lain, tanpa menyimpannya di CDN", async () => {
    for (const [q, init, status] of [
      ["", { method: "POST" }, 405],
      ["", { headers: { "sec-fetch-site": "cross-site" } }, 403],
      ["?url=https://jahat.test", {}, 400],
    ] as const) {
      const r = await get(q, init);
      expect(r.status).toBe(status);
      expect(r.headers.get("vercel-cdn-cache-control")).toBeNull();
    }
  });

  it("header keamanan di vercel.json sama dengan public/_headers", () => {
    const cfg = JSON.parse(readFileSync("vercel.json", "utf8")) as { headers: { headers: { key: string; value: string }[] }[] };
    const vercel = cfg.headers.flatMap((h) => h.headers.map((x) => `${x.key}: ${x.value}`));
    const cloudflare = readFileSync("public/_headers", "utf8").split("\n").filter((l) => /^\s+\S/.test(l)).map((l) => l.trim());
    expect(vercel).toEqual(cloudflare);
  });
});
