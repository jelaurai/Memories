import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const base = "http://localhost:4173/";
const examples = JSON.parse(
  fs.readFileSync("public/visualisations.json", "utf8"),
);
const historical = JSON.parse(
  fs.readFileSync("public/histoire.json", "utf8"),
).cards;
examples.cards.push(...historical);
const prior = {
  format: "memories",
  version: 1,
  weights: [30, 40, 20, 10],
  dark: false,
  cards: [
    {
      id: "fcb9622a-04cd-4110-9fea-97cff342e2aa",
      card: {
        type: "chart",
        title: "Ancienne carte",
        category: "Archive",
        importance: 4,
        tags: [],
        chart: [
          ["A", 100],
          ["B", 50],
        ],
        content: "Avant la mise à jour",
        learning_date: "2025-10-01",
      },
      fav: true,
      sample: false,
      due: "2025-10-05",
      stage: 2,
      history: [{ date: "2025-10-02", score: "Bien retenu" }],
    },
  ],
};
let p;
const errors = [];
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function start() {
  p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith("data:"))
      errors.push(r.url());
  });
  p.on("dialog", (d) => d.accept());
  await p.goto(base);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
}
async function restore(bytes) {
  await click("Paramètres");
  await p.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: bytes,
  });
  await p.getByText("Sauvegarde restaurée").waitFor();
  await p.reload();
  await p.getByRole("article").waitFor();
  if (JSON.parse(bytes).cards.length === 1)
    await p.getByRole("heading", { name: "Ancienne carte" }).waitFor();
}
async function exportData() {
  await click("Paramètres");
  const download = p.waitForEvent("download");
  await click("Exporter ma sauvegarde");
  return fs.readFileSync(await (await download).path());
}
async function sweep(name, enlarge = false) {
  const seen = new Set();
  while (await p.getByRole("button", { name: "Carte précédente" }).isEnabled())
    await click("Carte précédente");
  for (let i = 0; i <= examples.cards.length; i++) {
    if (i) await click("Carte suivante");
    const title = await p.getByRole("article").getAttribute("aria-label");
    assert(!seen.has(title), title);
    seen.add(title);
    if (title === "Ancienne carte") continue;
    const c = examples.cards.find((c) => c.title === title);
    assert(c, title);
    const k = c.history?.kind || c.diagram?.kind || c.chart?.kind || "legacy";
    const f = p
      .getByRole("article")
      .filter({ has: p.getByRole("heading", { name: c.title, exact: true }) })
      .locator(".visual");
    const selector = c.history
      ? {
          timeline: ".chronology",
          biography: ".chronology",
          parallel: ".parallel",
          comparison: ".comparison",
          map: ".historyMap",
        }[k]
      : c.diagram
        ? ".diagramFrame svg"
        : k === "legacy"
          ? ".bar"
          : "canvas";
    await f.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const visual = f.locator(".visualContent " + selector).first();
    await visual.waitFor();
    await p.waitForFunction(
      () => document.documentElement.scrollWidth <= innerWidth,
    );
    if (c.diagram) {
      assert.equal(
        (await visual.locator("rect").count()) >= c.diagram.nodes.length,
        true,
      );
      assert.equal(
        await visual.locator("polyline").count(),
        c.diagram.edges.length,
      );
    } else if (c.history) {
      if (k === "map") {
        await visual.locator("img").evaluate((el) => el.decode());
        assert((await visual.innerText()).includes(c.source));
        assert.equal(await visual.locator("img").getAttribute("src"), c.image);
      } else if (k === "parallel") {
        assert.equal(await visual.locator(".timeTrack").count(), 4);
        const ratio = await visual
          .locator(".timeSegment")
          .first()
          .evaluate(
            (el) =>
              el.getBoundingClientRect().width /
              el.parentElement.getBoundingClientRect().width,
          );
        assert(Math.abs(ratio - 41 / 422) < 0.001);
      } else if (k === "comparison")
        assert.equal(await visual.locator(".subjects").count(), 3);
      else
        assert.equal(
          await visual.locator("li").count(),
          c.history.events.length,
        );
    } else if (k !== "legacy") {
      assert(
        await visual.evaluate(
          (el) =>
            el.width > 100 &&
            el.height > 100 &&
            el
              .getContext("2d")
              .getImageData(0, 0, el.width, el.height)
              .data.filter((_, i) => i % 4 === 3 && _ > 0).length > 300,
        ),
        k,
      );
    }
    if (process.env.CAPTURES)
      await f.screenshot({
        path: process.env.CAPTURES + "/" + name + "-" + k + ".png",
        animations: "disabled",
      });
    if (enlarge) {
      await f.getByText("Agrandir").click();
      await p
        .locator("dialog[open] " + selector)
        .first()
        .waitFor();
      if (k === "map") {
        await click("Zoom × 2");
        await p.locator("dialog[open] .mapZoom").waitFor();
        await click("Ajuster la carte");
      }
      await click("Fermer le visuel");
    }
  }
  console.log(name, examples.cards.length, "rendus");
  assert.deepEqual(errors, []);
}
try {
  await start();
  await restore(Buffer.from(JSON.stringify(prior)));
  await click("Ajouter");
  await p.locator("textarea").fill(JSON.stringify(examples));
  await click("Prévisualiser");
  await p.locator(".visual canvas").first().waitFor();
  await click("Importer les " + examples.cards.length + " cartes");
  await sweep("clair", true);
  await click("Mode sombre");
  await p.locator(".dark").waitFor();
  await p.setViewportSize({ width: 320, height: 700 });
  await sweep("sombre");
  await p.context().setOffline(true);
  await p.reload();
  assert.equal(await p.evaluate(() => navigator.onLine), false);
  await sweep("hors-ligne");
  const bytes = await exportData();
  const saved = JSON.parse(bytes);
  assert.equal(saved.cards.length, examples.cards.length + 1);
  assert.deepEqual(saved.cards.at(-1), prior.cards[0]);
  for (const [i, c] of examples.cards.entries())
    assert.deepEqual(saved.cards[i].card, { importance: 3, ...c });
  await start();
  await restore(bytes);
  await sweep("restauration");
  assert.deepEqual(JSON.parse(await exportData()), saved);
  console.log("UUID, historique, préférences et données identiques");
  await p.context().setOffline(true);
  await p.goto(base + "galerie.html");
  await p.locator("canvas").first().waitFor();
  assert.equal(await p.locator("article").count(), examples.cards.length);
  await p.locator("select").selectOption({ label: "Histoire" });
  await p.locator(".chronology").first().waitFor();
  assert.equal(await p.locator("article").count(), historical.length);
  await p.locator("select").selectOption({ label: "Carte conceptuelle" });
  await p.locator(".diagramFrame svg").waitFor();
  assert.equal(await p.locator("article").count(), 1);
  await click("Mode sombre");
  await p.waitForSelector(".dark");
  await sweepOneDocument();
  await start();
  const { image, ...draft } = historical.find((c) => c.history?.kind === "map");
  await click("Ajouter");
  await p
    .locator("textarea")
    .fill(JSON.stringify({ version: 1, cards: [draft] }));
  await click("Prévisualiser");
  await click("Importer les 1 cartes");
  await p
    .getByRole("alert")
    .filter({ hasText: "ajoutez une image locale" })
    .waitFor();
  await click("Modifier");
  await p.locator("input[type=file]").setInputFiles({
    name: "carte.png",
    mimeType: "image/png",
    buffer: Buffer.from(image.split(",")[1], "base64"),
  });
  await click("Enregistrer");
  await click("Importer les 1 cartes");
  await p.getByRole("article").locator(".historyMap img").waitFor();
  await click("Archives");
  await p.locator("input[placeholder]").fill("littoral");
  assert.equal(await p.locator("article").count(), 1);
  assert.deepEqual(errors, []);
  console.log("Carte locale jointe et retrouvée par sa légende");
  console.log("Galerie autonome et navigation hors connexion vérifiées");
} finally {
  await browser.close();
}

async function sweepOneDocument() {
  const gallery = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    offline: true,
  });
  gallery.on("pageerror", (e) => errors.push(e.message));
  gallery.on("request", (request) => {
    if (!request.url().startsWith("data:")) errors.push(request.url());
  });
  await gallery.setContent(fs.readFileSync("artifacts/galerie.html", "utf8"));
  await gallery.locator("canvas").first().waitFor({ timeout: 5000 });
  for (const card of await gallery.locator("article").all()) {
    const block = card.locator(".visual");
    await block.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await block
      .locator(
        "canvas,.diagramFrame svg,.bar,.historyMap img,.chronology,.parallel,.comparison",
      )
      .first()
      .waitFor({ timeout: 5000 });
    await card.locator("summary").last().click();
    assert.equal(
      JSON.parse(await card.locator("pre").innerText()).cards.length,
      1,
    );
  }
  assert.deepEqual(errors, []);
}
