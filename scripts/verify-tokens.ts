/** Memeriksa ulang config/tokens.ts: registry resmi Robinhood dan name, symbol, decimals di rantai. Baca saja. */
import { createPublicClient, erc20Abi, http } from "viem";
import { CHAIN_ID, RPC_PUBLIC } from "../config/sources";
import { stockTokens, USDG } from "../config/tokens";

const client = createPublicClient({ transport: http(process.env.RPC_URL || RPC_PUBLIC) });
if ((await client.getChainId()) !== CHAIN_ID) throw new Error("chain ID salah");
const registry = (await (await fetch("https://api.robinhood.com/rhj/assets")).json()) as {
  assets: { tokenSymbol: string; status: string; deployments: { chainId: number; contractAddress: string }[] }[];
};
let failed = 0;
for (const t of [...stockTokens, USDG]) {
  const read = (functionName: "name" | "symbol" | "decimals") => client.readContract({ address: t.address, abi: erc20Abi, functionName });
  const [name, symbol, decimals] = [await read("name"), await read("symbol"), await read("decimals")];
  const listed =
    t.symbol === "USDG" ||
    registry.assets.some((a) => a.tokenSymbol === t.symbol && a.status === "ASSET_STATUS_ACTIVE" && a.deployments.some((d) => d.chainId === CHAIN_ID && d.contractAddress.toLowerCase() === t.address.toLowerCase()));
  const ok = symbol === t.symbol && decimals === t.decimals && String(name).startsWith(t.name) && listed;
  if (!ok) failed += 1;
  console.log(ok ? "cocok " : "TIDAK ", t.symbol, t.address, name, decimals);
}
console.log(failed ? `${failed} tidak cocok` : "semua cocok");
process.exit(failed ? 1 : 0);
