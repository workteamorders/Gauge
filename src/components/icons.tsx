import type { SVGProps } from "react";

const paths = {
  ok: "M3 9.5 7 13.5 15 4.5",
  stale: "M9 2.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM9 5.5V9.5L12 11",
  error: "M9 2.5 16.5 15.5H1.5ZM9 7V11M9 12.7V13.7",
  disabled: "M3 3H15V15H3ZM3 15 15 3",
  menu: "M2 4.5H16M2 9H16M2 13.5H16",
  close: "M4 4 14 14M14 4 4 14",
  back: "M10.5 3.5 5 9 10.5 14.5",
  out: "M7 3.5H3.5V14.5H14.5V11M10 3.5H14.5V8M14.5 3.5 8.5 9.5",
  search: "M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3ZM11.8 11.8 15.5 15.5",
  refresh: "M14.5 9A5.5 5.5 0 1 1 12.6 4.8M12.8 1.8V5.2H9.4",
  chevron: "M6 3 12 9 6 15",
  up: "M9 15V3.5M4.5 8 9 3.5 13.5 8",
  down: "M9 3V14.5M4.5 10 9 14.5 13.5 10",
  sort: "M5.5 15V3.5M2.5 6.5 5.5 3.5 8.5 6.5M12.5 3V14.5M9.5 11.5 12.5 14.5 15.5 11.5",
  bell: "M4.5 12.5V8a4.5 4.5 0 0 1 9 0V12.5L15 13.5H3ZM7.5 15.5H10.5",
  hold: "M6 4V14M12 4V14",
  note: "M3.5 2.5H14.5V15.5H3.5ZM6 6H12M6 9H12M6 12H9.5",
} as const;

export type IconName = keyof typeof paths;

/** Satu keluarga: kisi 18, garis 1,5, ujung siku. */
export function Icon({ name, className, ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" focusable="false" className={["ico", `ico-${name}`, className].filter(Boolean).join(" ")} {...rest}>
      <path d={paths[name]} />
    </svg>
  );
}

/** Tiga garis lampu; sebagian menyala. Menyala berurutan saat ditunjuk. */
export function BrandMark() {
  return (
    <svg className="mark" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false">
      <path className="mark-off" d="M2 6.5H26M2 14H26M2 21.5H26" />
      <path className="mark-on m1" d="M2 6.5H8" />
      <path className="mark-on m2" d="M2 14H20" />
      <path className="mark-on m3" d="M2 21.5H12" />
    </svg>
  );
}
