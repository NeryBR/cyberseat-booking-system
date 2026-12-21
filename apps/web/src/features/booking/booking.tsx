"use client";
import { useState, useEffect, useRef } from "react";
import {
  CalendarDays,
  Clock,
  ChevronDown,
  Sparkles,
  Monitor,
  Timer,
  Users,
  Check,
  History,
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
} from "@cyberseat/search";
import { Hall } from "@/scenes/hall/hall";
import { Calendar, Time, Menu } from "@/shared/search/controls";
import "./booking.css";
import { VenueHero } from "./venue";
import { Receipt, BookingNotice } from "./receipt";
import { VenueActions, TimeStrip } from "./session";
import "./seats.css";
import { QRCodeSVG } from "qrcode.react";

import { busy, findRow, rate, type Visit } from "./availability";
import { scope } from "../identity/profiles";
import { KEY, load, saveVisits, mine } from "./visits";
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
export function Booking({
  filters,
  historyOnly,
  adjacentOnly,
  game,
  invalidLink,
}: {
  filters: Filters;
  historyOnly: boolean;
  adjacentOnly: boolean;
  game: string;
  invalidLink: boolean;
}) {
  const [f, change] = useState(filters),
    [visits, reload] = useState<Visit[]>([]),
    [selected, select] = useState<number[]>([]);
  const [notice, note] = useState(""),
    [error, warn] = useState(""),
    [now, tick] = useState(0);
  const [pending, review] = useState<Visit | null>(null),
    [saving, save] = useState(false);
  const [ticketId, setTicketId] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const start = Date.parse(f.date + "T" + f.time + ":00+05:00"),
    end = start + f.duration * 60000;
  const blocked = busy(visits, start, end);
  const chosen = selected.filter((n) => !blocked.includes(n));
  const price = (chosen.length * rate * f.duration) / 60;
  const { today } = defaults(now || Date.parse(f.date + "T00:00:00+05:00"));
  const [needsTime, requireTime] = useState(invalidLink);
  const unavailableTime = needsTime || (!!now && !valid(f, now));
  const issue =
    "Не удалось прочитать или сохранить данные. Проверь доступ к хранилищу браузера.";
  useEffect(() => {
    function refresh() {
      tick(Date.now());
      try {
        const all = load();
        reload(historyOnly ? all.filter(mine) : all);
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
  }, [historyOnly]);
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
  function set(patch: Partial<Filters>, seats = chosen) {
    const updated = { ...f, ...patch };
    const s = Date.parse(updated.date + "T" + updated.time + ":00+05:00");
    const unavailable = busy(visits, s, s + updated.duration * 60000);
    const keep = seats
      .filter((n) => !unavailable.includes(n))
      .slice(0, updated.players);
    if (patch.date || patch.time) requireTime(false);
    const url = new URL(location.href);
    for (const key of ["date", "time", "duration", "players"] as const)
      url.searchParams.set(key, String(updated[key]));
    if (!needsTime || patch.date || patch.time)
      window.history.replaceState(null, "", url);
    change(updated);
    select(keep);
    note(
      seats === chosen && updated.players < chosen.length
        ? "Число мест уменьшено. Проверь выбранные ПК."
        : keep.length !== seats.length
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
    if (!chosen.includes(n) && chosen.length >= 5) {
      note(
        "При ручном выборе состав меняется вместе с числом выбранных мест за раз.",
      );
      return;
    }
    const seats = chosen.includes(n)
      ? chosen.filter((k) => k !== n)
      : [...chosen, n].sort((a, b) => a - b);
    if (seats.length) set({ players: seats.length }, seats);
    else select([]);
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
    if (needsTime || !valid(f)) {
      note("Выбери будущее время в пределах 60 дней.");
      return;
    }
    if (chosen.length !== f.players) return;
    review({
      profileId: scope().id,
      id: "",
      start,
      end,
      price,
      seats: chosen,
      cancelled: false,
    });
  }
  async function commit() {
    if (saving || !pending) return;
    save(true);
    function write() {
      if (!pending) return;
      const current = load();
      if (!mine(pending)) {
        note("Профиль изменился. Проверь выбор ещё раз.");
        return;
      }
      let updated: Visit[], message: string;
      if (pending.id) {
        const old = current.find((v) => v.id === pending.id);
        if (!old || !mine(old) || old.cancelled || old.start <= Date.now()) {
          note(
            old && !old.cancelled && old.start <= Date.now()
              ? "Сеанс уже начался. Обратись в клуб."
              : "Статус брони уже изменился.",
          );
          reload(historyOnly ? current.filter(mine) : current);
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
          reload(historyOnly ? current.filter(mine) : current);
          select(pending.seats.filter((n) => !taken.includes(n)));
          note("Эти места уже заняты. Проверь выбор ещё раз.");
          return;
        }
        updated = [{ ...pending, id: crypto.randomUUID() }, ...current];
        message = "Тестовая бронь сохранена · " + list(pending.seats);
      }
      saveVisits(updated);
      setTicketId(pending.id ? "" : updated[0].id);
      reload(historyOnly ? updated.filter(mine) : updated);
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
    ["duration", "Длительность", Timer, quantity(f.duration / 60, "hours")],
    ["players", "Состав", Users, quantity(f.players, "players")],
  ] as const;
  return (
    <div className="orbit">
      {historyOnly ? (
        <Visits visits={visits} now={now} cancel={review} />
      ) : (
        <>
          <VenueActions
            filters={f}
            report={note}
            adjacent={adjacentOnly}
            game={game}
          />
          <VenueHero />
          <div id="reserve" className="booking-flow">
            <div className="session-title">
              <h2>Бронирование</h2>
              <span>{interval(start, end)} · UTC+5</span>
            </div>
            {needsTime && (
              <p role="alert">
                Параметры ссылки недоступны. Выбери новую дату или время.
              </p>
            )}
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
                          date={f.date < today ? today : f.date}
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
              <button
                className="btn soft"
                disabled={unavailableTime}
                onClick={adjacent}
              >
                <Sparkles size={17} />
                {f.players === 1 ? "Подобрать ПК" : "Подобрать рядом"}
              </button>
            </div>
            <TimeStrip filters={f} visits={visits} now={now} select={set} />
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
                Основной зал{" "}
                <span>
                  {chosen.length} / {f.players}
                </span>
              </div>
              <h2>Выбери места</h2>
              <p>
                Нажми на ПК в 3D-зале или на номер в ряду. При ручном выборе
                состав меняется вместе с числом выбранных мест (до пяти).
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
              <div className="room-summary" aria-live="polite">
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
                {interval(start, end)}
                <br />
                {chosen.length
                  ? chosen.length +
                    " ПК × " +
                    quantity(f.duration / 60, "hours") +
                    " × " +
                    money(rate)
                  : money(rate) + " / ч за ПК"}
              </div>
              <div className="ob-total">
                <span>Итого</span>
                <b>{money(price)}</b>
              </div>
              <button
                className="btn"
                disabled={
                  unavailableTime ||
                  chosen.length !== f.players ||
                  saving ||
                  !!error
                }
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
      <BookingNotice
        ticketId={ticketId}
        notice={notice}
        error={error}
        historyOnly={historyOnly}
        clear={() => {
          warn("");
          note("");
        }}
      />
      <Receipt
        dialog={dialog}
        pending={pending}
        saving={saving}
        commit={commit}
        close={() => review(null)}
      />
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
  useEffect(() => {
    function reveal() {
      if (!location.hash.startsWith("#ticket-")) return;
      const target = document.getElementById(location.hash.slice(1));
      if (target instanceof HTMLDetailsElement) {
        target.open = true;
        target.scrollIntoView({ block: "start" });
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [visits]);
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
          <p>
            Здесь видны брони текущего профиля. Без входа доступны гостевые
            брони.
          </p>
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
            <details id={"ticket-" + v.id} key={v.id} className="visit">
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
              {active(v) && (
                <div className="cs-pass">
                  <div>
                    <div className="room-kicker">
                      <img src="/mark.svg" width="28" alt="" /> CyberPass ·
                      Orbit Arena
                    </div>
                    <h3>{list(v.seats)}</h3>
                    <strong>{interval(v.start, v.end)}</strong>
                    <p>Алматы · Основной зал</p>
                    <small>
                      Тестовый билет · QR содержит номер брони и не даёт права
                      входа.
                    </small>
                  </div>
                  <div>
                    <QRCodeSVG
                      title="Номер тестовой брони"
                      value={"CYBERSEAT:DEMO:" + v.id}
                      size={132}
                      marginSize={4}
                      level="M"
                    />
                    <b>{v.id.slice(0, 8).toUpperCase()}</b>
                  </div>
                </div>
              )}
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
                  {active(v) && v.start <= now && (
                    <p>
                      Сеанс уже начался. По вопросам отмены обратись в клуб.
                    </p>
                  )}
                  {active(v) && v.start > now && (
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
