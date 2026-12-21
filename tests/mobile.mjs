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
await p.getByRole("article").waitFor();
assert.equal(await p.getByRole("article").count(), 1);
await click("Ajouter");
const card = {
  title: "Un essai",
  content: [
    "# Titre Markdown",
    "",
    "## Sous-titre",
    "",
    "**test** et *italique*",
    "Retour simple",
    "",
    "- Puce",
    "",
    "1. Étape",
    "",
    "> Citation Markdown",
    "",
    "[Documentation](https://example.org) [Lien bloqué](javascript:alert%281%29)",
    "",
    "---",
    "",
    "<script>Texte interdit</script>",
    "",
    "![Image externe](https://example.org/image.png)",
  ].join("\n"),
  question: "Que retenir ?",
  answer: "**La réponse**",
  type: "qa",
  category: "Exercice",
  tags: ["un"],
  learning_date: "2000-01-01",
};
async function checkMarkdown(scope) {
  const markdown = scope
    .locator(".markdown")
    .filter({ hasText: "Titre Markdown" })
    .first();
  for (const [selector, value] of [
    ["h1", "Titre Markdown"],
    ["h2", "Sous-titre"],
    ["strong", "test"],
    ["em", "italique"],
    ["ul li", "Puce"],
    ["ol li", "Étape"],
    ["blockquote", "Citation Markdown"],
    ["a", "Documentation"],
  ]) {
    assert.equal((await markdown.locator(selector).innerText()).trim(), value);
  }
  assert.equal(await markdown.locator("hr").count(), 1);
  assert.match(
    await markdown
      .locator("p")
      .filter({ hasText: "Retour simple" })
      .innerText(),
    /italique\nRetour simple/,
  );
  assert.equal(
    await markdown.locator("a").getAttribute("href"),
    "https://example.org",
  );
  assert.equal(await markdown.locator("img,script").count(), 0);
}
await p
  .locator("textarea")
  .fill(
    "```json\n" + JSON.stringify({ version: 1, cards: [card, card] }) + "\n```",
  );
await click("Prévisualiser");
await see("Doublon possible");
await checkMarkdown(p);
await click("Mode sombre");
await p.locator(".dark").waitFor();
await checkMarkdown(p);
await click("Mode clair");
await p.locator(".app:not(.dark)").waitFor();
await click("Modifier");
await p.getByLabel("Titre", { exact: true }).fill("Deux");
assert.equal(
  await p.getByLabel("Contenu · Markdown accepté").inputValue(),
  card.content,
);
await click("Enregistrer");
await click("Importer les 2 cartes");
await see("Deux");
await checkMarkdown(p.getByRole("article"));
await click("Options");
await click("Lire en détail");
await checkMarkdown(p.locator("dialog[open]"));
await click("Fermer");
await click("Journal");
await checkMarkdown(p.getByRole("article"));
await click("Archives");
await checkMarkdown(p.getByRole("article"));
await click("Mémoire");
await click("Commencer");
await click("Afficher la réponse");
await checkMarkdown(p.locator("dialog[open]"));
await p
  .locator("dialog[open]")
  .getByText("La réponse", { exact: true })
  .waitFor();
await click("Bien retenu");
await p.getByRole("status").filter({ hasText: "Prochaine révision" }).waitFor();
await click("Fermer");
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
assert.equal(
  saved.cards.find((e) => e.card.title === "Deux").card.content,
  card.content,
);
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
await p.setViewportSize({ width: 320, height: 700 });
await p.locator("input[placeholder]").fill("Deux");
await checkMarkdown(p.getByRole("article"));
assert(
  await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
);
for (const page of ["Journal", "Fil", "Mémoire", "Ajouter", "Archives"]) {
  await click(page);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    page,
  );
}
await b.close();
console.log("OK");
