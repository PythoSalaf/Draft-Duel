import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import {
  listDevTasks,
  updateDevTask,
  computeProgress,
  listSessions,
  createSession,
  endSession,
} from "../services/devProgress.js";
import { pool } from "../db/pool.js";
import { getTokens, getPrices } from "../services/priceFetcher.js";

const router = Router();

router.get("/progress", async (_req, res) => {
  try {
    const tasks = await listDevTasks();
    res.json(computeProgress(tasks));
  } catch (err) {
    res.status(500).json({ error: "failed_to_read_progress" });
  }
});

router.get("/tasks", async (_req, res) => {
  try {
    res.json(await listDevTasks());
  } catch (err) {
    res.status(500).json({ error: "failed_to_read_tasks" });
  }
});

const patchSchema = z.object({
  status: z.enum(["todo", "doing", "done", "blocked"]).optional(),
  blocked_reason: z.string().nullable().optional(),
});

router.patch("/tasks/:id", validate({ body: patchSchema, params: z.object({ id: z.string() }) }), async (req, res) => {
  const id = String(req.params.id);
  const body = req.body as { status?: string; blocked_reason?: string | null };
  const updated = await updateDevTask(id, {
    status: body.status,
    blocked_reason: body.blocked_reason,
  });
  if (!updated) {
    // Fall back to 404-ish; task may not exist in DB.
    return res.status(404).json({ error: "task_not_found_or_db_unavailable" });
  }
  res.json(updated);
});

router.get("/sessions", async (_req, res) => {
  const sessions = await listSessions();
  res.json(sessions);
});

router.post("/sessions", async (req, res) => {
  const role = (req.body?.role as string) || "dev";
  const session = await createSession(role, req.body?.snapshot);
  if (!session) return res.status(503).json({ error: "db_unavailable" });
  res.status(201).json(session);
});

router.post("/sessions/:id/end", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "invalid_session_id" });
  const session = await endSession(id, req.body?.summary ?? null);
  if (!session) return res.status(404).json({ error: "session_not_found_or_db_unavailable" });
  res.json(session);
});

router.get("/smoke", async (_req, res) => {
  const checks: Record<string, boolean> = {};
  checks.db = !!(await (async () => {
    if (!pool) return false;
    try {
      await pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  })());
  checks.tokens = getTokens().length > 0;
  checks.prices = getPrices().length > 0;
  const ok = Object.values(checks).every(Boolean);
  res.status(ok ? 200 : 503).json({ ok, checks });
});

export default router;