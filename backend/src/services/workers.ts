import { PublicKey } from "@solana/web3.js";
import { pool } from "../db/pool.js";
import { programClient } from "./programClient.js";
import { keeperKeypair } from "./solana.js";
import { recordTableResult } from "./progression.js";
import { computeScores } from "./scoring.js";

const DUMMY_KEEPER = new PublicKey("11111111111111111111111111111111");

function keeperPk(): PublicKey {
  return keeperKeypair?.publicKey ?? DUMMY_KEEPER;
}

async function getSnapshotPrices(tableId: string, kind: "start" | "end"): Promise<number[]> {
  // Prefer the latest cached prices, ordered by token_id.
  if (pool) {
    try {
      const r = await pool.query("SELECT usd FROM price_cache ORDER BY token_id");
      if (r.rows.length) return r.rows.map((row: any) => Number(row.usd));
    } catch {
      // fall through
    }
  }
  return [];
}

async function runKeeper(): Promise<void> {
  if (!pool) return;
  let rows: any[] = [];
  try {
    const r = await pool.query(
      "SELECT table_pda FROM tables_index WHERE status = 'Drafting' AND draft_deadline IS NOT NULL AND draft_deadline <= now()"
    );
    rows = r.rows;
  } catch (err) {
    console.error("keeper query failed", err);
    return;
  }
  for (const row of rows) {
    try {
      const table = new PublicKey(row.table_pda);
      const prices = await getSnapshotPrices(row.table_pda, "start");
      const sig = await programClient.lockTable(table, keeperPk(), prices);
      await pool.query(
        "INSERT INTO price_snapshots (table_pda, kind, prices, keeper_sig) VALUES ($1,'start',$2,$3)",
        [row.table_pda, JSON.stringify(prices), sig]
      );
      await pool.query("UPDATE tables_index SET status = 'Locked', updated_at = now() WHERE table_pda = $1", [row.table_pda]);
      console.log(`[KEEPER] locked ${row.table_pda} sig=${sig}`);
    } catch (err) {
      console.error(`[KEEPER] lock failed for ${row.table_pda}`, err);
    }
  }
}

async function runCrank(): Promise<void> {
  if (!pool) return;
  let rows: any[] = [];
  try {
    const r = await pool.query(
      "SELECT table_pda FROM tables_index WHERE status = 'Locked' AND round_end IS NOT NULL AND round_end <= now()"
    );
    rows = r.rows;
  } catch (err) {
    console.error("crank query failed", err);
    return;
  }
  for (const row of rows) {
    try {
      const table = new PublicKey(row.table_pda);
      const prices = await getSnapshotPrices(row.table_pda, "end");
      const sig = await programClient.settle(table, keeperPk(), prices);
      await pool.query(
        "INSERT INTO price_snapshots (table_pda, kind, prices, keeper_sig) VALUES ($1,'end',$2,$3)",
        [row.table_pda, JSON.stringify(prices), sig]
      );
      await pool.query("UPDATE tables_index SET status = 'Settled', updated_at = now() WHERE table_pda = $1", [row.table_pda]);
      await computeScores(row.table_pda, prices);
      await recordTableResult(row.table_pda);
      console.log(`[CRANK] settled ${row.table_pda} sig=${sig}`);
    } catch (err) {
      console.error(`[CRANK] settle failed for ${row.table_pda}`, err);
    }
  }
}

async function runProgression(): Promise<void> {
  if (!pool) return;
  let rows: any[] = [];
  try {
    const r = await pool.query("SELECT table_pda FROM tables_index WHERE status = 'Settled' AND progressed_at IS NULL");
    rows = r.rows;
  } catch (err) {
    console.error("progression query failed", err);
    return;
  }
  for (const row of rows) {
    await recordTableResult(row.table_pda);
  }
}

let timer: NodeJS.Timeout | null = null;
let running = false;

async function tick(): Promise<void> {
  if (running) return;
  running = true;
  try {
    await runKeeper();
    await runCrank();
    await runProgression();
  } finally {
    running = false;
  }
}

export function startWorkers(intervalMs = Number(process.env.WORKER_INTERVAL_MS ?? 15000)): void {
  if (timer) return;
  tick().catch((e) => console.error("worker tick failed", e));
  timer = setInterval(() => {
    tick().catch((e) => console.error("worker tick failed", e));
  }, intervalMs);
  console.log(`[WORKERS] started (interval ${intervalMs}ms)`);
}

export function stopWorkers(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
