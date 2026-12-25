/** Aritmetika yang menjaga null: satu operan null membuat hasil null, tidak pernah 0. */
export type N = number | null;

export function times(a: N, b: N): N {
  return a === null || b === null ? null : finite(a * b);
}
export function divide(a: N, b: N): N {
  return a === null || b === null || b === 0 ? null : finite(a / b);
}
export function finite(v: number): N {
  return Number.isFinite(v) ? v : null;
}

/** bigint ke desimal, hanya untuk tampilan. Bagian bulat dan pecahan dipisah agar presisi terjaga. */
export function toDecimal(raw: bigint, decimals: number): number {
  const base = 10n ** BigInt(decimals);
  return Number(raw / base) + Number(raw % base) / Number(base);
}
