import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 700 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(6500);
  page.on("dialog", (dialog) => dialog.accept());
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const active = '.slidePage[data-side="0"] article';
  const card = page.locator(active);
  const title = () => card.getAttribute("aria-label");
  const theme = page.getByLabel("Thème du fil");
  const waitForTitle = (name) =>
    page.waitForFunction(
      ([selector, expected]) =>
        document.querySelector(selector)?.ariaLabel === expected,
      [active, name],
    );
  await page.goto("http://localhost:4173");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await click("Ajouter");
  const cards = Array.from({ length: 6 }, (_, i) => ({
    type: "text",
    title: "Carte " + i,
    content: i === 5 ? "Texte à lire. ".repeat(180) : "Texte bref " + i,
    category: i < 4 ? "Histoire biblique" : "Autre",
    tags: i >= 4 ? ["Longue lecture"] : [],
    learning_date: "2025-01-01",
  }));
  await page.locator("textarea").fill(JSON.stringify({ version: 1, cards }));
  await click("Prévisualiser");
  await click("Importer les 6 cartes");
  await theme.selectOption({ label: "Histoire biblique" });

  const client = await page.context().newCDPSession(page);
  const touch = (type, x, y) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y }],
    });
  async function drag({ x = 237, y = 370, dx, dy = 0 }) {
    await touch("touchStart", x, y);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", x + (dx * i) / 8, y + (dy * i) / 8);
  }
  async function turn(direction) {
    const side = page.locator(`.slidePage[data-side="${direction}"] article`);
    const expected = await side.getAttribute("aria-label");
    await drag({ x: direction > 0 ? 238 : 82, dx: -direction * 155 });
    await touch("touchEnd");
    await waitForTitle(expected);
  }
  const first = await title();
  await drag({ dx: -52 });
  const currentBox = await card.boundingBox();
  const neighborBox = await page
    .locator('.slidePage[data-side="1"]')
    .boundingBox();
  assert(currentBox.x < -25, "La carte suit le doigt avant son relâchement");
  assert(neighborBox.x < 310, "La carte voisine entre déjà sur l’écran");
  assert.equal(await title(), first);
  await touch("touchCancel");
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".slideTrack")).transform ===
      "none",
  );
  await drag({ dx: -28 });
  await touch("touchEnd");
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".slideTrack")).transform ===
      "none",
  );
  assert.equal(await title(), first);

  const seen = [];
  for (let i = 0; i < 4; i++) {
    const name = await title();
    assert.match(name, /^Carte [0-3]$/);
    assert.equal(await page.getByRole("article").count(), 1);
    assert(!seen.includes(name));
    seen.push(name);
    await turn(1);
  }
  for (const name of seen.toReversed()) {
    await turn(-1);
    assert.equal(await title(), name);
  }
  await turn(1);
  const position = await title();
  await click("Journal");
  await click("Fil");
  assert.equal(await theme.inputValue(), "c:Histoire biblique");
  await waitForTitle(position);
  await page.reload();
  await waitForTitle(position);

  await theme.selectOption({ label: "#Longue lecture" });
  if ((await title()) !== "Carte 5") await turn(1);
  await drag({ x: 150, y: 480, dx: 0, dy: -165 });
  await touch("touchEnd");
  await page.waitForFunction(
    (selector) => document.querySelector(selector).scrollTop > 0,
    active,
  );
  assert.equal(await title(), "Carte 5");
  await card.evaluate((el) => (el.scrollTop = el.scrollHeight));
  const offset = await card.evaluate((el) => el.scrollTop);
  await page.mouse.move(150, 370);
  await page.mouse.wheel(0, 120);
  assert.equal(await title(), "Carte 5");
  // Navigate horizontally from the long card and return to its reading position.
  if (await page.locator('.slidePage[data-side="-1"]').count()) {
    await turn(-1);
    await turn(1);
  } else {
    await turn(1);
    await turn(-1);
  }
  assert.equal(await title(), "Carte 5");
  assert(Math.abs(await card.evaluate((el) => el.scrollTop) - offset) <= 2);

  await click("Aujourd’hui");
  await page.getByText("Aucune carte ici").waitFor();
  await click("Voir toutes les cartes");
  await page.context().setOffline(true);
  await click("Mode sombre");
  await page.locator(".dark").waitFor();
  await theme.selectOption({ label: "Histoire biblique" });
  await card.focus();
  const next = await page
    .locator('.slidePage[data-side="1"] article')
    .getAttribute("aria-label");
  await page.keyboard.press("ArrowRight");
  await waitForTitle(next);
  assert(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight,
    ),
  );
  console.log(
    "OK : glissement interactif, annulation, retour entre les tours, reprise, défilement vertical et clavier",
  );
} finally {
  await browser.close();
}
