import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { pingDb } from "./db/pool.js";
import authRouter from "./routes/auth.js";
import tokensRouter from "./routes/tokens.js";
import tablesRouter from "./routes/tables.js";
import profileRouter from "./routes/profile.js";
import { startPriceLoop } from "./services/priceFetcher.js";
import { startWorkers } from "./services/workers.js";

const app = express();

app.use(
  cors({
    origin:
      config.corsOrigin === "*"
        ? true
        : config.corsOrigin.split(",").map((s) => s.trim()).filter(Boolean),
  }),
);
app.use(express.json());

// Request logger (console)
app.use((req, res, next) => {
  const start = Date.now();
  console.log(`[REQ] ${req.method} ${req.originalUrl} body=${JSON.stringify(req.body ?? {})}`);
  res.on("finish", () => {
    console.log(`[RES] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// Health (used by the deploy platform health check). Returns 503 if the DB is down.
app.get("/health", async (_req, res) => {
  const db = await pingDb();
  res.status(db ? 200 : 503).json({
    ok: db,
    service: "draft-duel-backend",
    env: config.nodeEnv,
    db,
    solanaRpc: config.solanaRpcUrl,
    programId: config.programId || null,
    time: new Date().toISOString(),
  });
});

app.use("/auth", authRouter);
app.use("/", tokensRouter);
app.use("/", tablesRouter);
app.use("/", profileRouter);

// Kick off price polling.
startPriceLoop();

// Kick off keeper/crank/progression workers (BE-07, BE-08, BE-13).
startWorkers();

// Load Anchor program if IDL_PATH is configured.
const { initProgram } = await import("./services/programClient.js");
await initProgram();

// Dev progress (only when enabled)
if (config.devProgress) {
  const { default: devRouter } = await import("./routes/dev.js");
  app.use("/dev", devRouter);
}

export default app;