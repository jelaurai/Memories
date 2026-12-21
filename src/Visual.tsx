import { historyText, span } from "./history-model";
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Expand, X } from "lucide-react";
import type { Card } from "./model";
const Plot = lazy(() => import("./Plot"));
const DiagramView = lazy(() => import("./Diagram"));
const HistoryView = lazy(() => import("./HistoryView"));
type Source = Pick<
  Card,
  "history" | "image" | "source" | "url" | "chart" | "diagram" | "title"
>;

export function describe(c: Source) {
  if (c.history) return historyText(c.history);
  const v = c.chart,
    d = c.diagram;
  if (d) {
    const names = new Map(
      d.nodes.map((n) => [
        n.id,
        n.label + (n.period ? " · " + span(n.period) : ""),
      ]),
    );
    return (
      (d.period ? span(d.period) + "\n" : "") +
      d.edges
        .map((e) =>
          [names.get(e.from), e.label, names.get(e.to)]
            .filter(Boolean)
            .join(" → "),
        )
        .join("\n")
    );
  }
  if (!v) return "";
  if (Array.isArray(v)) return v.map((r) => r.join(" · ")).join("\n");
  const unit = v.unit ? " " + v.unit : "";
  if (v.kind === "scatter")
    return v.series
      .map(
        (s) =>
          s.name +
          "\n" +
          s.values.map(([x, y]) => x + " → " + y + unit).join("\n"),
      )
      .join("\n");
  return v.labels
    .map(
      (name, i) =>
        name +
        " — " +
        v.series.map((s) => s.name + " : " + s.values[i] + unit).join(" · "),
    )
    .join("\n");
}
class RenderGuard extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p>Affichage indisponible. Ouvrez les données ci-dessous.</p>
    ) : (
      this.props.children
    );
  }
}
function Legacy({ rows }: { rows: [string, number][] }) {
  const max = rows.reduce((m, r) => Math.max(m, r[1]), 1);
  return rows.map(([label, value], i) => (
    <div key={i}>
      {label} · {value}
      <div className="bar" style={{ width: (value / max) * 100 + "%" }} />
    </div>
  ));
}
export function Visual({
  card,
  preload = false,
}: {
  card: Source;
  preload?: boolean;
}) {
  const content = useRef<HTMLDivElement>(null),
    lastHeight = useRef(245);
  const ref = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false),
    [open, setOpen] = useState(false);
  const { chart, diagram } = card;
  const legacy = Array.isArray(chart);
  const v = legacy ? undefined : chart;
  const meta = card.history || diagram || v;
  useEffect(() => {
    if (!ref.current || !meta || preload) return;
    // Reserve the last measured height when releasing off-screen canvases.
    const watch = new IntersectionObserver(
      ([item]) => {
        if (!item.isIntersecting && content.current?.offsetHeight)
          lastHeight.current = content.current.offsetHeight;
        setVisible(item.isIntersecting);
      },
      { rootMargin: "450px" },
    );
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [meta, preload]);
  if (!chart && !diagram && !card.history) return null;
  const draw = (large: boolean) => (
    <RenderGuard key={meta?.kind}>
      <Suspense fallback={<small>Chargement…</small>}>
        {card.history ? (
          <HistoryView v={card.history} card={card} large={large} />
        ) : legacy ? (
          <Legacy rows={chart} />
        ) : diagram ? (
          <>
            {diagram.period && (
              <strong className="graphPeriod">{span(diagram.period)}</strong>
            )}
            <DiagramView d={diagram} large={large} />
          </>
        ) : v ? (
          <Plot v={v} large={large} />
        ) : null}
      </Suspense>
    </RenderGuard>
  );
  return (
    <figure ref={ref} className="visual" data-kind={meta?.kind || "legacy"}>
      {meta?.title && <figcaption>{meta.title}</figcaption>}
      <div className="visualContent" ref={content}>
        {preload || visible || legacy ? (
          draw(false)
        ) : (
          <div style={{ height: lastHeight.current }} />
        )}
      </div>
      <div className="visualTools">
        <details>
          <summary>{diagram ? "Relations" : "Données"}</summary>
          <div>{describe(card)}</div>
        </details>
        <button
          onClick={() => {
            setOpen(true);
            dialog.current?.showModal();
          }}
        >
          <Expand size={16} /> Agrandir
        </button>
      </div>
      <dialog
        className="zoom"
        ref={dialog}
        aria-label={meta?.title || card.title}
        onClose={() => setOpen(false)}
      >
        <button
          className="close"
          aria-label="Fermer le visuel"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {open && (
          <>
            <h2>{meta?.title || card.title}</h2>
            {draw(true)}
          </>
        )}
      </dialog>
    </figure>
  );
}
