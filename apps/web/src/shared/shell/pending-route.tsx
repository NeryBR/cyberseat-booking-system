"use client";
import { useEffect, useRef } from "react";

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
