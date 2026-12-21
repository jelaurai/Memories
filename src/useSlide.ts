import {
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type KeyboardEvent,
} from "react";

const interactive =
  "dialog, .popup, .table, .diagramFrame, .comparison, input, select, textarea, [contenteditable]";
const translate = (x: number) => `translate3d(${x}px, 0, 0)`;

type Drag = {
  pointer: number;
  x: number;
  y: number;
  width: number;
  axis?: "horizontal" | "vertical";
  latestX: number;
  time: number;
  velocity: number;
};

export function useSlide(
  pageKey: string,
  previous: boolean,
  next: boolean,
  move: (direction: number) => void,
) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const offset = useRef(0);
  const animation = useRef<Animation | null>(null);
  const suppressClick = useRef(false);
  const restoreFocus = useRef(false);

  useLayoutEffect(() => {
    const element = track.current;
    offset.current = 0;
    if (element) {
      element.style.transform = "";
      if (restoreFocus.current) {
        element
          .querySelector<HTMLElement>('.slidePage[data-side="0"] article')
          ?.focus({ preventScroll: true });
      }
    }
    restoreFocus.current = false;
    return () => {
      drag.current = null;
      animation.current?.cancel();
      animation.current = null;
    };
  }, [pageKey]);

  const available = (direction: number) => (direction < 0 ? previous : next);
  const blocked = () => !!document.querySelector("dialog[open], .popup");

  function settle(direction: number) {
    const element = track.current;
    if (!element || animation.current) return;
    const finish = () => {
      if (direction) {
        restoreFocus.current = element.contains(document.activeElement);
        move(direction);
      } else element.style.transform = "";
      offset.current = 0;
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    const target = -direction * element.clientWidth;
    const slide = element.animate(
      [
        { transform: translate(offset.current) },
        { transform: translate(target) },
      ],
      {
        duration: direction ? 240 : 180,
        easing: "cubic-bezier(.22,.61,.36,1)",
        fill: "forwards",
      },
    );
    animation.current = slide;
    slide.onfinish = () => {
      finish();
      if (!direction) {
        slide.cancel();
        animation.current = null;
      }
    };
  }

  function navigate(direction: number) {
    if (!blocked() && !drag.current && available(direction)) settle(direction);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) {
      if (drag.current) cancel();
      return;
    }
    suppressClick.current = false;
    if (
      event.pointerType === "mouse" ||
      blocked() ||
      animation.current ||
      (event.target as Element).closest(interactive) ||
      event.clientX < 20
    )
      return;
    drag.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width: event.currentTarget.clientWidth,
      latestX: event.clientX,
      time: event.timeStamp,
      velocity: 0,
    };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    const element = track.current;
    if (
      !start ||
      !element ||
      start.pointer !== event.pointerId ||
      start.axis === "vertical"
    )
      return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.axis) {
      if (Math.abs(dx) >= 10 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        start.axis = "horizontal";
        suppressClick.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      } else {
        if (Math.abs(dy) >= 10 && Math.abs(dy) >= Math.abs(dx))
          start.axis = "vertical";
        return;
      }
    }
    const elapsed = event.timeStamp - start.time;
    if (elapsed > 0) start.velocity = (event.clientX - start.latestX) / elapsed;
    start.latestX = event.clientX;
    start.time = event.timeStamp;
    const width = start.width;
    offset.current = available(-Math.sign(dx))
      ? Math.max(-width, Math.min(width, dx))
      : Math.max(-28, Math.min(28, dx * 0.18));
    element.style.transform = translate(offset.current);
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointer !== event.pointerId) return;
    drag.current = null;
    if (start.axis !== "horizontal") return;
    const dx = event.clientX - start.x;
    const direction = -Math.sign(dx);
    const flick =
      Math.abs(dx) > 32 &&
      event.timeStamp - start.time < 90 &&
      Math.sign(start.velocity) === Math.sign(dx) &&
      Math.abs(start.velocity) > 0.55;
    settle(
      direction &&
        available(direction) &&
        (Math.abs(dx) > start.width * 0.24 || flick)
        ? direction
        : 0,
    );
  }

  function cancel() {
    const horizontal = drag.current?.axis === "horizontal";
    drag.current = null;
    if (horizontal) settle(0);
  }

  function keyDown(event: KeyboardEvent) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      (event.target as Element).closest(interactive)
    )
      return;
    const direction =
      event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (direction && available(direction) && !blocked()) {
      event.preventDefault();
      navigate(direction);
    }
  }

  return {
    track,
    navigate,
    events: {
      onPointerDown: pointerDown,
      onPointerMove: pointerMove,
      onPointerUp: pointerUp,
      onPointerCancel: cancel,
      onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
        if (
          event.target === event.currentTarget &&
          drag.current?.pointer === event.pointerId
        )
          cancel();
      },
      onKeyDown: keyDown,
      onClickCapture(event: React.MouseEvent) {
        if (!suppressClick.current || event.detail === 0) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick.current = false;
      },
    },
  };
}
