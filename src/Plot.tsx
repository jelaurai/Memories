import { useEffect, useRef, useState } from "react";
import Chart from "chart.js/auto";
import type { ChartConfiguration, ChartDataset, PointStyle } from "chart.js";
import type { Advanced } from "./visual-model";

const colors = [
  [
    "#146650",
    "#375cb0",
    "#b54d18",
    "#8347a2",
    "#a23359",
    "#007685",
    "#845d08",
    "#526379",
  ],
  [
    "#7ce0bd",
    "#93b8ff",
    "#ffad79",
    "#d4a6ff",
    "#ff96ba",
    "#66d8ee",
    "#f3d471",
    "#b4c2d6",
  ],
];
const markers: PointStyle[] = [
  "circle",
  "rect",
  "triangle",
  "rectRot",
  "crossRot",
  "star",
  "cross",
  "rectRounded",
];
const short = (s: string) => (s.length > 15 ? s.slice(0, 13) + "…" : s);
function config(v: Advanced, dark: boolean): ChartConfiguration {
  const palette = colors[+dark];
  const ink = dark ? "#dcebe3" : "#354a42",
    grid = dark ? "#3a4a45" : "#e3e9e7";
  const round = v.kind === "pie" || v.kind === "donut",
    horizontal = v.kind === "horizontal",
    stacked = v.kind === "stacked";
  const type = (
    {
      horizontal: "bar",
      bar: "bar",
      stacked: "bar",
      line: "line",
      area: "line",
      pie: "pie",
      donut: "doughnut",
      scatter: "scatter",
      radar: "radar",
    } as const
  )[v.kind];
  const filled = v.kind === "area" || v.kind === "radar";
  const data =
    v.kind === "scatter"
      ? v.series.map((s) => s.values.map(([x, y]) => ({ x, y })))
      : v.series.map((s) => [...s.values]);
  const datasets: ChartDataset[] = v.series.map((s, i) => {
    const color = palette[i];
    return {
      label: s.name,
      data: data[i],
      borderColor: round ? (dark ? "#19241f" : "#fff") : color,
      backgroundColor: round ? palette : filled ? color + "30" : color,
      borderWidth: type === "bar" ? 0 : 2,
      borderRadius: stacked ? 0 : 4,
      fill: filled,
      pointStyle: markers[i],
      pointRadius: s.values.length > 40 ? 2 : 4,
      pointBackgroundColor: color,
      pointHitRadius: 10,
      borderDash: i > 0 && !round && type !== "bar" ? [3 + i, 3] : [],
    };
  });
  const range = (pair?: number[]) =>
    pair ? { min: pair[0], max: pair[1] } : {};
  const axis = (name?: string) => ({
    stacked,
    grid: { color: grid },
    border: { display: false },
    ticks: { color: ink, maxRotation: 35, autoSkip: true },
    title: { display: !!name, text: name || "", color: ink },
  });
  const unit = v.unit ? " " + v.unit : "";
  const scales = () => {
    if (v.kind === "pie" || v.kind === "donut") return {};
    if (v.kind === "radar")
      return {
        r: {
          ...range(v.yRange),
          angleLines: { color: grid },
          grid: { color: grid },
          ticks: { color: ink, showLabelBackdrop: false },
          pointLabels: { color: ink, callback: (s: string) => short(s) },
        },
      };
    const labels = "xLabel" in v ? v.xLabel : undefined;
    const value = {
      ...axis(
        ["yLabel" in v ? v.yLabel : "", v.unit].filter(Boolean).join(" · "),
      ),
      ...range("yRange" in v ? v.yRange : undefined),
      beginAtZero: type === "bar" || filled,
    };
    if (v.kind === "scatter")
      return { x: { ...axis(labels), ...range(v.xRange) }, y: value };
    const category = {
      ...axis(labels),
      grid: { display: false },
      ticks: {
        ...axis().ticks,
        callback: (_: string | number, i: number) => short(v.labels[i] || ""),
      },
    };
    return horizontal ? { x: value, y: category } : { x: category, y: value };
  };
  return {
    type,
    data: {
      labels: v.kind === "scatter" ? undefined : [...v.labels],
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      locale: "fr-CA",
      indexAxis: horizontal ? "y" : "x",
      scales: scales(),
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: v.tooltips !== false,
          callbacks: {
            label: (item) =>
              item.dataset.label + " : " + item.formattedValue + unit,
          },
        },
      },
    },
  };
}
export default function Plot({ v, large }: { v: Advanced; large: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [dark, theme] = useState<boolean>();
  useEffect(() => {
    const app = ref.current!.closest(".app")!;
    const read = () => theme(app.classList.contains("dark"));
    read();
    const watch = new MutationObserver(read);
    watch.observe(app, { attributes: true, attributeFilter: ["class"] });
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (dark === undefined) return;
    const chart = new Chart(ref.current!, config(v, dark));
    return () => chart.destroy();
  }, [v, dark]);
  const round = v.kind === "pie" || v.kind === "donut";
  const legend = round ? v.labels : v.series.map((s) => s.name);
  const height = large
    ? "min(64dvh,650px)"
    : v.kind === "horizontal"
      ? Math.min(410, Math.max(220, v.labels.length * 36))
      : 245;
  return (
    <>
      {(round || v.kind === "radar") && v.unit && (
        <small style={{ textAlign: "center" }}>Unité · {v.unit}</small>
      )}
      <div className="canvasBox" style={{ height }}>
        <canvas
          role="img"
          aria-label={
            v.title || "Graphique, valeurs détaillées disponibles ci-dessous"
          }
          ref={ref}
        />
      </div>
      {v.legend !== false && (
        <div className="plotLegend">
          {legend.map((s, i) => (
            <span key={i}>
              <i style={{ background: colors[dark ? 1 : 0][i] }} />
              {s}
              {round
                ? " · " + v.series[0].values[i] + (v.unit ? " " + v.unit : "")
                : ""}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
