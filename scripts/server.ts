/**
 * Server lokal: menyajikan out/ dengan header dari public/_headers dan menjalankan functions/api/snapshot.ts yang asli.
 *   pnpm start          data langsung dari sumber
 *   pnpm start:contoh   data fixture bertanggal, untuk uji
 * Dalam mode contoh, POST /__uji { faults, mutate, offsetSeconds, reset } mengatur kegagalan.
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { onRequest } from "../functions/api/snapshot";
import { fakeUpstream, type Faults } from "../tests/support/upstream";

const demo = process.argv.includes("--contoh");
const port = Number(process.env.PORT ?? 4173);
const root = new URL("../out", import.meta.url).pathname;

const store = new Map<string, { body: string; until: number }>();
(globalThis as any).caches = {
  default: {
    match: async (k: string) => {
      const e = store.get(k);
      return e && e.until > Date.now() ? new Response(e.body) : undefined;
    },
    put: async (k: string, r: Response) => {
      const age = Number(/max-age=(\d+)/.exec(r.headers.get("cache-control") ?? "")?.[1] ?? 0);
      store.set(k, { body: await r.text(), until: Date.now() + age * 1000 });
    },
  },
};

const state: { faults: Faults; set: Record<string, number>; offset: number } = { faults: {}, set: {}, offset: 0 };
const realNow = Date.now.bind(Date);
if (demo) {
  Date.now = () => realNow() + state.offset * 1000;
  const up = fakeUpstream({
    now: () => Math.floor(Date.now() / 1000),
    faults: () => state.faults,
    mutate: (t, b) => {
      if (t === "borro" && state.set.usdgApr !== undefined) b.usdg.lend.apr = state.set.usdgApr;
    },
  });
  globalThis.fetch = ((u: any, i: any) => up(String(u), i ?? {})) as typeof fetch;
}

const rules: { path: RegExp; headers: [string, string][] }[] = [];
for (const line of readFileSync(new URL("../public/_headers", import.meta.url), "utf8").split("\n")) {
  if (/^\//.test(line)) rules.push({ path: new RegExp(`^${line.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace("*", ".*")}$`), headers: [] });
  else if (line.trim()) {
    const i = line.indexOf(":");
    rules.at(-1)!.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
  }
}
const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".json": "application/json" };

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  if (demo && url.pathname === "/__uji" && req.method === "POST") {
    let t = "";
    for await (const c of req) t += c;
    const b = JSON.parse(t);
    if (b.reset) {
      store.clear();
      Object.assign(state, { faults: {}, set: {}, offset: 0 });
    }
    if (b.faults) state.faults = b.faults;
    if (b.set) state.set = b.set;
    if (b.offsetSeconds !== undefined) state.offset = b.offsetSeconds;
    res.end("ok");
    return;
  }
  if (url.pathname === "/api/snapshot") {
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
    if (demo) headers.set("cf-connecting-ip", String(Math.random()));
    const r = await onRequest({
      request: new Request(url, { method: req.method ?? "GET", headers }),
      env: demo ? {} : { ...(process.env.RPC_URL ? { RPC_URL: process.env.RPC_URL } : {}), ...(process.env.MORPHO_API_KEY ? { MORPHO_API_KEY: process.env.MORPHO_API_KEY } : {}) },
    });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(await r.text());
    return;
  }
  const path = normalize(decodeURIComponent(url.pathname)).replace(/\/$/, "") || "/index";
  const file = [path, `${path}.html`].map((p) => join(root, p)).find((p) => p.startsWith(root) && existsSync(p) && statSync(p).isFile());
  const target = file ?? join(root, "404.html");
  for (const r of rules) if (r.path.test(url.pathname)) for (const [k, v] of r.headers) res.setHeader(k, v);
  res.writeHead(file ? 200 : 404, { "content-type": types[extname(target)] ?? "application/octet-stream" });
  res.end(readFileSync(target));
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}${demo ? " (data CONTOH dari fixture)" : ""}`));
