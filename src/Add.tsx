import { PublicationMarkdown } from "./PublicationMarkdown";
import { Visual } from "./Visual";
import { useState } from "react";
import { Clipboard, Upload, Check, Pencil, TriangleAlert } from "lucide-react";
import {
  batch,
  blank,
  card,
  duplicate,
  labels,
  parse,
  prompt,
  validate,
  type Card,
  type Entry,
} from "./model";
import { checkImages, readImage } from "./storage";
export function Editor({
  value,
  submit,
  cancel,
}: {
  value: Card;
  submit: (c: Card) => void;
  cancel: () => void;
}) {
  const [c, set] = useState(value),
    [error, fail] = useState(""),
    [tags, setTags] = useState(c.tags.join(", ")),
    [data, setData] = useState(
      JSON.stringify(
        c.history ||
          c.diagram ||
          c.chart ||
          c.table ||
          c.timeline ||
          c.choices ||
          [],
      ),
    ),
    [busy, wait] = useState(false);
  const extra =
    c.type === "quiz"
      ? "choices"
      : ["history", "diagram", "chart", "table", "timeline"].includes(c.type)
        ? c.type
        : null;
  function field(
    k:
      | "title"
      | "category"
      | "content"
      | "learning_date"
      | "question"
      | "answer"
      | "author"
      | "source"
      | "url"
      | "reference",
    name: string,
    type = "text",
  ) {
    const props = {
      value: c[k] || "",
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => set({ ...c, [k]: e.target.value || undefined }),
    };
    return (
      <label>
        {name}
        {k === "content" || k === "answer" ? (
          <textarea {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    );
  }
  return (
    <form
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          const v = {
            ...c,
            tags:
              tags === value.tags.join(", ")
                ? value.tags
                : tags.trim()
                  ? tags.split(",").map((t) => t.trim())
                  : [],
          };
          if (extra) Object.assign(v, { [extra]: JSON.parse(data) });
          const clean = validate(card, v);
          await checkImages([clean]);
          submit(clean);
        } catch (e) {
          fail(
            e instanceof SyntaxError ? "Données JSON invalides." : String(e),
          );
        }
      }}
    >
      <label>
        Format
        <select
          value={c.type}
          onChange={(e) => {
            if (
              extra &&
              data !== "[]" &&
              !confirm(
                "Changer de format effacera les données structurées. Continuer ?",
              )
            )
              return;
            setData("[]");
            set({
              ...c,
              choices: undefined,
              table: undefined,
              chart: undefined,
              diagram: undefined,
              history: undefined,
              timeline: undefined,
              type: e.target.value as Card["type"],
            });
          }}
        >
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {field("title", "Titre")}
      {field("content", "Contenu · Markdown accepté")}
      {extra && (
        <label>
          Données JSON ·{" "}
          {
            (
              {
                choices: '["Paris","Rome"]',
                chart: "Paires ou objet version 1",
                history: "Objet version 1 avec kind et champs historiques",
                diagram: "Objet version 1 avec nodes et edges",
                timeline: '[["1900","Événement"]]',
                table: '[["Ville"],["Paris"]]',
              } as Record<string, string>
            )[extra]
          }
          <textarea value={data} onChange={(e) => setData(e.target.value)} />
        </label>
      )}
      {field("category", "Catégorie")}
      <label>
        Étiquettes séparées par des virgules
        <input value={tags} onChange={(e) => setTags(e.target.value)} />
      </label>
      {field("learning_date", "Date d’apprentissage", "date")}
      <label>
        Importance · {c.importance}/5
        <input
          type="range"
          min="1"
          max="5"
          value={c.importance}
          onChange={(e) => set({ ...c, importance: +e.target.value })}
        />
      </label>
      {field("question", "Question de révision")}
      {field("answer", "Réponse")}
      <label>
        {c.history?.kind === "map"
          ? "Image de la carte géographique"
          : "Illustration facultative"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) {
              wait(true);
              try {
                const image = await readImage(f);
                set((prev) => ({ ...prev, image }));
              } catch {
                fail("Image illisible");
              } finally {
                wait(false);
              }
            }
          }}
        />
      </label>
      {c.image && (
        <>
          <img src={c.image} alt="Aperçu" />
          <button type="button" onClick={() => set({ ...c, image: undefined })}>
            Retirer l’image
          </button>
        </>
      )}
      <details
        open={
          c.history?.kind === "map" ||
          !!(c.source || c.author || c.reference || c.url)
        }
      >
        <summary>Sources et références</summary>
        {field("source", "Titre de la source")}
        {field("author", "Auteur")}
        {field("url", "Lien", "url")}
        {field("reference", "Référence")}
      </details>
      <div role="alert">{error}</div>
      <button className="primary" disabled={busy}>
        Enregistrer
      </button>
      <button type="button" onClick={cancel}>
        Annuler
      </button>
    </form>
  );
}
export function Add({
  cards,
  submit,
}: {
  cards: Entry[];
  submit: (c: Card[]) => void;
}) {
  const [manual, mode] = useState(false),
    [raw, text] = useState(""),
    [list, preview] = useState<Card[]>([]),
    [index, edit] = useState(-1),
    [error, fail] = useState(""),
    [copied, copy] = useState(false),
    [busy, wait] = useState(false);
  const duplicates = list.map(
    (c, i) =>
      cards.some((e) => duplicate(c, e.card)) ||
      list.slice(0, i).some((b) => duplicate(c, b)),
  );
  async function analyze(value: string) {
    wait(true);
    fail("");
    try {
      const values = parse(value, true);
      await checkImages(values);
      preview(values);
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  if (manual || index >= 0)
    return (
      <Editor
        value={manual ? blank() : list[index]}
        cancel={() => {
          mode(false);
          edit(-1);
        }}
        submit={(c) => {
          if (manual) {
            if (
              !cards.some((e) => duplicate(c, e.card)) ||
              confirm("Doublon possible. Ajouter quand même ?")
            )
              submit([c]);
          } else {
            fail("");
            preview(list.map((v, i) => (i === index ? c : v)));
            edit(-1);
          }
        }}
      />
    );
  if (list.length)
    return (
      <div className="stack">
        <h2>Aperçu · {list.length}</h2>
        <label>
          Changer la date de toutes les cartes
          <input
            type="date"
            onChange={(e) => {
              if (e.target.value)
                preview(
                  list.map((c) => ({ ...c, learning_date: e.target.value })),
                );
            }}
          />
        </label>
        {list.map((c, i) => (
          <div key={i} className="panel stack">
            {duplicates[i] && (
              <strong className="warn">
                <TriangleAlert /> Doublon possible
              </strong>
            )}
            <h3>{c.title}</h3>
            {c.history?.kind !== "map" && c.image && (
              <img src={c.image} alt="" />
            )}
            <PublicationMarkdown
              text={c.content}
              quotation={c.type === "quote"}
            />
            <Visual card={c} />
            <details className="previewData">
              <summary>Détails JSON</summary>
              <pre>
                {JSON.stringify(
                  {
                    ...c,
                    image: undefined,
                    title: undefined,
                    content: undefined,
                  },
                  null,
                  2,
                )}
              </pre>
            </details>
            <button
              onClick={() => {
                edit(i);
                scrollTo(0, 0);
              }}
            >
              <Pencil /> Modifier
            </button>
            <button
              onClick={() => {
                if (confirm("Retirer cette carte de l’aperçu ?"))
                  preview(list.filter((_, j) => j !== i));
              }}
            >
              Retirer
            </button>
          </div>
        ))}
        <div role="alert">{error}</div>
        <button
          className="primary"
          onClick={() => {
            try {
              const valid = validate(batch, { version: 1, cards: list });
              if (
                confirm(
                  "Importer " +
                    list.length +
                    " carte(s) ? " +
                    (duplicates.some(Boolean)
                      ? "Les doublons signalés seront aussi ajoutés."
                      : ""),
                )
              )
                submit(valid.cards);
            } catch (e) {
              fail(String(e));
            }
          }}
        >
          Importer les {list.length} cartes
        </button>
        <button
          onClick={() => {
            if (
              confirm(
                "Revenir au texte initial et abandonner les corrections ?",
              )
            )
              preview([]);
          }}
        >
          Revenir au texte
        </button>
      </div>
    );
  return (
    <div className="stack">
      <section className="panel stack">
        <h2>Importer avec ChatGPT</h2>
        <button
          className="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt());
              copy(true);
            } catch {
              window.prompt("Copiez ces instructions", prompt());
            }
          }}
        >
          {copied ? <Check /> : <Clipboard />}
          {copied ? "Prompt copié" : "Copier le prompt pour ChatGPT"}
        </button>
        <textarea
          rows={11}
          placeholder="Collez ici la réponse JSON de ChatGPT…"
          value={raw}
          onChange={(e) => text(e.target.value)}
        />
        <label className="file">
          <Upload /> Choisir un fichier JSON
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f)
                try {
                  const value = await f.text();
                  text(value);
                  await analyze(value);
                } catch {
                  fail("Lecture impossible");
                }
            }}
          />
        </label>
        <div role="alert">{error}</div>
        <button
          disabled={busy}
          className="primary"
          onClick={() => analyze(raw)}
        >
          Prévisualiser
        </button>
      </section>
      {import.meta.env.PROD && (
        <a
          className="outline galleryLink"
          href="/galerie.html"
          target="_blank"
          rel="noopener"
        >
          Explorer les graphiques, diagrammes et frises
        </a>
      )}
      <button className="outline" onClick={() => mode(true)}>
        <Pencil /> Créer une carte manuellement
      </button>
      <small>
        Stockage local uniquement. Si le navigateur efface ses données, vos
        cartes seront perdues. Exportez une sauvegarde dans les paramètres.
      </small>
    </div>
  );
}
