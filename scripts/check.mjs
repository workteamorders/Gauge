// Skrip penjaga. Pakai: node scripts/check.mjs <brand|copy|tokens|write|links|secrets>
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const walk = (dir, ext) =>
  !existsSync(join(root, dir))
    ? []
    : readdirSync(join(root, dir), { recursive: true })
        .map((f) => join(root, dir, f))
        .filter((f) => statSync(f).isFile() && ext.test(f));
const code = () => [...walk("src", /\.(ts|tsx|css)$/), ...walk("functions", /\.ts$/), ...walk("config", /\.ts$/)];
const bad = [];
const scan = (files, res, allow = () => false) => {
  for (const f of files)
    readFileSync(f, "utf8")
      .split("\n")
      .forEach((line, i) => {
        for (const re of res) {
          const m = line.match(re);
          if (m && !allow(line, f, m)) bad.push(`${relative(root, f)}:${i + 1}  "${m[0]}"  ${line.trim().slice(0, 110)}`);
        }
      });
};

const checks = {
  /** Nama produk hanya di config/brand.ts. */
  brand() {
    const name = /name:\s*"([^"]+)"/.exec(readFileSync(join(root, "config/brand.ts"), "utf8"))[1];
    scan([...code(), ...walk("public", /\.(js|json|svg|txt)$/)], [new RegExp(`\\b${name}\\b`)], (_, f) => f.endsWith("config/brand.ts"));
  },
  /** Kata yang menjanjikan, memeringkat, atau mengajak menyetor. */
  copy() {
    const words = ["terbaik", "top pick", "best", "rekomendasi", "recommended", "aman", "safe", "tanpa risiko", "dijamin", "guaranteed", "pasti", "passive income", "cuan", "apy tertinggi", "tertinggi", "highest", "earn now", "setor sekarang", "deposit sekarang", "mulai menabung", "teraudit", "legit", "audited", "risk-free", "deposit now", "start earning", "recommendation"];
    const res = words.map((w) => new RegExp(`(?<![\\w-])${w}(?![\\w-])`, "i"));
    const files = [...code().filter((f) => !f.endsWith(".css")), ...walk("public", /\.(js|svg)$/)];
    scan(files, res, (line) => /not guaranteed|no outside firm has audited|Not a recommendation|tidak dijamin/i.test(line));
  },
  /** Warna, ukuran, dan durasi liar di luar tokens.css. */
  tokens() {
    const css = walk("src/styles", /\.css$/).filter((f) => !f.endsWith("tokens.css"));
    scan(css, [/#[0-9a-f]{3,8}\b/i, /\brgba?\(/i, /\bhsla?\(/i]);
    scan(walk("src", /\.tsx$/), [/style=\{/, /(?<!&)#[0-9a-f]{6}\b/i], (line) => line.includes("themeColor"));
  },
  /** Tidak ada kode penulisan on-chain, dompet, endpoint berbayar, atau endpoint alamat dompet. */
  write() {
    const words = ["writeContract", "sendTransaction", "signMessage", "signTypedData", "personal_sign", "eth_sendRawTransaction", "eth_sendTransaction", "wagmi", "rainbowkit", "walletconnect", "window\\.ethereum", "/paid/", "/health/", "privateKey", "mnemonic", "graphql"];
    scan([...walk("src", /./), ...walk("functions", /./), ...walk("config", /./), join(root, "package.json")], words.map((w) => new RegExp(w, "i")));
  },
  /** Semua tautan internal menuju berkas yang ada; tautan keluar memakai rel yang benar. */
  links() {
    const pages = walk("out", /\.html$/);
    if (!pages.length) throw new Error("jalankan build dulu");
    for (const p of pages) {
      const html = readFileSync(p, "utf8");
      for (const [tag, href] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>/g)) {
        if (/^https?:/.test(href)) {
          if (!/rel="noopener noreferrer"/.test(tag)) bad.push(`${relative(root, p)}: rel hilang di ${href}`);
          continue;
        }
        const [path, hash] = href.split("?")[0].split("#");
        const file = path === "" ? p : join(root, "out", path === "/" ? "index.html" : `${path}.html`);
        if (!existsSync(file)) bad.push(`${relative(root, p)}: ${href} tidak ada`);
        else if (hash && !readFileSync(file, "utf8").includes(`id="${hash}"`)) bad.push(`${relative(root, p)}: jangkar ${href} tidak ada`);
      }
    }
    for (const r of ["pasar", "token", "stake", "airdrop", "earn", "deposit"]) if (existsSync(join(root, "out", `${r}.html`))) bad.push(`rute terlarang /${r}`);
  },
  /** Nama variabel rahasia dan host berkunci tidak boleh ada di bundel klien. */
  secrets() {
    const files = walk("out", /\.(js|html|txt|css)$/);
    if (!files.length) throw new Error("jalankan build dulu");
    const values = [process.env.RPC_URL, process.env.MORPHO_API_KEY].filter(Boolean).map((v) => new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    scan(files, [/RPC_URL/, /MORPHO_API_KEY/, /x-api-key/, /private\.api\.morpho/, /alchemy/i, ...values]);
  },
};

const name = process.argv[2];
if (!checks[name]) {
  console.error(`pilihan: ${Object.keys(checks).join(", ")}`);
  process.exit(2);
}
checks[name]();
if (bad.length) {
  console.error(`GAGAL ${name}: ${bad.length} temuan\n${bad.join("\n")}`);
  process.exit(1);
}
console.log(`LOLOS ${name}: 0 temuan`);
