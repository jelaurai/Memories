import { historyVisual, historyInstructions } from "./history-model.ts";
import { advanced, diagram, visualInstructions } from "./visual-model.ts";
import { z } from "zod";
z.config(z.locales.fr());
export const labels = {
  text: "Texte",
  quote: "Citation",
  qa: "Question-réponse",
  reflection: "Réflexion",
  image: "Image",
  quiz: "QCM",
  chart: "Graphique",
  diagram: "Diagramme",
  table: "Tableau",
  timeline: "Chronologie",
  history: "Histoire",
};
export function day(offset = 0, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const str = z.string().trim().min(1);
const date = z.iso.date();
const picture = z
  .string()
  .regex(
    /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/,
    "Image invalide",
  );
const draftCard = z
  .strictObject({
    type: z.enum(
      Object.keys(labels) as [keyof typeof labels, ...(keyof typeof labels)[]],
    ),
    title: str,
    category: str,
    tags: z.array(str),
    learning_date: date,
    content: str,
    question: str.optional(),
    answer: str.optional(),
    importance: z.number().int().min(1).max(5).default(3),
    source: str.optional(),
    author: str.optional(),
    url: z.url({ protocol: /^https?$/ }).optional(),
    reference: str.optional(),
    image: picture.optional(),
    choices: z.array(str).min(2).optional(),
    history: historyVisual.optional(),
    diagram: diagram.optional(),
    chart: z
      .union(
        [advanced, z.array(z.tuple([str, z.number().nonnegative()])).min(1)],
        {
          error:
            "Graphique invalide. Vérifiez le format, les libellés et les valeurs de chaque série.",
        },
      )
      .optional(),
    table: z.array(z.array(str).min(1)).min(2).optional(),
    timeline: z
      .array(z.tuple([str, str]))
      .min(1)
      .optional(),
  })
  .superRefine((c, ctx) => {
    function fail(message: string) {
      ctx.addIssue({ code: "custom", message });
    }
    if (
      (c.question || c.answer || ["qa", "quiz"].includes(c.type)) &&
      !(c.question && c.answer)
    )
      fail("Question et réponse requises ensemble.");
    if (
      c.type === "quiz"
        ? !c.choices?.includes(c.answer || "") ||
          new Set(c.choices).size !== c.choices.length
        : c.choices
    )
      fail("Vérifiez les choix du QCM et la réponse exacte.");
    for (const k of [
      "history",
      "diagram",
      "chart",
      "table",
      "timeline",
    ] as const)
      if ((c.type === k) !== !!c[k])
        fail("Données incompatibles avec le format : " + k);
    if (c.table?.some((row) => row.length !== c.table![0].length))
      fail("Les lignes doivent avoir la même largeur.");
    if (c.type === "image" && !c.image) fail("Ajoutez une image.");
  });
export const card = draftCard.superRefine((c, ctx) => {
  if (c.history?.kind === "map" && (!c.source || !c.image))
    ctx.addIssue({
      code: "custom",
      message:
        "Carte géographique : ajoutez une image locale et sa source dans Modifier.",
    });
});
export type Card = z.output<typeof card>;
export const batch = z.strictObject({
  version: z.literal(1),
  cards: z.array(card).min(1),
});
const previewBatch = batch.extend({ cards: z.array(draftCard).min(1) });
export function parse(text: string, preview = false) {
  let raw;
  try {
    raw = JSON.parse(
      text.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, "$1"),
    );
  } catch {
    throw Error(
      "JSON illisible. Copiez le bloc complet, avec les accolades et les guillemets doubles.",
    );
  }
  return validate(preview ? previewBatch : batch, raw).cards;
}
export function validate<T>(schema: z.ZodType<T>, raw: unknown): T {
  const r = schema.safeParse(raw);
  if (!r.success)
    throw Error(
      r.error.issues
        .map(
          (i) =>
            i.path
              .map((p) =>
                typeof p === "number"
                  ? p + 1
                  : String(p).replace("cards", "Carte"),
              )
              .join(" › ") +
            " : " +
            i.message,
        )
        .join("\n"),
    );
  return r.data;
}
export const scores = [
  "Oublié",
  "Partiellement retenu",
  "Bien retenu",
] as const;
const entry = z.strictObject({
  id: z.uuid(),
  card,
  fav: z.boolean(),
  sample: z.boolean(),
  due: date,
  stage: z.int().min(0).max(6),
  history: z.array(z.strictObject({ date, score: z.enum(scores) })),
});
export type Entry = z.infer<typeof entry>;
const weight = z.int().min(0).max(100);
export const backup = z
  .strictObject({
    format: z.literal("memories"),
    version: z.literal(1),
    weights: z.tuple([weight, weight, weight, weight]),
    dark: z.boolean(),
    cards: z.array(entry),
  })
  .refine(
    (s) => new Set(s.cards.map((c) => c.id)).size === s.cards.length,
    "Identifiants en double",
  );
export type Library = z.infer<typeof backup>;
export function create(card: Card, sample = false): Entry {
  return {
    id: crypto.randomUUID(),
    card,
    fav: false,
    sample,
    due: day(1, new Date(card.learning_date + "T12:00")),
    stage: 0,
    history: [],
  };
}
export function review(e: Entry, score: (typeof scores)[number]): Entry {
  const stage =
    score === scores[0]
      ? 0
      : score === scores[1]
        ? Math.max(0, e.stage - 1)
        : Math.min(6, e.stage + 1);
  return {
    ...e,
    stage,
    due: day([1, 1, 3, 7, 14, 30, 90][stage]),
    history: [...e.history, { date: day(), score }],
  };
}
export function duplicate(a: Card, b: Card) {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  return norm(a.title) === norm(b.title) || norm(a.content) === norm(b.content);
}
// Weighted deficit scheduling with overlapping pools and one appearance per ID.
export function feed(cards: Entry[], weights: number[], random = Math.random) {
  const today = day(),
    cutoff = day(-7);
  function shuffle(items: Entry[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  const pools = [
    cards.filter((e) => e.card.learning_date >= cutoff),
    cards.filter((e) => e.due <= today),
    cards.filter((e) => e.card.learning_date < cutoff),
    cards.filter((e) => e.fav),
  ].map(shuffle);
  const seen = new Set<string>(),
    result: Entry[] = [];
  // A card can belong to several pools. Discard it from the others lazily.
  while (result.length < cards.length) {
    const chances = pools.map((pool, i) => {
      while (pool.length && seen.has(pool[pool.length - 1].id)) pool.pop();
      return pool.length ? weights[i] : 0;
    });
    const sum = chances.reduce((a, b) => a + b, 0);
    if (!sum) break;
    let draw = random() * sum;
    const pool = chances.findIndex((w) => (draw -= w) < 0);
    const entry = pools[pool].pop()!;
    seen.add(entry.id);
    result.push(entry);
  }
  return result.concat(shuffle(cards.filter((e) => !seen.has(e.id))));
}
export const blank = (): Card => ({
  type: "text",
  title: "",
  category: "",
  tags: [],
  content: "",
  importance: 3,
  learning_date: day(),
});
export function initial(): Library {
  const examples: Card[] = [
    {
      ...blank(),
      title: "Le wabi-sabi, la beauté de l’imparfait",
      category: "Culture",
      content:
        "Au Japon, le wabi-sabi invite à voir la beauté dans l’imperfection, l’éphémère et l’inachevé. Une tasse ébréchée, le bois patiné par le temps ou une feuille qui tombe en sont autant d’expressions.",
      tags: ["Japon", "Esthétique"],
      question: "Que célèbre le wabi-sabi ?",
      answer: "La beauté des choses imparfaites, éphémères et inachevées.",
      learning_date: day(-1),
    },
    {
      ...blank(),
      type: "quote",
      title: "Le temps qui passe",
      category: "Philosophie",
      content:
        "Ce n’est pas que nous ayons peu de temps, c’est que nous en perdons beaucoup.",
      author: "Sénèque",
      source: "De la brièveté de la vie",
      tags: ["Stoïcisme", "Temps"],
      learning_date: day(-2),
    },
    {
      ...blank(),
      type: "qa",
      title: "La pratique du rappel",
      category: "Sciences",
      content:
        "Chercher une information de mémoire renforce la capacité à la retrouver.",
      question: "Pourquoi se tester plutôt que relire ?",
      answer: "Le rappel actif entraîne la récupération de l’information.",
      tags: ["Cognition"],
      learning_date: day(-4),
    },
    {
      ...blank(),
      title: "Les débuts de l’imprimerie",
      category: "Histoire",
      content:
        "Au XIᵉ siècle, Bi Sheng expérimente en Chine des caractères mobiles en terre cuite.",
      tags: ["Chine"],
      learning_date: day(-30),
    },
    {
      ...blank(),
      type: "reflection",
      title: "Un carnet de promenade",
      category: "Réflexions",
      content: "Je voudrais noter une chose nouvelle à chaque promenade.",
      tags: ["Écriture"],
    },
  ];
  return {
    format: "memories",
    version: 1,
    dark: matchMedia("(prefers-color-scheme: dark)").matches,
    weights: [30, 40, 20, 10],
    cards: examples.map((c, i) => ({ ...create(c, true), fav: i === 1 })),
  };
}
export const prompt = (today = day()) =>
  `Transforme mes notes en publications Memories en français. Une idée par carte. Ne fabrique ni faits, ni chiffres, ni sources. Rends uniquement un objet JSON valide de cette forme :
{"version":1,"cards":[{"type":"text","title":"Titre","category":"Catégorie","tags":["Mot clé"],"learning_date":"${today}","content":"Texte en Markdown simple","importance":3}]}
Au moins une carte. Obligatoires : type, title, category, tags (liste éventuellement vide de textes), learning_date (AAAA-MM-JJ, date d’apprentissage donnée ou date du jour) et content (texte, même pour un visuel). Facultatifs : importance (entier 1 à 5, défaut 3), question et answer (toujours ensemble), source, author, url HTTP ou HTTPS, reference. Omettre les champs inconnus ou vides. Aucun identifiant, aucune clé supplémentaire.
Types simples : text, quote, reflection. Pour qa et quiz, question et answer obligatoires. Pour quiz uniquement, ajoute choices (au moins deux textes distincts dont un égal exactement à answer). Pour table, ajoute table, au moins deux lignes non vides de même longueur (tableaux de textes, en-têtes inclus). Pour timeline libre, ajoute timeline, liste non vide de paires [date en texte,événement en texte]. Le champ image est facultatif pour tout type et obligatoire pour le type image : uniquement une véritable image locale JPEG, PNG, GIF ou WebP encodée en URL de données base64. Ne génère pas de base64. Sans image fournie, préfère une carte textuelle à illustrer manuellement, sauf pour un brouillon map.
${visualInstructions}
${historyInstructions}
Les 24 exemples de la galerie regroupent les 9 graphiques avancés, les barres classiques V1, les 5 diagrammes généraux, les 5 formats history et les 4 diagrammes historiques (dont cause avec une période). Choisis le format pertinent. Un seul champ de données spécifique par carte, du même nom que le type, sauf choices pour quiz.
Mes notes :
`;
