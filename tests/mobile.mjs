import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: [],
});
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.setDefaultTimeout(4000);
p.on("pageerror", (e) => {
  throw e;
});
p.on("dialog", (d) => d.accept());
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const see = (text) => p.getByText(text, { exact: true }).first().waitFor();
await p.goto("http://localhost:4173");
await p.waitForFunction(() => !!navigator.serviceWorker.controller);
await p.locator("article").waitFor();
assert.equal(await p.locator("article").count(), 1);
await click("Ajouter");
const card = {
  title: "Un essai",
  content: "**test**",
  type: "text",
  category: "Exercice",
  tags: ["un"],
  learning_date: "2026-09-01",
};
await p
  .locator("textarea")
  .fill(
    "```json\n" + JSON.stringify({ version: 1, cards: [card, card] }) + "\n```",
  );
await click("Prévisualiser");
await see("Doublon possible");
await click("Modifier");
await p.getByLabel("Titre", { exact: true }).fill("Deux");
await click("Enregistrer");
await click("Importer les 2 cartes");
await see("Deux");
await click("Réviser");
await click("Afficher la réponse");
await click("Bien retenu");
await click("Mémoire");
await see("100 %");
await click("Ajouter");
await click("Créer une carte manuellement");
await p.getByLabel("Titre", { exact: true }).fill("Mon image");
await p.getByLabel("Contenu", { exact: false }).fill("Une illustration");
await p.getByLabel("Catégorie").fill("Art");
await p.locator("input[type=file]").setInputFiles("public/icon-192.png");
await click("Enregistrer");
await see("Mon image");
await click("Paramètres");
const promise = p.waitForEvent("download");
await click("Exporter ma sauvegarde");
const path = await (await promise).path();
const saved = JSON.parse(fs.readFileSync(path));
assert.equal(saved.cards.length, 8);
assert(saved.cards[0].card.image.startsWith("data:image/png"));
await click("Supprimer les cartes d’exemple");
await see("Exemples supprimés");
await p.locator("input[type=file]").setInputFiles({
  name: "test.json",
  mimeType: "application/json",
  buffer: fs.readFileSync(path),
});
await see("Sauvegarde restaurée");
await p.context().setOffline(true);
await p.reload();
await p.getByLabel("Thème du fil").selectOption({ label: "Art" });
await see("Mon image");
await click("Archives");
await p.locator("input[placeholder]").fill("Mon image");
assert.equal(await p.locator("article").count(), 1);
await click("Options");
await click("Supprimer");
await see("Aucune carte ici");
await click("Mode sombre");
await p.waitForSelector(".dark");
for (const page of ["Journal", "Fil", "Mémoire", "Ajouter", "Archives"]) {
  await click(page);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    page,
  );
}
await b.close();
console.log("OK");
