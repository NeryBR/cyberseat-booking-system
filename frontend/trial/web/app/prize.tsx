"use client";
import { useState, useRef, useEffect } from "react";
export function Prize() {
  const el = useRef<HTMLCanvasElement>(null);
  const [ok, set] = useState(false);
  useEffect(() => {
    let cleanup: (() => void) | undefined,
      live = true;
    import("./trophy-model")
      .then(({ displayTrophy }) => {
        if (live && el.current) {
          cleanup = displayTrophy(el.current);
          set(true);
        }
      })
      .catch(() => {
        if (live) set(false);
      });
    return () => {
      live = false;
      cleanup?.();
    };
  }, []);
  return (
    <>
      {!ok && <img src="/champion.svg" alt="" width="420" height="400" />}
      <canvas className="orbit-trophy" aria-hidden="true" ref={el} />
    </>
  );
}
