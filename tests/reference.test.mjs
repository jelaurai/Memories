import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { reference } from "../scripts/reference.mjs";
import { parse, prompt } from "../src/model.ts";

test("La référence et le schéma correspondent aux contrats de la version courante", () => {
  for (const [file, body] of Object.entries(reference()))
    assert.equal(
      readFileSync(file, "utf8"),
      body,
      "Régénérer avec npm run reference : " + file,
    );
});

test("Le prompt et les exemples couvrent toute la galerie, carte locale comprise", () => {
  const doc = readFileSync("docs/ChatGPT-Memories.md", "utf8");
  const examples = doc.split("```json\n").at(-1).split("```")[0];
  const cards = parse(examples, true);
  const kinds = cards.map((c) => c[c.type].kind ?? "legacy");
  assert.deepEqual(
    kinds,
    "horizontal bar line area pie donut scatter radar stacked flow hierarchy concept process cause legacy timeline parallel biography comparison family dynasty institutions cause map".split(
      " ",
    ),
  );
  for (const kind of kinds)
    assert.ok(
      prompt().includes(kind === "legacy" ? "barres classiques" : kind),
      kind,
    );
  assert.ok(cards.at(-2).diagram.period);
  assert.throws(() => parse(examples), /image locale/);
  const saved = ["visualisations", "histoire"].flatMap((name) =>
    parse(readFileSync("public/" + name + ".json", "utf8")),
  );
  cards.at(-1).image = saved.at(-1).image;
  assert.deepEqual(parse(JSON.stringify({ version: 1, cards })), saved);
});
