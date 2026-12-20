import { pool } from "../db/pool.js";
import { upsertTable, getTable, getLeaderboard } from "./indexer.js";

/**
 * Compute per-seat scores from draft picks and start/end price snapshots.
 * score_bps = average percent change of picked tokens * 10000.
 * Ranks seats by score (descending) and updates seats_index.
 */
export async function computeScores(tablePda: string, endPrices?: number[]): Promise<void> {
  if (!pool) return;
  try {
    const startRes = await pool.query(
      "SELECT prices FROM price_snapshots WHERE table_pda=$1 AND kind='start' ORDER BY id DESC LIMIT 1",
      [tablePda]
    );
    const startPrices: number[] = startRes.rows[0]?.prices ?? [];

    let prices = endPrices;
    if (!prices || prices.length === 0) {
      const endRes = await pool.query(
        "SELECT prices FROM price_snapshots WHERE table_pda=$1 AND kind='end' ORDER BY id DESC LIMIT 1",
        [tablePda]
      );
      prices = endRes.rows[0]?.prices ?? [];
    }

    const seatsRes = await pool.query(
      "SELECT player, revealed_picks FROM seats_index WHERE table_pda=$1",
      [tablePda]
    );
    const scored = seatsRes.rows.map((s: any) => {
      const picks: number[] = s.revealed_picks ?? [];
      let sum = 0;
      let n = 0;
      for (const pick of picks) {
        const i = Number(pick) - 1;
        const sp = Number(startPrices[i] ?? 0);
        const ep = Number(prices?.[i] ?? 0);
        if (sp > 0 && ep > 0) {
          sum += (ep - sp) / sp;
          n++;
        }
      }
      const avg = n ? sum / n : 0;
      return { player: s.player as string, score_bps: Math.round(avg * 10000) };
    });

    scored.sort((a, b) => b.score_bps - a.score_bps);
    for (let i = 0; i < scored.length; i++) {
      await pool.query(
        "UPDATE seats_index SET rank=$1, score_bps=$2 WHERE table_pda=$3 AND player=$4",
        [i + 1, scored[i].score_bps, tablePda, scored[i].player]
      );
    }

    // Broadcast updated state + leaderboard.
    const { table, seats } = await getTable(tablePda);
    if (table) await upsertTable(table, seats);
    const { leaderboard } = await getLeaderboard(tablePda);
    console.log(`[SCORING] ${tablePda} ranked ${scored.length} seats`, leaderboard.map((s) => `${s.player}:${s.score_bps}`).join(", "));
  } catch (err) {
    console.error("computeScores failed", err);
  }
}
