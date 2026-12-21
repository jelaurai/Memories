// One self-contained, read-only demonstration. No service worker or user storage.
import { build } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const bundle = await build({
  configFile: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  publicDir: false,
  build: {
    write: false,
    target: "safari16.4",
    assetsInlineLimit: Infinity,
    cssCodeSplit: false,
    lib: { entry: "src/gallery.tsx", name: "Memories", formats: ["iife"] },
  },
});
const output = [bundle].flat()[0].output;
const css = output.find((f) => f.fileName.endsWith(".css")).source;
const js = output.find((f) => f.type === "chunk").code;
const packages = [
  "chart.js/LICENSE.md",
  "@dagrejs/dagre",
  "@dagrejs/graphlib",
  "@kurkle/color",
  "@fontsource/dm-sans",
  "@fontsource/lora",
  "react",
  "react-dom",
  "react-markdown/license",
  "remark-breaks/license",
  "lucide-react",
  "zod",
];
const notices = packages
  .map(
    (name) =>
      name +
      "\n" +
      readFileSync(
        "node_modules/" +
          name +
          (name.endsWith(".md") || name.endsWith("/license") ? "" : "/LICENSE"),
        "utf8",
      ),
  )
  .join("\n\n");
writeFileSync("dist/NOTICES.txt", notices);
mkdirSync("artifacts", { recursive: true });
const licenses = readFileSync("LICENSE", "utf8") + "\n" + notices;
writeFileSync(
  "artifacts/galerie.html",
  `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Memories · Visualisations</title><style>${css.replace(/url\([^)]*hills.svg[^)]*\)/g, "none")}</style><div id="root"></div><script>${js.replace(/<\/script/gi, "<\\/script")}</script><!--${licenses.replaceAll("--", "—")}--></html>`,
);
