import { expect, test as base, type Page } from "@playwright/test";

/** Setiap fitur dipakai seperti pengguna memakainya. Galat JavaScript apa pun menggagalkan uji. */
const test = base.extend<{ uji: (b: object) => Promise<void>; jaga: void }>({
  uji: async ({ request }, use) => {
    const send = async (b: object) => void (await request.post("/__uji", { data: b }));
    await send({ reset: true });
    await use(send);
    await send({ reset: true });
  },
  jaga: [
    async ({ page }, use) => {
      const bad: string[] = [];
      page.on("pageerror", (e) => bad.push(String(e)));
      page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && bad.push(m.text()));
      await use();
      expect(bad).toEqual([]);
    },
    { auto: true },
  ],
});

const VAULT = "borro:usdg-vault";
const alertUrl = `/alerts?id=${encodeURIComponent(VAULT)}`;
const open = async (page: Page, url = "/") => {
  await page.goto(url);
  await expect(page.locator("main .fig").first()).toBeVisible();
};
const status = (page: Page) => page.locator(".cap [role=status]");
const nums = async (page: Page, col: number) => {
  const cells = await page.locator(".market-row").evaluateAll(
    (rows, c) => rows.map((r) => (c < 5 ? r.querySelectorAll("td")[c] : r.querySelector(c === 5 ? "[data-f=withdrawable]" : "[data-f=sizeUsd]"))?.querySelector(".n")?.textContent ?? null),
    col,
  );
  return cells.map((t) => (t === null ? null : t.startsWith("<") ? 0.005 : Number.parseFloat(t.replace(/[^\d.]/g, ""))));
};

test("pencarian: simbol, nama, huruf kecil, spasi, tanpa hasil, hapus saringan", async ({ page, uji }) => {
  await uji({});
  await open(page);
  const box = page.getByLabel("Search symbol or name");
  for (const [q, sym] of [["nvda", "NVDA"], ["  Nvidia ", "NVDA"], ["gamestop", "GME"], ["SONY", "SONY"]] as const) {
    await box.fill(q);
    await expect(page.locator(".markets .sym").first()).toHaveText(sym);
  }
  await box.fill("zzzz");
  await expect(page.getByText("No matching markets")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(box).toHaveValue("");
  await expect(status(page)).toContainText("15 stocks, 33 markets");
});

test("saringan jenis dan ukuran benar-benar menyaring", async ({ page, uji }) => {
  await uji({});
  await open(page);
  const type = page.getByLabel("Type");
  const want: Record<string, RegExp> = { S1: /Stock lending/, S2: /USDG lending/, S3: /stock collateral/ };
  for (const [v, re] of Object.entries(want)) {
    await type.selectOption(v);
    const all = page.getByRole("button", { name: "Expand all" });
    if (await all.count()) await all.click();
    const rows = page.locator(".market-row");
    const n = await rows.count();
    expect(n).toBeGreaterThan(0);
    for (const t of await rows.allTextContents()) expect(t).toMatch(re);
    await expect(status(page)).toContainText(`${n} market`);
    await expect(page.locator(".off tr")).toHaveCount(0);
  }
  await type.selectOption("S5");
  await expect(page.locator(".off tr")).toHaveCount(4);
  await expect(page.locator(".market-row, .group-row")).toHaveCount(0);
  await type.selectOption("semua");
  await page.getByLabel("Minimum size").selectOption("10000");
  await page.getByRole("button", { name: "Market size" }).click();
  const sizes = await nums(page, 6);
  expect(sizes.length).toBeGreaterThan(0);
  for (const s of sizes) expect(s).toBeGreaterThanOrEqual(10_000);
});

test("semua kolom bisa diurutkan dua arah, nilai kosong selalu di bawah", async ({ page, uji }) => {
  await uji({});
  await open(page);
  for (const [name, col] of [["Base rate per year", 2], ["Reward", 3], ["After fees", 4], ["Withdrawable", 5], ["Market size", 6]] as const) {
    const b = page.locator("thead").getByRole("button", { name });
    for (const dir of ["descending", "ascending"]) {
      await b.click();
      await expect(page.getByRole("columnheader", { name })).toHaveAttribute("aria-sort", dir);
      const v = await nums(page, col);
      const known = v.filter((x) => x !== null);
      expect(v.slice(known.length).every((x) => x === null), `${name} ${dir}: kosong di bawah`).toBe(true);
      expect(known, `${name} ${dir}`).toEqual([...known].sort((a, z) => (dir === "ascending" ? a - z : z - a)));
    }
  }
  await page.locator("thead").getByRole("button", { name: "Stock" }).click();
  await expect(page.locator(".group-row").first()).toContainText("AAPL");
  await page.locator("thead").getByRole("button", { name: "Stock" }).click();
  await expect(page.locator(".markets tbody .sym").first()).toHaveText("USO");
});

test("buka semua, tutup semua, tampilkan lebih banyak, baris rapat diingat", async ({ page, uji }) => {
  await uji({});
  await open(page);
  await page.getByRole("button", { name: "Expand all" }).click();
  await expect(page.locator(".market-row")).toHaveCount(33);
  await page.getByRole("button", { name: "Collapse all" }).click();
  await expect(page.locator(".market-row.child")).toHaveCount(0);
  await page.locator("thead").getByRole("button", { name: "Market size" }).click();
  const shown = await page.locator(".market-row").count();
  const more = page.getByRole("button", { name: /^Show \d+ more/ });
  if (await more.count()) await more.click();
  await expect(page.locator(".market-row")).toHaveCount(33);
  expect(shown).toBeLessThanOrEqual(33);
  await page.getByLabel("Compact rows").check();
  await expect(page.locator("[data-density=rapat]")).toHaveCount(1);
  await page.reload();
  await expect(page.getByLabel("Compact rows")).toBeChecked();
});

test("pilih sampai tiga, bandingkan, tambah, hapus, dan muat ulang", async ({ page, uji }) => {
  await uji({});
  await open(page);
  await page.getByRole("button", { name: "Expand all" }).click();
  const box = page.locator(".market-row input");
  await box.nth(0).check();
  await expect(page.getByText("Pick one more.")).toBeVisible();
  await box.nth(1).check();
  await box.nth(2).check();
  await expect(box.nth(3)).toBeDisabled();
  await page.getByRole("button", { name: "Clear picks" }).click();
  await expect(page.locator(".pickbar")).toHaveCount(0);
  for (const i of [0, 1, 2]) await box.nth(i).check();
  await page.getByRole("link", { name: "Compare 3 markets" }).click();
  await expect(page.locator(".compare thead .sym")).toHaveCount(3);
  await expect(page.getByLabel("Add a market")).toBeDisabled();
  await page.getByRole("button", { name: /^Remove/ }).first().click();
  await expect(page.locator(".compare thead .sym")).toHaveCount(2);
  await page.getByLabel("Add a market").selectOption(VAULT);
  await expect(page.locator(".compare thead .sym").nth(2)).toHaveText("USDG");
  await page.reload();
  await expect(page.locator(".compare thead .sym")).toHaveCount(3);
  for (const n of [2, 1]) {
    await page.getByRole("button", { name: /^Remove/ }).first().click();
    await expect(page.locator(".compare thead .sym")).toHaveCount(n);
  }
  await expect(page.getByText("Pick one more market to compare.")).toBeVisible();
  await page.getByRole("button", { name: /^Remove/ }).first().click();
  await expect(page.getByText("No markets picked yet")).toBeVisible();
});

test("klik baris membuka detail; semua 33 detail lengkap, tautannya benar", async ({ page, uji, request }) => {
  await uji({});
  await open(page);
  await page.locator(".market-row", { hasText: "GME" }).locator("[data-f=netRate]").click();
  await expect(page.getByRole("heading", { level: 1, name: "GME" })).toBeVisible();
  await page.getByRole("link", { name: "All markets" }).click();
  await expect(page.locator(".group-row").first()).toBeVisible();
  const { rows } = await (await request.get("/api/snapshot")).json();
  expect(rows).toHaveLength(33);
  for (const r of rows) {
    await page.goto(`/market?id=${encodeURIComponent(r.id)}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(r.symbol);
    await expect(page.locator(".answer")).not.toContainText(/NaN|undefined|null|Infinity/);
    await expect(page.locator(".collapse tbody")).not.toContainText(/NaN|undefined|Infinity/);
    for (const a of await page.locator("main a[target=_blank]").all()) {
      expect(await a.getAttribute("href")).toMatch(/^https:\/\/(borro\.markets|app\.morpho\.org|robinhoodchain\.blockscout\.com)/);
      expect(await a.getAttribute("rel")).toContain("noopener");
    }
  }
  await page.goto("/market?id=borro:TIDAKADA");
  await expect(page.getByText("This market is not on the list")).toBeVisible();
});

test("riwayat: grafik, panah, dan tabel; pulih setelah gagal", async ({ page, uji }) => {
  await uji({});
  await page.route("**/api/snapshot?part=history", (r) => r.fulfill({ status: 500, body: "{}" }));
  await open(page, `/market?id=${encodeURIComponent(VAULT)}`);
  await expect(page.getByText("History cannot be fetched right now")).toBeVisible();
  await page.unroute("**/api/snapshot?part=history");
  await page.getByRole("button", { name: "Try again" }).click();
  const chart = page.locator(".chart-svg");
  await expect(chart).toBeVisible();
  await expect(page.getByText("30-day average")).toBeVisible();
  await chart.focus();
  await page.keyboard.press("End");
  const end = await page.locator(".readout").textContent();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".readout")).not.toHaveText(end!);
  await page.getByText("Open history table").click();
  expect(await page.locator(".scroll-y tbody tr").count()).toBeGreaterThan(5);
});

async function save(page: Page, kind: string, value: string, metric = "baseRate") {
  await page.getByLabel("Number to watch").selectOption(metric);
  await page.getByLabel("When to tell you").selectOption(kind);
  await page.locator("form input").fill(value);
  await page.getByRole("button", { name: "Save alert" }).click();
}

test("alert turun, ubah, dan dua sekaligus terpicu; pasang lagi bekerja", async ({ page, uji }) => {
  await uji({});
  await open(page, "/");
  await page.goto(alertUrl);
  await expect(page.getByText("Current value: 1.11%")).toBeVisible();
  await save(page, "turun", "0,9");
  await save(page, "ubah", "0.5");
  await save(page, "naik", "2");
  await expect(page.locator(".alert-item")).toHaveCount(3);
  await uji({ set: { usdgApr: 0.004 }, offsetSeconds: 70 });
  await page.reload();
  const item = (t: string) => page.locator(".alert-item", { hasText: t });
  await expect(item("falls past 0.90%")).toContainText("Triggered");
  await expect(item("changes by at least 0.50")).toContainText("Triggered");
  await expect(item("rises past 2.00%")).toContainText("Active");
  await expect(page.locator(".toast")).toHaveCount(2);
  await page.locator(".toast").first().getByRole("button", { name: "Close message" }).click();
  await expect(page.locator(".toast")).toHaveCount(1);
  await item("falls past").getByRole("button", { name: "Set again" }).click();
  await expect(item("falls past")).toContainText("Active");
  await uji({ set: { usdgApr: 0.004 }, faults: { borro: "old" }, offsetSeconds: 140 });
  await page.getByRole("button", { name: "Set again" }).waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Set again" }).click();
  await expect(page.locator(".alert-item", { hasText: "Active" })).toHaveCount(0);
});

test("alert yang ambangnya sudah terlewati menjelaskan kapan ia berbunyi", async ({ page, uji }) => {
  await uji({});
  await page.goto(alertUrl);
  await expect(page.getByText("Current value: 1.11%")).toBeVisible();
  await page.locator("form input").fill("1");
  await expect(page.getByText("Already past this threshold")).toBeVisible();
  await page.locator("form input").fill("2");
  await expect(page.getByText("Already past this threshold")).toHaveCount(0);
  await page.getByLabel("When to tell you").selectOption("turun");
  await expect(page.getByText("Already past this threshold")).toBeVisible();
});

test("alert: isian salah ditolak, batas 20, hapus bisa dibatalkan", async ({ page, uji }) => {
  await uji({});
  await page.goto("/alerts");
  await expect(page.getByLabel("Market", { exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Save alert" }).click();
  await expect(page.getByText("Choose a market from the list.")).toBeVisible();
  await page.getByLabel("Market", { exact: true }).selectOption(VAULT);
  for (const v of ["0", "-1", "abc", "1.23456", "99999"]) {
    await page.locator("form input").fill(v);
    await page.getByRole("button", { name: "Save alert" }).click();
    await expect(page.getByText("Enter a number above 0")).toBeVisible();
  }
  await expect(page.locator(".alert-item")).toHaveCount(0);
  for (let i = 1; i <= 20; i++) await save(page, "naik", `${i + 1}`);
  await save(page, "naik", "50");
  await expect(page.locator(".alert-item")).toHaveCount(20);
  await expect(page.locator(".toast", { hasText: "Alert not saved" })).toBeVisible();
  await page.getByRole("button", { name: "Delete alert" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".alert-item")).toHaveCount(20);
});

test("notifikasi peramban: menyala setelah diizinkan, terkirim, bisa dimatikan", async ({ page, uji }) => {
  await uji({});
  await page.addInitScript(() => {
    const sent: string[] = [];
    let perm = localStorage.getItem("izin") ?? "default";
    class N {
      static get permission() { return perm; }
      static async requestPermission() { perm = "granted"; localStorage.setItem("izin", perm); return perm; }
      constructor(t: string) { sent.push(t); }
    }
    Object.assign(window, { Notification: N, sent });
  });
  await page.goto(alertUrl);
  await expect(page.getByText("Current value: 1.11%")).toBeVisible();
  await page.getByRole("button", { name: "Allow browser notifications" }).click();
  await expect(page.getByRole("button", { name: "Turn off browser notifications" })).toBeVisible();
  await save(page, "naik", "2");
  await uji({ set: { usdgApr: 0.03 }, offsetSeconds: 70 });
  await page.reload();
  await expect(page.locator(".toast")).toBeVisible();
  expect(await page.evaluate(() => (window as any).sent)).toHaveLength(1);
  await page.getByRole("button", { name: "Turn off browser notifications" }).click();
  await expect(page.getByRole("button", { name: "Allow browser notifications" })).toBeVisible();
});

test("tombol segarkan dan penyegaran otomatis mengambil angka baru serta menandainya", async ({ page, uji }) => {
  await uji({});
  await page.clock.install();
  await open(page);
  const cell = page.locator(".market-row", { hasText: "USDG" }).first().locator("[data-f=baseRate]");
  await expect(cell).toContainText("1.11%");
  await uji({ set: { usdgApr: 0.02 }, offsetSeconds: 70 });
  await page.getByRole("button", { name: "Refresh data" }).click();
  await expect(cell).toContainText("2.00%");
  await expect(cell.locator(".changed")).toHaveCount(1);
  await uji({ set: { usdgApr: 0.025 }, offsetSeconds: 200 });
  await page.clock.runFor(140_000);
  await expect(cell).toContainText("2.50%");
});

test("navigasi: semua menu di layar lebar dan HP, tautan kaki, 404", async ({ page, uji }) => {
  await uji({});
  const items = [["Compare", "/compare"], ["Alerts", "/alerts"], ["Methodology", "/methodology"], ["Risk", "/risk"], ["Markets", "/"]] as const;
  for (const w of [1440, 390]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto("/risk");
    for (const [name, path] of items) {
      if (w < 800) await page.getByRole("button", { name: "Menu" }).click();
      const nav = w < 800 ? page.getByRole("dialog") : page.getByRole("navigation", { name: "Main" });
      await nav.getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  }
  await page.goto("/risk#privacy");
  await expect(page.locator("#privacy")).toBeVisible();
  const r = await page.goto("/tidak-ada");
  expect(r?.status()).toBe(404);
  await page.getByRole("link", { name: "See all markets" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("HP: urutkan dari daftar pilihan dan catatan terbuka", async ({ page, uji }) => {
  await uji({});
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  await page.getByRole("button", { name: "Filters" }).click();
  const sort = page.getByLabel("Sort");
  for (const v of await sort.locator("option").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value))) {
    await sort.selectOption(v);
    await expect(sort).toHaveValue(v);
    await expect(page.locator(".market-row, .group-row").first()).toBeVisible();
  }
  await page.getByRole("button", { name: /^Notes on/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Market size");
  await page.getByRole("dialog").getByRole("button").first().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
