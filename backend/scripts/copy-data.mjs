// Copy non-TS data files (JSON seeds) from src/data to dist/data after a build.
import fs from "node:fs";
import path from "node:path";

const src = path.resolve("src", "data");
const dest = path.resolve("dist", "data");
fs.mkdirSync(dest, { recursive: true });
for (const f of fs.readdirSync(src)) {
  fs.copyFileSync(path.join(src, f), path.join(dest, f));
}
console.log("Copied data files to dist/data");
