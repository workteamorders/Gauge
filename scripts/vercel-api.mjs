// Mengemas src/lib/server/vercel.ts menjadi api/snapshot.js (satu berkas, disimpan di repo).
// Dengan --cek: gagal bila berkas itu tertinggal dari kode sumbernya.
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("..", import.meta.url).pathname;
const file = "api/snapshot.js";
const check = process.argv.includes("--cek");
const r = await build({
  absWorkingDir: root,
  entryPoints: ["src/lib/server/vercel.ts"],
  outfile: file,
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node22",
  minifySyntax: true,
  legalComments: "none",
  banner: { js: "// Dibuat otomatis oleh `pnpm vercel:api`. Jangan disunting langsung." },
  write: !check,
});
if (check && readFileSync(root + file, "utf8") !== r.outputFiles[0].text) {
  console.error("GAGAL vercel: api/snapshot.js tertinggal. Jalankan `pnpm vercel:api`, lalu commit.");
  process.exit(1);
}
console.log(check ? "LOLOS vercel: api/snapshot.js sesuai sumber" : `ditulis: ${file}`);
