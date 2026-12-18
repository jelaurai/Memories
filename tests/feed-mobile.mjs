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
  page.on("dialog", (d) => d.accept());
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const card = page.locator("article");
  const title = () => card.getAttribute("aria-label");
  const theme = page.getByLabel("Thème du fil");
  await page.goto("http://localhost:4173");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const first = await title();
  await page.reload();
  assert.notEqual(await title(), first);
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
  async function swipe(up = true) {
    const fire = (type, y) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 151, y }] : [],
      });
    await fire("touchStart", up ? 450 : 290);
    for (let i = 1; i <= 8; i++)
      await fire("touchMove", up ? 450 - i * 20 : 290 + i * 20);
    await fire("touchEnd");
  }
  const seen = new Set();
  for (let i = 0; i < 4; i++) {
    const name = await title();
    assert.match(name, /^Carte [0-3]$/);
    assert.equal(await card.count(), 1);
    assert(!seen.has(name));
    seen.add(name);
    await swipe();
    await page.waitForFunction(
      (old) => document.querySelector("article").ariaLabel !== old,
      name,
    );
    if (i === 0) {
      const second = await title();
      await swipe(false);
      await page.waitForFunction(
        (old) => document.querySelector("article").ariaLabel === old,
        name,
      );
      await page.mouse.move(150, 360);
      await page.mouse.wheel(0, 100);
      await page.mouse.wheel(0, 70);
      await page.waitForTimeout(260);
      assert.equal(await title(), second);
    }
  }
  await click("Journal");
  await click("Fil");
  assert.equal(await theme.inputValue(), "c:Histoire biblique");
  await theme.selectOption({ label: "#Longue lecture" });
  if ((await title()) !== "Carte 5") await click("Carte suivante");
  assert.equal(await title(), "Carte 5");
  await swipe();
  await page.waitForFunction(
    () => document.querySelector("article").scrollTop > 0,
  );
  assert.equal(await title(), "Carte 5");
  await card.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await swipe();
  await page.waitForFunction(
    () => document.querySelector("article").ariaLabel === "Carte 4",
  );
  await click("Aujourd’hui");
  await page.getByText("Aucune carte ici").waitFor();
  await click("Voir toutes les cartes");
  await page.context().setOffline(true);
  await click("Mode sombre");
  await page.locator(".dark").waitFor();
  await theme.selectOption({ label: "Histoire biblique" });
  await card.click();
  const old = await title();
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(
    (old) => document.querySelector("article").ariaLabel !== old,
    old,
  );
  assert(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight,
    ),
  );
  console.log(
    "OK : thèmes, tours, balayage tactile, retour, molette, clavier, texte long et hors ligne",
  );
} finally {
  await browser.close();
}
