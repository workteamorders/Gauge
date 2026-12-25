// Membuat public/og.png dan public/apple-icon.png dari nama di config/brand.ts. Pakai: pnpm og
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../config/brand.ts", import.meta.url), "utf8");
const get = (k) => new RegExp(`${k}: "([^"]+)"`).exec(src)[1];
const font = readFileSync(new URL("../src/fonts/newsreader.woff2", import.meta.url)).toString("base64");
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const bars = [0.24, 0.68, 0.41].map((w) => `<i><u style="width:${w * 100}%"></u></i>`).join("");
await p.setContent(`<style>@font-face{font-family:S;src:url(data:font/woff2;base64,${font});font-weight:300 500}
body{margin:0;width:1200px;height:630px;background:#141517;color:#ece8e1;font-family:S;position:relative}
h1{position:absolute;left:80px;top:64px;margin:0;font-size:120px;line-height:1;font-weight:300;letter-spacing:-3px}
p{position:absolute;left:84px;top:204px;margin:0;font-size:40px;width:800px;line-height:1.25}
div{position:absolute;left:84px;bottom:72px;width:1032px}
i{display:block;height:8px;background:#45433f;margin-top:44px}u{display:block;height:8px;background:#ffdfb0;box-shadow:0 0 34px 3px rgba(255,205,140,.5)}</style>
<h1>${get("name")}</h1><p>${get("tagline")}</p><div>${bars}</div>`);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname });
await p.setViewportSize({ width: 180, height: 180 });
await p.setContent(`<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>${readFileSync(new URL("../public/icon.svg", import.meta.url), "utf8")}`);
await p.screenshot({ path: new URL("../public/apple-icon.png", import.meta.url).pathname });
await b.close();
