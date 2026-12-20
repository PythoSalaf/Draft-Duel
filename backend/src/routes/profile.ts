import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { pool } from "../db/pool.js";

const router = Router();

router.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const wallet = req.user!.wallet;
  if (!pool) return res.status(503).json({ error: "no_db" });
  try {
    const r = await pool.query(
      "SELECT wallet, handle, points, league, created_at FROM users WHERE wallet = $1",
      [wallet]
    );
    if (!r.rows[0]) {
      await pool.query("INSERT INTO users(wallet) VALUES ($1) ON CONFLICT (wallet) DO NOTHING", [wallet]);
      const r2 = await pool.query(
        "SELECT wallet, handle, points, league, created_at FROM users WHERE wallet = $1",
        [wallet]
      );
      return res.json(r2.rows[0]);
    }
    res.json(r.rows[0]);
  } catch (err) {
    console.error("GET /me failed", err);
    res.status(500).json({ error: "db_error" });
  }
});

router.get("/me/history", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { getUserHistory } = await import("../services/progression.js");
    const history = await getUserHistory(req.user!.wallet);
    res.json({ wallet: req.user!.wallet, history });
  } catch (err) {
    console.error("GET /me/history failed", err);
    res.status(500).json({ error: "db_error" });
  }
});

router.get("/me/quests", requireAuth, async (req: AuthedRequest, res) => {
  const wallet = req.user!.wallet;
  if (!pool) return res.status(503).json({ error: "no_db" });
  try {
    const quests = await pool.query("SELECT id, title, xp, target, kind FROM quests");
    const progress = await pool.query(
      "SELECT quest_id, progress, done FROM user_quests WHERE wallet = $1",
      [wallet]
    );
    const pmap = new Map(progress.rows.map((r: any) => [r.quest_id, r]));
    res.json({
      wallet,
      quests: quests.rows.map((q: any) => ({
        ...q,
        progress: pmap.get(q.id)?.progress ?? 0,
        done: pmap.get(q.id)?.done ?? false,
      })),
    });
  } catch (err) {
    console.error("GET /me/quests failed", err);
    res.status(500).json({ error: "db_error" });
  }
});

router.get("/me/achievements", requireAuth, async (req: AuthedRequest, res) => {
  const wallet = req.user!.wallet;
  if (!pool) return res.status(503).json({ error: "no_db" });
  try {
    const ach = await pool.query("SELECT id, title, icon, threshold FROM achievements");
    const earned = await pool.query(
      "SELECT achievement_id, earned_at FROM user_achievements WHERE wallet = $1",
      [wallet]
    );
    const emap = new Map(earned.rows.map((r: any) => [r.achievement_id, r.earned_at]));
    res.json({
      wallet,
      achievements: ach.rows.map((a: any) => ({
        ...a,
        earned: emap.has(a.id),
        earned_at: emap.get(a.id) ?? null,
      })),
    });
  } catch (err) {
    console.error("GET /me/achievements failed", err);
    res.status(500).json({ error: "db_error" });
  }
});

router.get("/leagues", (_req, res) => {
  res.json([
    { id: "bronze_3", name: "Bronze III", minPoints: 0 },
    { id: "bronze_2", name: "Bronze II", minPoints: 500 },
    { id: "bronze_1", name: "Bronze I", minPoints: 1200 },
    { id: "silver_3", name: "Silver III", minPoints: 2500 },
    { id: "silver_2", name: "Silver II", minPoints: 4000 },
    { id: "silver_1", name: "Silver I", minPoints: 6000 },
    { id: "gold_3", name: "Gold III", minPoints: 9000 },
  ]);
});

export default router;
