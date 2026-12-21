import { useFeed } from "./useFeed";
import { useSlide } from "./useSlide";
import { Updates } from "./Updates";
import { Visual, describe } from "./Visual";
import { useState, useEffect, useLayoutEffect, useRef, Fragment } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  BookOpen,
  Plus,
  Brain,
  LibraryBig,
  Settings,
  Moon,
  Sun,
  Bookmark,
  Share2,
  Ellipsis,
  Pencil,
  Trash2,
  RotateCcw,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
  Landmark,
  Atom,
  Feather,
  Palette,
  Hourglass,
  Layers,
  CalendarDays,
  Expand,
} from "lucide-react";
import { PublicationMarkdown } from "./PublicationMarkdown";
import {
  backup,
  create,
  day,
  labels,
  review,
  scores,
  validate,
  type Library,
  type Entry,
} from "./model";
import { load, save, checkImages } from "./storage";
import { Add, Editor } from "./Add";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/latin-500-italic.css";
import "./style.css";

const sections = [
  "Fil",
  "Journal",
  "Ajouter",
  "Mémoire",
  "Archives",
  "Paramètres",
];
const icons = [House, BookOpen, Plus, Brain, LibraryBig, Settings];
const modes = ["Pour toi", "Aujourd’hui", "Redécouvrir"];
const categories = [
  "Culture",
  "Philosophie",
  "Sciences",
  "Histoire",
  "Réflexions",
];
const fmt = (d: string, full = false) =>
  new Date(d + "T12:00").toLocaleDateString(
    "fr-FR",
    full
      ? { dateStyle: "full" }
      : { day: "numeric", month: "short", year: "numeric" },
  );
function SymbolIcon({ name }: { name: string }) {
  const i = categories.indexOf(name),
    Icon = [Palette, Landmark, Atom, Hourglass, Feather][i] || Layers;
  return (
    <span className={"symbol s" + i}>
      <Icon size={17} />
    </span>
  );
}
function Logo() {
  return (
    <div className="logo">
      <img src="/mark.svg" width="39" alt="" />
      Memories
    </div>
  );
}
function Body({
  entry: e,
  preload = false,
}: {
  entry: Entry;
  preload?: boolean;
}) {
  const c = e.card;
  const [choice, select] = useState("");
  return (
    <>
      {c.type !== "quote" ? <h2>{c.title}</h2> : <small>{c.title}</small>}
      {c.question && ["qa", "quiz"].includes(c.type) && <h3>{c.question}</h3>}
      {c.choices?.map((x) => (
        <button key={x} className="outline" onClick={() => select(x)}>
          {x}
          {choice === x && (x === c.answer ? " ✓" : " ✗")}
        </button>
      ))}
      <PublicationMarkdown text={c.content} quotation={c.type === "quote"} />
      <Visual card={c} preload={preload} />
      {c.table && (
        <div className="table">
          <table>
            <tbody>
              {c.table.map((row, i) => (
                <tr key={i}>
                  {row.map((x, j) => (
                    <td key={j}>{x}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {c.timeline?.map(([t, v], i) => (
        <p key={i}>
          ● <b>{t}</b> — {v}
        </p>
      ))}
      {c.answer && ["qa", "quiz"].includes(c.type) && (
        <details>
          <summary>Voir la réponse</summary>
          <PublicationMarkdown text={c.answer} />
        </details>
      )}
      <small>
        {[
          c.author,
          c.history?.kind === "map" ? undefined : c.source,
          c.reference,
        ]
          .filter(Boolean)
          .join(" · ")}{" "}
        {c.url && c.history?.kind !== "map" && (
          <a href={c.url} target="_blank" rel="noreferrer">
            Source ↗
          </a>
        )}
      </small>
    </>
  );
}
function Dialog({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    const el = ref.current;
    return () => el?.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" aria-label="Fermer" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function App({ data }: { data: Library }) {
  const [lib, set] = useState(data),
    [page, go] = useState(0),
    [detail, inspect] = useState<Entry>(),
    [edit, editing] = useState<Entry>(),
    [test, testing] = useState<Entry>(),
    [reveal, show] = useState(false),
    [menu, more] = useState(""),
    [notice, tell] = useState(""),
    [failure, fail] = useState(""),
    [category, filter] = useState(""),
    [query, search] = useState(""),
    [tag, tagged] = useState(""),
    [type, kind] = useState(""),
    [fav, star] = useState(false),
    [from, start] = useState(""),
    [to, end] = useState(""),
    [today, tick] = useState(day());
  const deck = useFeed(lib, today, page === 0);
  const main = useRef<HTMLElement>(null);
  const activePage = deck.pages.find((p) => p.side === 0);
  const slide = useSlide(
    JSON.stringify([
      page,
      deck.mode,
      deck.topic,
      deck.current,
      activePage?.entry.id,
    ]),
    deck.hasPrevious,
    deck.hasNext,
    deck.move,
  );
  const offsets = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    main.current
      ?.querySelectorAll<HTMLElement>(".slidePage article")
      .forEach((article) => {
        article.scrollTop = offsets.current.get(article.dataset.entry!) ?? 0;
      });
  }, [page, deck.current, deck.topic, deck.mode, activePage?.entry.id]);
  const lock = useRef(false);
  useEffect(() => {
    const id = setInterval(() => tick(day()), 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => tell(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  const { cards, dark, weights } = lib;
  const byDate = [...cards].sort((a, b) =>
    b.card.learning_date.localeCompare(a.card.learning_date),
  );
  const due = cards
    .filter((e) => e.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due));
  const reviewed = cards.filter((e) => e.history.length);
  const history = cards.flatMap((e) => e.history);
  const cats = [...new Set(cards.map((e) => e.card.category))];
  const tags = [...new Set(cards.flatMap((e) => e.card.tags))];
  const visible =
    page === 0
      ? deck.pages.map(({ entry }) => entry)
      : byDate.filter(
          ({ card: c, fav: f }) =>
            (!from || c.learning_date >= from) &&
            (!to || c.learning_date <= to) &&
            (page === 1 ||
              ((!category || c.category === category) &&
                (!fav || f) &&
                (!type || c.type === type) &&
                (!tag || c.tags.includes(tag)) &&
                [
                  describe(c),
                  ...Object.entries(c)
                    .filter(([k]) => k !== "image")
                    .map(([, v]) => String(v)),
                ]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.trim().toLowerCase()))),
        );
  function reset() {
    filter("");
    search("");
    tagged("");
    kind("");
    star(false);
    start("");
    end("");
  }
  function nav(n: number) {
    if (
      page === 2 &&
      n !== 2 &&
      document.querySelector(
        "main form, main pre, main textarea:not(:placeholder-shown)",
      ) &&
      !confirm(
        "Quitter l’ajout ? Les modifications non enregistrées seront perdues.",
      )
    )
      return false;
    reset();
    go(n);
    more("");
    scrollTo(0, 0);
    return true;
  }
  async function commit(
    next: Library,
    msg = "",
    after?: () => void,
    reorder = false,
  ) {
    if (lock.current) {
      tell("Enregistrement en cours, réessayez.");
      return;
    }
    lock.current = true;
    try {
      await save(next);
      set(next);
      if (reorder) deck.reset(next);
      if (msg) tell(msg);
      after?.();
    } catch (e) {
      fail(
        "Enregistrement impossible. Vérifiez l’espace disponible. " + String(e),
      );
    } finally {
      lock.current = false;
    }
  }
  function update(entry: Entry, msg = "", after?: () => void) {
    commit(
      { ...lib, cards: cards.map((e) => (e.id === entry.id ? entry : e)) },
      msg,
      after,
    );
  }
  const queue = useRef(false);
  function begin(e: Entry, all = false) {
    queue.current = all;
    testing(e);
    show(false);
  }
  function archive(name: string) {
    if (nav(4)) filter(name);
  }
  function theme() {
    commit({ ...lib, dark: !dark });
  }
  async function share(e: Entry) {
    const { title, content, author, source, url, reference } = e.card;
    const text = [
      title,
      content,
      e.card.question,
      e.card.choices?.join(" / "),
      e.card.answer,
      e.card.table?.map((row) => row.join(" | ")).join("\n"),
      describe(e.card),
      e.card.timeline?.map((row) => row.join(" — ")).join("\n"),
      author,
      source,
      url,
      reference,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        tell("Texte copié");
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError")
        window.prompt("Copier le texte", text);
    }
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(lib)], { type: "application/json" }),
    );
    link.download = today + ".memories.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  const dateInputs = (
    <div className="row dates">
      <label>
        Du
        <input
          type="date"
          value={from}
          onChange={(e) => start(e.target.value)}
        />
      </label>
      <label>
        Au
        <input type="date" value={to} onChange={(e) => end(e.target.value)} />
      </label>
    </div>
  );
  const themeButton = (
    <button title={dark ? "Mode clair" : "Mode sombre"} onClick={theme}>
      {dark ? <Sun /> : <Moon />}
      <span>{dark ? "Mode clair" : "Mode sombre"}</span>
    </button>
  );
  const settings = (
    <button
      title="Paramètres"
      className={page === 5 ? "active" : ""}
      onClick={() => nav(5)}
    >
      <Settings />
      <span>Paramètres</span>
    </button>
  );
  const reviewPanel = (
    <section className="daily">
      <div className="row">
        <RotateCcw size={18} /> Révision du jour
      </div>
      <h3>
        {due.length
          ? due.length + " carte" + (due.length > 1 ? "s" : "") + " à réviser"
          : "Tout est à jour"}
      </h3>
      {due.length > 0 && (
        <button className="primary" onClick={() => begin(due[0], true)}>
          Commencer <ArrowRight size={16} />
        </button>
      )}
    </section>
  );
  function renderPosts() {
    const posts = visible.map((e, i) => {
      const c = e.card;
      const slidePage = page === 0 ? deck.pages[i] : undefined;
      const article = (
        <article
          aria-label={slidePage ? c.title : undefined}
          data-entry={slidePage ? e.id : undefined}
          tabIndex={slidePage?.side === 0 ? 0 : undefined}
          onScroll={
            slidePage
              ? (event) =>
                  offsets.current.set(e.id, event.currentTarget.scrollTop)
              : undefined
          }
        >
          <div className="meta row">
            <button onClick={() => archive(c.category)}>
              <SymbolIcon name={c.category} />
              {c.category}
            </button>
            <span>·</span>
            <time dateTime={c.learning_date} title="Date d’apprentissage">
              {(c.history ||
                c.diagram?.period ||
                c.diagram?.nodes.some((n) => n.period) ||
                ["family", "dynasty", "institutions"].includes(
                  c.diagram?.kind || "",
                )) && <small>Appris</small>}
              {c.learning_date === today
                ? "Aujourd’hui"
                : c.learning_date === day(-1)
                  ? "Hier"
                  : fmt(c.learning_date)}
            </time>
            <button
              className="more"
              title="Options"
              onClick={(ev) => {
                ev.stopPropagation();
                more(menu === e.id ? "" : e.id);
              }}
            >
              <Ellipsis />
            </button>
            {menu === e.id && (
              <div className="popup stack">
                <button onClick={() => inspect(e)}>
                  <Expand /> Lire en détail
                </button>
                <button onClick={() => editing(e)}>
                  <Pencil />
                  Modifier
                </button>
                <button
                  onClick={() => {
                    if (confirm("Supprimer cette carte et son historique ?"))
                      commit(
                        {
                          ...lib,
                          cards: cards.filter((x) => x.id !== e.id),
                        },
                        "Carte supprimée",
                      );
                  }}
                >
                  <Trash2 />
                  Supprimer
                </button>
                {e.sample && <small>Carte d’exemple</small>}
              </div>
            )}
          </div>
          {c.history?.kind !== "map" &&
            (c.image || (e.sample && c.category === "Culture")) && (
              <img
                className="cover"
                src={c.image || "/japon.webp"}
                alt={c.title}
              />
            )}
          <div className="body">
            <Body entry={e} preload={!!slidePage} />
            <div className="tags">
              {c.tags.map((t, j) => (
                <button
                  key={j}
                  onClick={() => {
                    nav(4);
                    tagged(t);
                  }}
                >
                  #{t}
                </button>
              ))}
            </div>
          </div>
          <div className="actions row">
            <button
              aria-label="Favori"
              title="Favori"
              aria-pressed={e.fav}
              onClick={() => update({ ...e, fav: !e.fav })}
            >
              <Bookmark fill={e.fav ? "currentColor" : "none"} />
            </button>
            <button title="Partager le texte" onClick={() => share(e)}>
              <Share2 size={19} />
            </button>
            <button onClick={() => begin(e)}>
              <RotateCcw size={16} />
              Réviser
            </button>
          </div>
        </article>
      );
      if (slidePage)
        return (
          <div
            key={slidePage.key + ":" + e.id}
            className="slidePage"
            data-side={slidePage.side}
            inert={slidePage.side !== 0}
            aria-hidden={slidePage.side !== 0 || undefined}
          >
            {article}
          </div>
        );
      return (
        <Fragment key={e.id}>
          {page === 1 &&
            c.learning_date !== visible[i - 1]?.card.learning_date && (
              <h3 className="day">{fmt(c.learning_date, true)}</h3>
            )}
          {article}
        </Fragment>
      );
    });
    if (page !== 0) return posts;
    return (
      <div className="slideViewport" {...slide.events}>
        <div className="slideTrack" ref={slide.track}>
          {posts}
        </div>
      </div>
    );
  }
  return (
    <div className={dark ? "app dark" : "app"} onClick={() => more("")}>
      <div className="layout">
        <header>
          <Logo />
          {themeButton}
          {settings}
        </header>
        <aside>
          <Logo />
          <p>N’oublie rien.</p>
          <nav>
            {sections.slice(0, 5).map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  className={page === i ? "active" : ""}
                  key={name}
                  onClick={() => {
                    if (page !== i) nav(i);
                    else if (i === 0)
                      main.current
                        ?.querySelector('.slidePage[data-side="0"] article')
                        ?.scrollTo({ top: 0, behavior: "smooth" });
                    else scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <footer>
            {themeButton}
            {settings}
          </footer>
        </aside>
        <main ref={main} className={page === 0 ? "reader" : undefined}>
          <div className="row spread head">
            <h1>{page === 0 ? "Mon fil" : sections[page]}</h1>
            {!page && (
              <button title="Personnaliser le fil" onClick={() => nav(5)}>
                <SlidersHorizontal size={20} />
              </button>
            )}
          </div>
          {!page && (
            <div className="tabs">
              {modes.map((m, i) => (
                <button
                  key={m}
                  className={deck.mode === i ? "selected" : ""}
                  onClick={() => {
                    if (deck.mode !== i) deck.change(deck.topic, i);
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
          {!page && (
            <div className="feedTools row">
              <select
                aria-label="Thème du fil"
                value={deck.topic}
                onChange={(e) => deck.change(e.target.value, deck.mode)}
              >
                <option value="">Tous les thèmes</option>
                <optgroup label="Catégories">
                  {[...cats]
                    .sort((a, b) => a.localeCompare(b, "fr"))
                    .map((c) => (
                      <option key={c} value={"c:" + c}>
                        {c}
                      </option>
                    ))}
                </optgroup>
                {tags.length > 0 && (
                  <optgroup label="Mots-clés">
                    {[...tags]
                      .sort((a, b) => a.localeCompare(b, "fr"))
                      .map((t) => (
                        <option key={t} value={"t:" + t}>
                          #{t}
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
              <small aria-live="polite" aria-atomic="true">
                {deck.total ? deck.index + 1 : 0} / {deck.total}
              </small>
              <button
                aria-label="Carte précédente"
                disabled={!deck.hasPrevious}
                onClick={() => slide.navigate(-1)}
              >
                <ChevronLeft size={19} />
              </button>
              <button
                aria-label="Carte suivante"
                disabled={!deck.hasNext}
                onClick={() => slide.navigate(1)}
              >
                <ChevronRight size={19} />
              </button>
            </div>
          )}
          {page === 2 && (
            <Add
              cards={cards}
              submit={(values) => {
                const added = values.map((c) => create(c));
                commit(
                  { ...lib, cards: [...added, ...cards] },
                  added.length + " carte(s) ajoutée(s)",
                  () => {
                    go(0);
                    deck.added({ ...lib, cards: [...added, ...cards] });
                    scrollTo(0, 0);
                  },
                );
              }}
            />
          )}
          {page === 1 && (
            <section className="panel stack">
              {dateInputs}
              <div className="row">
                {["Jour", "7 jours", "Mois", "Tout"].map((x, i) => (
                  <button
                    key={x}
                    onClick={() => {
                      start([today, day(-6), today.slice(0, 8) + "01", ""][i]);
                      end(i === 3 ? "" : today);
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </section>
          )}
          {page === 4 && (
            <section className="panel stack">
              <label className="row">
                <Search />
                <input
                  placeholder="Rechercher…"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="filters">
                {[cats, tags, Object.keys(labels)].map((values, i) => (
                  <select
                    key={i}
                    value={[category, tag, type][i]}
                    onChange={(e) => [filter, tagged, kind][i](e.target.value)}
                  >
                    <option value="">
                      {["Catégories", "Étiquettes", "Formats"][i]}
                    </option>
                    {values.map((x) => (
                      <option key={x} value={x}>
                        {i === 2 ? labels[x as keyof typeof labels] : x}
                      </option>
                    ))}
                  </select>
                ))}
              </div>
              {dateInputs}
              <div className="row spread">
                <button onClick={() => star(!fav)}>
                  <Bookmark fill={fav ? "currentColor" : "none"} /> Favoris
                </button>
                <button onClick={reset}>Effacer les filtres</button>
              </div>
            </section>
          )}
          {page === 3 && (
            <div className="stack">
              {reviewPanel}
              <section className="panel stack">
                {Object.entries({
                  "Cartes enregistrées": cards.length,
                  "À réviser": due.length,
                  "Cartes déjà révisées": reviewed.length,
                  "Catégories explorées": cats.length,
                  "Réponses « Bien retenu »": history.length
                    ? Math.round(
                        (history.filter((h) => h.score === scores[2]).length /
                          history.length) *
                          100,
                      ) + " %"
                    : "—",
                }).map(([s, n]) => (
                  <div key={s} className="row spread">
                    {s}
                    <h2>{n}</h2>
                  </div>
                ))}
                <small>
                  Sur {history.length} réponse(s). La lecture seule ne compte
                  pas.
                </small>
              </section>
              <button className="outline" onClick={() => nav(5)}>
                Sauvegarder mes données
              </button>
              <section className="panel stack">
                <h2>Historique</h2>
                {[...new Set(history.map((h) => h.date))]
                  .sort()
                  .reverse()
                  .map((d) => (
                    <div key={d}>
                      <b>{fmt(d)}</b>
                      {scores.map((s) => (
                        <p key={s}>
                          {s} ·{" "}
                          {
                            history.filter((h) => h.date === d && h.score === s)
                              .length
                          }
                        </p>
                      ))}
                    </div>
                  ))}
              </section>
            </div>
          )}
          <Updates
            settings={page === 5}
            blocked={page === 2 || !!detail || !!edit || !!test || !!failure}
            saving={lock}
          />
          {page === 5 && (
            <div className="stack">
              <section className="panel stack">
                <h2>Personnaliser le fil</h2>
                <small>
                  Ces poids favorisent certaines cartes au début du tirage.
                  Chaque carte apparaît une fois par tour. À zéro partout,
                  toutes ont la même chance.
                </small>
                {[
                  "Apprentissages récents",
                  "À réviser",
                  "À redécouvrir",
                  "Favoris",
                ].map((s, i) => (
                  <label key={s}>
                    {s} ·{" "}
                    {Math.round(
                      (100 * weights[i]) /
                        (weights.reduce((a, b) => a + b, 0) || 1),
                    )}{" "}
                    %
                    <input
                      type="range"
                      value={weights[i]}
                      onChange={(e) => {
                        const w = weights.slice() as Library["weights"];
                        w[i] = +e.target.value;
                        commit({ ...lib, weights: w }, "", undefined, true);
                      }}
                    />
                  </label>
                ))}
                <button
                  onClick={() =>
                    commit(
                      { ...lib, weights: [30, 40, 20, 10] },
                      "Préférences réinitialisées",
                      undefined,
                      true,
                    )
                  }
                >
                  Réinitialiser
                </button>
              </section>
              <section className="panel stack">
                <h2>Mes données</h2>
                <p>
                  Vos cartes restent dans ce navigateur. Effacer ses données
                  peut tout supprimer. Téléchargez régulièrement une sauvegarde
                  et gardez-la en lieu sûr.
                </p>
                <button className="primary" onClick={download}>
                  Exporter ma sauvegarde
                </button>
                <label className="file">
                  Restaurer une sauvegarde
                  <input
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      try {
                        const restored = validate(
                          backup,
                          JSON.parse(await f.text()),
                        );
                        await checkImages(restored.cards.map((e) => e.card));
                        if (
                          confirm(
                            "Remplacer toutes les cartes et préférences par cette sauvegarde de " +
                              restored.cards.length +
                              " carte(s) ?",
                          )
                        )
                          commit(
                            restored,
                            "Sauvegarde restaurée",
                            undefined,
                            true,
                          );
                      } catch (err) {
                        fail("Sauvegarde invalide. " + String(err));
                      }
                    }}
                  />
                </label>
                {cards.some((e) => e.sample) && (
                  <button
                    onClick={() => {
                      if (
                        confirm("Supprimer les exemples et leurs révisions ?")
                      )
                        commit(
                          { ...lib, cards: cards.filter((e) => !e.sample) },
                          "Exemples supprimés",
                          undefined,
                          true,
                        );
                    }}
                  >
                    Supprimer les cartes d’exemple
                  </button>
                )}
              </section>
            </div>
          )}
          {[0, 1, 4].includes(page) &&
            (!visible.length ? (
              <section className="panel stack">
                <h2>Aucune carte ici</h2>
                {!page && (deck.topic || deck.mode !== 0) && (
                  <button onClick={() => deck.change("", 0)}>
                    Voir toutes les cartes
                  </button>
                )}
                <button onClick={() => nav(2)}>Ajouter une carte</button>
              </section>
            ) : (
              renderPosts()
            ))}
        </main>
        <section className="rail">
          <div className="row calendar">
            <CalendarDays size={18} />
            {fmt(today, true)}
          </div>
          {page !== 3 && reviewPanel}
          <section className="panel topics">
            <div className="row spread">
              <h3>Catégories</h3>
              <button title="Toutes les catégories" onClick={() => nav(4)}>
                <ArrowRight size={18} />
              </button>
            </div>
            {cats.slice(0, 7).map((c) => (
              <button key={c} onClick={() => archive(c)}>
                <SymbolIcon name={c} />
                {c}
                <small>
                  {cards.filter((e) => e.card.category === c).length}
                </small>
              </button>
            ))}
            <button
              onClick={() => {
                if (nav(4)) star(true);
              }}
            >
              <Bookmark size={18} />
              Mes favoris
              <ChevronRight size={16} />
            </button>
          </section>
          <button className="privacy" onClick={() => nav(5)}>
            Stockage local · Sauvegarder
          </button>
          {cards.some((e) => e.sample) && (
            <button className="privacy" onClick={() => nav(5)}>
              Gérer les exemples
            </button>
          )}
        </section>
      </div>
      {detail && (
        <Dialog close={() => inspect(undefined)}>
          <div className="stack">
            {detail.card.history?.kind !== "map" && detail.card.image && (
              <img src={detail.card.image} alt={detail.card.title} />
            )}
            <Body entry={detail} />
          </div>
        </Dialog>
      )}
      {edit && (
        <Dialog close={() => editing(undefined)}>
          <Editor
            value={edit.card}
            submit={(card) =>
              update(
                {
                  ...edit,
                  card,
                  due:
                    !edit.history.length &&
                    card.learning_date !== edit.card.learning_date
                      ? create(card).due
                      : edit.due,
                  sample: false,
                },
                "Carte modifiée",
                () => editing(undefined),
              )
            }
            cancel={() => editing(undefined)}
          />
        </Dialog>
      )}
      {test && (
        <Dialog close={() => testing(undefined)}>
          <div className="stack">
            <small>Révision · {test.card.category}</small>
            <h2>{test.card.question || test.card.title}</h2>
            {!reveal ? (
              <>
                <p>Que retenez-vous ?</p>
                {test.card.choices?.map((x) => (
                  <button
                    key={x}
                    className="outline"
                    onClick={() => show(true)}
                  >
                    {x}
                  </button>
                ))}
                <button className="primary" onClick={() => show(true)}>
                  Afficher la réponse
                </button>
              </>
            ) : (
              <>
                {test.card.image &&
                  (test.card.history?.kind !== "map" || test.card.answer) && (
                    <img src={test.card.image} alt="" />
                  )}
                {test.card.answer ? (
                  <>
                    <PublicationMarkdown text={test.card.answer} />
                    {test.card.content !== test.card.answer && (
                      <PublicationMarkdown
                        text={test.card.content}
                        quotation={test.card.type === "quote"}
                      />
                    )}
                  </>
                ) : (
                  <Body entry={test} />
                )}
                {scores.map((s) => (
                  <button
                    className="outline"
                    key={s}
                    onClick={() => {
                      const updated = review(test, s);
                      update(
                        updated,
                        "Prochaine révision le " + fmt(updated.due),
                        () => {
                          const next = due.find((e) => e.id !== test.id);
                          if (next && queue.current) begin(next, true);
                          else testing(undefined);
                        },
                      );
                    }}
                  >
                    {s}
                  </button>
                ))}
              </>
            )}
          </div>
        </Dialog>
      )}
      {failure && (
        <Dialog close={() => fail("")}>
          <p role="alert">{failure}</p>
        </Dialog>
      )}
      {notice && <div role="status">{notice}</div>}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
load()
  .then((data) => root.render(<App data={data} />))
  .catch(() =>
    root.render(
      <p>
        Stockage inaccessible. Autorisez les données locales puis rechargez. Ne
        supprimez pas vos données.
      </p>,
    ),
  );
