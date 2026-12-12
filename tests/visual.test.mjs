import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parse, backup, create, prompt } from "../src/model.ts";
const examples = parse(fs.readFileSync("public/visualisations.json", "utf8"));
const list = (...cards) => JSON.stringify({ version: 1, cards });
const find = (kind) =>
  examples.find((c) => c.chart?.kind === kind || c.diagram?.kind === kind);
test("Les neuf graphiques, cinq diagrammes et le format initial passent le validateur", () => {
  assert.equal(examples.length, 15);
  for (const k of [
    "horizontal",
    "bar",
    "line",
    "area",
    "pie",
    "donut",
    "scatter",
    "radar",
    "stacked",
    "flow",
    "hierarchy",
    "concept",
    "process",
    "cause",
  ]) {
    assert(find(k));
    assert(prompt().includes(k));
  }
  assert.deepEqual(parse(list(...examples)), examples);
});
test("Séries, décimales, zéros, négatifs et options", () => {
  const c = find("line");
  const v = {
    ...c.chart,
    labels: ["A", "B", "C"],
    series: [{ name: "Température", values: [-7.5, 0, 5.25] }],
    tooltips: false,
  };
  assert.deepEqual(parse(list({ ...c, chart: v }))[0].chart, v);
  assert.equal(find("scatter").chart.series.length, 2);
});
test("Un graphique mal formé invalide tout le lot", () => {
  for (const [k, patch] of [
    ["line", { version: 2 }],
    ["line", { kind: "script" }],
    ["line", { labels: [] }],
    ["line", { yRange: [1, 1] }],
    ["line", { tooltips: "false" }],
    ["bar", { series: [{ name: "x", values: [1] }] }],
    ["bar", { labels: ["A", "A", "B"] }],
    ["area", { series: [] }],
    ["pie", { series: [{ name: "x", values: [0, 0, 0] }] }],
    ["donut", { series: [{ name: "x", values: [1, -2, 3, 4] }] }],
    ["scatter", { series: [{ name: "x", values: [[0, "3"]] }] }],
    ["radar", { labels: ["a", "b"] }],
    ["stacked", { series: [{ name: "x", values: [2, 4] }] }],
    ["line", { options: { onClick: "alert(1)" } }],
  ]) {
    const c = find(k);
    assert.throws(() =>
      parse(list(examples[0], { ...c, chart: { ...c.chart, ...patch } })),
    );
  }
});
test("Validation stricte des graphes et des champs non autorisés", () => {
  const c = find("flow");
  for (const patch of [
    { nodes: [] },
    { nodes: [c.diagram.nodes[0], c.diagram.nodes[0]] },
    { edges: [{ from: "n0", to: "absent" }] },
    { edges: [{ from: "n0", to: "n0" }] },
    { svg: "<svg/>" },
    { html: "<em/>" },
    {
      kind: "hierarchy",
      edges: [...c.diagram.edges, { from: "n1", to: "n0" }],
    },
  ])
    assert.throws(() =>
      parse(list({ ...c, diagram: { ...c.diagram, ...patch } })),
    );
  assert.throws(() => parse(list({ ...c, chart: [["A", 1]] })));
});
test("Compatibilité des sauvegardes V1 sans réécriture", () => {
  const old = {
    ...create(examples.at(-1)),
    stage: 2,
    history: [{ date: "2026-12-12", score: "Bien retenu" }],
    fav: true,
  };
  const original = {
    version: 1,
    format: "memories",
    weights: [30, 40, 20, 10],
    dark: true,
    cards: [old],
  };
  assert.deepEqual(backup.parse(original), original);
  const next = { ...original, cards: [old, ...examples.map((c) => create(c))] };
  assert.deepEqual(backup.parse(JSON.parse(JSON.stringify(next))), next);
});
