import { pool } from "../db/pool.js";

export interface TableIndex {
  table_pda: string;
  id: number;
  host: string;
  status: string;
  entry_fee: string;
  max_players: number;
  player_count: number;
  pot: string;
  pool: number[];
  draft_deadline: string | null;
  round_end: string | null;
  updated_at: string;
}

export interface SeatIndex {
  table_pda: string;
  player: string;
  is_bot: boolean;
  locked: boolean;
  rank: number | null;
  score_bps: string | null;
  claimed: boolean;
  revealed_picks: number[] | null;
}

type SseClient = (event: string, data: unknown) => void;
const tableClients = new Map<string, Set<SseClient>>();
const leaderboardClients = new Map<string, Set<SseClient>>();

export function addTableClient(tableId: string, cb: SseClient) {
  if (!tableClients.has(tableId)) tableClients.set(tableId, new Set());
  tableClients.get(tableId)!.add(cb);
  return () => tableClients.get(tableId)?.delete(cb);
}

export function addLeaderboardClient(tableId: string, cb: SseClient) {
  if (!leaderboardClients.has(tableId)) leaderboardClients.set(tableId, new Set());
  leaderboardClients.get(tableId)!.add(cb);
  return () => leaderboardClients.get(tableId)?.delete(cb);
}

function broadcastLeaderboard(tableId: string, data: unknown) {
  const set = leaderboardClients.get(tableId);
  if (!set) return;
  for (const c of set) {
    try {
      c("leaderboard", data);
    } catch {
      // ignore
    }
  }
}

function broadcastTable(tableId: string, event: string, data: unknown) {
  const set = tableClients.get(tableId);
  if (!set) return;
  for (const c of set) {
    try {
      c(event, data);
    } catch {
      // ignore
    }
  }
}

export async function listTables(): Promise<TableIndex[]> {
  if (!pool) return [];
  try {
    const r = await pool.query<TableIndex>("SELECT * FROM tables_index ORDER BY updated_at DESC LIMIT 100");
    return r.rows;
  } catch (err) {
    console.error("listTables failed", err);
    return [];
  }
}

export async function getTable(id: string): Promise<{ table: TableIndex | null; seats: SeatIndex[] }> {
  if (!pool) return { table: null, seats: [] };
  try {
    const t = await pool.query<TableIndex>("SELECT * FROM tables_index WHERE table_pda = $1", [id]);
    const s = await pool.query<SeatIndex>("SELECT * FROM seats_index WHERE table_pda = $1", [id]);
    return { table: t.rows[0] ?? null, seats: s.rows };
  } catch (err) {
    console.error("getTable failed", err);
    return { table: null, seats: [] };
  }
}

export async function upsertTable(table: TableIndex, seats: SeatIndex[] = []) {
  if (!pool) return;
  try {
    await pool.query(
      `INSERT INTO tables_index (table_pda, id, host, status, entry_fee, max_players, player_count, pot, pool, draft_deadline, round_end, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now())
       ON CONFLICT (table_pda) DO UPDATE SET
         status=EXCLUDED.status, player_count=EXCLUDED.player_count, pot=EXCLUDED.pot,
         draft_deadline=EXCLUDED.draft_deadline, round_end=EXCLUDED.round_end, updated_at=now()`,
      [table.table_pda, table.id, table.host, table.status, table.entry_fee, table.max_players, table.player_count, table.pot, table.pool, table.draft_deadline, table.round_end]
    );
    for (const s of seats) {
      await pool.query(
        `INSERT INTO seats_index (table_pda, player, is_bot, locked, rank, score_bps, claimed, revealed_picks)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (table_pda, player) DO UPDATE SET locked=EXCLUDED.locked, rank=EXCLUDED.rank, score_bps=EXCLUDED.score_bps, claimed=EXCLUDED.claimed, revealed_picks=EXCLUDED.revealed_picks`,
        [s.table_pda, s.player, s.is_bot, s.locked, s.rank, s.score_bps, s.claimed, s.revealed_picks]
      );
    }
    broadcastTable(table.table_pda, "table", { table, seats });
    const ranked = [...seats]
      .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
      .map((s) => ({ player: s.player, is_bot: s.is_bot, locked: s.locked, rank: s.rank, score_bps: s.score_bps }));
    broadcastLeaderboard(table.table_pda, { table_pda: table.table_pda, leaderboard: ranked });
  } catch (err) {
    console.error("upsertTable failed", err);
  }
}

export function notifyTable(tableId: string, event: string, data: unknown) {
  broadcastTable(tableId, event, data);
}

export async function getLeaderboard(id: string): Promise<{ table: TableIndex | null; leaderboard: { player: string; is_bot: boolean; locked: boolean; rank: number | null; score_bps: string | null }[] }> {
  const { table, seats } = await getTable(id);
  const leaderboard = [...seats]
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
    .map((s) => ({ player: s.player, is_bot: s.is_bot, locked: s.locked, rank: s.rank, score_bps: s.score_bps }));
  return { table, leaderboard };
}