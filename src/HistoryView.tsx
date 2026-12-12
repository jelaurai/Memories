import { useState } from "react";
import {
  formatYear,
  ordinal,
  sorted,
  span,
  type HistoryVisual,
  type HistoricalEvent,
} from "./history-model";
import type { Card } from "./model";

function Chronology({ events }: { events: HistoricalEvent[] }) {
  return (
    <ol className="chronology">
      {sorted(events).map((event, i) => (
        <li key={i}>
          <strong>{span(event.period)}</strong>
          <b>{event.label}</b>
          {event.detail && <p>{event.detail}</p>}
        </li>
      ))}
    </ol>
  );
}

function Parallel({
  tracks,
}: {
  tracks: Extract<HistoryVisual, { kind: "parallel" }>["tracks"];
}) {
  const dates = tracks.flatMap((t) =>
    t.events.flatMap((e) => [e.period.start, e.period.end || e.period.start]),
  );
  const min = dates.reduce((a, b) => (ordinal(a) < ordinal(b) ? a : b));
  const max = dates.reduce((a, b) => (ordinal(a) > ordinal(b) ? a : b));
  const origin = ordinal(min);
  const length = ordinal(max) - origin + 1;
  const change =
    origin <= 0 && ordinal(max) >= 1 ? (1 - origin) / length : null;
  return (
    <div className="parallel">
      <div className="timeScale">
        <span>{formatYear(min)}</span>
        <span>{formatYear(max)}</span>
      </div>
      {tracks.map((t) => (
        <section key={t.name}>
          <h3>{t.name}</h3>
          {sorted(t.events).map(({ label, detail, period }, index) => {
            const start = ordinal(period.start);
            const end = ordinal(period.end || period.start);
            return (
              <div className="timeEvent" key={index}>
                <div className="timeTrack" aria-hidden="true">
                  <div
                    className="timeSegment"
                    style={{
                      left: (100 * (start - origin)) / length + "%",
                      width: (100 * (end - start + 1)) / length + "%",
                    }}
                  />
                  {change !== null && (
                    <i style={{ left: 100 * change + "%" }} />
                  )}
                </div>
                <b>{label}</b>
                <small>{span(period)}</small>
                {detail && <p>{detail}</p>}
              </div>
            );
          })}
        </section>
      ))}
      {change !== null && (
        <small>
          Le trait vertical marque le passage de 1 av. J.-C. à 1 apr. J.-C.
        </small>
      )}
    </div>
  );
}
export default function HistoryView({
  v,
  card,
  large,
}: {
  v: HistoryVisual;
  card: Pick<Card, "source" | "url" | "image">;
  large: boolean;
}) {
  const [zoom, setZoom] = useState(false);
  if (v.kind === "parallel") return <Parallel tracks={v.tracks} />;
  if (v.kind === "comparison")
    return (
      <div className="comparison">
        {v.rows.map((row, i) => (
          <section key={i}>
            <h3>{row.aspect}</h3>
            <div className="subjects">
              {v.subjects.map((subject, j) => (
                <div key={subject.name}>
                  <b>{subject.name}</b>
                  {subject.period && <small>{span(subject.period)}</small>}
                  <p>{row.values[j]}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  if (v.kind === "map")
    return (
      <div className="historyMap">
        <strong>{span(v.period)}</strong>
        {card.image && (
          <div className="mapFrame" tabIndex={large ? 0 : undefined}>
            <img
              className={large && zoom ? "mapZoom" : ""}
              src={card.image}
              alt={v.caption}
            />
          </div>
        )}
        {large && card.image && (
          <button onClick={() => setZoom(!zoom)}>
            {zoom ? "Ajuster la carte" : "Zoom × 2"}
          </button>
        )}
        <p>{v.caption}</p>
        {card.source && (
          <small>
            Source · {card.source}{" "}
            {card.url && (
              <a href={card.url} target="_blank" rel="noreferrer">
                Consulter ↗
              </a>
            )}
          </small>
        )}
        {(!card.image || !card.source) && (
          <p className="warn">
            Sélectionnez Modifier pour joindre l’image et renseigner sa source.
          </p>
        )}
      </div>
    );
  return <Chronology events={v.events} />;
}
