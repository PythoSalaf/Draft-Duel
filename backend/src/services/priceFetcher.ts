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

// Must match the frontend TOKENS list (id 0..19 -> token_id 1..20) and migration 005.
const DEFAULT_TOKENS: Token[] = [
  { token_id: 1, coingecko_id: "bonk", symbol: "BONK", name: "Bonk", icon_url: null, active: true },
  { token_id: 2, coingecko_id: "dogwifcoin", symbol: "WIF", name: "dogwifhat", icon_url: null, active: true },
  { token_id: 3, coingecko_id: "popcat", symbol: "POPCAT", name: "Popcat", icon_url: null, active: true },
  { token_id: 4, coingecko_id: "cat-in-a-dogs-world", symbol: "MEW", name: "cat in a dogs world", icon_url: null, active: true },
  { token_id: 5, coingecko_id: "myro", symbol: "MYRO", name: "Myro", icon_url: null, active: true },
  { token_id: 6, coingecko_id: "book-of-meme", symbol: "BOME", name: "Book of Meme", icon_url: null, active: true },
  { token_id: 7, coingecko_id: "slerf", symbol: "SLERF", name: "Slerf", icon_url: null, active: true },
  { token_id: 8, coingecko_id: "peanut-the-squirrel", symbol: "PNUT", name: "Peanut", icon_url: null, active: true },
  { token_id: 9, coingecko_id: "goatseus-maximus", symbol: "GOAT", name: "Goatseus", icon_url: null, active: true },
  { token_id: 10, coingecko_id: "moo-deng", symbol: "MOODENG", name: "Moo Deng", icon_url: null, active: true },
  { token_id: 11, coingecko_id: "fwog", symbol: "FWOG", name: "Fwog", icon_url: null, active: true },
  { token_id: 12, coingecko_id: "gigachad", symbol: "GIGA", name: "Gigachad", icon_url: null, active: true },
  { token_id: 13, coingecko_id: "michi", symbol: "MICHI", name: "Michi", icon_url: null, active: true },
  { token_id: 14, coingecko_id: "zerebro", symbol: "ZEREBRO", name: "Zerebro", icon_url: null, active: true },
  { token_id: 15, coingecko_id: "samoyedcoin", symbol: "SAMO", name: "Samoyedcoin", icon_url: null, active: true },
  { token_id: 16, coingecko_id: "wen-4", symbol: "WEN", name: "Wen", icon_url: null, active: true },
  { token_id: 17, coingecko_id: "tensor", symbol: "TNSR", name: "Tensor", icon_url: null, active: true },
  { token_id: 18, coingecko_id: "kamino", symbol: "KMNO", name: "Kamino", icon_url: null, active: true },
  { token_id: 19, coingecko_id: "drift-protocol", symbol: "DRIFT", name: "Drift", icon_url: null, active: true },
  { token_id: 20, coingecko_id: "orca", symbol: "ORCA", name: "Orca", icon_url: null, active: true },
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