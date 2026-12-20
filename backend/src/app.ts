import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { pingDb } from "./db/pool.js";

const app = express();

app.use(cors());
app.use(express.json());

// Health
app.get("/health", async (_req, res) => {
  const db = await pingDb();
  res.json({
    ok: true,
    service: "draft-duel-backend",
    env: config.nodeEnv,
    db,
    solanaRpc: config.solanaRpcUrl,
    programId: config.programId || null,
  });
});

// Route modules are added here as Dev BE implements them.
// Example: app.use("/auth", authRouter);

export default app;