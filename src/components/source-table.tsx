"use client";

import { freshness } from "@config/freshness";
import { copy } from "@/lib/copy";
import { dateTimeWita, duration } from "@/lib/format";
import { useData } from "./data";
import { StatusBadge } from "./ui";

const rows = [
  ["borro", "borro-markets", "Borro, markets.json", "Terverifikasi terbaca. Berdokumen.", 60],
  ["borro-stats", "borro-stats", "Borro, stats.json", "Terverifikasi terbaca. Berdokumen.", 300],
  ["borro-drip", "borro-drip", "Borro, drip-rate.json", "Terverifikasi terbaca. Ada di openapi.json, tidak di halaman developers.", null],
  ["borro-income", "borro-income", "Borro, income-history.json", "Terverifikasi terbaca. Tidak berdokumen, lebih rawan berubah.", 86400],
  ["morpho", "morpho", "Morpho Read API", "Terverifikasi terbaca. Berdokumen.", null],
] as const;

export function SourceTable() {
  const { sources, loading } = useData();
  return (
    <table className="tbl plain collapse">
      <caption>
        <b>Tabel 3. Sumber data</b>
        <span>Ambang basi masih berupa usulan yang menunggu persetujuan pemilik.</span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Sumber</th>
          <th scope="col">Verifikasi, 24 Desember 2026</th>
          <th scope="col" className="r">
            Pembaruan sumber
          </th>
          <th scope="col" className="r">
            Diambil tiap
          </th>
          <th scope="col" className="r">
            Basi setelah
          </th>
          <th scope="col">Status sekarang</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([id, set, label, verified, every]) => {
          const s = sources.find((x) => x.id === id);
          return (
            <tr key={id}>
              <th scope="row">{label}</th>
              <td>{verified}</td>
              <td className="r num" data-label="Pembaruan sumber">
                {every === null ? "Tidak dinyatakan" : duration(every)}
              </td>
              <td className="r num" data-label="Diambil tiap">
                {duration(freshness[set].ttl)}
              </td>
              <td className="r num" data-label="Basi setelah">
                {duration(freshness[set].staleAfter)}
              </td>
              <td>
                {s ? (
                  <>
                    <StatusBadge status={s.status} />
                    <br />
                    <span className="small muted">{s.sourceReadAt === null ? "Belum terbaca" : dateTimeWita(s.sourceReadAt)}</span>
                  </>
                ) : loading ? (
                  "Memuat…"
                ) : (
                  "Belum terbaca"
                )}
              </td>
            </tr>
          );
        })}
        <tr>
          <th scope="row">Sushi</th>
          <td colSpan={4}>{copy.unverified} Alamat pool SONY, SPOT, DKNG, dan HAS belum ditemukan di sumber primer.</td>
          <td>
            <StatusBadge status="disabled" />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function ExcludedCount() {
  const { snapshot } = useData();
  if (!snapshot) return <>Sebagian pasar</>;
  return (
    <>
      Saat ini {snapshot.excluded.morpho} pasar Morpho dan {snapshot.excluded.borro} pasar Borro
    </>
  );
}
