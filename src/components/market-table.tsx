"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { sushiPending } from "@config/sources";
import { stockTokens } from "@config/tokens";
import { copy } from "@/lib/copy";
import { clockWita, money, percent } from "@/lib/format";
import { readStore, writeStore } from "@/lib/storage";
import type { Kind, NormalizedRow, NumericField, SourceInfo } from "@/lib/types";
import {
  arrange,
  defaultFilter,
  defaultSort,
  groupBySymbol,
  kindLabel,
  rangeOf,
  rowTitle,
  type Filter,
  type Group,
  type Range,
  type Sort,
  type SortKey,
} from "@/lib/view";
import { buttonClass } from "./button-class";
import { useData } from "./data";
import { Figure, MarkKey } from "./figure";
import { Icon } from "./icons";
import { RowNotes } from "./notes";
import { Lamp, shareOf } from "./lamp";
import { Button, Dialog, EmptyState, Notice, OutLink, SelectField, StatusBadge, TextField } from "./ui";

const PAGE = 30;
export const MAX_PICK = 3;
export const detailHref = (id: string) => `/market?id=${encodeURIComponent(id)}`;

const sortOptions: [string, string][] = [
  ["symbol:asc", "Symbol, A to Z"],
  ["symbol:desc", "Symbol, Z to A"],
  ["baseRate:desc", "Base rate, high to low"],
  ["baseRate:asc", "Base rate, low to high"],
  ["rewardRate:desc", "Reward, high to low"],
  ["netRate:desc", "After fees, high to low"],
  ["sizeUsd:desc", "Market size, large to small"],
  ["withdrawable:desc", "Withdrawable, large to small"],
];

function SortHead({ k, label, sort, set, className }: { k: SortKey; label: string; sort: Sort; set: (s: Sort) => void; className?: string }) {
  const on = sort.key === k;
  const next = on ? (sort.dir === "asc" ? "desc" : "asc") : k === "symbol" ? "asc" : "desc";
  return (
    <th role="columnheader" scope="col" className={className} aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="sort" onClick={() => set({ key: k, dir: next })}>
        {label}
        <Icon name={(on ? sort.dir : next) === "asc" ? "up" : "down"} className={on ? undefined : "hint"} />
      </button>
    </th>
  );
}

/** Lebar kolom tetap, supaya penyegaran data tidak menggeser tata letak. */
export function Columns() {
  return (
    <colgroup>
      {["c-pick", "c-m", "c-rate", "c-rate", "c-rate", "c-amt", "c-amt"].map((c, i) => (
        <col key={i} className={c} />
      ))}
    </colgroup>
  );
}

export function TableHead({ sort, set }: { sort: Sort; set: (s: Sort) => void }) {
  return (
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader" scope="col">
          <span className="sr">Pick to compare</span>
        </th>
        <SortHead k="symbol" label="Stock" sort={sort} set={set} />
        <SortHead k="baseRate" label="Base rate per year" sort={sort} set={set} className="r" />
        <SortHead k="rewardRate" label="Reward" sort={sort} set={set} className="r" />
        <SortHead k="netRate" label="After fees" sort={sort} set={set} className="r" />
        <SortHead k="withdrawable" label="Withdrawable" sort={sort} set={set} className="size-l" />
        <SortHead k="sizeUsd" label="Market size" sort={sort} set={set} className="r" />
      </tr>
    </thead>
  );
}

function SizeCells({ row, changed, group = false }: { row: NormalizedRow; changed: ReadonlySet<string>; group?: boolean }) {
  const share = shareOf(row.withdrawable, row.sizeUsd);
  return (
    <td className="size" colSpan={2} role="cell" aria-colspan={2}>
      <div className="size-row">
        <span data-f="withdrawable">
          <span className="lbl">Withdrawable</span>
          {group ? (
            <span className="fig">{money(row.withdrawable, row.amountUnit)}</span>
          ) : (
            <Figure row={row} field="withdrawable" changed={changed.has(`${row.id}:withdrawable`)} />
          )}
        </span>
        <span className="pct">{share !== null && <>{percent(share)}<span className="sr"> of the market is withdrawable</span></>}</span>
        <span className="end" data-f="sizeUsd">
          <span className="lbl">{group ? "Largest market" : "Market size"}</span>
          {group ? <span className="fig">{money(row.sizeUsd, row.amountUnit)}</span> : <Figure row={row} field="sizeUsd" changed={changed.has(`${row.id}:sizeUsd`)} />}
        </span>
      </div>
      <Lamp share={share} />
    </td>
  );
}

const rangeText = (r: Range | null) => {
  if (!r) return null;
  const [a, b] = [percent(r.lo), percent(r.hi)];
  return a === b ? a : `${a} – ${b}`;
};

function RangeCell({ range, label, note }: { range: Range | null; label: string; note?: string | null }) {
  const text = rangeText(range);
  return (
    <td className={label === "Base rate" ? "r" : "r wide-only"} data-label={label} role="cell">
      {text === null ? (
        <span className="fig-missing">{copy.missing}</span>
      ) : (
        <span className="fig">
          <span className="n">{text}</span>
        </span>
      )}
      {note && <span className="sub">{note}</span>}
    </td>
  );
}

/** Satu baris per saham. Tombolnya membuka daftar pasar saham itu. */
export function GroupRow({ group, open, stale, changed, onToggle }: { group: Group; open: boolean; stale: boolean; changed: ReadonlySet<string>; onToggle: () => void }) {
  const reward = rangeOf(group.rows, "rewardRate");
  const some = reward !== null && group.rows.some((r) => r.rewardRate === null);
  return (
    <tr
      role="row"
      className="group-row"
      data-open={open}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button") && !window.getSelection()?.toString()) onToggle();
      }}
    >
      <td className="m" colSpan={2} role="cell" aria-colspan={2}>
        <button type="button" className="group-btn" aria-expanded={open} onClick={onToggle}>
          <Icon name="chevron" />
          <span>
            <span className="sym">{group.symbol}</span>{" "}
            <span className="desc">
              {group.name}. {group.rows.length} markets
            </span>
            {stale && <StatusBadge status="stale" />}
          </span>
        </button>
      </td>
      <RangeCell range={rangeOf(group.rows, "baseRate")} label="Base rate" />
      <RangeCell range={reward} label="Reward" note={some ? "Borro only" : null} />
      <RangeCell range={rangeOf(group.rows, "netRate")} label="After fees" />
      {group.largest ? (
        <SizeCells row={group.largest} changed={changed} group />
      ) : (
        <td className="size" colSpan={2} role="cell" aria-colspan={2}>
          <span className="fig-missing">{copy.missing}</span>
        </td>
      )}
    </tr>
  );
}

interface RowProps {
  row: NormalizedRow;
  source: SourceInfo | undefined;
  /** Baris di dalam kelompok saham yang terbuka. */
  child?: boolean;
  active: boolean;
  picked: boolean;
  pickDisabled: boolean;
  changed: ReadonlySet<string>;
  onPick: () => void;
  /** Baris yang ditunjuk, dan angka persisnya bila ada, supaya catatan pinggir menerangkan angka itu. */
  onActive: (el: HTMLElement, field?: NumericField) => void;
  onNotes: () => void;
}

export function MarketRow({ row, source, child = false, active, picked, pickDisabled, changed, onPick, onActive, onNotes }: RowProps) {
  const router = useRouter();
  const open = (e: MouseEvent<HTMLTableRowElement>) => {
    if ((e.target as HTMLElement).closest("a,button,input,label") || window.getSelection()?.toString()) return;
    router.push(detailHref(row.id));
  };
  const fig = (field: "baseRate" | "rewardRate" | "netRate", label: string) => (
    <td className="r" data-label={label} data-f={field} role="cell">
      <Figure row={row} field={field} changed={changed.has(`${row.id}:${field}`)} />
    </td>
  );
  return (
    <tr
      role="row"
      className={child ? "market-row child" : "market-row"}
      data-active={active}
      onClick={open}
      onPointerOver={(e) => {
        if (e.pointerType === "mouse") onActive(e.currentTarget, (e.target as HTMLElement).closest<HTMLElement>("[data-f]")?.dataset.f as NumericField | undefined);
      }}
      onFocus={(e) => onActive(e.currentTarget)}
    >
      <td className="pick" role="cell">
        <label className="check">
          <input type="checkbox" checked={picked} disabled={pickDisabled} onChange={onPick} />
          <span className="sr">Compare {rowTitle(row)}</span>
        </label>
      </td>
      <td className="m" role="cell">
        <Link href={detailHref(row.id)} prefetch={false}>
          {child ? (
            <span className="kind">
              <span className="sr">{row.symbol}, </span>
              {kindLabel[row.kind]}
            </span>
          ) : (
            <>
              <span className="sym">{row.symbol}</span> <span className="desc">{row.name}</span>
            </>
          )}
          {row.variant && <span className="desc line">{row.variant}</span>}
        </Link>
        <span className="desc line">
          {!child && `${kindLabel[row.kind]}. `}
          {source?.label}, {clockWita(row.sourceReadAt)}
          <Button variant="ghost" size="sm" className="note-btn" onClick={onNotes} aria-label={`Notes on ${rowTitle(row)}`}>
            Notes
          </Button>
        </span>
        {source && source.status !== "ok" && <StatusBadge status={source.status} />}
      </td>
      {fig("baseRate", "Base rate")}
      {fig("rewardRate", "Reward")}
      {fig("netRate", "After fees")}
      <SizeCells row={row} changed={changed} />
    </tr>
  );
}

export function SkeletonRows({ n = 8 }: { n?: number }) {
  return (
    <tbody aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <tr key={i} className="group-row">
          <td className="m" colSpan={2}>
            <span className="group-btn">
              <span className="sk sk-w2" />
            </span>
          </td>
          <td className="r">
            <span className="sk sk-w2" />
          </td>
          <td className="r wide-only">
            <span className="sk sk-w2" />
          </td>
          <td className="r wide-only">
            <span className="sk sk-w2" />
          </td>
          <td className="size" colSpan={2}>
            <span className="sk sk-w3" />
          </td>
        </tr>
      ))}
    </tbody>
  );
}

function FailedRow({ s }: { s: SourceInfo }) {
  return (
    <tr role="row">
      <td role="cell" />
      <td className="m" role="cell">
        <span className="sym">{s.label}</span>
      </td>
      <td colSpan={5} role="cell" aria-colspan={5}>
        <StatusBadge status="error" /> {copy.sourceError(s.label)} <OutLink href={s.url}>Open {s.label}</OutLink>
      </td>
    </tr>
  );
}

function PendingRows({ symbols }: { symbols: readonly string[] }) {
  return (
    <>
      {symbols.map((sym) => (
        <tr key={sym} role="row">
          <td role="cell" />
          <td className="m" role="cell">
            <span className="sym">{sym}</span> <span className="desc">{stockTokens.find((t) => t.symbol === sym)?.name}</span>
          </td>
          <td colSpan={5} role="cell" aria-colspan={5}>
            {kindLabel.S5} on Sushi, not yield. {copy.unverified}
          </td>
        </tr>
      ))}
    </>
  );
}

const kindFilters: [Filter["kind"], string][] = [
  ["semua", "All"],
  ["S1", kindLabel.S1],
  ["S2", kindLabel.S2],
  ["S3", "USDG lending, stock collateral"],
  ["S5", kindLabel.S5],
];

export function MarketTable() {
  const { snapshot, rows, sources, loading, changed, refresh } = useData();
  const [filter, setFilter] = useState<Filter>(defaultFilter);
  const [sort, setSort] = useState<Sort>(defaultSort);
  const [limit, setLimit] = useState(PAGE);
  const [dense, setDense] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [lit, setLit] = useState<NumericField | undefined>();
  const [noteTop, setNoteTop] = useState(0);
  const [sheet, setSheet] = useState<NormalizedRow | null>(null);
  /** Saham yang dibuka atau ditutup pengguna, berlawanan dengan keadaan bawaan. */
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());
  /** Hanya di layar sempit: saringan dilipat supaya data cepat terlihat. */
  const [showFilters, setShowFilters] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const ledger = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);

  useEffect(() => setDense(readStore("density") === "compact"), []);

  const list = useMemo(() => arrange(rows, filter, sort), [rows, filter, sort]);
  const groups = useMemo(() => groupBySymbol(list), [list]);
  /** Selain menurut simbol, urutan hanya bermakna per pasar, jadi pengelompokan dilepas. */
  const grouped = sort.key === "symbol";
  const total = grouped ? groups.length : list.length;
  const query = filter.query.trim().toLowerCase();
  const openByDefault = allOpen || (query !== "" && groups.length <= 3);
  const isOpen = (s: string) => toggled.has(s) !== openByDefault;
  const activeRow = active ? (rows.find((r) => r.id === active) ?? null) : null;
  const byId = new Map(sources.map((s) => [s.id, s]));
  const failed = sources.filter((s) => s.role === "utama" && s.status === "error");
  const pending =
    snapshot !== null && (filter.kind === "semua" || filter.kind === "S5") && filter.minSize === 0
      ? sushiPending.filter((s) => s.toLowerCase().includes(query) || stockTokens.some((t) => t.symbol === s && t.name.toLowerCase().includes(query)))
      : [];
  const showPending = pending.length > 0 && limit >= total;

  const update = (f: Partial<Filter>) => {
    setFilter((x) => ({ ...x, ...f }));
    setLimit(PAGE);
    setToggled(new Set());
  };
  const activate = (id: string, el: HTMLElement, field?: NumericField) => {
    setLit(field);
    if (id === active) return;
    setActive(id);
    const box = ledger.current?.getBoundingClientRect();
    if (box) setNoteTop(el.getBoundingClientRect().top - box.top);
  };
  /** Catatan sejajar dengan barisnya, tetapi tidak keluar dari bawah tabel. */
  useEffect(() => {
    const n = note.current;
    const box = ledger.current;
    if (!n || !box) return;
    n.style.transform = `translateY(${Math.max(0, Math.min(noteTop, box.offsetHeight - n.offsetHeight))}px)`;
  }, [noteTop, active]);

  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const toggleGroup = (s: string) =>
    setToggled((p) => {
      const n = new Set(p);
      if (!n.delete(s)) n.add(s);
      return n;
    });

  const market = (r: NormalizedRow, child: boolean) => (
    <MarketRow
      key={r.id}
      row={r}
      source={byId.get(r.sourceId)}
      child={child}
      active={active === r.id}
      picked={picked.includes(r.id)}
      pickDisabled={!picked.includes(r.id) && picked.length >= MAX_PICK}
      changed={changed}
      onPick={() => togglePick(r.id)}
      onActive={(el, field) => activate(r.id, el, field)}
      onNotes={() => setSheet(r)}
    />
  );
  const summary = !snapshot
    ? copy.loading
    : rows.length === 0
      ? "No markets can be shown right now."
      : `${groups.length} ${groups.length === 1 ? "stock" : "stocks"}, ${list.length} ${list.length === 1 ? "market" : "markets"}. ${grouped ? "Alphabetical, not a ranking." : "Sorted by your choice, so each market has its own row. Not a recommendation."}`;

  return (
    <section className="stack" aria-label="Markets" data-density={dense ? "rapat" : "nyaman"}>
      <div className="tools" role="search" data-open={showFilters}>
        <div className="search-line wide">
          <TextField label="Search symbol or name" type="search" placeholder="Example: NVDA" maxLength={40} value={filter.query} onChange={(e) => update({ query: e.target.value })} />
          <Button className="only-cards-btn" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
            Filters{filter.kind !== "semua" || filter.minSize > 0 || sort.key !== "symbol" ? ", on" : ""}
          </Button>
        </div>
        <SelectField className="extra" label="Type" value={filter.kind} onChange={(e) => update({ kind: e.target.value as "semua" | Kind })}>
          {kindFilters.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </SelectField>
        <SelectField className="extra" label="Minimum size" value={filter.minSize} onChange={(e) => update({ minSize: Number(e.target.value) })}>
          <option value={0}>Any size</option>
          <option value={100}>100 USD</option>
          <option value={1000}>1,000 USD</option>
          <option value={10000}>10,000 USD</option>
          <option value={100000}>100,000 USD</option>
        </SelectField>
        <div className="only-cards wide extra">
          <SelectField
            label="Sort"
            value={`${sort.key}:${sort.dir}`}
            onChange={(e) => {
              const [key, dir] = e.target.value.split(":");
              setSort({ key: key as SortKey, dir: dir as Sort["dir"] });
            }}
          >
            {!sortOptions.some(([v]) => v === `${sort.key}:${sort.dir}`) && <option value={`${sort.key}:${sort.dir}`}>Current order</option>}
            {sortOptions.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </SelectField>
        </div>
        <label className="radio only-table">
          <input
            type="checkbox"
            checked={dense}
            onChange={(e) => {
              writeStore("density", e.target.checked ? "compact" : "comfortable");
              setDense(e.target.checked);
            }}
          />
          Compact rows
        </label>
      </div>

      <div className="ledger" ref={ledger}>
        <div>
          <div className="cap">
            <div>
              <h2 id="table-1">Table 1. Stock Token markets by rate, size and liquidity</h2>
              <p role="status">{summary}</p>
            </div>
            {grouped && groups.some((g) => g.rows.length > 1) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAllOpen(!openByDefault);
                  setToggled(new Set());
                }}
              >
                {openByDefault ? "Collapse all" : "Expand all"}
              </Button>
            )}
          </div>
          <table className="tbl markets" role="table" aria-labelledby="table-1" aria-busy={loading}>
            <Columns />
            <TableHead sort={sort} set={setSort} />
            {!snapshot && loading && <SkeletonRows />}
            {failed.length > 0 && (
              <tbody className="off" role="rowgroup">
                {failed.map((s) => (
                  <FailedRow key={s.id} s={s} />
                ))}
              </tbody>
            )}
            {snapshot && total > 0 && (
              <tbody role="rowgroup">
                {grouped
                  ? groups.slice(0, limit).flatMap((g) => {
                      const only = g.rows.length === 1 ? g.rows[0] : undefined;
                      if (only) return [market(only, false)];
                      const open = isOpen(g.symbol);
                      const stale = g.rows.some((r) => byId.get(r.sourceId)?.status === "stale");
                      return [
                        <GroupRow key={g.symbol} group={g} open={open} stale={stale} changed={changed} onToggle={() => toggleGroup(g.symbol)} />,
                        ...(open ? g.rows.map((r) => market(r, true)) : []),
                      ];
                    })
                  : list.slice(0, limit).map((r) => market(r, false))}
              </tbody>
            )}
            {showPending && (
              <tbody className="off" role="rowgroup">
                <PendingRows symbols={pending} />
              </tbody>
            )}
          </table>

          {!snapshot && !loading && (
            <Notice status="error">
              <p>Market data cannot be fetched yet. No substitute numbers are shown.</p>
              <Button size="sm" onClick={refresh}>
                Try again
              </Button>
            </Notice>
          )}
          {snapshot && list.length === 0 && pending.length === 0 && failed.length === 0 && (
            <EmptyState
              title="No matching markets"
              action={
                <Button onClick={() => update(defaultFilter)} icon="close">
                  Clear filters
                </Button>
              }
            >
              Nothing matches this search and these filters. Try another symbol, or lower the minimum size.
            </EmptyState>
          )}
          {total > limit && (
            <div className="pager">
              <Button onClick={() => setLimit((l) => l + PAGE)}>
                Show {Math.min(PAGE, total - limit)} more
              </Button>
              <span className="muted small">{total - limit} not shown yet</span>
            </div>
          )}
        </div>

        <aside className="margin" aria-label="Row notes">
          <div className="margin-note" ref={note}>
            {activeRow ? (
              <>
                <h3>{activeRow.symbol}</h3>
                <p className="muted">
                  {kindLabel[activeRow.kind]}
                  {activeRow.variant && `, ${activeRow.variant}`}
                </p>
                <RowNotes row={activeRow} lit={lit} />
              </>
            ) : (
              <>
                <h3>Margin notes</h3>
                <p className="muted">Open a stock, then point at a market or Tab to it. Where each number comes from, when it was read and how it was worked out appears here.</p>
              </>
            )}
          </div>
        </aside>
      </div>

      <div className="small muted prose">
        <MarkKey />
        <p>A stock row shows the range of rates across its markets, and the size of its largest market. The lit part of each line is the share that could be withdrawn when the data was read. The dim part is on loan or not ready.</p>
        <p>{copy.reward}</p>
        <p>
          {copy.liquidity} {copy.closedMarket}
        </p>
      </div>

      {picked.length > 0 && (
        <div className="pickbar" role="region" aria-label="Comparison picks">
          <p role="status">
            {picked.length} of {MAX_PICK} markets picked{picked.length === 1 ? ". Pick one more." : "."}
          </p>
          <Button variant="ghost" onClick={() => setPicked([])}>
            Clear picks
          </Button>
          {picked.length > 1 && (
            <Link className={buttonClass("primary")} href={`/compare?ids=${picked.map(encodeURIComponent).join(",")}`}>
              Compare {picked.length} markets
            </Link>
          )}
        </div>
      )}

      <Dialog open={sheet !== null} title={sheet ? `Notes on ${sheet.symbol}` : ""} onClose={() => setSheet(null)}>
        {sheet && (
          <div className="note-body small">
            <p className="muted">
              {kindLabel[sheet.kind]}
              {sheet.variant && `, ${sheet.variant}`}
            </p>
            <RowNotes row={sheet} />
          </div>
        )}
      </Dialog>
    </section>
  );
}
