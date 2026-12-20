import app from "./app.js";
import { config } from "./config.js";

const isProd = config.nodeEnv === "production";

function listen(port: number, tries = 5) {
  const host = isProd ? "0.0.0.0" : undefined;
  const onListen = () => {
    console.log(`Draft Duel backend listening on http://${host ?? "localhost"}:${port}`);
    console.log(`NODE_ENV=${config.nodeEnv} DEV_PROGRESS=${config.devProgress}`);
  };
  const server = host ? app.listen(port, host, onListen) : app.listen(port, onListen);
  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE" && tries > 1 && !isProd) {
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