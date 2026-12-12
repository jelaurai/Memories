import { createHash } from "node:crypto";
import {
  copyFileSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";

copyFileSync("LICENSE", "dist/LICENSE.txt");
const hash = (bytes) => createHash("sha256").update(bytes).digest("base64");
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => f.parentPath.slice(4) + "/" + f.name)
  .sort();
const entries = files.map((file) => [
  file === "/index.html" ? "/" : file,
  "sha256-" + hash(readFileSync("dist" + file)),
]);
const worker = readFileSync("src/worker.js", "utf8");
const release = createHash("sha256")
  .update(JSON.stringify(entries))
  .update(worker)
  .digest("hex")
  .slice(0, 24);
writeFileSync(
  "dist/sw.js",
  "const release=" +
    JSON.stringify(release) +
    ", entries=" +
    JSON.stringify(entries) +
    ";\n" +
    worker,
);
