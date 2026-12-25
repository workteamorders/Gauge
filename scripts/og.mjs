// Membuat public/og.png dan public/apple-icon.png dari nama di config/brand.ts. Pakai: pnpm og
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../config/brand.ts", import.meta.url), "utf8");
const get = (k) => new RegExp(`${k}: "([^"]+)"`).exec(src)[1];
const font = readFileSync(new URL("../src/fonts/source-serif-4.woff2", import.meta.url)).toString("base64");
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const bars = [1, 0.82, 0.93, 0.74, 0.88].map((w) => `<i style="width:${w * 780}px"></i>`).join("");
await p.setContent(`<style>@font-face{font-family:S;src:url(data:font/woff2;base64,${font});font-weight:400 700}
body{margin:0;width:1200px;height:630px;background:#f0f2f1;color:#231c2b;font-family:S;position:relative}
h1{position:absolute;left:80px;top:64px;margin:0;font-size:120px;line-height:1;font-weight:660;letter-spacing:-3px}
p{position:absolute;left:84px;top:204px;margin:0;font-size:40px;width:800px;line-height:1.25}
div{position:absolute;left:84px;bottom:72px;width:800px;border-top:3px solid #231c2b;padding-top:24px}
i{display:block;height:14px;background:#c3c9c8;margin-bottom:22px}b{position:absolute;right:80px;top:80px;bottom:72px;width:26px;background:#5a2a6e}</style>
<h1>${get("name")}</h1><p>${get("tagline")}</p><div>${bars}</div><b></b>`);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname });
await p.setViewportSize({ width: 180, height: 180 });
await p.setContent(`<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>${readFileSync(new URL("../public/icon.svg", import.meta.url), "utf8")}`);
await p.screenshot({ path: new URL("../public/apple-icon.png", import.meta.url).pathname });
await b.close();
