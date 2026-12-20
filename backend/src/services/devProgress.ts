import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../db/pool.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.resolve(__dirname, "..", "data", "tasks.seed.json");

interface SeedTask {
  id: string;
  track: string;
  title: string;
  weight: number;
  status: string;
  depends_on: string[];
  contract: string | null;
  ref: string[];
  owner: string;
  done_at: string | null;
  blocked_reason?: string | null;
}

interface SeedFile {
  tasks: SeedTask[];
}

function loadSeed(): SeedFile {
  try {
    return JSON.parse(fs.readFileSync(seedPath, "utf8")) as SeedFile;
  } catch {
    return { tasks: [] };
  }
}

export interface DevTask {
  id: string;
  track: string;
  title: string;
  weight: number;
  status: string;
  depends_on: string[];
  contract: string | null;
  ref: string[];
  owner: string;
  done_at: string | null;
  blocked_reason: string | null;
}

export async function seedDevTasks() {
  if (!pool) return;
  try {
    const { rows } = await pool.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM dev_tasks");
    if (Number(rows[0]?.c ?? 0) > 0) return;
    const seed = loadSeed();
    for (const t of seed.tasks) {
      await pool.query(
        `INSERT INTO dev_tasks (id, track, title, weight, status, depends_on, contract, ref, owner, done_at, blocked_reason)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [t.id, t.track, t.title, t.weight, t.status, t.depends_on ?? [], t.contract, t.ref ?? [], t.owner, t.done_at, t.blocked_reason ?? null]
      );
    }
  } catch (err) {
    console.error("seedDevTasks failed", err);
  }
}

export async function listDevTasks(): Promise<DevTask[]> {
  if (pool) {
    try {
      await seedDevTasks();
      const r = await pool.query<DevTask>("SELECT * FROM dev_tasks ORDER BY id");
      if (r.rows.length) return r.rows;
    } catch (err) {
      console.error("listDevTasks db failed", err);
    }
  }
  return loadSeed().tasks.map((t) => ({
    id: t.id,
    track: t.track,
    title: t.title,
    weight: t.weight,
    status: t.status,
    depends_on: t.depends_on ?? [],
    contract: t.contract,
    ref: t.ref ?? [],
    owner: t.owner,
    done_at: t.done_at,
    blocked_reason: t.blocked_reason ?? null,
  }));
}

export async function updateDevTask(id: string, patch: Partial<Pick<DevTask, "status" | "blocked_reason">>) {
  if (pool) {
    try {
      await seedDevTasks();
      const sets: string[] = [];
      const vals: unknown[] = [];
      let i = 1;
      if (patch.status !== undefined) {
        sets.push(`status = $${i++}`);
        vals.push(patch.status);
        if (patch.status === "done") {
          sets.push(`done_at = now()`);
        } else {
          sets.push(`done_at = NULL`);
        }
      }
      if (patch.blocked_reason !== undefined) {
        sets.push(`blocked_reason = $${i++}`);
        vals.push(patch.blocked_reason);
      }
      if (sets.length === 0) return null;
      vals.push(id);
      const r = await pool.query<DevTask>(`UPDATE dev_tasks SET ${sets.join(", ")} WHERE id = $${i} RETURNING *`, vals);
      return r.rows[0] ?? null;
    } catch (err) {
      console.error("updateDevTask db failed", err);
    }
  }
  return null;
}

export function computeProgress(tasks: DevTask[]) {
  const byTrack = (track: string) => {
    const ts = tasks.filter((t) => t.track === track);
    const total = ts.reduce((s, t) => s + t.weight, 0);
    const done = ts.filter((t) => t.status === "done").reduce((s, t) => s + t.weight, 0);
    return { done_weight: done, total_weight: total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
  };
  return {
    frontend: byTrack("frontend"),
    backend: byTrack("backend"),
    integration: byTrack("integration"),
  };
}

// Sessions
export interface DevSession {
  id: number;
  role: string;
  started_at: string;
  ended_at: string | null;
  snapshot: unknown;
}

export async function listSessions(limit = 50): Promise<DevSession[]> {
  if (!pool) return [];
  try {
    const r = await pool.query<DevSession>("SELECT id, role, started_at, ended_at, snapshot FROM dev_sessions ORDER BY started_at DESC LIMIT $1", [limit]);
    return r.rows;
  } catch (err) {
    console.error("listSessions failed", err);
    return [];
  }
}

export async function createSession(role: string, snapshot?: unknown): Promise<DevSession | null> {
  if (!pool) return null;
  try {
    const r = await pool.query<DevSession>(
      "INSERT INTO dev_sessions (role, snapshot) VALUES ($1, $2) RETURNING id, role, started_at, ended_at, snapshot",
      [role, snapshot ?? null]
    );
    return r.rows[0] ?? null;
  } catch (err) {
    console.error("createSession failed", err);
    return null;
  }
}

export async function endSession(id: number, summary?: unknown): Promise<DevSession | null> {
  if (!pool) return null;
  try {
    const r = await pool.query<DevSession>(
      "UPDATE dev_sessions SET ended_at = now(), snapshot = COALESCE($2, snapshot) WHERE id = $1 RETURNING id, role, started_at, ended_at, snapshot",
      [id, summary ?? null]
    );
    return r.rows[0] ?? null;
  } catch (err) {
    console.error("endSession failed", err);
    return null;
  }
}