"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { dayWita, percent } from "@/lib/format";
import type { HistoryPoint } from "@/lib/types";

const H = 260;
const L = 62;
const R = 12;
const T = 14;
const B = 34;

interface Props {
  title: string;
  method: string;
  points: readonly HistoryPoint[];
  label: string;
  secondLabel?: string;
  /** Kolom tambahan di tabel pendamping, misalnya nilai share mentah. */
  raw?: { label: string; format: (p: HistoryPoint) => string };
}

/** Potongan garis dipisah di titik kosong, jadi null tidak pernah digambar sebagai nol. */
function segments(points: readonly HistoryPoint[], get: (p: HistoryPoint) => number | null, x: (t: number) => number, y: (v: number) => number): string {
  let d = "";
  let pen = false;
  for (const p of points) {
    const v = get(p);
    if (v === null) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${x(p.t).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  }
  return d;
}

/** Letak ditulis lewat CSSOM supaya berkasnya meluncur ke titik terdekat (hanya transform). */
const place = (x: number, y: number) => (el: SVGElement | null) => {
  if (el) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
};

function niceTop(max: number): number {
  if (max <= 0) return 0.0001;
  const p = 10 ** Math.floor(Math.log10(max));
  const m = [1, 2, 2.5, 4, 5, 8, 10].find((k) => k * p >= max) ?? 10;
  return m * p;
}

export function HistoryChart({ title, method, points, label, secondLabel, raw }: Props) {
  const id = useId();
  const [at, setAt] = useState<number | null>(null);
  /** Lebar mengikuti wadah, supaya huruf sumbu tetap 13px di layar sempit. */
  const [W, setW] = useState(720);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const usable = useMemo(() => points.filter((p) => p.value !== null || (secondLabel && p.second !== null)), [points, secondLabel]);
  const values = usable.flatMap((p) => [p.value, secondLabel ? p.second : null]).filter((v): v is number => v !== null);
  const first = usable[0];
  const last = usable.at(-1);
  if (!first || !last) return null;

  const top = niceTop(Math.max(...values));
  const x = (t: number) => L + ((t - first.t) / Math.max(1, last.t - first.t)) * (W - L - R);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => k * top);
  const cur = at === null ? null : (usable[at] ?? null);

  const shown = cur ?? last;

  const move = (i: number) => setAt(Math.max(0, Math.min(usable.length - 1, i)));
  const onKey = (e: KeyboardEvent) => {
    const from = at ?? usable.length - 1;
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: usable.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    move(to);
  };
  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const t = first.t + (((e.clientX - box.left) / box.width) * W - L) / ((W - L - R) / (last.t - first.t));
    let near = 0;
    usable.forEach((p, i) => {
      if (Math.abs(p.t - t) < Math.abs((usable[near]?.t ?? 0) - t)) near = i;
    });
    setAt(near);
  };
  const read = (p: HistoryPoint) =>
    `${dayWita(p.t)}: ${label} ${p.value === null ? "not available" : percent(p.value)}${secondLabel ? `, ${secondLabel} ${p.second === null ? "not available" : percent(p.second)}` : ""}`;

  return (
    <figure className="chart">
      <figcaption>
        <b id={`${id}-t`}>{title}</b>
        <span className="small muted" id={`${id}-d`}>
          {method} Vertical axis: percent per year. Horizontal axis: date.
        </span>
      </figcaption>
      <p className="key">
        <span>
          <span className="swatch" />
          {label}
        </span>
        {secondLabel && (
          <span>
            <span className="swatch swatch-2" />
            {secondLabel}
          </span>
        )}
      </p>
      <svg
        ref={svg}
        className="chart-svg"
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="slider"
        tabIndex={0}
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        aria-valuemin={0}
        aria-valuemax={usable.length - 1}
        aria-valuenow={at ?? usable.length - 1}
        aria-valuetext={read(cur ?? last)}
        onKeyDown={onKey}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line className={v === 0 ? "axis" : "grid"} x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end">
              {percent(v)}
            </text>
          </g>
        ))}
        <text x={L} y={H - 10}>
          {dayWita(first.t)}
        </text>
        <text x={W - R} y={H - 10} textAnchor="end">
          {dayWita(last.t)}
        </text>
        {secondLabel && <path className="l2" d={segments(points, (p) => p.second, x, y)} />}
        <path className="l1 l1-glow" d={segments(points, (p) => p.value, x, y)} />
        <path className="l1" d={segments(points, (p) => p.value, x, y)} />
        {/* Berkas cahaya berpindah dengan transform, jadi ia meluncur ke titik terdekat. */}
        <g className="beam" data-on={cur !== null} ref={place(x(shown.t), 0)}>
          <line className="cursor" x1="0" x2="0" y1={T} y2={H - B} />
          {shown.value !== null && <circle className="p1" r="4.5" ref={place(0, y(shown.value))} />}
          {secondLabel && shown.second !== null && <circle className="p2" r="4.5" ref={place(0, y(shown.second))} />}
        </g>
      </svg>
      <p className="readout">{cur ? read(cur) : `Latest point, ${read(last)}. Move the pointer or use the left and right arrow keys.`}</p>
      <details>
        <summary>Open history table</summary>
        <div className="scroll-y" tabIndex={0} role="region" aria-label="History table">
          <table className="tbl plain">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col" className="r">
                  {label}
                </th>
                {secondLabel && (
                  <th scope="col" className="r">
                    {secondLabel}
                  </th>
                )}
                {raw && (
                  <th scope="col" className="r">
                    {raw.label}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.t}>
                  <th scope="row">{dayWita(p.t)}</th>
                  <td className="r num">{p.value === null ? "Not available" : percent(p.value)}</td>
                  {secondLabel && <td className="r num">{p.second === null ? "Not available" : percent(p.second)}</td>}
                  {raw && <td className="r num">{raw.format(p)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
