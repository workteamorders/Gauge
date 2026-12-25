"use client";

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import type { SourceStatus } from "@/lib/types";
import { buttonClass, type Variant } from "./button-class";
import { Icon, type IconName } from "./icons";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  busy?: boolean;
}

export function Button({ variant, size, icon, busy = false, children, className, type = "button", ...rest }: ButtonProps) {
  const iconOnly = !children;
  return (
    <button
      type={type}
      className={[buttonClass(variant, size), iconOnly && "btn-icon", className].filter(Boolean).join(" ")}
      data-busy={busy}
      aria-busy={busy || undefined}
      {...rest}
      onClick={busy ? undefined : rest.onClick}
    >
      {icon && <Icon name={icon} className={busy ? "btn-label" : undefined} />}
      {children && <span className="btn-label">{children}</span>}
      {busy && (
        <span className="btn-busy" aria-hidden="true">
          <span className="busy-bar" />
        </span>
      )}
    </button>
  );
}

interface FieldShell {
  label: string;
  help?: string;
  error?: string | null;
  className?: string;
}

function useField({ help, error }: Pick<FieldShell, "help" | "error">) {
  const id = useId();
  const described = [help && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  return { id, described };
}

function Shell({ id, label, help, error, className, children }: FieldShell & { id: string; children: ReactNode }) {
  return (
    <div className={["field", className].filter(Boolean).join(" ")}>
      <label htmlFor={id}>{label}</label>
      {children}
      {help && (
        <p className="help" id={`${id}-h`}>
          {help}
        </p>
      )}
      {error && (
        <p className="error" id={`${id}-e`} role="alert">
          <Icon name="error" />
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, help, error, className, ...rest }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const { id, described } = useField({ ...(help ? { help } : {}), ...(error ? { error } : {}) });
  return (
    <Shell id={id} label={label} help={help} error={error} className={className}>
      <input id={id} className="control" aria-describedby={described} aria-invalid={error ? true : undefined} {...rest} />
    </Shell>
  );
}

export function SelectField({ label, help, error, className, children, ...rest }: FieldShell & SelectHTMLAttributes<HTMLSelectElement>) {
  const { id, described } = useField({ ...(help ? { help } : {}), ...(error ? { error } : {}) });
  return (
    <Shell id={id} label={label} help={help} error={error} className={className}>
      <select id={id} className="control" aria-describedby={described} aria-invalid={error ? true : undefined} {...rest}>
        {children}
      </select>
    </Shell>
  );
}

const statusText: Record<SourceStatus, string> = { ok: "Data segar", stale: "Data basi", error: "Tidak tersedia", disabled: "Nonaktif" };

export function StatusBadge({ status }: { status: SourceStatus }) {
  return (
    <span className="status" data-s={status}>
      <Icon name={status} />
      {statusText[status]}
    </span>
  );
}

export function Notice({ status, children }: { status: "stale" | "error" | "info"; children: ReactNode }) {
  return (
    <div className="notice" data-s={status}>
      <Icon name={status === "info" ? "note" : status} />
      <div>{children}</div>
    </div>
  );
}

/** <dialog> asli: fokus terjebak di dalam, Esc menutup, fokus kembali ke pemicu. */
export function Dialog({ open, title, onClose, children, className }: { open: boolean; title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={className} aria-labelledby={id} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <>
          <div className="dialog-head">
            <h2 id={id}>{title}</h2>
            <Button variant="ghost" icon="close" aria-label="Tutup" onClick={onClose} />
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <svg viewBox="0 0 96 40" width="96" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M0 1H72M0 13H72M0 25H72M0 37H72" strokeDasharray="4 4" />
        <path d="M82 1V37" strokeWidth="2" />
      </svg>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function OutLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr"> (membuka tab baru)</span>
    </a>
  );
}
