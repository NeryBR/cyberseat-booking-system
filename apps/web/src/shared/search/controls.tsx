"use client";
import { useEffect, useState, useLayoutEffect, useRef, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Gamepad2,
  MapPin,
  ChevronDown,
  Check,
  Bell,
  CalendarDays,
  Clock,
  Timer,
  Users,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Filters,
  cities,
  range,
  shift,
  quantity,
  pad,
  valid,
} from "@cyberseat/search";

type Close = () => void;
export function Menu({
  kind,
  label,
  button,
  children,
}: {
  kind: string;
  label: string;
  button: ReactNode;
  children: (close: Close) => ReactNode;
}) {
  const [open, set] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  function close() {
    set(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) return;
    const el = panel.current!,
      btn = trigger.current!;
    function place() {
      const r = btn.getBoundingClientRect();
      const w = el.offsetWidth,
        h = el.offsetHeight;
      el.style.left =
        Math.max(12, Math.min(innerWidth - w - 16, r.left)) + "px";
      el.style.top =
        Math.max(
          8,
          Math.min(
            innerHeight - h - 8,
            r.bottom + h + 16 > innerHeight && r.top > h + 16
              ? r.top - h - 8
              : r.bottom + 8,
          ),
        ) + "px";
    }
    function outside(e: PointerEvent) {
      if (!el.contains(e.target as Node) && !btn.contains(e.target as Node))
        set(false);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    place();
    const resize = new ResizeObserver(place);
    resize.observe(el);
    el.focus({ preventScroll: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div className={kind === "notices" ? "cs-menu" : "cs-menu cs-" + kind}>
      <button
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={label}
        className={
          kind === "cities"
            ? "city"
            : kind === "notices"
              ? "icon bell"
              : "field"
        }
        onClick={() => set(!open)}
      >
        {button}
      </button>
      {open &&
        createPortal(
          <motion.div
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            ref={panel}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
            className={
              "cs-pop " +
              (kind === "cities"
                ? "cs-city-pop"
                : kind === "notices"
                  ? "cs-notices"
                  : "cs-" + kind + "-pop")
            }
          >
            {children(close)}
          </motion.div>,
          document.body,
        )}
    </div>
  );
}
function CityPanel({ city, close }: { city: string; close: Close }) {
  const router = useRouter();
  const [q, query] = useState("");
  const names = cities.filter((c) =>
    c.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <>
      <div className="cs-city-top">
        <div className="cs-title">Выбери город</div>
        <label className="cs-city-filter">
          <Search size={17} />
          <input
            type="search"
            placeholder="Название города"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </label>
      </div>
      {!names.length && <p className="cs-city-empty">Город не найден</p>}
      <div className="cs-options">
        {names.map((c) => (
          <button
            key={c}
            className="cs-option"
            aria-current={c === city}
            onClick={() => {
              document.cookie =
                "squad_city=" +
                encodeURIComponent(c) +
                "; Path=/; Max-Age=2592000; SameSite=Lax";
              if (c === city) {
                close();
                return;
              }
              const url = new URL(location.href);
              // Orbit Arena is specific to Almaty. A different city must show its own catalogue.
              if (url.pathname === "/club/orbit") {
                url.pathname = "/clubs";
                url.hash = "";
                url.searchParams.delete("q");
              }
              const form =
                document.querySelector<HTMLFormElement>("form.cs-search");
              if (form) {
                const values = new FormData(form);
                if (!values.has("adjacent"))
                  url.searchParams.delete("adjacent");
                values.forEach((v, k) => url.searchParams.set(k, String(v)));
              }
              url.searchParams.set("city", c);
              close();
              if (location.pathname === "/")
                router.replace(url.pathname + url.search + url.hash, {
                  scroll: false,
                });
              else location.assign(url);
            }}
          >
            <MapPin size={17} />
            <span>{c}</span>
            {c === city && <Check size={17} />}
          </button>
        ))}
      </div>
    </>
  );
}
export function CityPicker({ city }: { city: string }) {
  return (
    <Menu
      kind="cities"
      label={"Выбрать город, сейчас " + city}
      button={
        <>
          <MapPin className="ico" size={17} />
          <span>{city}</span>
          <ChevronDown className="ico" size={15} />
        </>
      }
    >
      {(close) => <CityPanel city={city} close={close} />}
    </Menu>
  );
}
export function Toolbar({ city }: { city: string }) {
  return (
    <>
      <CityPicker city={city} />
      <span className="split" />
      <Menu kind="notices" label="Уведомления" button={<Bell size={21} />}>
        {() => (
          <>
            <div className="cs-title">Уведомления</div>
            <p className="p-4 text-sm">Новых уведомлений нет</p>
          </>
        )}
      </Menu>
    </>
  );
}
export function Calendar({
  today,
  date,
  pick,
}: {
  today: string;
  date: string;
  pick: (d: string) => void;
}) {
  const [month, set] = useState(date.slice(0, 7) + "-01");
  const start = new Date(month),
    next = shift(shift(month, 32).slice(0, 7) + "-01", 0);
  const last = shift(today, 60);
  return (
    <>
      <div className="cs-month">
        <button
          type="button"
          aria-label="Предыдущий месяц"
          disabled={month <= today}
          onClick={() => set(shift(month, -1).slice(0, 7) + "-01")}
        >
          <ChevronLeft />
        </button>
        {start.toLocaleDateString("ru-RU", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })}
        <button
          type="button"
          aria-label="Следующий месяц"
          disabled={next > last}
          onClick={() => set(next)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="cs-week">
        {"Пн Вт Ср Чт Пт Сб Вс".split(" ").map((x) => (
          <span key={x}>{x}</span>
        ))}
      </div>
      <div className="cs-days">
        {range(new Date(shift(next, -1)).getUTCDate()).map((i) => {
          const d = shift(month, i);
          return (
            <button
              key={d}
              type="button"
              style={
                i === 0
                  ? { gridColumnStart: ((start.getUTCDay() + 6) % 7) + 1 }
                  : undefined
              }
              disabled={d < today || d > last}
              aria-current={d === today ? "date" : undefined}
              aria-pressed={d === date}
              onClick={() => pick(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </>
  );
}
function Wheel({
  label,
  n,
  value,
  change,
}: {
  label: string;
  n: number;
  value: number;
  change: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  function move(v: number) {
    const el = ref.current!;
    el.scrollTop = v * el.children[0].clientHeight;
  }
  useLayoutEffect(() => move(value), []);
  return (
    <div>
      <small>{label}</small>
      <div
        ref={ref}
        className="cs-wheel"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={value}
        onKeyDown={(event) => {
          const targets: Record<string, number> = {
            ArrowUp: value + 1,
            ArrowDown: value - 1,
            Home: 0,
            End: n - 1,
            PageUp: value + 5,
            PageDown: value - 5,
          };
          if (!Object.hasOwn(targets, event.key)) return;
          event.preventDefault();
          const next = Math.max(0, Math.min(n - 1, targets[event.key]));
          move(next);
          change(next);
        }}
        onScroll={(e) => {
          const el = e.currentTarget;
          change(
            Math.max(
              0,
              Math.min(
                n - 1,
                Math.round(el.scrollTop / el.children[0].clientHeight),
              ),
            ),
          );
        }}
      >
        {range(n).map((i) => (
          <div
            aria-hidden="true"
            key={i}
            className={i === value ? "is-active" : ""}
            onClick={() => {
              move(i);
              change(i);
            }}
          >
            {pad(i)}
          </div>
        ))}
      </div>
    </div>
  );
}
export function Time({
  value,
  pick,
}: {
  value: string;
  pick: (x: string) => void;
}) {
  const [hour, h] = useState(+value.slice(0, 2)),
    [minute, m] = useState(+value.slice(3));
  return (
    <>
      <div className="cs-wheels">
        <Wheel label="Часы" n={24} value={hour} change={h} />
        <span>:</span>
        <Wheel label="Минуты" n={60} value={minute} change={m} />
      </div>
      <button
        className="btn tiny"
        type="button"
        onClick={() => pick(pad(hour) + ":" + pad(minute))}
      >
        Применить
      </button>
    </>
  );
}
export function Finder({
  initial,
  today,
  squad,
  options,
  groupSize,
}: {
  groupSize?: number;
  options?: { game: string; adjacent: boolean };
  squad?: {
    players: number;
    game: string;
    adjacent: boolean;
    choose: (game: string) => void;
  };
  initial: Filters;
  today: string;
}) {
  const [together, toggleTogether] = useState(options?.adjacent ?? false);
  const [saved, set] = useState(initial),
    [error, warn] = useState(false);
  const f = {
    ...saved,
    city: initial.city,
    players: groupSize ?? squad?.players ?? saved.players,
  };
  const fields = [
    [
      "date",
      "Дата",
      CalendarDays,
      f.date === today
        ? "Сегодня"
        : f.date === shift(today, 1)
          ? "Завтра"
          : f.date.split("-").reverse().slice(0, 2).join("."),
    ],
    ["time", "Начало", Clock, f.time],
    ["duration", "На сколько", Timer, quantity(f.duration / 60, "hours")],
    ["players", "Состав", Users, quantity(f.players, "players")],
  ] as const;
  return (
    <div className="cs-search-shell">
      <form
        className="search cs-search"
        action="/search"
        onSubmit={(e) => {
          if (!valid(f)) {
            e.preventDefault();
            warn(true);
          }
        }}
      >
        {squad ? (
          <>
            <input type="hidden" name="game" value={squad.game} />
            {squad.adjacent && squad.players > 1 && (
              <input type="hidden" name="adjacent" value="yes" />
            )}
            <Menu
              kind="game"
              label={"Игра, " + (squad.game || "Любая")}
              button={
                <>
                  <Gamepad2 size={21} className="ico" />
                  <span>
                    <small>Игра</small>
                    <b>{squad.game || "Любая"}</b>
                  </span>
                  <ChevronDown size={15} className="ico" />
                </>
              }
            >
              {(close) =>
                [
                  "",
                  "CS2",
                  "Dota 2",
                  "Valorant",
                  "League of Legends",
                  "Fortnite",
                  "Apex Legends",
                  "PUBG",
                ].map((g) => (
                  <button
                    key={g}
                    className="cs-option"
                    type="button"
                    onClick={() => {
                      squad.choose(g);
                      close();
                    }}
                  >
                    {g || "Любая"}
                    {g === squad.game && <Check size={16} />}
                  </button>
                ))
              }
            </Menu>
          </>
        ) : (
          <label className="cs-query">
            <Search size={20} className="ico" />
            <input
              type="search"
              name="q"
              aria-label="Название клуба"
              maxLength={120}
              placeholder="Название клуба"
              value={f.q}
              onChange={(e) => set({ ...f, q: e.target.value })}
            />
          </label>
        )}
        {fields
          .filter(([kind]) => (!squad && !groupSize) || kind !== "players")
          .map(([kind, title, Icon, value]) => (
            <Menu
              kind={kind}
              label={title + ", " + value}
              key={kind}
              button={
                <>
                  <Icon className="ico" size={21} />
                  <span>
                    <small>{title}</small>
                    <b>{value}</b>
                  </span>
                  <ChevronDown className="ico" size={15} />
                </>
              }
            >
              {(close) => {
                function pick(x: string | number) {
                  set({ ...f, [kind]: x });
                  warn(false);
                  close();
                }
                if (kind === "date")
                  return <Calendar date={f.date} today={today} pick={pick} />;
                if (kind === "time") return <Time value={f.time} pick={pick} />;
                const hours = kind === "duration";
                return range(hours ? 6 : 5).map((i) => {
                  const v = (i + 1) * (hours ? 60 : 1);
                  return (
                    <button
                      type="button"
                      className="cs-option"
                      key={v}
                      aria-pressed={f[kind] === v}
                      onClick={() => pick(v)}
                    >
                      {quantity(i + 1, hours ? "hours" : "players")}
                      {f[kind] === v && <Check size={16} />}
                    </button>
                  );
                });
              }}
            </Menu>
          ))}
        {groupSize && groupSize > 1 && (
          <input type="hidden" name="adjacent" value="yes" />
        )}
        {options?.game && (
          <input type="hidden" name="game" value={options.game} />
        )}
        {options && together && f.players > 1 && (
          <input type="hidden" name="adjacent" value="yes" />
        )}
        {Object.entries(f).map(
          ([k, v]) =>
            k !== "q" && <input key={k} type="hidden" name={k} value={v} />,
        )}
        <button className="btn" type="submit">
          <Search size={18} />
          {squad || groupSize ? "Найти места" : "Найти"}
        </button>
      </form>
      {options && (
        <div className="cs-criteria">
          {f.players > 1 && (
            <button
              type="button"
              role="switch"
              aria-checked={together}
              onClick={() => toggleTogether(!together)}
            >
              <i />
              Места рядом
            </button>
          )}
          {options.game && (
            <span>
              <Gamepad2 size={18} />
              {options.game}
            </span>
          )}
          <a href="/players">
            <Users size={17} />
            Собрать команду ↗
          </a>
        </div>
      )}
      {error && (
        <p role="alert" className="controls-warning">
          Выбери будущее время по Казахстану в пределах 60 дней.
        </p>
      )}
    </div>
  );
}
