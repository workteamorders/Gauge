import { freshness, type DatasetId } from "../../../config/freshness";
import {
  BORRO,
  CHAIN_ID,
  features,
  MORPHO_MAX_MARKETS,
  MORPHO_PRIVATE,
  MORPHO_PUBLIC,
  STEAK_USDG,
} from "../../../config/sources";
import { annualisedFromShare, sanePair, shareSeries } from "../history";
import { normalizeBorro } from "../normalize/borro";
import { normalizeMorphoMarket, normalizeSteakUsdg, selectMarkets } from "../normalize/morpho";
import { borroDrip, borroIncome, borroMarkets, borroStats, type BorroIncome, type BorroMarkets } from "../schema/borro";
import {
  morphoApy,
  morphoApyHistory,
  morphoBlock,
  morphoMarkets,
  morphoState,
  morphoVaultApy,
  morphoVaultState,
  rpcBlock,
} from "../schema/morpho";
import type { HistoryPayload, HistoryPoint, HistorySeries, NormalizedRow, Snapshot, SourceId, SourceInfo } from "../types";
import { load, type CacheLike, type Loaded } from "./store";
import { readJson, rpcUrl, UpstreamError, type Deps } from "./upstream";

interface MorphoBundle {
  rows: NormalizedRow[];
  excluded: number;
}

function morphoGet(deps: Deps) {
  const key = deps.env.MORPHO_API_KEY?.trim();
  const base = key ? MORPHO_PRIVATE : MORPHO_PUBLIC;
  const init: RequestInit = key ? { headers: { "x-api-key": key } } : {};
  return <S extends Parameters<typeof readJson>[2]>(path: string, schema: S) => readJson(deps, base + path, schema, init);
}

/**
 * Waktu blok terakhir yang diindeks Morpho. RPC dipakai lebih dulu karena independen dari Morpho;
 * bila RPC gagal, dipakai waktu blok dari Morpho. `last_accrual_timestamp` sengaja tidak dipakai.
 */
async function blockTime(deps: Deps, block: number): Promise<number> {
  try {
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBlockByNumber", params: [`0x${block.toString(16)}`, false] });
    const r = await readJson(deps, rpcUrl(deps.env), rpcBlock, { method: "POST", body, headers: { "content-type": "application/json" } });
    return r.result.timestamp;
  } catch {
    const r = await morphoGet(deps)(`/v0/blocks/${CHAIN_ID}:${block}/timestamp`, morphoBlock);
    return r.data.timestamp;
  }
}

async function fetchMorpho(deps: Deps): Promise<{ data: MorphoBundle; sourceReadAt: number }> {
  const get = morphoGet(deps);
  const list = await get(`/v0/blue/markets?chain_id=${CHAIN_ID}&listed=true`, morphoMarkets);
  const { selected, excluded } = selectMarkets(list.data);
  if (selected.length === 0) throw new UpstreamError("tidak ada pasar yang dikenal");
  const used = selected.slice(0, MORPHO_MAX_MARKETS);
  const parts = await Promise.all(
    used.map(async (m) => {
      const base = `/v0/blue/markets/${CHAIN_ID}:${m.market_id}`;
      const [state, apy] = await Promise.all([
        get(`${base}/state`, morphoState).then((r) => r.data, () => null),
        get(`${base}/apy-averages`, morphoApy).then((r) => r.data, () => null),
      ]);
      return { m, state, apy };
    }),
  );
  const failed = parts.filter((p) => !p.state || !p.apy).length;
  if (failed > parts.length / 2) throw new UpstreamError("sebagian besar pasar tidak menjawab");
  const blocks = parts.flatMap((p) => [p.state?.last_indexed_block, p.apy?.last_indexed_block]).filter((b) => b !== undefined);
  /** Blok tertua yang dipakai, supaya umur data tidak pernah terlihat lebih muda dari kenyataannya. */
  const readAt = await blockTime(deps, Math.min(...blocks));
  const now = deps.now();
  const rows = parts.map((p) => normalizeMorphoMarket(p.m, p.state, p.apy, readAt, now));
  if (features.steakUsdg) {
    const v = `/v1/vaults-v2/${CHAIN_ID}:${STEAK_USDG}`;
    const [s, a] = await Promise.all([get(`${v}/state`, morphoVaultState), get(`${v}/apy-averages`, morphoVaultApy)]);
    rows.push(normalizeSteakUsdg(s.data, a.data.apy, readAt, now));
  }
  return { data: { rows, excluded: excluded + (selected.length - used.length) }, sourceReadAt: readAt };
}

const source = (
  id: SourceId,
  label: string,
  url: string,
  role: SourceInfo["role"],
  dataset: DatasetId,
  l: Loaded<unknown>,
): SourceInfo => ({
  id,
  label,
  url,
  role,
  status: l.status,
  sourceReadAt: l.sourceReadAt,
  fetchedAt: l.fetchedAt,
  lastAttemptAt: l.lastAttemptAt,
  ageSeconds: l.ageSeconds,
  staleAfter: freshness[dataset].staleAfter,
  ...(l.message ? { message: l.message } : {}),
});

const loadIncome = (deps: Deps, cache: CacheLike, now: number): Promise<Loaded<BorroIncome>> =>
  load("borro-income", cache, now, async () => {
    const data = await readJson(deps, `${BORRO}/income-history.json`, borroIncome);
    return { data, sourceReadAt: data.days.at(-1)!.t };
  });

const loadMorpho = (deps: Deps, cache: CacheLike, now: number): Promise<Loaded<MorphoBundle>> =>
  load("morpho", cache, now, () => fetchMorpho(deps));

export async function buildSnapshot(deps: Deps, cache: CacheLike): Promise<Snapshot> {
  const now = deps.now();
  const [markets, stats, drip, income, morpho] = await Promise.all([
    load<BorroMarkets>("borro-markets", cache, now, async () => {
      const raw = await readJson(deps, `${BORRO}/markets.json`, borroMarkets);
      return { data: raw, sourceReadAt: raw.read_at };
    }),
    load("borro-stats", cache, now, async () => {
      const data = await readJson(deps, `${BORRO}/stats.json`, borroStats);
      return { data, sourceReadAt: data.updatedAt };
    }),
    load("borro-drip", cache, now, async () => {
      const data = await readJson(deps, `${BORRO}/drip-rate.json`, borroDrip);
      return { data, sourceReadAt: data.updatedAt };
    }),
    loadIncome(deps, cache, now),
    features.morpho ? loadMorpho(deps, cache, now) : Promise.resolve(null),
  ]);

  const sources: SourceInfo[] = [source("borro", "Borro", BORRO, "utama", "borro-markets", markets)];
  if (morpho) sources.push(source("morpho", "Morpho", "https://app.morpho.org/robinhood-chain", "utama", "morpho", morpho));
  sources.push(
    {
      id: "sushi",
      label: "Sushi",
      url: "https://www.sushi.com",
      role: "utama",
      status: "disabled",
      sourceReadAt: null,
      fetchedAt: null,
      lastAttemptAt: null,
      ageSeconds: null,
      staleAfter: null,
      message: "Sumber ini belum diverifikasi dan belum ditampilkan.",
    },
    source("borro-stats", "Borro, ringkasan", `${BORRO}/stats.json`, "pendukung", "borro-stats", stats),
    source("borro-drip", "Borro, reward $BORRO", `${BORRO}/drip-rate.json`, "pendukung", "borro-drip", drip),
    source("borro-income", "Borro, riwayat nilai share", `${BORRO}/income-history.json`, "pendukung", "borro-income", income),
  );

  const rows: NormalizedRow[] = [];
  let excludedBorro = 0;
  if (markets.data && markets.fetchedAt !== null) {
    /** Hasil 7 hari hanya dipakai bila riwayatnya segar. */
    const net7d = income.data && income.status === "ok" ? annualisedFromShare(income.data.days, 7) : null;
    const b = normalizeBorro(markets.data, markets.fetchedAt, { available: drip.data !== null, stale: drip.status !== "ok" }, net7d);
    rows.push(...b.rows);
    excludedBorro = b.excluded;
  }
  if (morpho?.data) rows.push(...morpho.data.rows);

  return { version: 1, generatedAt: now, sources, rows, excluded: { borro: excludedBorro, morpho: morpho?.data?.excluded ?? 0 } };
}

/** Riwayat dipisah dari snapshot supaya satu permintaan tetap di bawah batas subrequest. */
export async function buildHistory(deps: Deps, cache: CacheLike): Promise<HistoryPayload> {
  const now = deps.now();
  const [income, morpho] = await Promise.all([
    loadIncome(deps, cache, now),
    features.morpho
      ? load<Record<string, HistoryPoint[]>>("morpho-history", cache, now, async () => {
          const get = morphoGet(deps);
          const list = await get(`/v0/blue/markets?chain_id=${CHAIN_ID}&listed=true`, morphoMarkets);
          const ids = selectMarkets(list.data).selected.slice(0, MORPHO_MAX_MARKETS).map((m) => m.market_id);
          const parts = await Promise.all(
            ids.map(async (id) => {
              const r = await get(`/v0/blue/markets/${CHAIN_ID}:${id}/apy/history?lookback=thirty_days`, morphoApyHistory).catch(() => null);
              return [id, r?.data ?? null] as const;
            }),
          );
          const data: Record<string, HistoryPoint[]> = {};
          let last = 0;
          for (const [id, points] of parts) {
            if (!points?.length) continue;
            data[`morpho:${CHAIN_ID}:${id}`] = points.map((p) => {
              const pair = sanePair(p.supply_apy, p.borrow_apy);
              return { t: p.timestamp, value: pair.supply, second: pair.borrow };
            });
            last = Math.max(last, points.at(-1)!.timestamp);
          }
          if (last === 0) throw new UpstreamError("tidak ada riwayat");
          return { data, sourceReadAt: last };
        })
      : Promise.resolve(null),
  ]);

  const series: HistorySeries[] = [];
  if (income.data) {
    series.push({
      rowId: "borro:usdg-vault",
      method: "borro-share",
      status: income.status,
      sourceReadAt: income.sourceReadAt,
      points: shareSeries(income.data.days),
    });
  }
  if (morpho?.data) {
    for (const [rowId, points] of Object.entries(morpho.data)) {
      series.push({ rowId, method: "morpho-apy", status: morpho.status, sourceReadAt: morpho.sourceReadAt, points });
    }
  }
  return { version: 1, generatedAt: now, series };
}
