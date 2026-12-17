"use client";

import { useEffect, useRef } from "react";
import { motion, useSpring } from "framer-motion";

export function Cover() {
  const holder = useRef<HTMLPictureElement>(null);
  const x = useSpring(0, { stiffness: 145, damping: 24 });
  const y = useSpring(0, { stiffness: 145, damping: 24 });
  useEffect(() => {
    const hero = holder.current!.parentElement!;
    const enabled = matchMedia(
      "(prefers-reduced-motion:no-preference) and (pointer:fine) and (min-width: 960px)",
    );
    function track(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const r = hero.getBoundingClientRect();
      x.set(18 * ((e.clientX - r.left) / r.width - 0.5));
      y.set(10 * ((e.clientY - r.top) / r.height - 0.5));
    }
    function reset() {
      x.set(0);
      y.set(0);
    }
    function sync() {
      hero.removeEventListener("pointermove", track);
      if (enabled.matches) hero.addEventListener("pointermove", track);
      else {
        x.jump(0);
        y.jump(0);
      }
    }
    sync();
    enabled.addEventListener("change", sync);
    hero.addEventListener("pointerleave", reset);
    return () => {
      enabled.removeEventListener("change", sync);
      hero.removeEventListener("pointermove", track);
      hero.removeEventListener("pointerleave", reset);
    };
  }, [x, y]);
  return (
    <picture ref={holder}>
      <source media="(max-width:790px)" srcSet="/compact.webp" />
      <motion.img
        className="cover-hero"
        src="/hero.webp"
        alt=""
        fetchPriority="high"
        width={2002}
        height={786}
        style={{ x, y }}
      />
    </picture>
  );
}

// Keep normal document navigation and 404 statuses. Only show a placeholder for slow requests.
export function PendingRoute() {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = panel.current!;
    let timer: number;
    function clear() {
      window.clearTimeout(timer);
      node.hidden = true;
    }
    function wait(e: Event) {
      clear();
      timer = window.setTimeout(() => {
        if (e.defaultPrevented) return;
        node.hidden = false;
        timer = window.setTimeout(clear, 8000);
      }, 300);
    }
    function click(e: MouseEvent) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (
        a &&
        a.origin === location.origin &&
        !a.target &&
        !a.hash &&
        !a.hasAttribute("download")
      )
        wait(e);
    }
    function submit(e: Event) {
      if ((e.target as Element).matches(".cs-search")) wait(e);
    }
    document.addEventListener("click", click);
    document.addEventListener("submit", submit);
    window.addEventListener("pageswap", clear);
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", clear);
    window.addEventListener("keydown", clear);
    return () => {
      clear();
      document.removeEventListener("click", click);
      document.removeEventListener("submit", submit);
      window.removeEventListener("pageswap", clear);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", clear);
      window.removeEventListener("keydown", clear);
    };
  }, []);
  return (
    <div
      hidden
      ref={panel}
      className="route-skeleton"
      role="status"
      aria-label="Загрузка страницы"
    >
      <div className="wrap">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
