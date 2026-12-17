"use client";
import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Scan,
  Box,
  Check,
} from "lucide-react";
import type { buildHall } from "./hall-engine";

type View = ReturnType<typeof buildHall>;
export function Hall({
  count,
  start = 0,
  busy = [],
  chosen,
  pick,
}: {
  count: number;
  start?: number;
  busy?: number[];
  chosen: number[];
  pick: (n: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<View | null>(null);
  const [state, set] = useState<"loading" | "ready" | "flat">("loading");
  const latest = useRef({ chosen, pick, busy });
  useEffect(() => {
    latest.current = { chosen, pick, busy };
    engine.current?.select(chosen, busy);
  }, [chosen, pick, busy]);
  useEffect(() => {
    let live = true;
    set("loading");
    const el = canvas.current!;
    function fallback() {
      set("flat");
    }
    el.addEventListener("webglcontextlost", fallback);
    import("./hall-engine")
      .then(({ buildHall }) => {
        if (!live) return;
        engine.current = buildHall(el, count, start, (n) =>
          latest.current.pick(n),
        );
        engine.current.select(latest.current.chosen, latest.current.busy);
        set("ready");
      })
      .catch(() => {
        if (live) fallback();
      });
    return () => {
      live = false;
      el.removeEventListener("webglcontextlost", fallback);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [count, start]);
  const tools = [
    ["Повернуть влево", RotateCcw, () => engine.current?.turn(-Math.PI / 6)],
    ["Повернуть вправо", RotateCw, () => engine.current?.turn(Math.PI / 6)],
    ["Приблизить", Plus, () => engine.current?.scale(1.2)],
    ["Отдалить", Minus, () => engine.current?.scale(1 / 1.2)],
    ["Исходный вид", Scan, () => engine.current?.reset()],
  ] as const;
  return (
    <div className="hall-view" data-scene={state}>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Модель зала. Перетаскивай для вращения, нажми на ПК для выбора."
        onKeyDown={(e) => {
          const k = ["ArrowLeft", "ArrowRight", "+", "-", "Home"].indexOf(
            e.key,
          );
          if (k >= 0) {
            e.preventDefault();
            tools[k][2]();
          }
        }}
      />
      <div className="hall-pins" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            data-busy={busy.includes(start + i + 1)}
            data-picked={chosen.includes(start + i + 1)}
          >
            {String(start + i + 1).padStart(2, "0")}
          </span>
        ))}
      </div>
      {state === "ready" ? (
        <div className="view-tools">
          {tools.map(([title, Icon, fn]) => (
            <button
              type="button"
              key={title}
              title={title}
              aria-label={title}
              onClick={fn}
            >
              <Icon size={18} />
            </button>
          ))}
        </div>
      ) : (
        <p role="status">
          {state === "loading"
            ? "Собираем 3D-зал…"
            : "3D недоступно на этом устройстве. Выбери ПК по номерам."}
        </p>
      )}
    </div>
  );
}

export function RoomPreview({
  team,
  chosen,
  choose,
}: {
  team: number;
  chosen: number[];
  choose: (value: number[]) => void;
}) {
  const [notice, notify] = useState("");
  function pick(n: number) {
    notify("");
    if (chosen.includes(n)) choose(chosen.filter((x) => x !== n));
    else if (chosen.length < 5) choose([...chosen, n].sort((a, b) => a - b));
    else notify("Выбрано пять мест. Сними выделение с одного ПК.");
  }
  function row(first: number, n: number) {
    notify("");
    choose(Array.from({ length: n }, (_, i) => first + i));
  }
  return (
    <div className="room-preview">
      <Hall count={10} chosen={chosen} pick={pick} />
      <div className="room-panel">
        <div className="room-kicker">
          <Box size={16} />
          Предпросмотр
        </div>
        <h2>Выбери места</h2>
        <p>Поверни зал и нажми на ПК или выбери номер в ряду.</p>
        {[0, 1].map((r) => (
          <div className="number-row" key={r}>
            <span>{r + 1} ряд</span>
            {Array.from({ length: 5 }, (_, i) => {
              const n = r * 5 + i + 1;
              return (
                <button
                  key={n}
                  type="button"
                  aria-label={"ПК " + n}
                  aria-pressed={chosen.includes(n)}
                  onClick={() => pick(n)}
                >
                  {String(n).padStart(2, "0")}
                </button>
              );
            })}
          </div>
        ))}
        <div className="room-summary" aria-live="polite">
          <Check size={16} />
          Выбрано {chosen.length} из 5{" "}
          <button
            disabled={!chosen.length}
            onClick={() => {
              choose([]);
              notify("");
            }}
          >
            Сбросить
          </button>
        </div>
        <button className="btn" onClick={() => row(chosen[0] > 5 ? 1 : 6, 5)}>
          Выбрать пять рядом
        </button>
        {team > 1 && team < 5 && (
          <button className="pick-team" onClick={() => row(1, team)}>
            По составу команды · {team}
          </button>
        )}
        <small>{notice || "Это пример планировки. Бронь не создаётся."}</small>
      </div>
    </div>
  );
}
