/* oxlint-disable unicorn/no-thenable -- "then" is a JSON Schema conditional keyword. */
import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { batch, parse, prompt } from "../src/model.ts";

// Zod describes the shape. Its cross-field refinements need explicit JSON Schema rules.
export function reference() {
  const schema = z.toJSONSchema(batch, { io: "input" });
  schema.title = "Memories 1.2 · Import de publications V1";
  const c = schema.properties.cards.items;
  const fields = c.properties;
  c.dependentRequired = { question: ["answer"], answer: ["question"] };
  c.allOf = Object.entries({
    quiz: "choices",
    history: "history",
    chart: "chart",
    table: "table",
    diagram: "diagram",
    timeline: "timeline",
  }).map(([type, key]) => ({
    if: { properties: { type: { const: type } } },
    then: { required: [key] },
    else: { not: { required: [key] } },
  }));
  c.allOf.push(
    {
      if: { properties: { type: { enum: ["qa", "quiz"] } } },
      then: { required: ["question", "answer"] },
    },
    {
      if: { properties: { type: { const: "image" } } },
      then: { required: ["image"] },
    },
    {
      if: {
        required: ["history"],
        properties: { history: { properties: { kind: { const: "map" } } } },
      },
      then: { required: ["image", "source"] },
    },
  );
  fields.url.pattern = "^[Hh][Tt][Tt][Pp][Ss]?:";
  fields.choices.uniqueItems = true;
  for (const branch of fields.chart.anyOf[0].oneOf) {
    const f = branch.properties;
    if (f.labels) f.labels.uniqueItems = true;
    if (f.kind.const === "radar") {
      f.labels.minItems = 3;
      f.labels.maxItems = 12;
    }
    if (f.kind.enum?.includes("pie")) {
      f.series.maxItems = 1;
      f.labels.maxItems = 8;
      const values = f.series.items.properties.values;
      values.items.minimum = 0;
      values.contains = { exclusiveMinimum: 0 };
    }
    if (f.kind.enum?.includes("stacked"))
      branch.allOf = [
        {
          if: { properties: { kind: { const: "stacked" } } },
          then: { properties: { series: { minItems: 2 } } },
        },
      ];
  }
  const rules = prompt("AAAA-MM-JJ").split("Mes notes :")[0].trim();
  schema.description =
    "Les règles sémantiques supplémentaires sont contrôlées par Memories. " +
    rules;
  const examples = ["visualisations", "histoire"].flatMap((name) =>
    parse(readFileSync("public/" + name + ".json", "utf8")),
  );
  // Keep the reference compact. A map without an image is a preview only.
  const json = JSON.stringify(
    { version: 1, cards: examples.map(({ image: _image, ...c }) => c) },
    null,
    2,
  );
  const schemaText = JSON.stringify(schema, null, 2) + "\n";
  const md = [
    "# Memories 1.2 · Référence à joindre à ChatGPT",
    "Applique ces instructions aux notes que je fournirai. Ne recopie pas les exemples. Utilise la véritable date d’apprentissage à la place de AAAA-MM-JJ. Si je joins seulement ce document, attends mes notes.",
    rules,
    "## Schéma JSON complet des publications enregistrables",
    "Ce schéma concerne les imports. Les sauvegardes contiennent en plus les identifiants et les historiques et se restaurent dans Paramètres. Les contraintes de correspondance entre éléments, de tri des bornes, de graphe et de décodage des images sont vérifiées dans Memories en complément du schéma. Les chaînes sont nettoyées de leurs espaces extérieurs. Respecte toutes les règles ci-dessus.",
    "```json\n" + schemaText + "```",
    "## Les 24 exemples du logiciel",
    "Les exemples sont regroupés dans un lot pour décrire tous les formats. Pour garder un fichier lisible, le dernier exemple map est un brouillon sans image. Joindre une image locale via Modifier dans l’aperçu avant confirmation. Le schéma strict exige image et source pour une carte map enregistrée.",
    "```json\n" + json + "\n```",
    "",
  ].join("\n\n");
  return {
    "docs/import.schema.json": schemaText,
    "docs/ChatGPT-Memories.md": md.trimEnd() + "\n",
  };
}
if (import.meta.main)
  for (const [path, body] of Object.entries(reference()))
    writeFileSync(path, body);
