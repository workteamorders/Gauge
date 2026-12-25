import { expect, test, type Locator, type Page } from "@playwright/test";

const detail = `/market?id=${encodeURIComponent("morpho:4663:0x7508bd22c3b5623163666c34ef911c0bc36e36b4fce1a9093b7f22237e9016b0")}`;

test.beforeEach(async ({ page, request, isMobile }) => {
  test.skip(isMobile, "Gerak kursor hanya untuk tetikus");
  await page.setViewportSize({ width: 1440, height: 900 });
  await request.post("/__uji", { data: JSON.stringify({ reset: true }) });
});

/** Nama animasi dan transisi yang sedang berjalan di dalam sebuah elemen, termasuk pseudo-elemen. */
const running = (l: Locator) =>
  l.evaluate((el) => el.getAnimations({ subtree: true }).map((a) => (a instanceof CSSAnimation ? a.animationName : (a as CSSTransition).transitionProperty)));

async function expectMove(l: Locator, name: string) {
  await l.hover();
  await expect.poll(() => running(l), { intervals: [5, 10, 20], timeout: 1500 }).toContain(name);
}
const kind = (page: Page) => page.locator(".pool").getAttribute("data-kind");

test("tiap benda bergerak menurut artinya", async ({ page }) => {
  await page.goto("/");
  await page.locator(".group-row .lamp").first().waitFor();
  await page.waitForTimeout(700);
  await expectMove(page.locator(".masthead .brand"), "ignite");
  await expectMove(page.getByRole("button", { name: "Refresh data" }), "turn");
  await expectMove(page.locator(".source-strip .status[data-s=ok]").first(), "beat");
  await expectMove(page.locator(".source-strip .status[data-s=disabled]").first(), "flicker");
  await expectMove(page.locator(".group-row").first(), "glint");
  await page.goto(detail);
  await expectMove(page.getByRole("link", { name: "Set an alert" }), "swing");
  await expectMove(page.getByRole("link", { name: "Compare", exact: true }).last(), "flip");
  await page.locator(".split-bar .on-lit").hover();
  await expect(page.locator(".split-labels .on-dim")).toHaveCSS("opacity", "0.35");
});

test("cahaya kursor berubah menurut benda di bawahnya", async ({ page }) => {
  await page.goto("/");
  await page.locator(".group-row .lamp").first().waitFor();
  await page.getByRole("link", { name: "Compare", exact: true }).first().hover();
  await expect.poll(() => kind(page)).toBe("control");
  await page.locator(".group-row .fig").first().hover();
  await expect.poll(() => kind(page)).toBe("lamp");
  await page.goto(detail);
  await page.locator(".chart-svg").hover();
  await expect.poll(() => kind(page)).toBe("chart");
  await expect(page.locator(".beam")).toHaveCSS("opacity", "1");
});

test("menunjuk angka menyalakan catatannya, tata letak tidak bergeser", async ({ page }) => {
  await page.goto("/");
  await page.locator(".market-row [data-f=netRate]").first().hover();
  await expect(page.locator(".margin-note [data-lit]")).toContainText("After fees");
  const box = () => page.locator(".group-row").first().boundingBox();
  await page.mouse.move(5, 500);
  const before = await box();
  await page.locator(".group-row").first().hover();
  await page.waitForTimeout(250);
  expect(await box()).toEqual(before);
});

test("gerak dikurangi mematikan semua efek kursor", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".group-row .lamp").first().waitFor();
  await page.locator(".group-row").first().hover();
  await page.waitForTimeout(60);
  await expect(page.locator(".pool")).toBeHidden();
  const names = await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation).map((a) => (a as CSSAnimation).animationName));
  expect(names).toEqual([]);
  await expect(page.locator(".group-row .lamp").first()).toHaveCSS("transform", "none");
});
