"use client";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  Box,
  MapPin,
  Monitor,
  RotateCcw,
  Ticket,
} from "lucide-react";
import { Carousel } from "./carousel";
import { Finder } from "./controls";
import { occupiedSeats } from "./booking";
import { type Filters, quantity } from "../../shared/search";

export function Start({ today, filters }: { today: string; filters: Filters }) {
  const [count, setCount] = useState(filters.players);
  const [hover, show] = useState(0);
  useEffect(() => {
    if (location.hash.startsWith("#join=") || location.hash === "#team")
      location.replace("/players" + location.hash);
  }, []);
  return (
    <div className="arena-start">
      <div className="mountains" />
      <Carousel />
      <section className="launch" id="finder">
        <div className="launch-title">
          <div>
            <h1>
              Собери <em>своих</em>
            </h1>
            <p>Выбери состав и найди места рядом в ПК-клубе.</p>
          </div>
          <div
            className="group-size"
            role="group"
            aria-label="Количество игроков"
          >
            <div>
              Сколько вас?
              <strong aria-live="polite">{quantity(count, "players")}</strong>
            </div>
            <div onMouseLeave={() => show(0)}>
              {Array.from({ length: 5 }, (_, i) => (
                <button
                  type="button"
                  aria-label={quantity(i + 1, "players")}
                  aria-pressed={i + 1 === count}
                  onMouseEnter={() => show(i + 1)}
                  onClick={() => setCount(i + 1)}
                  key={i}
                  className={i < (hover || count) ? "active" : ""}
                >
                  <Monitor size={29} strokeWidth={1.5} />
                  <span>0{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <Finder today={today} initial={filters} groupSize={count} />
        <div className="launch-actions">
          <a href="/club/orbit">
            <Box size={18} /> Orbit Arena · Тестовый 3D-зал{" "}
            <ArrowUpRight size={15} />
          </a>
          <a href="/bookings">
            <Ticket size={18} />
            Мои брони
          </a>
        </div>
      </section>
    </div>
  );
}

function query(f: Filters, adjacent: boolean, game: string) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) p.set(k, String(v));
  if (adjacent) p.set("adjacent", "yes");
  if (game) p.set("game", game);
  return p.toString();
}
export function Catalogue({
  filters: f,
  adjacent,
  game,
}: {
  filters: Filters;
  adjacent: boolean;
  game: string;
}) {
  const [busy, setBusy] = useState<number[] | null>(null);
  const from = Date.parse(f.date + "T" + f.time + ":00+05:00"),
    end = from + f.duration * 60000;
  useEffect(() => {
    const refresh = () => setBusy(occupiedSeats(from, end));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [from, end]);
  const matches =
    f.city === "Алматы" &&
    ["orbit arena", "орбит арена", "орбита", "орбит арена алматы"].some((s) =>
      s.includes(f.q.trim().toLowerCase()),
    );
  const free = Array.from({ length: 10 }, (_, i) => i + 1).filter(
    (n) => !busy?.includes(n),
  );
  const available = adjacent
    ? free.some(
        (n) =>
          ((n - 1) % 5) + f.players <= 5 &&
          Array.from({ length: f.players }, (_, i) => n + i).every((m) =>
            free.includes(m),
          ),
      )
    : free.length >= f.players;
  const link = "/club/orbit?" + query(f, adjacent, game);
  const demo =
    "/search?" + query({ ...f, city: "Алматы", q: "" }, adjacent, game);
  return (
    <>
      <div className="catalogue-heading">
        <h2>{matches ? "Клубы в городе" : "Результаты"}</h2>
        <a href={"/clubs?city=" + encodeURIComponent(f.city)}>
          <RotateCcw size={15} />
          Сбросить
        </a>
      </div>
      {!matches ? (
        <div className="blank">
          <div>
            <h3>
              {f.city !== "Алматы"
                ? "В этом городе пока нет клубов"
                : "Клуб не найден"}
            </h3>
            <p>
              Проверить выбор мест можно в тестовом клубе Orbit Arena в Алматы.
            </p>
          </div>
          <a className="btn soft" href={demo}>
            Показать Orbit Arena
          </a>
        </div>
      ) : (
        <article className="orbit-item">
          <div className="orbit-image">
            <img src="/station.svg" alt="" />
            <span>Тестовый клуб</span>
          </div>
          <div className="orbit-text">
            <span>
              <MapPin size={16} /> Алматы
            </span>
            <h2>
              <a href={link}>Orbit Arena</a>
            </h2>
            <p>10 компьютеров · 2 ряда · 1 200 ₸/ч</p>
            <div className="mini-row" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <i key={i} className={busy?.includes(i + 1) ? "used" : ""} />
              ))}
            </div>
            <p role="status">
              {busy === null
                ? "Проверяем места…"
                : available
                  ? "Свободно " +
                    free.length +
                    " из 10" +
                    (adjacent && f.players > 1 ? " · Есть места рядом" : "")
                  : adjacent
                    ? "Нет подходящего ряда на это время"
                    : "Недостаточно мест на это время"}
            </p>
          </div>
          <div className="orbit-actions">
            <div>
              <b>
                {((1200 * f.duration * f.players) / 60).toLocaleString("ru-RU")}{" "}
                ₸
              </b>
              <p>
                {quantity(f.players, "players")} ·{" "}
                {quantity(f.duration / 60, "hours")}
              </p>
            </div>
            <div>
              <a className="btn" href={link}>
                {available ? "Забронировать" : "Изменить время"}
              </a>
              <a
                href={link}
                className="btn soft"
                aria-label="Открыть страницу клуба"
              >
                <ArrowUpRight size={20} />
              </a>
            </div>
          </div>
        </article>
      )}
    </>
  );
}
