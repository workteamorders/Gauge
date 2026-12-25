"use client";

import { useState } from "react";
import type { AlertRule } from "@/lib/alerts";
import { copy } from "@/lib/copy";
import type { NormalizedRow, SourceInfo } from "@/lib/types";
import { defaultSort, type Sort } from "@/lib/view";
import { AlertItem } from "./alerts";
import { HistoryChart } from "./chart";
import { CompareTable } from "./compare";
import { ToastItem } from "./data";
import { Figure, MarkKey } from "./figure";
import { Lamp, LampSplit } from "./lamp";
import { Icon, type IconName } from "./icons";
import { Columns, GroupRow, MarketRow, SkeletonRows, TableHead } from "./market-table";
import { SourceLine } from "./source-status";
import { Button, Dialog, EmptyState, Notice, SelectField, StatusBadge, TextField } from "./ui";

const T = 1798125600;
const src = (id: SourceInfo["id"], label: string, status: SourceInfo["status"]): SourceInfo => ({
  id,
  label,
  url: "https://borro.markets",
  role: "utama",
  status,
  sourceReadAt: status === "ok" || status === "stale" ? T - (status === "stale" ? 5400 : 30) : null,
  fetchedAt: T,
  lastAttemptAt: T,
  ageSeconds: 30,
  staleAfter: 600,
});

const base: NormalizedRow = {
  id: "contoh:1",
  sourceId: "borro",
  kind: "S1",
  symbol: "AAA",
  name: "Sample Company A",
  variant: null,
  amountUnit: "USD",
  baseRate: 0.0123,
  rewardRate: 0.045,
  netRate: 0.0111,
  borrowRate: 0.02,
  utilization: 0.61,
  supplied: 125000,
  borrowed: 76250,
  withdrawable: 48750,
  sizeUsd: 125000,
  feedAgeSeconds: 240,
  priceUsd: 100,
  lltv: 0.625,
  suppliedTokens: 1250,
  borrowedTokens: 762.5,
  withdrawableTokens: 487.5,
  rewardToken: "SAMPLE",
  rewardStale: false,
  liquidityNote: null,
  sourceReadAt: T - 30,
  fetchedAt: T,
  meta: {
    baseRate: { origin: "sumber" },
    rewardRate: { origin: "sumber" },
    netRate: { origin: "hitung" },
    sizeUsd: { origin: "hitung" },
    withdrawable: { origin: "hitung" },
    feedAgeSeconds: { origin: "sumber" },
  },
  links: { protocol: "https://borro.markets", protocolName: "Sample", explorer: "https://borro.markets" },
  notices: [],
};
const samples: NormalizedRow[] = [
  base,
  { ...base, id: "contoh:2", symbol: "BBB", name: "Sample with tiny and zero values", baseRate: 0.000004, rewardRate: 0, netRate: 0.000004, sizeUsd: 0.42, withdrawable: 0.001, feedAgeSeconds: 190000 },
  { ...base, id: "contoh:3", symbol: "CCC", name: "Sample with missing fields and a stale reward", baseRate: null, netRate: null, rewardStale: true, withdrawable: null, feedAgeSeconds: null },
];

const alertBase: AlertRule = { id: "1", rowId: "contoh:1", label: "AAA, Stock lending", metric: "baseRate", kind: "naik", threshold: 0.02, reference: 0.0123, createdAt: T, status: "aktif", holdReason: null, hit: null };

const colors = ["surface", "surface-2", "surface-3", "lamp", "lamp-off", "text", "text-muted", "accent", "accent-strong", "accent-soft", "ok", "warning", "danger", "info", "off", "rule", "control-border"];
const icons: IconName[] = ["ok", "stale", "error", "disabled", "menu", "close", "back", "out", "search", "refresh", "up", "down", "sort", "bell", "hold", "note"];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function Styleguide() {
  const [open, setOpen] = useState(false);
  const [sort, setSort] = useState<Sort>(defaultSort);
  const noop = () => undefined;
  const points = Array.from({ length: 24 }, (_, i) => ({
    t: T - (23 - i) * 86400,
    value: i > 8 && i < 12 ? null : 0.012 + 0.004 * Math.sin(i / 3),
    second: 0.018 + 0.004 * Math.sin(i / 3),
  }));
  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Styleguide</h1>
        <p>
          Internal page. Every number here is a <span className="sample">SAMPLE</span>, not market data.
        </p>
      </div>

      <Block title="Color">
        <div className="sg-grid">
          {colors.map((c) => (
            <div className="sw" key={c}>
              <i className={`bg-${c}`} />
              --{c}
            </div>
          ))}
        </div>
      </Block>

      <Block title="Type">
        <h1>Page title, Newsreader</h1>
        <h2>Section title</h2>
        <h3>Small title</h3>
        <p className="prose">Body text, Figtree 16px with 1.6 line height. Numbers always use Newsreader, because its tabular figures line up.</p>
        <p className="num">0123456789 1,234,567.89</p>
        <p className="small muted">Small muted text, 14px.</p>
      </Block>

      <Block title="Icons">
        <div className="sg-grid">
          {icons.map((i) => (
            <span key={i} title={i}>
              <Icon name={i} />
            </span>
          ))}
        </div>
      </Block>

      <Block title="Buttons">
        {(["primary", "secondary", "ghost", "danger"] as const).map((v) => (
          <div className="sg-grid" key={v}>
            <Button variant={v} size="sm">
              Small
            </Button>
            <Button variant={v}>Medium</Button>
            <Button variant={v} size="lg">
              Large
            </Button>
            <Button variant={v} icon="bell">
              With icon
            </Button>
            <Button variant={v} busy>
              Loading data
            </Button>
            <Button variant={v} disabled>
              Disabled
            </Button>
            <Button variant={v} icon="close" aria-label="Icon-only sample" />
          </div>
        ))}
      </Block>

      <Block title="Forms">
        <div className="tools">
          <TextField label="Text" placeholder="Example: 3.5" help="Help text under the field." />
          <TextField label="Text, error" defaultValue="abc" error="Enter a number above 0, up to 4 decimals. Example: 3.5" />
          <TextField label="Text, disabled" disabled defaultValue="Cannot be changed" />
          <SelectField label="Select">
            <option>All</option>
          </SelectField>
        </div>
        <div className="sg-grid">
          <label className="radio">
            <input type="checkbox" defaultChecked /> Checked
          </label>
          <label className="radio">
            <input type="checkbox" /> Unchecked
          </label>
          <label className="radio">
            <input type="checkbox" disabled /> Disabled
          </label>
        </div>
      </Block>

      <Block title="Data status">
        <div className="sg-grid">
          <StatusBadge status="ok" />
          <StatusBadge status="stale" />
          <StatusBadge status="error" />
          <StatusBadge status="disabled" />
        </div>
        <ul className="sources">
          <SourceLine s={src("borro", "Fresh", "ok")} />
          <SourceLine s={src("morpho", "Stale", "stale")} />
          <SourceLine s={src("borro-stats", "Failed", "error")} />
          <SourceLine s={src("sushi", "Inactive", "disabled")} />
        </ul>
        <Notice status="stale">{copy.stale(T - 5400)}</Notice>
        <Notice status="error">{copy.sourceError("Sample")}</Notice>
        <Notice status="info">{copy.alertScope}</Notice>
      </Block>

      <Block title="Lamps">
        <p>The warm color means one thing only: withdrawable. Point at a line to see it brighten.</p>
        <Lamp share={0.12} />
        <Lamp share={0.6} />
        <Lamp share={1} />
        <LampSplit share={0.35} lit="Withdrawable 35.00%" dim="On loan 65.00%" />
      </Block>

      <Block title="Labelled numbers">
        <MarkKey />
        <dl className="figures">
          {samples.map((r) => (
            <div key={r.id}>
              <dt>{r.name}</dt>
              <dd>
                <Figure row={r} field="baseRate" size="big" />
              </dd>
              <dd>
                <Figure row={r} field="withdrawable" size="mid" changed={r === base} />
              </dd>
            </div>
          ))}
        </dl>
      </Block>

      <Block title="Market table">
        <p>
          <span className="sample">SAMPLE</span>
        </p>
        <table className="tbl markets" role="table">
          <Columns />
          <TableHead sort={sort} set={setSort} />
          <tbody role="rowgroup">
            <GroupRow group={{ symbol: "AAA", name: "Sample Company A", rows: samples, largest: base }} open stale changed={new Set()} onToggle={noop} />
            {samples.map((r, i) => (
              <MarketRow
                key={r.id}
                row={r}
                source={src("borro", "Sample", i === 2 ? "stale" : "ok")}
               
                child={i > 0}
                active={i === 1}
                picked={i === 0}
                pickDisabled={i === 2}
                changed={new Set(["contoh:1:baseRate"])}
                onPick={noop}
                onActive={noop}
                onNotes={noop}
              />
            ))}
          </tbody>
        </table>
        <p>Loading:</p>
        <table className="tbl markets">
          <Columns />
          <SkeletonRows n={2} />
        </table>
      </Block>

      <Block title="Compare panel">
        <p>
          <span className="sample">SAMPLE</span>
        </p>
        <CompareTable rows={samples} onRemove={noop} status={() => <StatusBadge status="ok" />} />
      </Block>

      <Block title="History chart">
        <p>
          <span className="sample">SAMPLE</span>
        </p>
        <HistoryChart title="Sample chart with a gap" method="Sample numbers." points={points} label="Supply rate" secondLabel="Borrow rate" />
      </Block>

      <Block title="Alerts">
        <ul>
          <AlertItem rule={alertBase} current={0.0123} onDelete={noop} onRearm={noop} />
          <AlertItem rule={{ ...alertBase, status: "ditahan", holdReason: copy.alertHeld }} current={0.0123} onDelete={noop} onRearm={noop} />
          <AlertItem rule={{ ...alertBase, status: "terpicu", hit: { from: 0.0123, to: 0.021, at: T, source: "Sample" } }} current={0.021} onDelete={noop} onRearm={noop} />
        </ul>
      </Block>

      <Block title="Dialog, toast and empty state">
        <div className="sg-grid">
          <Button onClick={() => setOpen(true)}>Open dialog</Button>
        </div>
        <ToastItem title="Alert saved" body={`AAA. ${copy.alertScope}`} onClose={noop} />
        <EmptyState title="No alerts yet" action={<Button variant="primary">Set an alert</Button>}>
          One sentence on why this is empty and what to do next.
        </EmptyState>
        <Dialog open={open} title="Delete this alert?" onClose={() => setOpen(false)}>
          <p>Sample dialog. Esc closes it, and focus returns to the button that opened it.</p>
          <div className="dialog-actions">
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setOpen(false)}>
              Delete alert
            </Button>
          </div>
        </Dialog>
      </Block>
    </div>
  );
}
