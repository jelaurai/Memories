import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parse, create, backup, prompt, day } from "../src/model.ts";
import {
  historicalDate,
  formatYear,
  ordinal,
  span,
  period,
  sorted,
} from "../src/history-model.ts";
const bc = (year) => ({ year, era: "BC" });
const ad = (year) => ({ year, era: "AD" });
const cards = parse(fs.readFileSync("public/histoire.json", "utf8"));
const sample = (kind) =>
  cards.find((c) => (c.history || c.diagram).kind === kind);
const bundle = (c) => JSON.stringify({ version: 1, cards: [c] });
test("Les années 1 av. et 1 apr. J.-C. se suivent sans année zéro", () => {
  assert.equal(ordinal(ad(1)) - ordinal(bc(1)), 1);
  assert.equal(ordinal(ad(14)) - ordinal(bc(27)) + 1, 41);
  assert.equal(
    span({ start: bc(1), end: ad(1) }),
    "1 av. J.-C. – 1 apr. J.-C.",
  );
  assert.equal(
    formatYear({ ...bc(587), precision: "circa_uncertain" }),
    "vers 587 av. J.-C. ?",
  );
  for (const bad of [
    bc(0),
    ad(0),
    bc(-1),
    bc(5.2),
    ad("33"),
    { year: 44 },
    { year: 44, era: "invalid" },
  ])
    assert.throws(() => historicalDate.parse(bad));
  for (const [start, end] of [
    [ad(1), bc(1)],
    [bc(1), bc(42)],
    [ad(2), ad(1)],
  ])
    assert.throws(() => period.parse({ start, end }));
});
test("Les événements se trient sans réécrire la source ni décaler les révisions", () => {
  const c = sample("timeline");
  const list = [ad(1), bc(1), bc(1000), ad(70)].map((start) => ({
    label: "Test",
    period: { start },
  }));
  const copy = structuredClone(list);
  assert.deepEqual(
    sorted(list).map((e) => e.period.start),
    [bc(1000), bc(1), ad(1), ad(70)],
  );
  assert.deepEqual(list, copy);
  assert.equal(create(c).due, day(1, new Date(c.learning_date + "T12:00")));
  assert.equal(
    create({ ...c, history: { ...c.history, events: list } }).due,
    create(c).due,
  );
  assert.throws(() => parse(bundle({ ...c, learning_date: "44 BC" })));
});
test("Les exemples et les anciennes chronologies restent compatibles", () => {
  assert.equal(cards.length, 9);
  for (const c of cards) {
    assert(prompt().includes((c.history || c.diagram).kind));
    assert.deepEqual(parse(bundle(c))[0], c);
  }
  const { history, ...base } = cards[0];
  const legacy = {
    ...base,
    type: "timeline",
    timeline: [["Antiquité", "Une note"]],
  };
  assert.deepEqual(parse(bundle(legacy))[0], legacy);
  assert.throws(() => parse(bundle({ ...legacy, history })));
});
test("Les structures historiques incohérentes sont refusées", () => {
  const invalid = (k, patch) => {
    const c = sample(k);
    const field = c.diagram ? "diagram" : "history";
    assert.throws(() =>
      parse(bundle({ ...c, [field]: { ...c[field], ...patch } })),
    );
  };
  invalid("timeline", { version: 2 });
  invalid("timeline", { events: [{ label: "Date manquante" }] });
  invalid("biography", { events: [] });
  invalid("parallel", {
    tracks: Array(2).fill(sample("parallel").history.tracks[0]),
  });
  invalid("comparison", {
    rows: [{ aspect: "Capitale", values: ["Athènes"] }],
  });
  invalid("family", {
    edges: [...sample("family").diagram.edges, { from: "j", to: "a" }],
  });
  invalid("dynasty", {
    edges: [...sample("dynasty").diagram.edges, { from: "c", to: "a" }],
  });
  invalid("map", { caption: " " });
});
test("Une carte sans fichier reste un brouillon et ne peut entrer dans une sauvegarde", () => {
  const map = sample("map");
  for (const field of ["image", "source"]) {
    const draft = { ...map, [field]: undefined };
    assert.equal(parse(bundle(draft), true).length, 1);
    assert.throws(() => parse(bundle(draft)));
    assert.throws(() =>
      backup.parse({
        format: "memories",
        version: 1,
        dark: false,
        weights: [30, 40, 20, 10],
        cards: [create(draft)],
      }),
    );
  }
  for (const image of [
    "https://example.com/map.png",
    "data:image/svg+xml;base64,AAAA",
  ])
    assert.throws(() => parse(bundle({ ...map, image }), true));
});
