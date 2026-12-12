import { period } from "./history-model.ts";
import { z } from "zod";
const label = z.string().trim().min(1).max(100);
const numeric = z.number().min(-1e15).max(1e15);
const range = z
  .tuple([numeric, numeric])
  .refine(([min, max]) => min < max, "Les bornes doivent être croissantes.");
const common = {
  version: z.literal(1),
  title: label.optional(),
  unit: label.optional(),
  legend: z.boolean().optional(),
  tooltips: z.boolean().optional(),
};
const axes = {
  xLabel: label.optional(),
  yLabel: label.optional(),
  yRange: range.optional(),
};
const named = {
  labels: z.array(label).min(1).max(100),
  series: z
    .array(
      z.strictObject({ name: label, values: z.array(numeric).min(1).max(100) }),
    )
    .min(1)
    .max(8),
};
const distinct = (items: string[]) => new Set(items).size === items.length;
export const advanced = z
  .discriminatedUnion("kind", [
    z.strictObject({
      ...common,
      ...named,
      ...axes,
      kind: z.enum(["horizontal", "bar", "line", "area", "stacked"]),
    }),
    z.strictObject({ ...common, ...named, kind: z.enum(["pie", "donut"]) }),
    z.strictObject({
      ...common,
      ...named,
      kind: z.literal("radar"),
      yRange: range.optional(),
    }),
    z.strictObject({
      ...common,
      ...axes,
      kind: z.literal("scatter"),
      xRange: range.optional(),
      series: z
        .array(
          z.strictObject({
            name: label,
            values: z
              .array(z.tuple([numeric, numeric]))
              .min(1)
              .max(500),
          }),
        )
        .min(1)
        .max(8),
    }),
  ])
  .superRefine((v, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (!distinct(v.series.map((s) => s.name)))
      fail("Noms de séries en double.");
    if (v.kind === "scatter") return;
    if (
      !distinct(v.labels) ||
      v.series.some((s) => s.values.length !== v.labels.length)
    )
      fail("Il faut une valeur par libellé et des libellés distincts.");
    if (
      (v.kind === "pie" || v.kind === "donut") &&
      (v.series.length !== 1 ||
        v.labels.length > 8 ||
        v.series[0]?.values.some((n) => n < 0) ||
        !v.series[0]?.values.some((n) => n > 0))
    )
      fail(
        "Secteurs : une série, 1 à 8 parts positives ou nulles, total non nul.",
      );
    if (v.kind === "radar" && (v.labels.length < 3 || v.labels.length > 12))
      fail("Radar : 3 à 12 axes.");
    if (v.kind === "stacked" && v.series.length < 2)
      fail("Empilement : au moins deux séries.");
  });
export type Advanced = z.infer<typeof advanced>;
const id = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/);
export const diagram = z
  .strictObject({
    version: z.literal(1),
    kind: z.enum([
      "flow",
      "hierarchy",
      "concept",
      "process",
      "cause",
      "family",
      "dynasty",
      "institutions",
    ]),
    title: label.optional(),
    period: period.optional(),
    nodes: z
      .array(z.strictObject({ id, label, period: period.optional() }))
      .min(2)
      .max(30),
    edges: z
      .array(z.strictObject({ from: id, to: id, label: label.optional() }))
      .min(1)
      .max(60),
  })
  .superRefine(({ nodes, edges, kind }, ctx) => {
    const ids = nodes.map((n) => n.id);
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (
      !distinct(ids) ||
      !distinct(edges.map((e) => e.from + ":" + e.to)) ||
      edges.some(
        (e) => !ids.includes(e.from) || !ids.includes(e.to) || e.from === e.to,
      )
    )
      return fail(
        "Vérifiez les identifiants, les doublons et les liens du diagramme.",
      );
    if (kind === "family" || kind === "dynasty") {
      const remaining = new Set(ids);
      while (remaining.size) {
        const roots = [...remaining].filter(
          (id) => !edges.some((e) => e.to === id && remaining.has(e.from)),
        );
        if (!roots.length)
          return fail("Filiation ou succession circulaire impossible.");
        for (const id of roots) remaining.delete(id);
      }
      if (
        kind === "family" &&
        ids.some((id) => edges.filter((e) => e.to === id).length > 2)
      )
        fail("Un enfant peut avoir au plus deux parents dans cet arbre.");
    }
    const reached = new Set(ids.slice(0, 1));
    for (const node of reached)
      for (const e of edges) {
        if (e.from === node) reached.add(e.to);
        if (e.to === node) reached.add(e.from);
      }
    if (reached.size !== nodes.length)
      fail("Reliez tous les éléments du diagramme.");
    if (
      kind === "hierarchy" &&
      (edges.length !== nodes.length - 1 || !distinct(edges.map((e) => e.to)))
    )
      fail("Hiérarchie : une racine et un seul parent par autre élément.");
  });
export type Diagram = z.infer<typeof diagram>;
export const visualInstructions = `
Ne crée, ne complète et n’estime aucune donnée numérique. Si les chiffres nécessaires manquent, utilise une carte textuelle.
Pour type chart, ajoute chart sous forme de liste non vide de paires [libellé,nombre positif ou nul] pour les barres classiques ou d’objet {version:1,kind,labels,series}. labels : 1 à 100 textes distincts. series : 1 à 8 objets {name,values}, noms distincts, values : tableau contenant un nombre signé par libellé (valeur absolue ≤ 10^15). kind : horizontal, bar, line, area, stacked (au moins deux séries), pie ou donut (une série, 1 à 8 parts non négatives de total positif), radar (3 à 12 axes) ou scatter (omettre labels et utiliser 1 à 500 couples [x,y] numériques par série). Facultatif : title, unit, legend et tooltips (deux booléens), xLabel et yLabel (sauf pie, donut, radar), yRange [min,max] croissant pour les valeurs sauf pie et donut, xRange pour scatter uniquement.
Pour type diagram, ajoute diagram : {version:1,kind,nodes,edges}, title facultatif. kind : flow, hierarchy, concept, process, cause, family, dynasty ou institutions. 2 à 30 nodes {id,label}, id unique de 1 à 32 caractères ASCII commençant par une lettre, puis lettres, chiffres, - ou _. 1 à 60 edges {from,to,label} entre identifiants distincts, label facultatif. Relie tous les éléments sans répéter de lien et sans lien d’un élément vers lui-même. Hiérarchie : une racine, un parent par autre nœud. Textes des graphiques avancés et diagrammes : 1 à 100 caractères. Aucun code, HTML ou SVG. Utilise des clés entre guillemets doubles dans tout le JSON.`;
