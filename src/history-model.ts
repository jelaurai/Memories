import { z } from "zod";

// Historical years are ordinals, never JavaScript dates. 1 BC and 1 AD are adjacent.
export const historicalDate = z.strictObject({
  year: z
    .int()
    .min(
      1,
      "L’année zéro n’existe pas. Indiquez une année positive et BC ou AD.",
    )
    .max(999999),
  era: z.enum(["BC", "AD"]),
  precision: z
    .enum(["exact", "circa", "uncertain", "circa_uncertain"])
    .optional(),
});
export type HistoricalDate = z.infer<typeof historicalDate>;
export function ordinal(date: HistoricalDate) {
  return date.era === "BC" ? 1 - date.year : date.year;
}
export function formatYear({ year, era, precision }: HistoricalDate) {
  const approx = precision === "circa" || precision === "circa_uncertain";
  const uncertain =
    precision === "uncertain" || precision === "circa_uncertain";
  return (
    (approx ? "vers " : "") +
    year +
    (era === "BC" ? " av. J.-C." : " apr. J.-C.") +
    (uncertain ? " ?" : "")
  );
}
export const period = z
  .strictObject({ start: historicalDate, end: historicalDate.optional() })
  .refine(
    (p) => !p.end || ordinal(p.start) <= ordinal(p.end),
    "La fin de la période précède son début.",
  );
export type Period = z.infer<typeof period>;
export function span(p: Period) {
  return formatYear(p.start) + (p.end ? " – " + formatYear(p.end) : "");
}
const text = z.string().trim().min(1);
const common = { version: z.literal(1), title: text.optional() };
const event = { period, label: text, detail: text.optional() };
const events = z.array(z.strictObject(event)).min(1).max(100);
const unique = (names: string[]) => new Set(names).size === names.length;
export const historyVisual = z
  .discriminatedUnion("kind", [
    z.strictObject({
      ...common,
      kind: z.enum(["timeline", "biography"]),
      events,
    }),
    z.strictObject({
      ...common,
      kind: z.literal("parallel"),
      tracks: z
        .array(z.strictObject({ name: text, events }))
        .min(2)
        .max(8),
    }),
    z.strictObject({
      ...common,
      kind: z.literal("comparison"),
      subjects: z
        .array(z.strictObject({ name: text, period: period.optional() }))
        .min(2)
        .max(8),
      rows: z
        .array(
          z.strictObject({ aspect: text, values: z.array(text).min(2).max(8) }),
        )
        .min(1)
        .max(30),
    }),
    z.strictObject({
      ...common,
      kind: z.literal("map"),
      period,
      caption: text,
    }),
  ])
  .superRefine((v, ctx) => {
    if (v.kind === "parallel" && !unique(v.tracks.map((t) => t.name)))
      ctx.addIssue({
        code: "custom",
        message: "Les lignes de la frise doivent avoir des noms distincts.",
      });
    if (
      v.kind === "comparison" &&
      (!unique(v.subjects.map((s) => s.name)) ||
        v.rows.some((row) => row.values.length !== v.subjects.length))
    )
      ctx.addIssue({
        code: "custom",
        message:
          "Utilisez des sujets distincts et une valeur par sujet, dans le même ordre.",
      });
  });
export type HistoryVisual = z.infer<typeof historyVisual>;
export type HistoricalEvent = z.infer<typeof events>[number];
export function sorted(events: HistoricalEvent[]) {
  return [...events].sort(
    (a, b) => ordinal(a.period.start) - ordinal(b.period.start),
  );
}
export function historyText(v: HistoryVisual) {
  const lines = (list: HistoricalEvent[]) =>
    sorted(list)
      .map((e) =>
        [span(e.period), e.label, e.detail].filter(Boolean).join(" · "),
      )
      .join("\n");
  if (v.kind === "map") return span(v.period) + " · " + v.caption;
  if (v.kind === "parallel")
    return v.tracks.map((t) => t.name + "\n" + lines(t.events)).join("\n");
  if (v.kind === "comparison")
    return v.subjects
      .map((s, i) =>
        [
          s.name,
          s.period && span(s.period),
          ...v.rows.map((row) => row.aspect + " · " + row.values[i]),
        ]
          .filter(Boolean)
          .join("\n"),
      )
      .join("\n");
  return lines(v.events);
}
export const historyInstructions = `
Histoire : learning_date désigne uniquement le jour où je l’ai appris. Pour toute période historique, emploie period={"start":{"year":44,"era":"BC"}} avec end facultatif de même forme. Année entière de 1 à 999999, jamais zéro, BC avant J.-C., AD après. Pour chaque date, precision facultative : exact, circa (vers), uncertain (incertain) ou circa_uncertain. N’invente aucune date, ne présente pas une tradition comme un fait établi. Si la date manque, garde une carte textuelle.
Pour type history ajoute un objet history contenant version:1, kind et éventuellement title. Selon kind ajoute uniquement :
- timeline ou biography : events, liste de 1 à 100 objets {period,label,detail facultatif}.
- parallel : tracks, liste de 2 à 8 objets {name,events} aux noms distincts, mêmes règles pour events.
- comparison : subjects, liste de 2 à 8 objets {name,period facultatif} aux noms distincts, et rows, 1 à 30 objets {aspect,values}, values contient un texte par sujet dans le même ordre.
- map : period et caption. Donne la source réelle de la carte dans source au niveau de la carte Memories. Laisse-moi joindre l’image locale dans l’aperçu. Sans source connue, demande-la avant de produire le JSON.
Pour type diagram utilise aussi les kinds family (parent vers enfant, deux parents possibles), dynasty (filiation ou succession, préciser les liens), institutions (pouvoirs et fonctions) et cause (enchaînement historique). Les diagrammes et chaque élément de nodes acceptent period facultatif. Pas de cycles familiaux ou dynastiques. Ne confonds pas les règnes et les vies. Utilise uniquement des informations fournies.`;
