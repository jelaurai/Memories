import { span } from "./history-model";
import { Graph, layout, type Point } from "@dagrejs/dagre";
import { useId, useMemo } from "react";
import type { Diagram } from "./visual-model";

function wrap(label: string, limit: number) {
  const lines: string[] = [];
  for (const word of label.split(/\s+/)) {
    let rest = Array.from(word);
    const last = lines.length - 1;
    if (last >= 0 && lines[last].length + word.length < limit)
      lines[last] += " " + word;
    else while (rest.length) lines.push(rest.splice(0, limit).join(""));
  }
  return lines;
}
function position(d: Diagram) {
  const g = new Graph<
    {
      width?: number;
      height?: number;
      rankdir: string;
      nodesep: number;
      ranksep: number;
      marginx: number;
      marginy: number;
    },
    { width: number; height: number; x?: number; y?: number; lines: string[] },
    {
      lines: string[];
      height: number;
      width: number;
      labelpos: "c";
      points?: Point[];
      x?: number;
      y?: number;
    }
  >();
  g.setGraph({
    rankdir: "TB",
    nodesep: 18,
    ranksep: 36,
    marginx: 10,
    marginy: 10,
  });
  for (const n of d.nodes) {
    const lines = wrap(n.label, 17);
    if (n.period) lines.push(...wrap(span(n.period), 17));
    g.setNode("n:" + n.id, {
      width: 155,
      height: Math.max(46, lines.length * 19 + 20),
      lines,
    });
  }
  for (const e of d.edges) {
    const lines = e.label ? wrap(e.label, 16) : [];
    g.setEdge("n:" + e.from, "n:" + e.to, {
      width: lines.length ? 130 : 0,
      height: lines.length ? lines.length * 16 + 8 : 0,
      labelpos: "c",
      lines,
    });
  }
  return layout(g);
}
export default function DiagramView({
  d,
  large,
}: {
  d: Diagram;
  large: boolean;
}) {
  const marker = useId();
  const g = useMemo(() => position(d), [d]);
  const { width = 1, height = 1 } = g.graph();
  const scale = large ? 1.4 : Math.min(1.2, 480 / height);
  return (
    <div className="diagramFrame" tabIndex={large ? 0 : undefined}>
      <svg
        role="img"
        aria-label={d.title || "Diagramme, relations détaillées ci-dessous"}
        viewBox={"0 0 " + width + " " + height}
        style={{
          width: width * scale,
          maxWidth: large ? "none" : "100%",
          height: "auto",
        }}
      >
        <defs>
          <marker
            id={marker}
            markerWidth="7"
            markerHeight="7"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0 0L6 3L0 6Z" fill="var(--accent)" />
          </marker>
        </defs>
        {g.edges().map((edge, i) => {
          const e = g.edge(edge);
          return (
            <g key={i}>
              <polyline
                points={e.points!.map((p) => p.x + "," + p.y).join(" ")}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={1.6}
                markerEnd={"url(#" + marker + ")"}
              />
              {!!e.lines.length && (
                <g transform={"translate(" + e.x + " " + e.y + ")"}>
                  <rect
                    x={-e.width / 2}
                    y={-e.height / 2}
                    width={e.width}
                    height={e.height}
                    rx={8}
                    fill="var(--card)"
                  />
                  {e.lines.map((line, j) => (
                    <text
                      key={j}
                      fill="var(--accent)"
                      textAnchor="middle"
                      fontSize="12"
                      y={(j - (e.lines.length - 1) / 2) * 16 + 4}
                    >
                      {line}
                    </text>
                  ))}
                </g>
              )}
            </g>
          );
        })}
        {g.nodes().map((id, i) => {
          const n = g.node(id);
          const highlight =
            d.kind === "cause"
              ? !g.outEdges(id)?.length
              : !g.inEdges(id)?.length;
          return (
            <g key={i} transform={"translate(" + n.x + " " + n.y + ")"}>
              <rect
                x={-n.width / 2}
                y={-n.height / 2}
                width={n.width}
                height={n.height}
                rx={d.kind === "concept" ? 22 : 11}
                fill={highlight ? "var(--accent)" : "var(--soft)"}
                stroke="var(--accent)"
                strokeWidth={1}
              />
              {n.lines.map((line, j) => (
                <text
                  key={j}
                  y={(j - (n.lines.length - 1) / 2) * 19 + 5}
                  fontSize={14}
                  fontWeight={600}
                  textAnchor="middle"
                  fill={highlight ? "var(--card)" : "var(--ink)"}
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
