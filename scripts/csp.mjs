// Setelah build: menulis CSP script-src berisi hash skrip inline ke setiap halaman.
// Hash dipakai agar 'unsafe-inline' tidak diperlukan. connect-src dan lainnya ada di public/_headers.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = new URL("../out/", import.meta.url).pathname;
const files = readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".html"));
for (const f of files) {
  const p = join(out, f);
  const html = readFileSync(p, "utf8").replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "");
  const hashes = new Set();
  for (const m of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    hashes.add(`'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
  }
  const meta = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' ${[...hashes].join(" ")}; connect-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'">`;
  if (!html.includes("<head>")) throw new Error(`tanpa <head>: ${f}`);
  writeFileSync(p, html.replace("<head>", `<head>${meta}`));
}
console.log(`CSP: ${files.length} halaman`);
