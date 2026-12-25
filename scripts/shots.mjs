// Mengambil docs/screenshots dari server contoh yang sudah berjalan (pnpm start:contoh). Semua angka adalah CONTOH dari fixture.
import { chromium } from "@playwright/test";
const base = process.env.BASE ?? "http://localhost:4173";
const out = new URL("../docs/screenshots/", import.meta.url).pathname;
const q = encodeURIComponent("morpho:4663:0x7508bd22c3b5623163666c34ef911c0bc36e36b4fce1a9093b7f22237e9016b0");
const pages = { pasar: "/", detail: `/pasar?id=${q}`, "detail-usdg": "/pasar?id=borro%3Ausdg-vault", bandingkan: `/bandingkan?ids=${q},borro%3AQQQ,borro%3Ausdg-vault`, alert: `/alert?id=${q}`, metodologi: "/metodologi", risiko: "/risiko", styleguide: "/styleguide", "404": "/tidak-ada", offline: "/offline" };
const set = (b) => fetch(`${base}/__uji`, { method: "POST", body: JSON.stringify(b) });
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const shot = async (w, name, url, act) => {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto(base + url);
  await p.waitForTimeout(800);
  if (act) await act(p);
  await p.screenshot({ path: `${out}${name}-${w}.jpg`, type: "jpeg", quality: 72, fullPage: !act });
  await p.close();
};
await set({ reset: true });
for (const w of [360, 768, 1440]) for (const [n, u] of Object.entries(pages)) await shot(w, n, u);
await shot(1440, "catatan-pinggir", "/", async (p) => { await p.locator(".market-row").nth(5).hover(); await p.waitForTimeout(200); });
await set({ reset: true, faults: { borro: "old" } });
await shot(1440, "state-basi", "/");
await set({ reset: true, faults: { borro: "http500" } });
await shot(1440, "state-sebagian-gagal", "/");
await shot(360, "state-sebagian-gagal", "/");
await set({ reset: true, faults: { borro: "http500", morpho: "http500" } });
await shot(1440, "state-semua-gagal", "/");
await set({ reset: true });
await b.close();
