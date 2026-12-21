import { useEffect, useMemo, useRef, useState } from "react";
import { feed, type Library } from "./model";

const recentKey = "memories.recent";
function recentIds(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(recentKey) ?? "[]");
    if (Array.isArray(stored))
      return stored.filter((id) => typeof id === "string").slice(-50);
  } catch {
    /* Private browsing can disable storage. */
  }
  return [];
}

const positionKey = "memories.feed";
type Position = {
  order: string[];
  cursor: number;
  roundStart: number;
  topic: string;
  mode: number;
};
function readPosition(): Position | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(positionKey) ?? "null");
    if (
      value &&
      Array.isArray(value.order) &&
      value.order.every((id: unknown) => typeof id === "string") &&
      Number.isSafeInteger(value.cursor) &&
      value.cursor >= 0 &&
      Number.isSafeInteger(value.roundStart) &&
      value.roundStart >= 0 &&
      typeof value.topic === "string" &&
      [0, 1, 2].includes(value.mode)
    )
      return value;
  } catch {
    /* Optional session state. */
  }
}

export function useFeed(lib: Library, today: string, active: boolean) {
  const [saved] = useState(readPosition);
  const [selected, choose] = useState(saved?.topic ?? "");
  const topic = lib.cards.some(
    ({ card }) =>
      selected === "c:" + card.category ||
      card.tags.some((t) => selected === "t:" + t),
  )
    ? selected
    : "";
  const [mode, setMode] = useState(saved?.mode ?? 0);
  const recent = useRef<string[] | null>(null);
  if (!recent.current) recent.current = recentIds();
  const shuffled = (data: Library) =>
    feed(data.cards, data.weights).map((e) => e.id);
  function freshOrder() {
    const ids = shuffled(lib);
    const rank = new Map(recent.current!.map((id, i) => [id, i]));
    return ids.sort((a, b) => (rank.get(a) ?? -1) - (rank.get(b) ?? -1));
  }
  const [{ order, cursor, roundStart }, setPosition] = useState(() => {
    const ids = freshOrder();
    if (!saved || !saved.order.some((id) => ids.includes(id)))
      return { order: ids, cursor: 0, roundStart: 0 };
    const known = new Set(saved.order);
    return {
      order: [...saved.order, ...ids.filter((id) => !known.has(id))],
      cursor: Math.min(saved.cursor, saved.order.length - 1),
      roundStart: Math.min(saved.roundStart, saved.order.length - 1),
    };
  });
  const entries = new Map(lib.cards.map((e) => [e.id, e]));
  const matches = (id: string) => {
    const c = entries.get(id)?.card;
    return (
      !!c &&
      (!topic ||
        topic === "c:" + c.category ||
        c.tags.some((t) => topic === "t:" + t)) &&
      (mode === 0 ||
        (mode === 1 ? c.learning_date === today : c.learning_date < today))
    );
  };
  const slots = order.flatMap((id, key) => (matches(id) ? [{ id, key }] : []));
  const firstAvailable = slots.findIndex((slot) => slot.key >= cursor);
  const index =
    firstAvailable < 0 ? Math.max(0, slots.length - 1) : firstAvailable;
  const current = slots[index];
  const id = current?.id;
  const upcoming = useMemo(() => {
    if (index !== slots.length - 1) return [];
    const round = slots.filter((slot) => slot.key >= roundStart);
    if (round.length < 2) return [];
    // Keep the end of the previous round away from the start of the next.
    const tail = new Set(
      round
        .slice(-Math.max(1, Math.floor(round.length / 3)))
        .map((slot) => slot.id),
    );
    const fresh = shuffled(lib).filter(matches);
    return fresh
      .filter((id) => !tail.has(id))
      .concat(fresh.filter((id) => tail.has(id)));
  }, [order, cursor, topic, mode, today, lib.cards, lib.weights]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        positionKey,
        JSON.stringify({
          order,
          cursor: current?.key ?? cursor,
          roundStart,
          topic,
          mode,
        }),
      );
    } catch {
      /* Session storage is optional. */
    }
  }, [order, current?.key, cursor, roundStart, topic, mode]);
  useEffect(() => {
    if (!active || !id) return;
    const limit = Math.min(50, Math.max(1, Math.floor(lib.cards.length / 3)));
    recent.current = [
      ...recent.current!.filter((x) => x !== id && entries.has(x)),
      id,
    ].slice(-limit);
    try {
      localStorage.setItem(recentKey, JSON.stringify(recent.current));
    } catch {
      /* Optional hint only. */
    }
  }, [active, id, lib.cards]);
  function start(order: string[]) {
    setPosition({ order, cursor: 0, roundStart: 0 });
  }
  function change(nextTopic: string, nextMode: number) {
    choose(nextTopic);
    setMode(nextMode);
    start(freshOrder());
  }
  const previous = slots[index - 1];
  const next =
    slots[index + 1] ??
    (upcoming.length ? { id: upcoming[0], key: order.length } : undefined);
  function move(direction: number) {
    const target = direction < 0 ? previous : next;
    if (!target) return;
    if (target.key === order.length) {
      setPosition({
        order: [...order, ...upcoming],
        cursor: target.key,
        roundStart: target.key,
      });
    } else {
      setPosition({ order, cursor: target.key, roundStart });
    }
  }
  function reset(next: Library) {
    if (next.cards !== lib.cards) {
      choose("");
      setMode(0);
    }
    start(shuffled(next));
  }
  function added(next: Library) {
    const first = next.cards[0];
    setMode(0);
    start([first.id, ...shuffled(next).filter((x) => x !== first.id)]);
  }
  const pages = [previous, current, next].flatMap((slot, i) =>
    slot ? [{ side: i - 1, key: slot.key, entry: entries.get(slot.id)! }] : [],
  );
  return {
    pages,
    current: current?.key,
    hasPrevious: !!previous,
    hasNext: !!next,
    index,
    total: slots.length,
    mode,
    topic,
    change,
    move,
    reset,
    added,
  };
}
