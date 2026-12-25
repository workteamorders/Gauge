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
import { Icon, type IconName } from "./icons";
import { Columns, MarketRow, SkeletonRows, TableHead } from "./market-table";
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
  name: "Contoh Perusahaan A",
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
  rewardToken: "CONTOH",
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
  links: { protocol: "https://borro.markets", protocolName: "Contoh", explorer: "https://borro.markets" },
  notices: [],
};
const samples: NormalizedRow[] = [
  base,
  { ...base, id: "contoh:2", symbol: "BBB", name: "Contoh nilai sangat kecil dan nol", baseRate: 0.000004, rewardRate: 0, netRate: 0.000004, sizeUsd: 0.42, withdrawable: 0.001, feedAgeSeconds: 190000 },
  { ...base, id: "contoh:3", symbol: "CCC", name: "Contoh field kosong dan reward basi", baseRate: null, netRate: null, rewardStale: true, withdrawable: null, feedAgeSeconds: null },
];

const alertBase: AlertRule = { id: "1", rowId: "contoh:1", label: "AAA, Lending saham", metric: "baseRate", kind: "naik", threshold: 0.02, reference: 0.0123, createdAt: T, status: "aktif", holdReason: null, hit: null };

const colors = ["surface", "surface-2", "surface-3", "text", "text-muted", "accent", "accent-strong", "accent-soft", "ok", "warning", "danger", "info", "off", "rule", "control-border"];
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
          Halaman internal. Semua angka di halaman ini <span className="sample">CONTOH</span>, bukan data pasar.
        </p>
      </div>

      <Block title="Warna">
        <div className="sg-grid">
          {colors.map((c) => (
            <div className="sw" key={c}>
              <i className={`bg-${c}`} />
              --{c}
            </div>
          ))}
        </div>
      </Block>

      <Block title="Tipografi">
        <h1>Judul halaman, Source Serif 4</h1>
        <h2>Judul bagian</h2>
        <h3>Judul kecil</h3>
        <p className="prose">Teks isi, Libre Franklin 16px dengan tinggi baris 1,6. Angka selalu memakai Source Serif 4, karena angka tabularnya sejajar.</p>
        <p className="num">0123456789 1.234.567,89</p>
        <p className="small muted">Teks kecil dan redup, 14px.</p>
      </Block>

      <Block title="Ikon">
        <div className="sg-grid">
          {icons.map((i) => (
            <span key={i} title={i}>
              <Icon name={i} />
            </span>
          ))}
        </div>
      </Block>

      <Block title="Tombol">
        {(["primary", "secondary", "ghost", "danger"] as const).map((v) => (
          <div className="sg-grid" key={v}>
            <Button variant={v} size="sm">
              Kecil
            </Button>
            <Button variant={v}>Sedang</Button>
            <Button variant={v} size="lg">
              Besar
            </Button>
            <Button variant={v} icon="bell">
              Dengan ikon
            </Button>
            <Button variant={v} busy>
              Memuat data
            </Button>
            <Button variant={v} disabled>
              Nonaktif
            </Button>
            <Button variant={v} icon="close" aria-label="Contoh ikon saja" />
          </div>
        ))}
      </Block>

      <Block title="Formulir">
        <div className="tools">
          <TextField label="Teks" placeholder="Contoh: 3,5" help="Teks bantu di bawah field." />
          <TextField label="Teks, galat" defaultValue="abc" error="Isi angka di atas 0, paling banyak 4 desimal. Contoh: 3,5" />
          <TextField label="Teks, nonaktif" disabled defaultValue="Tidak bisa diubah" />
          <SelectField label="Pilihan">
            <option>Semua jenis</option>
          </SelectField>
        </div>
        <div className="sg-grid">
          <label className="radio">
            <input type="checkbox" defaultChecked /> Terpilih
          </label>
          <label className="radio">
            <input type="checkbox" /> Tidak terpilih
          </label>
          <label className="radio">
            <input type="checkbox" disabled /> Nonaktif
          </label>
        </div>
      </Block>

      <Block title="Status data">
        <div className="sg-grid">
          <StatusBadge status="ok" />
          <StatusBadge status="stale" />
          <StatusBadge status="error" />
          <StatusBadge status="disabled" />
        </div>
        <ul className="sources">
          <SourceLine s={src("borro", "Segar", "ok")} />
          <SourceLine s={src("morpho", "Basi", "stale")} />
          <SourceLine s={src("borro-stats", "Gagal", "error")} />
          <SourceLine s={src("sushi", "Nonaktif", "disabled")} />
        </ul>
        <Notice status="stale">{copy.stale(T - 5400)}</Notice>
        <Notice status="error">{copy.sourceError("Contoh")}</Notice>
        <Notice status="info">{copy.alertScope}</Notice>
      </Block>

      <Block title="Angka berlabel">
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

      <Block title="Tabel pasar">
        <p>
          <span className="sample">CONTOH</span>
        </p>
        <table className="tbl markets" role="table">
          <Columns />
          <TableHead sort={sort} set={setSort} />
          <tbody role="rowgroup">
            {samples.map((r, i) => (
              <MarketRow
                key={r.id}
                row={r}
                source={src("borro", "Contoh", i === 2 ? "stale" : "ok")}
                groupStart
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
        <p>Memuat:</p>
        <table className="tbl markets">
          <Columns />
          <SkeletonRows n={2} />
        </table>
      </Block>

      <Block title="Panel bandingkan">
        <p>
          <span className="sample">CONTOH</span>
        </p>
        <CompareTable rows={samples} onRemove={noop} status={() => <StatusBadge status="ok" />} />
      </Block>

      <Block title="Grafik riwayat">
        <p>
          <span className="sample">CONTOH</span>
        </p>
        <HistoryChart title="Contoh grafik dengan bagian kosong" method="Angka contoh." points={points} label="Supply rate" secondLabel="Borrow rate" />
      </Block>

      <Block title="Alert">
        <ul>
          <AlertItem rule={alertBase} current={0.0123} onDelete={noop} onRearm={noop} />
          <AlertItem rule={{ ...alertBase, status: "ditahan", holdReason: copy.alertHeld }} current={0.0123} onDelete={noop} onRearm={noop} />
          <AlertItem rule={{ ...alertBase, status: "terpicu", hit: { from: 0.0123, to: 0.021, at: T, source: "Contoh" } }} current={0.021} onDelete={noop} onRearm={noop} />
        </ul>
      </Block>

      <Block title="Dialog, toast, dan keadaan kosong">
        <div className="sg-grid">
          <Button onClick={() => setOpen(true)}>Buka dialog</Button>
        </div>
        <ToastItem title="Alert tersimpan" body={`AAA. ${copy.alertScope}`} onClose={noop} />
        <EmptyState title="Belum ada alert" action={<Button variant="primary">Pasang alert</Button>}>
          Satu kalimat yang menjelaskan mengapa kosong dan langkah berikutnya.
        </EmptyState>
        <Dialog open={open} title="Hapus alert ini?" onClose={() => setOpen(false)}>
          <p>Contoh dialog. Esc menutup, dan fokus kembali ke tombol pemicu.</p>
          <div className="dialog-actions">
            <Button onClick={() => setOpen(false)}>Batal</Button>
            <Button variant="danger" onClick={() => setOpen(false)}>
              Hapus alert
            </Button>
          </div>
        </Dialog>
      </Block>
    </div>
  );
}
