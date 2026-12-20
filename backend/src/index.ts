import app from "./app.js";
import { config } from "./config.js";

app.listen(config.port, () => {
  console.log(`Draft Duel backend listening on http://localhost:${config.port}`);
  console.log(`DEV_PROGRESS=${config.devProgress}`);
});