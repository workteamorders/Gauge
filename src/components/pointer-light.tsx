"use client";

import { useEffect, useRef } from "react";

/** Benda di bawah kursor menentukan bentuk cahayanya. Urutan penting: yang pertama cocok dipakai. */
const kinds: [string, string][] = [
  ["off", ".off tr, :disabled, [data-s='disabled']"],
  ["control", ".btn, .control, .nav a, .sort, .check, .radio, summary, .brand, .back"],
  ["lamp", ".group-row, .market-row, .split, .exit"],
  ["chart", ".chart-svg"],
  ["text", ".prose, .page-head p, .note-list, .footer"],
];

/**
 * Cahaya lembut yang mengikuti kursor. Hanya untuk tetikus, mati saat pengguna meminta gerak dikurangi,
 * dan tidak bekerja saat kursor diam karena digerakkan oleh peristiwa, bukan perulangan.
 */
export function PointerLight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last: PointerEvent | null = null;
    const draw = () => {
      frame = 0;
      const el = ref.current;
      if (!el || !last) return;
      const target = last.target instanceof Element ? last.target : null;
      el.style.transform = `translate3d(${last.clientX}px, ${last.clientY}px, 0)`;
      el.dataset.kind = kinds.find(([, sel]) => target?.closest(sel))?.[0] ?? "page";
      const btn = target?.closest<HTMLElement>(".btn");
      if (btn) {
        const box = btn.getBoundingClientRect();
        btn.style.setProperty("--mx", `${last.clientX - box.left}px`);
        btn.style.setProperty("--my", `${last.clientY - box.top}px`);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches || calm.matches) return;
      last = e;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const leave = () => {
      if (ref.current) ref.current.dataset.kind = "gone";
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <div className="pool" ref={ref} data-kind="gone" aria-hidden="true">
      <i className="pool-neutral" />
      <i className="pool-warm" />
    </div>
  );
}
