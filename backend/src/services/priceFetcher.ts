import { pool } from "../db/pool.js";

export interface Token {
  token_id: number;
  coingecko_id: string;
  symbol: string;
  name: string;
  icon_url: string | null;
  active: boolean;
}

export interface PriceEntry {
  token_id: number;
  usd: number;
  fetched_at: string;
}

const DEFAULT_TOKENS: Token[] = [
  { token_id: 1, coingecko_id: "bitcoin", symbol: "BTC", name: "Bitcoin", icon_url: null, active: true },
  { token_id: 2, coingecko_id: "ethereum", symbol: "ETH", name: "Ethereum", icon_url: null, active: true },
  { token_id: 3, coingecko_id: "solana", symbol: "SOL", name: "Solana", icon_url: null, active: true },
  { token_id: 4, coingecko_id: "binancecoin", symbol: "BNB", name: "BNB", icon_url: null, active: true },
  { token_id: 5, coingecko_id: "ripple", symbol: "XRP", name: "XRP", icon_url: null, active: true },
  { token_id: 6, coingecko_id: "cardano", symbol: "ADA", name: "Cardano", icon_url: null, active: true },
  { token_id: 7, coingecko_id: "dogecoin", symbol: "DOGE", name: "Dogecoin", icon_url: null, active: true },
  { token_id: 8, coingecko_id: "avalanche-2", symbol: "AVAX", name: "Avalanche", icon_url: null, active: true },
  { token_id: 9, coingecko_id: "polkadot", symbol: "DOT", name: "Polkadot", icon_url: null, active: true },
  { token_id: 10, coingecko_id: "matic-network", symbol: "MATIC", name: "Polygon", icon_url: null, active: true },
];

let tokens: Token[] = [...DEFAULT_TOKENS];
const prices = new Map<number, PriceEntry>();

type SseClient = (event: string, data: unknown) => void;
const clients = new Set<SseClient>();

export function addPriceClient(cb: SseClient) {
  clients.add(cb);
  return () => clients.delete(cb);
}

function broadcast(event: string, data: unknown) {
  for (const c of clients) {
    try {
      c(event, data);
    } catch {
      // ignore
    }
  }
}

export async function loadTokens(): Promise<Token[]> {
  if (pool) {
    try {
      const r = await pool.query<Token>("SELECT token_id, coingecko_id, symbol, name, icon_url, active FROM token_pool WHERE active = true ORDER BY token_id");
      if (r.rows.length) tokens = r.rows;
    } catch (err) {
      console.error("loadTokens failed", err);
    }
  }
  return tokens;
}

export function getTokens(): Token[] {
  return tokens;
}

export function getPrices(): PriceEntry[] {
  return Array.from(prices.values());
}

export async function fetchPrices(): Promise<PriceEntry[]> {
  const ids = tokens.map((t) => t.coingecko_id).join(",");
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`coingecko ${res.status}`);
    const json = (await res.json()) as Record<string, { usd: number }>;
    const now = new Date().toISOString();
    const updated: PriceEntry[] = [];
    for (const t of tokens) {
      const v = json[t.coingecko_id]?.usd;
      if (typeof v === "number") {
        const entry: PriceEntry = { token_id: t.token_id, usd: v, fetched_at: now };
        prices.set(t.token_id, entry);
        updated.push(entry);
        if (pool) {
          pool
            .query(
              "INSERT INTO price_cache (token_id, usd, fetched_at) VALUES ($1,$2,$3) ON CONFLICT (token_id) DO UPDATE SET usd=$2, fetched_at=$3",
              [t.token_id, v, now]
            )
            .catch(() => {});
        }
      }
    }
    broadcast("prices", updated);
    return updated;
  } catch (err) {
    // Network may be unavailable (no CoinGecko key / offline). Seed fallback prices once so the UI has data.
    if (prices.size === 0) {
      const now = new Date().toISOString();
      for (const t of tokens) {
        prices.set(t.token_id, { token_id: t.token_id, usd: 1, fetched_at: now });
      }
      broadcast("prices", Array.from(prices.values()));
    }
    return getPrices();
  }
}

let timer: NodeJS.Timeout | null = null;

export function startPriceLoop(intervalMs = 30000) {
  if (timer) return;
  loadTokens().then(() => fetchPrices()).catch(() => {});
  timer = setInterval(() => {
    fetchPrices().catch(() => {});
  }, intervalMs);
}

export function stopPriceLoop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}