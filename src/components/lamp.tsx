"use client";

import type { ReactNode } from "react";

/** Lebar ditulis lewat CSSOM, karena CSP situs ini menolak atribut style. */
const width = (share: number) => (el: HTMLElement | null) => {
  if (el) el.style.width = `${Math.max(0.6, share * 100)}%`;
};

export function shareOf(free: number | null, size: number | null): number | null {
  return free === null || size === null || size <= 0 ? null : Math.min(1, free / size);
}

/**
 * Garis lampu: bagian menyala = yang bisa ditarik, bagian redup = sisanya.
 * Persentasenya selalu tertulis di dekatnya, jadi garis ini dekoratif bagi pembaca layar.
 */
export function Lamp({ share }: { share: number | null }) {
  if (share === null) return null;
  return (
    <span className="lamp" aria-hidden="true">
      {share > 0 && (
        <span className="lit" ref={width(share)}>
          <i />
        </span>
      )}
    </span>
  );
}

/** Lampu besar di halaman detail. Menunjuk satu bagian meredupkan bagian lain dan menerangkan labelnya. */
export function LampSplit({ share, lit, dim }: { share: number; lit: ReactNode; dim: ReactNode }) {
  return (
    <div className="split">
      <span className="split-bar" aria-hidden="true">
        <span className="split-part on-lit" ref={width(share)}>
          <span className="lamp">
            <span className="lit full">
              <i />
            </span>
          </span>
        </span>
        {share < 1 && (
          <span className="split-part split-dim on-dim">
            <span className="lamp" />
          </span>
        )}
      </span>
      <span className="split-labels">
        <span className="on-lit">{lit}</span>
        {share < 1 && <span className="on-dim">{dim}</span>}
      </span>
    </div>
  );
}
