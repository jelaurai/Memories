import { useEffect, useRef, useState } from "react";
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

export function useFeed(lib: Library, today: string, active: boolean) {
  const [selected, choose] = useState("");
  const topic = lib.cards.some(
    ({ card }) =>
      selected === "c:" + card.category ||
      card.tags.some((t) => selected === "t:" + t),
  )
    ? selected
    : "";
  const [mode, setMode] = useState(0);
  const recent = useRef<string[] | null>(null);
  if (!recent.current) recent.current = recentIds();
  const shuffled = (data: Library) =>
    feed(data.cards, data.weights).map((e) => e.id);
  function freshOrder() {
    const ids = shuffled(lib);
    const rank = new Map(recent.current!.map((id, i) => [id, i]));
    return ids.sort((a, b) => (rank.get(a) ?? -1) - (rank.get(b) ?? -1));
  }
  const [order, setOrder] = useState(freshOrder);
  const [current, focus] = useState("");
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
  const ids = order.filter(matches);
  const index = Math.max(0, ids.indexOf(current));
  const id = ids[index];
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
  function change(nextTopic: string, nextMode: number) {
    choose(nextTopic);
    setMode(nextMode);
    focus("");
    setOrder(freshOrder());
  }
  function move(direction: number) {
    if (ids.length < 2) return;
    const next = ids[index + direction];
    if (next) focus(next);
    else if (direction > 0) {
      const fresh = shuffled(lib);
      // Separate the last cards of one round from the beginning of the next.
      const tail = new Set(ids.slice(-Math.max(1, Math.floor(ids.length / 3))));
      const nextOrder = fresh
        .filter((x) => !tail.has(x))
        .concat(fresh.filter((x) => tail.has(x)));
      setOrder(nextOrder);
      focus("");
    }
  }
  function reset(next: Library) {
    if (next.cards !== lib.cards) {
      choose("");
      setMode(0);
    }
    focus("");
    setOrder(shuffled(next));
  }
  function added(next: Library) {
    const first = next.cards[0];
    setMode(0);
    setOrder([first.id, ...shuffled(next).filter((x) => x !== first.id)]);
    focus("");
  }
  return {
    entry: entries.get(id),
    index,
    total: ids.length,
    mode,
    topic,
    change,
    move,
    reset,
    added,
  };
}

// A gesture starting inside long content scrolls it normally. Only a new
// gesture starting at the boundary can turn the page.
export function usePaging(active: boolean, move: (direction: number) => void) {
  const main = useRef<HTMLElement>(null);
  const latest = useRef(move);
  useEffect(() => {
    latest.current = move;
  });
  useEffect(() => {
    const root = main.current;
    if (!root || !active) return;
    const article = () => root.querySelector("article");
    const blocked = () => !!document.querySelector("dialog[open],.popup");
    const edges = () => {
      const el = article();
      return {
        top: !!el && el.scrollTop <= 1,
        bottom: !!el && el.scrollTop + el.clientHeight >= el.scrollHeight - 1,
      };
    };
    let start:
      { x: number; y: number; top: boolean; bottom: boolean } | undefined;
    const touch = (e: TouchEvent) => {
      const t = e.touches[0];
      start =
        e.touches.length === 1 && !blocked()
          ? { x: t.clientX, y: t.clientY, ...edges() }
          : undefined;
    };
    const end = (e: TouchEvent) => {
      if (!start || blocked()) return;
      const t = e.changedTouches[0],
        dy = start.y - t.clientY;
      if (
        Math.abs(dy) > Math.max(45, Math.abs(start.x - t.clientX) * 1.3) &&
        (dy > 0 ? start.bottom : start.top)
      )
        latest.current(Math.sign(dy));
      start = undefined;
    };
    let last = -Infinity,
      delta = 0,
      turned = false,
      edge = edges();
    const wheel = (e: WheelEvent) => {
      if (blocked() || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX))
        return;
      if (e.timeStamp - last > 190) {
        delta = 0;
        turned = false;
        edge = edges();
      }
      last = e.timeStamp;
      if (turned) {
        e.preventDefault();
        return;
      }
      if (e.deltaY > 0 ? !edge.bottom : !edge.top) return;
      e.preventDefault();
      delta += e.deltaY * (e.deltaMode === 0 ? 1 : 16);
      if (Math.abs(delta) >= 35) {
        turned = true;
        latest.current(Math.sign(delta));
      }
    };
    const keyboard = (e: KeyboardEvent) => {
      if (
        blocked() ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as Element).closest("select,input,textarea")
      )
        return;
      const dir = ["ArrowDown", "PageDown"].includes(e.key)
        ? 1
        : ["ArrowUp", "PageUp"].includes(e.key)
          ? -1
          : 0;
      if (!dir) return;
      e.preventDefault();
      if (dir === 1 ? edges().bottom : edges().top) {
        if (!e.repeat) latest.current(dir);
      } else article()?.scrollBy(0, dir * root.clientHeight * 0.55);
    };
    root.addEventListener("touchstart", touch, { passive: true });
    root.addEventListener("touchend", end);
    root.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", keyboard);
    return () => {
      root.removeEventListener("touchstart", touch);
      root.removeEventListener("touchend", end);
      root.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keyboard);
    };
  }, [active]);
  return main;
}
