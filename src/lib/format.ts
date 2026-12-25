import type { N } from "./numbers";

/** Teks tetap dari brief bagian 8. */
export const MISSING = "Tidak tersedia dari sumber.";

const pct2 = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctFull = new Intl.NumberFormat("id-ID", { maximumSignificantDigits: 6 });
const int = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const six = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 6 });

/** Pecahan (0,0363) ke "3,63%". Nilai bukan nol di bawah 0,005% menjadi "<0,01%". */
export function percent(v: N): string {
  if (v === null) return MISSING;
  const p = v * 100;
  if (p === 0) return "0%";
  if (Math.abs(p) < 0.005) return p > 0 ? "<0,01%" : ">-0,01%";
  return `${pct2.format(p)}%`;
}

/** Nilai penuh untuk halaman detail. */
export function percentFull(v: N): string {
  if (v === null) return MISSING;
  return `${pctFull.format(v * 100)}%`;
}

export function money(v: N, unit: "USD" | "USDG"): string {
  if (v === null) return MISSING;
  if (v === 0) return `0 ${unit}`;
  if (v < 0.01) return `<0,01 ${unit}`;
  return `${v < 1000 ? two.format(v) : int.format(v)} ${unit}`;
}

export function quantity(v: N, unit: string): string {
  if (v === null) return MISSING;
  if (v > 0 && v < 0.000001) return `<0,000001 ${unit}`;
  return `${six.format(v)} ${unit}`;
}

export function duration(seconds: N): string {
  if (seconds === null) return MISSING;
  if (seconds < 60) return `${Math.round(seconds)} dtk`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} mnt`;
  if (seconds < 86400) {
    const m = Math.floor((seconds % 3600) / 60);
    return `${Math.floor(seconds / 3600)} jam${m ? ` ${m} mnt` : ""}`;
  }
  const h = Math.floor((seconds % 86400) / 3600);
  return `${Math.floor(seconds / 86400)} hari${h ? ` ${h} jam` : ""}`;
}

const parts = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Makassar",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function wita(epoch: number) {
  const p = Object.fromEntries(parts.formatToParts(new Date(epoch * 1000)).map((x) => [x.type, x.value]));
  return { date: `${p.day} ${p.month} ${p.year}`, clock: `${p.hour}.${p.minute}` };
}

/** "24 Des 2026 23.19" tanpa penanda zona; pemanggil menulis WITA, sesuai kalimat brief. */
export function dateTime(epoch: number): string {
  const w = wita(epoch);
  return `${w.date} ${w.clock}`;
}
export const dateTimeWita = (epoch: N): string => (epoch === null ? MISSING : `${dateTime(epoch)} WITA`);
export const clockWita = (epoch: N): string => (epoch === null ? MISSING : `${wita(epoch).clock} WITA`);
export const dayWita = (epoch: number): string => wita(epoch).date;
