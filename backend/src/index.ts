import app from "./app.js";
import { config } from "./config.js";

function listen(port: number, tries = 5) {
  const server = app.listen(port, () => {
    console.log(`Draft Duel backend listening on http://localhost:${port}`);
    console.log(`DEV_PROGRESS=${config.devProgress}`);
  });
  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE" && tries > 1) {
      console.warn(`Port ${port} in use, trying ${port + 1}...`);
      setTimeout(() => listen(port + 1, tries - 1), 300);
      return;
    }
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Stop the other process or set PORT to a free port.`);
    } else {
      console.error("Server error:", err);
    }
    process.exit(1);
  });
}

listen(config.port);