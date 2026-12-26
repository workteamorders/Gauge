"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { alreadyPast, HELD_MISSING, metricLabel, parsePercent, rearm, type AlertKind, type AlertMetric, type AlertRule } from "@/lib/alerts";
import { copy } from "@/lib/copy";
import { dateTimeWita, percent } from "@/lib/format";
import { readStore, writeStore } from "@/lib/storage";
import { arrange, defaultFilter, defaultSort, rowTitle } from "@/lib/view";
import { useData } from "./data";
import { Icon, type IconName } from "./icons";
import { Button, Dialog, EmptyState, Notice, SelectField, TextField } from "./ui";

const kindText: Record<AlertKind, string> = { naik: "rises past", turun: "falls past", ubah: "changes by at least" };
const THRESHOLD_ERROR = "Enter a number above 0, up to 4 decimals. Example: 3.5";
const MAX_ALERTS = 20;

const states: Record<AlertRule["status"], { icon: IconName; text: string; s: string }> = {
  aktif: { icon: "bell", text: "Active", s: "ok" },
  ditahan: { icon: "hold", text: "On hold", s: "stale" },
  terpicu: { icon: "ok", text: "Triggered", s: "info" },
};

export function AlertItem({ rule, current, onDelete, onRearm }: { rule: AlertRule; current: number | null; onDelete: () => void; onRearm: () => void }) {
  const st = states[rule.status];
  const unit = rule.kind === "ubah" ? `${percent(rule.threshold).replace("%", "")} percentage points` : percent(rule.threshold);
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
        {metricLabel[rule.metric]} {kindText[rule.kind]} {unit}. Current value: {current === null ? "not available" : percent(current)}.
      </p>
      {rule.holdReason && rule.status === "ditahan" && <p className="small muted">{rule.holdReason}</p>}
      {rule.hit && (
        <p className="small">
          From {percent(rule.hit.from)} to {percent(rule.hit.to)}, {dateTimeWita(rule.hit.at)}, source {rule.hit.source}.
        </p>
      )}
      <div className="actions">
        {rule.status === "terpicu" && (
          <Button size="sm" onClick={onRearm}>
            Set again
          </Button>
        )}
        <Button size="sm" variant="danger" onClick={onDelete}>
          Delete alert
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
  if (perm === "tidak-didukung") return <p className="small muted">This browser does not support notifications. Alerts still appear on the page.</p>;
  if (perm === "denied") return <p className="small muted">Notifications are blocked in your browser settings. Alerts still appear on the page.</p>;
  const active = perm === "granted" && on;
  return (
    <div className="stack">
      <p className="small muted">Browser notifications are optional and only work while this page is open.</p>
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
          toast("Browser notifications on", copy.alertScope);
        }}
      >
        {active ? "Turn off browser notifications" : "Allow browser notifications"}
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
  const past = alreadyPast(kind, value, parsePercent(threshold));
  const held = sources.find((s) => s.id === row?.sourceId)?.status;
  const sorted = arrange(rows, defaultFilter, defaultSort);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = parsePercent(threshold);
    const next = { ...(row ? {} : { row: "Choose a market from the list." }), ...(t === null ? { threshold: THRESHOLD_ERROR } : {}) };
    setErrors(next);
    if (!row || t === null) {
      (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(row ? "input" : "select")?.focus();
      return;
    }
    if (alerts.length >= MAX_ALERTS) {
      toast("Alert not saved", `Up to ${MAX_ALERTS} alerts. Delete one first.`);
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
      holdReason: !fresh ? copy.alertHeld : value === null ? HELD_MISSING : null,
      hit: null,
    };
    setAlerts((p) => [rule, ...p]);
    setThreshold("");
    toast("Alert saved", `${rule.label}. ${copy.alertScope}`);
  };

  return (
    <div className="alert-grid">
      <form className="form" onSubmit={submit} noValidate aria-labelledby="form-judul">
        <h2 id="form-judul">Set an alert</h2>
        <Notice status="info">{copy.alertScope}</Notice>
        <SelectField
          label="Market"
          value={rowId}
          error={errors.row}
          disabled={!snapshot}
          help={snapshot ? undefined : loading ? copy.loading : "Market data cannot be fetched yet."}
          onChange={(e) => {
            setRowId(e.target.value);
            setErrors((x) => ({ ...(x.threshold ? { threshold: x.threshold } : {}) }));
          }}
        >
          <option value="">Choose a market</option>
          {sorted.map((r) => (
            <option key={r.id} value={r.id}>
              {rowTitle(r)}
            </option>
          ))}
        </SelectField>
        <SelectField label="Number to watch" value={metric} onChange={(e) => setMetric(e.target.value as AlertMetric)}>
          {(Object.keys(metricLabel) as AlertMetric[]).map((m) => (
            <option key={m} value={m}>
              {metricLabel[m]}
            </option>
          ))}
        </SelectField>
        <SelectField label="When to tell you" value={kind} onChange={(e) => setKind(e.target.value as AlertKind)}>
          <option value="naik">Rises past the threshold</option>
          <option value="turun">Falls past the threshold</option>
          <option value="ubah">Changes by a set number of points</option>
        </SelectField>
        <TextField
          label={kind === "ubah" ? "Change, in percentage points" : "Threshold, in percent per year"}
          inputMode="decimal"
          placeholder="Example: 3.5"
          autoComplete="off"
          maxLength={10}
          value={threshold}
          error={errors.threshold}
          help={row ? `Current value: ${value === null ? copy.missing : percent(value)}${past ? ". Already past this threshold, so the alert waits until the value moves back and crosses it again." : ""}` : undefined}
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
          Save alert
        </Button>
        <p className="help">Stored on this device only. Nothing is sent to a server.</p>
      </form>

      <section className="stack" aria-labelledby="daftar-judul">
        <h2 id="daftar-judul">Your alerts</h2>
        <p>{copy.alertScope}</p>
        {!alertsPersisted && <Notice status="error">Your browser refused storage. Alerts will be lost when you close the page.</Notice>}
        {alerts.length === 0 ? (
          <EmptyState title="No alerts yet">Choose a market and a threshold in the form, then save. Your first alert will appear here.</EmptyState>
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
                  const live = sources.find((s) => s.id === r?.sourceId)?.status === "ok" && !(a.metric === "rewardRate" && r?.rewardStale);
                  setAlerts((p) => p.map((x) => (x.id === a.id ? rearm(x, live ? (r?.[a.metric] ?? null) : null, live ? HELD_MISSING : copy.alertHeld) : x)));
                }}
              />
            ))}
          </ul>
        )}
        <NotificationControl />
      </section>

      <Dialog open={deleting !== null} title="Delete this alert?" onClose={() => setDeleting(null)}>
        <p>{deleting?.label}. A deleted alert cannot be restored.</p>
        <div className="dialog-actions">
          <Button onClick={() => setDeleting(null)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              setAlerts((p) => p.filter((x) => x.id !== deleting?.id));
              setDeleting(null);
            }}
          >
            Delete alert
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
