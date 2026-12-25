"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { POLL_SECONDS } from "@config/freshness";
import { evaluate, isAlertRule, metricLabel, type AlertRule } from "@/lib/alerts";
import { copy } from "@/lib/copy";
import { dateTimeWita, percent } from "@/lib/format";
import { readStore, writeStore } from "@/lib/storage";
import type { HistoryPayload, NormalizedRow, Snapshot, SourceInfo } from "@/lib/types";
import { isSnapshot, recompute } from "@/lib/view";
import { Button } from "./ui";

interface Toast {
  id: number;
  title: string;
  body: string;
}

interface DataState {
  snapshot: Snapshot | null;
  sources: SourceInfo[];
  rows: NormalizedRow[];
  /** Jam acuan server, epoch detik. 0 sebelum data pertama. */
  now: number;
  loading: boolean;
  /** Server sendiri tidak menjawab. */
  failedAt: number | null;
  /** Kunci `rowId:field` yang nilainya berubah pada pembaruan terakhir. */
  changed: ReadonlySet<string>;
  refresh: () => void;
  alerts: AlertRule[];
  alertsPersisted: boolean;
  setAlerts: (next: (prev: AlertRule[]) => AlertRule[]) => void;
  toast: (title: string, body: string) => void;
}

const Ctx = createContext<DataState | null>(null);

export function useData(): DataState {
  const v = useContext(Ctx);
  if (!v) throw new Error("DataProvider tidak ada");
  return v;
}

const watched = ["baseRate", "rewardRate", "netRate", "sizeUsd", "withdrawable"] as const;

function diff(a: Snapshot | null, b: Snapshot): Set<string> {
  const out = new Set<string>();
  if (!a) return out;
  const old = new Map(a.rows.map((r) => [r.id, r]));
  for (const r of b.rows) {
    const p = old.get(r.id);
    if (p) for (const f of watched) if (p[f] !== r[f]) out.add(`${r.id}:${f}`);
  }
  return out;
}

function loadAlerts(): AlertRule[] {
  try {
    const v: unknown = JSON.parse(readStore("alerts") ?? "[]");
    return Array.isArray(v) ? v.filter(isAlertRule) : [];
  } catch {
    return [];
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [alerts, setAlertState] = useState<AlertRule[]>([]);
  const [alertsPersisted, setPersisted] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const clock = useRef({ server: 0, local: 0 });
  const last = useRef<Snapshot | null>(null);
  const alertsRef = useRef<AlertRule[]>([]);
  const lastTry = useRef(0);
  const inflight = useRef(false);

  const serverNow = useCallback(
    () => (clock.current.server ? clock.current.server + Math.floor((performance.now() - clock.current.local) / 1000) : Math.floor(Date.now() / 1000)),
    [],
  );

  const toast = useCallback((title: string, body: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, title, body }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);

  const setAlerts = useCallback((next: (prev: AlertRule[]) => AlertRule[]) => {
    alertsRef.current = next(alertsRef.current);
    setAlertState(alertsRef.current);
    setPersisted(writeStore("alerts", JSON.stringify(alertsRef.current)));
  }, []);

  const check = useCallback(
    (snap: Snapshot, at: number) => {
      if (alertsRef.current.length === 0) return;
      const { rules, fired } = evaluate(alertsRef.current, snap.rows, recompute(snap.sources, at), copy.alertHeld, at);
      if (JSON.stringify(rules) !== JSON.stringify(alertsRef.current)) setAlerts(() => rules);
      for (const r of fired) {
        if (!r.hit) continue;
        const body = `${metricLabel[r.metric]}: dari ${percent(r.hit.from)} ke ${percent(r.hit.to)}. ${dateTimeWita(r.hit.at)}, sumber ${r.hit.source}.`;
        toast(`Alert: ${r.label}`, body);
        if (readStore("notif") === "1" && "Notification" in window && Notification.permission === "granted") {
          try {
            new Notification(`Alert: ${r.label}`, { body, tag: r.id });
          } catch {
            /* Sebagian peramban HP hanya mengizinkan notifikasi dari service worker; toast tetap tampil. */
          }
        }
      }
    },
    [setAlerts, toast],
  );

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    lastTry.current = performance.now();
    setLoading(true);
    try {
      const res = await fetch("/api/snapshot", { headers: { accept: "application/json" }, signal: AbortSignal.timeout(25_000) });
      if (!res.ok) throw new Error(String(res.status));
      const body: unknown = await res.json();
      if (!isSnapshot(body)) throw new Error("bentuk");
      clock.current = { server: body.generatedAt, local: performance.now() };
      setChanged(diff(last.current, body));
      last.current = body;
      setSnapshot(body);
      setNow(body.generatedAt);
      setFailedAt(null);
      check(body, body.generatedAt);
    } catch {
      setFailedAt(serverNow());
      if (last.current) check(last.current, serverNow());
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  }, [check, serverNow]);

  useEffect(() => {
    alertsRef.current = loadAlerts();
    setAlertState(alertsRef.current);
    void refresh();
    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setNow(serverNow());
      if (performance.now() - lastTry.current >= POLL_SECONDS * 1000) void refresh();
    }, 10_000);
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setNow(serverNow());
      if (performance.now() - lastTry.current >= POLL_SECONDS * 1000) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, serverNow]);

  const sources = useMemo(() => (snapshot ? recompute(snapshot.sources, now) : []), [snapshot, now]);
  const rows = useMemo(() => snapshot?.rows ?? [], [snapshot]);
  const value = useMemo<DataState>(
    () => ({ snapshot, sources, rows, now, loading, failedAt, changed, refresh: () => void refresh(), alerts, alertsPersisted, setAlerts, toast }),
    [snapshot, sources, rows, now, loading, failedAt, changed, refresh, alerts, alertsPersisted, setAlerts, toast],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <ToastItem key={t.id} title={t.title} body={t.body} onClose={() => setToasts((x) => x.filter((y) => y.id !== t.id))} />
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function ToastItem({ title, body, onClose }: { title: string; body: string; onClose: () => void }) {
  return (
    <div className="toast">
      <div>
        <b>{title}</b>
        {body}
      </div>
      <Button icon="close" aria-label="Tutup pemberitahuan" onClick={onClose} />
    </div>
  );
}

export type HistoryState = { state: "memuat" | "galat"; data: null } | { state: "siap"; data: HistoryPayload };

/** Riwayat hanya diambil saat halaman detail dibuka. */
export function useHistory(): HistoryState & { retry: () => void } {
  const [s, set] = useState<HistoryState>({ state: "memuat", data: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    set({ state: "memuat", data: null });
    fetch("/api/snapshot?bagian=riwayat", { signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(25_000)]) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: HistoryPayload) => {
        if (d.version !== 1 || !Array.isArray(d.series)) throw new Error("bentuk");
        set({ state: "siap", data: d });
      })
      .catch(() => {
        if (!ctl.signal.aborted) set({ state: "galat", data: null });
      });
    return () => ctl.abort();
  }, [n]);
  return { ...s, retry: () => setN((x) => x + 1) };
}
