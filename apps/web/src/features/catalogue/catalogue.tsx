"use client";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  MapPin,
  RotateCcw,
  Heart,
  SearchX,
  Monitor,
  Cpu,
  MemoryStick,
  Clock3,
} from "lucide-react";
import { type Filters, quantity } from "@cyberseat/search";
import { occupiedSeats } from "@/features/booking/visits";
import { findRow, rate } from "@/features/booking/availability";

import { favoriteKey } from "./favorite";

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
  const [saved, setSaved] = useState(false);
  const [onlySaved, filterSaved] = useState(false);
  const [error, warn] = useState(false);
  const toggleSaved = () => {
    try {
      if (saved) localStorage.removeItem(favoriteKey());
      else localStorage.setItem(favoriteKey(), "1");
      setSaved(!saved);
      warn(false);
    } catch {
      warn(true);
    }
  };
  const from = Date.parse(f.date + "T" + f.time + ":00+05:00"),
    end = from + f.duration * 60000;
  useEffect(() => {
    const refresh = () => {
      setBusy(occupiedSeats(from, end));
      try {
        setSaved(localStorage.getItem(favoriteKey()) === "1");
      } catch {
        warn(true);
      }
    };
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
    ? findRow(f.players, busy ?? []).length === f.players
    : free.length >= f.players;
  const link = "/club/orbit?" + query(f, adjacent, game);
  const demo =
    "/search?" + query({ ...f, city: "Алматы", q: "" }, adjacent, game);
  const show = matches && (!onlySaved || saved);
  const row = findRow(f.players, busy ?? []);
  return (
    <section className="orbit-results" aria-label="Результаты поиска клубов">
      <div className="catalogue-heading">
        <h2>
          Клубы <b>{show ? 1 : 0}</b>
        </h2>
        <button
          type="button"
          aria-pressed={onlySaved}
          onClick={() => filterSaved(!onlySaved)}
        >
          <Heart size={16} />
          Избранное
        </button>
        <a
          href={"/clubs?city=" + encodeURIComponent(f.city)}
          aria-label="Сбросить фильтры"
        >
          <RotateCcw size={16} />
          <span>Сбросить</span>
        </a>
      </div>
      {error && (
        <p role="alert">
          Не удалось открыть избранное. Проверь разрешения браузера.
        </p>
      )}
      {!show ? (
        <div className="orbit-none">
          {onlySaved ? <Heart size={34} /> : <SearchX size={34} />}
          <h3>
            {onlySaved
              ? "В избранном нет подходящих клубов"
              : f.city !== "Алматы"
                ? "В этом городе пока нет клубов"
                : "Клуб не найден"}
          </h3>
          <p>
            {onlySaved
              ? "Нажми на сердце в карточке клуба, чтобы сохранить его в этом браузере."
              : "Выбор мест можно проверить в тестовом клубе Orbit Arena в Алматы."}
          </p>
          {onlySaved ? (
            <button className="btn soft" onClick={() => filterSaved(false)}>
              Все клубы
            </button>
          ) : (
            <a className="btn soft" href={demo}>
              Показать Orbit Arena
            </a>
          )}
        </div>
      ) : (
        <article className="orbit-item">
          <div className="orbit-image">
            <img src="/station.svg" alt="" />
            <span>Тестовый клуб</span>
            <button
              type="button"
              aria-pressed={saved}
              aria-label={
                saved
                  ? "Убрать Orbit Arena из избранного"
                  : "Добавить Orbit Arena в избранное"
              }
              onClick={toggleSaved}
            >
              <Heart size={19} />
            </button>
            <div>
              <h3>
                <a href={link}>Orbit Arena</a>
              </h3>
              <p>
                <MapPin size={16} /> Алматы <Clock3 size={15} />
                24/7
              </p>
            </div>
          </div>
          <div className="orbit-text">
            <div className="orbit-capacity">
              <b>Основной зал</b>
              <span role="status">
                {busy === null
                  ? "Проверяем…"
                  : "Свободно " + free.length + " из 10"}
              </span>
            </div>
            <div className="mini-row" aria-label="Места в зале" role="list">
              {Array.from({ length: 10 }, (_, i) => {
                const used = busy?.includes(i + 1);
                return (
                  <span
                    key={i}
                    role="listitem"
                    data-busy={used}
                    aria-label={
                      "ПК " +
                      (i + 1) +
                      (busy === null ? "" : used ? " занят" : " свободен")
                    }
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                );
              })}
            </div>
            {busy !== null && (!available || f.players > 1) && (
              <p className="orbit-adjacency" data-warning={!available}>
                {!available
                  ? adjacent
                    ? "Нет подходящего ряда на это время"
                    : "Недостаточно мест на это время"
                  : row.length
                    ? "Есть места рядом"
                    : "Только раздельные места"}
              </p>
            )}
            <div className="orbit-hardware">
              <span>
                <Cpu size={15} />
                RTX 4070
              </span>
              <span>
                <MemoryStick size={16} />
                32 ГБ
              </span>
              <span>
                <Monitor size={15} />
                240 Гц
              </span>
            </div>
          </div>
          <div className="orbit-actions">
            <div>
              <small>{rate.toLocaleString("ru-RU")} ₸ / ч за ПК</small>
              <b>
                {((rate * f.duration * f.players) / 60).toLocaleString("ru-RU")}{" "}
                ₸
              </b>
              <p>
                {quantity(f.players, "players")} ·{" "}
                {quantity(f.duration / 60, "hours")}
              </p>
            </div>
            <div>
              <a className="btn" href={link + "#reserve"}>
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
    </section>
  );
}
