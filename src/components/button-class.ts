export type Variant = "primary" | "secondary" | "ghost" | "danger";

/** Dipakai tombol dan tautan yang tampil sebagai tombol. */
export const buttonClass = (variant: Variant = "secondary", size: "sm" | "md" | "lg" = "md") =>
  ["btn", variant !== "secondary" && `btn-${variant}`, size !== "md" && `btn-${size}`].filter(Boolean).join(" ");
