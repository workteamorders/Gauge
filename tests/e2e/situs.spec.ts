import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";
import { copy } from "../../src/lib/copy";

const QQQ = "morpho:4663:0x7508bd22c3b5623163666c34ef911c0bc36e36b4fce1a9093b7f22237e9016b0";
const detail = (id: string) => `/pasar?id=${encodeURIComponent(id)}`;
const PAGES = ["/", detail(QQQ), detail("borro:usdg-vault"), `/bandingkan?ids=${QQQ},borro:QQQ`, "/alert", "/metodologi", "/risiko", "/styleguide", "/offline", "/tidak-ada"];

/** Setiap uji gagal bila halaman menghubungi host lain, melanggar CSP, atau melempar galat. */
const test = base.extend<{ jaga: void; uji: (b: object) => Promise<void> }>({
  jaga: [
    async ({ page }, use, info) => {
      const bad: string[] = [];
      page.on("request", (r) => {
        const u = new URL(r.url());
        if (u.protocol.startsWith("http") && u.host !== "localhost:4199") bad.push(`pihak ketiga: ${r.url()}`);
      });
      page.on("pageerror", (e) => bad.push(String(e)));
      page.on("console", (m) => m.type() === "error" && !info.title.includes("CSP") && /Content Security Policy|hydrat/i.test(m.text()) && bad.push(m.text()));
      await use();
      expect(bad).toEqual([]);
    },
    { auto: true },
  ],
  uji: async ({ request }, use) => {
    const send = async (b: object) => void (await request.post("/__uji", { data: b }));
    await send({ reset: true });
    await use(send);
    await send({ reset: true });
  },
});
const ready = (page: Page) => expect(page.locator(".market-row .sym").first()).toBeVisible();
const line = (page: Page, name: string) => page.locator(".sources .source", { hasText: name }).first();

test("1. tabel tampil dengan waktu WITA dan nama sumber", async ({ page, uji }) => {
  await uji({});
  await page.goto("/");
  await ready(page);
  await expect(line(page, "Borro")).toContainText(/Data diperbarui \d+ \w+ \d{4} \d\d\.\d\d WITA dari Borro\./);
  await expect(page.locator(".market-row").first()).toContainText(/(Borro|Morpho)\s*\d\d\.\d\d WITA/);
  await expect(page.getByText("Cakupan: Borro dan Morpho")).toBeVisible();
});

for (const f of ["http500", "json", "schema", "negative"]) {
  test(`2 dan 4. Borro ${f}: galat tanpa angka pengganti, Morpho tetap tampil`, async ({ page, uji }) => {
    await uji({ faults: { borro: f } });
    await page.goto("/");
    await ready(page);
    await expect(line(page, "Borro")).toContainText(copy.sourceError("Borro"));
    await expect(line(page, "Borro")).toContainText("Tidak tersedia");
    await expect(line(page, "Borro")).toContainText(/Percobaan terakhir .* WITA/);
    await expect(line(page, "Morpho")).toContainText("Data segar");
    await expect(page.locator(".market-row", { hasText: "Lending saham" })).toHaveCount(0);
    await expect(page.locator("tbody.off").first()).toContainText("Tidak tersedia");
    await page.goto(detail("borro:NVDA"));
    await expect(page.locator("main")).toContainText(copy.sourceError("Borro"));
    await expect(page.locator(".fig")).toHaveCount(0);
  });
}

test("2. server mati: galat dengan Coba lagi, lalu pulih", async ({ page, uji }) => {
  await uji({});
  await page.route("**/api/snapshot", (r) => r.fulfill({ status: 500, body: "{}" }));
  await page.goto("/");
  await expect(page.getByText("Server situs ini tidak menjawab")).toBeVisible();
  await expect(page.locator(".fig")).toHaveCount(0);
  await page.unroute("**/api/snapshot");
  await page.getByRole("button", { name: "Coba lagi" }).first().click();
  await ready(page);
});

test("3. data lewat ambang berlabel basi", async ({ page, uji }) => {
  await uji({ faults: { borro: "old" } });
  await page.goto("/");
  await ready(page);
  await expect(line(page, "Borro")).toContainText(/Data basi sejak .* WITA\. Angka di bawah mungkin sudah berubah\./);
  await expect(page.locator(".market-row", { hasText: "Lending saham" }).first()).toContainText("Data basi");
  await page.goto(detail("borro:SPY"));
  await expect(page.locator("main")).toContainText("Data basi sejak");
});

test("5 dan 6. field kosong bukan nol, reward di kolom terpisah", async ({ page, uji }) => {
  await uji({});
  await page.goto(detail(QQQ));
  await expect(page.locator(".figures").first()).toContainText(`Reward${copy.missing}`);
  await page.goto("/");
  await ready(page);
  const cells = page.locator(".market-row", { hasText: "Lending saham" }).first().locator("td");
  await expect(cells.nth(3)).toContainText("0%");
  await expect(cells.nth(4)).toContainText("45,89%");
  await page.getByLabel("Cari simbol atau nama").fill("COIN");
  await expect(page.locator(".market-row td").nth(3)).toContainText("<0,01%");
});

test("7. detail memuat likuiditas, riwayat, sumber, dan tautan", async ({ page, uji }) => {
  await uji({});
  await page.goto(detail(QQQ));
  await expect(page.getByText("Likuiditas withdraw").first()).toBeVisible();
  await expect(page.getByText(/Supply rate bergerak antara/)).toBeVisible();
  const protocol = page.getByRole("link", { name: /Buka di Morpho/ });
  await expect(protocol).toHaveAttribute("rel", "noopener noreferrer");
  await expect(protocol).toHaveAttribute("href", /app\.morpho\.org\/robinhood-chain\/market\/0x7508/);
  await expect(page.getByRole("link", { name: /Lihat kontrak di explorer/ })).toHaveAttribute("href", /robinhoodchain\.blockscout\.com/);
  await page.goto(detail("borro:SPY"));
  await expect(page.getByText(copy.historyMissing)).toBeVisible();
});

test("8 dan 9. alert tersimpan di perangkat dan terpicu oleh data segar", async ({ page, uji }) => {
  await uji({});
  await page.goto(`/alert?id=${encodeURIComponent("borro:usdg-vault")}`);
  await expect(page.getByText("Nilai sekarang: 1,11%")).toBeVisible();
  await page.getByRole("button", { name: "Simpan alert" }).click();
  await expect(page.getByText("Isi angka di atas 0")).toBeVisible();
  await page.getByLabel("Ambang, dalam persen per tahun").fill("2,5");
  await page.getByRole("button", { name: "Simpan alert" }).click();
  await expect(page.locator(".alert-item")).toContainText("Basis naik melewati 2,50%");
  await page.reload();
  await expect(page.locator(".alert-item")).toContainText("Aktif");
  await uji({ set: { usdgApr: 0.031 }, offsetSeconds: 70 });
  await page.reload();
  await expect(page.locator(".toast")).toContainText(/dari 1,11% ke 3,10%\. .* WITA, sumber Borro\./);
  await expect(page.locator(".alert-item")).toContainText("Terpicu");
  await page.getByRole("button", { name: "Hapus alert" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hapus alert" }).click();
  await expect(page.getByText("Belum ada alert")).toBeVisible();
});

test("10. data basi menahan alert", async ({ page, uji }) => {
  await uji({});
  await page.goto(`/alert?id=${encodeURIComponent("borro:usdg-vault")}`);
  await page.getByLabel("Ambang, dalam persen per tahun").fill("2,5");
  await page.getByRole("button", { name: "Simpan alert" }).click();
  await uji({ faults: { borro: "old" }, set: { usdgApr: 0.9 }, offsetSeconds: 70 });
  await page.reload();
  await expect(page.locator(".alert-item")).toContainText(copy.alertHeld);
  await expect(page.locator(".toast")).toHaveCount(0);
});

test("alert: izin notifikasi tidak pernah diminta otomatis dan tidak ada data yang dikirim", async ({ page, uji }) => {
  await uji({});
  await page.addInitScript(() => {
    (window as any).asked = 0;
    Notification.requestPermission = async () => (((window as any).asked += 1), "denied");
  });
  const sent: string[] = [];
  page.on("request", (r) => (!["GET", "HEAD"].includes(r.method()) || r.postData()) && sent.push(r.url()));
  await page.goto(`/alert?id=${encodeURIComponent("borro:usdg-vault")}`);
  await page.getByLabel("Ambang, dalam persen per tahun").fill("2,5");
  await page.getByRole("button", { name: "Simpan alert" }).click();
  await expect(page.locator(".alert-item")).toBeVisible();
  expect(await page.evaluate(() => (window as any).asked)).toBe(0);
  expect(sent).toEqual([]);
});

test("alert tetap berjalan tanpa localStorage", async ({ page, uji }) => {
  await uji({});
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("penuh");
    };
  });
  await page.goto(`/alert?id=${encodeURIComponent("borro:usdg-vault")}`);
  await page.getByLabel("Ambang, dalam persen per tahun").fill("2,5");
  await page.getByRole("button", { name: "Simpan alert" }).click();
  await expect(page.locator(".alert-item")).toBeVisible();
  await expect(page.getByText("Peramban menolak penyimpanan")).toBeVisible();
});

test("11. alur utama hanya dengan keyboard, fokus terlihat", async ({ page, uji }) => {
  await uji({});
  await page.goto("/");
  await ready(page);
  await page.keyboard.press("Tab");
  await expect(page.getByText("Lewati ke konten utama")).toBeFocused();
  await page.getByLabel("Cari simbol atau nama").focus();
  await page.keyboard.type("QQQ");
  for (const [i, key] of [[0, "Space"], [1, "Space"]] as const) {
    await page.locator(".market-row input").nth(i).focus();
    await page.keyboard.press(key);
  }
  const go = page.getByRole("link", { name: "Bandingkan 2 pasar" });
  await go.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Tabel 2")).toBeVisible();
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Basis" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("columnheader", { name: "Basis" })).toHaveAttribute("aria-sort", "descending");
  const link = page.locator(".market-row a").first();
  await link.focus();
  expect(await link.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe("solid");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "GOOGL" })).toBeVisible();
  const chart = page.locator(".chart-svg, .section >> text=Riwayat tidak tersedia").first();
  await expect(chart).toBeVisible();
  await page.goto(detail(QQQ));
  await page.locator(".chart-svg").focus();
  await page.keyboard.press("Home");
  await expect(page.locator(".readout")).toContainText("Supply rate 4,91%");
});

test("dialog: fokus masuk, Esc menutup, fokus kembali", async ({ page, uji }) => {
  await uji({});
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await ready(page);
  const btn = page.getByRole("button", { name: "Menu" });
  await btn.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(btn).toBeFocused();
  await page.getByRole("button", { name: /^Catatan angka AAPL/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Diambil".toLowerCase());
});

test("12. tanpa gulir horizontal dan target sentuh 44px", async ({ page, uji }) => {
  await uji({});
  for (const w of [360, 390, 768, 1024, 1100, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const p of PAGES) {
      await page.goto(p);
      if (p === "/") await ready(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${p} di ${w}`).toBeLessThanOrEqual(w);
      if (w > 390) continue;
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("button, select, input:not([type=checkbox]), label.check, label.radio, summary, .nav a, .footer a, a.btn, a.back")]
          .filter((e) => e.offsetParent && !e.closest("thead"))
          .map((e) => [e.textContent?.slice(0, 30), Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)] as const)
          .filter(([, a, b]) => a < 44 || b < 44),
      );
      expect(small, `${p} di ${w}`).toEqual([]);
    }
  }
});

test("13. disclaimer dan label pratinjau di setiap halaman", async ({ page, uji }) => {
  await uji({});
  for (const p of PAGES) {
    await page.goto(p);
    await expect(page.locator("footer")).toContainText(copy.disclaimer);
    await expect(page.locator("header")).toContainText(copy.preview);
  }
});

test("14. tidak ada dompet, setoran, atau rute terlarang", async ({ page, request, uji }) => {
  await uji({});
  for (const p of PAGES) {
    await page.goto(p);
    const names = await page.locator("button, a").allTextContents();
    expect(names.filter((n) => /dompet|wallet|connect|deposit|setor|withdraw sekarang|tarik dana|tanda tangan/i.test(n))).toEqual([]);
  }
  for (const r of ["/token", "/stake", "/airdrop", "/earn", "/deposit"]) expect((await request.get(r)).status()).toBe(404);
});

test("sumber nonaktif: redup, beralasan, tanpa angka", async ({ page, uji }) => {
  await uji({});
  await page.goto("/");
  await ready(page);
  await page.getByLabel("Cari simbol atau nama").fill("SPOT");
  const row = page.locator("tbody.off tr");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(copy.unverified);
  await expect(row).toContainText("bukan yield");
  await expect(row.locator(".fig")).toHaveCount(0);
});

test("saringan kosong menawarkan langkah berikutnya; urutan bawaan alfabet", async ({ page, uji }) => {
  await uji({});
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: /Tampilkan 13 pasar/ }).click();
  const syms = await page.locator(".market-row .sym").allTextContents();
  expect(syms).toEqual([...syms].sort());
  await page.getByLabel("Cari simbol atau nama").fill("zzz");
  await expect(page.getByText("Tidak ada pasar yang cocok")).toBeVisible();
  await page.getByRole("button", { name: "Hapus saringan" }).click();
  await ready(page);
});

test("/api/snapshot: hanya GET, asal sendiri, tanpa parameter lain", async ({ request, uji }) => {
  await uji({});
  expect((await request.post("/api/snapshot")).status()).toBe(405);
  expect((await request.get("/api/snapshot?url=https://contoh.test")).status()).toBe(400);
  expect((await request.get("/api/snapshot?bagian=lain")).status()).toBe(400);
  expect((await request.get("/api/snapshot", { headers: { origin: "https://contoh.test" } })).status()).toBe(403);
  const ok = await request.get("/api/snapshot");
  expect(ok.headers()["cache-control"]).toBe("no-store");
});

test("header keamanan dan CSP", async ({ page, uji }) => {
  await uji({});
  const res = await page.goto("/");
  expect(res!.headers()["content-security-policy"]).toContain("connect-src 'self'");
  expect(res!.headers()["x-content-type-options"]).toBe("nosniff");
  const blocked = await page.evaluate(() => fetch("https://api.morpho.org/v0/chains").then(() => false, () => true));
  expect(blocked).toBe(true);
});

test("axe: tanpa pelanggaran WCAG A dan AA", async ({ page, uji }) => {
  await uji({});
  for (const w of [390, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const p of PAGES) {
      await page.goto(p);
      if (p === "/") await ready(page);
      await page.waitForTimeout(300);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(r.violations.map((v) => `${p} ${w} ${v.id}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 140)).join(" | ")}`)).toEqual([]);
    }
  }
});

test("gerak dikurangi dihormati", async ({ page, uji }) => {
  await uji({});
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--d-3"))).toBe("1ms");
});

test("offline: halaman bergaya dengan jalan keluar, tanpa angka lama", async ({ page, context, uji }) => {
  await uji({});
  await page.goto("/");
  await ready(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.goto("/metodologi");
  await expect(page.getByRole("heading", { level: 1, name: "Tidak ada koneksi" })).toBeVisible();
  await expect(page.locator(".fig")).toHaveCount(0);
  expect(await page.evaluate(() => getComputedStyle(document.body).display)).toBe("flex");
  await context.setOffline(false);
});
