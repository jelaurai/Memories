import test from "node:test";
import assert from "node:assert/strict";
import {
  backup,
  blank,
  create,
  day,
  duplicate,
  feed,
  parse,
  review,
  scores,
} from "../src/model.ts";
const base = {
  ...blank(),
  title: "Titre",
  content: "Texte",
  category: "Culture",
};
const json = (...cards) => JSON.stringify({ version: 1, cards });
test("Bloc Markdown et import groupé", () => {
  assert.deepEqual(parse("```json\n" + json(base, base) + "\n```"), [
    base,
    base,
  ]);
  assert(duplicate(base, { ...base, title: " TITRE ", content: "Autre" }));
});
test("Rejet du lot entier si carte invalide, version inconnue ou lien dangereux", () => {
  for (const patch of [
    { unknown: true },
    { url: "javascript:alert(1)" },
    { learning_date: "2026-02-30" },
    { importance: 6 },
    { type: "quiz", choices: ["A", "B"], answer: "C", question: "?" },
    { type: "image", image: "data:image/svg+xml;base64,xxx" },
    { type: "table", table: [["a"], ["a", "b"]] },
    { title: " " },
  ])
    assert.throws(() => parse(json(base, { ...base, ...patch })));
  assert.throws(() => parse(JSON.stringify({ version: 2, cards: [base] })));
  assert.throws(() => parse(json()));
});
test("Les formats structurés conservent les données", () => {
  const list = [
    { type: "chart", chart: [["Un", 1]] },
    { type: "timeline", timeline: [["Avant", "Test"]] },
    { type: "table", table: [["Un"], ["Deux"]] },
    { type: "quiz", choices: ["Oui", "Non"], question: "?", answer: "Oui" },
  ].map((v) => ({ ...base, ...v }));
  assert.deepEqual(parse(json(...list)), list);
});
test("Révisions explicites, progression plafonnée, recul puis oubli", () => {
  let e = create(base);
  for (const d of [1, 3, 7, 14, 30, 90, 90]) {
    e = review(e, scores[2]);
    assert.equal(e.due, day(d));
  }
  assert.equal(review(e, scores[1]).due, day(30));
  assert.equal(review(e, scores[0]).stage, 0);
  assert.equal(e.history.length, 7);
});
test("Fil stable sans répétitions ni révisions automatiques", () => {
  const cards = Array.from({ length: 10 }, (_, i) => ({
    ...create({ ...base, learning_date: day(-i) }),
    fav: i === 7,
  }));
  for (const w of [
    [30, 40, 20, 10],
    [0, 0, 0, 0],
    [0, 0, 0, 100],
  ]) {
    const list = feed(cards, w);
    assert.equal(new Set(list).size, 10);
    assert.equal(list.length, 10);
    assert(list.every((x) => !x.history.length));
    if (w[3] === 100) assert(list[0].fav);
  }
  assert.deepEqual(feed([], [30, 40, 20, 10]), []);
});
test("Sauvegarde versionnée, identifiants uniques et historique conservé", () => {
  const e = review(create(base), scores[2]);
  const lib = {
    version: 1,
    format: "memories",
    cards: [e],
    dark: false,
    weights: [30, 40, 20, 10],
  };
  assert.deepEqual(backup.parse(JSON.parse(JSON.stringify(lib))), lib);
  assert.throws(() => backup.parse({ ...lib, cards: [e, e] }));
});

test("Le tirage change avec le hasard et ne modifie pas la bibliothèque", () => {
  const cards = Array.from({ length: 12 }, (_, i) =>
    create({ ...base, title: String(i) }),
  );
  const before = structuredClone(cards);
  for (const weights of [
    [30, 40, 20, 10],
    [0, 0, 0, 0],
  ]) {
    const a = feed(cards, weights, () => 0);
    const b = feed(cards, weights, () => 0.99);
    assert.notDeepEqual(a, b);
    assert.deepEqual(new Set(a), new Set(cards));
    assert.deepEqual(new Set(b), new Set(cards));
  }
  assert.deepEqual(cards, before);
});
