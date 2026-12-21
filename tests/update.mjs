import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { create, parse, review } from "../src/model.ts";

// Serve distinct builds on a single origin, including a deliberately incomplete update.
const releaseHeaders = JSON.parse(fs.readFileSync("vercel.json")).headers;
const policy = Object.fromEntries(
  releaseHeaders[0].headers.map((h) => [h.key, h.value]),
);
const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  webmanifest: "application/manifest+json",
  json: "application/json",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  woff: "font/woff",
};
let phase = "initial";
const initial = process.env.OLD_DIST || "dist";
const digest = (bytes) => createHash("sha256").update(bytes).digest("base64");
const server = createServer((req, res) => {
  const path = req.url === "/" ? "/index.html" : req.url;
  const dir = phase === "initial" ? initial : "dist";
  if (
    !/^\/[\w./-]+$/.test(path) ||
    path.includes("..") ||
    !fs.existsSync(dir + path)
  )
    return res.writeHead(404).end();
  let bytes = fs.readFileSync(dir + path);
  if (phase !== "initial" && ["/index.html", "/sw.js"].includes(path)) {
    const html = fs.readFileSync("dist/index.html");
    const next = Buffer.from(
      html
        .toString()
        .replace("<head>", `<head><meta name="build-test" content="${phase}">`),
    );
    bytes =
      path === "/index.html"
        ? next
        : Buffer.from(
            bytes
              .toString()
              .replace(digest(html), digest(next))
              .replace('const release="', 'const release="' + phase + "-"),
          );
  }
  if (phase === "broken" && path === "/icon-192.png")
    bytes = Buffer.from("incomplete");
  res
    .writeHead(200, {
      ...policy,
      "Cache-Control": "no-store",
      "Content-Type": types[path.split(".").at(-1)] || "text/plain",
    })
    .end(bytes);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "memories-upgrade-"));
const launch = () =>
  chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    viewport: { width: 390, height: 844 },
  });
let context = await launch();
const name = "Mettre à jour Memories";
const click = (p, n) =>
  p.getByRole("button", { name: n, exact: true }).first().click();
const storedMarkdown =
  "## Lecture déjà enregistrée\n\n**Un rappel**\nLigne suivante";
const library = {
  format: "memories",
  version: 1,
  dark: true,
  weights: [7, 23, 42, 28],
  cards: parse(fs.readFileSync("public/histoire.json", "utf8")).map((c) => ({
    ...review(create(c), "Bien retenu"),
    card: { ...c, content: storedMarkdown },
    fav: true,
  })),
};
async function snapshot(p) {
  await click(p, "Paramètres");
  const event = p.waitForEvent("download");
  await click(p, "Exporter ma sauvegarde");
  const data = JSON.parse(fs.readFileSync(await (await event).path()));
  assert.deepEqual(data, library);
}
async function open() {
  const p = await context.newPage();
  p.setDefaultTimeout(12000);
  p.on("dialog", (d) => d.accept());
  await p.goto(url);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  return p;
}
try {
  let p = await open();
  await click(p, "Paramètres");
  await p.locator("input[type=file]").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(library)),
  });
  await p.getByText("Sauvegarde restaurée").waitFor();
  await p.reload();
  await snapshot(p);
  if (process.env.OLD_DIST) {
    // The pre-notification worker can only hand over after all old clients close.
    phase = "upgrade";
    await p.evaluate(async () => {
      const r = await navigator.serviceWorker.ready;
      window.registrationUnderTest = r;
      await r.update();
    });
    await p.waitForFunction(
      () => window.registrationUnderTest.waiting?.state === "installed",
    );
    await context.close();
    context = await launch();
    p = await open();
    assert.equal(
      await p.locator('meta[name="build-test"]').getAttribute("content"),
      "upgrade",
    );
    await snapshot(p);
    await click(p, "Archives");
    const rendered = p.locator("article .markdown").first();
    await rendered
      .getByRole("heading", { name: "Lecture déjà enregistrée" })
      .waitFor();
    await rendered.locator("strong").filter({ hasText: "Un rappel" }).waitFor();
    assert.match(
      await rendered.locator("p").innerText(),
      /Un rappel\nLigne suivante/,
    );
    await click(p, "Paramètres");
  }
  const version = JSON.parse(fs.readFileSync("package.json")).version;
  await p.getByText("Memories " + version).waitFor();
  phase = "broken";
  await click(p, "Vérifier les mises à jour");
  await p.getByText(/Téléchargement interrompu/).waitFor();
  assert.equal(await p.getByText(name).count(), 0);
  await context.setOffline(true);
  await p.reload();
  await snapshot(p);
  await context.setOffline(false);
  phase = "initial";
  if (process.env.OLD_DIST) phase = "upgrade";
  const other = await open();
  await click(other, "Ajouter");
  await other.locator("textarea").fill("Brouillon non enregistré");
  await p.bringToFront();
  await click(p, "Fil");
  phase = "complete";
  await p.evaluate(() => window.dispatchEvent(new Event("online")));
  await p.getByText(name).waitFor();
  await click(p, "Plus tard");
  await click(p, "Paramètres");
  await click(p, name);
  await p.waitForSelector('meta[name="build-test"][content="complete"]', {
    state: "attached",
  });
  await snapshot(p);
  assert.equal(
    await other.locator("textarea").inputValue(),
    "Brouillon non enregistré",
  );
  await context.setOffline(true);
  await p.reload();
  await snapshot(p);
  console.log(
    "OK : intégrité, notification, application, second onglet, mode hors ligne et sauvegardes identiques",
  );
} finally {
  await context.close();
  server.close();
  fs.rmSync(profile, { recursive: true, force: true });
}
