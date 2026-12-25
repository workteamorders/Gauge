"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { sushiPending } from "@config/sources";
import { stockTokens } from "@config/tokens";
import { copy } from "@/lib/copy";
import { clockWita } from "@/lib/format";
import { readStore, writeStore } from "@/lib/storage";
import type { Kind, NormalizedRow, NumericField, SourceInfo } from "@/lib/types";
import { arrange, defaultFilter, defaultSort, kindLabel, rowTitle, type Filter, type Sort, type SortKey } from "@/lib/view";
import { useData } from "./data";
import { Figure, MarkKey } from "./figure";
import { Icon } from "./icons";
import { RowNotes } from "./notes";
import { buttonClass } from "./button-class";
import { Button, Dialog, EmptyState, Notice, OutLink, SelectField, StatusBadge, TextField } from "./ui";

const PAGE = 20;
export const MAX_PICK = 3;
export const detailHref = (id: string) => `/pasar?id=${encodeURIComponent(id)}`;

const sortOptions: [string, string][] = [
  ["symbol:asc", "Simbol, A ke Z"],
  ["symbol:desc", "Simbol, Z ke A"],
  ["baseRate:desc", "Basis, besar ke kecil"],
  ["baseRate:asc", "Basis, kecil ke besar"],
  ["rewardRate:desc", "Reward, besar ke kecil"],
  ["netRate:desc", "Setelah fee, besar ke kecil"],
  ["sizeUsd:desc", "Ukuran pasar, besar ke kecil"],
  ["withdrawable:desc", "Likuiditas withdraw, besar ke kecil"],
  ["feedAgeSeconds:asc", "Umur harga, muda ke tua"],
];

function SortHead({ k, label, sort, set, rowSpan }: { k: SortKey; label: string; sort: Sort; set: (s: Sort) => void; rowSpan?: number }) {
  const on = sort.key === k;
  const next = on ? (sort.dir === "asc" ? "desc" : "asc") : k === "symbol" || k === "feedAgeSeconds" ? "asc" : "desc";
  return (
    <th role="columnheader" scope="col" rowSpan={rowSpan} className={k === "symbol" ? undefined : "r"} aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="sort" onClick={() => set({ key: k, dir: next })}>
        {label}
        {on && <Icon name={sort.dir === "asc" ? "up" : "down"} />}
      </button>
    </th>
  );
}

/** Lebar kolom tetap, supaya penyegaran data tidak menggeser tata letak. */
export function Columns() {
  return (
    <colgroup>
      {["c-pick", "c-m", "c-k", "c-rate", "c-reward", "c-rate", "c-amt", "c-amt", "c-age", "c-src"].map((c, i) => (
        <col key={i} className={c} />
      ))}
    </colgroup>
  );
}

export function TableHead({ sort, set }: { sort: Sort; set: (s: Sort) => void }) {
  return (
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader" scope="col" rowSpan={2}>
          <span className="sr">Pilih untuk dibandingkan</span>
        </th>
        <SortHead k="symbol" label="Pasar" sort={sort} set={set} rowSpan={2} />
        <th role="columnheader" scope="col" rowSpan={2}>
          Jenis
        </th>
        <th role="columnheader" scope="colgroup" colSpan={3} className="span-head">
          <span>Rate per tahun</span>
        </th>
        <th role="columnheader" scope="colgroup" colSpan={2} className="span-head">
          <span>Jumlah, dalam USD atau USDG</span>
        </th>
        <SortHead k="feedAgeSeconds" label="Umur harga" sort={sort} set={set} rowSpan={2} />
        <th role="columnheader" scope="col" rowSpan={2}>
          Sumber dan waktu
        </th>
      </tr>
      <tr role="row">
        <SortHead k="baseRate" label="Basis" sort={sort} set={set} />
        <SortHead k="rewardRate" label="Reward" sort={sort} set={set} />
        <SortHead k="netRate" label="Setelah fee" sort={sort} set={set} />
        <SortHead k="sizeUsd" label="Ukuran pasar" sort={sort} set={set} />
        <SortHead k="withdrawable" label="Likuiditas withdraw" sort={sort} set={set} />
      </tr>
      <tr className="colno" aria-hidden="true">
        <th />
        <th>(1)</th>
        <th>(2)</th>
        {[3, 4, 5, 6, 7, 8].map((n) => (
          <th key={n} className="r">
            ({n})
          </th>
        ))}
        <th>(9)</th>
      </tr>
    </thead>
  );
}

interface RowProps {
  row: NormalizedRow;
  source: SourceInfo | undefined;
  groupStart: boolean;
  active: boolean;
  picked: boolean;
  pickDisabled: boolean;
  changed: ReadonlySet<string>;
  onPick: () => void;
  onActive: (el: HTMLElement) => void;
  onNotes: () => void;
}

export function MarketRow({ row, source, groupStart, active, picked, pickDisabled, changed, onPick, onActive, onNotes }: RowProps) {
  const router = useRouter();
  const open = (e: MouseEvent<HTMLTableRowElement>) => {
    if ((e.target as HTMLElement).closest("a,button,input,label") || window.getSelection()?.toString()) return;
    router.push(detailHref(row.id));
  };
  const fig = (field: SortKey & NumericField, label: string) => (
    <td className={field === "sizeUsd" || field === "withdrawable" || field === "feedAgeSeconds" ? "r half" : "r"} data-label={label} role="cell">
      <Figure row={row} field={field} changed={changed.has(`${row.id}:${field}`)} />
    </td>
  );
  return (
    <tr
      role="row"
      className={groupStart ? "market-row group-start" : "market-row"}
      data-active={active}
      onClick={open}
      onPointerEnter={(e) => e.pointerType === "mouse" && onActive(e.currentTarget)}
      onFocus={(e) => onActive(e.currentTarget)}
    >
      <td className="pick" role="cell">
        <label className="check">
          <input type="checkbox" checked={picked} disabled={pickDisabled} onChange={onPick} />
          <span className="sr">Bandingkan {rowTitle(row)}</span>
        </label>
      </td>
      <td className="m" role="cell">
        <Link href={detailHref(row.id)} prefetch={false}>
          <span className="sym">{row.symbol}</span>
          <span className="desc">
            {row.name}
            {row.variant && <>. {row.variant}</>}
          </span>
        </Link>
      </td>
      <td className="k" role="cell">
        {kindLabel[row.kind]}
      </td>
      {fig("baseRate", "Basis")}
      {fig("rewardRate", "Reward")}
      {fig("netRate", "Setelah fee")}
      {fig("sizeUsd", "Ukuran pasar")}
      {fig("withdrawable", "Likuiditas withdraw")}
      {fig("feedAgeSeconds", "Umur harga")}
      <td className="src small" role="cell" data-label="Sumber dan waktu">
        <span>
          {source?.label}
          <br />
          {clockWita(row.sourceReadAt)}
          {source && source.status !== "ok" && (
            <>
              <br />
              <StatusBadge status={source.status} />
            </>
          )}
        </span>
        <Button variant="ghost" size="sm" className="note-btn" onClick={onNotes} aria-label={`Catatan angka ${rowTitle(row)}`}>
          Catatan
        </Button>
      </td>
    </tr>
  );
}

export function SkeletonRows({ n = 6 }: { n?: number }) {
  return (
    <tbody aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <tr key={i} className="market-row group-start">
          <td className="pick" />
          <td className="m">
            <span className="sk sk-w1" />
            <br />
            <span className="sk sk-w3" />
          </td>
          <td className="k">
            <span className="sk sk-w2" />
          </td>
          {[0, 1, 2, 3, 4, 5].map((c) => (
            <td key={c} className="r">
              <span className="sk sk-w2" />
            </td>
          ))}
          <td className="src">
            <span className="sk sk-w2" />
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
      <td colSpan={8} role="cell">
        <StatusBadge status="error" /> {copy.sourceError(s.label)} <OutLink href={s.url}>Buka {s.label}</OutLink>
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
            <span className="sym">{sym}</span>
            <span className="desc">{stockTokens.find((t) => t.symbol === sym)?.name}</span>
          </td>
          <td className="k" role="cell">
            {kindLabel.S5}, bukan yield
          </td>
          <td colSpan={6} role="cell">
            {copy.unverified}
          </td>
          <td className="src small" role="cell">
            Sushi, nonaktif
          </td>
        </tr>
      ))}
    </>
  );
}

export function MarketTable() {
  const { snapshot, rows, sources, loading, changed, refresh } = useData();
  const [filter, setFilter] = useState<Filter>(defaultFilter);
  const [sort, setSort] = useState<Sort>(defaultSort);
  const [limit, setLimit] = useState(PAGE);
  const [dense, setDense] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [noteTop, setNoteTop] = useState(0);
  const [sheet, setSheet] = useState<NormalizedRow | null>(null);
  const ledger = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);

  useEffect(() => setDense(readStore("density") === "rapat"), []);

  const list = useMemo(() => arrange(rows, filter, sort), [rows, filter, sort]);
  const shown = list.slice(0, limit);
  const activeRow = active ? (rows.find((r) => r.id === active) ?? null) : null;
  const byId = new Map(sources.map((s) => [s.id, s]));
  const failed = sources.filter((s) => s.role === "utama" && s.status === "error");
  const filtering = filter.query !== "" || filter.kind !== "semua" || filter.minSize > 0;
  const query = filter.query.trim().toLowerCase();
  const pending =
    snapshot !== null && (filter.kind === "semua" || filter.kind === "S5") && filter.minSize === 0
      ? sushiPending.filter((s) => s.toLowerCase().includes(query) || stockTokens.some((t) => t.symbol === s && t.name.toLowerCase().includes(query)))
      : [];
  const showPending = pending.length > 0;

  const update = (f: Partial<Filter>) => {
    setFilter((x) => ({ ...x, ...f }));
    setLimit(PAGE);
  };
  const activate = (id: string, el: HTMLElement) => {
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

  return (
    <section className="stack" aria-label="Tabel pasar" data-density={dense ? "rapat" : "nyaman"}>
      <div className="tools" role="search">
        <TextField
          className="wide"
          label="Cari simbol atau nama"
          type="search"
          placeholder="Contoh: NVDA"
          maxLength={40}
          value={filter.query}
          onChange={(e) => update({ query: e.target.value })}
        />
        <SelectField label="Jenis" value={filter.kind} onChange={(e) => update({ kind: e.target.value as Filter["kind"] })}>
          <option value="semua">Semua jenis</option>
          {(["S1", "S2", "S3", "S5"] as Kind[]).map((k) => (
            <option key={k} value={k}>
              {kindLabel[k]}
            </option>
          ))}
        </SelectField>
        <SelectField label="Ukuran minimum" value={filter.minSize} onChange={(e) => update({ minSize: Number(e.target.value) })}>
          <option value={0}>Semua ukuran</option>
          <option value={100}>100 USD</option>
          <option value={1000}>1.000 USD</option>
          <option value={10000}>10.000 USD</option>
          <option value={100000}>100.000 USD</option>
        </SelectField>
        <div className="only-cards wide">
          <SelectField
            label="Urutkan"
            value={`${sort.key}:${sort.dir}`}
            onChange={(e) => {
              const [key, dir] = e.target.value.split(":");
              setSort({ key: key as SortKey, dir: dir as Sort["dir"] });
            }}
          >
            {!sortOptions.some(([v]) => v === `${sort.key}:${sort.dir}`) && <option value={`${sort.key}:${sort.dir}`}>Urutan pilihan</option>}
            {sortOptions.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </SelectField>
        </div>
        <label className="radio">
          <input
            type="checkbox"
            checked={dense}
            onChange={(e) => {
              writeStore("density", e.target.checked ? "rapat" : "nyaman");
              setDense(e.target.checked);
            }}
          />
          Baris rapat
        </label>
      </div>

      <MarkKey />

      <div className="ledger" ref={ledger}>
        <div>
          <div className="cap">
            <h2 id="tabel-1">Tabel 1. Pasar Stock Token menurut jenis, rate, ukuran, dan likuiditas</h2>
            <p role="status">
              {snapshot && rows.length === 0 ? "Tidak ada pasar yang bisa ditampilkan sekarang." : snapshot ? `${shown.length} dari ${list.length} pasar${filtering ? " yang cocok" : ""}. Urutan bawaan alfabet, bukan peringkat.` : copy.loading}
            </p>
          </div>
          <table className="tbl markets" role="table" aria-labelledby="tabel-1" aria-busy={loading}>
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
            {snapshot && shown.length > 0 && (
              <tbody role="rowgroup">
                {shown.map((r, i) => (
                  <MarketRow
                    key={r.id}
                    row={r}
                    source={byId.get(r.sourceId)}
                    groupStart={sort.key !== "symbol" || shown[i - 1]?.symbol !== r.symbol}
                    active={active === r.id}
                    picked={picked.includes(r.id)}
                    pickDisabled={!picked.includes(r.id) && picked.length >= MAX_PICK}
                    changed={changed}
                    onPick={() => togglePick(r.id)}
                    onActive={(el) => activate(r.id, el)}
                    onNotes={() => setSheet(r)}
                  />
                ))}
              </tbody>
            )}
            {showPending && limit >= list.length && (
              <tbody className="off" role="rowgroup">
                <PendingRows symbols={pending} />
              </tbody>
            )}
          </table>

          {!snapshot && !loading && (
            <Notice status="error">
              <p>Data pasar belum bisa diambil. Tidak ada angka pengganti yang ditampilkan.</p>
              <Button size="sm" onClick={refresh}>
                Coba lagi
              </Button>
            </Notice>
          )}
          {snapshot && list.length === 0 && !showPending && failed.length === 0 && (
            <EmptyState
              title="Tidak ada pasar yang cocok"
              action={
                <Button onClick={() => update(defaultFilter)} icon="close">
                  Hapus saringan
                </Button>
              }
            >
              Pencarian dan saringan saat ini tidak menemukan pasar. Coba simbol lain, atau turunkan ukuran minimum.
            </EmptyState>
          )}
          {list.length > limit && (
            <div className="pager">
              <Button onClick={() => setLimit((l) => l + PAGE)}>Tampilkan {Math.min(PAGE, list.length - limit)} pasar berikutnya</Button>
              <span className="muted small">{list.length - limit} pasar belum ditampilkan</span>
            </div>
          )}
        </div>

        <aside className="margin" aria-label="Catatan baris">
          <div className="margin-note" ref={note}>
            {activeRow ? (
              <>
                <h3>{activeRow.symbol}</h3>
                <p className="muted">
                  {kindLabel[activeRow.kind]}
                  {activeRow.variant && `, ${activeRow.variant}`}
                </p>
                <RowNotes row={activeRow} />
              </>
            ) : (
              <>
                <h3>Catatan pinggir</h3>
                <p className="muted">Arahkan ke satu baris, atau pindah dengan Tab. Asal setiap angka, waktu, dan metodenya muncul di sini.</p>
              </>
            )}
          </div>
        </aside>
      </div>

      <div className="small muted stack">
        <p>{copy.reward}</p>
        <p>
          {copy.liquidity} {copy.closedMarket}
        </p>
      </div>

      {picked.length > 0 && (
        <div className="pickbar" role="region" aria-label="Pilihan perbandingan">
          <p role="status">
            {picked.length} dari {MAX_PICK} pasar dipilih{picked.length === 1 ? ". Pilih satu lagi." : "."}
          </p>
          <Button variant="ghost" onClick={() => setPicked([])}>
            Kosongkan pilihan
          </Button>
          {picked.length > 1 && (
            <Link className={buttonClass("primary")} href={`/bandingkan?ids=${picked.map(encodeURIComponent).join(",")}`}>
              Bandingkan {picked.length} pasar
            </Link>
          )}
        </div>
      )}

      <Dialog open={sheet !== null} title={sheet ? `Catatan ${sheet.symbol}` : ""} onClose={() => setSheet(null)}>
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
