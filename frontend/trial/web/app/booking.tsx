"use client";
import { useState, useEffect, useRef } from "react";
import {
  CalendarDays,
  Clock,
  ChevronDown,
  MapPin,
  Monitor,
  Timer,
  Users,
  Check,
  X,
  History,
  ArrowLeft,
  Box,
  CheckCircle2,
} from "lucide-react";
import {
  type Filters,
  range,
  quantity,
  shift,
  defaults,
  valid,
  pad,
} from "../../shared/search";
import { Hall } from "./hall";
import { Calendar, Time, Menu } from "./controls";
import "./booking.css";

const KEY = "orbit-bookings-v1";
const rate = 1200;
type Visit = {
  id: string;
  start: number;
  end: number;
  seats: number[];
  price: number;
  cancelled: boolean;
};
function load(): Visit[] {
  const data = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (
    !Array.isArray(data) ||
    !data.every(
      (v) =>
        v &&
        typeof v.id === "string" &&
        Number.isFinite(v.start) &&
        Number.isFinite(v.end) &&
        Number.isFinite(v.price) &&
        Array.isArray(v.seats) &&
        v.seats.every(Number.isInteger),
    )
  )
    throw Error("Invalid data");
  return data;
}
export function readBookings(): Visit[] {
  try {
    return load();
  } catch {
    return [];
  }
}
function busy(visits: Visit[], start: number, end: number) {
  return [
    ...new Set(
      visits
        .filter((v) => !v.cancelled && v.start < end && v.end > start)
        .flatMap((v) => v.seats),
    ),
  ];
}
export function occupiedSeats(start: number, end: number) {
  return busy(readBookings(), start, end);
}
const money = (n: number) => n.toLocaleString("ru-RU") + " ₸";
const stamp = (n: number) => new Date(n + 5 * 3600000).toISOString();
function interval(start: number, end: number) {
  const [d, t] = stamp(start).split("T"),
    [d2, t2] = stamp(end).split("T");
  const short = (s: string) => s.slice(5).split("-").reverse().join(".");
  return (
    short(d) +
    " · " +
    t.slice(0, 5) +
    " – " +
    (d === d2 ? "" : short(d2) + " ") +
    t2.slice(0, 5)
  );
}
const list = (ns: number[]) => "ПК " + ns.map(pad).join(", ");
function findRow(count: number, blocked: number[]) {
  for (let row = 0; row <= 5; row += 5) {
    for (let i = 1; i <= 6 - count; i++) {
      const seats = range(count).map((j) => j + row + i);
      if (!seats.some((n) => blocked.includes(n))) return seats;
    }
  }
  return [];
}

export function Booking({
  filters,
  historyOnly,
}: {
  filters: Filters;
  historyOnly: boolean;
}) {
  const [f, change] = useState(filters),
    [visits, reload] = useState<Visit[]>([]),
    [selected, select] = useState<number[]>([]);
  const [notice, note] = useState(""),
    [error, warn] = useState(""),
    [now, tick] = useState(0);
  const [pending, review] = useState<Visit | null>(null),
    [saving, save] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = Date.parse(f.date + "T" + f.time + ":00+05:00"),
    end = start + f.duration * 60000;
  const blocked = busy(visits, start, end);
  const chosen = selected.filter((n) => !blocked.includes(n));
  const price = (chosen.length * rate * f.duration) / 60;
  const { today } = defaults(now || Date.parse(f.date + "T00:00:00+05:00"));
  const issue =
    "Не удалось прочитать или сохранить данные. Проверь доступ к хранилищу браузера.";
  useEffect(() => {
    function refresh() {
      tick(Date.now());
      try {
        reload(load());
        warn("");
      } catch {
        warn(issue);
      }
    }
    refresh();
    const timer = setInterval(() => tick(Date.now()), 15000);
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    function openHistory() {
      if (location.pathname === "/club/orbit" && location.hash === "#bookings")
        location.replace("/bookings");
    }
    openHistory();
    window.addEventListener("hashchange", openHistory);
    return () => {
      window.removeEventListener("hashchange", openHistory);
      clearInterval(timer);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  useEffect(() => {
    // A seat claimed in another tab must not reappear in our selection on cancellation.
    const unavailable = busy(visits, start, end);
    if (!unavailable.length) return;
    select((previous) =>
      previous.some((n) => unavailable.includes(n))
        ? previous.filter((n) => !unavailable.includes(n))
        : previous,
    );
  }, [visits, start, end]);
  useEffect(() => {
    if (pending) dialog.current?.showModal();
    else dialog.current?.close();
  }, [pending]);
  function set(patch: Partial<Filters>) {
    const updated = { ...f, ...patch };
    const s = Date.parse(updated.date + "T" + updated.time + ":00+05:00");
    const unavailable = busy(visits, s, s + updated.duration * 60000);
    const keep = chosen.filter((n) => !unavailable.includes(n));
    change(updated);
    select(keep);
    note(
      keep.length !== chosen.length
        ? "Часть ПК занята в это время. Выбери другие места."
        : "",
    );
  }
  function pick(n: number) {
    if (blocked.includes(n)) {
      note("ПК " + pad(n) + " занят. Выбери другой ПК или время.");
      return;
    }
    note("");
    if (chosen.includes(n)) select(chosen.filter((k) => k !== n));
    else if (chosen.length >= 5) note("Можно выбрать до пяти мест за раз.");
    else select([...chosen, n].sort((a, b) => a - b));
  }
  function adjacent() {
    const seats = findRow(f.players, blocked);
    if (seats.length) {
      select(seats);
      note("");
    } else
      note("Нет такого количества соседних мест. Попробуй другой интервал.");
  }
  function confirm() {
    if (!valid(f)) {
      note("Выбери будущее время в пределах 60 дней.");
      return;
    }
    if (!chosen.length) return;
    review({ id: "", start, end, price, seats: chosen, cancelled: false });
  }
  async function commit() {
    if (saving || !pending) return;
    save(true);
    function write() {
      if (!pending) return;
      const current = load();
      let updated: Visit[], message: string;
      if (pending.id) {
        const old = current.find((v) => v.id === pending.id);
        if (!old || old.cancelled || old.end <= Date.now()) {
          note("Статус брони уже изменился.");
          reload(current);
          return;
        }
        updated = current.map((v) =>
          v.id === pending.id ? { ...v, cancelled: true } : v,
        );
        message = "Бронь отменена. Места снова доступны.";
      } else {
        if (!valid(f)) {
          note("Время начала уже прошло. Выбери другой интервал.");
          return;
        }
        const taken = busy(current, pending.start, pending.end);
        if (pending.seats.some((n) => taken.includes(n))) {
          reload(current);
          select(pending.seats.filter((n) => !taken.includes(n)));
          note("Эти места уже заняты. Проверь выбор ещё раз.");
          return;
        }
        updated = [{ ...pending, id: crypto.randomUUID() }, ...current];
        message = "Тестовая бронь сохранена · " + list(pending.seats);
      }
      localStorage.setItem(KEY, JSON.stringify(updated));
      reload(updated);
      select([]);
      note(message);
      warn("");
      tick(Date.now());
    }
    try {
      if (navigator.locks) await navigator.locks.request(KEY, write);
      else write();
    } catch {
      warn(issue);
    } finally {
      save(false);
      review(null);
    }
  }
  const options = [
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
    ["players", "Найти рядом", Users, quantity(f.players, "players")],
  ] as const;
  return (
    <div className="orbit">
      {historyOnly ? (
        <Visits visits={visits} now={now} cancel={review} />
      ) : (
        <>
          <div className="ob-links">
            <a href="/clubs?city=Алматы">
              <ArrowLeft size={16} />
              Все клубы
            </a>
            <a href="/bookings">
              <History size={16} />
              Мои брони
            </a>
          </div>
          <header className="ob-top">
            <div>
              <h1>
                Orbit <em>Arena</em>
              </h1>
              <div>
                <MapPin size={16} />
                Алматы · 24/7 · UTC+5
              </div>
            </div>
            <span>Тестовый клуб</span>
          </header>
          <div className="ob-tools">
            {options.map(([kind, title, Icon, value]) => (
              <Menu
                key={kind}
                kind={kind}
                label={title + ", " + value}
                button={
                  <>
                    <Icon size={19} className="ico" />
                    <span>
                      <small>{title}</small>
                      <b>{value}</b>
                    </span>
                    <ChevronDown className="ico" size={15} />
                  </>
                }
              >
                {(close) => {
                  if (kind === "date")
                    return (
                      <Calendar
                        today={today}
                        date={f.date}
                        pick={(date) => {
                          set({ date });
                          close();
                        }}
                      />
                    );
                  if (kind === "time")
                    return (
                      <Time
                        value={f.time}
                        pick={(time) => {
                          set({ time });
                          close();
                        }}
                      />
                    );
                  const hours = kind === "duration";
                  return range(hours ? 6 : 5).map((i) => {
                    const n = (i + 1) * (hours ? 60 : 1);
                    return (
                      <button
                        type="button"
                        className="cs-option"
                        key={i}
                        onClick={() => {
                          set({ [kind]: n });
                          close();
                        }}
                      >
                        {quantity(i + 1, hours ? "hours" : "players")}
                        {f[kind] === n && <Check size={16} />}
                      </button>
                    );
                  });
                }}
              </Menu>
            ))}
            <button className="btn soft" onClick={adjacent}>
              Подобрать рядом
            </button>
          </div>
          <div className="room-preview">
            <div className="ob-main">
              <Hall count={10} chosen={chosen} busy={blocked} pick={pick} />
              <div className="ob-legend">
                <span>Свободно · {10 - blocked.length - chosen.length}</span>
                <span>Выбрано · {chosen.length}</span>
                <span>Занято · {blocked.length}</span>
              </div>
            </div>
            <section className="room-panel">
              <div className="room-kicker">
                <Box size={16} />
                Основной зал
              </div>
              <h2>Выбери места</h2>
              <p>
                Нажми на ПК в 3D-зале или на номер в ряду. Можно выбрать до пяти
                мест.
              </p>
              {[0, 1].map((r) => (
                <div className="number-row" key={r}>
                  <span>{r + 1} ряд</span>
                  {range(5).map((i) => {
                    const n = r * 5 + i + 1;
                    return (
                      <button
                        key={n}
                        aria-label={
                          "ПК " + n + (blocked.includes(n) ? ", занято" : "")
                        }
                        aria-pressed={chosen.includes(n)}
                        disabled={blocked.includes(n)}
                        onClick={() => pick(n)}
                      >
                        {pad(n)}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="room-summary">
                <Monitor size={16} />
                {chosen.length ? list(chosen) : "Нет выбранных ПК"}
                <button
                  disabled={!chosen.length}
                  onClick={() => {
                    select([]);
                    note("");
                  }}
                >
                  Сбросить
                </button>
              </div>
              <div className="ob-equipment">
                RTX 4070 · Ryzen 7 7700
                <br />
                32 ГБ RAM · 27″ · 240 Гц
              </div>
              <div className="ob-total">
                <span>{money(rate)} / ч за ПК</span>
                <b>{money(price)}</b>
              </div>
              <button
                className="btn"
                disabled={!chosen.length || saving || !!error}
                onClick={confirm}
              >
                Забронировать
              </button>
              <small>
                Проверка сценария в этом браузере. Без оплаты и передачи в клуб.
              </small>
            </section>
          </div>
        </>
      )}
      <div aria-live="polite" className="ob-notice">
        {(notice || error) && (
          <div>
            {error || notice}
            {!error && !historyOnly && notice.startsWith("Тестовая бронь") && (
              <a href="/bookings">Мои брони</a>
            )}
            <button
              aria-label="Закрыть уведомление"
              onClick={() => {
                warn("");
                note("");
              }}
            >
              <X size={18} />
            </button>
          </div>
        )}
      </div>

      <dialog
        ref={dialog}
        onCancel={(e) => {
          if (saving) e.preventDefault();
          else review(null);
        }}
      >
        {pending && (
          <>
            <div className="room-kicker">Orbit Arena · Тестовый клуб</div>
            <h2>{pending.id ? "Отменить бронь?" : "Подтвердить бронь?"}</h2>
            <p>{interval(pending.start, pending.end)} · Алматы</p>
            <p>
              {list(pending.seats)} · {money(pending.price)}
            </p>
            <p>
              {pending.id
                ? "Выбранные места освободятся."
                : "Бронь сохранится в этом браузере. Оплата не требуется."}
            </p>
            <button className="btn" disabled={saving} onClick={commit}>
              {pending.id ? "Отменить бронь" : "Подтвердить"}
            </button>
            <button
              className="btn soft"
              disabled={saving}
              onClick={() => review(null)}
            >
              Назад
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
function Visits({
  visits,
  now,
  cancel,
}: {
  visits: Visit[];
  now: number;
  cancel: (visit: Visit) => void;
}) {
  const active = (v: Visit) => !v.cancelled && v.end > now;
  const sorted = [...visits].sort(
    (a, b) =>
      Number(active(b)) - Number(active(a)) ||
      (active(a) ? a.start - b.start : b.start - a.start),
  );
  return (
    <section className="visit-list">
      <header className="ob-top">
        <div>
          <h1>
            Мои <em>брони</em>
          </h1>
          <p>Тестовые брони хранятся только в этом браузере.</p>
        </div>
        <a href="/club/orbit" className="btn soft">
          Выбрать ПК
        </a>
      </header>
      {!now ? (
        <p>Загрузка…</p>
      ) : !visits.length ? (
        <div className="visit-empty">
          <History />
          <h2>Броней пока нет</h2>
          <p>Выбери места в Orbit Arena, и здесь появится твоя бронь.</p>
        </div>
      ) : (
        sorted.map((v) => {
          const minutes = (v.end - v.start) / 60000;
          return (
            <details key={v.id} className="visit">
              <summary>
                <div>
                  <strong>Orbit Arena</strong>
                  <p>{interval(v.start, v.end)}</p>
                </div>
                <div>
                  <b>{money(v.price)}</b>
                  <p>{list(v.seats)}</p>
                </div>
                <span className={active(v) ? "ob-current" : ""}>
                  {active(v) && <CheckCircle2 size={16} />}
                  {v.cancelled
                    ? "Отменена"
                    : v.end <= now
                      ? "Завершена"
                      : v.start <= now
                        ? "Идёт сеанс"
                        : "Подтверждена"}
                </span>
                <span className="visit-more">
                  <span>Подробнее</span>
                  <span>Свернуть</span>
                  <ChevronDown size={16} />
                </span>
              </summary>
              <div className="visit-body">
                <div>
                  <div className="room-kicker">
                    Бронь № {v.id.slice(0, 8).toUpperCase()}
                  </div>
                  <h3>Алматы · Основной зал</h3>
                  <p>
                    {stamp(v.start).slice(0, 10).split("-").reverse().join(".")}{" "}
                    · {stamp(v.start).slice(11, 16)} (UTC+5)
                  </p>
                  <p>
                    {v.seats.length} ПК × {Math.floor(minutes / 60)} ч{" "}
                    {minutes % 60 ? (minutes % 60) + " мин" : ""} ×{" "}
                    {money((v.price * 60) / (minutes * v.seats.length))}/ч
                  </p>
                  <p>RTX 4070 · Ryzen 7 7700 · 32 ГБ · 240 Гц</p>
                </div>
                <div>
                  <div className="room-kicker">Твои места</div>
                  <div className="visit-map" aria-hidden>
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i} data-picked={v.seats.includes(i + 1)}>
                        {pad(i + 1)}
                      </span>
                    ))}
                  </div>
                  {active(v) && (
                    <button className="btn soft" onClick={() => cancel(v)}>
                      Отменить бронь
                    </button>
                  )}
                </div>
              </div>
            </details>
          );
        })
      )}
    </section>
  );
}
