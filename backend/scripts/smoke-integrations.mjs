// Integration smoke checks for tokens, prices, tables, bot table, streams and result.
// Usage: node scripts/smoke-integrations.mjs [baseUrl]
const base = process.argv[2] || process.env.API_URL || "http://localhost:5000";

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};

async function readFirstSse(path, timeoutMs = 3000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}${path}`, { signal: ctrl.signal });
    if (!res.ok) return { ok: false, status: res.status, text: "" };
    const reader = res.body.getReader();
    const { value } = await reader.read();
    await reader.cancel().catch(() => {});
    return { ok: true, status: res.status, text: value ? new TextDecoder().decode(value) : "" };
  } catch (e) {
    // Abort after timeout is still fine if headers arrived; treat as failure here.
    return { ok: false, status: 0, text: String(e) };
  } finally {
    clearTimeout(timer);
  }
}

const tokensRes = await fetch(`${base}/tokens`);
const tokens = await tokensRes.json();
check("GET /tokens", tokensRes.ok && Array.isArray(tokens) && tokens.length > 0, `${tokens?.length ?? 0} tokens`);

const pricesRes = await fetch(`${base}/prices`);
const prices = await pricesRes.json();
check("GET /prices", pricesRes.ok && Array.isArray(prices), `${prices?.length ?? 0} prices`);

const botRes = await fetch(`${base}/tables/bot`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ entryFee: 5, maxPlayers: 3 }),
});
const bot = await botRes.json();
const pda = bot?.table?.table_pda;
check("POST /tables/bot", botRes.ok && !!pda, pda ?? JSON.stringify(bot));

if (pda) {
  const listRes = await fetch(`${base}/tables`);
  const list = await listRes.json();
  check("GET /tables", listRes.ok && Array.isArray(list) && list.some((t) => t.table_pda === pda), `${list?.length ?? 0} tables`);

  const oneRes = await fetch(`${base}/tables/${pda}`);
  const one = await oneRes.json();
  check("GET /tables/:id", oneRes.ok && one?.table?.table_pda === pda && Array.isArray(one?.seats), `${one?.seats?.length ?? 0} seats`);

  const resultRes = await fetch(`${base}/tables/${pda}/result`);
  const result = await resultRes.json();
  check("GET /tables/:id/result", resultRes.ok && result?.table?.table_pda === pda, `status=${result?.status}`);

  const stream = await readFirstSse(`/tables/${pda}/stream`);
  check("GET /tables/:id/stream", stream.ok && stream.text.includes("table"), stream.text.slice(0, 60));

  const lb = await readFirstSse(`/tables/${pda}/leaderboard`);
  check("GET /tables/:id/leaderboard", lb.ok && lb.text.includes("leaderboard"), lb.text.slice(0, 60));
}

const priceStream = await readFirstSse("/prices/stream");
check("GET /prices/stream", priceStream.ok && priceStream.text.includes("prices"), priceStream.text.slice(0, 60));

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
