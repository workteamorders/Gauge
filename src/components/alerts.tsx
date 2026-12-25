"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { metricLabel, parsePercent, rearm, type AlertKind, type AlertMetric, type AlertRule } from "@/lib/alerts";
import { copy } from "@/lib/copy";
import { dateTimeWita, percent } from "@/lib/format";
import { readStore, writeStore } from "@/lib/storage";
import { arrange, defaultFilter, defaultSort, rowTitle } from "@/lib/view";
import { useData } from "./data";
import { Icon, type IconName } from "./icons";
import { Button, Dialog, EmptyState, Notice, SelectField, TextField } from "./ui";

const kindText: Record<AlertKind, string> = { naik: "naik melewati", turun: "turun melewati", ubah: "berubah paling sedikit" };
const THRESHOLD_ERROR = "Isi angka di atas 0, paling banyak 4 desimal. Contoh: 3,5";
const MAX_ALERTS = 20;

const states: Record<AlertRule["status"], { icon: IconName; text: string; s: string }> = {
  aktif: { icon: "bell", text: "Aktif", s: "ok" },
  ditahan: { icon: "hold", text: "Ditahan", s: "stale" },
  terpicu: { icon: "ok", text: "Terpicu", s: "info" },
};

export function AlertItem({ rule, current, onDelete, onRearm }: { rule: AlertRule; current: number | null; onDelete: () => void; onRearm: () => void }) {
  const st = states[rule.status];
  const unit = rule.kind === "ubah" ? `${percent(rule.threshold).replace("%", "")} poin persentase` : percent(rule.threshold);
  return (
    <li className="alert-item">
      <div className="row">
        <h3>{rule.label}</h3>
        <span className="status" data-s={st.s}>
          <Icon name={st.icon} />
          {st.text}
        </span>
      </div>
      <p>
        {metricLabel[rule.metric]} {kindText[rule.kind]} {unit}. Nilai sekarang: {current === null ? "tidak tersedia" : percent(current)}.
      </p>
      {rule.holdReason && rule.status === "ditahan" && <p className="small muted">{rule.holdReason}</p>}
      {rule.hit && (
        <p className="small">
          Dari {percent(rule.hit.from)} ke {percent(rule.hit.to)}, {dateTimeWita(rule.hit.at)}, sumber {rule.hit.source}.
        </p>
      )}
      <div className="actions">
        {rule.status === "terpicu" && (
          <Button size="sm" onClick={onRearm}>
            Pasang ulang
          </Button>
        )}
        <Button size="sm" variant="danger" onClick={onDelete}>
          Hapus alert
        </Button>
      </div>
    </li>
  );
}

function NotificationControl() {
  const { toast } = useData();
  const [perm, setPerm] = useState<NotificationPermission | "tidak-didukung" | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setPerm("Notification" in window ? Notification.permission : "tidak-didukung");
    setOn(readStore("notif") === "1");
  }, []);
  if (perm === null) return null;
  if (perm === "tidak-didukung") return <p className="small muted">Peramban ini tidak mendukung notifikasi. Alert tetap tampil di halaman.</p>;
  if (perm === "denied") return <p className="small muted">Notifikasi diblokir di pengaturan peramban. Alert tetap tampil di halaman.</p>;
  const active = perm === "granted" && on;
  return (
    <div className="stack">
      <p className="small muted">Notifikasi peramban bersifat tambahan dan hanya bekerja selama halaman ini terbuka.</p>
      <Button
        icon="bell"
        aria-pressed={active}
        onClick={async () => {
          if (active) {
            writeStore("notif", "0");
            setOn(false);
            return;
          }
          const p = await Notification.requestPermission();
          setPerm(p);
          if (p !== "granted") return;
          writeStore("notif", "1");
          setOn(true);
          toast("Notifikasi peramban menyala", copy.alertScope);
        }}
      >
        {active ? "Matikan notifikasi peramban" : "Izinkan notifikasi peramban"}
      </Button>
    </div>
  );
}

export function Alerts() {
  const preset = useSearchParams().get("id");
  const { rows, sources, snapshot, loading, alerts, setAlerts, alertsPersisted, toast } = useData();
  const [rowId, setRowId] = useState(preset ?? "");
  const [metric, setMetric] = useState<AlertMetric>("baseRate");
  const [kind, setKind] = useState<AlertKind>("naik");
  const [threshold, setThreshold] = useState("");
  const [errors, setErrors] = useState<{ row?: string; threshold?: string }>({});
  const [deleting, setDeleting] = useState<AlertRule | null>(null);

  const row = rows.find((r) => r.id === rowId);
  const value = row?.[metric] ?? null;
  const held = sources.find((s) => s.id === row?.sourceId)?.status;
  const sorted = arrange(rows, defaultFilter, defaultSort);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = parsePercent(threshold);
    const next = { ...(row ? {} : { row: "Pilih satu pasar dari daftar." }), ...(t === null ? { threshold: THRESHOLD_ERROR } : {}) };
    setErrors(next);
    if (!row || t === null) {
      (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(row ? "input" : "select")?.focus();
      return;
    }
    if (alerts.length >= MAX_ALERTS) {
      toast("Alert belum disimpan", `Paling banyak ${MAX_ALERTS} alert. Hapus salah satu dulu.`);
      return;
    }
    const fresh = held === "ok" && !(metric === "rewardRate" && row.rewardStale);
    const rule: AlertRule = {
      id: crypto.randomUUID(),
      rowId: row.id,
      label: rowTitle(row),
      metric,
      kind,
      threshold: t,
      /** Data basi tidak boleh menjadi pembanding. */
      reference: fresh ? value : null,
      createdAt: Math.floor(Date.now() / 1000),
      status: fresh && value !== null ? "aktif" : "ditahan",
      holdReason: !fresh ? copy.alertHeld : value === null ? "Alert ditahan karena angka ini tidak tersedia dari sumber." : null,
      hit: null,
    };
    setAlerts((p) => [rule, ...p]);
    setThreshold("");
    toast("Alert tersimpan", `${rule.label}. ${copy.alertScope}`);
  };

  return (
    <div className="alert-grid">
      <form className="form" onSubmit={submit} noValidate aria-labelledby="form-judul">
        <h2 id="form-judul">Pasang alert</h2>
        <Notice status="info">{copy.alertScope}</Notice>
        <SelectField
          label="Pasar"
          value={rowId}
          error={errors.row}
          disabled={!snapshot}
          help={snapshot ? undefined : loading ? copy.loading : "Data pasar belum bisa diambil."}
          onChange={(e) => {
            setRowId(e.target.value);
            setErrors((x) => ({ ...(x.threshold ? { threshold: x.threshold } : {}) }));
          }}
        >
          <option value="">Pilih pasar</option>
          {sorted.map((r) => (
            <option key={r.id} value={r.id}>
              {rowTitle(r)}
            </option>
          ))}
        </SelectField>
        <SelectField label="Angka yang dipantau" value={metric} onChange={(e) => setMetric(e.target.value as AlertMetric)}>
          {(Object.keys(metricLabel) as AlertMetric[]).map((m) => (
            <option key={m} value={m}>
              {metricLabel[m]}
            </option>
          ))}
        </SelectField>
        <SelectField label="Kapan memberi tahu" value={kind} onChange={(e) => setKind(e.target.value as AlertKind)}>
          <option value="naik">Naik melewati ambang</option>
          <option value="turun">Turun melewati ambang</option>
          <option value="ubah">Berubah lebih dari sekian poin</option>
        </SelectField>
        <TextField
          label={kind === "ubah" ? "Perubahan, dalam poin persentase" : "Ambang, dalam persen per tahun"}
          inputMode="decimal"
          placeholder="Contoh: 3,5"
          autoComplete="off"
          maxLength={10}
          value={threshold}
          error={errors.threshold}
          help={row ? `Nilai sekarang: ${value === null ? copy.missing : percent(value)}` : undefined}
          onChange={(e) => {
            setThreshold(e.target.value);
            /** Galat hilang begitu isian benar, bukan saat blur, supaya tombol tidak bergeser ketika sedang diklik. */
            if (errors.threshold && parsePercent(e.target.value) !== null) setErrors((x) => (x.row ? { row: x.row } : {}));
          }}
          onBlur={() => {
            if (threshold !== "" && parsePercent(threshold) === null) setErrors((x) => ({ ...x, threshold: THRESHOLD_ERROR }));
          }}
        />
        <Button type="submit" variant="primary">
          Simpan alert
        </Button>
        <p className="help">Tersimpan di perangkat ini saja. Tidak ada yang dikirim ke server.</p>
      </form>

      <section className="stack" aria-labelledby="daftar-judul">
        <h2 id="daftar-judul">Daftar alert</h2>
        <p>{copy.alertScope}</p>
        {!alertsPersisted && <Notice status="error">Peramban menolak penyimpanan. Alert akan hilang saat halaman ditutup.</Notice>}
        {alerts.length === 0 ? (
          <EmptyState title="Belum ada alert">Pilih pasar dan ambang di formulir, lalu simpan. Alert pertama akan tampil di sini.</EmptyState>
        ) : (
          <ul>
            {alerts.map((a) => (
              <AlertItem
                key={a.id}
                rule={a}
                current={rows.find((r) => r.id === a.rowId)?.[a.metric] ?? null}
                onDelete={() => setDeleting(a)}
                onRearm={() => {
                  const r = rows.find((x) => x.id === a.rowId);
                  const live = sources.find((s) => s.id === r?.sourceId)?.status === "ok";
                  setAlerts((p) => p.map((x) => (x.id === a.id ? rearm(x, live ? (r?.[a.metric] ?? null) : null) : x)));
                }}
              />
            ))}
          </ul>
        )}
        <NotificationControl />
      </section>

      <Dialog open={deleting !== null} title="Hapus alert ini?" onClose={() => setDeleting(null)}>
        <p>{deleting?.label}. Alert yang dihapus tidak bisa dikembalikan.</p>
        <div className="dialog-actions">
          <Button onClick={() => setDeleting(null)}>Batal</Button>
          <Button
            variant="danger"
            onClick={() => {
              setAlerts((p) => p.filter((x) => x.id !== deleting?.id));
              setDeleting(null);
            }}
          >
            Hapus alert
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
