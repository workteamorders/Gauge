// Mengambil docs/screenshots dari server contoh yang sudah berjalan (pnpm start:contoh). Semua angka adalah CONTOH dari fixture.
import { chromium } from "@playwright/test";
const base = process.env.BASE ?? "http://localhost:4173";
const out = new URL("../docs/screenshots/", import.meta.url).pathname;
const q = encodeURIComponent("morpho:4663:0x7508bd22c3b5623163666c34ef911c0bc36e36b4fce1a9093b7f22237e9016b0");
const pages = { markets: "/", detail: `/market?id=${q}`, "detail-usdg": "/market?id=borro%3Ausdg-vault", compare: `/compare?ids=${q},borro%3AQQQ,borro%3Ausdg-vault`, alerts: `/alerts?id=${q}`, methodology: "/methodology", risk: "/risk", styleguide: "/styleguide", "404": "/tidak-ada", offline: "/offline" };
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
await shot(1440, "margin-notes", "/", async (p) => { await p.locator(".group-btn").first().click(); await p.locator(".market-row").nth(1).hover(); await p.waitForTimeout(200); });
await set({ reset: true, faults: { borro: "old" } });
await shot(1440, "state-basi", "/");
await set({ reset: true, faults: { borro: "http500" } });
await shot(1440, "state-sebagian-gagal", "/");
await shot(360, "state-sebagian-gagal", "/");
await set({ reset: true, faults: { borro: "http500", morpho: "http500" } });
await shot(1440, "state-semua-gagal", "/");
await set({ reset: true });
await b.close();
