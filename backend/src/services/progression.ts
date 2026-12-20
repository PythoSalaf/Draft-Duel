import { pool } from "../db/pool.js";

const LEAGUE_THRESHOLDS = [
  { id: "bronze_3", min: 0 },
  { id: "bronze_2", min: 500 },
  { id: "bronze_1", min: 1200 },
  { id: "silver_3", min: 2500 },
  { id: "silver_2", min: 4000 },
  { id: "silver_1", min: 6000 },
  { id: "gold_3", min: 9000 },
];

function leagueForPoints(points: number): string {
  let league = "bronze_3";
  for (const t of LEAGUE_THRESHOLDS) {
    if (points >= t.min) league = t.id;
  }
  return league;
}

export async function ensureUser(wallet: string): Promise<void> {
  if (!pool) return;
  await pool.query("INSERT INTO users(wallet) VALUES ($1) ON CONFLICT (wallet) DO NOTHING", [wallet]);
}

async function bumpQuest(wallet: string, questId: string, inc: number): Promise<void> {
  if (!pool) return;
  const today = new Date().toISOString().slice(0, 10);
  await pool.query(
    `INSERT INTO user_quests (wallet, quest_id, day, progress, done)
     VALUES ($1,$2,$3,$4,false)
     ON CONFLICT (wallet, quest_id, day) DO UPDATE SET progress = user_quests.progress + $4`,
    [wallet, questId, today, inc]
  );
  await pool.query(
    `UPDATE user_quests SET done = true
     WHERE wallet=$1 AND quest_id=$2 AND day=$3
       AND progress >= (SELECT target FROM quests WHERE id=$2)`,
    [wallet, questId, today]
  );
}

async function awardAchievement(wallet: string, achievementId: string): Promise<void> {
  if (!pool) return;
  await pool.query(
    "INSERT INTO user_achievements (wallet, achievement_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",
    [wallet, achievementId]
  );
}

export async function recordTableResult(tablePda: string): Promise<void> {
  if (!pool) return;
  try {
    const tRes = await pool.query("SELECT entry_fee, max_players, progressed_at FROM tables_index WHERE table_pda = $1", [tablePda]);
    const table = tRes.rows[0];
    if (!table || table.progressed_at) return;
    const fee = Number(table.entry_fee ?? 0);
    const seatsRes = await pool.query(
      "SELECT player, is_bot, rank FROM seats_index WHERE table_pda = $1",
      [tablePda]
    );
    const pointsByRank = [100, 60, 40, 20];
    for (const s of seatsRes.rows) {
      if (s.is_bot) continue;
      const wallet = s.player;
      await ensureUser(wallet);
      const rank = Number(s.rank ?? 999);
      const pts = rank >= 1 && rank <= 4 ? pointsByRank[rank - 1] : 10;
      await pool.query("UPDATE users SET points = points + $1 WHERE wallet = $2", [pts, wallet]);

      // quests
      await bumpQuest(wallet, "play_5", 1);
      if (rank === 1) await bumpQuest(wallet, "win_1", 1);
      if (rank === 1) await bumpQuest(wallet, "win_3", 1);

      // achievements
      const gamesRes = await pool.query(
        "SELECT COUNT(*)::int AS c FROM seats_index WHERE player = $1 AND is_bot = false",
        [wallet]
      );
      const games = gamesRes.rows[0]?.c ?? 0;
      if (games >= 1) await awardAchievement(wallet, "first_game");
      if (rank === 1) await awardAchievement(wallet, "first_win");
      if (games >= 10) await awardAchievement(wallet, "veteran");
      if (fee >= 5) await awardAchievement(wallet, "high_roller");

      // league
      const uRes = await pool.query("SELECT points FROM users WHERE wallet = $1", [wallet]);
      const points = uRes.rows[0]?.points ?? 0;
      await pool.query("UPDATE users SET league = $1 WHERE wallet = $2", [leagueForPoints(points), wallet]);
    }
    await pool.query("UPDATE tables_index SET progressed_at = now() WHERE table_pda = $1", [tablePda]);
    console.log(`[PROGRESSION] recorded result for ${tablePda}`);
  } catch (err) {
    console.error("recordTableResult failed", err);
  }
}

export async function getUserHistory(wallet: string): Promise<any[]> {
  if (!pool) return [];
  try {
    const r = await pool.query(
      `SELECT t.table_pda, t.id, t.host, t.status, t.entry_fee, t.max_players, t.pot,
              s.rank, s.score_bps, s.claimed, t.updated_at
       FROM seats_index s JOIN tables_index t ON t.table_pda = s.table_pda
       WHERE s.player = $1 ORDER BY t.updated_at DESC LIMIT 50`,
      [wallet]
    );
    return r.rows;
  } catch (err) {
    console.error("getUserHistory failed", err);
    return [];
  }
}
