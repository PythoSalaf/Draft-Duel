import { Router } from "express";
import { PublicKey } from "@solana/web3.js";
import { optionalAuth, type AuthedRequest } from "../middleware/auth.js";
import { listTables, getTable, addTableClient, addLeaderboardClient, getLeaderboard, upsertTable } from "../services/indexer.js";
import { programClient } from "../services/programClient.js";

const router = Router();

router.get("/tables", async (_req, res) => {
  const tables = await listTables();
  res.json(tables);
});

router.get("/tables/:id", async (req, res) => {
  const { table, seats } = await getTable(req.params.id);
  if (!table) return res.status(404).json({ error: "not_found" });
  res.json({ table, seats });
});

// POST /tables - create a table (on-chain + index)
router.post("/tables", optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const { entryFee, maxPlayers } = req.body as { entryFee?: number; maxPlayers?: number };
    const fee = Number(entryFee ?? 0);
    const max = Number(maxPlayers ?? 4);
    if (!Number.isFinite(fee) || fee <= 0 || ![2, 3, 4].includes(max)) {
      return res.status(400).json({ error: "invalid_params" });
    }
    const host = new PublicKey(req.user!.wallet);
    const sig = await programClient.createTable(host, BigInt(fee), max);
    // Index best-effort; on-chain is the source of truth.
    res.status(201).json({ signature: sig, host: host.toBase58(), entryFee: fee, maxPlayers: max });
  } catch (err: any) {
    console.error("POST /tables failed", err);
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded")) return res.status(503).json({ error: "program_not_ready", message: msg });
    res.status(500).json({ error: "create_table_failed", message: msg });
  }
});

router.post("/tables/:id/join", optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const table = new PublicKey(req.params.id);
    const player = new PublicKey(req.user!.wallet);
    const sig = await programClient.joinTable(table, player);
    res.json({ signature: sig, table: table.toBase58(), player: player.toBase58() });
  } catch (err: any) {
    console.error("POST /tables/:id/join failed", err);
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded")) return res.status(503).json({ error: "program_not_ready", message: msg });
    res.status(500).json({ error: "join_table_failed", message: msg });
  }
});

router.post("/tables/:id/claim", optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const table = new PublicKey(req.params.id);
    const player = new PublicKey(req.user!.wallet);
    const sig = await programClient.claimPayout(table, player);
    res.json({ signature: sig, table: table.toBase58(), player: player.toBase58() });
  } catch (err: any) {
    console.error("POST /tables/:id/claim failed", err);
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded")) return res.status(503).json({ error: "program_not_ready", message: msg });
    res.status(500).json({ error: "claim_failed", message: msg });
  }
});

router.post("/tables/bot", optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const { entryFee, maxPlayers } = req.body as { entryFee?: number; maxPlayers?: number };
    const fee = Number(entryFee ?? 5);
    const max = Number(maxPlayers ?? 4);
    if (!Number.isFinite(fee) || fee <= 0 || ![2, 3, 4].includes(max)) {
      return res.status(400).json({ error: "invalid_params" });
    }
    const host = req.user!.wallet;
    const tablePda = `bot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const botCount = Math.max(1, max - 1);
    const seats = [] as any[];
    seats.push({ table_pda: tablePda, player: host, is_bot: false, locked: false, rank: null, score_bps: null, claimed: false, revealed_picks: null });
    for (let i = 0; i < botCount; i++) {
      seats.push({ table_pda: tablePda, player: `bot_${i}_${Math.random().toString(36).slice(2, 6)}`, is_bot: true, locked: false, rank: null, score_bps: null, claimed: false, revealed_picks: null });
    }
    const table = {
      table_pda: tablePda,
      id: Date.now(),
      host,
      status: "Open",
      entry_fee: String(fee),
      max_players: max,
      player_count: seats.length,
      pot: String(fee * seats.length),
      pool: [] as number[],
      draft_deadline: null,
      round_end: null,
      updated_at: new Date().toISOString(),
    };
    await upsertTable(table, seats);
    res.status(201).json({ table, seats });
  } catch (err: any) {
    console.error("POST /tables/bot failed", err);
    res.status(500).json({ error: "bot_table_failed", message: String(err?.message ?? err) });
  }
});

router.get("/tables/:id/leaderboard", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  getLeaderboard(req.params.id).then(({ table, leaderboard }) => {
    if (table) send("leaderboard", { table_pda: req.params.id, leaderboard });
  });

  const remove = addLeaderboardClient(req.params.id, send);
  req.on("close", () => {
    remove();
    res.end();
  });
});

router.get("/tables/:id/result", async (req, res) => {
  const { table, seats } = await getTable(req.params.id);
  if (!table) return res.status(404).json({ error: "not_found" });
  // Reveal is available only after Settled; scaffold returns indexed state.
  res.json({ table, seats, status: table.status });
});

async function runChain(res: any, fn: () => Promise<any>) {
  try {
    const sig = await fn();
    res.json({ signature: sig });
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded") || msg.includes("Anchor program not loaded")) {
      return res.status(503).json({ error: "program_not_ready", message: msg });
    }
    res.status(500).json({ error: "chain_call_failed", message: msg });
  }
}

router.post("/tables/:id/start", optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const table = new PublicKey(req.params.id);
    const host = new PublicKey(req.user!.wallet);
    const sig = await programClient.startTable(table, host);
    // Set draft window so keeper/crank workers can pick this table up.
    try {
      const { pool } = await import("../db/pool.js");
      if (pool) {
        await pool.query(
          "UPDATE tables_index SET status='Drafting', draft_deadline = now() + interval '60 seconds', round_end = now() + interval '90 seconds', updated_at = now() WHERE table_pda = $1",
          [req.params.id]
        );
      }
    } catch (e) {
      console.error("start persist failed", e);
    }
    res.json({ signature: sig });
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded") || msg.includes("Anchor program not loaded")) {
      return res.status(503).json({ error: "program_not_ready", message: msg });
    }
    res.status(500).json({ error: "chain_call_failed", message: msg });
  }
});

router.post("/tables/:id/deal", optionalAuth, async (req: AuthedRequest, res) => {
  const table = new PublicKey(req.params.id);
  await runChain(res, () => programClient.requestDeal(table));
});

router.post("/tables/:id/draft", optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const table = new PublicKey(req.params.id);
    const player = new PublicKey(req.user!.wallet);
    const picks = Array.isArray(req.body?.picks) ? req.body.picks.map(Number) : [];
    const sig = await programClient.submitDraft(table, player, picks);
    // Persist picks + lock the seat (best-effort).
    try {
      const { pool } = await import("../db/pool.js");
      if (pool) {
        await pool.query(
          "UPDATE seats_index SET revealed_picks=$1, locked=true WHERE table_pda=$2 AND player=$3",
          [picks, req.params.id, player.toBase58()]
        );
      }
    } catch (e) {
      console.error("draft persist failed", e);
    }
    res.json({ signature: sig });
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded") || msg.includes("Anchor program not loaded")) {
      return res.status(503).json({ error: "program_not_ready", message: msg });
    }
    res.status(500).json({ error: "chain_call_failed", message: msg });
  }
});

router.post("/tables/:id/lock", optionalAuth, async (req: AuthedRequest, res) => {
  const table = new PublicKey(req.params.id);
  const keeper = new PublicKey(req.user!.wallet);
  const prices = Array.isArray(req.body?.startPrices) ? req.body.startPrices.map(Number) : [];
  try {
    const sig = await programClient.lockTable(table, keeper, prices);
    // Persist start price snapshot + status (best-effort).
    try {
      const { pool } = await import("../db/pool.js");
      if (pool) {
        await pool.query(
          "INSERT INTO price_snapshots (table_pda, kind, prices, keeper_sig) VALUES ($1,'start',$2,$3)",
          [req.params.id, JSON.stringify(prices), sig]
        );
        await pool.query("UPDATE tables_index SET status='Locked', updated_at=now() WHERE table_pda=$1", [req.params.id]);
      }
    } catch (e) {
      console.error("lock persist failed", e);
    }
    res.json({ signature: sig });
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded") || msg.includes("Anchor program not loaded")) {
      return res.status(503).json({ error: "program_not_ready", message: msg });
    }
    res.status(500).json({ error: "chain_call_failed", message: msg });
  }
});

router.post("/tables/:id/settle", optionalAuth, async (req: AuthedRequest, res) => {
  const table = new PublicKey(req.params.id);
  const keeper = new PublicKey(req.user!.wallet);
  const prices = Array.isArray(req.body?.endPrices) ? req.body.endPrices.map(Number) : [];
  try {
    const sig = await programClient.settle(table, keeper, prices);
    try {
      const { pool } = await import("../db/pool.js");
      if (pool) {
        await pool.query(
          "INSERT INTO price_snapshots (table_pda, kind, prices, keeper_sig) VALUES ($1,'end',$2,$3)",
          [req.params.id, JSON.stringify(prices), sig]
        );
        await pool.query("UPDATE tables_index SET status='Settled', updated_at=now() WHERE table_pda=$1", [req.params.id]);
      }
    } catch (e) {
      console.error("settle persist failed", e);
    }
    // Scoring updates ranks/scores from the snapshots, then progression awards points.
    import("../services/scoring.js")
      .then((m) => m.computeScores(req.params.id, prices))
      .then(() => import("../services/progression.js"))
      .then((m) => m.recordTableResult(req.params.id))
      .catch((e) => console.error("settle post-processing failed", e));
    res.json({ signature: sig });
  } catch (err: any) {
    const msg = String(err?.message ?? err);
    if (msg.includes("program not loaded") || msg.includes("Anchor program not loaded")) {
      return res.status(503).json({ error: "program_not_ready", message: msg });
    }
    res.status(500).json({ error: "chain_call_failed", message: msg });
  }
});

router.get("/tables/:id/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  getTable(req.params.id).then(({ table, seats }) => {
    if (table) send("table", { table, seats });
  });

  const remove = addTableClient(req.params.id, send);
  req.on("close", () => {
    remove();
    res.end();
  });
});

export default router;