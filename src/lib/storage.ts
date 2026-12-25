import { brand } from "@config/brand";

const memory = new Map<string, string>();
const key = (k: string) => `${brand.storagePrefix}.${k}`;

/** localStorage bisa gagal (mode privat, kuota). Bila gagal, nilai hidup di memori sampai halaman ditutup. */
export function readStore(k: string): string | null {
  try {
    return window.localStorage.getItem(key(k)) ?? memory.get(k) ?? null;
  } catch {
    return memory.get(k) ?? null;
  }
}

/** Mengembalikan true bila benar-benar tersimpan di perangkat. */
export function writeStore(k: string, v: string): boolean {
  memory.set(k, v);
  try {
    window.localStorage.setItem(key(k), v);
    return true;
  } catch {
    return false;
  }
}
