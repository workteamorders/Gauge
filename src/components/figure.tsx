import { brand } from "@config/brand";
import { copy } from "@/lib/copy";
import { duration, money, percent, percentFull, quantity } from "@/lib/format";
import type { NormalizedRow, NumericField, Origin } from "@/lib/types";

export const originLabel: Record<Origin, string> = { sumber: "dari sumber", hitung: `dihitung ${brand.name}` };
/** "Dari sumber. Catatan." untuk awal kalimat. */
export function originSentence(row: NormalizedRow, field: NumericField): string {
  const m = row.meta[field];
  if (!m) return "";
  const o = originLabel[m.origin];
  return `${o[0]?.toUpperCase()}${o.slice(1)}. ${m.note ?? ""}`.trim();
}
const mark: Record<Origin, string> = { sumber: "s", hitung: "h" };

export const fieldLabel: Record<NumericField, string> = {
  baseRate: "Basis",
  rewardRate: "Reward",
  netRate: "Setelah fee",
  borrowRate: "Biaya pinjam",
  utilization: "Utilisasi",
  supplied: "Total dipasok",
  borrowed: "Total dipinjam",
  withdrawable: "Likuiditas withdraw",
  sizeUsd: "Ukuran pasar",
  feedAgeSeconds: "Umur harga",
  priceUsd: "Harga referensi",
  lltv: "LLTV",
  suppliedTokens: "Saham dipasok",
  borrowedTokens: "Saham dipinjam",
  withdrawableTokens: "Saham bebas ditarik",
};

const rates = new Set<NumericField>(["baseRate", "rewardRate", "netRate", "borrowRate", "utilization", "lltv"]);
const amounts = new Set<NumericField>(["supplied", "borrowed", "withdrawable", "sizeUsd"]);

export function fieldText(row: NormalizedRow, field: NumericField, full = false): string {
  const v = row[field];
  if (rates.has(field)) return full ? percentFull(v) : percent(v);
  if (amounts.has(field)) return money(v, row.amountUnit);
  if (field === "feedAgeSeconds") return duration(v);
  if (field === "priceUsd") return money(v, "USD");
  return quantity(v, row.symbol);
}

interface Props {
  row: NormalizedRow;
  field: NumericField;
  size?: "table" | "mid" | "big";
  changed?: boolean;
  full?: boolean;
}

/** Komponen tunggal untuk setiap angka: nilai, satuan, dan penanda asal. */
export function Figure({ row, field, size = "table", changed = false, full = false }: Props) {
  const cls = ["fig", size !== "table" && `fig-${size}`].filter(Boolean).join(" ");
  const origin = row.meta[field]?.origin;
  if (row[field] === null) {
    return (
      <span className={cls}>
        <span className="fig-missing">{copy.missing}</span>
      </span>
    );
  }
  const text = fieldText(row, field, full);
  const cut = amounts.has(field) || field === "priceUsd" ? text.lastIndexOf(" ") : -1;
  return (
    <span className={cls}>
      <span className={["n", changed && "changed", field === "feedAgeSeconds" && "wraps"].filter(Boolean).join(" ")}>
        {cut < 0 ? text : text.slice(0, cut)}
        {cut >= 0 && <span className="unit"> {text.slice(cut + 1)}</span>}
        {origin && <sup aria-hidden="true">{mark[origin]}</sup>}
      </span>
      {origin === "hitung" && <span className="sr"> ({originLabel.hitung})</span>}
      {field === "rewardRate" && row.rewardStale && <span className="fig-stale">Data basi</span>}
    </span>
  );
}

export function MarkKey() {
  return (
    <p className="key">
      <span>
        <i>s</i> {originLabel.sumber}
      </span>
      <span>
        <i>h</i> {originLabel.hitung}, rumus di Metodologi
      </span>
    </p>
  );
}
