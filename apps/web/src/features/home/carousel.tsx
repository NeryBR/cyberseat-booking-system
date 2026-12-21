"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Headphones,
  Monitor,
  Trophy,
} from "lucide-react";
const cards = [
  ["/players", "Тиммейты", "Найти игроков", "compact.webp", Headphones, 1],
  ["/clubs", "ПК-клубы", "Найти клуб", "station.svg", Monitor, 0],
  ["/tournaments", "Турниры", "К турнирам", "champion.svg", Trophy, 2],
] as const;

export function Carousel() {
  const [active, select] = useState(1);
  const start = useRef([0, 0]),
    swipe = useRef(false);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  useEffect(() => {
    // Some touch browsers suppress the compatibility click immediately after a swipe.
    const link = links.current[active];
    if (!link) return;
    let tap: { x: number; y: number; time: number } | undefined;
    function begin(e: TouchEvent) {
      const point = e.touches[0];
      tap =
        e.touches.length === 1
          ? { x: point.clientX, y: point.clientY, time: e.timeStamp }
          : undefined;
    }
    function cancel() {
      tap = undefined;
    }
    function moved(e: TouchEvent) {
      const point = e.touches[0];
      if (
        !tap ||
        e.touches.length !== 1 ||
        Math.hypot(point.clientX - tap.x, point.clientY - tap.y) > 10
      )
        cancel();
    }
    function end(e: TouchEvent) {
      const point = e.changedTouches[0],
        initial = tap;
      cancel();
      if (
        !initial ||
        !e.cancelable ||
        e.touches.length ||
        e.timeStamp - initial.time > 450 ||
        !matchMedia("(max-width:720px)").matches
      )
        return;
      if (Math.hypot(point.clientX - initial.x, point.clientY - initial.y) > 10)
        return;
      e.preventDefault();
      link?.click();
    }
    link.addEventListener("touchstart", begin, { passive: true });
    link.addEventListener("touchmove", moved, { passive: true });
    link.addEventListener("touchcancel", cancel);
    link.addEventListener("touchend", end, { passive: false });
    return () => {
      link.removeEventListener("touchstart", begin);
      link.removeEventListener("touchmove", moved);
      link.removeEventListener("touchcancel", cancel);
      link.removeEventListener("touchend", end);
    };
  }, [active]);
  function advance(step: number, focus = false) {
    const i = (active + step + cards.length) % cards.length;
    select(i);
    if (focus) links.current[i]?.focus({ preventScroll: true });
  }
  return (
    <section
      className="collection"
      aria-label="Разделы CyberSeat"
      data-active={active}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          advance(e.key === "ArrowRight" ? 1 : -1, true);
        }
      }}
    >
      <div
        className="pack"
        onTouchStart={(e) => {
          start.current = [e.touches[0].clientX, e.touches[0].clientY];
          swipe.current = false;
        }}
        onTouchEnd={(e) => {
          if (!matchMedia("(max-width:720px)").matches) return;
          const point = e.changedTouches[0],
            dx = point.clientX - start.current[0],
            dy = point.clientY - start.current[1];
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
            advance(dx < 0 ? 1 : -1);
            swipe.current = true;
          }
        }}
        onPointerDown={() => {
          swipe.current = false;
        }}
      >
        {cards.map(([url, title, action, src, Icon, idx], i) => {
          const face = i === active;
          const side = (i - active + 3) % 3 === 1 ? "right" : "left";
          return (
            <a
              className={"poster poster-" + idx + " " + (face ? "face" : side)}
              key={url}
              ref={(el) => {
                links.current[i] = el;
              }}
              href={url}
              aria-label={title}
              onFocus={(e) => {
                if (
                  e.currentTarget.matches(":focus-visible") &&
                  matchMedia("(max-width:720px)").matches
                )
                  select(i);
              }}
              onClick={(e) => {
                if (swipe.current && e.detail > 0) {
                  e.preventDefault();
                  swipe.current = false;
                  return;
                }
                if (
                  !face &&
                  e.detail > 0 &&
                  matchMedia("(max-width:720px)").matches &&
                  !e.ctrlKey &&
                  !e.metaKey
                ) {
                  e.preventDefault();
                  select(i);
                }
              }}
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse") return;
                const el = e.currentTarget,
                  r = el.getBoundingClientRect();
                el.style.setProperty(
                  "--pitch",
                  (0.5 - (e.clientY - r.top) / r.height) * 12 + "deg",
                );
                el.style.setProperty(
                  "--turn",
                  ((e.clientX - r.left) / r.width - 0.5) * 17 + "deg",
                );
                el.style.setProperty(
                  "--shine",
                  ((e.clientX - r.left) * 100) / r.width + "%",
                );
              }}
            >
              <span className="ink" />
              <span className="speed-lines" />
              <span className="poster-label">
                <Icon size={22} />
                <span>CS / 0{idx + 1}</span>
              </span>
              <span className="card-title">{title}</span>
              <span className="artwork">
                <img
                  src={"/" + src}
                  alt=""
                  fetchPriority="high"
                  draggable={false}
                />
              </span>
              <span className="foil" />
              <span className="poster-action">
                <b>{action}</b>
                <ArrowUpRight />
              </span>
              <span className="spine">
                <Icon size={19} />
                {title}
              </span>
            </a>
          );
        })}
      </div>
      <div className="deck-switch">
        <button aria-label="Назад" onClick={() => advance(-1)}>
          <ArrowLeft size={19} />
        </button>
        <span aria-live="polite">{cards[active][1]}</span>
        <button aria-label="Вперёд" onClick={() => advance(1)}>
          <ArrowRight size={19} />
        </button>
      </div>
    </section>
  );
}
