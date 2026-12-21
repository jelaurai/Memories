import { PublicationMarkdown } from "./PublicationMarkdown";
import historyRaw from "../public/histoire.json?raw";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Visual } from "./Visual";
import { parse } from "./model";
import raw from "../public/visualisations.json?raw";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/lora/latin-500.css";
import "./style.css";

const general = parse(raw);
const cards = [...general, ...parse(historyRaw)];
const names = [
  "Barres horizontales",
  "Colonnes",
  "Courbe",
  "Aire",
  "Secteurs",
  "Anneau",
  "Nuage de points",
  "Radar",
  "Barres empilées",
  "Organigramme",
  "Hiérarchie",
  "Carte conceptuelle",
  "Processus",
  "Causes et effets",
  "Barres classiques V1",
  "Frise historique",
  "Frises parallèles",
  "Biographie",
  "Civilisations",
  "Arbre familial",
  "Dynastie",
  "Institutions",
  "Causalité historique",
  "Carte géographique",
];
function Gallery() {
  const [dark, theme] = useState(false);
  const [selected, select] = useState(
    location.hash === "#histoire" ||
      document.documentElement.dataset.section === "histoire"
      ? "Histoire"
      : "",
  );
  return (
    <div className={dark ? "app dark" : "app"}>
      <main style={{ width: "min(94%,680px)", margin: "auto" }}>
        <div className="row spread head">
          <h1>Memories</h1>
          <button
            aria-label={dark ? "Mode clair" : "Mode sombre"}
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
        <label style={{ marginBottom: 20 }}>
          Explorer les visualisations
          <select value={selected} onChange={(e) => select(e.target.value)}>
            <option value="">Tous les exemples</option>
            <option>Histoire</option>
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {cards.map((c, i) =>
          (
            selected === "Histoire"
              ? i < general.length
              : selected && selected !== names[i]
          ) ? null : (
            <article key={c.title}>
              <div className="body">
                <small>
                  {names[i]} · {c.category}
                </small>
                <h2>{c.title}</h2>
                <PublicationMarkdown text={c.content} />
                <Visual card={c} />
                <details className="previewData">
                  <summary>JSON à importer</summary>
                  <pre>
                    {JSON.stringify({ version: 1, cards: [c] }, null, 2)}
                  </pre>
                </details>
              </div>
            </article>
          ),
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Gallery />);
