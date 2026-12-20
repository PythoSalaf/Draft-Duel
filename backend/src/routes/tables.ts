import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { listTables, getTable, addTableClient } from "../services/indexer.js";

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

router.post("/tables/bot", requireAuth, async (req: AuthedRequest, res) => {
  // Bot table creation requires Anchor program; scaffold returns 501 until BE-10.
  res.status(501).json({ error: "not_implemented", message: "Bot table creation (BE-10) pending Anchor program" });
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