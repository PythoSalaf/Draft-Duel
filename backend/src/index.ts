import app from "./app.js";
import { config } from "./config.js";

const server = app.listen(config.port, () => {
  console.log(`Draft Duel backend listening on http://localhost:${config.port}`);
  console.log(`DEV_PROGRESS=${config.devProgress}`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${config.port} is already in use. Stop the other process or set PORT to a free port.`);
  } else {
    console.error("Server error:", err);
  }
  process.exit(1);
});